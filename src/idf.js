'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {StringDecoder}=require('node:string_decoder');
const Projects=require('./ui/projects');
const file=p=>{try{return fs.statSync(p).isFile()}catch{return false}};
const folders=p=>{try{return fs.readdirSync(p)}catch{return []}};
// Finder does not inherit a terminal's activated Python. export.sh needs a
// compatible python3 on PATH before it can activate the IDF tools itself.
function classicPython(root,base,env){
  let cmake;
  try{cmake=fs.readFileSync(path.join(root,'tools/cmake/version.cmake'),'utf8')}catch{return ''}
  const major=cmake.match(/set\s*\(\s*IDF_VERSION_MAJOR\s+(\d+)/i)?.[1];
  const minor=cmake.match(/set\s*\(\s*IDF_VERSION_MINOR\s+(\d+)/i)?.[1];
  if(!major||!minor)return '';
  const prefix='idf'+major+'.'+minor+'_py';
  const dirs=[env.IDF_PYTHON_ENV_PATH].filter(d=>d&&path.basename(d).startsWith(prefix));
  for(const folder of new Set([env.IDF_TOOLS_PATH,base])){
    if(!folder||!path.isAbsolute(folder))continue;
    const parent=path.join(folder,'python_env');
    const matches=folders(parent).filter(n=>n.startsWith(prefix)&&/^idf\d+\.\d+_py\d+\.\d+_env$/.test(n));
    for(const name of matches.sort((a,b)=>b.localeCompare(a,'en',{numeric:true})))dirs.push(path.join(parent,name));
  }
  for(const dir of dirs){
    const bin=path.join(dir,'bin');
    if(file(path.join(bin,'python3')))return path.join(bin,file(path.join(bin,'python'))?'python':'python3');
  }
  return '';
}
function installations(home=os.homedir(),custom='',env=process.env) {
  const base=path.join(home,'.espressif'), list=[];
  function add(root,script,python) {
    if(!root || typeof root!=='string' || !path.isAbsolute(root)) return;
    root=path.resolve(root);
    if(!file(path.join(root,'tools','idf.py')) || list.some(x=>x.root===root)) return;
    if(!file(script)) script=path.join(root,'export.sh');
    if(file(script)) list.push({root,script,python:file(python)?python:classicPython(root,base,env)});
  }
  for(const name of [custom,path.join(base,'tools/eim_idf.json'),path.join(base,'eim_idf.json')]) {
    if(!name || !file(name)) continue;
    try {
      const cfg=JSON.parse(fs.readFileSync(name,'utf8'));
      const items=cfg.idfInstalled.slice().sort((a,b)=>Number(b.id===cfg.idfSelectedId)-Number(a.id===cfg.idfSelectedId));
      for(const item of items) add(item.path,item.activationScript,item.python);
    }catch{}
  }
  if(custom && !file(custom)) add(custom);
  add(env.IDF_PATH);
  for(const dir of [base,path.join(home,'esp'),home]) {
    add(path.join(dir,'esp-idf'));
    if(dir!==home) for(const v of folders(dir).sort().reverse()) {
      if(/^v?\d/.test(v)) add(path.join(dir,v,'esp-idf'));
      if(/^esp-idf-/.test(v)) add(path.join(dir,v));
    }
  }
  return list;
}
function ports() {
  return folders('/dev').filter(n=>/^cu\.[\w.-]+$/.test(n) && !/^cu\.blth$|bluetooth|debug-console|wlan|airpods|iphone/i.test(n))
    .sort().map(n=>'/dev/'+n);
}
function detect(text) {
  const result=text.match(/(?:chip (?:type|is)|detecting chip type[. ]*)\s*:?\s*(ESP32(?:-?[A-Z][A-Z0-9]*)?)/i);
  if(!result) return '';
  const key=result[1].toLowerCase().replace('-','');
  if(/^esp32(d0wd|u4wd|s0wd|pico|d2wd|solo|wroom|d0wdr|wrover|d0wq)/.test(key))return 'esp32';
  return Object.hasOwn(Projects.targets,key)?key:'';
}
function writeProject(dir,project) {
  const files=Projects.files(project);
  fs.mkdirSync(path.join(dir,'main'),{recursive:true});
  for(const [name,data] of Object.entries(files)){
    const fn=path.join(dir,name);
    if(!file(fn) || fs.readFileSync(fn,'utf8')!==data) fs.writeFileSync(fn,data);
  }
}
function verifyLed(project) {
  if(project.lesson==='code') return;
  const flags=Projects.features(project), pin=project.led.pin;
  if(!flags.has('light')&&!flags.has('color')) return;
  if(project.target==='esp32'&&![0,2,4,5,12,13,14,15,16,17,18,19,21,22,23,25,26,27,32,33].includes(pin))
    throw Error('这个脚不适合经典 ESP32 小灯实验，请在设置中核对板载灯的 GPIO。');
  if(flags.has('color') && project.led.kind!=='rgb')
    throw Error('彩虹小灯需要一颗 WS2812。请让家长核对硬件后，在设置里选择「WS2812 彩灯」和数据脚。');
}
function explain(log) {
  if(/resource busy|access.*denied|permission denied|could not open port/i.test(log))return '串口打不开。先关掉 VS Code 的串口监视器，检查 USB 线再试。';
  if(/failed to connect|no serial data|wrong boot mode|timed out waiting/i.test(log))return '没连上开发板。检查数据线，按住 BOOT 再点连接，连上后松开。';
  if(/wrong --chip|unexpected chip|target.*does not match|chip is .*not /i.test(log))return '芯片型号和工程不一致。请检查设置和工程的 sdkconfig。';
  if(/led_strip|component registry|resolve components/i.test(log))return '请检查网络与组件管理器。彩灯需要 led_strip 组件，详细信息见运行记录。';
  if(/No module named|not found in PATH|not installed|No such file or directory.*python/i.test(log))return '工具环境不完整，请在家长设置中检查 ESP-IDF 安装。';
  return '这一步没有完成。展开运行记录可以看到详细原因。';
}
const activate=`_sprout_script="$1"
_sprout_python="$2"
set --
source "$_sprout_script" >&2 || exit 1
py="$_sprout_python"
if [ -z "$py" ]; then
  if [ -x "$IDF_PYTHON_ENV_PATH/bin/python" ]; then py="$IDF_PYTHON_ENV_PATH/bin/python"; else py=python3; fi
fi
"$py" -c 'import json,os,sys; print("__SPROUT_ENV__"+json.dumps(dict(python=sys.executable,env=dict(os.environ))))'`;
const identify=[
  'import importlib.metadata as meta, runpy, sys',
  'version=int(meta.version("esptool").split(".")[0])',
  'sys.argv=["esptool", "--port", sys.argv[1], "--no-stub", "read-mac" if version >= 5 else "read_mac"]',
  'runpy.run_module("esptool",run_name="__main__")'
].join('\n');
const monitor=[
  'import serial, sys',
  's=serial.Serial(port=None, baudrate=int(sys.argv[2]), timeout=0.15)',
  's.dtr=False',
  's.rts=False',
  's.port=sys.argv[1]',
  's.open()',
  'print(sys.argv[3], flush=True)',
  'while True:',
  '    data=s.read(4096)',
  '    if data:',
  '        sys.stdout.buffer.write(data)',
  '        sys.stdout.buffer.flush()'
].join('\n');

class Runner {
  constructor(send,home=os.homedir(),listPorts=ports){
    this.listPorts=listPorts;
    this.send=send; this.home=home; this.cache=null; this.current=null;
  }
  stage(kind,message){ this.send({kind,message}) }
  stop(){
    if(!this.current)return;
    this.current.cancel=true;
    const child=this.current.child;
    if(!child?.pid)return;
    const kill=sig=>{
      if(child.exitCode!==null||child.signalCode!==null)return;
      try{process.kill(-child.pid,sig)}catch{child.kill(sig)}
    };
    kill('SIGTERM');
    const t=setTimeout(()=>kill('SIGKILL'),2200);
    child.once('close',()=>clearTimeout(t));
  }
  run(file,args,options={},channel='log',timeout=0) {
    const job=this.current;
    if(job.cancel)throw Error('已停止');
    return new Promise((resolve,reject)=>{
      let tail='',expired=false;
      const child=job.child=spawn(file,args,{...options,stdio:['ignore','pipe','pipe'],detached:true});
      const timer=timeout && setTimeout(()=>{expired=true;this.stop()},timeout);
      for(const pipe of [child.stdout,child.stderr]) {
        const decoder=new StringDecoder('utf8');
        pipe.on('data',bytes=>{
          const message=decoder.write(bytes).replace(/\x1b\[[0-9;?]*[a-zA-Z]/g,'');
          tail=(tail+message).slice(-262144);
          if(channel)this.stage(channel,message);
        });
      }
      child.once('error',reject);
      child.once('close',code=>{
        clearTimeout(timer); job.child=null;
        if(expired)reject(Error('等待超时，请检查环境和 USB 连接。'));
        else if(job.cancel)reject(Error('已停止'));
        else if(code===0)resolve(tail);
        else {
          if(!channel && !tail.includes('__SPROUT_ENV__'))this.stage('log',tail);
          reject(Error(explain(tail)));
        }
      });
    });
  }
  async environment(kit,reload) {
    if(!kit)throw Error('请先到家长设置中选择 ESP-IDF。');
    if(!reload && this.cache?.key===JSON.stringify(kit))return this.cache;
    this.stage('stage','正在准备 ESP-IDF');
    const env={...process.env,PATH:'/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin:'+(process.env.PATH||''),LANG:'en_US.UTF-8',PYTHONUTF8:'1',PYTHONUNBUFFERED:'1',IDF_PATH:kit.root};
    if(kit.python)env.PATH=path.dirname(kit.python)+path.delimiter+env.PATH;
    delete env.IDF_TARGET;
    delete env.PYTHONHOME;
    const data=await this.run('/bin/bash',['--noprofile','--norc','-c',activate,'sprout',kit.script,kit.python],{cwd:kit.root,env},null,90000);
    const json=data.split('__SPROUT_ENV__')[1]?.split('\n')[0];
    if(!json)throw Error('ESP-IDF 环境没有激活，请在家长设置里重新选择。');
    const result=JSON.parse(json);
    delete result.env.IDF_TARGET;
    result.key=JSON.stringify(kit);
    result.root=kit.root;
    result.idf=path.join(kit.root,'tools/idf.py');
    return this.cache=result;
  }
  async execute({action,port,baud,project,language},kit,external) {
    if(this.current)throw Error('请等当前任务完成或先点停止。');
    if(!['check','build','flash','monitor','detect'].includes(action))throw Error('未知操作');
    if(['flash','monitor','detect'].includes(action)&&!this.listPorts().includes(port))throw Error('请插入开发板并选择正确的 USB 串口。');
    this.current={};
    try {
      const {env,python,idf}=await this.environment(kit,action==='check');
      if(action==='check') {
        const version=await this.run(python,[idf,'--version'],{env,cwd:kit.root},'log',60000);
        return {message:version.trim().split('\n').pop()+' 已就绪'};
      }
      if(action==='detect'){
        this.stage('stage','正在识别芯片');
        const output=await this.run(python,['-c',identify,port],{env,cwd:kit.root},'log',25000);
        const target=detect(output);
        if(!target)throw Error('未能确认芯片型号，请检查运行记录或手动选择。');
        return {message:'已识别 '+Projects.targets[target],target};
      }
      if(action==='monitor'){
        if(![9600,57600,115200,230400,460800,921600].includes(baud))throw Error('波特率无效。');
        this.stage('stage','正在监听串口');
        await this.run(python,['-u','-c',monitor,port,String(baud),language==='en'?'Port opened':'串口已打开'],{env,cwd:kit.root},'serial');
        return {message:'串口已关闭'};
      }
      const target=project.target;
      if(!Object.hasOwn(Projects.targets,target))throw Error('请选择芯片型号。');
      let cwd=external;
      if(!external){
        Projects.validate(project);
        verifyLed(project);
        const kitName=Buffer.from(kit.root).toString('base64url').slice(-100);
        cwd=path.join(this.home,'SproutLab','.work',kitName,target,Projects.needsStrip(project)?'strip':'simple');
        writeProject(cwd,project);
      }
      const opts={cwd,env:{...env,IDF_TARGET:target}};
      this.stage('stage','正在编译，第一次会久一些');
      await this.run(python,[idf,'build'],opts);
      if(action==='flash'){
        if(!this.listPorts().includes(port))throw Error('开发板已断开，请重新连接。');
        this.current.writing=true;
        this.stage('stage','正在写入，请保持 USB 连接');
        // Some USB-UART adapters lose packets above 115200 on classic ESP32.
        const speed=target==='esp32'?['-b','115200']:[];
        await this.run(python,[idf,'-p',port,...speed,'flash'],opts);
      }
      return {message:action==='flash'?'写入成功，程序已启动！':'编译成功！'};
    } finally { this.current=null }
  }
}
module.exports={Runner,installations,ports,detect,explain,writeProject,verifyLed};
