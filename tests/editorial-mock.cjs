const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const base='http://127.0.0.1:8765/';let rows=[],isEditor=true;
 const now=()=>new Date().toISOString();
 await ctx.route('**/backend-config.json',route=>route.fulfill({json:{enabled:true,url:'https://mock.supabase.co',publishableKey:'sb_publishable_MOCK'}}));
 await ctx.route('https://mock.supabase.co/**',async route=>{
 const req=route.request(),u=new URL(req.url()),method=req.method();const authorized=req.headers().authorization==='Bearer MOCK';
 if(method==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'}});
 const reply=(json,status=200)=>route.fulfill({status,json,headers:{'access-control-allow-origin':'*'}});
 if(u.pathname==='/auth/v1/token')return reply({access_token:'MOCK',expires_in:3600});
 if(u.pathname==='/auth/v1/logout')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
 if(u.pathname==='/rest/v1/nm_editors')return reply(authorized&&isEditor?[{user_id:'test-editor'}]:[]);
 if(u.pathname==='/rest/v1/nm_entries'){
  if(method==='GET')return reply(authorized&&isEditor?rows:rows.filter(r=>r.status==='published'));
  if(!authorized||!isEditor)return reply({message:'denied'},403);
  const payload=req.postDataJSON();
  if(method==='POST'){const row={...payload,id:'test-id',created_at:now()};rows.push(row);return reply([row],201);}
  if(method==='PATCH'){const id=u.searchParams.get('id').replace('eq.','');const row=rows.find(r=>r.id===id);if(!row)return reply([]);Object.assign(row,payload);return reply([row]);}
 }
 return reply({message:'unhandled'},404);
 });
 await p.goto(base+'admin.html');await p.locator('[data-lang="en"]').click();await p.locator('[name=email]').fill('editor@example.test');await p.locator('[name=password]').fill('test-password');
 isEditor=false;await p.getByRole('button',{name:'Sign in'}).click();await p.waitForFunction(()=>document.querySelector('#admin-status').textContent.includes('no editorial permissions'));assert.equal(await p.getByRole('button',{name:'New entry'}).count(),0);
 isEditor=true;await p.locator('[name=email]').fill('editor@example.test');await p.locator('[name=password]').fill('test-password');await p.getByRole('button',{name:'Sign in'}).click();await p.getByRole('button',{name:'New entry'}).click();
 const payload={title_ro:'Test editorial <script>alert(1)</script>',title_en:'Editorial test <script>alert(1)</script>',summary_ro:'Rezumat sintetic',summary_en:'Synthetic summary',body_ro:'Text.',body_en:'Body.'};
 for(const [k,v] of Object.entries(payload))await p.locator('[name='+k+']').fill(v);
 await p.getByRole('button',{name:'Save draft'}).click();await p.waitForFunction(()=>document.querySelector('#admin-status').textContent==='Entry saved.');assert.equal(rows[0].status,'draft');
 const guest=await ctx.newPage();await guest.goto(base+'blog.html');assert.equal(await guest.locator('.dynamic-story').count(),0);
 await p.getByRole('button',{name:'Edit',exact:true}).click();p.once('dialog',d=>d.accept());await p.getByRole('button',{name:'Publish',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#admin-status').textContent==='Entry saved.');assert.equal(rows[0].status,'published');
 await guest.reload();await guest.locator('.dynamic-story').waitFor();assert.equal(await guest.locator('.dynamic-story script').count(),0);assert((await guest.locator('.dynamic-story h2').textContent()).includes('<script>'));await guest.locator('.dynamic-story a').click();await guest.locator('#entry-detail h1').waitFor();await guest.waitForFunction(()=>document.querySelector('#entry-detail h1').textContent.includes('Editorial test'));assert.equal(await guest.locator('#entry-detail script').count(),0);
 await p.getByRole('button',{name:'Edit',exact:true}).click();p.once('dialog',d=>d.accept());await p.getByRole('button',{name:'Archive',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#admin-status').textContent==='Entry saved.');assert.equal(rows[0].status,'archived');
 await guest.goto(base+'blog.html');assert.equal(await guest.locator('.dynamic-story').count(),0);
 await p.getByRole('button',{name:'Sign out'}).click();await p.getByRole('button',{name:'Sign in'}).waitFor();assert.deepEqual(errors,[]);await browser.close();
 console.log('PASS mock editorial: unauthorized account blocked, create draft, public feed unchanged, publish, guest detail, safe literal rendering, archive, logout. Live RLS not tested.');
})().catch(err=>{console.error(err);process.exit(1)});
