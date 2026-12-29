'use strict';
const $=id=>document.getElementById(id), all=selector=>[...document.querySelectorAll(selector)];
const {lessons,targets,ledDefaults}=Sprout;
const bridge=window.desktop;
const clone=structuredClone;
const labIds=['blink','say','dice','timer','color'];
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function storeValue(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{toast('存储空间不足，请导出作品。');return false}}
const state=read('sprout-v1',{
  target:'esp32',led:ledDefaults('esp32'),baud:115200,id:'blink',
  labs:Object.fromEntries(labIds.map(id=>[id,clone(lessons[id].defaults)])),
  code:null,sourceChanged:false,blocks:null
});
let mode='lab',lastVisual='lab',activeTab='tips',external='',port='',status={kits:[],ports:[]};
let busy='',job,toastTimer,previewTimer,paused=false,blockTimer,blockReady=false;
let verified=false,editor;
const persist=()=>storeValue('sprout-v1',state);
function toast(text){
  $('toast').textContent=tr(text);$('toast').hidden=false;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').hidden=true,3400);
}
function message(text){
  if($('modal').open) $('message').textContent=tr(text);
  else toast(text);
}
function tab(id){
  activeTab=id;
  for(const b of all('[data-tab]')){
    const name=b.dataset.tab;
    b.classList.toggle('active',name===id);$(name).hidden=name!==id;
  }
  $('monitor').hidden=id!=='serial';
  $(id).scrollTop=$(id).scrollHeight;
}
function tip(text,show=true){
  $('tip').textContent=tr(text);
  if(show)tab('tips');
}
function log(id,text){
  const el=$(id);
  const bottom=el.scrollHeight-el.scrollTop-el.clientHeight<60;
  if(el.dataset.blank){el.textContent='';delete el.dataset.blank}
  el.textContent=(el.textContent+text).slice(-100000);
  if(bottom)el.scrollTop=el.scrollHeight;
}
function modal(title,content){
  $('toast').hidden=true;
  $('modalTitle').textContent=tr(title);
  $('content').innerHTML=content+'<div id="message" role="status"></div>';
  Locale.bind($('content'));
  if(!$('modal').open)$('modal').showModal();
}
function confirmWith(title,description,button,onConfirm){
  modal(title,'<p>'+escapeHTML(description)+'</p><button class="primary" id="confirm">'+button+'</button>');
  $('confirm').onclick=()=>{$('modal').close();onConfirm()};
}
function current(which=mode){
  const lesson=which==='lab'?state.id:which;
  let params;
  if(which==='lab')params=state.labs[state.id];
  if(which==='code')params=state.code;
  if(which==='blocks')params=blockReady?Puzzle.program():Sprout.program(current('lab'));
  const p=clone({lesson,params,led:state.led,target:state.target,language:Locale.lang});
  if(which!=='external')Sprout.validate(p);
  return p;
}
const tips={
 blink:'试试把亮灯时间调长、灭灯时间调短，看看小灯会怎么闪！',
 say:'在右边写一句话。写入板子后，在「串口助手」里也能读到它。',
 dice:'每次掷骰子都可能不一样。把最大点数改成 2，就可以用它来猜正反面。',
 timer:'每一步等待的时间越长，火箭发射就越慢。试试让它从 10 开始倒数。',
 color:'这个实验需要 WS2812 彩灯。经典 ESP32 的普通单色灯可以用「闪闪小灯」。',
 blocks:'把左边的积木拖到启动积木下面，听到指令的板子会从上到下执行。1000 毫秒就是 1 秒。',
 code:'这是独立的 C 草稿。你可以直接编辑、保存和编译，或从实验和积木重新取代码。',
 external:'使用已有工程的构建脚本。先核对芯片型号，然后点击「只编译」试一试。'
};
function describe(updateTip=true){
  const id=mode==='lab'?state.id:mode;
  $('title').textContent=tr(lessons[id]?.title||'已有工程');
  $('subtitle').textContent=tr(lessons[id]?.hint||'在选定的目录中编译和写入。');
  if(!busy&&updateTip)tip(tips[id]);
  for(const b of all('[data-lesson]')){
    const selected=b.dataset.lesson===state.id;b.setAttribute('aria-pressed',selected);
    b.classList.toggle('active',selected);
    b.innerHTML=art(b.dataset.lesson)+tr(lessons[b.dataset.lesson].title);
  }
  $('side').hidden=mode!=='lab';$('toggle').disabled=mode!=='lab';$('toggle').style.visibility=mode==='lab'?'':'hidden';document.body.classList.toggle('noSide',mode!=='lab');
  $('save').hidden=mode==='external';
  for(const b of all('[data-mode]')){b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',b.dataset.mode===mode)}
  for(const section of all('.mode'))section.hidden=section.id!==mode;
}
function stopBlocks(){
  clearTimeout(blockTimer);blockTimer=null;
  $('tryBlocks').innerHTML=icon('play',17)+tr('预览积木');
  $('blockResult').textContent='';
}
function testBlocks(){
  if(blockTimer){stopBlocks();return}
  const p=current('blocks').params;
  if(!p.steps.length)throw Error('先给启动积木接上一块指令吧。');
  let it=Puzzle.sequence(p.steps);
  $('tryBlocks').innerHTML=icon('stop',17)+tr('停止预览');
  function tick(){
    const step=it.next();
    if(step.done){
      if(!p.loop){blockTimer=setTimeout(stopBlocks,1800);return}
      it=Puzzle.sequence(p.steps);blockTimer=setTimeout(tick,30);return;
    }
    const [text,ms]=step.value;
    if(text)$('blockResult').textContent=text;
    blockTimer=setTimeout(tick,ms||140);
  }
  tick();
}
function ensureBlocks(){
  if(blockReady)return;
  Puzzle.init(()=>{
    if(!blockReady)return;
    stopBlocks();state.blocks=Puzzle.save();persist();
  });
  blockReady=true;
  Puzzle.load(Sprout.program(current('lab')),state.blocks);
}
function loadBlocks(empty=false){
  ensureBlocks();
  Puzzle.load(empty?{steps:[],loop:true}:Sprout.program(current('lab')));
  state.blocks=Puzzle.save();persist();
}
function setSource(params,changed){
  state.code=clone(params);state.sourceChanged=changed;
  $('strip').checked=params.strip;
  if(editor.getValue()!==params.source){
    editor.setValue(params.source);editor.clearHistory();
  }
  if(mode==='code')editor.refresh();
  persist();
}
function copyCode(which,ask=false){
  const p=current(which);
  const data={source:Sprout.generate(p),strip:Sprout.needsStrip(p)};
  const update=()=>setSource(data,false);
  if(ask && state.code?.source!==data.source)
    confirmWith('载入新代码？','这会替换当前的 C 草稿。需要保留的话，请先保存作品。','载入代码',update);
  else update();
}
function setupEditor(){
  editor=CodeMirror.fromTextArea($('source'),{
    mode:'text/x-csrc',theme:'sprout',lineNumbers:true,indentUnit:4,tabSize:4,
    matchBrackets:true,autoCloseBrackets:true,screenReaderLabel:tr('C 语言编辑器'),
    extraKeys:{Tab:cm=>cm.somethingSelected()?cm.indentSelection('add'):cm.execCommand('insertSoftTab')}
  });
  editor.on('beforeChange',(cm,change)=>{
    if(cm.getValue().length-cm.getRange(change.from,change.to).length+change.text.join('\n').length>100000){
      change.cancel();toast('草稿最多可以写 10 万个字符。');
    }
  });
  function edited(){
    state.sourceChanged=true;
    state.code={source:editor.getValue(),strip:$('strip').checked};
    editor.save();persist();
  }
  editor.on('change',(_cm,change)=>{if(change.origin!=='setValue')edited();else editor.save()});
  $('strip').onchange=edited;
}
function switchMode(next,restoring=false){
  if(next==='code'&&!restoring&&!state.sourceChanged)copyCode(lastVisual);
  clearTimeout(previewTimer);stopBlocks();
  if(next==='lab'||next==='blocks')lastVisual=next;
  mode=next;describe();
  if(mode==='lab')renderLab();
  if(mode==='blocks'){
    const existing=!!state.blocks;
    ensureBlocks();
    if(restoring)Puzzle.load({loop:true,steps:[]},state.blocks);
    Puzzle.resize();
    if(existing&&!restoring&&!busy)tip('已保留上次的积木。点「从实验载入」可以把当前实验变成积木。');
  }
  if(mode==='code')setSource(state.code,state.sourceChanged);
  if(mode==='external')$('externalPath').textContent=external;
}
function slider(key,label,min,max,step,unit,symbol=''){
  const val=state.labs[state.id][key];
  return '<div class="field '+symbol+'"><label for="field-'+key+'">'+(symbol?icon(symbol,19):'')+label+
    '<output id="out-'+key+'"></output></label><input type="range" data-unit="'+unit+'" data-key="'+key+
    '" id="field-'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"></div>';
}
function showValues(){
  const p=state.labs[state.id];
  for(const el of all('#fields input[type=range]')){
    const key=el.dataset.key;
    el.value=p[key];
    const sec=el.dataset.unit==='秒';
    $('out-'+key).textContent=(sec?(p[key]/1000).toFixed(1):p[key])+' '+tr(el.dataset.unit);
    el.style.setProperty('--v',100*(p[key]-el.min)/(el.max-el.min)+'%');
  }
  for(const b of all('[data-speed]'))b.classList.toggle('active',p.on===Number(b.dataset.speed)&&p.on===p.off);
  for(const b of all('[data-color]'))b.innerHTML=b.dataset.color===p.color?icon('check',19):'';
  const type=state.led.kind==='rgb'||state.id==='color'?'彩灯':'小灯';
  const led=['blink','color'].includes(state.id);
  $('pin').innerHTML=icon(led?'chip':'usb',18)+(led?tr(type)+bilingual('引脚　GPIO ',' · GPIO ')+state.led.pin:tr('串口速度')+'　'+state.baud)+icon('right',16);
  $('board').querySelector('span').textContent=targets[state.target];
}
function renderLab(){
  const p=state.labs[state.id];
  let html='';
  switch(state.id){
    case 'blink':
      html=slider('on','亮灯时间',100,3000,100,'秒','sun')+slider('off','灭灯时间',100,3000,100,'秒','moon')+
        '<div class="presets"><button data-speed="1200">慢一点</button><button data-speed="500">刚刚好</button><button data-speed="200">快一点</button></div>';break;
    case 'say':
      html='<label><b>我想说</b><input type="text" id="words" maxlength="64" placeholder="输入一句话" value="'+escapeHTML(p.words)+'"></label>';break;
    case 'timer':html=slider('start','从几开始',2,20,1,'');break;
    case 'dice':html=slider('faces','最大点数',2,6,1,'点');break;
    case 'color':
      html='<div><b>选一种颜色</b><div class="colors">'+colors.map(([name,c])=>'<button title="'+name+'" data-color="'+c+'" style="--c:'+c+'"></button>').join('')+'</div></div>'+slider('level','亮度',1,100,1,'%','sun');break;
  }
  if(p.wait)html+=slider('wait',state.id==='timer'?'每步等待':'间隔时间',300,5000,100,'秒');
  $('fields').innerHTML=html;
  Locale.bind($('fields'));
  const update=()=>{showValues();preview();persist()};
  for(const el of all('[data-key]'))el.oninput=()=>{p[el.dataset.key]=Number(el.value);update()};
  for(const b of all('[data-speed]'))b.onclick=()=>{p.on=p.off=Number(b.dataset.speed);update()};
  for(const b of all('[data-color]'))b.onclick=()=>{p.color=b.dataset.color;update()};
  if($('words'))$('words').oninput=()=>{state.customGreeting=true;p.words=$('words').value;update()};
  showValues();preview();
}
function preview(){
  clearTimeout(previewTimer);
  const p=state.labs[state.id],stage=$('drawing').parentElement;
  const talk=!['color','blink'].includes(state.id);
  stage.classList.toggle('talk',talk);stage.classList.remove('off');
  stage.style.setProperty('--light',p.color||'#ffdf59');
  stage.style.setProperty('--edge',p.color||'#ffb327');
  $('lamp').style.opacity=p.level?0.52+p.level/210:1;
  $('bubble').textContent='';$('lampState').textContent='';
  $('pause').hidden=state.id==='color';
  $('pause').title=tr(paused?'继续预览':'暂停预览');$('pause').setAttribute('aria-label',$('pause').title);
  $('pause').innerHTML=icon(paused?'play':'pause',17);
  let n=p.start,on=true;
  function frame(){
    let delay=p.wait;
    if(talk){
      let text=p.words||'…';
      if(state.id==='dice')text=bilingual('掷出了 ','Rolled ')+(Math.floor(Math.random()*p.faces)+1)+bilingual(' 点！','!');
      if(state.id==='timer'){
        text=n>0?n+'…':tr('发射！');
        if(n===0){delay=2000;n=p.start}else n--;
      }
      $('bubble').classList.toggle('long',text.length>10);
      $('bubble').textContent=text;
    }else{
      stage.classList.toggle('off',!on);
      $('lampState').textContent=tr(state.id==='color'?'彩灯亮了':on?'小灯亮了':'小灯灭了');
      delay=on?p.on:p.off;on=!on;
    }
    if(!paused&&delay)previewTimer=setTimeout(frame,delay);
  }
  frame();
}

function saveWork(){
  const p=current();
  const item={p,blocks:mode==='blocks'?Puzzle.save():null,mode};
  modal('保存作品','<label>作品名称<input type="text" maxlength="36" id="workName"></label><p>保存在这台电脑的「我的作品」中，可随时再打开。</p><button class="primary" id="yesSave">保存</button><button id="export" class="outline">'+icon('export')+'导出 ESP-IDF 工程…</button>');
  $('workName').value=tr(lessons[p.lesson].title);
  $('workName').select();
  $('workName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('yesSave').click()};
  $('yesSave').onclick=()=>{
    const name=$('workName').value.trim();
    if(!name)return message('给作品取个名字吧。');
    const items=read('pieces',[]);
    items.unshift({...item,name,date:Date.now()});
    if(storeValue('pieces',items)){$('modal').close();toast('已保存到「我的作品」')}
  };
  $('export').onclick=async()=>{
    if(!bridge)return message('导出完整工程请使用 Mac 应用。');
    const path=await bridge.call('export',{project:p});
    if(path){$('modal').close();tip(bilingual('已导出到 ','Exported to ')+path)}
  };
}
function openWorks(){
  const list=read('pieces',[]);
  modal('我的作品',(list.length?list.map(({name,date,mode:m,p},i)=>
    '<div class="saved"><button data-work="'+i+'">'+(m==='lab'?art(p.lesson,28):icon(m))+'<span>'+escapeHTML(name)+'</span></button><time>'+new Date(date).toLocaleDateString(document.documentElement.lang)+'</time><button title="删除作品" class="small" data-delete="'+i+'">'+icon('trash',16)+'</button></div>').join(''):'<p>这里还没有作品。选一个喜欢的实验，点「保存作品」就能收藏起来。</p>')+
    '<button class="outline" id="openExisting">'+icon('folder')+'打开本地 ESP-IDF 工程…</button>');
  for(const b of all('[data-work]'))b.onclick=()=>{
    const {p,mode:m,blocks,name}=list[b.dataset.work];
    Sprout.validate(p);
    confirmWith(bilingual('打开「'+name+'」？','Open “'+name+'”?'),'将恢复保存时的芯片和灯脚设置，并替换这个模式下的草稿。','打开',()=>{
      if(state.target!==p.target)verified=false;
      state.target=p.target;state.led=p.led;
      if(m==='lab'){if(p.lesson==='say')state.customGreeting=true;state.id=p.lesson;state.labs[p.lesson]=p.params}
      if(m==='code'){state.code=p.params;state.sourceChanged=true}
      if(m==='blocks')state.blocks=blocks;
      switchMode(m,true);persist();connectionLabel();
    });
  };
  for(const b of all('[data-delete]'))b.onclick=()=>{
    const i=Number(b.dataset.delete);
    confirmWith('删除作品？',bilingual('将删除「'+list[i].name+'」这份存档。','This deletes “'+list[i].name+'”.'),'删除',()=>{
      list.splice(i,1);storeValue('pieces',list);openWorks();
    });
  };
  $('openExisting').onclick=async()=>{
    if(!bridge)return message('请在 Mac 应用中打开本地工程。');
    const dir=await bridge.call('openProject');
    if(!dir)return;
    external=dir.path;
    if(dir.target)setTarget(dir.target);
    $('modal').close();switchMode('external');
  };
}
function guide(){
  modal('新手指南','<b>1　先在屏幕上试</b><p>选「闪闪小灯」，拖动时间滑块。画面是效果示意，不是接线图。看不到板载灯时，可以先试「你好，世界」。</p>'+
    '<b>2　把实验变成积木或 C</b><p>切换到积木编程，点「从实验载入」。拖动、拼接积木，点「预览积木」。再切到 C 语言查看程序。修改后的 C 草稿会单独保留，无法反向转换成积木。</p>'+
    '<b>3　让真板运行</b><p>请家长在设置中检查 ESP-IDF。用 USB 数据线连上板子，关掉其他串口监视器，选择端口。点「运行到板子」会覆盖板上的程序。运行成功后点串口助手看输出。</p>'+
    '<button class="primary" id="helpSettings">家长设置</button>');
  $('helpSettings').onclick=settings;
}
function options(list,selected,label=x=>x){
  return list.map(x=>'<option value="'+escapeHTML(x)+'" '+(x===selected?'selected':'')+'>'+escapeHTML(label(x))+'</option>').join('');
}
function connectionLabel(){
  $('device').textContent=tr(port?(verified?targets[state.target]:'已选串口'):'连接开发板');
  $('connect').classList.toggle('connected',!!port);
  $('connect').title=port||tr('选择 USB 串口');
  $('board').querySelector('span').textContent=targets[state.target];
}
function setTarget(t){
  if(t===state.target)return;
  state.target=t;state.led=ledDefaults(t);verified=false;persist();connectionLabel();
}
async function refresh(rescan=false){
  if(bridge)status=await bridge.call(rescan?'rescan':'status');
  if(port&&!status.ports.includes(port)){port='';verified=false}
  connectionLabel();
}
async function settings(){
  await refresh(true);
  const types={high:'普通灯 · 高电平亮',low:'普通灯 · 低电平亮',rgb:'WS2812 彩灯'};
  modal('家长设置',
    '<b>ESP-IDF 环境</b><select id="kit" aria-label="ESP-IDF 环境">'+(status.kits.length?options(status.kits,status.selected):'<option>未找到安装</option>')+'</select>'+
    '<div class="group"><button class="soft" id="kitDir">选 SDK 目录…</button><button class="soft" id="kitJson">选 EIM 配置…</button><button id="check">检查环境</button></div>'+
    (!bridge?'<p>当前为浏览器预览，连接、编译和写入请使用 Mac 应用。</p>':!status.selected?'<button id="docs">查看乐鑫安装指南</button>':'')+
    '<b>开发板</b><label><span>芯片型号</span><select id="chip">'+options(Object.keys(targets),state.target,k=>targets[k])+'</select></label>'+
    '<label><span>小灯类型</span><select id="kind">'+options(Object.keys(types),state.led.kind,k=>types[k])+'</select></label>'+
    '<label><span>灯脚 GPIO</span><input id="gpio" type="number" min="0" max="54" value="'+state.led.pin+'"></label>'+
    '<label><span>串口速度</span><select id="baud">'+options([9600,57600,115200,230400,460800,921600],state.baud)+'</select></label>'+
    '<p>经典 ESP32 常用 GPIO 2，实际以板子说明为准。有些板子只有电源指示灯。仅选可信的 ESP-IDF 安装。修改灯脚后，手写 C 代码需同步修改。</p>'+
    '<button id="done" class="primary">完成</button>');
  $('chip').onchange=()=>{
    const led=ledDefaults($('chip').value);
    $('kind').value=led.kind;$('gpio').value=led.pin;
  };
  $('done').onclick=()=>{
    const pin=$('gpio').valueAsNumber;
    if(!Number.isInteger(pin)||pin<0||pin>54)return message('请输入有效的 GPIO 编号。');
    setTarget($('chip').value);
    state.led={pin,kind:$('kind').value};state.baud=Number($('baud').value);
    persist();$('modal').close();showValues();connectionLabel();
  };
  $('kit').onchange=async()=>{status=await bridge.call('selectKit',{root:$('kit').value})};
  if($('docs'))$('docs').onclick=()=>bridge.call('installHelp');
  for(const id of ['kitDir','kitJson'])$(id).onclick=async()=>{
    if(!bridge)return message('在 Mac 应用中才能选择开发环境。');
    status=await bridge.call('chooseKit',{registry:id==='kitJson'});
    settings();
  };
  $('check').onclick=()=>task('check');
}
async function connect(then){
  await refresh();
  modal('连接开发板',
    '<p>'+bilingual('用 USB 数据线连接你的 '+targets[state.target]+'，并关闭其他软件的串口监视器。','Connect your '+targets[state.target]+' with a USB data cable and close other serial monitors.')+'</p>'+
    '<div class="group"><select id="ports" aria-label="USB 串口" style="flex:1">'+(status.ports.length?options(status.ports,port):'<option value="">'+tr('没有找到 USB 串口')+'</option>')+'</select><button id="scan" class="small" title="刷新">'+icon('reset')+'</button></div>'+
    '<p>'+(bridge?status.selected?'选择端口后可识别芯片。识别会重启开发板，灯脚仍需手动核对。':'未找到 ESP-IDF。请在家长设置里选择已有的安装。':'当前为浏览器预览。实体开发板请使用 Intel Mac 应用。')+'</p>'+
    '<div class="group"><button id="toSettings">家长设置</button><button id="manual">使用所选端口</button><button class="primary" id="detect">识别芯片</button></div>');
  $('scan').onclick=()=>connect(then);
  $('toSettings').onclick=settings;
  $('manual').disabled=!status.ports.length;
  $('detect').disabled=!status.ports.length||!status.selected;
  function choose(){
    if(port!==$('ports').value)verified=false;
    port=$('ports').value;connectionLabel();
  }
  $('manual').onclick=()=>{choose();$('modal').close();if(then)task(then)};
  $('detect').onclick=async()=>{
    choose();
    const result=await task('detect');
    if(result?.target){
      setTarget(result.target);verified=true;connectionLabel();showValues();
      $('modal').close();tip(tr(result.message)+bilingual('。请核对灯脚 GPIO '+state.led.pin+' 后再运行。','. Check LED pin GPIO '+state.led.pin+' before running.'));
      if(then==='monitor')task('monitor');
    }
  };
}
function taskButtons(){
  const running=busy&&busy!=='monitor';
  $('run').innerHTML=running?icon('stop',17)+tr('停止'):icon('play',17)+tr('运行到板子');
  $('run').classList.toggle('danger',!!running);
  $('build').disabled=!!running;
  $('monitor').disabled=!!running;
  $('monitor').textContent=tr(busy==='monitor'?'关闭串口':'打开串口');
}
async function task(action){
  if(busy==='monitor'){
    await bridge.call('stop');await job;
    if(action==='monitor')return;
  }
  if(busy)return message('请先等待上一步完成。');
  if(!bridge){
    if(action==='check')return message('当前为浏览器预览，请使用 Mac 应用检查环境。');
    return connect();
  }
  await refresh();
  if(!status.selected){
    if(action==='check')return message('没有找到 ESP-IDF，请先选择 SDK 目录或 EIM 配置文件。');
    return settings();
  }
  if(['monitor','flash'].includes(action)&&!port)return connect(action);
  const project=['flash','build'].includes(action)?current():null;
  if(project?.lesson==='blocks'&&!project.params.steps.length)throw Error('先拼一块积木再运行吧。');
  if(project?.lesson==='code'&&!project.params.source.trim())throw Error('请先写入 C 代码。');
  busy=action;taskButtons();
  if(action==='monitor')tab('serial');
  else{
    log('log','\n—— '+tr(({build:'编译',flash:'运行',check:'检查环境',detect:'识别芯片'})[action])+' ——\n');
    if(!$('modal').open)tab('log');
  }
  job=(async()=>{
    try{
      const result=await bridge.call('task',{action,port,baud:state.baud,project,language:Locale.lang,external:mode==='external'?external:''});
      log('log','\n'+tr(result.message)+'\n');
      if($('modal').open)message(result.message);
      else tip(result.message);
      return result;
    }catch(err){
      log('log','\n'+tr(err.message)+'\n');
      if(err.message==='已停止'&&action==='monitor')log('serial','\n'+tr('串口已关闭')+'\n');
      else if($('modal').open)message(err.message);
      else tip(tr(err.message)+bilingual('  详细信息请看「运行记录」。',' See Build Log for details.'));
    }finally{busy='';taskButtons()}
  })();
  const result=await job;
  if(action==='flash'&&result&&!result.cancelled){toast(result.message);return task('monitor')}
  return result;
}

let updateStatic;
function blankMessages(){
  for(const id of ['log','serial'])if($(id).dataset.blank){
    $(id).textContent=tr(id==='log'?'编译、写入和环境检查的记录会显示在这里。':'点击「打开串口」，就能看到开发板发来的消息。');
  }
}
function language(next,initial=false){
  if(!initial&&Locale.lang===next)return;
  if(blockReady)state.blocks=Puzzle.save();
  Locale.apply(next);
  if(!state.customGreeting)state.labs.say.words=bilingual('你好，世界！','Hello, world!');
  document.title=tr('Asher实验室');
  for(const b of all('[data-language]'))b.setAttribute('aria-pressed',b.dataset.language===Locale.lang);
  if(bridge)bridge.call('language',{lang:Locale.lang});
  if(initial)return;
  updateStatic();
  stopBlocks();
  if(blockReady){blockReady=false;ensureBlocks()}
  describe(false);connectionLabel();taskButtons();blankMessages();
  if(mode==='lab')renderLab();
  if(mode==='blocks')Puzzle.resize();
  $('drawing').querySelector('svg').setAttribute('aria-label',tr('ESP32 和小灯的效果示意图'));
  editor.setOption('screenReaderLabel',tr('C 语言编辑器'));
  if(!busy)tip(tips[mode==='lab'?state.id:mode],false);
  persist();
}
function init(){
  window.addEventListener('unhandledrejection',e=>{message(e.reason?.message||String(e.reason));e.preventDefault()});
  window.addEventListener('error',e=>message(e.message));
  for(const el of all('[data-i]')){
    el.insertAdjacentHTML('afterbegin',icon(el.dataset.i,el.classList.contains('small')?19:18));
    if(el.title&&!el.textContent)el.setAttribute('aria-label',el.title);
  }
  if(state.customGreeting===undefined)state.customGreeting=!['你好，世界！','Hello, world!'].includes(state.labs.say.words);
  language(Locale.lang,true);
  updateStatic=Locale.bind(document.body);
  for(const b of all('[data-language]'))b.onclick=()=>language(b.dataset.language);
  for(const id of labIds){
    const b=document.createElement('button');b.dataset.lesson=id;
    b.onclick=()=>{state.id=id;paused=false;persist();switchMode('lab')};
    $('lessons').append(b);
  }
  $('drawing').innerHTML=hardware();Locale.bind($('drawing'));
  for(const b of all('[data-mode]'))b.onclick=async()=>switchMode(b.dataset.mode);
  for(const b of all('[data-tab]'))b.onclick=()=>tab(b.dataset.tab);
  $('close').onclick=()=>$('modal').close();
  $('modal').onclick=e=>{if(e.target===$('modal')&&!e.target.matches(':hover'))$('modal').close()};
  $('guide').onclick=guide;
  $('board').onclick=$('settings').onclick=$('pin').onclick=settings;
  $('save').onclick=async()=>saveWork();
  $('works').onclick=openWorks;
  $('connect').onclick=()=>connect();
  $('run').onclick=()=>busy&&busy!=='monitor'?bridge.call('stop'):task('flash');
  $('build').onclick=()=>task('build');
  $('monitor').onclick=()=>task('monitor');
  $('pause').onclick=()=>{
    if(paused){paused=false;preview();return}
    paused=true;clearTimeout(previewTimer);$('pause').title=tr('继续预览');$('pause').setAttribute('aria-label',$('pause').title);
    $('pause').innerHTML=icon('play',17);
  };
  $('reset').onclick=()=>{paused=false;state.labs[state.id]=clone(lessons[state.id].defaults);if(state.id==='say'){state.customGreeting=false;state.labs.say.words=bilingual('你好，世界！','Hello, world!')}persist();renderLab()};
  $('fromLab').onclick=()=>confirmWith(bilingual('载入「'+lessons[state.id].title+'」？','Load “'+tr(lessons[state.id].title)+'”?'),'当前积木会被替换，需要保留请先保存作品。','载入积木',()=>loadBlocks());
  $('empty').onclick=()=>confirmWith('新建积木？','当前积木会被替换。','新建',()=>loadBlocks(true));
  $('tryBlocks').onclick=async()=>testBlocks();
  $('getLab').onclick=async()=>copyCode('lab',true);
  $('getBlocks').onclick=async()=>{ensureBlocks();copyCode('blocks',true)};
  $('blankCode').onclick=()=>confirmWith('新建 C 草稿？','当前代码会被替换。','新建',()=>setSource({source:'#include <stdio.h>\n\nvoid app_main(void)\n{\n    puts("'+bilingual('你好，世界！','Hello, world!')+'");\n}\n',strip:false},true));
  setupEditor();
  $('expand').onclick=()=>document.querySelector('.console').classList.toggle('large');
  $('clear').onclick=()=>{$(activeTab==='tips'?'tip':activeTab).textContent=''};
  for(const id of ['log','serial'])$(id).dataset.blank=1;
  blankMessages();
  const action=id=>{
    if($('modal').open)return;
    if(id==='openExisting'){openWorks();$('openExisting').click()}
    else if(['lab','blocks','code'].includes(id))document.querySelector('[data-mode="'+id+'"]').click();
    else if(!$(id).hidden)$(id).click();
  };
  bridge?.listen(({kind,message:text})=>{
    if(kind==='menu')action(text);
    else if(kind==='stage'){
      log('log',tr(text)+'\n');
      if($('modal').open)message(text);
      else if(busy!=='monitor')toast(text);
    }else log(kind,text);
  });
  document.addEventListener('keydown',e=>{
    if(!bridge&&(e.ctrlKey||e.metaKey)){
      const it={s:'save',r:'run',b:'build','1':'lab','2':'blocks','3':'code',',':'settings'}[e.key];
      if(it){e.preventDefault();action(it)}
    }
  });
  $('toggle').onclick=()=>{
    document.body.classList.toggle('collapsed');Puzzle.resize();
  };
  document.body.classList.toggle('mac',!!bridge&&navigator.platform.startsWith('Mac'));
  switchMode('lab');
  refresh();
  if(bridge)setInterval(()=>{if(port&&!busy&&!$('modal').open)refresh()},3000);
}
init();
