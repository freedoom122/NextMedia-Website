'use strict';
(()=>{
const lang=()=>document.documentElement.lang==='en'?'en':'ro';
const t=(ro,en)=>lang()==='en'?en:ro;
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!=null)a.textContent=text;return a};
const safeLink=(str)=>{try {const u=new URL(str);return u.protocol==='https:'?u.href:null;}catch{return null;}};
const MAX=100;
let config=null, token=null, expires=0, publicRows=[], adminRows=[], adminView=null, currentFilter=document.querySelector('[data-filter][aria-pressed=true]')?.dataset.filter||'all', adminBusy=false, adminSetup=false;
async function loadConfig(){
 const r=await fetch('backend-config.json',{cache:'no-store'});if(!r.ok)throw Error('Configuration unavailable');
 const c=await r.json();if(!c.enabled)return null;
 const u=new URL(c.url);
 if(u.protocol!=='https:'||!u.hostname.endsWith('.supabase.co')||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('Invalid backend origin');
 if(typeof c.publishableKey!=='string'||!c.publishableKey.startsWith('sb_publishable_'))throw Error('Invalid public key');
 return {url:u.origin,key:c.publishableKey};
}
async function request(path,{method='GET',body,auth=false,prefer,signal}={}){
 if(!config)throw Error(t('Serviciul editorial nu este configurat.','Editorial service is not configured.'));
 if(auth&&(!token||Date.now()>=expires)){token=null;expires=0;throw Error(t('Sesiunea a expirat. Autentifică-te din nou.','Session expired. Sign in again.'));}
 const headers={apikey:config.key};
 if(auth)headers.Authorization='Bearer '+token;
 if(body!==undefined)headers['Content-Type']='application/json';
 if(prefer)headers.Prefer=prefer;
 const r=await fetch(config.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:signal||AbortSignal.timeout(15000)});
 if(r.status===401&&auth){token=null;expires=0;throw Error(t('Sesiune nevalidă. Autentifică-te din nou.','Invalid session. Sign in again.'));}
 if(!r.ok)throw Error(t('Cererea a eșuat. Verifică permisiunile și încearcă din nou.','Request failed. Check permissions and try again.')+' ('+r.status+')');
 return r.status===204?null:r.json();
}
function createStory(row){
 const a=el('article','story-row dynamic-story');a.dataset.article=[row.title_ro,row.title_en,row.summary_ro,row.summary_en].join(' ');
 if(row.category)a.dataset.category=row.category;
 const date=new Date(row.published_at);const d=el('div','story-date',Number.isNaN(date.getTime())?'—':String(date.getDate()).padStart(2,'0'));d.append(el('span','',Number.isNaN(date.getTime())?'':String(date.getMonth()+1).padStart(2,'0')+' / '+date.getFullYear()));a.append(d);
 const text=el('div','story-content');text.append(el('p','kicker',row.kind==='work'?t('Proiect','Work'):row.kind==='announcement'?t('Anunț','Announcement'):t('Articol','Article')),el('h2','',row['title_'+lang()]),el('p','',row['summary_'+lang()]));a.append(text);
 const link=el('a','story-cta','↗');link.href='article.html?id='+encodeURIComponent(row.id);link.setAttribute('aria-label',t('Deschide articolul','Open entry')+': '+row['title_'+lang()]);a.append(link);return a;
}
function renderPublic(){
 const blog=document.querySelector('#blog-list');if(blog){blog.querySelectorAll('.dynamic-story').forEach(x=>x.remove());for(const row of publicRows.filter(r=>['article','announcement'].includes(r.kind)))blog.prepend(createStory(row));const search=document.querySelector('#blog-search');if(search)search.dispatchEvent(new Event('input'));}
 const work=document.querySelector('#work-list');if(work){work.querySelectorAll('.dynamic-story').forEach(x=>x.remove());const entries=publicRows.filter(r=>r.kind==='work'&&(currentFilter==='all'||r.category===currentFilter));const empty=work.querySelector('.empty-state');if(empty)empty.hidden=entries.length>0;for(const row of entries)work.append(createStory(row));}
 const team=document.querySelector('#team-grid');if(team){team.querySelectorAll('.dynamic-member').forEach(x=>x.remove());const members=publicRows.filter(r=>r.kind==='member');team.querySelectorAll('.team-slot:not(.dynamic-member)').forEach(x=>x.hidden=members.length>0);for(const row of members){const figure=el('figure','team-slot dynamic-member'),portrait=el('div','portrait');portrait.setAttribute('aria-hidden','true');portrait.append(el('span','',row['title_'+lang()].split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase()));const cap=el('figcaption','',row['title_'+lang()]);cap.append(el('p','',row['summary_'+lang()]));figure.append(portrait,cap);team.append(figure);}}
 const detail=document.querySelector('#entry-detail');if(detail){detail.replaceChildren();const id=new URLSearchParams(location.search).get('id');const row=publicRows.find(r=>r.id===id);if(!row){detail.append(el('h1','display-title',t('Material','Entry')),el('p','',t('Materialul nu este disponibil.','This entry is unavailable.')));return;}detail.append(el('h1','display-title',row['title_'+lang()]),el('p','prose',row['summary_'+lang()]));for(const para of row['body_'+lang()].split(/\n\s*\n/).filter(Boolean))detail.append(el('p','prose',para));const href=safeLink(row.external_url);if(href){const a=el('a','button ink',t('Vezi sursa / materialul ↗','View source / media ↗'));a.href=href;a.target='_blank';a.rel='noopener noreferrer';detail.append(a);}}
}
function field(name,type,labelRo,labelEn,value='',max=null){
 const wrap=el('label','field');wrap.append(el('span','',t(labelRo,labelEn)));const input=el(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.name=name;input.value=value||'';if(max)input.maxLength=max;wrap.append(input);return {wrap,input};
}
function selectField(name,labelRo,labelEn,options,value){
 const wrap=el('label','field');wrap.append(el('span','',t(labelRo,labelEn)));const input=el('select');input.name=name;for(const [v,ro,en] of options){const opt=el('option','',t(ro,en));opt.value=v;input.append(opt);}input.value=value;wrap.append(input);return {wrap,input};
}
function status(text){const node=document.querySelector('#admin-status');if(node)node.textContent=text}
function signInView(){
 adminView='login';const root=document.querySelector('#admin-app');root.hidden=false;root.replaceChildren();status(t('Autentificare necesară. Doar editorii aprobați au acces.','Sign-in required. Only approved editors have access.'));
 const form=el('form','admin-form');form.append(el('h2','',t('Autentificare','Sign in')));
 const email=field('email','email','E-mail','Email');email.input.required=true;email.input.autocomplete='username';
 const password=field('password','password','Parolă','Password');password.input.required=true;password.input.autocomplete='current-password';
 const submit=el('button','button ink',t('Intră în redacție','Sign in'));submit.type='submit';form.append(email.wrap,password.wrap,submit);root.append(form);
 form.addEventListener('submit',async e=>{e.preventDefault();if(adminBusy)return;adminBusy=true;submit.disabled=true;
 try{const session=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:email.input.value,password:password.input.value}});password.input.value='';if(!session?.access_token||!Number.isFinite(session.expires_in))throw Error(t('Sesiune nevalidă.','Invalid session.'));token=session.access_token;expires=Date.now()+session.expires_in*1000;
 const membership=await request('/rest/v1/nm_editors?select=user_id&limit=1',{auth:true});if(!Array.isArray(membership)||membership.length!==1){await logout();throw Error(t('Contul nu are drepturi editoriale.','This account has no editorial permissions.'));}
 await loadAdmin();
 }catch(err){token=null;expires=0;signInView();status(err.message)}finally{adminBusy=false;submit.disabled=false;}});
}
async function logout(){if(token){try{await request('/auth/v1/logout?scope=local',{method:'POST',auth:true})}catch{}}token=null;expires=0;adminRows=[];signInView();}
async function loadAdmin(){
 adminRows=await request('/rest/v1/nm_entries?select=*&order=updated_at.desc&limit='+MAX,{auth:true});adminView='list';renderAdmin();
}
function renderAdmin(){
 const root=document.querySelector('#admin-app');root.replaceChildren();status(t('Editor autorizat. Modificările sunt salvate în baza de date.','Authorized editor. Changes are saved to the database.'));
 const head=el('div','admin-toolbar');head.append(el('h2','',t('Conținut editorial','Editorial content')));const create=el('button','button ink',t('Material nou','New entry'));create.type='button';create.onclick=()=>editorForm();const exit=el('button','button outline-dark',t('Deconectare','Sign out'));exit.onclick=logout;head.append(create,exit);root.append(head);
 for(const row of adminRows){const entry=el('div','admin-row');entry.append(el('span','admin-chip',row.status),el('strong','',row['title_'+lang()]),el('span','',row.kind));const edit=el('button','text-link',t('Editează','Edit'));edit.type='button';edit.onclick=()=>editorForm(row);entry.append(edit);root.append(entry);}
 if(!adminRows.length)root.append(el('p','',t('Nu există încă materiale în redacție.','No editorial entries yet.')));
}
function editorForm(row={}){
 const root=document.querySelector('#admin-app');adminView='form';root.replaceChildren();
 const form=el('form','admin-form wide');const back=el('button','text-link',t('← Înapoi','← Back'));back.type='button';back.onclick=renderAdmin;form.append(back,el('h2','',row.id?t('Editează materialul','Edit entry'):t('Material nou','New entry')));
 const kind=selectField('kind','Tip','Type',[['article','Articol','Article'],['announcement','Anunț','Announcement'],['work','Proiect video / media','Media work'],['member','Membru','Member']],row.kind||'article');
 const category=selectField('category','Categorie proiect','Work category',[['','Fără categorie','No category'],['interview','Interviu','Interview'],['report','Reportaj','Feature'],['video','Video','Video'],['podcast','Podcast','Podcast']],row.category||'');
 const f=[kind,category,field('title_ro','text','Titlu (RO)','Title (RO)',row.title_ro,150),field('title_en','text','Titlu (EN)','Title (EN)',row.title_en,150),field('summary_ro','textarea','Rezumat (RO)','Summary (RO)',row.summary_ro,500),field('summary_en','textarea','Rezumat (EN)','Summary (EN)',row.summary_en,500),field('body_ro','textarea','Text (RO)','Body (RO)',row.body_ro,30000),field('body_en','textarea','Text (EN)','Body (EN)',row.body_en,30000),field('external_url','url','Link extern HTTPS (opțional)','External HTTPS link (optional)',row.external_url,2048)];
 f.forEach(({wrap,input})=>{if(['title_ro','title_en','summary_ro','summary_en'].includes(input.name))input.required=true;form.append(wrap)});
 const controls=el('div','admin-toolbar');for(const [state,ro,en] of [['draft','Salvează ciorna','Save draft'],['published','Publică','Publish'],['archived','Arhivează','Archive']]){if(state==='archived'&&!row.id)continue;const b=el('button','button '+(state==='published'?'primary':'ink'),t(ro,en));b.type='submit';b.name='status';b.value=state;controls.append(b);}form.append(controls);root.append(form);
 form.addEventListener('submit',async e=>{e.preventDefault();if(adminBusy)return;const state=e.submitter?.value||'draft';const payload={};for(const {input} of f)payload[input.name]=input.value.trim();if(payload.kind==='work'&&!payload.category){status(t('Alege o categorie pentru proiect.','Choose a work category.'));return;}payload.category=payload.kind==='work'?payload.category:null;if(payload.external_url&&!safeLink(payload.external_url)){status(t('Folosește un link HTTPS valid.','Use a valid HTTPS link.'));return;}payload.external_url=payload.external_url||null;payload.status=state;payload.updated_at=new Date().toISOString();payload.published_at=state==='published'?(row.published_at||payload.updated_at):(row.published_at||null);
 if(state==='published'&&!confirm(t('Publici materialul pe site?','Publish this entry to the website?')))return;
 if(state==='archived'&&!confirm(t('Arhivezi materialul?','Archive this entry?')))return;
 adminBusy=true;controls.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{const result=await request('/rest/v1/nm_entries'+(row.id?'?id=eq.'+encodeURIComponent(row.id):''),{method:row.id?'PATCH':'POST',body:payload,auth:true,prefer:'return=representation'});if(!Array.isArray(result)||result.length!==1)throw Error(t('Nu a fost confirmată salvarea.','Save was not confirmed.'));await loadAdmin();status(t('Material salvat.','Entry saved.'));}catch(err){status(err.message);if(!token)signInView();}finally{adminBusy=false;controls.querySelectorAll('button').forEach(b=>b.disabled=false);}});
}
document.addEventListener('nm-filter',e=>{currentFilter=e.detail;renderPublic()});
document.addEventListener('nm-language',()=>{renderPublic();if(adminSetup&&!adminBusy){if(adminView==='login')signInView();else if(adminView==='list')renderAdmin();}});
(async()=>{try{config=await loadConfig();if(!config)return;
 const root=document.querySelector('#admin-app');if(root){adminSetup=true;signInView();return;}
 publicRows=await request('/rest/v1/nm_entries?select=*&status=eq.published&order=published_at.asc&limit='+MAX);if(!Array.isArray(publicRows))throw Error('Invalid feed');renderPublic();
 }catch(err){if(document.querySelector('#admin-app'))status(t('Serviciul editorial nu este disponibil momentan.','Editorial service is currently unavailable.'));else if(document.querySelector('#entry-detail'))document.querySelector('#entry-detail').replaceChildren(el('h1','display-title',t('Material','Entry')),el('p','',t('Materialul nu poate fi încărcat.','This entry could not be loaded.')));}})();
})();
