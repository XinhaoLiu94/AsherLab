'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const {Runner}=require('../src/idf');
const windows=process.platform==='win32';
const bash=windows?'C:/Program Files/Git/bin/bash.exe':'/bin/bash';

test('Bash activation, Python invocation and generated project using a stand-in idf.py',{skip:!fs.existsSync(bash)},async()=>{
  fs.mkdirSync('.dev',{recursive:true});
  const home=fs.mkdtempSync(path.resolve('.dev/mock-'));
  const root=path.join(home,'sdk folder');
  fs.mkdirSync(path.join(root,'tools'),{recursive:true});
  const script=path.join(root,'export.sh');
  const python=execFileSync(windows?'python':'python3',['-c','import sys; print(sys.executable)'],{encoding:'utf8'}).trim();
  fs.writeFileSync(script,'export TEST_ACTIVATED="yes"\necho activated\n');
  fs.writeFileSync(path.join(root,'tools','idf.py'),[
    'import os, sys, pathlib',
    'assert os.environ["TEST_ACTIVATED"]=="yes"',
    'if sys.argv[1]=="--version": print("ESP-IDF test"); sys.exit(0)',
    'assert os.environ["IDF_TARGET"]=="esp32"',
    'assert "LED_PIN 2" in pathlib.Path("main/main.c").read_text(encoding="utf-8")',
    'if sys.argv[1]=="build": pathlib.Path("built").touch()',
    'else: assert pathlib.Path("built").exists() and sys.argv[-1]=="flash"',
    'print("fake-" + sys.argv[-1])',
  ].join('\n'));
  const kit={root,script,python},port='test-only';
  let log='';
  const runner=new Runner(e=>log+=e.message,home,()=>[port]);
  if(windows){
    const original=runner.run.bind(runner);
    runner.run=(file,args,opts,...rest)=>{
      if(file==='/bin/bash'){
        file=bash;
        args=args.map(s=>s===script||s===python?s.replaceAll('\\','/'):s);
        opts.env.PATH=process.env.PATH;
      }
      return original(file,args,opts,...rest);
    };
  }
  const check=await runner.execute({action:'check'},kit);
  assert.match(check.message,/ESP-IDF test/);
  const project={lesson:'blink',params:{on:500,off:300},target:'esp32',led:{kind:'high',pin:2}};
  await runner.execute({action:'flash',port,project},kit);
  assert.match(log,/fake-build[\s\S]+fake-flash/);
  assert.doesNotMatch(log,/__SPROUT_ENV__/);
});
