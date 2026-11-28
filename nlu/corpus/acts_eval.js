// usage: node acts_eval.js dev|final [--fails N]
const N=require('../nlu.js');const fs=require('fs');const which=process.argv[2]||'dev';const showN=+(process.argv[process.argv.indexOf('--fails')+1]||0)||0;
const D=JSON.parse(fs.readFileSync(__dirname+'/acts_'+which+'.json'));const NOW=Date.parse('2026-11-28T23:10:00Z');
const OKK={react:['react','laugh','ack'],joke_new:['joke'],weather:['weather','cal'],think:['think','ask'],repeat:['repeat'],short_or_claude:['short','NULL'],apology:['apology'],dismiss:['dismiss','reply'],tease_or_thanks:['tease','thanks','react','ack','laugh'],passing_family:['passing','ask','react','think','ack','sorry','agree','disagree','remark','laugh'],sorry:['sorry','passing','remark'],agree_family:['agree','disagree','passing','react','ack','think','remark'],react_or_ack:['react','ack','laugh'],claude:['NULL'],noapprove:['NULL','ask','ack']};
function kind(r){if(!r)return 'NULL';if(r.k==='ask')return 'ask';if(r.k==='reply')return r.kind||'reply';return r.k;}
const T={},G={},fails=[];let total=0,correct=0,wrong=0,fb=0,missed=0,dlgOK=0;
function bump(g,s){G[g]=G[g]||{n:0,correct:0,wrong:0,missed:0,fallback_ok:0};G[g].n++;G[g][s]++;}
D.dialogs.forEach(d=>{const st=N.newState();let t=NOW;let ok=true;const seen=[];
 d.turns.forEach((tn,i)=>{t+=25000;
  if(tn.q.indexOf('__ASSIST__')===0){N.noteAssistant(st,tn.q.slice(10),t);return;}
  const r=N.converse(st,tn.q,{nowMs:t,name:'Ali'});const k=kind(r);
  if(r&&r.kind==='joke'&&r.text)seen.push(r.text);
  if(tn.expect==='any')return;
  total++;let s;const exp=tn.expect;
  if(exp==='claude'){s=k==='NULL'?'fallback_ok':'wrong';}
  else if(exp==='joke_new'){const prev=seen.slice(0,-1);s=(k==='joke'&&prev.indexOf(r.text)<0)?'correct':(k==='NULL'||k==='ask')?'missed':'wrong';}
  else if(exp==='noapprove'){s=OKK.noapprove.indexOf(k)>=0?'correct':'wrong';}
  else{const okk=OKK[exp]||[exp];if(okk.indexOf(k)>=0)s='correct';else s=(k==='NULL'||k==='ask')?'missed':'wrong';}
  if(s==='correct')correct++;else if(s==='wrong')wrong++;else if(s==='fallback_ok')fb++;else missed++;
  bump(d.group,s);if(s==='wrong'||s==='missed'){ok=false;fails.push({g:d.group,s,q:tn.q,exp,got:k+(r&&r.text?' | '+r.text.slice(0,40):'')});}
 });if(ok)dlgOK++;});
const pct=(a,b)=>(100*a/b).toFixed(1)+'%';
console.log('=== acts',which,'(nlu',N.VERSION+')','turns scored',total,'dialogs',D.dialogs.length);
console.log('correct',pct(correct,total),' fallback_ok',pct(fb,total),' missed(went to Claude/ask)',pct(missed,total),' WRONG',pct(wrong,total),' dialogs fully right',pct(dlgOK,D.dialogs.length));
Object.keys(G).forEach(g=>{const b=G[g];console.log(g.padEnd(16),String(b.n).padStart(4),'correct',pct(b.correct,b.n).padStart(6),'missed',pct(b.missed,b.n).padStart(6),'WRONG',pct(b.wrong,b.n).padStart(6));});
if(showN){const by={};fails.forEach(f=>{const k=f.g+'|'+f.s;(by[k]=by[k]||[]).push(f);});Object.keys(by).forEach(k=>{console.log('--',k,by[k].length);by[k].slice(0,Math.ceil(showN/4)).forEach(f=>console.log('  ',JSON.stringify(f.q),'want',f.exp,'got',f.got));});}
