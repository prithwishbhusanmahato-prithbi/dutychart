const $=id=>document.getElementById(id);let rows=[],parsed={warnings:[]},url;
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
let tpl=get('tpl')||DEFAULT_TEMPLATE,tname=get('tname')||'KBM 1.xlsx (default)';
const say=t=>$('msg').textContent=t,showT=()=>$('tname').textContent=tname;
const stale=()=>{$('dl').hidden=true};
function warnings(){$('warn').replaceChildren(...[...parsed.warnings,...check(rows)].map(t=>Object.assign(document.createElement('li'),{textContent:t})))}
function draw(){stale();$('body').replaceChildren(...rows.map((r,i)=>{const tr=document.createElement('tr');tr.insertCell().textContent=i+1;
 for(const k of ['duty','shift','name','mobile','loc']){const n=document.createElement('input');n.value=r[k];n.setAttribute('aria-label',k);n.oninput=()=>{r[k]=n.value;stale();warnings()};tr.insertCell().append(n)}
 const td=tr.insertCell();td.style.whiteSpace='nowrap';
 for(const[t,f]of[['↑',()=>i&&rows.splice(i-1,2,r,rows[i-1])],['↓',()=>i<rows.length-1&&rows.splice(i,2,rows[i+1],r)],['✕',()=>rows.splice(i,1)]]){const b=document.createElement('button');b.textContent=t;b.className='alt';b.onclick=()=>{f();draw()};td.append(b)}
 return tr}));warnings()}
$('preview').onclick=()=>{parsed=parse($('text').value);rows=parsed.rows;
 if(!rows.length){$('edit').hidden=true;return say('No employees found. Number each name (1. Name) or add a mobile number.')}
 if($('fill').checked)rows.forEach(r=>r.loc=r.loc||parsed.gp);
 $('title').value=(parsed.gp?parsed.gp.toUpperCase()+' GP':'PURULIA(M) PS ALL CV')+' DUTY CHART'+(parsed.date?' ON '+parsed.date:'');
 $('edit').hidden=false;draw();say(rows.length+' employees found. Check them, then generate.')};
$('add').onclick=()=>{rows.push({duty:rows.at(-1)?.duty||'',shift:'',name:'',mobile:'',loc:''});draw()};
$('title').oninput=stale;$('text').oninput=()=>{stale();$('edit').hidden=true};
$('gen').onclick=async()=>{const b=$('gen');b.disabled=true;say('Generating…');
 try{const buf=await build(ExcelJS,b64(tpl),$('title').value,rows);URL.revokeObjectURL(url);
  url=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const safe=s=>s.trim().replace(/[\\/:*?"<>|\s]+/g,'_');
  $('dl').href=url;$('dl').download=[parsed.gp?safe(parsed.gp.toUpperCase())+'_GP':'',"DUTY_CHART",parsed.date.replace(/\./g,'-')].filter(Boolean).join('_')+'.xlsx';
  $('dl').hidden=false;say('Excel is ready. Tap Download Excel.')}catch(e){say('Could not generate: '+e.message)}b.disabled=false};
$('dl').onclick=()=>say('Download started: '+$('dl').download);
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;say('Reading template…');
 try{const buf=await f.arrayBuffer(),wb=new ExcelJS.Workbook();await wb.xlsx.load(buf);layout(wb.worksheets[0]);
  let s='';new Uint8Array(buf).forEach(c=>s+=String.fromCharCode(c));tpl=btoa(s);tname=f.name;
  const ok=set('tpl',tpl)&&set('tname',tname);showT();stale();say(ok?'Template saved on this device.':'Template is too large to save. It works until you close the app.')}
 catch(x){say('Template not accepted: '+x.message)}e.target.value=''};
$('reset').onclick=()=>{try{localStorage.removeItem('tpl');localStorage.removeItem('tname')}catch(e){}tpl=DEFAULT_TEMPLATE;tname='KBM 1.xlsx (default)';showT();stale();say('Default template restored.')};
$('clear').onclick=()=>{$('text').value='';rows=[];$('edit').hidden=true;stale();say('')};
const dark=d=>{document.documentElement.classList.toggle('dark',d);set('dark',d?1:0)};
dark(get('dark')?get('dark')=='1':matchMedia('(prefers-color-scheme:dark)').matches);
$('theme').onclick=()=>dark(!document.documentElement.classList.contains('dark'));
showT();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
