'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {Runner,installations,detect,explain,writeProject,verifyLed}=require('../src/idf');
const P=require('../src/ui/projects');
const project=(lesson='blink',params=structuredClone(P.lessons[lesson].defaults))=>({lesson,params,target:'esp32',led:P.ledDefaults('esp32')});
function folder(){
  const dest=path.resolve('.dev');
  fs.mkdirSync(dest,{recursive:true});
  return fs.mkdtempSync(path.join(dest,'unit-'));
}
test('classic ESP32 detection, variants and unsupported models',()=>{
  for(const label of ['Chip is ESP32-D0WD-V3 (revision v3.1)','Chip type: ESP32-PICO-D4','Chip type:          ESP32-D0WDQ6 (revision v1.0)','Detecting chip type... ESP32'])assert.equal(detect(label),'esp32');
  assert.equal(detect('Detecting chip type... ESP32-S3'),'esp32s3');
  assert.equal(detect('Chip type: ESP32-C3 (QFN32)'),'esp32c3');
  assert.equal(detect('Chip type: ESP32-C61'),'');
  assert.equal(detect('esptool failed to connect'),'');
});
test('all lab lessons and corresponding programs produce equal C',()=>{
  for(const id of ['blink','say','dice','timer','color']){
    const p=project(id);
    assert.equal(P.generate(p),P.generate(project('blocks',P.program(p))));
    assert.match(P.files(p)['main/main.c'],/void app_main\(void\)/);
    assert.match(P.files(p)['sdkconfig.defaults'],/CONFIG_IDF_TARGET="esp32"/);
  }
});
test('quoted serial text stays in a C string and does not become a format',()=>{
  const p=project('say',{words:'"\\你好 %s\n?x',wait:1100});
  const c=P.generate(p);
  assert.ok(c.includes('puts("\\"\\\\你好 %s \\?x");'));
  assert.ok(!c.includes('printf('));
  assert.ok(c.includes('pdMS_TO_TICKS(1100)'));
});
test('classic GPIO pin checks and low-active outputs',()=>{
  const p=project();
  verifyLed(p);
  assert.match(P.generate(p),/#define LED_PIN 2/);
  assert.match(P.generate(p),/gpio_set_level\(LED_PIN, 1\)/);
  p.led.kind='low';
  assert.equal(P.generate(p).match(/gpio_set_level\(LED_PIN, (\d)/)[1],'0');
  for(const pin of [1,3,6,7,8,9,10,11,24,34,39]){
    p.led.pin=pin;
    assert.throws(()=>verifyLed(p),/GPIO/);
  }
});
test('RGB hardware requires explicit selection and a managed dependency',()=>{
  const p=project('color');
  assert.throws(()=>verifyLed(p),/WS2812/);
  p.led.kind='rgb';verifyLed(p);
  assert.match(P.files(p)['main/idf_component.yml'],/led_strip/);
  assert.equal(P.files(project())['main/idf_component.yml'],undefined);
  assert.match(P.generate(p),/led_strip_refresh/);
});
test('blocks handle nested loops with bounded output, yield, and invalid input',()=>{
  const p=project('blocks',{loop:true,steps:[{op:'repeat',n:10,body:[{op:'repeat',n:4,body:[{op:'light',on:true}]}]}]});
  assert.match(P.generate(p),/i2 < 10/);assert.match(P.generate(p),/i3 < 4/);
  assert.match(P.generate(p),/vTaskDelay\(1\)/);
  p.params.steps[0].n=1000;assert.throws(()=>P.generate(p),/参数/);
  assert.throws(()=>P.generate({...project(),target:'../extra'}),/参数/);
  assert.throws(()=>P.generate(project('blocks',{loop:true,steps:[{op:'unknown'}]})),/参数/);
});
test('EIM discovery and classic installations use configured interpreter and script',()=>{
  const home=folder();
  const base=path.join(home,'.espressif/tools'),root=path.join(home,'.espressif/v5.5/esp-idf');
  const python=path.join(base,'python'), activationScript=path.join(base,'activate.sh');
  const classic=path.join(home,'esp/esp-idf');
  for(const dir of [base,root,classic])fs.mkdirSync(path.join(dir,'tools'),{recursive:true});
  for(const p of [python,activationScript,...[root,classic].flatMap(dir=>['tools/idf.py','export.sh'].map(n=>path.join(dir,n)))])fs.writeFileSync(p,'');
  fs.writeFileSync(path.join(base,'eim_idf.json'),JSON.stringify({idfInstalled:[{path:root,activationScript,python}]}));
  const kits=installations(home,'',{});
  assert.deepEqual(kits,[{root,script:activationScript,python},{root:classic,script:path.join(classic,'export.sh'),python:''}]);
});
test('Finder launch picks a matching classic IDF Python and ignores unrelated versions',()=>{
  const home=folder(),root=path.join(home,'esp/esp-idf');
  fs.mkdirSync(path.join(root,'tools/cmake'),{recursive:true});
  fs.writeFileSync(path.join(root,'tools/idf.py'),'');
  fs.writeFileSync(path.join(root,'export.sh'),'');
  fs.writeFileSync(path.join(root,'tools/cmake/version.cmake'),'set(IDF_VERSION_MAJOR 6)\nset(IDF_VERSION_MINOR 1)\n');
  const add=name=>{
    const bin=path.join(home,'.espressif/python_env',name,'bin');
    fs.mkdirSync(bin,{recursive:true});
    fs.writeFileSync(path.join(bin,'python3'),'');
    return path.join(bin,'python3');
  };
  add('idf6.2_py3.14_env');
  assert.equal(installations(home,'',{})[0].python,'');
  add('idf6.1_py3.9_env');
  const good=add('idf6.1_py3.13_env');
  assert.equal(installations(home,'',{})[0].python,good);
});
test('export preserves other files and only changes managed code',()=>{
  const dir=folder();
  fs.writeFileSync(path.join(dir,'readme'),'mine');
  const p=project();
  writeProject(dir,p);p.params.on=800;writeProject(dir,p);
  assert.match(fs.readFileSync(path.join(dir,'main/main.c'),'utf8'),/TICKS\(800\)/);
  assert.equal(fs.readFileSync(path.join(dir,'readme'),'utf8'),'mine');
});
const port='/dev/cu.usbserial-test';
const kit={root:'/fake/esp-idf'};
function stub(){
  const r=new Runner(()=>{},folder(),()=>[port]);
  r.environment=async()=>({python:'python',env:{},idf:'idf.py'});
  r.calls=[];
  r.run=async(file,args,opts)=>{
    r.calls.push({file,args,opts});
    return 'Chip is ESP32-D0WD-V3 (revision v3.0)';
  };
  return r;
}
test('flash sends exact argument vectors after successful build, with no set-target or erase',async()=>{
  const r=stub();
  assert.equal((await r.execute({action:'detect',port},kit)).target,'esp32');
  await r.execute({action:'flash',port,project:project()},kit);
  const [,build,flash]=r.calls;
  assert.deepEqual(build.args,['idf.py','build']);
  assert.deepEqual(flash.args,['idf.py','-p',port,'-b','115200','flash']);
  assert.equal(flash.opts.env.IDF_TARGET,'esp32');
  assert.equal(build.opts.cwd,flash.opts.cwd);
  assert.ok(fs.existsSync(path.join(build.opts.cwd,'main/main.c')));
  await assert.rejects(()=>r.execute({action:'monitor',port:'/dev/cu.invalid',baud:115200},kit),/串口/);
});
test('failure, missing serial connection and busy job each prevent flashing',async()=>{
  const r=stub();
  const job={action:'flash',port,project:project()};
  r.run=async(_,args)=>{r.calls.push(args);throw Error('build failed')};
  await assert.rejects(()=>r.execute(job,kit),/build failed/);
  assert.deepEqual(r.calls,[['idf.py','build']]);
  assert.equal(r.current,null);
  r.run=async(_,args)=>{r.calls.push(args);r.listPorts=()=>[]};
  await assert.rejects(()=>r.execute(job,kit),/断开/);
  assert.equal(r.calls.length,2);
  r.current={};await assert.rejects(()=>r.execute(job,kit),/当前任务/);
  assert.match(explain('Could not open port: resource busy'),/串口/);
});
test('real child process runner handles logs, failing status and stop',async()=>{
  let log='';
  const r=new Runner(e=>log+=e.message);
  r.current={};
  await r.run(process.execPath,['-e','console.log("中文输出")']);
  assert.match(log,/中文输出/);
  await assert.rejects(()=>r.run(process.execPath,['-e','process.exit(1)']),/没有完成/);
  const running=r.run(process.execPath,['-e','setInterval(()=>{},5000)']);
  r.stop();await assert.rejects(running,/已停止/);
});

