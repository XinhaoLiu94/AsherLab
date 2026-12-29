'use strict';
const {app,BrowserWindow,Menu,dialog,ipcMain,shell}=require('electron');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const {Runner,installations,ports,writeProject}=require('./idf');
const {targets}=require('./ui/projects');
const translate=require('./ui/locale');
let lang='zh';
const t=value=>translate(value,lang);
function updateMenu(){
    const item=(label,key,id)=>({label,accelerator:key,click:()=>win.webContents.send('progress',{kind:'menu',message:id})});
    const template=[
      {label:'Asher实验室',submenu:[{label:'关于Asher实验室',role:'about'},item('设置…','CmdOrCtrl+,','settings'),{type:'separator'},{label:'隐藏',role:'hide'},{label:'退出',role:'quit'}]},
      {label:'文件',submenu:[item('打开工程…','CmdOrCtrl+O','openExisting'),item('我的作品','CmdOrCtrl+Shift+O','works'),item('保存作品…','CmdOrCtrl+S','save'),{type:'separator'},{label:'关闭窗口',role:'close'}]},
      {label:'编辑',submenu:[{label:'撤销',role:'undo'},{label:'重做',role:'redo'},{type:'separator'},{label:'剪切',role:'cut'},{label:'复制',role:'copy'},{label:'粘贴',role:'paste'},{label:'全选',role:'selectAll'}]},
      {label:'显示',submenu:[item('趣味实验','CmdOrCtrl+1','lab'),item('积木编程','CmdOrCtrl+2','blocks'),item('C 语言','CmdOrCtrl+3','code'),{type:'separator'},item('切换侧边栏','CmdOrCtrl+Shift+S','toggle')]},
      {label:'开发板',submenu:[item('连接开发板…','CmdOrCtrl+K','connect'),item('只编译','CmdOrCtrl+B','build'),item('运行或停止','CmdOrCtrl+R','run')]},
      {label:'窗口',submenu:[{label:'最小化',role:'minimize'},{label:'全屏',role:'togglefullscreen'},{label:'放大',role:'zoomIn'},{label:'缩小',role:'zoomOut'},{label:'原始大小',role:'resetZoom'}]},
      {label:'帮助',submenu:[item('新手指南','CmdOrCtrl+?','guide')]}
    ];
    function localize(items){
      for(const it of items){
        if(it.label)it.label=t(it.label);
        if(it.submenu)localize(it.submenu);
      }
    }
    localize(template);
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
const page=path.join(__dirname,'ui/index.html');
let win, kits=[], selected, custom='', external='', settingsFile;
const runner=new Runner(e=>{if(win&&!win.isDestroyed())win.webContents.send('progress',e)});
function persist(){
  fs.writeFileSync(settingsFile,JSON.stringify({custom,selected:selected?.root}));
}
function status(){
  return {kits:kits.map(x=>x.root),selected:selected?.root,ports:ports()};
}
async function chooseDir(title,extra=[]){
  const {filePaths}=await dialog.showOpenDialog(win,{title:t(title),properties:['openDirectory','showHiddenFiles',...extra]});
  return filePaths[0];
}
async function confirm(message,detail,button){
  const {response}=await dialog.showMessageBox(win,{type:'question',message:t(message),detail:detail.split('\n').map(t).join('\n'),buttons:[t('取消'),t(button)],defaultId:0,cancelId:0});
  return response===1;
}
async function command(action,p){
  switch(action){
    case 'language':lang=p.lang==='en'?'en':'zh';updateMenu();return lang;
    case 'status': return status();
    case 'rescan':{
      kits=installations(undefined,custom);
      selected=kits.find(k=>k.root===selected?.root)||kits[0];
      return status();
    }
    case 'chooseKit':{
      let dir;
      if(p.registry){
        dir=(await dialog.showOpenDialog(win,{title:t('选择 EIM 的 eim_idf.json'),properties:['openFile','showHiddenFiles'],filters:[{name:'EIM',extensions:['json']}]})).filePaths[0];
      }else dir=await chooseDir('选择受信任的 ESP-IDF 目录（含 export.sh）');
      if(dir){
        const list=installations(undefined,dir);
        const next=p.registry?JSON.parse(fs.readFileSync(dir,'utf8')).idfInstalled?.find(x=>list.some(k=>k.root===x.path))?.path:dir;
        if(!list.some(k=>k.root===next))throw Error('未找到 ESP-IDF，请检查所选路径。');
        custom=dir;kits=list;selected=kits.find(k=>k.root===next);persist();
      }
      return status();
    }
    case 'selectKit':{
      const item=kits.find(k=>k.root===p.root);
      if(!item)throw Error('该安装已不可用');
      selected=item;persist();return status();
    }
    case 'installHelp':return shell.openExternal('https://docs.espressif.com/projects/vscode-esp-idf-extension/en/latest/installation.html');
    case 'openProject':{
      const dir=await chooseDir('打开已有的 ESP-IDF 工程');
      if(!dir)return null;
      if(!fs.existsSync(path.join(dir,'CMakeLists.txt')))throw Error('请选择包含 CMakeLists.txt 的工程根目录。');
      if(!await confirm('只打开你信任的工程','构建时会执行该工程的脚本并更新构建文件。\n'+dir,'打开工程'))return null;
      external=dir;
      const config=path.join(dir,'sdkconfig');
      const t=fs.existsSync(config)&&fs.readFileSync(config,'utf8').match(/^CONFIG_IDF_TARGET="(\w+)"/m)?.[1];
      return {path:dir,target:Object.hasOwn(targets,t)?t:null};
    }
    case 'export':{
      const parent=await chooseDir('选择存放新工程的位置',['createDirectory']);
      if(!parent)return null;
      const dest=fs.mkdtempSync(path.join(parent,'sprout-'));
      writeProject(dest,p.project);
      shell.showItemInFolder(dest);
      return dest;
    }
    case 'stop':
      if(runner.current?.writing && !await confirm('正在写入开发板','现在停止可能让板子无法运行，需要重新写入。','仍然停止'))return false;
      runner.stop();return true;
    case 'task':{
      if(p.external && (!external||external!==p.external))throw Error('请重新选择工程目录。');
      if(p.action==='flash'){
        const detail=targets[p.project.target]+'  ·  '+p.port+'\n写入会覆盖板子上原来的程序。请确认板子和端口正确，写入期间请勿拔线。';
        if(!await confirm('把程序写进这块开发板？',detail,'写入开发板'))return {message:'已取消写入',cancelled:true};
      }
      return runner.execute(p,selected,p.external?external:'');
    }
    default:throw Error('未知请求');
  }
}
function createWindow(){
  win=new BrowserWindow({title:'Asher实验室',width:1260,height:840,minWidth:900,minHeight:620,...(process.platform==='darwin'?{
      titleBarStyle:'hiddenInset',trafficLightPosition:{x:18,y:23},
      vibrancy:'sidebar',visualEffectState:'followWindow',backgroundColor:'#00000000'
    }:{backgroundColor:'#f4f8f7'}),
    webPreferences:{preload:path.join(__dirname,'preload.js'),nodeIntegration:false,sandbox:true,contextIsolation:true}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.session.setPermissionRequestHandler((_wc,_p,cb)=>cb(false));
  win.on('close',e=>{
    if(runner.current && !runner.current.cancel && dialog.showMessageBoxSync(win,{type:'question',buttons:['继续等待','停止并退出'].map(t),defaultId:0,cancelId:0,message:t('任务还在运行，确定退出吗？'),detail:t('正在写入时，请等开发板写入完成。')})===0)e.preventDefault();
    else runner.stop();
  });
  win.loadFile(page);
}
if(!app.requestSingleInstanceLock())app.quit();
else {
  app.setName('Asher实验室');
  app.on('second-instance',()=>{if(win){win.restore();win.focus()}});
  app.whenReady().then(()=>{
    settingsFile=path.join(app.getPath('userData'),'idf-settings.json');
    let saved={};
    try{saved=JSON.parse(fs.readFileSync(settingsFile,'utf8'))}catch{}
    custom=saved.custom||'';
    kits=installations(undefined,custom);
    selected=kits.find(k=>k.root===saved.selected)||kits[0];
    ipcMain.handle('sprout',async(event,action,p={})=>{
      if(event.sender!==win.webContents||event.senderFrame?.url!==pathToFileURL(page).href)throw Error('错误的窗口');
      try{return {data:await command(action,p)}}catch(e){return {error:e.message}}
    });
    updateMenu();
    createWindow();
  });
  app.on('window-all-closed',()=>app.quit());
}
