// Finder positions the app, Applications link and guide on top of this background.
const fs = require('node:fs');
const {chromium} = require('playwright-core');
const {resolve} = require('node:path');
const version = require('../package.json').version;
const mark = fs.readFileSync('src/ui/mark.svg').toString('base64');

(async () => {
  const folder = resolve('.dev', 'dmg-assets');
  fs.mkdirSync(folder, { recursive:true });
  const browser = await chromium.launch({
    headless:true,
    executablePath:process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  });
  try {
    for (const scale of [1, 2]) {
      const page = await browser.newPage({
        viewport:{ width:680, height:476 }, deviceScaleFactor:scale
      });
      await page.setContent(`<!doctype html><meta charset="utf-8">
      <style>
      *{box-sizing:border-box}
      body{margin:0;font:15px "Microsoft YaHei","PingFang SC",sans-serif;color:#182f44;
           background:linear-gradient(135deg,#f5fbff,#e5f3ff 63%,#e8faf7);height:476px}
      header{padding:21px 30px;display:flex;gap:9px;align-items:center;font-weight:700}
      header img{height:32px}header small{margin-left:auto;color:#557389;font:600 13px Arial}
      h1{font-size:24px;margin:2px auto 7px;text-align:center;font-weight:700}
      p{font:15px/1.45 Arial;color:#446783;margin:0;text-align:center}
      .arrow{position:absolute;left:271px;top:182px}
      .extras{position:absolute;top:318px;left:0;right:0;height:158px;background:#ffffffbf;
        border-top:1px solid #d4e6f1;padding-left:225px;display:flex;flex-direction:column;justify-content:center}
      .extras p{text-align:left;font-size:14px;margin-top:5px}
      .extras b{font-size:18px;margin-bottom:8px}
      </style>
      <header><img src="data:image/svg+xml;base64,${mark}">Asher实验室<small>Intel Mac　 ·　 ${version}</small></header>
      <h1>把 Asher实验室拖到「应用程序」</h1>
      <p>Drag Asher Lab to Applications.</p>
      <svg class="arrow" width="138" height="50" viewBox="0 0 138 50" fill="none">
        <path d="M8 25h3m17 0h5" stroke="#8cbff7" stroke-width="8" stroke-linecap="round"/>
        <path d="M51 25h74m-19-18 19 18-19 18" stroke="#087aff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <div class="extras"><b>第一次使用？</b>打开左侧手册，跟着第 3 页让开发板说话。
      <p>Open the guide to try your first experiment on page 3.</p></div>`);
      await page.screenshot({path:resolve(folder,scale===1?'install.png':'install@2x.png')});
      await page.close();
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
