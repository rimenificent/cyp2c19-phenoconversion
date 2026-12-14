const $ = (id) => document.getElementById(id);
const ORDER = ['PM','IM','NM','RM','UM'];
const ACTIVITY = {PM:0, IM:0.5, NM:1, RM:1.15, UM:1.3};
const LABEL = {PM:'Poor Metabolizer',IM:'Intermediate Metabolizer',NM:'Normal Metabolizer',RM:'Rapid Metabolizer',UM:'Ultrarapid Metabolizer', 'IM*':'Likely Intermediate Metabolizer','PM*':'Likely Poor Metabolizer',Indeterminate:'Indeterminate'};
const ALLELE = {'*1':'normal','*2':'no','*3':'no','*4':'no','*5':'no','*6':'no','*7':'no','*8':'no','*9':'decreased','*17':'increased'};
const CUTS = [[.25,'PM'],[.75,'IM'],[1.075,'NM'],[1.225,'RM']];
const FM = {escitalopram:.71,sertraline:.61,amitriptyline:.36,clomipramine:.42,trimipramine:.35,venlafaxine:.36};
const PERP = {
 omeprazole:{cls:'moderate',f:[.5961,.4416,.7532]}, esomeprazole:{cls:'moderate',f:[.5961,.4416,.7532]},
 fluoxetine:{cls:'moderate',f:[.4052,.0468,.8129]}, pantoprazole:{cls:null,f:[.1623,.0208,.3078]},
 lansoprazole:{cls:'strong',f:[.2312,0,.6247]}, fluconazole:{cls:'moderate',f:[.775,.60,.90]},
 fluvoxamine:{cls:'strong',f:null},rifampicin:{cls:'inducer_moderate',f:null},carbamazepine:{cls:'inducer_moderate',f:null},st_johns_wort:{cls:'inducer_moderate',f:null}
};
const REC = {
 escitalopram:{UM:'Consider alternative not predominantly metabolised by CYP2C19',RM:'Standard dose; if no response consider alternative',NM:'Standard dose',IM:'Standard dose',PM:'Consider lower starting dose and slower titration'},
 sertraline:{UM:'Standard start; if no response consider alternative',RM:'Standard start; if no response consider alternative',NM:'Standard dose',IM:'Standard dose',PM:'Standard start; consider lower maintenance dose'}
};
const SCENARIOS = {
 korean:{esomeprazole:.199,fluconazole:.038,omeprazole:.029,fluoxetine:.014},
 norwegian:{esomeprazole:.061,pantoprazole:.082,fluoxetine:.005}
};
let last = null;
function base(ph){return ph.replace(/\*$/,'');}
function genotype(d){const [a,b]=d.split('/');const f=[ALLELE[a]||'uncertain',ALLELE[b]||'uncertain'].sort();if(f.includes('uncertain'))return 'Indeterminate';const key=f.join('|');const map={'increased|increased':'UM','increased|normal':'RM','normal|normal':'NM','decreased|normal':'IM*','decreased|increased':'IM*','decreased|decreased':'IM*','no|normal':'IM','increased|no':'IM','decreased|no':'PM*','no|no':'PM'};return map[key]||'Indeterminate';}
function scorePheno(a){for(const [cut,ph] of CUTS)if(a<cut)return ph;return 'UM';}
function combined(drugs,which=0){let keep=1;for(const d of drugs){const f=PERP[d].f;if(f)keep*=1-f[which];}return 1-keep;}
function linear(ph,drugs,which=0){const activity=(ACTIVITY[base(ph)]??1)*(1-combined(drugs,which));return {a:activity,ph:scorePheno(activity)};}
function bousman(ph,drugs){let i=ORDER.indexOf(base(ph));const cls=drugs.map(d=>PERP[d].cls);if(cls.includes('strong'))return 'PM';i-=cls.filter(c=>c==='moderate').length;if(cls.some(c=>c&&c.startsWith('inducer')))i++;return ORDER[Math.max(0,Math.min(4,i))];}
function hahn(ph,drugs){const p=base(ph),cls=drugs.map(d=>PERP[d].cls);if(cls.some(c=>['moderate','strong'].includes(c)))return ['NM','IM'].includes(p)?'PM':(['RM','UM'].includes(p)?'IM':p);if(cls.some(c=>c&&c.startsWith('inducer')))return ['NM','RM'].includes(p)?'UM':(p==='IM'?'NM':p);return p;}
function exposure(victim,a){const fm=FM[victim];return 1/((1-fm)+fm*a);}
function assess(diplotype,drugs,victim){const geno=genotype(diplotype);const lin=linear(geno,drugs);const b=bousman(geno,drugs),h=hahn(geno,drugs);const basePh=base(geno);const baseActivity=ACTIVITY[basePh]??1;const unknown=drugs.filter(d=>PERP[d].f===null);return {geno,lin,b,h,baseActivity,baseExposure:exposure(victim,baseActivity),effectiveExposure:exposure(victim,lin.a),unknown,drugs,victim};}
function pct(n){return `${(n*100).toFixed(1)}%`;}
function render(){const diplotype=$('diplotype').value,victim=$('victim').value,drugs=[...document.querySelectorAll('#drugList input:checked')].map(x=>x.value);last=assess(diplotype,drugs,victim);const r=last;const p=base(r.geno),e=r.lin.ph;const shifted=p!==e;
 $('selectedCount').textContent=`${drugs.length} selected`;$('genoPheno').textContent=r.geno;$('genoDesc').textContent=LABEL[r.geno]||'Unmapped phenotype';$('effectivePheno').textContent=e;$('effectiveDesc').textContent=LABEL[e];$('activityScore').innerHTML=`${r.lin.a.toFixed(2)} <small>/ 1.30</small>`;$('activityFill').style.width=`${Math.max(0,Math.min(100,r.lin.a/1.3*100))}%`;
 $('exposureValue').innerHTML=`${r.effectiveExposure.toFixed(2)}<span>×</span>`;$('exposureBase').textContent=`${r.baseExposure.toFixed(2)}×`;$('modifierCount').textContent=drugs.length;
 const state=$('discordanceState');state.classList.toggle('shift',shifted);state.innerHTML=`<span class="state-dot"></span>${shifted?'Phenotype shift detected':'No shift detected'}`;$('discordanceText').textContent=shifted?`The linear model shifts the category from ${p} to ${e} after applying the selected quantitative modifier factors.`:'The linear estimate maps to the same phenotype category as the genotype-predicted result.';
 const warning=$('quantWarning');if(r.unknown.length){warning.hidden=false;warning.querySelector('p').textContent=`The linear model has no quantitative factor for ${r.unknown.join(', ')}. These modifiers are ignored in the linear activity calculation; consult the categorical model comparison.`;}else warning.hidden=true;
 if(REC[victim]){$('recGeno').textContent=REC[victim][p]||'No draft rule for this phenotype.';$('recEffective').textContent=REC[victim][e]||'No draft rule for this phenotype.';$('recFootnote').textContent='Draft rule text in the source prototype; verify against the primary CPIC guideline. Adjusted-phenotype interpretation is not a CPIC-validated recommendation.';}else{$('recGeno').textContent='No recommendation rule included in this prototype.';$('recEffective').textContent='No recommendation rule included in this prototype.';$('recFootnote').textContent='The prototype includes draft recommendation text only for escitalopram and sertraline. No recommendation is inferred for this substrate.';}
 const rows=[['Linear',r.lin.ph,r.lin.a],['Bousman-style',r.b,ACTIVITY[r.b]],['Hahn-style',r.h,ACTIVITY[r.h]]];$('methodRows').innerHTML=rows.map(([name,ph,a])=>`<tr><td>${name}</td><td><span class="table-pill">${ph}</span></td><td>${a.toFixed(2)}</td><td class="${base(r.geno)!==ph?'shift-text':''}">${base(r.geno)!==ph?'Shifted':'—'}</td></tr>`).join('');
}
function simulate(){const scenario=SCENARIOS[$('scenario').value],n=Number($('sampleSize').value),rng=mulberry32(491);const alleleNames=['*1','*2','*17'],weights=[.65,.15,.20];let on=0;const out={linear:{shift:0,rec:0},bousman:{shift:0,rec:0},hahn:{shift:0,rec:0}};for(let i=0;i<n;i++){const a=weighted(rng,alleleNames,weights),b=weighted(rng,alleleNames,weights),dip=[a,b].sort().join('/');const drugs=Object.entries(scenario).filter(([,prob])=>rng()<prob).map(([d])=>d);if(drugs.length)on++;const g=genotype(dip),p=base(g),l=linear(g,drugs),bo=bousman(g,drugs),ha=hahn(g,drugs);for(const [key,ph] of [['linear',l.ph],['bousman',bo],['hahn',ha]]){if(p!==ph)out[key].shift++;if((REC.escitalopram[p]||null)!==(REC.escitalopram[ph]||null))out[key].rec++;}}
 $('onModifier').textContent=pct(on/n);$('linearShift').textContent=pct(out.linear.shift/n);$('linearRec').textContent=pct(out.linear.rec/n);$('simulationMethods').innerHTML=`<div><span>BOUSMAN-STYLE · PHENOTYPE SHIFT</span><strong>${pct(out.bousman.shift/n)}</strong></div><div><span>HAHN-STYLE · PHENOTYPE SHIFT</span><strong>${pct(out.hahn.shift/n)}</strong></div>`;}
function weighted(rng,items,weights){let x=rng()*weights.reduce((a,b)=>a+b,0);for(let i=0;i<items.length;i++){x-=weights[i];if(x<0)return items[i];}return items[items.length-1];}
function mulberry32(a){return function(){let t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
$('runBtn').addEventListener('click',render);$('diplotype').addEventListener('change',render);$('victim').addEventListener('change',render);document.querySelectorAll('#drugList input').forEach(x=>x.addEventListener('change',()=>{ $('selectedCount').textContent=`${document.querySelectorAll('#drugList input:checked').length} selected`; }));$('resetBtn').addEventListener('click',()=>{$('diplotype').value='*1/*1';$('victim').value='escitalopram';document.querySelectorAll('#drugList input').forEach(x=>x.checked=false);render();});$('simulateBtn').addEventListener('click',simulate);
render();simulate();
