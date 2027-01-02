import {switchButton} from '../locale.js';
import {modules} from './modules/index.js';
import {asset} from '../assets.js';
import {numberOf,order,programmes} from './catalog.js';

function el(tag,cls,text){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(text)e.textContent=text;
  return e;
}
function button(text,run,cls=''){
  const b=el('button',cls,text);b.type='button';b.onclick=run;return b;
}
export function createDetails(close,go,readProfile){
  const dialog=el('dialog','receiver');dialog.id='receiver';
  const glass=el('div','faceplate'),page=el('div','page'),header=el('div','readout');
  const serial=el('span','serial'),back=button('↖  Back to tower   [Esc]',close,'leave');
  const forward=button('',()=>go(forward.dataset.to,true),'next-work');
  const signal=button('SD',()=>{
    const sharp=dialog.classList.toggle('sharp-signal');
    signal.textContent=sharp?'HD':'SD';
    signal.setAttribute('aria-pressed',String(!sharp));
    try{localStorage.setItem('between.signal.08',sharp?'hd':'sd')}catch{}
  },'signal-mode');
  try{if(localStorage.getItem('between.signal.08')==='hd')dialog.classList.add('sharp-signal')}catch{}
  signal.textContent=dialog.classList.contains('sharp-signal')?'HD':'SD';
  signal.setAttribute('aria-pressed',String(!dialog.classList.contains('sharp-signal')));
  signal.setAttribute('aria-label','Low definition display');
  signal.title='Switch image clarity';
  const music=window.channelZero.wire(button('',null,'guide-sound'));
  header.append(serial,forward,music,signal,switchButton(),back);
  const root=el('div','programme');root.tabIndex=0;
  const noise=el('canvas');noise.width=noise.height=128;
  const ctx=noise.getContext('2d'),pixels=ctx.createImageData(128,128);
  for(let i=0;i<pixels.data.length;i+=4){
    const n=Math.random()*255;
    pixels.data.set([n,n,n,167],i);
  }
  ctx.putImageData(pixels,0,0);
  glass.style.setProperty('--grain','url('+noise.toDataURL()+')');
  page.append(header,root);glass.append(page);dialog.append(glass);
  dialog.addEventListener('wheel',e=>e.stopPropagation());
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  document.body.append(dialog);
  let unmount;
  return {
    get active(){return dialog.open;},
    open(content,device,demo=false){
      const key=device.config.target,channel=numberOf(key);
      const mount=modules[content.module]||modules.player;
      dialog.style.setProperty('--amber',content.accent||'#e0b788');
      dialog.setAttribute('aria-label',content.title);
      document.body.classList.add('in-module');
      serial.textContent=(content.tag||'TEST FEED')+'    /    CH '+channel+'    /    '+content.type;
      dialog.classList.toggle('tuned-guide',content.module==='index');
      music.hidden=!['index','archive'].includes(content.module);
      const game=content.module==='arcade';
      const position=order.indexOf(key);
      forward.hidden=position<0;
      if(position>=0){
        const next=order[position+1]??'about';
        forward.textContent=programmes[next].short+'  →';
        forward.dataset.to=next;
      }
      dialog.dataset.show=content.module;
      dialog.classList.toggle('edition-7',['guestroom','cinema','listening','archive'].includes(content.module));
      dialog.classList.toggle('tuned-arcade',game);
      if(game)serial.textContent='BETWEEN   /   CH '+channel+'   /   1P';
      root.className='programme '+content.module;
      root.replaceChildren();
      unmount=mount({root,content,device:device.config,asset,close,go,el,button,demo,readProfile});
      dialog.showModal();root.scrollTop=0;
      (game ? root : root.querySelector('.station-row[aria-current]')||back).focus({preventScroll:true});
    },
    close(){
      if(!dialog.open)return;
      if(typeof unmount==='function')unmount();
      unmount=null;
      for(const m of root.querySelectorAll('audio,video')){m.pause();}
      dialog.close();root.replaceChildren();document.body.classList.remove('in-module');
    }
  };
}
