const {chromium}=require('playwright-core');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
  fs.mkdirSync('.dev/manual',{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1152,height:748},deviceScaleFactor:1.6,colorScheme:'light'});
    page.setDefaultTimeout(3500);
    await page.goto(pathToFileURL(path.resolve('src/ui/index.html')).href);
    async function take(name,sel){
      await page.waitForTimeout(280);
      const options={path:'.dev/manual/'+name+'.png'};
      if(sel)await page.locator(sel).screenshot(options);
      else await page.screenshot(options);
    }
    await page.click('#pause');
    await take('home');
    await page.click('[data-lesson="say"]');
    await page.fill('#words','Asher，出发！');
    await take('say');
    await page.click('[data-lesson="blink"]');
    await page.locator('#field-on').evaluate(e=>{e.value=1200;e.dispatchEvent(new Event('input'))});
    await page.locator('#field-off').evaluate(e=>{e.value=300;e.dispatchEvent(new Event('input'))});
    await page.click('#pause');
    await take('tune','.tune');
    await page.click('[data-mode="blocks"]');
    await take('blocks','#blocks');
    await page.click('[data-mode="code"]');
    await page.click('#blankCode');
    await page.click('#confirm');
    await take('code','#code');
    await page.click('#save');
    await page.fill('#workName','我的第一句问候');
    await page.evaluate(()=>document.activeElement.blur());
    await take('save','#modal');
    await page.click('#yesSave');
    await page.click('#works');
    await take('works','#modal');
    await page.click('#close');
    await page.click('#settings');

    const clip=await page.evaluate(()=>{
      const rects=Array.from(document.querySelectorAll('#content label'),v=>v.getBoundingClientRect());
      const first=rects[0],last=rects[rects.length-1];
      return {x:first.x-8,y:first.y-8,width:first.width+16,height:last.bottom-first.y+16};
    });
    await page.screenshot({path:'.dev/manual/settings.png',clip});
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

