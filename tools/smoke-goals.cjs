const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 try{
 for(const width of [320,390,1366]){
  const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.argv[2]||'http://127.0.0.1:8769');await page.locator('.next-goal').waitFor();
  assert.equal(await page.locator('.next-goal').getAttribute('data-goal'),'first');
  await page.evaluate(()=>{profile.history=[{ending:'Успешное возвращение',reward:{qualified:true}}];profile.owned.seal_sun=1;drawHome()});
  assert.equal(await page.locator('.next-goal').getAttribute('data-goal'),'seal');
  for(const lang of ['ru','en','de','fr','es','pt','it','tr']){
   await page.evaluate(lang=>{const s=document.querySelector('#game-language');s.value=lang;s.dispatchEvent(new Event('change'))},lang);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const info=await page.locator('.next-goal').evaluate(e=>({text:e.innerText,over:[e,...e.querySelectorAll('.next-goal-copy,.next-goal-action,.next-goal-progress')].filter(el=>el.scrollWidth>el.clientWidth+3).map(el=>el.className),display:getComputedStyle(e).display}));
   assert.equal(info.display,'grid');assert.deepEqual(info.over,[],width+' '+lang+' '+JSON.stringify(info));
   if(lang!=='ru')assert.doesNotMatch(info.text,/[А-Яа-яЁё]/,lang+' '+info.text);
  }
  await page.evaluate(()=>{document.querySelector('.next-goal-action').click()});
  assert(await page.evaluate(()=>preparing&&plannedRegion==='island'));
  assert.deepEqual(errors,[]);
  await page.close();
 }
 }finally{await browser.close()}
 console.log('PASS: 24 viewport/language combinations, real navigation to preparation, no runtime errors');
})().catch(e=>{console.error(e);process.exitCode=1});
