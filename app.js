'use strict';
const doc=document.documentElement;
const textNodes=[...document.querySelectorAll('[data-en]')];
const attrNodes=[...document.querySelectorAll('[data-en-label],[data-en-placeholder],[data-en-alt]')];
textNodes.forEach(el=>{el.dataset.ro=el.textContent});
for(const el of attrNodes)for(const [attr,key] of [['aria-label','Label'],['placeholder','Placeholder'],['alt','Alt']])if(el.dataset['en'+key]!=null)el.dataset['ro'+key]=el.getAttribute(attr)||'';
let language='ro';
try { language=localStorage.getItem('nm-language')==='en'?'en':'ro'; } catch {}
function setLanguage(lang) {
  language=lang==='en'?'en':'ro'; doc.lang=language;
  textNodes.forEach(el=>el.textContent=el.dataset[language]);
  attrNodes.forEach(el=>{for(const [attr,key] of [['aria-label','Label'],['placeholder','Placeholder'],['alt','Alt']])if(el.dataset['en'+key]!=null)el.setAttribute(attr,el.dataset[language+key])});
  document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===language)));
  document.title= (document.body.dataset[language==='en'?'titleEn':'titleRo']||'NEXT MEDIA')+' | NEXT MEDIA';
  try{localStorage.setItem('nm-language',language)}catch{}
  document.dispatchEvent(new CustomEvent('nm-language',{detail:language}));
}
document.querySelectorAll('[data-lang]').forEach(btn=>btn.addEventListener('click',()=>setLanguage(btn.dataset.lang)));
setLanguage(language);
const menu=document.querySelector('.menu-toggle'), nav=document.querySelector('#nav');
function closeMenu(focus=false){if(!menu||!nav)return;nav.classList.remove('open');menu.setAttribute('aria-expanded','false');if(focus)menu.focus();}
if(menu&&nav){
  menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));});
  nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true')closeMenu(true)});
  document.addEventListener('click', e=>{if(menu.getAttribute('aria-expanded')==='true'&&!nav.contains(e.target)&&!menu.contains(e.target))closeMenu()});
  const mq=matchMedia('(min-width:1021px)');mq.addEventListener('change',()=>closeMenu());
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
doc.classList.add('js');
if(!reduced.matches&&'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.remove('reveal-pending');observer.unobserve(entry.target)}},{rootMargin:'0px 0px -24px 0px',threshold:.08});
  document.querySelectorAll('.reveal').forEach(el=>{if(el.getBoundingClientRect().top>innerHeight+20)el.classList.add('reveal-pending');observer.observe(el)});
}
let queued=false;const progress=document.querySelector('.scroll-meter'), logo=document.querySelector('.logo-stage img');
const updateScroll=()=>{queued=false;const scrollMax=doc.scrollHeight-innerHeight;if(progress)progress.style.width=(scrollMax>0?100*scrollY/scrollMax:0)+'%';if(logo&&!reduced.matches&&innerWidth>700){const amount=Math.min(scrollY,650);logo.style.transform='translateY('+amount*.045+'px) scale(1.02)';}else if(logo)logo.style.transform='';};
const scroll=()=>{if(!queued){queued=true;requestAnimationFrame(updateScroll)}};addEventListener('scroll',scroll,{passive:true});addEventListener('resize',scroll,{passive:true});reduced.addEventListener('change',()=>{document.querySelectorAll('.reveal-pending').forEach(el=>el.classList.remove('reveal-pending'));scroll()});updateScroll();
const search=document.querySelector('#blog-search');
if(search){const applySearch=()=>{const q=search.value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();let count=0;document.querySelectorAll('[data-article]').forEach(el=>{const words=(el.textContent+' '+el.dataset.article).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();el.hidden=q!==''&&!words.includes(q);if(!el.hidden)count++});document.querySelector('#no-results').hidden=count>0};search.addEventListener('input',applySearch);document.addEventListener('nm-language',applySearch);}
const filters=[...document.querySelectorAll('[data-filter]')];filters.forEach(btn=>btn.addEventListener('click',()=>{filters.forEach(el=>el.setAttribute('aria-pressed',String(el===btn)));document.dispatchEvent(new CustomEvent('nm-filter',{detail:btn.dataset.filter}));}));

if(filters.length){const target=location.hash.slice(1);const initial=filters.find(b=>b.dataset.filter===target);if(initial){filters.forEach(b=>b.setAttribute('aria-pressed',String(b===initial)));}addEventListener('hashchange',()=>{const match=filters.find(b=>b.dataset.filter===location.hash.slice(1));if(match)match.click();});}
