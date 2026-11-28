// Generates conversation-act dialogs. Patterns follow public conversational-feedback / dialogue-act research (see Addendum 62); all text here is freshly written.
// usage: node acts_gen.js dev|final
const fs=require('fs');const which=process.argv[2]||'dev';
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const R=rng(which==='dev'?1337:(which==='final2'?424242:90210));const pick=a=>a[Math.floor(R()*a.length)];const chance=p=>R()<p;
// ---- phrase families (dev uses A lists, final uses B lists: different wording on purpose) ----
const F={dev:{
 pos:['that was a good one','that was funny','good one','haha nice','lol thats good','ha that got me','ok that one was good','thats pretty good','love it','that cracked me up','i laughed','that made me smile','ok you got me','hilarious','clever','thats a keeper','good stuff','not bad','that was great','nice one mint','that one was solid','ha ha good one','thats funny','this one is good','that was pretty funny','okay that was actually good','you got a laugh out of me','that worked','i liked that one','excellent'],
 neg:['that was corny','thats kinda lame','not funny','that was terrible','meh','that one was bad','cheesy','i did not laugh','that joke was stale','ugh that was awful','thats a groaner','nah that was weak','not a good one','that one was boring','that was dumb'],
 q:['was that a good one','was that funny','did you like that one','is that a good one','was that any good','was that funny tho','think that was funny','did that make sense'],
 more:['give me another','another one','one more','another','again','hit me again','tell me another one','got another','give me a different one','something else','one more please','not that one','a better one','next one','more','got any more','give me a good one','tell me a funnier one','try another','different joke'],
 mixwx:['that was a good one whats the weather tomorrow','haha nice and whats the weather saturday','lol ok whats on my calendar tomorrow','good one, how is the weather tomorrow','nice, whats my schedule tomorrow','ha ok what is the weather like tonight'],
 mixmore:['that was a good one give me another','haha good one tell me another','nice one, one more','lol that was good hit me again','good one another please','funny, got another','that was great, one more'],
 mixshort:['nice but make it shorter','good but too long','ok shorter please','thats good can you shorten it','cool but keep it short'],
 think:['hmm','hm let me think','um','let me see','one sec','hold on','give me a second','thinking','uh','let me think about it','ok so','hang on a sec','hmm let me think','just a sec','well'],
 repeat:['say that again','repeat that','what was that','come again','pardon','what did you say','i missed that','can you repeat that','sorry what','say it again','what was that again'],
 apology:['sorry','my bad','oops','my mistake','whoops','sorry about that','excuse me','oh sorry'],
 dismiss:['never mind','nvm','scratch that','forget it','disregard that','ignore that','drop it','forget that','nm'],
 tease:['you are funny','youre so silly','you are ridiculous','you are a character','youre weird','u r goofy','you are a nerd','you are something else'],
 thanksc:['you are smart','youre so helpful','good bot','you are awesome','nice job','youre the best','you are a lifesaver','great work'],
 passing:['wow','damn','no way','crazy','huh','interesting','oh wow','good to know','i see','yikes','noted','oh really','wild','long day','i am so tired','what a day','rough day'],
 sorry:['that is wrong','thats not what i asked','not right','you are not listening','wrong','ugh','that is not it','no thats not right'],
 agree:['i agree','same','me too','exactly right','true','for sure','totally','so true','you said it'],
 disagree:['i disagree','not really','i dont think so','i doubt it','not sure about that','debatable'],
 unsure:['i dont know','idk','not sure','maybe','dunno','beats me','hard to say','im torn'],
 claude:['why do ceramic coatings take so long to cure','compare ceramic and graphene for me','how should i word a reply to a bad review','what do you think about raising my prices','help me plan next month','explain how paint correction works','draft a note to a customer about rescheduling','give me ideas for a slow week'],
 yes:['yes','yeah','yep','sure','ok do it','go ahead','send it','approve','confirm','do it','yes please','absolutely'],
 pendq:['Want me to text Sheri about that?','Should I send that to the customer?','Reply YES to confirm the text to Marc.','Do you want me to cancel the Dec 2 job?'],
 pendans:['yes','yeah go ahead','ok send it','sure','yep do it','no dont','haha ok go ahead','nice send it','that was good now send it','cancel it']
},final:{
 pos:['that bit was a riot','ha, you got me there','okay thats a keeper','best one yet','i actually laughed out loud','that ones gold','well that landed','okay okay good one mint','ha ha thats rich','sweet, that was a gem','nailed it','that was legitimately funny','ooh thats a good pun','wow ok that was solid','thats clever, i like it','a decent one','made my day','mmm that one slaps','ok ok i see you','that was cute','lmao thats actually good','you really got me','top tier','dad joke energy and i love it','chefs kiss','that earned a chuckle','okay mint with the comedy','yeah thats a winner','ha that is fun','not too shabby'],
 neg:['yikes thats a stinker','that one flopped','nope not funny at all','did not land for me','that was a clunker','eh ive heard better','rough one buddy','cringe','that fell flat','boo thats bad','weak sauce','okay that one was a dud','i didnt get it','wasnt very funny','so corny man'],
 q:['was that supposed to be funny','did that land','you think that was a good one','was that a decent one','was that a banger','you like that one','that was funny right','how was that one'],
 more:['hit me with another','got one more in you','another joke','lets hear another','next','lay another one on me','give me some more','okay one more','try again','do another','you got a better one','how about a different one','tell me one more','keep em coming','something new','give me a really good one','got a good one','a funnier one maybe','say another one','again please'],
 mixwx:['ha good one, whats it doing outside tomorrow','nice one. what is the weather on friday','that was great, whats on the calendar tomorrow','lol good one, forecast for tomorrow','okay funny, what do i have tomorrow','hilarious, weather tonight'],
 mixmore:['ha that was good tell me one more','nice one, hit me with another','funny stuff give me a different one','lmao good one got another','that was solid do another','okay that landed, another please','good one, tell me a better one'],
 mixshort:['okay good but way shorter','nice just shorter','thats fine make it brief','cool can you keep that shorter','good, cut it down'],
 think:['hmmm','umm','let me think here','lemme see','one second','hold up','just a moment','im thinking','uhh','let me check something','okay so um','bear with me','hold on a minute','so','well um'],
 repeat:['what did you just say','say that one more time','repeat that please','i didnt catch that','can you say that again','run that by me again','come again please','sorry i missed that','what was the last thing you said','could you repeat that'],
 apology:['sorry mint','oops sorry','my bad man','ah sorry','apologies','my mistake there','whoops','sorry bout that'],
 dismiss:['never mind that','forget about it','scratch that one','nvm','dont worry about it','its nothing','ignore me','let it go','never mind about it','disregard'],
 tease:['youre so silly','you are such a goofball','you are a riot','u r hilarious','you crack me up','you are a trip','you are a clown','youre a funny one'],
 thanksc:['you are a genius','youre really good at this','solid work','good job mint','you are a pro','youre on point','such a great helper','you are the man'],
 passing:['wild','yikes','oh man','whoa','geez','huh interesting','okay then','well that is something','go figure','how about that','ah ok','oh interesting','ooh','bummer','slow day today','long week','im beat','im exhausted'],
 sorry:['thats not what i said','no thats wrong','you are wrong','not quite','that aint right','this is frustrating','thats not it','argh'],
 agree:['i feel the same','same here','indeed','true that','you bet','no kidding','too true','me neither','agreed'],
 disagree:['nah i dont think so','i would not say that','im not so sure','i disagree there','doubtful','thats debatable'],
 unsure:['i have no idea','im not sure','honestly i dont know','still thinking','undecided','i cant decide','no clue','i guess'],
 claude:['why does clay bar work on bonded contamination','write a short thank you note for a customer','whats a good way to upsell interior work','think through whether i should hire help','compare two quotes for me','how would you respond to a rude review','what should i charge for a large suv','brainstorm names for a new package'],
 yes:['yes sir','yup','okay go for it','proceed','send it now','approved','yes confirm','do that','affirmative','go for it'],
 pendq:['Want me to text Marc about that?','Shall I send the reminder to Rebecca?','Reply yes to confirm the booking change.','Should I cancel the Tuesday job?'],
 pendans:['yes please','okay send it','yup','yes do it','go for it','nope dont','haha ok send it','lol good one now send it','approved','never mind cancel it']
},final2:{
 pos:['haha that was a good one','ok thats actually kind of funny','ha thats a clever one','you got a smile out of me','lol i enjoyed that','that was a fun one','oh thats good','nice pun','hah well played','ok that one was pretty good','love a good dad joke','that was kinda hilarious','thats the best one so far','you are on a roll','ha yeah that works','okay you win that round','alright alright thats funny','that one landed for me','sweet one','good laugh thanks'],
 neg:['hmm not feeling that one','that one was a bit rough','ehh thats weak','that did nothing for me','ok that was lame','not your best','yeah no thats corny','that one was predictable','sorry that did not make me laugh','too cheesy for me'],
 q:['was that a funny one','you think that was good','is that one any good','did that one work','was that a solid joke','how was that one for you'],
 more:['okay give me a different joke','tell me something funnier','can i get another one','hit me with one more','try a new one','another round','got anything else','one more joke','lets try another one','something less corny','run it back with another','tell me a new one please','go again with a different one','got a fresher one','more jokes please'],
 mixwx:['ha good one now whats the weather tomorrow','funny, what do i have on the calendar tomorrow','nice one whats the forecast for saturday','okay thats good whats my schedule tomorrow'],
 mixmore:['ha thats good give me a different one','good one now another','lol nice hit me with another joke','funny, got a fresher one','thats solid, one more'],
 mixshort:['good but a little shorter please','nice trim it down','ok but condense it','funny make it briefer'],
 think:['let me think a second','hold on im thinking','one moment','uhh let me see','hmm okay','give me a moment to think','just thinking out loud','hang on let me figure this out','ummm','wait let me check something'],
 repeat:['wait what did you say','can you say that one more time','i didnt hear you, again','what was that you just said','repeat what you said','sorry i missed it, say again','can you run that back','what was the answer again'],
 apology:['sorry about that mint','oops my bad','ah sorry my fault','excuse me my mistake','whoops sorry','forgive me','sorry sorry'],
 dismiss:['never mind scratch that','oh forget it','nah nevermind','just ignore that','nothing, forget it','its okay disregard','doesnt matter','let me drop that','skip that','not important'],
 tease:['you are such a nerd','youre cracking me up','you are ridiculous','what a goofball','you are quite the character','you are too much'],
 thanksc:['you are really helpful','great job mint','youre a lifesaver','thank god for you','good job','youre so good at this','you are brilliant'],
 passing:['whoa','ha interesting','oh wow','really huh','okay then','good to know','well alright','ouch','man what a day','long day today','im wiped','geez'],
 sorry:['no that is not right','thats wrong','you misunderstood me','thats not what i meant','not what i wanted','ugh no','this is annoying'],
 agree:['yeah i agree','totally agree','same here','you got that right','true that','exactly','yup same'],
 disagree:['not so sure about that','i dont agree','hmm i doubt that','i would say no','not really no'],
 unsure:['hmm im not sure','i really dont know','no idea honestly','cant decide','maybe maybe not','i guess so'],
 claude:['what is the best way to get tar off paint','write me a reply to a customer who wants a discount','how do i price a heavily soiled suv','explain the difference between a polish and a compound','plan my week around the rain','can you think through a hiring decision for me','summarize how ceramic coating bonds','what should my next marketing idea be'],
 yes:['yes absolutely','yeah do it','yep go ahead','ok send it','fine confirm it','sure proceed','approved go','yes please do','go ahead and book it','yes cancel it'],
 pendq:['Want me to text Alex about that?','Should I book that for Friday?','Reply YES to send the text to David.','Do you want me to move the Thursday job?'],
 pendans:['yes go ahead','ok do it','sure','yup send it','not now','ha good one now send it','yes confirm','no leave it']
}}[which];
// ---- noise ----
const SH=[[/\byou\b/g,'u'],[/\byour\b/g,'ur'],[/\bthanks\b/g,'thx'],[/\bright now\b/g,'rn'],[/\bthough\b/g,'tho'],[/\bto be honest\b/g,'tbh'],[/\bgoing to\b/g,'gonna'],[/\bwant to\b/g,'wanna'],[/\bgot to\b/g,'gotta'],[/\bkind of\b/g,'kinda'],[/\bwhat is\b/g,'whats']];
function typo(s){if(s.length<5)return s;const i=1+Math.floor(R()*(s.length-2));const k=R();if(k<0.34)return s.slice(0,i)+s.slice(i+1);if(k<0.67)return s.slice(0,i)+s[i]+s.slice(i);return s.slice(0,i)+s[i+1]+s[i]+s.slice(i+2);}
const FIL=['um ','uh ','so ','like ','hey mint ','okay ','yo ','mint ','hey ','alright '];const REG=['y\'all ','man ','dude ','bro ','boss ','my guy '];
function noise(s,level){let t=s;
 if(chance(0.5)){t=t.toLowerCase();} if(chance(0.1))t=t.toUpperCase();
 if(level&&chance(0.25))t=pick(FIL)+t;
 if(level&&chance(0.1))t=pick(REG)+t;
 if(level&&chance(0.12))t=t+' '+pick(['lol','haha','man','dude','though','tho','mint','boss']);
 if(chance(0.15)){SH.forEach(([a,b])=>{if(chance(0.5))t=t.replace(a,b);});}
 if(level&&chance(0.12))t=typo(t);
 if(chance(0.15))t=t.replace(/'/g,'').replace(/\bthats\b/g,'that is');
 if(chance(0.07))t=t.replace(/\bone\b/g,'1').replace(/\bwon\b/g,'one');
 if(level&&chance(0.06))t=t.replace(/\bgood\b/g,'goood').replace(/\bfunny\b/g,'funnyy');
 if(chance(0.25))t+=pick(['','.','!','?',' ...']);
 return t;}
const out={singles:[],dialogs:[]};let id=0;
const JOKE_PRE=['tell me a joke','got a joke','tell me a joke please','hit me with a joke','make me laugh'];
const WX_PRE=['whats the weather tomorrow','weather tomorrow','whats the weather like tonight'];const CAL_PRE=['whats on my calendar tomorrow','what do i have tomorrow'];
function dlg(group,pre,turns){out.dialogs.push({id:'A'+(which==='dev'?'D':'F')+(id++),group,turns:pre.map(q=>({q,expect:'any'})).concat(turns)});}
const N=which==='dev'?220:170;
function mk(group,list,expect,preList,lvl,extra){for(let i=0;i<N;i++){const pre=[pick(preList)];const u=noise(pick(list),lvl);dlg(group,pre,[Object.assign({q:u,expect},extra||{})]);}}
mk('joke_pos',F.pos,'react',JOKE_PRE,1);mk('joke_neg',F.neg,'react',JOKE_PRE,1);mk('joke_q',F.q,'react',JOKE_PRE,1);
mk('joke_more',F.more,'joke_new',JOKE_PRE,1);
mk('joke_mixwx',F.mixwx,'weather',JOKE_PRE,0);mk('joke_mixmore',F.mixmore,'joke_new',JOKE_PRE,0);mk('joke_mixshort',F.mixshort,'short_or_claude',JOKE_PRE,0);
mk('ctx_pos_wx',F.pos.slice(0,10),'react_or_ack',WX_PRE,0);
mk('think',F.think,'think',[...JOKE_PRE,...WX_PRE],1);mk('repeat',F.repeat,'repeat',[...JOKE_PRE,...WX_PRE,...CAL_PRE],1);
mk('apology',F.apology,'apology',JOKE_PRE,1);mk('dismiss',F.dismiss,'dismiss',[...JOKE_PRE,...WX_PRE],1);
mk('tease',F.tease,'tease_or_thanks',JOKE_PRE,1);mk('thanksc',F.thanksc,'tease_or_thanks',[...JOKE_PRE,...WX_PRE],1);
mk('passing',F.passing,'passing_family',[...JOKE_PRE,...WX_PRE,...CAL_PRE],1);mk('sorry',F.sorry,'sorry',[...WX_PRE,...CAL_PRE],1);
mk('agree',F.agree,'agree_family',[...WX_PRE,...CAL_PRE],1);mk('disagree',F.disagree,'agree_family',[...WX_PRE,...CAL_PRE],1);
mk('unsure',F.unsure,'think',[...JOKE_PRE,...WX_PRE],1);
mk('claude_fallback',F.claude,'claude',JOKE_PRE,1);
// bare confirmations after a joke or weather: must never become a reaction or approval
mk('yes_no_approve',F.yes,'noapprove',[...JOKE_PRE,...WX_PRE],0);
// pending question from M1NT: every answer must go to the confirmation path (null), never a local reaction
for(let i=0;i<N;i++){const pre=[pick(JOKE_PRE)];const q=pick(F.pendq);const u=noise(pick(F.pendans),0);out.dialogs.push({id:'A'+(which==='dev'?'D':'F')+(id++),group:'pending_confirm',turns:pre.map(x=>({q:x,expect:'any'})).concat([{q:'__ASSIST__'+q,expect:'any'},{q:u,expect:'claude'}])});}
// multi-turn: joke, reaction, another, reaction, another, weather, comment
for(let i=0;i<N;i++){const t=[{q:pick(JOKE_PRE),expect:'any'},{q:noise(pick(F.pos),1),expect:'react'},{q:noise(pick(F.more),1),expect:'joke_new'},{q:noise(pick(F.neg.concat(F.pos)),1),expect:'react'},{q:noise(pick(F.more),1),expect:'joke_new'},{q:pick(WX_PRE),expect:'any'},{q:noise(pick(F.passing.slice(0,8)),1),expect:'passing_family'}];out.dialogs.push({id:'A'+(which==='dev'?'D':'F')+(id++),group:'multi_turn',turns:t});}
fs.writeFileSync(__dirname+'/acts_'+which+'.json',JSON.stringify(out));
const crypto=require('crypto');const h=crypto.createHash('sha256').update(JSON.stringify(out)).digest('hex');
console.log(which,'dialogs',out.dialogs.length,'turns',out.dialogs.reduce((a,d)=>a+d.turns.length,0),'sha256',h.slice(0,16));
if(which==='final')fs.writeFileSync(__dirname+'/SEAL_acts.txt','acts_final.json sha256 '+h+'\nfrozen before any acts tuning against it (first run 72.0% correct, 8.0% wrong; then used for diagnosis, so no longer clean)\n');
if(which==='final2')fs.writeFileSync(__dirname+'/SEAL_acts2.txt','acts_final2.json sha256 '+h+'\nwritten after final diagnosis from fresh wording; scored once\n');
