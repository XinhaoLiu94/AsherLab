'use strict';
const {_electron}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
(async()=>{
 const userData=fs.mkdtempSync(path.resolve('.dev/gui-test-'));
 delete process.env.ELECTRON_RUN_AS_NODE;
 const electron=await _electron.launch({executablePath:process.env.ELECTRON_PATH||path.resolve('.dev/win/electron.exe'),
    args:['--user-data-dir='+userData,'--disable-gpu',path.resolve(process.env.TEST_APP||'.')],timeout:20000});
 try{
   const win=await electron.firstWindow();
   win.on('console',m=>console.log('console',m.type(),m.text().slice(0,300)));
   win.on('pageerror',e=>console.error(e));
   await win.waitForTimeout(1000);
   console.log('loaded',win.url(),await win.title());
   await win.waitForSelector('#lessons button',{timeout:4500});
   assert.equal(await win.title(),'Asher实验室');
   const status=await win.evaluate(()=>desktop.call('status'));
   assert.ok(Array.isArray(status.ports)&&Array.isArray(status.kits));
   assert.equal(await win.evaluate(()=>typeof window.require),'undefined');
   await win.click('#settings');
   await win.waitForSelector('#kit',{timeout:3000});
   await win.click('#done');
   const choose=accelerator=>electron.evaluate(({Menu},key)=>{
     const item=Menu.getApplicationMenu().items.flatMap(i=>i.submenu?.items||[]).find(i=>i.accelerator===key);
     if(!item)throw Error('menu missing: '+key);
     item.click();
   },accelerator);
   await win.click('[data-language="en"]');
   await win.waitForFunction(()=>document.title==='Asher Lab');
   assert.ok(await electron.evaluate(({Menu})=>Menu.getApplicationMenu().items.some(it=>it.label==='Board')));
   await choose('CmdOrCtrl+2');
   await win.waitForSelector('#blocks',{timeout:3500});
   await win.click('[data-language="zh"]');
   await win.waitForFunction(()=>document.title==='Asher实验室');
   await choose('CmdOrCtrl+3');
   await win.waitForSelector('.CodeMirror',{timeout:3500});
   assert.match(await win.inputValue('#source'),/LED_PIN 2/);
   await choose('CmdOrCtrl+S');
   await win.waitForSelector('#workName',{timeout:2500});
   await win.click('#yesSave');
   await win.click('#works');
   await win.waitForSelector('[data-work="0"]',{timeout:2500});
   await win.click('#close');
   await win.click('#connect');
   await win.waitForSelector('#ports',{timeout:3000});
   await win.click('#close');
   console.log('Electron sandbox, IPC, native menus, saving and views OK.');
 } finally {await electron.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
