// Run against a local test server: node tools/smoke-locales.cjs http://localhost:8765
// Playwright + Chromium must be installed. Fresh browser context per viewport/language.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||'http://localhost:8765';
const sizes=[[320,568],[390,844],[768,1024],[844,390],[1366,768]];
const locales=['ru','en','de','fr','es','pt-BR','it','tr'];
const selectors=['.home-hero-head','.home-action','.home-stat','.region-copy','.shop-product-copy','.shop-buy','.museum-category','.museum-card','.journal-trip-summary','.daily-entry','.exp-title','.exp-choice-copy','.exp-costs','.exp-meter-line','.exp-supply','.packing-selection','.mobile-action','.settings-actions button','.language-setting select'];
(async()=>{
 const options={headless:true,args:['--no-sandbox']};if(process.env.CHROMIUM_PATH)options.executablePath=process.env.CHROMIUM_PATH;
 const browser=await chromium.launch(options);const failures=[];
 try{
 for(const [width,height] of sizes)for(const locale of locales){
  const ctx=await browser.newContext({locale,viewport:{width,height},hasTouch:width<850,reducedMotion:'reduce'});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(url);await page.waitForFunction(()=>document.documentElement.lang!=='ru'||!!document.querySelector('#home[data-view]'));
   await page.evaluate(()=>{const s=document.querySelector('#game-language');s.value=navigator.language.startsWith('pt')?'pt':navigator.language.slice(0,2);s.dispatchEvent(new Event('change'))});
   async function audit(screen){
    // wait for mutation translation, font layout, and resize observation
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const result=await page.evaluate(sel=>{
     const items=[...document.querySelectorAll(sel.join(','))].filter(e=>e.getClientRects().length&&e.clientWidth>0);
     return {lang:document.documentElement.lang,wide:document.documentElement.scrollWidth>innerWidth+2,overflow:items.filter(e=>e.scrollWidth>e.clientWidth+3).map(e=>({class:e.className,text:e.textContent.trim().slice(0,80),extra:e.scrollWidth-e.clientWidth})),bars:[...document.querySelectorAll('.mobile-quickbar')].filter(e=>e.getClientRects().length).map(e=>({height:e.getBoundingClientRect().height,space:parseFloat(getComputedStyle(e.parentElement).paddingBottom)}))};
    },selectors);
    if(result.lang!==locale||result.wide||result.overflow.length||result.bars.some(b=>b.height>b.space))failures.push({width,height,locale,screen,...result});
   }
   await audit('home');
   for(const view of ['shop','museum','journal','daily','club']){await page.evaluate(v=>drawHome(v),view);await audit(view)}
   await page.evaluate(()=>{const d=document.querySelector('#game-settings');if(!d.open)d.showModal()});await audit('settings');await page.evaluate(()=>document.querySelector('#game-settings').close());
   await page.evaluate(()=>beginPrep('island'));await audit('packing');
   await page.evaluate(()=>{placed=[{id:'water',x:0,y:0,r:0}];$('depart').click()});await audit('expedition');
   if(errors.length)failures.push({width,height,locale,errors});
  }catch(e){failures.push({width,height,locale,error:String(e)})}finally{await ctx.close()}
 }
 }finally{await browser.close()}
 console.log(JSON.stringify({scenarios:sizes.length*locales.length,failures},null,2));assert.equal(failures.length,0);
})().catch(e=>{console.error(e);process.exitCode=1});
