'use strict';
const colors=[['红色','#ff725c'],['橙色','#ff9527'],['黄色','#ffda35'],['绿色','#36c48a'],['蓝色','#418aff'],['紫色','#9d6bf0']];
const Puzzle=(()=>{
  let ws,observer,theme;
  function init(changed) {
    if(ws){
      observer.disconnect();ws.dispose();
      for(const key of ['start','light','wait','say','dice','repeat','timer','color'])delete Blockly.Blocks[key];
    }
    const num=(name,value,min,max)=>({type:'field_number',name,value,min,max,precision:1});
    const menu=(name,options)=>({type:'field_dropdown',name,options:options.map(([label,value])=>[tr(label),value])});
    const piece=(type,colour,message0,...args0)=>({type,colour,message0:tr(message0),args0,previousStatement:null,nextStatement:null,inputsInline:true});
    Blockly.common.defineBlocksWithJsonArray([
      {type:'start',colour:'#158774',message0:tr('当开发板启动   %1'),args0:[menu('loop',[['一直重复','yes'],['只做一次','no']])],nextStatement:null},
      piece('light','#db8523','把小灯 %1',menu('on',[['点亮','yes'],['熄灭','no']])),
      piece('wait','#477fd6','等待 %1 毫秒',num('ms',500,50,10000)),
      piece('say','#8b5dc6','说 %1',{type:'field_input',name:'words',text:tr('你好！')}),
      piece('dice','#8b5dc6','掷骰子  最大 %1 点',num('faces',6,2,6)),
      piece('repeat','#198aa7','重复 %1 次 %2',num('n',3,1,100),{type:'input_statement',name:'body'}),
      piece('timer','#e36456','从 %1 倒数  每步 %2 毫秒',num('start',5,2,20),num('wait',1000,300,5000)),
      piece('color','#c45088','彩灯 %1  亮度 %2 %%',menu('color',colors),num('level',25,1,100))
    ]);
    theme??=Blockly.Theme.defineTheme('sprout',{base:Blockly.Themes.Classic,
      componentStyles:{workspaceBackgroundColour:'#f8fcfb',flyoutBackgroundColour:'#edf5f4',flyoutOpacity:1}});
    ws=Blockly.inject('puzzle',{theme,media:'vendor/blockly/media/',sounds:false,renderer:'zelos',
      grid:{spacing:22,length:3,colour:'#d2e5e2'},trashcan:true,comments:false,maxBlocks:201,
      zoom:{controls:true,wheel:false,startScale:0.88,maxScale:1.4,minScale:0.5,scaleSpeed:1.13},
      move:{scrollbars:true,drag:true,wheel:true},
      toolbox:{kind:'flyoutToolbox',contents:['light','wait','say','dice','repeat','timer','color'].map(type=>({kind:'block',type}))}
    });
    ws.addChangeListener(e=>{if(!e.isUiEvent)changed()});
    observer=new ResizeObserver(()=>{if(document.getElementById('puzzle').offsetWidth) resize()});
    observer.observe(document.getElementById('puzzle'));
  }
  function resize(){if(ws)Blockly.svgResize(ws)}
  function chain(steps) {
    let next;
    for (const s of steps.slice().reverse()) {
      const {op,body,...fields}=s;
      if(op==='light')fields.on=s.on?'yes':'no';
      const b={type:op,fields};
      if(next)b.next={block:next};
      if(body?.length)b.inputs={body:{block:chain(body)}};
      next=b;
    }
    return next;
  }
  function load(program,state){
    const root={type:'start',deletable:false,x:42,y:28,fields:{loop:program.loop?'yes':'no'}};
    if(program.steps.length)root.next={block:chain(program.steps)};
    Blockly.serialization.workspaces.load(state||{blocks:{languageVersion:0,blocks:[root]}},ws);
    ws.clearUndo();ws.scrollCenter();resize();
  }
  function save(){return ws&&Blockly.serialization.workspaces.save(ws)}
  function read(block,depth=0) {
    if(depth>10)throw Error('重复积木最多套 10 层哦。');
    const steps=[];
    while(block) {
      if(block.isEnabled()){
        const s={op:block.type};
        for(const input of block.inputList)for(const f of input.fieldRow){
          if(f.name)s[f.name]=f.name==='on'?f.getValue()==='yes':f.getValue();
        }
        if(s.op==='repeat')s.body=read(block.getInputTargetBlock('body'),depth+1);
        steps.push(s);
      }
      block=block.getNextBlock();
    }
    return steps;
  }
  function program(){
    const roots=ws.getTopBlocks(false);
    const start=roots.find(b=>b.type==='start');
    if(!start || roots.length!==1)throw Error('有积木还没接好。把它拼到启动积木下方，或拖回左侧删除。');
    return {loop:start.getFieldValue('loop')==='yes',steps:read(start.getNextBlock())};
  }
  function *sequence(steps) {
    for(const s of steps) {
      switch(s.op){
        case 'wait':yield ['',s.ms];break;
        case 'light':yield [(s.on?'☀  ':'☾  ')+tr(s.on?'小灯亮了':'小灯灭了'),0];break;
        case 'say':yield [s.words,0];break;
        case 'dice':yield [bilingual('掷出了 ','Rolled ')+(1+Math.floor(Math.random()*s.faces))+bilingual(' 点！','!'),0];break;
        case 'color':yield [tr('彩灯')+' · '+tr(colors.find(c=>c[1]===s.color)?.[0])+' '+s.level+'%',0];break;
        case 'timer':
          for(let n=s.start;n>0;n--)yield [n+'…',s.wait];
          yield [tr('发射！'),0];break;
        case 'repeat':for(let i=0;i<s.n;i++){yield* sequence(s.body);yield ['',10]}break;
      }
    }
  }
  return {init,resize,load,save,program,sequence};
})();
