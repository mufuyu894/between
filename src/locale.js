import {chinese} from './zh.js';

const preference='between.lang.0813';
let zh=false;
if(typeof document!=='undefined'){
 const query=new URLSearchParams(location.search).get('lang');
 let saved;
 try{saved=localStorage.getItem(preference)||localStorage.getItem('between.lang.0812')||localStorage.getItem('between.lang.0811')||localStorage.getItem('between.lang.087')||localStorage.getItem('between.lang.086')||localStorage.getItem('between.lang.085')||localStorage.getItem('between.lang.084')||localStorage.getItem('between.lang.083')||localStorage.getItem('between.lang.082')||localStorage.getItem('between.lang.08')}catch{}
 const start=document.documentElement.dataset.start;
 zh=(query||start||saved||'en').toLowerCase().startsWith('zh');
}
export const tr=(en,cn)=>zh?cn:en;

// Keep the English master strings on the existing nodes so switching language
// never reconstructs a playing video, a focused control or a selected tape.
const originals=new WeakMap();
const ignored='.sp,.language-switch,.device-hint,#tuner,style,script,[data-native]';
const attrs=['alt','aria-label','title'];
function render(node,attr){
 const value=attr?node.getAttribute(attr):node.data;
 if(!value||!value.trim())return;
 const previous=originals.get(node)?.[attr];
 if(!zh&&!previous)return;
 let source=previous?.result===value?previous.source:value;
 const localized=zh?chinese(source):null;
 const result=localized?source.replace(source.trim(),localized):source;
 if(value===result)return;
 if(!originals.has(node))originals.set(node,{});
 originals.get(node)[attr]={source,result};
 if(attr)node.setAttribute(attr,result);else node.data=result;
}
function translate(node){
 if(node.nodeType===3){render(node,'');return;}
 if(node.nodeType!==1||node.matches(ignored))return;
 for(const a of attrs)if(node.hasAttribute(a))render(node,a);
 for(const c of node.childNodes)translate(c);
}
function setButtons(){
 document.documentElement.lang=tr('en','zh-CN');
 document.title=tr('BETWEEN — Game & Interaction Design','BETWEEN — 游戏与交互设计');
 for(const b of document.querySelectorAll('.language-switch')){
   b.lang=tr('zh-CN','en');
   b.textContent=tr('中文','EN');
   b.setAttribute('aria-label',tr('切换到简体中文','Switch to English'));
 }
}
const surfaces='.brand,#presets,#scene,.controls,#back,#skip,#first-run,#receiver,#tube-keys,.object-cue,.record';
function change(){
 zh=!zh;
 try{localStorage.setItem(preference,zh?'zh':'en')}catch{}
 setButtons();
 for(const b of document.querySelectorAll(surfaces))translate(b);
 window.dispatchEvent(new Event('between-language'));
}
export function switchButton(){
 const btn=document.createElement('button');
 btn.type='button';btn.className='language-switch';btn.onclick=change;
 btn.textContent=tr('中文','EN');
 btn.lang=tr('zh-CN','en');
 btn.setAttribute('aria-label',tr('切换到简体中文','Switch to English'));
 return btn;
}
export function localize(){
 const nav=document.querySelector('#presets');
 nav.append(switchButton());
 setButtons();
 const obs=new MutationObserver(items=>{
   if(!zh)return;
   for(const item of items){
     const el=item.target.nodeType===3?item.target.parentElement:item.target;
     if(!el||el.closest(ignored))continue;
     if(item.type==='attributes')render(el,item.attributeName);
     else if(item.type==='characterData')render(item.target,'');
     else for(const child of item.addedNodes)translate(child);
   }
 });
 function attach(node){
   if(!node.matches?.(surfaces))return;
   translate(node);
   obs.observe(node,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 }
 document.querySelectorAll(surfaces).forEach(attach);
 new MutationObserver(changes=>{
   for(const c of changes)for(const node of c.addedNodes)attach(node);
 }).observe(document.body,{childList:true});
}
