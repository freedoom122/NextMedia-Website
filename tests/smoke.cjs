const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});const p=await ctx.newPage();
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 const base='http://127.0.0.1:8765/';
 for(const w of [1440,1024,768,390,320]){await p.setViewportSize({width:w,height:900});for(const h of ['index.html','about.html','team.html','work.html','blog.html','contact.html','admin.html','article.html','404.html']){
 await p.goto(base+h);await p.evaluate(()=>document.fonts.ready);assert.equal(await p.locator('h1').count(),1,h);
 for(const l of ['ro','en']){await p.locator('[data-lang="'+l+'"]').click();assert.equal(await p.locator('html').getAttribute('lang'),l);if(h==='index.html'){assert(await p.locator('.line > span').evaluateAll(a=>a.every(e=>Number(getComputedStyle(e).opacity)===1 && e.scrollWidth<=e.parentElement.clientWidth+1)),h+' '+l+' '+w+' headline clipped');}const geom=await p.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));assert(geom.scroll<=geom.w+1,h+' '+l+' '+w+' overflow '+JSON.stringify(geom));}
 }}
 await p.setViewportSize({width:390,height:844});await p.goto(base+'index.html');await p.locator('[data-lang="ro"]').click();await p.screenshot({path:'../nextmedia-mobile.png',fullPage:true});
 await p.locator('.menu-toggle').click();assert.equal(await p.locator('.menu-toggle').getAttribute('aria-expanded'),'true');await p.locator('#nav a[href="team.html"]').click();assert(/team.html$/.test(p.url()));
 await p.locator('.menu-toggle').click();await p.keyboard.press('Escape');assert.equal(await p.locator('.menu-toggle').getAttribute('aria-expanded'),'false');assert(await p.locator('.menu-toggle').evaluate(el=>el===document.activeElement));
 await p.goto(base+'blog.html');await p.locator('#blog-search').fill('zzzzxyz');assert(await p.locator('#no-results').isVisible());await p.locator('#blog-search').fill('Bistrita');assert(await p.locator('[data-article]').isVisible());
 await p.goto(base+'work.html');await p.locator('[data-filter="interview"]').click();assert.equal(await p.locator('[data-filter="interview"]').getAttribute('aria-pressed'),'true');
 await p.locator('[data-lang="en"]').click();await p.goto(base+'contact.html');assert.equal(await p.locator('html').getAttribute('lang'),'en');
 await p.setViewportSize({width:1440,height:900});await p.goto(base+'index.html');await p.locator('[data-lang="ro"]').click();await p.screenshot({path:'../nextmedia-desktop.png',fullPage:true});await p.screenshot({path:'../nextmedia-hero.png'});
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS 9 routes × 5 viewports × 2 locales; mobile menu, search, filters, locale persistence; no console/network errors.');
})().catch(err=>{console.error(err);process.exit(1)});
