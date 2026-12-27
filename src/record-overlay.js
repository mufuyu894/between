export function createRecordOverlay(asset,filmURL,onClose){
  const el=(tag,className,text)=>{
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text)node.textContent=text;
    return node;
  };
  const dialog=el('dialog','record');
  dialog.setAttribute('aria-labelledby','record-title');
  const head=el('div','record-header');
  const code=el('p','record-code');
  const title=el('h2');title.id='record-title';
  const heading=el('div');heading.append(code,title);
  const close=el('button','record-close','Close ×');close.type='button';
  head.append(heading,close);
  const body=el('div','record-body');body.tabIndex=0;
  body.setAttribute('aria-label','Archive record');
  dialog.append(head,body);
  document.body.append(dialog);
  let clip=null;
  close.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    if(clip){clip.pause();clip.remove();clip=null;}
    onClose();
  });
  dialog.addEventListener('wheel',event=>event.stopPropagation());
  return {
    dialog,
    open(content,options){
      dialog.classList.toggle('record-wide',options?.size==='wide');
      code.textContent=(content.index||'SIGNAL / MEDIA RECORD')+(content.approved||content.module||content.url?'':'   ·  TEST');
      title.textContent=content.title;
      body.replaceChildren();
      if(content.intro)body.append(el('p','record-lede',content.intro));
      if(content.image&&!content.video&&!content.film){
        const img=el('img');img.src=asset(content.image);img.alt=content.imageAlt||'From the tower’s field recording';
        if(content.imageFit==='contain')img.style.objectFit='contain';
        body.append(img);
      }
      if(content.note)body.append(el('p','record-note',content.note));
      for(const block of content.blocks??[]){
        const item=el('section');
        item.append(el('h3',null,block.name),el('p',null,block.text));
        body.append(item);
      }
      if(content.url&&asset(content.url)){
        const a=el('a','record-link',content.link||'Open file');
        a.href=asset(content.url);a.target='_blank';a.rel='noopener';body.append(a);
      }
      if(content.video||content.film||content.audio){

        clip=el(content.audio?'audio':'video');
        clip.preload='metadata';clip.controls=true;clip.playsInline=true;clip.muted=false;
        if(content.image)clip.poster=asset(content.image);
        clip.src=asset(content.video||content.audio)||filmURL();
        body.append(clip);
      }
      dialog.showModal();
      body.scrollTop=0;close.focus({preventScroll:true});
    },
  };
}
