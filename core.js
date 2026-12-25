const SHIFT=/^(shift(ing)?\s*[:\-]\s*.+|(mor?ni?n?g|mornig|morni?g|eve?ni?n?g|eveing|evn?ing|night|nigth|nite|day|noon|afternoon|a\s*shift|b\s*shift|c\s*shift|(1st|2nd|first|second) half|general|সকাল|দুপুর|বিকাল|বিকেল|সন্ধ্যা|রাত|রাত্রি)(\s*(shift|duty|শিফট))?|(\S+\s+){1,2}(shift|শিফট))\s*[:\-]*$/i;
const clean=s=>s.replace(/[*_]/g,'').replace(/\s+/g,' ').trim();
function parse(text){
 const out={gp:'',date:'',rows:[],warnings:[]};let duty='',shift='',loc='',used=true,sec=0;
 const lone=()=>{if(!used&&duty)out.warnings.push(`Heading "${duty}" has no employees. Check that it is a duty name.`)};
 text=text.replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d));
 for(const raw of text.split(/\n/)){
  let l=clean(raw),m;if(!l||/^[-=~.\s]+$/.test(l))continue;
  l=l.replace(/^(.*\b(?:GP|G\.P\.?))\s+duty(\s*chart)?$/i,'$1');
  if(!sec&&(m=l.match(/^(.*?\bGP)\s*[,\-–|]?\s*(?:(?:date|dt)\.?\s*[:\-]?\s*)?(\d{1,2}[.\/-]\d{1,2}[.\/-](?:\d{4}|\d{2}))$/i))){out.gp=m[1].replace(/\s*GP$/i,'');l=m[2]}
  l=l.replace(/^dt\.?\s*[:\-]?\s*/i,'');
  // a number alone on its line belongs to the employee just above
  if((m=l.match(/^(?:(?:mob(?:ile)?|ph(?:one)?|contact)(?:\s*no)?\.?\s*[:\-]?\s*)?(\+?\d[\d\s-]{8,}\d)$/i))&&used&&out.rows.length&&!out.rows.at(-1).mobile){out.rows.at(-1).mobile=m[1].replace(/[\s-]/g,'');continue}
  if(!out.date&&!sec&&(m=l.match(/^(?:date\s*[:\-]?\s*)?(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{4}|\d{2})$/i))){out.date=[m[1].padStart(2,'0'),m[2].padStart(2,'0'),m[3].length==2?'20'+m[3]:m[3]].join('.');continue}
  if(!sec&&!out.gp&&((m=l.match(/^(.*?)\s*\b(?:GP|G\.P\.?|gram panchayat)$/i))||(m=l.match(/^GP\s*[:\-]\s*(.+)$/i)))){out.gp=m[1];continue}
  if(m=l.match(/^(?:location|gp\s*\/\s*location|gp)\s*[:\-]\s*(.*)$/i)){loc=m[1];continue}
  if(SHIFT.test(l)){shift=l.replace(/^shift(ing)?\s*[:\-]\s*/i,'').replace(/[\s:\-]+$/,'');continue}
  const bullet=/^[•▪●➤→\-]\s*(?=\D)/.test(l);
  const numbered=/^\d{1,3}\s*(\)|\.(?!\d))\s*/.test(l);
  const body=l.replace(/^(\d{1,3}\s*(\)|\.(?!\d))|[•▪●➤→\-])\s*/,'');
  const ph=body.match(/(?:^|[\s:,(\-–])(\+?\d[\d\s-]{6,}\d)\)?$/);
  if(numbered||bullet&&duty||ph||/^CV\b/i.test(body)){
   const name=(ph?body.slice(0,ph.index):body).replace(/[\s:,(\-–]+$/,'').replace(/(\b(mob(ile)?|ph(one)?|contact)(\s*no)?\.?)?[\s:,(\-–]*$/i,'').replace(/[\s:,(\-–]+$/,'');
   out.rows.push({duty,shift,name,mobile:ph?ph[1].replace(/[\s-]/g,''):'',loc});used=true;
  }else{lone();duty=l.replace(/\s*:$/,'');shift='';loc='';used=false;sec++}
 }
 lone();
 out.gp=out.gp.replace(/[\s\-–:,]+$/,'');
 for(const r of out.rows)if(!r.shift){
  const w=[...new Set((r.duty.match(/\b(morning|evening|night|noon|afternoon)\b/gi)||[]).map(x=>x[0].toUpperCase()+x.slice(1).toLowerCase()))];
  const t=r.duty.match(/\btime\s*[:\-–]?\s*(\d{1,2}([:.]\d{2})?\s*[ap]\.?m\.?(\s*(-|–|to)\s*\d{1,2}([:.]\d{2})?\s*[ap]\.?m\.?)?)/i);
  r.shift=[w.join(' / '),t&&t[1]].filter(Boolean).join(' ')}
 if(!out.date){const d=new Set(out.rows.map(r=>{const m=r.duty.match(/date\s*[:\-–]?\s*(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})/i);return m?[m[1].padStart(2,'0'),m[2].padStart(2,'0'),'20'+m[3].slice(-2)].join('.'):''}).filter(Boolean));if(d.size==1)out.date=[...d][0]}
 return out;
}
function check(rows){
 const w=[],seen={};
 rows.forEach((r,i)=>{const n=`Row ${i+1}${r.name?' ('+r.name+')':''}`;
  if(!r.name.trim())w.push(n+': employee name is missing.');
  if(r.mobile&&!/^(\+?91)?[6-9]\d{9}$/.test(r.mobile))w.push(n+': mobile number looks wrong.');
  if(!r.duty)w.push(n+': no duty heading.');
  for(const k of [r.name.toLowerCase(),r.mobile])if(k){if(seen[k]&&seen[k]!==i+1)w.push(n+`: same name or number as row ${seen[k]}.`);else seen[k]=i+1}
 });return [...new Set(w)];
}
const copy=o=>JSON.parse(JSON.stringify(o||{}));
function layout(ws){
 let h=0,col={};
 for(let r=1;r<=30&&!h;r++)ws.getRow(r).eachCell((c,i)=>{if(/^s\.?l\.?(\s*no\.?)?$/i.test(String(c.text).trim()))h=r});
 if(!h)throw Error('No header row with "SL" found in this sheet.');
 ws.getRow(h).eachCell((c,i)=>{const t=String(c.text).toLowerCase();
  const k=/^s\.?l/.test(t)?'sl':/duty|post/.test(t)?'duty':/shift/.test(t)?'shift':/mobile|phone|contact/.test(t)?'mobile':/name/.test(t)?'name':/gp|location/.test(t)?'loc':'';
  if(k&&!col[k])col[k]=i});
 for(const k of ['sl','duty','shift','name','mobile'])if(!col[k])throw Error('Template is missing the column: '+k);
 const added=!col.loc;if(added)col.loc=col.mobile+1;
 return{h,col,added};
}
async function build(ExcelJS,buf,title,rows){
 const src=new ExcelJS.Workbook();await src.xlsx.load(buf);const s=src.worksheets[0];
 const{h,col,added}=layout(s),wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('Duty Chart');
 const last=Math.max(...Object.values(col));
 for(let c=1;c<=last;c++)ws.getColumn(c).width=s.getColumn(c).width||(c==col.sl?6:12);
 for(let r=1;r<=h;r++){ws.getRow(r).height=s.getRow(r).height;
  for(let c=1;c<=last;c++){const a=s.getCell(r,c),b=ws.getCell(r,c);if(!a.isMerged||a.master===a)b.value=a.value;b.style=copy(a.style)}}
 for(const m of s.model.merges||[]){const e=+m.split(':')[1].replace(/\D/g,'');if(e<=h){const[a,z]=m.split(":"),wide=added&&s.getCell(z).col==col.mobile;ws.mergeCells(wide?a+":"+ws.getCell(e,col.loc).address:m)}}
 if(added){const c=ws.getCell(h,col.loc);c.value='GP / Location';c.style=copy(s.getCell(h,col.mobile).style)}
 let t=1;for(let r=1;r<h;r++)if(s.getCell(r,1).value){t=r;break}
 if(h>1)ws.getCell(t,1).value=title;
 rows.forEach((x,i)=>{const r=h+1+i,row=ws.getRow(r);
  const v={sl:i+1,duty:x.duty,shift:x.shift,name:x.name,mobile:x.mobile,loc:x.loc};
  for(const k in col){const c=row.getCell(col[k]);c.style=copy(s.getCell(h+1,col[k]).style);
   const thin={style:'thin'};c.border={top:thin,left:thin,bottom:thin,right:thin};
   c.alignment={...c.alignment,vertical:'middle',wrapText:true};if(k=='shift')c.alignment.horizontal='center';c.value=v[k]===''?null:v[k]}
  row.getCell(col.mobile).numFmt='@';
  const len=(x.name||'').length;row.height=len>38?32:(s.getRow(h+1).height||18);
 });
 const perLine=Math.max(8,(ws.getColumn(col.duty).width||30)*.8);
 for(let i=0,j;i<rows.length;i=j){for(j=i+1;j<rows.length&&rows[j].duty===rows[i].duty;j++);
  const need=(Math.ceil((rows[i].duty||'').length/perLine)*20+4)/(j-i);
  for(let k=i;k<j;k++){const row=ws.getRow(h+1+k);row.height=Math.max(row.height,need)}}
 // merge only neighbouring rows of the same duty (and same shift)
 const merge=(k,key)=>{for(let i=0,j;i<rows.length;i=j){for(j=i+1;j<rows.length&&key(rows[j])===key(rows[i]);j++);
  if(j-i>1&&rows[i][k])ws.mergeCells(h+1+i,col[k],h+j,col[k])}};
 merge('duty',r=>r.duty);merge('shift',r=>r.duty+'|'+r.shift);
 ws.pageSetup={paperSize:9,orientation:s.pageSetup.orientation||'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:`1:${h}`,margins:{left:.3,right:.3,top:.4,bottom:.4,header:.2,footer:.2}};
 return wb.xlsx.writeBuffer();
}
if(typeof module!='undefined')module.exports={parse,check,build,layout};
