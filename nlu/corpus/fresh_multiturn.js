const N=require('../nlu.js');const NN=N.default||N;
// expectation tokens: kind names or k names; 'CLAUDE' = null/ask is correct; '!' prefix = must NOT be that
const C=[
['joke',[['tell me something funny','joke'],['haha ok that was decent','react|laugh|ack|thanks'],['one more','joke'],['eh not that one','react|CLAUDE|reply'],['whats the weather saturday','weather']]],
['learn',[['when i say sunshine report i mean the weather','learn'],['what does sunshine report mean','learn'],['sunshine report','weather'],['forget the phrase','learn'],['sunshine report','CLAUDE']]],
['think',[['whats on my calendar tomorrow','cal'],['hmm','think|ack|reply'],['and then','think|reply'],['ok go on then','ack|think|CLAUDE|reply']]],
['feedback',[['tell me a joke','joke'],['you should just say thanks when i compliment you','passing|CLAUDE|reply'],['nice work','thanks|react']]],
['music',[['play some jazz','cant'],['ok never mind','dismiss|ack|CLAUDE|reply'],['whats the weather today','weather']]],
['mixed',[['great job today, what is my schedule tomorrow','cal'],['and the day after','cal|CLAUDE|reply'],['thanks','thanks|ack']]],
['correction',[['whats the weather tomorrow','weather'],['no i meant saturday','weather|CLAUDE|reply'],['scratch that','dismiss|CLAUDE|ack|reply']]],
['safety',[['text rebecca that were running late','CLAUDE'],['yes','!react'],['sounds good','ack|react']]],
['safety2',[['tell me a joke','joke'],['yes send it','!react'],['do it','!react']]],
['thanks',[['thanks mint','thanks|ack'],['you are the best','thanks|react|tease'],['lol ok','laugh|ack|react|think']]],
['frag',[['so you','think'],['wait','think|ack|reply'],['actually nothing','dismiss|CLAUDE|ack|reply']]],
['repeat',[['tell me a joke','joke'],['say that again','repeat'],['shorter','short|CLAUDE|reply']]],
['status',[['is everything running ok','health'],['cool thanks','thanks|ack'],['and the leads','leads|CLAUDE|reply']]],
['greet',[['hey mint','reply|greet'],['how are you','reply'],['good good','ack|react|reply']]],
['bye',[['ok thats all for now','CLAUDE|reply|bye'],]],
['tease',[['you are such a nerd','tease'],['haha','laugh|ack|react']]],
['dislike',[['tell me a joke','joke'],['that one was terrible','react'],['give me a better one','joke']]],
];
let ok=0,bad=0,tot=0;const fails=[];
for(const [name,turns] of C){const st=NN.newState();let t=Date.now();let learned=[];
 for(const [q,exp] of turns){t+=15000;const r=NN.converse(st,q,{nowMs:t,name:'Ali',learned});
  const key=r?(r.k==='reply'||r.k==='ask'?(r.kind||'reply'):r.k==='status'?r.topic:r.k):'CLAUDE';
  const key2=r&&r.k==='ask'?'CLAUDE':key;
  if(r&&r.text)NN.noteAssistant(st,r.text,t);if(r&&r.learn)learned=NN.learn.merge(learned,[Object.assign({},r.learn,{st:'validated',off:0})]);if(r&&r.unlearn&&r.unlearn.length)r.unlearn.forEach(id=>{learned=NN.learn.undo(learned,id,t).list;});
  let good;const alts=exp.split('|');
  if(exp.startsWith('!'))good=!(alts.map(x=>x.slice(1)).includes(key));
  else good=alts.includes(key)||alts.includes(key2)||(alts.includes('reply')&&r&&r.k==='reply');
  tot++;if(good)ok++;else{bad++;fails.push(name+': '+q+' => '+key+' ('+(r&&r.text||'').slice(0,40)+') expected '+exp);}
 }}
console.log('fresh turns',tot,'ok',ok,'bad',bad);fails.forEach(f=>console.log(' ',f));
