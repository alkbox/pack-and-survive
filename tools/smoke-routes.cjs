const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const width of [320,390,768,1280,1440]){
  const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost:8765');await page.locator('.home-action').waitFor();
  await page.evaluate(()=>{GuideUI.mark('done');drawHome()});
  const meta=await page.locator('.home-bag-meta').boundingBox(),start=await page.locator('.home-action .home-start').boundingBox();
  assert(meta.y+meta.height<=start.y, 'home overlap '+width);
  assert(await page.locator('.region-card>img').first().evaluate(async e=>{await e.decode();return e.naturalWidth>0&&!!e.currentSrc}));
  if(width===390||width===1280)await page.screenshot({path:'/tmp/alkor24-home-'+width+'.png',fullPage:true});
  await page.evaluate(()=>{beginPrep('island');placed=[{id:'water',x:0,y:0,r:0}];$('depart').click()});
  await page.locator('.exp-route-grid').waitFor();
  assert.equal(await page.locator('.exp-route-card').count(),3);
  assert.equal(await page.locator('.exp-route-locked').count(),2);
  assert(await page.locator('.exp-route-locked').first().isHidden());
  assert(await page.locator('.exp-route-art').evaluateAll(async cards=>{await Promise.all(cards.map(x=>x.decode()));return cards.every(x=>x.naturalWidth>0)}));
  assert(await page.evaluate(()=>[...document.querySelectorAll('.exp-route-card')].every(e=>e.scrollWidth<=e.clientWidth+1)));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(width===390||width===1280)await page.screenshot({path:'/tmp/alkor24-route-'+width+'.png',fullPage:true});
  await page.locator('.exp-locked-routes summary').click();assert(await page.locator('.exp-route-locked').first().isVisible());assert(await page.locator('.exp-route-locked').first().isDisabled());
  await page.locator('[data-guide="choice:0"]').click();await page.locator('[data-guide="pack"]').waitFor();
  await page.locator('[data-guide="pack"]').click();await page.locator('[data-guide-cell]').click();assert.equal(await page.locator('.exp-artifact').count(),1);
  await page.locator('.exp-retreat').click();await page.locator('#game-modal-accept').click();await page.locator('.exp-receipt').waitFor();
  await page.locator('[data-guide="return"]').click();await page.locator('.home-action').waitFor();
  assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+'px');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
