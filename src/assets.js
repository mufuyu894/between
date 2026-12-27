// Resolve the same key in source development and in the portable HTML.
export function asset(name){
  if(!name||typeof name!=='string')return '';
  if(/^(https?:\/\/|blob:)/i.test(name))return name;
  if(name.startsWith('/')||name.includes('..')||name.includes(':'))return '';
  if(name==='field-test.mp4'&&!document.createElement('video').canPlayType('video/mp4'))name='field-test.webm';
  if(globalThis.analogEmbedded)return globalThis.analogEmbedded[name]||'';
  return new URL('../public/assets/'+name,import.meta.url).href;
}
