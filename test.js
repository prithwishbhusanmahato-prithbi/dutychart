const X=require('exceljs'),fs=require('fs'),assert=require('assert'),C=require('./core.js');
const text=`Golamara GP
30.11.26
Sadar Traffic
1. Murulidhar Mahato 8972332584
2. Bhadari Mahato 9382083485
Chargali Police Camp
Morning
1. Nityananda Sahis 9933016678
Evening
1. Saiful Ansari 9002754133
Lalbazar More to Chainpur Night Patrolling
1. Madhusudan Mahato 6296597397
2. Yudhistir Bauri 7477891057
Golamara Koborsthan + Bank Night
1. Biplab Ganguly 9932206737
2. Subhabrata Mahato 7908068635
Summon Service
1. Asim Gorain`;
(async()=>{const p=C.parse(text);assert.equal(p.gp,'Golamara');assert.equal(p.date,'30.11.2026');assert.equal(p.rows.length,9);assert.deepEqual(C.check(p.rows),[]);
const buf=await C.build(X,fs.readFileSync('template.xlsx'),'GOLAMARA GP DUTY CHART ON 30.11.2026',p.rows);fs.writeFileSync('GOLAMARA_GP_DUTY_CHART_30-11-2026.xlsx',buf);
const w=new X.Workbook();await w.xlsx.load(buf);const s=w.worksheets[0];
p.rows.forEach((r,i)=>{const n=i+3;assert.equal(s.getCell(n,1).value,i+1);assert.equal(s.getCell(n,4).value,r.name);assert.equal(s.getCell(n,5).value,r.mobile||null);assert.equal(s.getCell(n,2).master.value,r.duty);assert.equal(s.getCell(n,3).master.value,r.shift||null);assert.equal(s.getCell(n,6).value,null)});
console.log('PASS',s.model.merges.join(' '))})();
{const p=C.parse(`*Golamara GP* - Dt: ৩০.১১.২৬
----
Bazar Duty
সকাল
- Ram Test
Mob: 9000000001
Shift: Special
• Shyam Test - Mobile No. ৯০০০০০০০০২
Mela Duty
Zero Hour Shift
1) Jadu Test`);
assert.equal(p.gp,'Golamara');assert.equal(p.date,'30.11.2026');
assert.deepEqual(p.rows.map(r=>[r.duty,r.shift,r.name,r.mobile].join('|')),['Bazar Duty|সকাল|Ram Test|9000000001','Bazar Duty|Special|Shyam Test|9000000002','Mela Duty|Zero Hour Shift|Jadu Test|']);
console.log('PASS messy input')}
