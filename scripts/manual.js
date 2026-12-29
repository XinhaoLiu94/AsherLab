const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const read=p=>fs.readFileSync(p,'utf8');
const embed=(p,type)=>'data:image/'+type+';base64,'+fs.readFileSync(p).toString('base64');
function source(pictures,icon) {
  let html=read('scripts/manual.html').replace(/pic:(\w+)/g,(_,id)=>pictures(id));
  let index=0;
  html=html.replace(/(<section class="page" id="p\d+">)/g,tag=>{
    index++;
    return tag+'<header><strong><img src="'+icon+'" alt="">Asher实验室</strong><span>用户使用手册　·　经典 ESP32</span></header>'+
      '<footer><span>Asher实验室　 /　 Intel Mac　·　1.1.0</span><b>0'+index+'　/　08</b></footer>';
  });
  return html;
}
async function generate(){
  const html=source(id=>embed('.dev/manual/'+id+'.png','png'),embed('src/ui/mark.svg','svg+xml'));
  const name='dist/Asher实验室-用户使用手册';
  fs.writeFileSync(name+'.html',html);
  const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:900,height:1130}});
    await page.emulateMedia({media:'print'});
    await page.goto(pathToFileURL(path.resolve(name+'.html')).href);
    await page.evaluate(()=>document.fonts.ready);
    const check=await page.evaluate(()=>({
      gaps:Array.from(document.querySelectorAll('section'),s=>Math.floor(s.querySelector('footer').getBoundingClientRect().y-s.lastElementChild.getBoundingClientRect().bottom)),
      badLinks:Array.from(document.querySelectorAll('a[href^="#"]')).filter(a=>!document.querySelector(a.hash)).length,
      badImages:Array.from(document.images).filter(i=>i.naturalWidth===0).length
    }));
    console.log(check);
    const pdf=await page.pdf({path:name+'.pdf',preferCSSPageSize:true,printBackground:true,tagged:true,outline:true});
    const count=pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length;
    console.log(count,'pages,',pdf.length,'bytes');
    for(const id of [1,2,3,4,5,6,7,8])await page.locator('#p'+id).screenshot({path:'.dev/manual/p'+id+'.png'});
    if(check.gaps.some(n=>n<5)||check.badLinks||check.badImages||count!==8)throw Error('manual verification failed');
  }finally{await browser.close()}
}
module.exports={source};
if(require.main===module)generate().catch(e=>{console.error(e);process.exitCode=1});
