// Render the application mark to the PNG sizes used by ICNS.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try{
    const page=await browser.newPage();
    const mark=fs.readFileSync('src/ui/mark.svg').toString('base64');
    await page.setContent(`<style>
      body{margin:0;display:grid;place-items:center;height:100vh}
      div{width:82vw;height:82vh;display:grid;place-items:center;border-radius:23%;background:linear-gradient(155deg,#d6fcff,#8aebdf 52%,#34b69f);box-shadow:0 2.4vw 4vw #103f5440,inset 0 .8vw 1vw #fcffffaa,inset 0 -.5vw 1vw #185d7750}
      img{width:68vw;transform:translateY(-1.1vw);filter:drop-shadow(0 2vw 1vw #115e6740)}
    </style><div><img src="data:image/svg+xml;base64,${mark}"></div>`);
    const parts=[];
    for(const [kind,size] of Object.entries({icp4:16,icp5:32,icp6:64,ic07:128,ic08:256,ic09:512,ic10:1024})){
      await page.setViewportSize({width:size,height:size});
      const png=await page.screenshot({omitBackground:true});
      const head=Buffer.alloc(8);head.write(kind);head.writeUInt32BE(8+png.length,4);
      parts.push(head,png);
    }
    const body=Buffer.concat(parts),header=Buffer.alloc(8);
    header.write('icns');header.writeUInt32BE(body.length+8,4);
    fs.writeFileSync('scripts/sprout.icns',Buffer.concat([header,body]));
  }finally{await browser.close()}
})();
