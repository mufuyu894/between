const displayNames={inspect:'Pick up',none:'None',recall:'Revisit','close-up':'Watch tube',directory:'Project selector',overlay:'Overlay','screen-enter':'Screen Enter',channel:'Channel Switch',action:'Device Action'};

export function deviceInspector(api){
  const details=document.createElement('details');
  const make=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
  details.append(make('summary','Device interactions'));
  const select=make('select');select.setAttribute('aria-label','Device instance');
  const ordered=[...api.devices.values()].sort((a,b)=>Number(b.config.enabled)-Number(a.config.enabled));
  for(const d of ordered)select.add(new Option(d.id,d.id));
  const type=make('select');type.setAttribute('aria-label','Interaction type');
  const enabled=make('input');enabled.type='checkbox';enabled.setAttribute('aria-label','Enable device');
  const label=make('input');label.type='text';label.maxLength=22;label.setAttribute('aria-label','Hover label');
  const target=make('select');target.setAttribute('aria-label','Content target');
  const status=make('pre');status.className='inspector-status';
  const row=(title,field)=>{const item=make('label');item.append(make('span',title),field);return item;};
  const selected=()=>api.devices.get(select.value);
  const refresh=()=>{
    const d=selected();if(!d)return;
    const {config}=d;
    type.replaceChildren(...api.supportedTypes(d).map(v=>new Option(displayNames[v],v)));
    type.value=config.type;
    enabled.checked=config.enabled;
    label.value=config.label;
    target.replaceChildren(new Option('Default',''),...Object.entries(api.contents).map(([id,c])=>new Option(c.title,id)));
    target.value=config.target??'';
    target.disabled=!['overlay','screen-enter'].includes(config.type);
    status.textContent=JSON.stringify({project:config.project,display:config.display,model:config.model,configuredScreen:config.screen,pointer:api.hover(),...api.status(d)},null,2);
  };
  select.onchange=refresh;
  type.onchange=()=>{selected().config.type=type.value;refresh();};
  enabled.onchange=()=>{selected().config.enabled=enabled.checked;refresh();};
  label.oninput=()=>{selected().config.label=label.value;};
  target.onchange=()=>{selected().config.target=target.value;};
  const commands=make('div');commands.className='tuner-actions';
  const run=make('button','Test action');run.onclick=()=>api.activate(selected());
  const save=make('button','Export devices');
  save.onclick=()=>{
    const data=[...api.devices.values()].map(d=>d.config);
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const a=make('a');a.href=url;a.download='Analog_Tower_Devices.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  commands.append(run,save);
  details.append(row('Instance',select),row('Behavior',type),row('Enabled',enabled),row('Prompt',label),row('Target',target),commands,status);
  details.addEventListener('toggle',refresh);
  setInterval(()=>{
    if(!details.open||details.closest('[hidden]'))return;
    const d=selected();
    if(d)status.textContent=JSON.stringify({model:d.config.model,configuredScreen:d.config.screen,pointer:api.hover(),...api.status(d)},null,2);
  },180);
  refresh();
  return details;
}
