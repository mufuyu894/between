import {asset} from './assets.js';
import {tr} from './locale.js';

// The paper stock and tape are shared. Only the printed ink changes.
export const printLocale=()=>tr('en','zh');
export const printFile=(name,locale=printLocale())=>asset('content/prints/'+(locale==='en'?'en/':'')+name);
