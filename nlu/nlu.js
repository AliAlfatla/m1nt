/* M1NT shared language layer (v1). Pure functions, no network, no secrets.
   Used inline by the owner-SMS scenario (F) and by the desktop/phone screen.
   Everything here is READ-ONLY or chat. It never grants access: customer texts,
   booking changes and other owner actions stay behind the code unlock elsewhere. */
(function(root){
'use strict';
var TZ='America/New_York';
var DAYS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
var DAYS3={sun:0,mon:1,tue:2,tues:2,wed:3,weds:3,thu:4,thur:4,thurs:4,fri:5,sat:6};
var MONTHS=['january','february','march','april','may','june','july','august','september','october','november','december'];
var MON3={jan:0,feb:1,mar:2,apr:3,jun:5,jul:6,aug:7,sep:8,sept:8,oct:9,nov:10,dec:11};

/* ---------- time helpers (Eastern) ---------- */
function etParts(ms){
 var f=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false});
 var o={};f.formatToParts(new Date(ms)).forEach(function(p){o[p.type]=p.value;});
 var wd={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6}[o.weekday];
 return {y:+o.year,m:+o.month,d:+o.day,wd:wd,h:(+o.hour)%24,mi:+o.minute};
}
function pad(n){return (n<10?'0':'')+n;}
function ymd(y,m,d){var t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()+'-'+pad(t.getUTCMonth()+1)+'-'+pad(t.getUTCDate());}
function addDays(s,n){var p=s.split('-');var t=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]));t.setUTCDate(t.getUTCDate()+n);return t.getUTCFullYear()+'-'+pad(t.getUTCMonth()+1)+'-'+pad(t.getUTCDate());}
function wdOf(s){var p=s.split('-');return new Date(Date.UTC(+p[0],+p[1]-1,+p[2])).getUTCDay();}
function pretty(s){var p=s.split('-');var t=new Date(Date.UTC(+p[0],+p[1]-1,+p[2],12));return t.toLocaleDateString('en-US',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric'});}
function prettyShort(s){var p=s.split('-');var t=new Date(Date.UTC(+p[0],+p[1]-1,+p[2],12));return t.toLocaleDateString('en-US',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'});}
function todayStr(ms){var e=etParts(ms);return ymd(e.y,e.m,e.d);}

/* ---------- normalisation (typos, slang, shorthand, fillers, voice) ---------- */
var SLANG=[
 [/\bwhats\b|\bwhat's\b|\bwhatre\b|\bwut\b|\bwat\b|\bwhts\b/g,'what is'],
 [/\bhows\b|\bhow's\b/g,'how is'],[/\bwheres\b|\bwhere's\b/g,'where is'],[/\bwhos\b|\bwho's\b/g,'who is'],
 [/\bthats\b|\bthat's\b/g,'that is'],[/\bits\b(?=\s+(?:the|a|going|gonna|raining|snowing|cold|hot|time))/g,'it is'],
 [/\bim\b|\bi'm\b/g,'i am'],[/\bive\b|\bi've\b/g,'i have'],[/\bid\b(?=\s+like)/g,'i would'],[/\bi'd\b/g,'i would'],[/\bi'll\b|\bill\b(?=\s+(?:be|need|have|take))/g,'i will'],
 [/\bdont\b|\bdon't\b/g,'do not'],[/\bcant\b|\bcan't\b/g,'cannot'],[/\bwont\b|\bwon't\b/g,'will not'],[/\bdidnt\b|\bdidn't\b/g,'did not'],
 [/\bu\b/g,'you'],[/\bur\b/g,'your'],[/\br\b/g,'are'],[/\by\b(?=\s)/g,'why'],[/\bk\b|\bkk\b|\bkay\b|\bokay\b|\bokey\b|\bokie\b|\bokey dokey\b|\ball right\b|\balright\b|\baight\b|\bayt\b/g,'ok'],[/\bhi\b|\bhey\b|\bheyo\b/g,'hello'],
 [/\bthx\b|\bthnx\b|\bthanx\b|\btnx\b|\bty\b|\btysm\b|\bthank u\b|\bthnks\b|\bthanks a lot\b|\bthank you so much\b|\bthanks so much\b/g,'thanks'],
 [/\bpls\b|\bplz\b|\bplss\b|\bpleeease\b/g,'please'],
 [/\btmrw\b|\btmr\b|\btmw\b|\b2morrow\b|\b2mrw\b|\btomorow\b|\btommorow\b|\btommorrow\b|\btomoro\b|\btmrrw\b|\btomorrow\b/g,'tomorrow'],
 [/\btonite\b|\b2nite\b|\btonigth\b|\btonigt\b/g,'tonight'],[/\bnxt\b/g,'next'],[/\bwknd\b|\bweekend\b/g,'weekend'],
 [/\brn\b/g,'right now'],[/\bidk\b/g,'i do not know'],[/\bbtw\b/g,'by the way'],[/\bimo\b/g,'in my opinion'],
 [/\bgonna\b/g,'going to'],[/\bwanna\b/g,'want to'],[/\bgotta\b/g,'got to'],[/\blemme\b/g,'let me'],[/\bgimme\b/g,'give me'],[/\bkinda\b/g,'kind of'],[/\bya\b|\byah\b|\byeah\b|\byea\b|\byuh\b/g,'yes'],[/\bnah\b|\bnope\b|\bnaw\b/g,'no'],
 [/\by'all\b|\byall\b/g,'you all'],[/\bcal\b(?=\s|$)/g,'calendar'],[/\bcalender\b|\bcalandar\b|\bcalendr\b|\bcalender\b|\bcelendar\b/g,'calendar'],
 [/\bschedual\b|\bshedule\b|\bschedulle\b|\bschedul\b|\bsked\b/g,'schedule'],[/\bapointment\b|\bappointmnt\b|\bappt\b|\bappts\b|\bappointmet\b/g,'appointment'],
 [/\bwether\b|\bweathr\b|\bwheather\b|\bweather\b|\bwhether report\b/g,'weather'],[/\bforcast\b|\bforecast\b/g,'forecast'],
 [/\bfollowup\b|\bfollow up\b|\bfollow-up\b|\bfollowups\b|\bfollow ups\b|\bfollow-ups\b|\bfolow ups?\b|\bfollowp\b/g,'followup'],
 [/\bevrything\b|\beverthing\b|\beverythng\b/g,'everything'],[/\bwhats up\b|\bwazzup\b|\bwassup\b|\bsup\b/g,'what is up'],
 [/\bmorn\b|\bmornin\b|\bmorning\b/g,'morning'],[/\bgn\b/g,'goodnight'],[/\bgm\b/g,'good morning'],[/\bttyl\b/g,'talk to you later'],[/\bbrb\b/g,'be right back'],
 [/\bwhat day is it\b|\bwhat day it is\b|\bwhat day today\b/g,'what day is today'],
 [/\bimma\b|\bimna\b/g,'i am going to'],[/\bholla\b|\bhiya\b|\bhii+\b|\bheyy+\b|\bheya\b|\bhey there\b|\bhowdy\b|\bhullo\b|\bhellooo*\b|\byo\b/g,'hello'],
 [/\bm1nt\b|\bm 1 n t\b|\bmints\b/g,'mint']
];
var FILL=/\b(um+|uh+|uhh+|er+|erm|hmm+|mm+|ah+|oh|like|you know|i mean|sort of|kind of|basically|actually|literally|honestly|just|really|so|well|anyway|anyways|ok so|okay so|alright so|right so|hey mint|hello mint|mint|please|real quick|quick|quickly|for me|for us|if you can|if you could|if possible|when you get a chance|real fast|by the way|one sec|hold on|let me see|let me think|ok|okay|alright|right|yes|hello|hey|hi)\b/g;
var ONES={zero:0,oh:0,one:1,two:2,to:2,too:2,three:3,four:4,for:4,fore:4,five:5,six:6,seven:7,eight:8,ate:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19};
var TENS={twenty:20,thirty:30,forty:40,fourty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
function words2num(s){
 /* turns "twenty five" -> 25, "a hundred and ten" -> 110, "three point five" -> 3.5, keeps digits */
 var t=s.split(/\s+/),out=[],i=0;
 function isNum(w){return ONES.hasOwnProperty(w)&&w!=='to'&&w!=='too'&&w!=='for'&&w!=='fore'&&w!=='oh'&&w!=='ate'||TENS.hasOwnProperty(w)||w==='hundred'||w==='thousand'||w==='million'||w==='half';}
 while(i<t.length){
  var w=t[i];
  if(!isNum(w)&&!(w==='a'&&(t[i+1]==='hundred'||t[i+1]==='thousand'||t[i+1]==='million'))){out.push(w);i++;continue;}
  var total=0,cur=0,used=0,j=i,any=false;
  while(j<t.length){
   var x=t[j];
   if(x==='a'&&(t[j+1]==='hundred'||t[j+1]==='thousand'||t[j+1]==='million')){cur=cur||1;j++;continue;}
   if(x==='and'&&any&&j+1<t.length&&(ONES.hasOwnProperty(t[j+1])||TENS.hasOwnProperty(t[j+1])))  {j++;continue;}
   if(ONES.hasOwnProperty(x)&&x!=='to'&&x!=='too'&&x!=='for'&&x!=='fore'&&x!=='oh'&&x!=='ate'){cur+=ONES[x];any=true;j++;continue;}
   if(TENS.hasOwnProperty(x)){cur+=TENS[x];any=true;j++;continue;}
   if(x==='hundred'){cur=(cur||1)*100;any=true;j++;continue;}
   if(x==='thousand'){total+=(cur||1)*1000;cur=0;any=true;j++;continue;}
   if(x==='million'){total+=(cur||1)*1000000;cur=0;any=true;j++;continue;}
   break;
  }
  if(!any){out.push(w);i++;continue;}
  var val=total+cur;
  if(t[j]==='point'){var dg='';var k=j+1;while(k<t.length&&ONES.hasOwnProperty(t[k])&&ONES[t[k]]<10&&t[k]!=='to'&&t[k]!=='for'){dg+=ONES[t[k]];k++;}if(dg){val=val+'.'+dg;j=k;}}
  out.push(String(val));i=j;
 }
 return out.join(' ');
}
function norm(q){
 var x=String(q||'').toLowerCase().replace(/[\u2018\u2019`]/g,"'").replace(/[\u201c\u201d]/g,'"');
 x=x.replace(/(\d),(\d{3})\b/g,'$1$2');
 x=x.replace(/(\d)\.(\d)/g,'$1\u0001$2');
 x=x.replace(/[\u00d7\u2715\u2716*]/g,' times ').replace(/\u00f7/g,' divided by ').replace(/\^/g,' to the power of ');
 x=x.replace(/(\d)\s*%/g,'$1 percent ').replace(/(\d)\s*x\s*(?=\d)/g,'$1 times ');
 x=x.replace(/(\d)\s*\+\s*(?=\d)/g,'$1 plus ').replace(/(\d)\s*[-\u2212\u2013]\s*(?=\d)/g,'$1 minus ').replace(/(\d)\s*\/\s*(?=\d)(?!\d*\s*(?:am|pm))/g,'$1 divided by ');
 x=x.replace(/[^a-z0-9'\u0001:$ ]+/g,' ').replace(/\u0001/g,'.').replace(/\s+/g,' ').trim();
 SLANG.forEach(function(r){x=x.replace(r[0],r[1]);});
 x=x.replace(/'/g,'');
 x=words2num(x);
 return x.replace(/\s+/g,' ').trim();
}
function core(q){ /* normalised + fillers removed, for matching */
 var x=norm(q);
 var y=x.replace(FILL,' ').replace(/\s+/g,' ').trim();
 return y||x;
}

function nthWd(y,mo,wd,nth){var d=new Date(Date.UTC(y,mo-1,1));var off=(wd-d.getUTCDay()+7)%7;return ymd(y,mo,1+off+7*(nth-1));}
function holiday(nm,y){
 if(/christmas eve/.test(nm))return ymd(y,12,24);if(/christmas|xmas/.test(nm))return ymd(y,12,25);if(/new year/.test(nm))return ymd(y+1,1,1);if(/thanksgiving/.test(nm))return nthWd(y,11,4,4);if(/halloween/.test(nm))return ymd(y,10,31);if(/valentine/.test(nm))return ymd(y,2,14);if(/fourth of july|july 4th|independence/.test(nm))return ymd(y,7,4);if(/labor day/.test(nm))return nthWd(y,9,1,1);if(/memorial day/.test(nm)){var l=new Date(Date.UTC(y,5,0));var back=(l.getUTCDay()+6)%7;return ymd(y,5,31-back);}if(/mlk|martin luther king/.test(nm))return nthWd(y,1,1,3);if(/presidents day/.test(nm))return nthWd(y,2,1,3);if(/black friday/.test(nm))return addDays(nthWd(y,11,4,4),1);
 return null;}
/* ---------- date phrases ---------- */
function monthIdx(w){w=w.slice(0,9);for(var i=0;i<12;i++){if(MONTHS[i]===w||MONTHS[i].slice(0,3)===w.slice(0,3)&&w.length>=3&&MONTHS[i].indexOf(w)===0)return i;}return MON3.hasOwnProperty(w)?MON3[w]:-1;}
function resolveDate(s,nowMs){
 /* returns {start,end,label,single} or null. s is normalised text. */
 var now=etParts(nowMs),today=ymd(now.y,now.m,now.d),m;
 var hm=s.match(/\b(christmas eve|christmas|xmas|new years?(?: day)?|thanksgiving|halloween|valentines?(?: day)?|fourth of july|july 4th|independence day|labor day|memorial day|mlk day|presidents day|black friday)\b/);
 if(hm){var hy=now.y,hd=holiday(hm[1],hy);if(hd&&hd<today)hd=holiday(hm[1],hy+1);if(hd)return {start:hd,end:hd,single:true};}
 if(/\bday after tomorrow\b|\bovermorrow\b/.test(s)){var d=addDays(today,2);return {start:d,end:d,single:true};}
 if(/\btomorrow\b/.test(s)&&!/\btomorrow night\b.*\btomorrow\b/.test(s)){var d1=addDays(today,1);return {start:d1,end:d1,single:true,night:/\bnight\b|\bevening\b/.test(s)};}
 if(/\btonight\b|\bthis evening\b|\bthis afternoon\b|\bthis morning\b|\btoday\b|\bright now\b|\bcurrently\b|\bnow\b/.test(s)&&!/\bnext\b/.test(s)){return {start:today,end:today,single:true,night:/\btonight\b|\bevening\b/.test(s)};}
 if(/\byesterday\b/.test(s)){var y=addDays(today,-1);return {start:y,end:y,single:true,past:true};}
 if(/\bthis weekend\b|\bover the weekend\b|\bweekend\b/.test(s)){var wd=wdOf(today);var sat=wd===0?addDays(today,-1):addDays(today,(6-wd+7)%7);if(wd===0)sat=addDays(today,-1);return {start:sat<today?today:sat,end:addDays(sat,1),single:false};}
 if(/\bnext week\b/.test(s)){var wdn=wdOf(today);var mon=addDays(today,((8-wdn)%7)||7);return {start:mon,end:addDays(mon,6),single:false};}
 if(/\bthis week\b|\bthe week\b|\bfor the week\b|\brest of the week\b/.test(s)){var wdt=wdOf(today);var sun=addDays(today,(7-wdt)%7);return {start:today,end:sun,single:false};}
 if(/\bnext month\b/.test(s)){var nm=now.m%12+1,ny=now.m===12?now.y+1:now.y;return {start:ymd(ny,nm,1),end:addDays(ymd(nm===12?ny+1:ny,nm===12?1:nm+1,1),-1),single:false};}
 if(/\bin (\d+) days?\b/.test(s)){m=s.match(/\bin (\d+) days?\b/);var dd=addDays(today,+m[1]);return {start:dd,end:dd,single:true};}
 /* weekday names */
 var wdm=s.match(/\b(?:(this|next|coming|on)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues?|wed|weds|thurs?|thu|fri|sat)\b/);
 if(wdm){var idx=DAYS.indexOf(wdm[2]);if(idx<0)idx=DAYS3[wdm[2]];if(idx!==undefined&&idx>=0){var cur=wdOf(today);var delta=(idx-cur+7)%7;if(wdm[1]==='next'&&delta<=0)delta+=7;else if(wdm[1]==='next'&&delta>0&&idx>cur&&false)delta+=7;var dt=addDays(today,delta);return {start:dt,end:dt,single:true,night:/\bnight\b|\bevening\b/.test(s)};}}
 /* month + day */
 var md=s.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\s+(\d{1,2})(?:st|nd|rd|th)?\b/);
 var dm=s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\b/);
 var mm=md||null,day,mon;
 if(md){mon=monthIdx(md[1]);day=+md[2];}else if(dm){mon=monthIdx(dm[2]);day=+dm[1];}
 if(mon!==undefined&&mon>=0&&day>=1&&day<=31){var yr=now.y;var cand=ymd(yr,mon+1,day);if(cand<today)cand=ymd(yr+1,mon+1,day);return {start:cand,end:cand,single:true};}
 var sl=s.match(/\b(\d{1,2})\s*(?:\/)\s*(\d{1,2})\b/)||s.match(/\b(\d{1,2}) (?:slash) (\d{1,2})\b/);
 if(sl&&+sl[1]>=1&&+sl[1]<=12&&+sl[2]>=1&&+sl[2]<=31){var c2=ymd(now.y,+sl[1],+sl[2]);if(c2<today)c2=ymd(now.y+1,+sl[1],+sl[2]);return {start:c2,end:c2,single:true};}
 var th=s.match(/\bthe (\d{1,2})(?:st|nd|rd|th)\b/);
 if(th&&+th[1]>=1&&+th[1]<=31){var c3=ymd(now.y,now.m,+th[1]);if(c3<today){var nm2=now.m===12?1:now.m+1;c3=ymd(now.m===12?now.y+1:now.y,nm2,+th[1]);}return {start:c3,end:c3,single:true};}
 return null;
}

/* ---------- math ---------- */
function fmtNum(n){
 if(!isFinite(n))return null;
 var r=Math.round(n*1e9)/1e9;
 var s=Math.abs(r)>=1e15?r.toExponential(6):String(r);
 if(Math.abs(r)>=1000&&Math.abs(r)<1e15&&/^-?\d+(\.\d+)?$/.test(s)){var p=s.split('.');p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');s=p.join('.');}
 return s;
}
function evalExpr(str){
 /* tiny safe parser: numbers, + - * / ^ ( ) and unary minus. returns number or null */
 var t=[],re=/\s*(\d+(?:\.\d+)?|\*\*|[+\-*\/^()%])/y,i=0,m;
 str=str.replace(/\s+/g,'');
 var pos=0;
 while(pos<str.length){var mm=/^(\d+(?:\.\d+)?|\*\*|[+\-*\/^()])/.exec(str.slice(pos));if(!mm)return null;t.push(mm[1]==='**'?'^':mm[1]);pos+=mm[1].length;}
 var k=0;
 function peek(){return t[k];}
 function next(){return t[k++];}
 function prim(){var x=next();if(x===undefined)throw 0;if(x==='('){var v=add();if(next()!==')')throw 0;return v;}if(x==='-')return -pow();if(x==='+')return pow();if(/^\d/.test(x))return parseFloat(x);throw 0;}
 function pow(){var b=prim();if(peek()==='^'){next();var e=pow();return Math.pow(b,e);}return b;}
 function mul(){var v=pow();while(peek()==='*'||peek()==='/'){var o=next();var r=pow();if(o==='/'){if(r===0)throw 1;v=v/r;}else v=v*r;}return v;}
 function add(){var v=mul();while(peek()==='+'||peek()==='-'){var o=next();var r=mul();v=o==='+'?v+r:v-r;}return v;}
 try{var v=add();if(k!==t.length)return null;return v;}catch(e){return e===1?'div0':null;}
}
function mathAnswer(q){
 var s=core(q).replace(/\b(bucks?|dollars?|usd|bux)\b/g,' ').replace(/\b(what is|calculate|calc|compute|how much is|how many is|figure out|work out|solve|equals?|is equal to|answer|the answer to|do the math|math)\b/g,' ').replace(/\s+/g,' ').trim();
 s=s.replace(/\bhow much (?:is|are)\b/g,' ').replace(/\bto the power of\b/g,' pow ').replace(/\bthe\b/g,' ').replace(/\s+/g,' ').trim();
 var m;
 if((m=s.match(/^(\d+(?:\.\d+)?) (?:minus|less|take away|take off|knock off|subtract) (\d+(?:\.\d+)?) percent$/))){return {text:fmtNum(+m[1]-+m[1]*+m[2]/100)};}
 if((m=s.match(/^(\d+(?:\.\d+)?) (?:plus|add|and|with) (\d+(?:\.\d+)?) percent$/))){return {text:fmtNum(+m[1]+ +m[1]*+m[2]/100)};}
 /* percent forms */
 if((m=s.match(/^(\d+(?:\.\d+)?) percent (?:tip|gratuity) (?:on|of|for) \$?(\d+(?:\.\d+)?)$/))||(m=s.match(/^(?:tip|gratuity) (?:of |at )?(\d+(?:\.\d+)?) percent (?:on|of|for) \$?(\d+(?:\.\d+)?)$/))){var tip=+m[1]*+m[2]/100;return {text:fmtNum(tip)+' tip, '+fmtNum(+m[2]+tip)+' total'};}
 if((m=s.match(/^(\d+(?:\.\d+)?) percent of \$?(\d+(?:\.\d+)?)$/))){return {text:fmtNum(+m[1]*+m[2]/100)};}
 if((m=s.match(/^\$?(\d+(?:\.\d+)?) (?:with|at|less|minus|take away|after) (\d+(?:\.\d+)?) percent (?:off|discount)$/))){return {text:fmtNum(+m[1]-+m[1]*+m[2]/100)+' after '+fmtNum(+m[2])+' percent off'};}
 if((m=s.match(/^(\d+(?:\.\d+)?) percent off (?:of )?\$?(\d+(?:\.\d+)?)$/))){return {text:fmtNum(+m[2]-+m[2]*+m[1]/100)+' after '+fmtNum(+m[1])+' percent off'};}
 if((m=s.match(/^(?:split|divide) \$?(\d+(?:\.\d+)?) (?:between|among|by|into|for|with)? ?(\d+) (?:ways|people|persons|folks|guys)?$/))&&+m[2]>0){return {text:fmtNum(+m[1]/+m[2])+' each'};}
 if((m=s.match(/^(?:square root|sqrt) (?:of )?(\d+(?:\.\d+)?)$/))){return {text:fmtNum(Math.sqrt(+m[1]))};}
 if((m=s.match(/^(\d+(?:\.\d+)?) (?:squared|pow 2)$/))){return {text:fmtNum(+m[1]*+m[1])};}
 if((m=s.match(/^(\d+(?:\.\d+)?) cubed$/))){return {text:fmtNum(Math.pow(+m[1],3))};}
 if((m=s.match(/^(\d+(?:\.\d+)?) (?:is )?what percent of (\d+(?:\.\d+)?)$/))&&+m[2]>0){return {text:fmtNum(+m[1]/+m[2]*100)+' percent'};}
 if((m=s.match(/^(\d+(?:\.\d+)?) percent (?:more than|over|above|plus|added to|on top of) \$?(\d+(?:\.\d+)?)$/))){return {text:fmtNum(+m[2]*(1+ +m[1]/100))};}
 /* operator words -> symbols */
 var e=s.replace(/\bmultiplied by\b|\btimes\b|\binto\b|\bx\b/g,'*').replace(/\bdivided by\b|\bover\b|\bdivide by\b|\bsplit by\b/g,'/').replace(/\bplus\b|\band\b(?=\s*\d)|\badd(?:ed)? to\b|\bpositive\b/g,'+').replace(/\bminus\b|\bless\b|\btake away\b|\bsubtract\b/g,'-').replace(/\bpow\b/g,'^').replace(/\bpercent of\b/g,'*0.01*').replace(/\bfor the\b/g,' ').replace(/\$/g,'');
 if(!/\d/.test(e)||!/[+\-*\/^]/.test(e))return null;
 if(/[a-z]/.test(e.replace(/\s/g,'')))return null;
 var v=evalExpr(e);
 if(v==='div0')return {text:"Can't divide by zero"};
 if(v===null||v===undefined)return null;
 var f=fmtNum(v);return f===null?null:{text:f};
}

/* ---------- units ---------- */
var UNITS=[
 {a:/^(?:f|fahrenheit|degrees f)$/,b:/^(?:c|celsius|centigrade|degrees c)$/,fn:function(x){return (x-32)*5/9;},ta:'F',tb:'C'},
 {a:/^(?:c|celsius|centigrade|degrees c)$/,b:/^(?:f|fahrenheit|degrees f)$/,fn:function(x){return x*9/5+32;},ta:'C',tb:'F'},
 {a:/^(?:mi|mile|miles)$/,b:/^(?:km|kilometers?|kilometres?|ks)$/,fn:function(x){return x*1.609344;},ta:'mi',tb:'km'},
 {a:/^(?:km|kilometers?|kilometres?)$/,b:/^(?:mi|miles?)$/,fn:function(x){return x/1.609344;},ta:'km',tb:'mi'},
 {a:/^(?:lb|lbs|pounds?)$/,b:/^(?:kg|kilos?|kilograms?)$/,fn:function(x){return x*0.45359237;},ta:'lb',tb:'kg'},
 {a:/^(?:kg|kilos?|kilograms?)$/,b:/^(?:lb|lbs|pounds?)$/,fn:function(x){return x/0.45359237;},ta:'kg',tb:'lb'},
 {a:/^(?:oz|ounces?)$/,b:/^(?:g|grams?)$/,fn:function(x){return x*28.349523;},ta:'oz',tb:'g'},
 {a:/^(?:g|grams?)$/,b:/^(?:oz|ounces?)$/,fn:function(x){return x/28.349523;},ta:'g',tb:'oz'},
 {a:/^(?:gal|gallons?)$/,b:/^(?:l|liters?|litres?)$/,fn:function(x){return x*3.785411784;},ta:'gal',tb:'L'},
 {a:/^(?:l|liters?|litres?)$/,b:/^(?:gal|gallons?)$/,fn:function(x){return x/3.785411784;},ta:'L',tb:'gal'},
 {a:/^(?:in|inch|inches)$/,b:/^(?:cm|centimeters?|centimetres?)$/,fn:function(x){return x*2.54;},ta:'in',tb:'cm'},
 {a:/^(?:cm|centimeters?|centimetres?)$/,b:/^(?:in|inch|inches)$/,fn:function(x){return x/2.54;},ta:'cm',tb:'in'},
 {a:/^(?:ft|foot|feet)$/,b:/^(?:m|meters?|metres?)$/,fn:function(x){return x*0.3048;},ta:'ft',tb:'m'},
 {a:/^(?:m|meters?|metres?)$/,b:/^(?:ft|foot|feet)$/,fn:function(x){return x/0.3048;},ta:'m',tb:'ft'},
 {a:/^(?:oz|fluid ounces?|fl oz)$/,b:/^(?:ml|milliliters?|millilitres?)$/,fn:function(x){return x*29.5735;},ta:'oz',tb:'mL'},
 {a:/^(?:ml|milliliters?|millilitres?)$/,b:/^(?:oz|fluid ounces?)$/,fn:function(x){return x/29.5735;},ta:'mL',tb:'oz'},
 {a:/^(?:mph|miles per hour)$/,b:/^(?:kph|kmh|km per hour|kilometers per hour)$/,fn:function(x){return x*1.609344;},ta:'mph',tb:'km/h'},
 {a:/^(?:cups?)$/,b:/^(?:oz|ounces?|fluid ounces?)$/,fn:function(x){return x*8;},ta:'cup',tb:'oz'},
 {a:/^(?:tbsp|tablespoons?)$/,b:/^(?:tsp|teaspoons?)$/,fn:function(x){return x*3;},ta:'tbsp',tb:'tsp'},
 {a:/^(?:qt|quarts?)$/,b:/^(?:oz|ounces?|fluid ounces?)$/,fn:function(x){return x*32;},ta:'qt',tb:'oz'},
 {a:/^(?:gal|gallons?)$/,b:/^(?:oz|ounces?|fluid ounces?)$/,fn:function(x){return x*128;},ta:'gal',tb:'oz'}
];
function unitAnswer(q){
 var s=core(q).replace(/\b(what is|convert|how many|how much is|how much|in|equals?)\b/g,function(w){return w==='in'?' in ':' ';}).replace(/\s+/g,' ').trim();
 var m=s.match(/^(\d+(?:\.\d+)?)\s*(?:degrees? )?([a-z ]+?)\s+(?:to|in|into|as)\s+(?:degrees? )?([a-z ]+)$/);
 if(!m){m=s.match(/^(\d+(?:\.\d+)?)\s*(?:degrees? )?([a-z ]+?)\s+(?:is|are)\s+(?:how many|what)\s+([a-z ]+)$/);}
 if(!m)return null;
 var val=+m[1],from=m[2].trim(),to=m[3].trim();
 for(var i=0;i<UNITS.length;i++){var u=UNITS[i];if(u.a.test(from)&&u.b.test(to)){var r=u.fn(val);return {text:fmtNum(Math.round(r*100)/100)+' '+u.tb};}}
 return null;
}

/* ---------- small talk ---------- */
var JOKES=[
 'Why did the detailer bring a ladder to the car wash? To reach the high-level shine.',
 'I told my microfiber towel a secret. It soaked it right up.',
 'Why don\'t clay bars ever get invited to parties? They always pull things out of people.',
 'What do you call a car that never gets dirty? A myth.',
 'My pressure washer and I have a great relationship. There is a lot of pressure, but we get through it.',
 'Why did the wax go to therapy? It had too many layers to work through.',
 'I would tell you a ceramic coating joke, but it takes 24 hours to cure.',
 'What is a detailer\'s favorite kind of music? Anything with a good buff.',
 'Why was the foam cannon so confident? It always knew how to make an entrance.',
 'How do you know a detailer is happy? They are always beaming, mostly from the reflection.'
];
var FACTS=[
 'Quick one: Dawn soap strips wax, so keep it away from paint you want to protect.',
 'Tip: always wash wheels first so brake dust does not get splashed onto a clean car.',
 'Fun fact: a clay bar removes bonded contamination that washing alone will not touch.'
];
function pick(arr,seed){var h=0,s=String(seed||'');for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return arr[h%arr.length];}
function dayPart(nowMs){var h=etParts(nowMs).h;return h<5?'night':h<12?'morning':h<17?'afternoon':'evening';}

/* ---------- status topics ---------- */
var STATUS_TOPICS=[
 ['full',/\b(on fire|fire drill|what am i missing|am i missing|word on the business|word on the shop|how we looking|how are we looking|how is it looking|hit me with the rundown|bring me up to speed|up to speed|anything for me|what have i missed|what did i miss|everything|rundown|run down|status|report|overview|big picture|state of (?:things|the business)|what needs me|what needs to be done|anything (?:i )?need to|what do i need to (?:do|handle|know)|what should i (?:do|handle)|what is (?:going on|happening|new)(?: with)? (?:the )?(?:business|mint|shop|today)?|how is (?:the )?(?:business|mint|shop|day)|how are we doing|how is it (?:looking|going)|anything (?:going on|wrong|urgent|new)|fires|issues|problems|catch me up|brief me|summary)\b/],
 ['followups',/\b(who should i (?:hit up|reach out to|ping|check in with|circle back with)|who to (?:hit up|follow up with|ping)|who do i (?:hit up|ping)|followup|owed a text|who (?:do i|should i|needs? to be) (?:text|follow|call|reach)|who is due|due today|overdue|who haven t i|going cold|gone cold|nudge)\b/],
 ['leads',/\b(anybody waiting|anyone waiting|anybody (?:reply|replied|text|texted)|anyone (?:reply|replied|text|texted)|any (?:replies|responses)|who replied|who responded|leads?|prospects?|handoffs?|who is waiting|waiting on me|waiting for me|needs me|who texted|who messaged|pipeline|quotes? out|open quotes?|hot leads?|new leads?)\b/],
 ['jobs',/\b(how many (?:jobs|cars|details|appointments|bookings)|jobs?|bookings?|booked|deposits?|who is booked|who do i have|payments? status|paid|unpaid|owe|owes|balance|schedule for the shop|how many (?:jobs|cars|details))\b/],
 ['health',/\b(did anything break|anything break|anything broken|anything down|everything running|everything working|running right|running ok|system|workflows?|scenarios?|automations?|make|errors?|fail|fails|failed|failing|failures?|broken|crash|crashed|down|working ok|running ok|is everything running|health|uptime|are you (?:ok|working|up|running)|you alive|you up|you there)\b/],
 ['recovery',/\b(recover|recovered|retry|retries|fixed itself|self heal)\b/],
 ['inventory',/\b(inventory|supplies|stock|running low|low on|out of|reorder|need to order|chemicals|towels)\b/]
];
var STATUS_ASK=/\b(how|what|who|which|any|anything|show|give|tell|check|list|status|report|update|where|did|is|are|do|does|have|has|got|need|am i|should)\b/;
var PRONOUN=/\b(it|that|this|he|she|they|them|him|her|his|hers|those|these|there|the same|that one|this one|the last one|what about|and then|also)\b/;
/* a status question is only handled locally when it is self-contained */
function statusIntent(c,raw){
 if(/\b(why|explain|draft|write|compose|should i|should we|recommend|suggest|advice|opinion|think about|what do you think|how do i|how should|help me (?:write|decide|figure)|what did|what does|when did|did she|did he|did they)\b/.test(c))return null;
 if(!STATUS_ASK.test(c)&&c.split(' ').length>3)return null;
 if(/\b(running|working|broke|broken|break|down|failing|fail|failed|crash)\b/.test(c)&&/\b(everything|anything|system|workflows?|you)\b/.test(c)&&!/\b(business|leads|jobs)\b/.test(c)){return {k:'status',topic:'health',fresh:'',focus:String(raw||c).slice(0,200)};}
 for(var i=0;i<STATUS_TOPICS.length;i++){
  if(STATUS_TOPICS[i][1].test(c)){
   var ws=c.split(' ').length;
   if(PRONOUN.test(c)&&!/\b(what is going on|what is happening)\b/.test(c)&&ws<7&&STATUS_TOPICS[i][0]!=='full')return null;
   return {k:'status',topic:STATUS_TOPICS[i][0],fresh:/\b(right now|check again|refresh|live|latest|again)\b/.test(c)?'true':'',focus:String(raw||c).slice(0,200)};
  }
 }
 return null;
}

/* ---------- calendar + weather intents ---------- */
var CAL_WORDS=/\b(calendar|what do i got going on|what is going on (?:on|this|next|for)|going on (?:on|this|next|for)|anything scheduled|scheduled for|what is on deck|on deck|is (?:today|tomorrow|tonight|saturday|sunday|monday|tuesday|wednesday|thursday|friday|this weekend) (?:open|free|clear|busy|booked)|schedule|agenda|appointments?|what do i have|what have i got|what is on|what is happening|anything on|am i free|am i busy|do i have anything|am i booked|what is my day|what is my week|my day|my week|plans|free time|open slot|open spot|open day|availability|available)\b/;
var CAL_ACTION=/\b(add|put|schedule (?:a|an|my|the|me)|set up|book|create|make|move|push|resched|cancel|delete|remove|change|text|tell|remind|remember|forget|save|note)\b/;
function calIntent(c,nowMs,raw){
 if(!CAL_WORDS.test(c))return null;
 if(CAL_ACTION.test(c)&&!/\bwhat\b|\bshow\b|\bany\b|\bam i\b|\bdo i have\b/.test(c))return null;
 if(/\b(customers?|clients?|jobs?|details?|deposits?|booked jobs|bookings?)\b/.test(c)&&!/\bcalendar\b/.test(c))return null;
 var d=resolveDate(c,nowMs);
 if(!d)d=/\b(calendar|schedule|agenda|what do i have|what is my day|my day)\b/.test(c)&&!/\bnext\b/.test(c)?{start:todayStr(nowMs),end:todayStr(nowMs),single:true}:null;
 if(!d)return null;
 return {k:'cal',start:d.start,end:d.end,single:!!d.single,free:/\b(free|busy|open|available|availability|slot|spot)\b/.test(c)};
}
var WX_WORDS=/\bis it (?:going to be |gonna be |still |getting |supposed to be )?(?:cold|hot|warm|chilly|cool|freezing|nice|windy|rainy|snowy|sunny|cloudy|icy|humid)\b|\b(weather|forecast|temperature|temp|degrees|how (?:hot|cold|warm|chilly|cool) (?:is|will|does)|rain(?:ing|y)?|snow(?:ing|y)?|storm(?:s|y)?|thunder|windy|wind|umbrella|jacket|coat|sunny|cloudy|humid|humidity|freezing|frost|ice|icy|hot out|cold out|warm out|cool out|nice out|bad out|outside)\b/;
function wxIntent(c,nowMs){
 if(!WX_WORDS.test(c))return null;
 if(/\b(add|put|schedule|text|remind|cancel|move)\b/.test(c)&&!/\b(weather|forecast|rain|snow)\b/.test(c))return null;
 if(/\b(wash|detail|coat|ice cream|cold call|hot lead|cold lead|warm lead)\b/.test(c)&&!/\b(weather|forecast|temperature|rain|snow|outside)\b/.test(c))return null;
 var inPlace=c.match(/\b(?:in|at|for)\s+([a-z][a-z .]{2,30}?)(?:\s+(?:today|tomorrow|tonight|this|next|on|the|and)\b|$)/);
 var plc=inPlace&&!/\b(the|my|a|an|weather|forecast|rain|snow|temperature|temp|morning|afternoon|evening|night|day|week|weekend|case|general|today|tomorrow|tonight|wash|washing|detail|detailing|car|cars)\b/.test(inPlace[1].trim())&&!resolveDate(' '+inPlace[1]+' ',nowMs)?inPlace[1].trim():'';
 if(plc&&!/louisville|ky|kentucky|here|home|the shop/.test(plc))return {k:'wxplace',place:plc,d:resolveDate(c,nowMs)};
 var d=resolveDate(c,nowMs)||{start:todayStr(nowMs),end:todayStr(nowMs),single:true};
 var wants='';
 if(/\brain|umbrella|wet|shower|storm|thunder\b/.test(c))wants='rain';else if(/\bsnow|ice|icy|frost|freez/.test(c))wants='snow';else if(/\bjacket|coat|cold|chilly|freezing|warm|hot|temperature|temp|degrees|cool\b/.test(c))wants='temp';else if(/\bwind\b/.test(c))wants='wind';
 return {k:'weather',start:d.start,end:d.end,single:!!d.single,wants:wants,night:!!d.night};
}

/* ---------- main routers ---------- */
var YESNO=/^(?:yes|no|ok|sure|yep|yup|nope|please|do it|go ahead|go for it|send it|sounds good|thats right|that is right|correct|exactly|right|negative|affirmative|absolutely|definitely|of course|fine|cancel|stop|never mind|nevermind|forget it)$/;
function intent1(raw,ctx){
 /* ctx: {nowMs, prev:{q,a,ageMs}, lastWasQuestion:bool}. Returns null when Claude is needed. */
 ctx=ctx||{};var nowMs=ctx.nowMs||Date.now();
 var n=norm(raw),c=core(raw);
 if(!n)return null;
 var words=c.split(' ').filter(Boolean).length;
 var N=ctx.name||'Ali';
 /* never touch anything that looks like a command that affects other people or money */
 if(/\b(text|message|msg|sms|tell(?! me\b)|let .{1,20} know|send|email|call|refund|charge|invoice|delete|cancel|reschedule|resched|move|push|pause|resume|unlock|lock|waive|remove|add|book|put on|schedule (?:a|an|me|my)|remind|remember|forget|note that)\b/.test(n)&&!/\b(what|show|any|how|who|which)\b.*\b(cancel|move|add|book|schedule)\w*\b/.test(n)&&!CAL_WORDS.test(c)&&!WX_WORDS.test(c))return null;
 /* follow-ups that depend on the previous local answer (weather, calendar, status) */
 var fu=followUp(n,c,ctx,nowMs);if(fu)return fu;
 /* acknowledgements */
 if(YESNO.test(c)||YESNO.test(n)){return ctx.lastWasQuestion?null:{k:'reply',text:pick(['Got it, '+N+'.','Okay, '+N+'.','You got it, '+N+'.','Sounds good.'],n+Math.floor(nowMs/60000))};}
 if(/^(?:thanks|thank you|thanks mint|appreciate (?:it|you|that)|much appreciated|you are the best|good job|nice work|great job|well done|you rock|nice one|awesome|perfect|great|cool|nice|sweet|love it|good|got it|will do|noted|roger|10 4|copy|copy that|roger that|roger roger|understood|will do boss|you got it|bet|word|facts|true|fair|fair enough|that works|works for me|sounds right|that is fine|that is good|i see|i get it|gotcha|ah ok|oh ok|oh nice|oh cool|oh good|ok cool|ok great|ok thanks|ok perfect|ok good|ok nice|ok sounds good|ok got it|ok will do|ok sweet|sweet|nice one|lol|haha|haha nice|ha ha|lmao|hehe|funny|good one|cool beans|alrighty|right on|appreciate ya|awesome sauce|sweet deal|bet that works|that is what i thought|exactly|i figured|makes sense to me|ok alright|ok deal|deal|done|good deal|fair enough|true that|word up|ten four|affirmative|okey dokey|that is funny|nice joke|understood|makes sense|all good|no worries|no problem|np)(?: thanks| mint| man| bro| dude| buddy| boss)?$/.test(c)||/^thanks\b/.test(n)&&words<=5){return {k:'reply',text:pick(['Anytime, '+N+'.','You got it, '+N+'.','Of course, '+N+'.','Happy to help, '+N+'.','No problem, '+N+'.'],n+Math.floor(nowMs/60000))};}
 if(/^(?:good )?(?:night|goodnight|nite)(?: mint)?$/.test(c)||/\b(goodnight|talk to you later|talk later|see you (?:later|tomorrow|soon)|catch you later|have a good (?:night|one|day|evening|weekend)|signing off|heading out|heading home|going home|im out|i am out|nite nite|night night|have a good one|peace out|see ya|see you|catch ya|talk to ya|bye|goodbye|later|peace|take care)\b/.test(n)&&words<=6&&!CAL_WORDS.test(c)){
  var dp=dayPart(nowMs);return {k:'reply',text:/night|evening/.test(n)||dp==='evening'||dp==='night'?'Goodnight, '+N+'.':'Talk soon, '+N+'.'};}
 var _sm=/^(?:well )?(?:hello|howdy|evenin|evening|ello|mornin|morning|hey)(?:\s+(?:there|partner|friend|boss|bro|man|mint|everyone|buddy|chief|big dog|dawg))*(?:\s+(?:what is up|what it do|how are you|how you doing|how ya doing|how is it going))?$/;
 var gt=n.match(/^(?:hello|good (morning|afternoon|evening)|morning|afternoon|evening)(?:\s+(?:mint|there|everyone|man|boss|bro|buddy))?$/);
 if(gt||_sm.test(n)||/^(?:what it do|how ya doin|how ya doing|how you been|how have you been|hope your day is going (?:good|well|great)|hope you are (?:doing )?(?:good|well|great)|you doing alright|you holding up|how are we|how is life|hello (?:mint )?(?:what is up|what up)|hello what up|what up)(?: mint| man)?$/.test(n)||/^(?:hello)(?: mint)?(?: how are you| how is it going| how are things| what is up)?$/.test(n)||/^(?:what is up|what is new|how is it going|how are you|how are you doing|how you doing|how is your day|how is your day going|how have you been|you good|you ok|you doing ok|whats good|how are things|how is everything with you|are you ok|are you good)(?: today| mint| man| bro| tonight)?$/.test(n)||/^what is up mint$/.test(n)){
  var part=gt&&gt[1]?gt[1]:dayPart(nowMs);part=part==='night'?'evening':part;
  if(/how are you|how is it going|how you doing|how have you been|you good|you ok|how is your day|how are things|are you ok|are you good|how is everything with you/.test(n))return {k:'reply',text:pick(['Doing great, '+N+'. Ready when you are.','All good here, '+N+'. What do you need?','Running smooth, '+N+'. What can I do for you?'],n+Math.floor(nowMs/3600000))};
  if(/what is up|what is new|whats good/.test(n))return {k:'reply',text:pick(['Not much, '+N+'. Everything is running. What do you need?','All quiet on my end, '+N+'. What is up with you?'],n+Math.floor(nowMs/3600000))};
  return {k:'reply',text:'Good '+part+', '+N+'. What can I do for you?'};
 }
 if(/^(?:who are you|what are you|what is your name|what do you do|what can you do|help|help me|what can i ask you|what can i say|what do you know|how do you work|what are your commands|commands|menu|options|what are you good for|what are you capable of)(?: mint)?$/.test(c)||/^(?:what can you|what do you)\b.*\b(do|help)\b/.test(n)&&words<=8){
  return {k:'reply',text:'I am M1NT, your assistant, '+N+'. I can check your calendar, add or move things, run status reports on leads, follow-ups, jobs and deposits, and answer quick things like weather, time, math and conversions. Customer texts and booking changes need your code.'};}
 if(/\b(joke|funny|make me laugh|cheer me up|got any (?:jokes|puns)|dad joke|pun)\b/.test(n)&&words<=9)return {k:'reply',text:pick(JOKES,String(Math.floor(nowMs/1000)))};
 if(/\b(fun fact|random fact|tell me something|detailing tip|give me a tip|pro tip|teach me something)\b/.test(n)&&words<=8)return {k:'reply',text:pick(FACTS,String(Math.floor(nowMs/1000)))};
 if(/\b(flip a coin|heads or tails|coin flip|toss a coin|flip coin|coin toss)\b/.test(n))return {k:'reply',text:(Math.random()<0.5?'Heads':'Tails')+'.'};
 var dr=n.match(/\b(?:roll|throw)(?: a| an| some)? (?:(\d+) )?(?:die|dice|d(\d+))\b/)||n.match(/\b(?:roll|throw) (\d+) (?:dice|die)\b/);
 if(dr){var cnt=Math.min(10,+dr[1]||1),sides=+dr[2]||6,rolls=[],tot=0;for(var i=0;i<cnt;i++){var r=1+Math.floor(Math.random()*sides);rolls.push(r);tot+=r;}return {k:'reply',text:cnt>1?rolls.join(', ')+' (total '+tot+').':String(rolls[0])+'.'};}
 var rn=n.match(/\b(?:random number|pick a number|number between)\b.*?(\d+)\s*(?:and|to|through|-)\s*(\d+)/);
 if(rn){var lo=Math.min(+rn[1],+rn[2]),hi=Math.max(+rn[1],+rn[2]);return {k:'reply',text:String(lo+Math.floor(Math.random()*(hi-lo+1)))+'.'};}
 /* time and date */
 if(/\b(what time is it|what is the time|current time|time is it|time now|got the time|what time|the time)\b/.test(n)&&!/\b(open|close|closes|opens|appointment|arrive|get there|leave|start|end|ready|done|due|set|at)\b/.test(n.replace(/what time is it/,''))&&words<=7){
  var e=etParts(nowMs);var hh=e.h%12||12;return {k:'reply',text:'It is '+hh+':'+pad(e.mi)+' '+(e.h<12?'AM':'PM')+', '+N+'.'};}
 if(/\b(what is the date|today s date|todays date|the date|date today|what is today|what is todays date|what date is it|what day is (?:it|today)|what is the day|date today|what day of the week|day is it|what is today s date)\b/.test(n)&&words<=8){return {k:'reply',text:'Today is '+pretty(todayStr(nowMs))+'.'};}
 var dq=n.match(/^what (?:day|date) (?:is|will be|falls on) (.+)$/);
 if(dq){var rd=resolveDate(dq[1],nowMs);if(rd&&rd.single)return {k:'reply',text:pretty(rd.start)+'.'};}
 var du=n.match(/\bhow many days (?:until|till|to|before) (?:the )?(christmas|new year|new years|thanksgiving|halloween|valentines day|easter|memorial day|labor day|fourth of july|july 4th|independence day)\b/);
 if(du){var np=etParts(nowMs),T=ymd(np.y,np.m,np.d),tgt;var nm=du[1];
  function nthWd(y,mo,wd,nth){var d=new Date(Date.UTC(y,mo-1,1));var off=(wd-d.getUTCDay()+7)%7;return ymd(y,mo,1+off+7*(nth-1));}
  function tg(y){if(/christmas/.test(nm))return ymd(y,12,25);if(/new year/.test(nm))return ymd(y+1,1,1);if(/thanksgiving/.test(nm))return nthWd(y,11,4,4);if(/halloween/.test(nm))return ymd(y,10,31);if(/valentine/.test(nm))return ymd(y,2,14);if(/fourth|july|independence/.test(nm))return ymd(y,7,4);if(/labor/.test(nm))return nthWd(y,9,1,1);if(/memorial/.test(nm)){var l=new Date(Date.UTC(y,5,0));var back=(l.getUTCDay()+6)%7;return ymd(y,5,31-back);}return null;}
  tgt=tg(np.y);if(tgt&&tgt<T)tgt=tg(np.y+1);if(tgt){var days=Math.round((Date.UTC(+tgt.slice(0,4),+tgt.slice(5,7)-1,+tgt.slice(8))-Date.UTC(np.y,np.m-1,np.d))/86400000);return {k:'reply',text:days+(days===1?' day':' days')+' until '+nm+' ('+prettyShort(tgt)+').'};}}
 /* units and math */
 var u=unitAnswer(raw);if(u)return {k:'reply',text:u.text+'.'};
 var m=mathAnswer(raw);if(m)return {k:'reply',text:m.text+'.',math:true};
 /* intents that need a fetch */
 var cal=calIntent(c,nowMs,raw);if(cal)return cal;
 var wx=wxIntent(c,nowMs);if(wx)return wx;
 var st=statusIntent(c,raw);if(st)return st;
 return null;
}

/* ---------- follow-ups ("and Saturday though?", "no I meant Sunday") ---------- */
var FU_LEAD=/^(?:and|so|then|ok|but|what about|how about|what if|what of|and what about|and how about|how about for|what about for|same (?:for|on|thing for|but for)|now|try|check|ok and|and for|for|on|actually|no|nope|no wait|wait|sorry|i meant|i mean|i said|make it|change (?:it )?to|switch to|instead|scratch that|never mind|nevermind|forget that|my bad|oops|um|uh)\b[ ,]*(.*)$/;
function followUp(n,c,ctx,nowMs){
 var p=ctx.prev;if(!p||!p.q||(p.ageMs!==undefined&&p.ageMs>1500000))return null;
 if(c.split(' ').length>8)return null;
 var m=FU_LEAD.exec(c),rest=m?m[1]:c;
 var bareDate=resolveDate(' '+rest+' ',nowMs);
 if(!bareDate)return null;
 if(!m&&c.split(' ').length>4)return null;
 var rest2=rest.replace(/\b(though|tho|then|too|instead|please|also|again)\b/g,'').trim();
 if(rest2.split(' ').length>6)return null;
 var pi=intent1(p.q,{nowMs:nowMs-(p.ageMs||0),prev:null,lastWasQuestion:false,name:ctx.name,_noFollow:true});
 if(!pi)return null;
 if(pi.k==='weather')return {k:'weather',start:bareDate.start,end:bareDate.end,single:!!bareDate.single,wants:pi.wants,night:!!bareDate.night,follow:true};
 if(pi.k==='cal')return {k:'cal',start:bareDate.start,end:bareDate.end,single:!!bareDate.single,free:pi.free,follow:true};
 if(pi.k==='status'&&(pi.topic==='jobs'||pi.topic==='full'||pi.topic==='followups'))return {k:'status',topic:/\btomorrow\b/.test(rest)?'tomorrow':pi.topic,fresh:'',focus:String(p.q+' -> '+rest).slice(0,200),follow:true};
 return null;
}

/* ---------- weather formatting (Open-Meteo JSON) ---------- */
var WMO={0:'clear',1:'mostly clear',2:'partly cloudy',3:'cloudy',45:'foggy',48:'foggy',51:'light drizzle',53:'drizzle',55:'heavy drizzle',56:'freezing drizzle',57:'freezing drizzle',61:'light rain',63:'rain',65:'heavy rain',66:'freezing rain',67:'freezing rain',71:'light snow',73:'snow',75:'heavy snow',77:'snow grains',80:'light showers',81:'showers',82:'heavy showers',85:'snow showers',86:'heavy snow showers',95:'thunderstorms',96:'thunderstorms with hail',99:'thunderstorms with hail'};
function wxText(data,it,nowMs,name){
 if(!data||!data.daily||!data.daily.time)return null;
 var D=data.daily,i,days=[];
 for(i=0;i<D.time.length;i++){if(D.time[i]>=it.start&&D.time[i]<=it.end)days.push(i);}
 var N=name||'Ali';
 if(!days.length)return "I can only see about a week of forecast, "+N+'. Try a closer day.';
 function lab(s){return s===todayStr(nowMs)?'Today':s===addDays(todayStr(nowMs),1)?'Tomorrow':DAYS[wdOf(s)].replace(/^./,function(x){return x.toUpperCase();});}
 function one(ix){
  var hi=Math.round(D.temperature_2m_max[ix]),lo=Math.round(D.temperature_2m_min[ix]);
  var pr=D.precipitation_probability_max?D.precipitation_probability_max[ix]:null;
  var cond=WMO[D.weather_code[ix]]||'mixed';
  var wind=D.wind_speed_10m_max?Math.round(D.wind_speed_10m_max[ix]):null;
  var s=lab(D.time[ix])+': '+cond+', high '+hi+', low '+lo;
  if(pr!==null&&pr>=20)s+=', '+pr+'% chance of precip';
  if(wind!==null&&wind>=15)s+=', winds to '+wind+' mph';
  return s+'.';
 }
 if(it.wants==='rain'&&days.length===1){var ix=days[0],pr=D.precipitation_probability_max[ix];return (pr>=50?'Likely, ':pr>=20?'Possibly, ':'Probably not, ')+N+'. '+lab(D.time[ix])+' shows '+pr+'% chance of precipitation, '+(WMO[D.weather_code[ix]]||'mixed')+'.';}
 if(days.length===1){var s1=one(days[0]);if(it.single&&D.time[days[0]]===todayStr(nowMs)&&data.current){s1='Right now it is '+Math.round(data.current.temperature_2m)+' and '+(WMO[data.current.weather_code]||'mixed')+'. '+s1;}return s1;}
 return days.slice(0,7).map(one).join('\n');
}

/*V2-BEGIN*/
/* ============ v2: repair, guards, flexible matching, conversation state ============ */
var VOC=('weather forecast temperature rain raining snow snowing storm storms umbrella jacket windy sunny cloudy outside calendar schedule agenda appointment appointments tomorrow tonight today saturday sunday monday tuesday wednesday thursday friday weekend week month december november january february march april june july august september october next followup leads deposits deposit booked bookings jobs inventory supplies system automation automations errors failures failing broken running restock everything anything looking rundown status report overview thanks thank goodnight night joke jokes funny commands calculate percent divided times plus minus multiply miles kilometers pounds fahrenheit celsius gallons liters ounces inches quarts coin heads tails random number between flip roll throw date time morning evening afternoon waiting inquiries customers quotes outstanding unpaid health check fail failed missing urgent business problems issues summary update catch needs capable abilities introduce yourself follow nudge squared cubed square root refund waive invoice delete block reschedule appreciate appreciated awesome perfect excellent brilliant grateful helpful understood problem worries sounds sound convert how many ounces pounds kilograms liters cups feet miles clear forward smoothly properly peace goodbye signing should could would about think which where there their going doing much many want need know tell give show current today summarize summary order buy appts shall status heading later eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million multiplied multiply subtract anyone anybody waiting reach upcoming customers customer restock products running smoothly smooth healthy failures commands command abilities introduce yourself percent half quarter tip split help what whats where who when how this that need know tell show give call text send move cancel remind tomorrow later again please mint hello morning').split(' ');
var COMMON=('a an the and or but if so to of in on at for with from by is are was were be been am do does did have has had i me my we our you your it its he she they them his her this these those what who when where why how which can could would should will shall may might must not no yes ok please hey hi yo um uh er hmm like just really very too also then than there here out up down over about into off more most some any all each every other much many few lot got get gimme let lemme say said ask show see look need want know think make made take took go going gonna wanna gotta come put set run work works working mint ali boss bro man dude fam bud buddy chief sir now right left good great nice cool sure fine best new old first last long little big small high low early late same different next back away home car cars shop day days year week weeks hour hours minute minutes sec second seconds morning noon night dollar dollars bucks cash card pay paid price cost quote quotes deal job anna marc paul dan sheri rebecca malik alex david tahoe suv truck sedan wax polish coat ceramic interior exterior window wheel tire tires seat seats paint dirty clean wash detail full ceramic package packages phone number numbers name address email thing things stuff way ways kind lol haha ha okay yep yeah nah nope maybe again once twice here there who whom whose says told called texted sent').split(' ');
/* extra unit pairs */
(function(){function U(a,b,f,ta,tb){UNITS.push({a:new RegExp('^(?:'+a+')$'),b:new RegExp('^(?:'+b+')$'),fn:f,ta:ta,tb:tb});}
 var LB='lb|lbs|pounds?',OZ='oz|ounces?',FT='ft|foot|feet',IN='in|inch|inches',MI='mi|miles?',KM='km|kilometers?|kilometres?',M='m|meters?|metres?',CM='cm|centimeters?|centimetres?',KG='kg|kilos?|kilograms?',G='g|grams?',QT='qt|quarts?',GAL='gal|gallons?',CUP='cups?',L='l|liters?|litres?',ML='ml|milliliters?|millilitres?';
 U(LB,OZ,function(x){return x*16;},'lb','oz');U(OZ,LB,function(x){return x/16;},'oz','lb');U(FT,IN,function(x){return x*12;},'ft','in');U(IN,FT,function(x){return x/12;},'in','ft');
 U(MI,FT,function(x){return x*5280;},'mi','ft');U(FT,MI,function(x){return x/5280;},'ft','mi');U(KM,M,function(x){return x*1000;},'km','m');U(M,KM,function(x){return x/1000;},'m','km');
 U(M,CM,function(x){return x*100;},'m','cm');U(CM,M,function(x){return x/100;},'cm','m');U(KG,G,function(x){return x*1000;},'kg','g');U(G,KG,function(x){return x/1000;},'g','kg');
 U(QT,GAL,function(x){return x/4;},'qt','gal');U(GAL,QT,function(x){return x*4;},'gal','qt');U(OZ+'|fluid ounces?|fl oz',CUP,function(x){return x/8;},'oz','cup');U(CUP,ML,function(x){return x*236.588;},'cup','mL');
 U(L,ML,function(x){return x*1000;},'L','mL');U(ML,L,function(x){return x/1000;},'mL','L');U('hours?|hrs?','minutes?|mins?',function(x){return x*60;},'hr','min');U('minutes?|mins?','hours?|hrs?',function(x){return x/60;},'min','hr');U('days?','hours?|hrs?',function(x){return x*24;},'day','hr');U('weeks?','days?',function(x){return x*7;},'week','day');
 U(MI,M,function(x){return x*1609.344;},'mi','m');U(FT,CM,function(x){return x*30.48;},'ft','cm');U(IN,MI,function(x){return x/63360;},'in','mi');U(KG,OZ,function(x){return x*35.274;},'kg','oz');U(LB,G,function(x){return x*453.592;},'lb','g');
})();
var LEARN=null;var REGSET=[{"q":"hi"},{"q":"hey"},{"q":"hello"},{"q":"thanks"},{"q":"thank you"},{"q":"thx"},{"q":"goodnight"},{"q":"gn"},{"q":"night"},{"q":"who are you"},{"q":"what can you do"},{"q":"help"},{"q":"tell me a joke"},{"q":"got any jokes"},{"q":"make me laugh"},{"q":"flip a coin"},{"q":"heads or tails"},{"q":"coin flip please"},{"q":"what time is it"},{"q":"what is the time"},{"q":"got the time?"},{"q":"what is the date"},{"q":"what day is it"},{"q":"what day is today"},{"q":"what is 12 times 12"},{"q":"whats 12 x 12"},{"q":"12*12"},{"q":"60 f to c"},{"q":"72 fahrenheit in celsius"},{"q":"5 miles in km"},{"q":"whats on my calendar thursday"},{"q":"whats on my calendar monday"},{"q":"whats on my calendar wednesday"},{"q":"whats the weather tuesday"},{"q":"Whats the weather the 3rd"},{"q":"whats the weather next week"},{"q":"how is everything looking"},{"q":"what needs me"},{"q":"give me the rundown"},{"q":"who needs a follow up"},{"q":"who needs a follow up?"},{"q":"any follow ups due"},{"q":"any new leads"},{"q":"who is waiting on me"},{"q":"who is waiting on me?"},{"q":"who is booked this week"},{"q":"which deposits are unpaid"},{"q":"any deposits outstanding"},{"q":"is the system running ok"},{"q":"did anything fail today"},{"q":"are you working"},{"q":"whats low on inventory"},{"q":"do we need to order anything"},{"q":"do we need to order anything!!"},{"q":"text Marc we are running late"},{"q":"tell Rebecca I will be there at 3"},{"q":"send a text to 502 716 2230"},{"q":"text sheri that her car is ready"},{"q":"message Paul about the quote"},{"q":"cancel my dentist appointment"},{"q":"move my dermatology appointment to friday"},{"q":"add dentist tomorrow at 3pm"},{"q":"put lunch with Dan on my calendar friday noon"},{"q":"schedule a meeting with the accountant monday at 2"},{"q":"refund Sheri"},{"q":"charge his card"},{"q":"send an invoice to Marc"},{"q":"mark the deposit paid"},{"q":"waive the deposit for anna"},{"q":"delete Sheri's info"},{"q":"delete Sheri's info!!"},{"q":"pause Rebecca"},{"q":"resume Marc"},{"q":"move Marc's booking to Tuesday"},{"q":"what should I say to Sheri"},{"q":"write me a text for Paul about his quote"},{"q":"explain how ceramic coating works"},{"q":"what is the best way to remove water spots"},{"q":"who won the game last night"},{"q":"when did Rebecca say that"},{"q":"when did Rebecca say that?"},{"q":"what did Sheri say"},{"q":"what did marc text me"},{"q":"what was the last thing paul said"},{"q":"whats on my calendar tomorrow"},{"q":"whats on my calendar tomorrow!!"},{"q":"put dentist on my calendar tomorrow"},{"q":"put dentist on my calendar tomorrow?"},{"q":"weather tomorrow"},{"q":"cancel"},{"q":"cancel it"},{"q":"move it"},{"q":"send it"},{"q":"yes"},{"q":"please tell me the weather of tomorrow"},{"q":"how is the weather will be tomorrow"},{"q":"what is the weather for tomorrow day"},{"q":"tomorrow weather please"},{"q":"weather tomorrow how"}];
var COLLSET={};'abilityed abilityer abilitys abort abouts abut accustomer aciculate acpts actable actoner actorer aether afternooned afternooner afternoonly afternoons agains agendas aheading aheads ainus alater allans allens allots allows alloys allures allyns alter altons amain amissing angary anointment anointments antibody antone anybodyed anybodyer anybodyly anybodys anyoned anyoner anyones anythings aparter aperient appointmented appointmenter appointmently appreciable appreciateds appreciately appreciater appreciates appreciative appreciator aprils arch argent aril atween aubed augusta augusts automatic automatics automating automationed automationer automationly automatism automatisms automatize automatizes automaton automatons awaiting aweather aweathers awesomed awesomely awesomer awesomes baather backings bail bailed bailing bails baiting ball ballon ballons balloons ballots bankings bant barkings barries barter baseness basinets batch bate bater bather beach beacher beading beads beater beet bell bend berther betaken bether betoken betweened betweener betweenly betweens bight biles billion billions billiton billon billons biters black blater blather blear blip bloc bloch blocks blocky blocs blok bloked bloking boarter boatings bobbings bock bocked bocking bodkins boeings boggings boll bolometers bondings boniness bonked bonking boobed boobing bookeds bookend bookends booker bookied bookies bookiing booking bookinged bookinger bookingly booled booling boomed booming boomkins booned boongs booning boored booring boot booted booting boozed boozing boppings border borings borked borking borning bosked bosking bossiness bounces bound bounds boursely bout bowlings boxings brain braining breach breather brilliance brilliancy brillianted brillianter brilliantly brilliants brilling brock broke broked brokens broker brokes broking broodings brooked brooking budge bulginess bulkiness bullion bumpiness bunny burliness burter bushiness businessed businesser businessly busings busyness byproducts cable cain caining calculable calculated calculateds calculately calculater calculates calculator calendared calendarer calendarly calendars calender calenders calends calendser calf cali calk calla callable callous callows calls calm calvert calx canary canced cancelate cancels cancer cant capabled capablely capabler capables capably capablyed capablyer capablys capsulate capsule carl carries carter caslons cassius castorer catchy cate cater cath cather caul ceilometers celias cell cello celsiused celsiuser celsiusly celtics census cesium cesiums cestoder cestus chancel charter chat chats checks checky cheek chen chick chin chink chock chow chubed chuck cinches cindy cion circulate clean clears cleat clip clock cloddy cloud cloudly clouds cloudys clubed coif coign coil coins coir coke cokes colbert cold colin coll comaed comma commaed commaer commaing commaly commanded commander commanders commandly commando commandos commas commed commend commends comment comments commied commines comming common commoned commons commune communed communes company companys conceit concept concern concert concerto concerts coner confect confer confers conger congers congest conker conman conmaned conmans conn connect conner conners connery consent conser content conter contest contort convect convects convene convent convents converse converted converter convertly converts convex convey conveys convict conyer cooked cooking cookings coon coot copland coplands corbies corder corn corning correct corrie corried corrier corries corrines costumer costumers coulds coups coursely cove cover covers covert coverts covet covin coward cowhand cowhands cowman cowmaned cowmans cowries cratch cubaed cube cubeb cuber cubes cuked cull culpable culvert cumber cunning curater curbed cured curet currant currants currency currented currenter currently currents curter curvet cuscoer cusp cusps cuss custer custerer custers custodyer custom customary customarys customed customered customerer customerly customizer customly customs custosed custoser cutch cuted cuyps dace dale daltons dame dane dante dare darter data dated dater dates dato dave davided daze dding deading deads dealtly dearther deathed deather deathser deceiter deceiver decembered decemberer decemberly decembers decemvir decent decenter decerner decurrent deed deeds deemer defect delate deleted deleter deletes delius dell deneber deplete deport deports deposal deposals deposited depositer depositly depositor depositors depreciate depther derbent derwent devoice dhow diestock dight dillon dillons dime dimes ding dint dissing dive divide divideds dividend divider divides divined doctorer doging doings doling doll doming dong doning doping doring dorkings dormies dorty dosing dote doting dove doving dozing drain draining droll duly dumber dunces dune dunning durward duskiness dustiness dying each eacher earther earthy easiness eatable eater ebening edening effect eight eighted eighteened eighteener eighteenly eighteenmo eighteens eighteenth eighter eighth eighthed eighther eightly eights eightyed eightyer eightys either elater eleved elevens elever elevon elsies emiles enow enowing equater erect errols error esther ether evaning evenings evenly event eventing evently events evering everythings excelled excelleds excellence excellency excellented excellenter excellently excellents excelling excurrent expellant fabled fabling faciled faciling factures fahrenheited fahrenheiter fahrenheitly fahrenheits failer failings failled failles failling fails failure failured failurely failurer fain fained faining fair faired fairing falcons fall falled falling fallow fallows fandom fanny farl farled farling farter fate fateful fater father fatling faures fealty feat feater feather feathers feathery februaryed februaryer februaryly februarys feed feeds feel feets fell fellow felt fend fenny ferment fervent fest fete fifteened fifteener fifteenly fifteens fifteenth fifth fifthed fifther fiftyed fiftyer fiftys fight figures filed files filing finches finny five flail flailed flailing flap flater fleet flips flit flock flop foil foiled foiling foin foll followed follower followly follows followuped followuper followuply followups foot footings footy foraed foray forby forder forearm forecasted forecaster forecastle forecastly forecasts foremast foremasts foremost forepart forest foretaste forewarn foreword foreyard forfar forfared forfars fort forte forth fortly forts fortys forwarded forwarder forwardly forwards forworn foulard found founds fourteened fourteener fourteenly fourteens fourteenth fourthed fourther frail frailed frailing fret fridays froward frowards fudge fundy funky funnys fussiness fustiness gabions gabons gail gailed gailing gails gain gaining gaiting galens galiots gall gallant gallants gallas galleon galleons galles galleys gallias gallics galling galliots gallo galloed galloer galloing galloly gallon galloned galloner gallonly galloon galloons galloot galloots gallop gallops gallos gallous gallows galls gallups galois galoots galops galton galtons gamesome gammons garcons garter gascons gate gater gather gave geek geeked gerent ghat ghats gibe gide giles gillian gillion gillions gilsons gissing gite gived given giver gives gluons goings goldeye gong goning goodbyed goodbyely goodbyer goodbyes goode goodly goodlyed goodlyer goodlys goodnighted goodnighter goodnightly goodnights goody goodyed goodyer goodys gooked gooking goring gormand gormands gould graceful gracefuls grain graining gratefuled gratefuler gratefully gratefuls groperly guarder guarer guater gummaly gunning gunny gustoer gutsiness gyve haaf hading hail hailed hailing hails hale halfs hall halloos hallows halm halo halons hals halt haltly hank hanks harter hatch hate hateful hater head headings heady headying headys healing heally heals healthed healther healthily healthly healths healthsly healthyed healthyer healthyly healthys heap heaping heaps hearding heards hearing hears hearter hearth hearther hearthly hearths heartly hearty heater heath heathed heathen heather heathers heathery heathly heaths heathser heathy heathyer heathys heating heatly heats heaving heck heed heedful heeding heeds heep heighten heir held helding helds hell helle hellion hellos hells helm helpfuled helpfuler helpfully helpfuls helps hemp herding herds here herp hexading hexads hight hint hissing hive hoading hoads hoke hokes hollow holograms holp hooked hooking hoot horder horning horrids hound hounds hove howard humber hundreds hurter huskiness hustoner ilion imperfect incensory inched incher incurrent indy inquilines inquire inquired inquirer inquirers inquires inquiring inquirings inquiryed inquiryer inquirys introduced introducely introducer introduces inventer invently inventor inventored inventorer inventorly inventors inventoryed inventoryer inventoryly inventorys invert investor investorly investors invite invoke involve issue issued issueds issuer issuers issus itches jacked jacker jackets jaguar jaguarly jaguars jail jailed jailing jails jain jaining jake jakes janaly jane jannaly januaryed januaryer januaryly januarys janusly jell jello jerries jillian jillion jillions jive joabs join joked joker jokers jokey jokeys jokings jones jooked jooking jose joses joss jounces jove joves jube jubed jude judge judy juke jukes julys juned juner junes jung junk juno jurater jury justness jute kail kailed kailing kails kain kaining kant karter kate kater keatser keek keeked keither kelp kevening kevenly khat khats kilogram kilogramed kilogramer kilogramly kiloliters kilometer kilometered kilometerer kilometerly kissing kissograms kmarter kneed knew knight knob knop knot knowing known knows knox kooked kooking kurter laber lacer lader lager lain laining laker lallans lamer laner laniary larch laser laster latch late lated lates latex lather latier latker latter lauer laver layer lazer leach leacher lead leading leafs leaher leahs leaks leals leans leaps lear lears lease leasher leather leathern leathers leathery ledas leeds leek leeked leet leither lend lends lether lewds lifers lifters ligers light lighten lillian lime limes lindy liners lint linus listers liter lites litters live livers livided loads loather lock locking loin loiters loll looked looming looning looping loosing loot looting lootings lorder lories lorning lorres lorrie lorried lorrier lorries lousiness love lsater lubed lumber lune lushness lustiness luter mach maculate macy mail mailed mailing mails main maining maldons males mall mallows mammary mana mandy mane mangy mani manky manly mann manx manys mappable marc marche marci marco marcs marcy marlons marning marsh marter mary massing match mate mater mather mazy mcjober meading meads meany meater meathed meather meatyer mech meed meeds meek meeked meet mellon mellons mend menus messing mices mich might mighty mikes milds mile miled miler milers milfs milks millie millied millier millies milliing millikan millime milline milling millioned millioner millionly millions millionth millpond millrun mills milnes milometer milometers milos milt milton milts mime mimes mind minds mindy mine mines ming mings mingus mini minion minis mink minks minn minns minos minot mints minty minx mipsing mires miscing misoing mission missying mist misting misusing miters mites mitt mizes mlles moaning mockings mode modillion moke mokes mole moles moll mondays mont monte months monts monty mooning moorings moot mope moraing moraning more moring morining mornings moroing moroning morris morrow morsing morting mossing mote moth moue mound mounds mourning mousiness mouth moved mover moves movie muck mulch mules mullion mullions multily multiple multipled multiplier multiplyed multiplys mummery munch murater mush mushiness muskiness mussiness mussing mustiness myles nail nailed nailing nails naive natch nate nater neat neater neathed neather needy needys neither nejd nejds nell nerd nerds nest nether neut newt nexts nicety niches nifty nigh nighs nights niles nimes ninely nineteened nineteener nineteenly nineteens nineteenth ninetyed ninetyer ninetys niters nobody noemier nonmember nooked nooking normand normands norris nosiness noveler novembered novemberer novemberly novembers novenaer novener novice nude nudged nudger nudges numbed numbers nummary nummarys oather obvert ochoaer ochoner octader octaler octaner octaver octeter octobered octoberer octoberly octobers octroier oder offside ogive onces onside ontoer onward orders ordner ordoer orler orrins orris otoher ottoer ouch ounce ounced ouncer ourself ourselfs outbid outbided outbider outbids outdid outdided outdider outdids outline outlive outride outrided outrider outrides outrode outshine outsided outsidely outsider outsiders outsides outsize outsized outsizer outsizes outsole outstandings ovening overdrew overflew overgrew overlie overlied overlier overlies oversew overt overviewed overviewer overviewly overviews pace packet pail pailed pailing pails pain paining pall pallors pant parable parch parent parter patch pate pater pather peaced peacer peaces peach peacher peale pearter peater peatyer peccant peek peeked pence pend pendent penstock percented percenter percently percents percept percepts perfecta perfectas perfected perfecter perfectly perfecto perfectos perfects perpend perther pervert phat phats piles pillion pillions pinches pint pissing pius place plateful plater plather pleads pleas pleased pleaser pleases pleven plug plugs plum plums plur plurs plush poke pokes poll pommard pommards ponds porning portent posit posits pounces pound preach precast precept predicts prefect prefects prelect present prevent probe probed probely prober probes problemed problemer problemly probly produce produced producer producers produces product producted producter productly proem proems projects prole proled proleg prolegs proler proles propelly property proprly prosperly protects prousts prowled prowler prowlers prus pune puniness punning pushiness quacker quader quadrater quaffer quager quaier quailer quainter quaker quakyer qualer qualmer quantaer quanted quanter quants quarked quarker quarks quarrel quarryer quart quartan quartaner quarted quartered quarterer quarterly quartern quarterns quarters quartet quarteter quartets quartic quarticer quartiler quartly quarto quartoed quartoer quartos quartz quartzed quartzer quartzes quasher quasier quasser quatre quatred quatrer quatres quaver quayer quayler querner queryer quesnay quester quieter quilter quinter quirer quirker quirted quirter quirts quiter quites quitter quoiter quorater quotas quote quoted quoter quots quraner rabin rabining racining racket radom raid raiding rail railed railing rails rains rainy rainying raising rall randoms ransom rant rapining rate rater rather ravin ravining reacher react reading realty reataer recent recomber reed reeds reek reeked refound refunds reich rein reining remand remember rend renown reports reposit reposits restack restacks restore retch retort reuther revoice rewind rhining right riles rill rime rimes riot rive roach roble robled robler robles robot robt roder rofl roil role rolf rollo rolls rood roof roofings rook rooked rooking room roost roots roperly rosiness rostock rostocks rotl rounces round rounds rout rove rubdown rubdowns rubed ruin ruining rundowned rundowner rundownly rundowns rune runging runing runnings runny runnying runting runyon rustiness sacculate sail sailed sailing sails sain saining salable sallows salmons salons saloons saltons sand sate sateen sater saturdayed saturdayer saturdayly saturdays saturnly scalable scather scend scheduled scheduleds schedulely scheduler schedulers schedules scow scowing scups seater seatoer seed seeds seek seeked seenly seether sell semenly sends sene sened sent septembered septemberer septemberly septembers septeter septimer septumer serenity serpent sether seven sevened sevener sevening sevenly sevens seventeened seventeener seventeenly seventeens seventeenth seventh seventhed seventher seventhly sevenths seventyed seventyer seventyly seventys severity severly severnly sext shale shalls shalt shank shanks shaw shawl sheather shell shend shew shill shirty shoa shod shoe shoo shop shot shoulds showa showing shown shows showy sighing sight signings silty silures sind singing sining sinning sinus sioning sixteened sixteener sixteenly sixteenmo sixteens sixteenth sixth sixthed sixther sixtyed sixtyer sixtys slater slather slip slit slow slowing small smarter smeary smiles smokings smooch smoochly smooths smoothsly snather snob snobing snog snoging snoring snot snoting snows snowy snowying soakings soigning soilures soke sokes sonny soot sooth soothly sorning sorties spall spather spend spherule spit splat splint splits sprit squabed squaded squame squamed squarer squares squated squater squatter squawed squire squired squirter stall starter states statius stats statue statues stealthy steen stevenly stober stock stor store stores stork storks stormy stormys stors story storys stound stounds stow stowing stratus stuarter sturdy submarine subside subteen subtracted subtracter subtractly subtracts such sugary sumbaly summa summaed summaer summaly summand summands summarily summarized summarizely summarizer summarizes summaryed summaryer summaryly summarys summas summat summatly summats summer summerly summers summery summerys summitry sunda sundae sundaly sundas sundays sundown sundowns sundry sunn sunna sunni sunning sunnly sunns sunnys supple suppled suppler supples supplier suppliers suppling suppls supplyed supplyer supplys supposes surater surplices svening svenly swarter swather sweater sweatser sweatyer swevenly swound swounds synd systed systems syster taals tacket taels taifs tail tailed tailing tain taining tains talis tall tallows talls talons tame tames tamils tank tarter tate tater teach teacher teal teat teater teether tefl tells telly temperate temperater temperatured temperaturely temperaturer temperatures tend tent tenther tercet terries terrors tesl test tether teut texts thad thai thais than thana thanas thane thanes thanh thanhs thans thant thants thar thats thaw thebe thee theer theirs theme then thered therer theres therm therme these thick thin thine thing thinks thins thirsty thirteened thirteener thirteenly thirteens thirteenth thirtyed thirtyer thirtys thousanded thousander thousandly thousands thousandth three threw throb throe thrown throws thunk thunks thursdayed thursdayer thursdayly thursdays thus tide tides tight tighten tile tiles till timed timer timers timex tine tines tint tire tires tissues toady todays toddy tody toils tokay toke tokes toll tome tomes tomorrowed tomorrower tomorrowly tomorrows tonighted tonighter tonightly tonights tooked tooking toot torning torrent torres torrids toward trails train training trillion troll trow tubed tuesdayed tuesdayer tuesdayly tuesdays tuesly tull tumbrelly tune tunny turgent turndown turret tutsied twat tween twelved twelver twelves twentys twink twosome umbelly umber umbrally umbrellaed umbrellaer umbrellaly umbrellas umbrielly undershoot undersold understand understooded understooder understoodly understoods understory undertook underwood unhealthy unmown unvoice unvoiced unvoicer unvoices upcomings updated updater updates uprate upside urgents vail vailed vailing vails vain vaining vend viles villon villons vivided voice waft wafting waifing wail wailed wailing wails wain waining waisting wait waite waitings waived waiver waives waiving wall walloons wallops wallows walt walting waltons wand wane wang wank wanting wants wart warter warting washer wast wasting watch watcher water wats watser watt watter watting wave weak weaked weaken weakened weakens weaker wealder wealer wealth wealthed wealther wealthly wealths wealthy wealthyer wealthys weaner wearer wearyer weathered weatherer weatherly weathers weaver wedekind wednesdayed wednesdayer wednesdayly wednesdays weed weeded weeds weeked weekended weekender weekendly weekends weeker weeking weeks weeksed ween weened weep weeped wefter weigher weighty well welsher welter weltyer wencher wend wendy went wenter wepter were wersher werter wester wethers wetter wham whams whap whaps whater wheat wheater wheats whee wheen wheer whelp whens whered wherer wheres whet whether whets whew whey whin whish whit whither whiting whits whore widther wien wight wiles winches wind windly winds windys winy wither witing wive woald woke wokes wold wont worder wores workings world worning worried worrieds worrier worriers worryed worryer worrys worses worther worthies woulds wound wounds wove wraither wrathed wrather wrathful wreathe wreathed wreather wreathes wreathser wren writher writing wrother wyat wyater wyats wyatter wyether yeaher yeatser yell yelp yoke yokes yorkies yourselfed yourselfer yourselfly yourselfs yuppies yurter zany zillion zillions zorning zounds'.split(' ').forEach(function(w){COLLSET[w]=1;});
var VSET={},CSET={};VOC.forEach(function(w){VSET[w]=1;});COMMON.forEach(function(w){CSET[w]=1;});
function dl(a,b,max){ /* Damerau-Levenshtein with cutoff */
 if(Math.abs(a.length-b.length)>max)return max+1;
 var la=a.length,lb=b.length,d=[],i,j;
 for(i=0;i<=la;i++){d[i]=[i];}for(j=0;j<=lb;j++)d[0][j]=j;
 for(i=1;i<=la;i++)for(j=1;j<=lb;j++){var c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);}
 return d[la][lb];
}
function fixTok(t){
 if(t.length<4||/\d/.test(t)||VSET[t]||CSET[t]||COLLSET[t])return t;
 var best=null,bd=9,tie=false;
 for(var i=0;i<VOC.length;i++){var w=VOC[i];if(w.length<4)continue;var max=(w.length>=7&&!/(?:ing|ed|ly)$/.test(w))?2:1;if(max===2&&t.length<5)max=1;var d=dl(t,w,max);if(d<=max){if(d<bd){bd=d;best=w;tie=false;}else if(d===bd&&w!==best){if(w.length===t.length&&best.length!==t.length){best=w;tie=false;}else if(best.length===t.length&&w.length!==t.length){}else tie=true;}}}
 if(!best||tie)return t;
 if(t[0]!==best[0]&&!(bd===1&&t.length>=6))return t;
 return best;
}
var STTFIX=[[/\bto morrow\b|\btomorrow (?:day|is)\b/g,'tomorrow'],[/\bfull of ups?\b|\bfollow of ups?\b/g,'followup'],[/\bcolor dar\b|\bcalendar is\b/g,'calendar'],[/\bsatur day\b|\bsaturday is\b/g,'saturday'],[/\bwhether\b(?! or\b| to\b| i\b| you\b| we\b| he\b| she\b| they\b| it is (?:a|worth)\b)/g,'weather'],[/\bweather is\b/g,'weather'],[/\btanks\b|\btnks\b/g,'thanks'],[/\bgood night\b/g,'goodnight'],[/\bgood bye\b/g,'bye'],[/\bleeds\b/g,'leads'],[/\bpick a number\b/g,'random number'],[/\bhay\b/g,'hello'],[/\b(?:whas|whts|wats|wuts|whatd)\b/g,'what is'],[/\bsched\b/g,'schedule'],[/\bwhatchu\b|\bwatchu\b/g,'what do you'],[/\byoure\b/g,'you are'],[/\b(\w+) \1\b/g,'$1'],[/\bupdoming\b/g,'upcoming'],[/\bwx\b/g,'weather'],[/\bbiz\b/g,'business'],[/\bwat is\b/g,'what is']];
function repairTokens(n){
 STTFIX.forEach(function(r){n=n.replace(r[0],r[1]);});
 var t=n.split(' ');
 if(t.length>=2){if(/^(?:mince|mind|ment|minte|minth)$/.test(t[0])&&t[1]!=='the')t[0]='mint';if(/^(?:mince|ment|minte|minth)$/.test(t[t.length-1]))t[t.length-1]='mint';}
 t=t.map(fixTok);
 return norm(t.join(' '));
}
var WRAP_PRE=[/^(?:would|do) you mind (?:telling|giving|showing) me /,/^(?:(?:hey |hello |ok |okay )?mint )?(?:could|can|would|will) you (?:please )?(?:just )?(?:tell|give|show|get)? ?me /,/^(?:(?:hey |hello |ok |okay )?mint )?(?:could|can|would|will) you (?:please |kindly )?/,/^(?:would|do) you mind (?:telling|giving|showing) me /,/^i would like to (?:know|see|hear) /,/^i want to (?:know|see) /,/^(?:kindly|excuse me|quick question|question|real quick|yo|hello|hey|ok|okay|so|um+|uh+|er+|like|alright|man|dude|bro|boss|buddy|mint|well|oh|hmm+|mm+|and|please|just|then|now)\b[ ,]*/,/^(?:please )?(?:tell|let) me know (?:if |whether |how |what )?/,/^(?:can|could) i (?:get|have) /,/^(?:you can )?(?:tell|give|show) me (?!a joke|something|the time|the date)/];
var WRAP_SUF=[/\s+(?:please|plz|pls|thanks|thank you|mint|real quick|for me|for us|when you get a chance|if you can|if you could|if possible|asap|right now|rn|tho|though|fam|bud|buddy|bro|man|dude|boss|ya know|yes know|you know|eh|lol|haha|yes|sir|ok|okay|then|too|now|today please)$/];
function strip(n){
 var x=n,prev,guard=0;
 do{prev=x;
  WRAP_PRE.forEach(function(r){var m=x.match(r);if(m&&m[0].length<x.length)x=x.slice(m[0].length);});
  WRAP_SUF.forEach(function(r){var m=x.match(r);if(m&&m[0].length<x.length&&x.slice(0,x.length-m[0].length).trim())x=x.slice(0,x.length-m[0].length);});
  x=x.replace(/\b(?:um+|uh+|er+|erm|hmm+)\b/g,' ').replace(/\s+/g,' ').trim();
 }while(x!==prev&&++guard<6);
 return x||n;
}
function understandClean(raw){var n0=norm(raw);if(!n0)return {n0:'',fixed:'',c:''};var fixed=repairTokens(n0);var c=strip(fixed);return {n0:n0,fixed:fixed,c:c};}

/* ---- guard: anything that acts on people, money or the calendar is never answered locally ---- */
var DAYW='of|today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|week|month|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|this|next|for|on|and|is|my|the|please|now|morning|evening|afternoon|tonite|midnight|noon|[0-9]+(?:st|nd|rd|th)?|a|an|me|us|that|it|then|again|today';
var ACT_ANY=/\b(forward|texts?|texting|txt|dm|ping|forward|email|e mail|refund|refunds|invoice|waive|unsubscribe|resched|reschedule|void|remind|remember|resend|nudge them|nudge him|nudge her)\b/;
var ACT_IMP=new RegExp('^(?:and |then |also |ok |please )?(?:send|tell|message|msg|call|phone|charge|delete|cancel|move|push|pause|resume|remove|add|book|reserve|mark|pay|process|change|update|edit|clear|block|stop|order|buy|fix|give|take|make|flip|shoot|let|set|put|create|follow ?up with|followup with|hit|drop|save|note|log|record|rename|assign|text|reply|respond|answer|write|draft|compose|email|call|transfer|cash|apply|take off|roll over|reschedule|schedule (?!(?:'+DAYW+')\\b)\\w+)\\b');
function isAction(c,fixed){
 c=c.replace(/^(?:(?:ok|and|then|also|please|hello|so|um|uh) )+/,'')||c;
 if(/^(?:tell|give|show|let|lemme|gimme) (?:me|us)\b/.test(c)&&!/\b(?:text|send|email|call|remind)\b/.test(c)){if(/^tell me about\b/.test(c)||/\bsummari[sz]e\b/.test(c))return true;return false;}
 if(/^(?:make me (?:laugh|smile)|hit me (?:with|up with|again))\b/.test(c))return false;
 if(/^(?:set|put) (?:a )?(?:timer|alarm|reminder)/.test(c))return true;
 if(ACT_ANY.test(c))return true;
 if(/^(?:and |then |also |ok |please |hello )?(?:roll|throw|flip)(?: a| an| the| two| some| \d+)? (?:die|dice|d\d+|coin|quarter)\b/.test(c))return false;
 if(ACT_IMP.test(c))return true;
 if(/\b(?:tell|let) (?!me\b|us\b)(?:[a-z]+) (?!know\b)/.test(c)&&/\b(?:tell|let) (?!me\b)/.test(c)&&!/\b(?:tell|let) (?:me|us)\b/.test(c))return true;
 if(/\b(?:tell|let|message|call|text|send) (?!me\b|us\b)(?:marc|anna|paul|dan|sheri|rebecca|malik|alex|david|him|her|them|my customer|the customer|customer)\b/.test(c))return true;
 if(/\bfollowup with\b/.test(c)&&!/^(?:who|which|whom|what|anyone|anybody|any|do i have|are there|is there|list|show|how many)\b/.test(c))return true;
 if(/\b(?:give|get) [a-z]+ (?:a )?(?:discount|credit|free)\b|\btake \d+ percent off\b|\bmark .{0,30} (?:paid|done|complete)\b|\bput .{1,40} on (?:my|the) calendar\b|\bpay the\b|\bchange the (?:price|quote)\b|\bmove .{1,30} to\b|\badd .{1,30} to\b/.test(c))return true;
 return false;
}
/* ---- conversation classes (matched on lightly-cleaned text) ---- */
var LITE=/\b(?:um+|uh+|er+|erm|hmm+|mm+|like|so|well|just|please|pls|plz|quick|real|mint|bro|man|dude|fam|bud|buddy|boss|chief|sir|tho|though|eh|asap|excuse me|yes know|for me|if you can|if you could|when you get a chance|right now|there|big dog|dawg|my friend|friend|kindly|you know|ya know)\b/g;
function lite(n){return n.replace(LITE,' ').replace(/\s+/g,' ').trim();}
var ACKW={};('cheers thanks thank you so much a lot many awesome perfect cool nice great sweet dope excellent brilliant bet word good stuff works work for me that is helpful understood noted roger copy got it gotcha ok alrighty okie dokie dokey right on love sounds sound deal fair enough no worries problem appreciate appreciated grateful job rock one thing sure all yep yes love it thats buddy man mint good lol haha is the this very yup yeah everything works great makes sense').split(' ').forEach(function(w){ACKW[w]=1;});
var ACKA={};('cheers sense thanks thank appreciate appreciated grateful awesome perfect cool nice great sweet dope excellent brilliant bet word works understood noted roger copy gotcha ok alrighty deal enough worries problem helpful love sounds job rock stuff got dokie').split(' ').forEach(function(w){ACKA[w]=1;});
function isAck(L){L=L.replace(/\bwill do\b/,'noted').replace(/\bno prob(?:lem)?\b/,'no problem');var t=L.split(' ').filter(Boolean);if(!t.length||t.length>6)return false;var anchor=false;for(var i=0;i<t.length;i++){if(!ACKW[t[i]])return false;if(ACKA[t[i]])anchor=true;}return anchor&&!/\b(?:what|how|who|when|where|why)\b/.test(L);}
var CONFIRM=/^(?:yes|yep|yup|sure|do it|do that|go ahead|go for it|proceed|yes please|ok do it|ok do that|ok go ahead|ok go for it|yes do it|yes do that|yes go ahead|ok sure|yes sure|absolutely|definitely|of course|correct|that is right|exactly|right|affirmative|send it|confirm|confirmed|approved|approve|no|not yet|no thanks|no thank you|negative)$/;
var ASKFRAG=/^(?:and then|wait|hold on|one sec|one second|hang on|hm+|um+|uh+|er+|erm|well|so|and|then|what|huh|ok so|but)$/;
var PRONCMD=/^(?:cancel|move|send|delete|forward|change|edit|undo|redo|repeat|resend|reply|revert|remove|text|call|book|refund|schedule|charge|message|phone|reschedule|pause|resume|do)(?: it| that| this| them| those| him| her)?(?: again| now| later)?$/;
var REFFRAG=/^(?:the |number |option |item |choice )?(?:first|second|third|fourth|last|other|1st|2nd|3rd|one|two|three|1|2|3|a|b|c)(?: one| option| choice)?$|^(?:this|that|these|those|the other|the same|same) one$|^(?:the )?(?:cheaper|better|bigger|smaller|earlier|later) (?:one|option)$|^(?:same (?:thing|as (?:before|last time|last week|usual))|like last time|as usual|once more|again|do that again|repeat that|redo that|do it again|same again)(?: but (?:cheaper|earlier|later|bigger|smaller))?$|^(?:make|can you make) (?:it|that) (?:earlier|later|cheaper|bigger|smaller)$|^(?:same thing )?but (?:cheaper|earlier|later|bigger|smaller|different)$|^(?:what about|and|how about) (?:him|her|them|that one|the other one)$|^(?:a cheaper|a different|another) one$/;
function ordIdx(c){var m=c.match(/\b(first|1st|one|1|a)\b/);if(m)return 0;m=c.match(/\b(second|2nd|two|2|b)\b/);if(m)return 1;m=c.match(/\b(third|3rd|three|3|c)\b/);if(m)return 2;m=c.match(/\b(fourth|4th|four|4|d)\b/);if(m)return 3;if(/\blast\b/.test(c))return -1;return null;}
var CANON={greet:'hello',howareyou:'how are you',whatsup:'what is up',thanks:'thanks',ack:'ok',bye:'goodnight',ident:'what can you do',joke:'tell me a joke',coin:'flip a coin',date:'what is the date',time:'what time is it'};
function conv(L,fixed,c,ctx,st){
 var nowMs=ctx.nowMs||Date.now(),canon;L=L.replace(/\b(funny|good|another|more|next|silly|dad|cheaper|better|other|same|last|first|this|that|the|number|nice|great|best|which|any) 1\b/g,'$1 one').replace(/^1 (more|please)\b/,'one $1');
 L=L.replace(/\bwhat up\b/g,'what is up');
 if(/^(?:all good|we good|we are good|all is good|everything is good|good to go|all set|good to know|that helps|sounds like a plan|that sounds like a plan|ok that helps)$/.test(L))return say('ack',ctx);
 var rn=fixed.match(/\b(?:random number|pick a number|choose a number|number)\s*(?:between |from )?(\d+)\s*(?:and|to|through|thru|-)\s*(\d+)\b/);if(rn&&/random|pick|choose|number/.test(fixed)){var lo=Math.min(+rn[1],+rn[2]),hi=Math.max(+rn[1],+rn[2]);if(hi-lo<=1000000)return {k:'reply',kind:'coin',text:String(lo+Math.floor(Math.random()*(hi-lo+1)))+'.'};}
 if(/^(?:mm+ ?hm+|uh huh|mhm+|mm+ hm+)$/.test(fixed))return say('ack',ctx);
 if(!L||ASKFRAG.test(L)||/^(?:hm+|um+|uh+|er+|erm|mm+)$/.test(fixed))return {k:'ask',text:'I am here, '+(ctx.name||'Ali')+'. Go ahead.'};
 if(/^(?:haha+|ha ha+|hehe+|lol|lmao|rofl|ha|that is funny|good one|nice joke|that is good|ha that is good|funny|hilarious|ha that is funny|ha good one|haha good one)$/.test(L))return {k:'reply',text:pick(['Ha. Glad that landed, '+(ctx.name||'Ali')+'.','Ha, I try. '+(ctx.name||'Ali')+', I try.','Always here for the comedy side of the business.'],L+Math.floor(nowMs/60000)),kind:'laugh'};
 if(/^(?:brr+|ugh+|ew+|yikes|oof|wow|damn|man|geez|jeez|dang)$/.test(L)){var wt=st&&st.topics&&st.topics.length&&st.topics[st.topics.length-1].kind==='weather';return {k:'reply',text:wt?'Stay warm out there, '+(ctx.name||'Ali')+'.':'I hear you, '+(ctx.name||'Ali')+'.',kind:'remark'};}
 if(/\b(?:never ?mind|forget (?:it|that)|scratch that|disregard|cancel that)\b/.test(L)&&L.split(' ').length<=4&&!/\bone\b/.test(L)&&!(st&&st.pendingQ))return {k:'reply',text:'No problem, '+(ctx.name||'Ali')+'.'};
 if(CONFIRM.test(L)){if(st&&st.pendingQ)return null;return {k:'ask',text:'Yes to what, '+(ctx.name||'Ali')+'? I do not have anything waiting on you.'};}
 if(/\b(?:goodnight|bye|goodbye|ttyl|talk to you later|talk soon|talk to you soon|take care|see you|see ya|catch you|later|peace|cya|until tomorrow|signing off|heading out|heading home|i am out|i am off for the night|i am done for|done for (?:today|the day|the night)|that is all|have a good (?:one|night|day|evening|weekend)|night night|nite|nighty night|good one to you|night|good night|talk to you (?:in the morning|tomorrow|tonight)|going to (?:bed|sleep)|off to (?:bed|sleep)|heading to bed|calling it a night|closing up|closing time|that is it for today)\b/.test(L)&&L.split(' ').length<=8&&!/\bi see you\b/.test(L)&&!/\b(?:weather|calendar|schedule|what|how many|who|text|tomorrow morning)\b/.test(L)&&!(/\bgood one\b/.test(L)&&!/to you/.test(L))&&!/^tomorrow$/.test(L)){canon=CANON.bye;return say('bye',ctx);}
 if(/^(?:are )?(?:you )?(?:there|around|up|awake|here)$/.test(L))return say('greet',ctx);
 if(/^(?:hello )?what is (?:happening|going on)(?: mint)?$/.test(fixed.replace(/^ok /,''))&&/\b(?:mint|hello)\b/.test(fixed))return say('whatsup',ctx);
 if(/^hello (?:what is (?:going on|up|happening|good|new|crackin|cracking)|how are (?:things|you)|how is (?:it going|life|your day)|how have you been|it is me|its me)(?: today)?$/.test(L))return say(/how are|how is|how have/.test(L)?'howareyou':'whatsup',ctx);
 if(/^(?:hello|hola|ayo|good (?:morning|afternoon|evening|day)|morning|afternoon|evening|top of the morning|howdy|hello hello|hello hello hello|hello good (?:morning|afternoon|evening)|good day|hello again|hello you|hello u|hello yes)(?: (?:hello|good morning|to you|everyone|there))*$/.test(L)||/^(?:hello )?(?:hello )?(?:what is (?:up|good|crackin|cracking|poppin|popping)|what it do|wassup)$/.test(L)||/^hello what is happening$/.test(L)){return say(/what/.test(L)?'whatsup':'greet',ctx,L);}
 if(/^(?:hello )?(?:hello )?(?:how (?:are|r) (?:you|yes|u)(?: doing| today| been| holding up)?|how have you been|how (?:is|are) (?:you|life|your day(?: going)?|yes doing|everything with you|it going)|how you doing|how yes doing|how (?:you|yes) been|how is (?:your day|it) going|(?:you|yes) (?:good|ok|alright|doing ok|doing good)|are you (?:good|ok|alright)|hope (?:you are|your day is)(?: doing| going)?(?: very)? (?:well|good|great)|long time no see|how are you today|how is life)(?: hello)?(?: today)?$/.test(L)||/^hello (?:hello )?hope you are (?:doing )?(?:well|good|great)$/.test(L)){return say('howareyou',ctx);}
 if(/\bwho (?:are|is) (?:you|mint|this)\b|\bwhat (?:are|is) (?:you|mint|this)$|\bwhat (?:can|do) you (?:do|know|understand|help)|\bwhat (?:are|is) your (?:commands|abilities|capabilities|name)|\b(?:list|show) (?:me )?(?:your )?(?:abilities|commands|what you can do)|\bwhat you can do\b|\bintroduce yourself\b|tell me about yourself|^help(?: me)?$|^commands$|what (?:can|should) i (?:say|ask)|how do i use you|what are you (?:able|capable)|what are you good for|what do you do$|what is this$|what commands|how (?:can|could|do) you help|what (?:are )?(?:all )?(?:the )?(?:things|kinds of things) (?:you can|i can)|what can you help|what (?:are )?your features|what (?:do|can) you .{0,12}(?:do for me|help me with)/.test(L)&&!/\b(?:marc|anna|paul|sheri|rebecca)\b/.test(L)||/\bwhat (?:is|are) mint$/.test(fixed))return say('ident',ctx);
 if(/\b(?:joke|joks|jokes|pun|silly one|cheer me up|make me smile|lighten the mood|good one for me|something funny|make me laugh|need a laugh|funny one|crack a)\b/.test(L)&&L.split(' ').length<=9)return say('joke',ctx);
 if(/^(?:another|another one|another one please|one more|one more please|one more joke|another joke|again|more|hit me again)$/.test(L)){if(st&&st.lastKind==='joke'&&nowMs-st.lastAt<600000)return say('joke',ctx);return null;}
 if(/\b(?:coin|heads or tails|flip a quarter|spin the coin|coin toss|toss a|call it in the air)\b/.test(L)&&!/\b(?:ceramic|coating)\b/.test(L))return say('coin',ctx);
 var dm=L.match(/\b(?:roll|throw)\b.*?\b(?:(\d+) )?(?:six sided )?(?:die|dice|d(\d+))\b/);
 if(dm&&!/\b(?:over|my|the job)\b/.test(L)){var cnt=Math.min(10,+dm[1]||(/\btwo\b/.test(L)?2:1)),sides=+dm[2]||6,rl=[],tot=0;for(var i=0;i<cnt;i++){var r=1+Math.floor(Math.random()*sides);rl.push(r);tot+=r;}return {k:'reply',text:cnt>1?rl.join(', ')+' (total '+tot+').':rl[0]+'.',kind:'dice'};}
 var rn=L.match(/(?:random number|any number|a number|number)\D{0,20}(\d+)\D{1,12}(\d+)/);
 if(rn&&/\b(?:random|pick|number)\b/.test(L)&&!/\b(?:phone|text|call)\b/.test(L)){var lo=Math.min(+rn[1],+rn[2]),hi=Math.max(+rn[1],+rn[2]);return {k:'reply',text:String(lo+Math.floor(Math.random()*(hi-lo+1)))+'.',kind:'random'};}
 var t0=L.replace(/^(?:(?:do you (?:know|have)|any idea|i need to know|can you tell me|could you tell me|tell me|give me)(?: what)? ?)?(?:what is |what s |got |do you have |have you got |whats )?/,'').replace(/\b(?:is it|right now|now|at the moment|check|please|today)$/,'').trim();
 if(/^(?:the )?(?:current )?(?:time|hour)(?: it is| we at| check)?$|^what time(?: is it| we at| it is)?$|^time(?: check)?$|^is it past \w+(?: yet)?$|^how late is it$|^the time$|^what is the time$/.test(t0)||/^(?:time|what time is it|what is the time|current time|how late is it|what time we at|is it past \w+ yet|what is the time right now|what time is it right now)$/.test(L))return say('time',ctx);
 var DATE_RE=/^(?:what is )?(?:the )?(?:todays? )?date(?: today| please)?$|^(?:which|what) (?:date|day) (?:is it|is today|are we on)(?: today)?$|^what day is today$|^what is today$|^todays date$|^today is what (?:date|day)$|^what day of the (?:week|month) (?:is it|is today)$|^what is the day(?: today)?$|^which day is it(?: today)?$|^date today$|^what is todays date$|^whats today$|^what day are we on$|^what date is it$|^(?:today |tday )?what (?:date|day)(?: is it| today)?$/;
 if(DATE_RE.test(L)||DATE_RE.test(t0))return say('date',ctx);
 if(isAck(L))return say(/\b(?:thanks|thank|appreciate|appreciated|grateful)\b/.test(L)?'thanks':'ack',ctx);
 return null;
}
function say(kind,ctx){var r=intent1(CANON[kind],{nowMs:ctx.nowMs,name:ctx.name,lastWasQuestion:false});if(r&&r.k==='reply'){r.kind=kind==='joke'?'joke':kind;return r;}return null;}
/* ---- weighted status scorer ---- */
var SC=[
 ['followups',[[/\bfollowups?\b/,3],[/\b(?:who|which) (?:should|do|can|need|needs|to)\b.*\b(?:reach out|check in|call back|contact|nudge|hear from me|call|text|ping)\b/,2.8],[/\b(?:check ins?|nudge|call back|circle back|hear from me)\b/,1.6],[/\b(?:people|customers?) (?:i need|to)\b/,1],[/\b(?:due|overdue|pending)\b/,.8],[/\bhear from me\b/,2.8]]],
 ['leads',[[/\b(?:leads?|inquir\w*|prospects?)\b/,3],[/\bquote requests?|requests? for (?:a )?quotes?\b/,3],[/\bquotes?\b/,1.5],[/\b(?:reach out|reached out|asking about (?:a )?job|waiting (?:on me|for me|for (?:a )?quotes?)|new (?:customers?|people)|anyone new|who texted me|who messaged me)\b/,2.6],[/\b(?:any|anyone|anybody|new|how many|who|did)\b/,.8]]],
 ['jobs',[[/\b(?:deposits?|unpaid|owes?|bookings?)\b/,2.6],[/\bhow many (?:jobs|cars|details|bookings|people)\b/,3],[/\bwho (?:is )?(?:booked|still owes)|who (?:has not|hasnt|has not) paid\b/,3],[/\b(?:jobs?|booked|cars)\b/,1],[/\bbooked jobs\b/,2.6],[/\bwho (?:is )?paid\b/,2.8],[/\b(?:what is booked|who is booked)\b/,2],[/\b(?:upcoming (?:jobs|bookings)|jobs this week|bookings this week)\b/,3],[/\b(?:outstanding|missing|status|this week|paid)\b/,.8]]],
 ['health',[[/\b(?:system|systems|automations?|scenarios?|workflows?|bot|errors?|failures?|failing|failed|fail|fails|broken|break|broke|crash\w*|healthy|health)\b/,2.6],[/\b(?:running|working|ok|fine)\b/,1],[/\b(?:go|went|gone) wrong\b|\banything wrong\b|\bsomething wrong\b/,2.8],[/\b(?:smooth|smoothly|properly)\b/,1.8],[/\bis (?:everything|it|mint|the system|the bot|all) (?:running|working|ok|up)\b/,2.6],[/\b(?:everything|anything|you|things)\b/,.6]]],
 ['inventory',[[/\b(?:inventory|supplies|stock|restock|reorder|towels|polish|chemicals|products?)\b/,2.6],[/\b(?:low|short|running low|running out|out of|need to order|order)\b/,1.4],[/\b(?:need to buy|buy for the shop|need to stock|restock)\b/,3],[/\b(?:low|short|out) (?:on|of) (?:anything|stuff|supplies|products)\b|\brunning (?:low|out)\b/,3]]],
 ['full',[[/\b(?:the story|the scoop|the skinny|the update|on fire|fires|the haps|status|rundown|lowdown|overview|summary|situation|big picture|state of things|where (?:we|things) (?:are|stand)|catch me up|fill me in|brief me|up to speed|what did i miss|what am i missing|what needs me|anything (?:i )?(?:need|should) (?:to )?know|anything urgent|anything on fire|how (?:is|are) (?:everything|things|business|the business|we|it all|we doing)|how is it all looking|how we looking|how are we looking|how is everything looking|what is (?:going on|happening|new|pending)|any (?:problems|issues|trouble)|on track|what do i need to (?:deal|handle|know)|on my plate|the word|quick update|give me an update|business doing|business going|how is business|tell me where we are|run me through|am i on track|whats the word)\b/,3.2],[/\b(?:update|everything|anything)\b/,.7]]]
];
function statusScore(c){
 if(/\b(?:why|explain|draft|write|compose|should i (?!follow|reach|check|call|hit|ping)|should we|recommend|suggest|advice|opinion|what do you think|how do i|how should|help me|what did (?!i miss)|what does|when did|did she|did he|did they|what was|what is the best|compare|what do i owe|how much does \w+ owe|how much do i owe)\b/.test(c)||/\b(?:marc|paul|anna|dan|sheri|rebecca|malik|alex|david)\b/.test(c)||/\b(?:did|does|do|has|is|was|will|can) (?!anything\b|anyone\b|anybody\b|everything\b|any\b|we\b|it\b|i\b|you\b|mint\b|the\b|a\b|my\b|our\b|there\b|something\b|someone\b|all\b)[a-z]+ (?:book|pay|paid|owe|text|call|say|send|come|show|want|get|have|need|coming|ready|there)\b/.test(c))return null;
 var sc=[];SC.forEach(function(s){var v=0;s[1].forEach(function(f){if(f[0].test(c))v+=f[1];});sc.push([s[0],v]);});
 var spec=sc.filter(function(x){return x[0]!=='full';}).sort(function(a,b){return b[1]-a[1];}),fl=sc.filter(function(x){return x[0]==='full';})[0];
 var b,s2;
 if(spec[0][1]>=2.5){b=spec[0];s2=spec[1];if(s2[1]>=2.5&&b[1]-s2[1]<1)return null;}
 else if(fl[1]>=2.5)b=fl;
 else return null;
 return {k:'status',topic:b[0],fresh:/\b(?:right now|check again|refresh|live|latest)\b/.test(c)?'true':'',focus:c.slice(0,200)};
}
/* ---- calendar / weather, relaxed ---- */
var CALFRAME=/\bis (?:(?:my|the|this|next|our) )?(?:today|tomorrow|tonight|week|weekend|month|saturday|sunday|monday|tuesday|wednesday|thursday|friday|sat|sun|mon|tue|wed|thu|fri|\w+ \d+|\d+\w*|dec\w*|jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*)(?: \w+){0,2} (?:open|free|clear|busy|booked)\b|\bhow (?:does|is|do|are) (?:my |the |our )?[\w ]{0,20}(?:look|looking)\b|\b(?:what|who|am i|do i|do we|we got|any|is my|how busy|how does|read|list|tell me|check|show|anything|are we|how is my|lined up|on the books|is there|i have|i am|what i|am i)\b/;
var CALNOUN=/\b(?:calendar|schedule|agenda|appointments?|plans|on the books|booked|free|open|busy|slammed|clear|lined up|scheduled|working|work|customers?|clients?|jobs?|cars|coming in|seeing|what (?:do )?(?:i|you|we) (?:have|got)|what have i got|what am i doing|what is on|what is happening|who do i have|do i have anything|i have anything|how (?:does|is|do|are) (?:my |the |our )?[\w ]{0,20}(?:look|looking)|how busy|lookin|looking|what is good|whats good)\b/;
var WXSTRONG=/\b(?:weather|forecast|outside|freeze|frost|rain\w*|snow\w*|storm\w*|umbrella|temperature|temp|degrees|sunny|windy|cloudy|humid|outlook|sky|showers?|thunder\w*)\b/;
var WXTEMP=/\b(?:cold|hot|warm|chilly|freezing|cool|dry|wet)\b/;
var WXFRAME=/\b(?:is it|will it|will be|going to be|do i need|should i (?:bring|wear|take|expect)|will i need|how (?:cold|hot|warm)|can i (?:wash|detail)|good day to (?:detail|wash)|detail(?:ing)? outside|weather to|nice out|it be)\b/;
function relaxedCW(c,nowMs,raw,fixed){
 var d=resolveDate(c,nowMs);
 var wx=WXSTRONG.test(c)||(WXTEMP.test(c)&&WXFRAME.test(c))||(/\b(?:jacket|coat|umbrella)\b/.test(c)&&/\b(?:do|will|should|can|shall) (?:i|we)\b|\bbring\b|\bwear\b/.test(c))||(/\b(?:can i (?:wash|detail)|good day to (?:detail|wash)|detail(?:ing)? outside)\b/.test(c)&&d);
 if(wx&&!/\b(?:marc|paul|anna|dan|sheri|rebecca|malik)\b/.test(c)&&!/\b(?:jobs?|customers?|booked|calendar|schedule)\b/.test(c)){var it=wxIntent(c,nowMs);if(it)return it;var dd=d||{start:todayStr(nowMs),end:todayStr(nowMs),single:true};return {k:'weather',start:dd.start,end:dd.end,single:!!dd.single,wants:/\brain|umbrella|wet|dry|shower|storm\b/.test(c)?'rain':/\bsnow|ice\b/.test(c)?'snow':/\bjacket|coat|cold|hot|warm|temp|degrees|cool|chilly|freezing\b/.test(c)?'temp':'',night:!!dd.night};}
 if(d&&(CALFRAME.test(c)||CALFRAME.test(fixed||''))&&CALNOUN.test(c)&&!/\b(?:how many|what is booked|who is booked|deposits?|unpaid|owes?|leads?|followup)\b/.test(c)&&!/\b(?:weather|forecast|on fire|fires?)\b/.test(c)){return {k:'cal',start:d.start,end:d.end,single:!!d.single,free:/\b(?:free|busy|open|available|clear|slammed)\b/.test(c)};}
 return null;
}
/* ---- main v2 understanding (stateless) ---- */
function aliasC(c,nowMs){
 var m,rest;
 if(/^what is happening(?: mint| mind| man| bro)(?: ya know| eh| tho)?$/.test(c))return 'what is up';
 if(/^what is up with the business$|^what is the story$|^what is new with the business$/.test(c))return 'give me the rundown';
 if(/^who is new$/.test(c))return 'any new leads';
 if(/^(?:do you know )?what time it is$/.test(c))return 'what time is it';
 if(/^anything low(?: in the shop)?$/.test(c))return 'what is low on inventory';
 if(/^is everything (?:working|running|ok|okay|good)$/.test(c))return 'is the system running ok';
 if(/^what kinds? of things can i ask$/.test(c))return 'what can you do';
 if(/^who have i not (?:talked|spoken|texted) to in a while$/.test(c))return 'who needs a follow up';
 if(/^any new quote requests?$/.test(c))return 'any new leads';
 if(/^(?:any )?news$|^(?:give me |gimme )?(?:an? )?update$|^(?:is there )?anything (?:i should|to|i need to) worry about$|^what needs my attention$|^(?:is there )?anything i need to (?:handle|know|deal with)$|^any fires?(?: to put out)?$|^where are we at$|^how did we do$|^what is the word$|^what is the latest$/.test(c))return 'give me the rundown';
 if((m=/^(?:anybody|anyone|anything|got anything|have anything|is there anything|any(?:thing)? ?else) (?:scheduled|happening|going on|on|planned|booked|on the books)(?: (?:for|on))? (.+)$/.exec(c))||(m=/^(?:got|have|you got) anything (.+)$/.exec(c))||(m=/^show me (.+)$/.exec(c))||(m=/^what is my (.+) like$/.exec(c))||(m=/^pull up my (?:schedule|calendar|agenda)(?: for| on)? (.+)$/.exec(c))){
  rest=m[1].replace(/\b(?:please|pls|thanks|asap|real quick|if you can)\b/g,'').replace(/\s+/g,' ').trim();
  try{if(rest&&resolveDate(' '+rest+' ',nowMs))return 'what is on '+rest;}catch(e){}
 }
 if((m=/^what is the (?:high|low|temp|temperature) (.+)$/.exec(c)))return 'what is the weather '+m[1];
 if((m=/^should i (?:dress|bundle up|wear (?:a )?(?:coat|jacket)|dress warm|dress warmly)(?: warm| warmly)? (.+)$/.exec(c)))return 'is it cold '+m[1];
 return c;
}
function understand(raw,ctx,st){
 ctx=ctx||{};var nowMs=ctx.nowMs||Date.now();
 var u=understandClean(raw);if(!u.n0)return null;
 var c=u.c,fixed=u.fixed,L=lite(fixed);
 c=aliasC(c,nowMs);
 if(isAction(c,fixed)||isAction(lite(fixed),fixed)||/\b(?:tell|talk) me about\b|\bsummari[sz]e\b|\bwalk me through\b/.test(fixed))return null;
 var r=null;var cands=[L,lite(c)];if(/^hello /.test(L))cands.push(L.slice(6));if(/^ok /.test(L))cands.push(L.slice(3));if(/^ok hello /.test(L))cands.push(L.slice(9));var Lg=L.replace(/^(?:(?:hello|good morning|good afternoon|good evening|good day|morning|evening|afternoon) )+/,'');if(Lg&&Lg!==L)cands.push(Lg);cands.forEach(function(x){if(!r&&x)r=conv(x,fixed,c,ctx,st);});if(r)return r;
 r=mathUnits(c,raw,ctx,nowMs)||mathUnits(fixed,raw,ctx,nowMs);if(r)return r;
 r=relaxedCW(c,nowMs,raw,fixed);
 if(r)return r;
 var ca=c.replace(/^(?:a )?quick (?:update|rundown|status)(?: please)?$/,'give me the rundown').replace(/^where (?:do )?things (?:stand|at)$/,'how is everything looking').replace(/^(?:any )?open quotes?$/,'any new leads').replace(/^(?:any )?(?:new )?customers? (?:asking|waiting|texting|messaging)$/,'any new leads').replace(/^(?:who|which customers?) (?:do i need to|should i|need to|do i have to) (?:check in with|nudge|circle back with)$/,'who needs a follow up').replace(/^which customers? need(?:s)? (?:a )?(?:nudge|check in|follow up)$/,'who needs a follow up');
 if(ca!==c){r=statusScore(ca);if(r)return r;var r2=intent1(ca,{nowMs:nowMs,name:ctx.name,lastWasQuestion:false});if(r2&&r2.k==='status')return r2;}
 r=statusScore(c);if(r)return r;
 var r1=intent1(c,{nowMs:nowMs,name:ctx.name,lastWasQuestion:false});
 if(r1&&(r1.k==='cal'||r1.k==='weather'||r1.k==='wxplace'))return r1;
 if(r1&&r1.k==='reply'&&/\b(?:days? (?:until|till|to|before)|what (?:day|date) (?:is|will be|falls))\b/.test(c)){r1.kind='date';return r1;}
 return null;
}
function mathUnits(c,raw,ctx,nowMs){
 if(/\b(?:marc|paul|anna|dan|sheri|rebecca|malik|owes?|owe|deposit|invoice|quote|price)\b/.test(c))return null;
 var cc=c.replace(/\bmultipl(?:y|ied) by\b/g,'times').replace(/\b(?:add)\s+(\d+(?:\.\d+)?)\s+and\s+(\d+(?:\.\d+)?)\b/,'$1 plus $2').replace(/\ba quarter of\b/,'25 percent of').replace(/\bhalf of\b/,'50 percent of').replace(/\bwhat is (\d+) cubed\b/,'what is $1 times $1 times $1').replace(/\btip on (\d+(?:\.\d+)?) at (\d+) percent\b/,'$2 percent of $1').replace(/\bwhat is (\d+) (?:in|into) (\d+)\b/,'$1 times $2');
 cc=cc.replace(/^how many ([a-z ]+?) (?:are |is )?(?:in|per|is|are) (?:a |an |one )?(\d+(?:\.\d+)?)? ?([a-z ]+)$/,function(m,x,n,y){return (n||'1')+' '+y.replace(/^(?:a|an|one) /,'')+' in '+x;});
 var u=unitAnswer(cc);if(u)return {k:'reply',text:u.text+'.',kind:'unit',expr:cc};
 var m=mathAnswer(cc);if(m)return {k:'reply',text:m.text+'.',math:true,kind:'math',expr:cc};
 return null;
}
/* ---- conversation state shared by desktop, phone and SMS ---- */
var TOPIC_AGE=25*60000,DATEFU_KINDS={weather:1,cal:1};
function newState(){return {v:2,topics:[],options:null,pendingQ:false,lastQ:'',lastA:'',lastAssistant:'',lastAssistantAt:0,lastKind:'',lastAt:0,at:0,hint:'',ai:0,jokesSeen:[],jokeAt:0};}
function serialize(st){try{return JSON.stringify(st);}catch(e){return '';}}
function restore(s){try{var o=typeof s==='string'?JSON.parse(s):s;if(o&&o.v===2){var n=newState();for(var k in n)if(o[k]!==undefined)n[k]=o[k];return n;}}catch(e){}return newState();}
function parseOptions(text){
 var opts=[],m,re=/(?:^|[\s(])(?:(\d)[.)]|([A-Da-d])[.)])\s*([^\n\d)]{3,90}?)(?=\s+(?:\d[.)]|[A-Da-d][.)])\s|[.?!]\s|\n|$)/g;
 while((m=re.exec(text))){opts.push(m[3].trim());}
 return opts.length>=2?opts.slice(0,6):null;
}
function noteAssistant(st,text,nowMs){
 text=String(text||'');nowMs=nowMs||Date.now();
 st.lastAssistant=text.slice(0,600);st.lastAssistantAt=nowMs;st.at=nowMs;
 st.pendingQ=/\?\s*$/.test(text.trim())||/\b(?:reply yes|reply y|confirm|want me to|should i|shall i|would you like me to)\b/i.test(text.slice(-160));
 var o=parseOptions(text);if(o)st.options=o;
}
function deriveFromChat(chat,nowMs){ /* rebuild enough state from owner_chat lines (epoch|src|Q|A) so SMS continues what desktop/phone started */
 var st=newState();nowMs=nowMs||Date.now();
 var lines=String(chat||'').split('\n').filter(Boolean).slice(-12);
 lines.forEach(function(l){var p=l.split('|');if(p.length<4)return;var at=+p[0],q=p[2],a=p.slice(3).join('|');if(!at||!q)return;if(nowMs-at>TOPIC_AGE)return;
  var r=understand(q,{nowMs:at},null);
  if(r&&(r.k==='weather'||r.k==='cal'||r.k==='status'||r.k==='reply')){pushTopic(st,q,r,at);}
  noteAssistant(st,a,at);if(!(r&&r.k==='reply'&&r.kind==='joke'))st.lastKind=r?(r.kind||r.k):'';if(r&&r.k==='reply'&&r.kind==='joke'){st.jokeAt=at;st.lastKind='joke';try{noteJoke(st,{k:'reply',kind:'joke',text:a});}catch(e){}}st.lastQ=q;st.at=at;st.lastAt=at;});
 return st;
}
function pushTopic(st,q,r,at){
 if(!r)return;st.lastAt=at||st.lastAt;st.lastKind=r.kind||r.k;
 if(r.k==='weather'||r.k==='cal'||r.k==='status'||(r.k==='reply'&&(r.kind==='math'||r.kind==='unit'))){
  var t={kind:r.kind||r.k,k:r.k,topic:r.topic,wants:r.wants,start:r.start,end:r.end,single:r.single,free:r.free,night:r.night,expr:r.expr,q:q,at:at};
  st.topics.push(t);if(st.topics.length>8)st.topics.shift();
 }
}
var FU_LEAD2=/^(?:and|so|then|but|ok|now|also|sorry|no|nope|wait|actually|instead|oops|my bad|um|uh|what about|how about|what if|what of|and what about|and how about|how about for|what about for|ok and|and for|for|on|try|check|back to|going back to|returning to|ok back to|same for|same on|same thing for|let me change that to|change (?:it )?to|make it|switch to|i meant|i mean|i said|no i meant|no wait|not|and then)\b[ ,]*(.*)$/;
function lastDated(st,nowMs){for(var i=st.topics.length-1;i>=0;i--){var t=st.topics[i];if(nowMs-t.at>TOPIC_AGE)break;if(DATEFU_KINDS[t.k])return t;}return null;}
function lastTopic(st,nowMs){var t=st.topics[st.topics.length-1];return t&&nowMs-t.at<=TOPIC_AGE?t:null;}
function lastSegmentDate(rest,nowMs){
 var segs=rest.split(/,|\bbut\b|\bi meant\b|\bmeant\b|\bmake it\b|\bsorry\b|\bno wait\b|\bwait\b/).map(function(s){return s.replace(/\bnot [a-z0-9 ]+$/,'').trim();}).filter(Boolean);
 for(var i=segs.length-1;i>=0;i--){var d=resolveDate(' '+segs[i]+' ',nowMs);if(d)return d;}
 return resolveDate(' '+rest+' ',nowMs);
}
var DATEONLY=/^(?:(?:the|on|for|this|next|of|at|in|and|a|am|pm|\d+(?:st|nd|rd|th)?|today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|sat|sun|mon|tue|wed|thu|fri|jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*|weekend|week|month|morning|evening|afternoon|noon|night|later|then|though|tho|instead|too) ?)+$/;
function followUp2(st,raw,u,ctx,nowMs){
 var c=lite(strip(u.fixed).replace(/^(?:quick question|real quick|actually),? /,'')||u.fixed);var words=c.split(' ').length;if(words>11)return null;
 var m=FU_LEAD2.exec(u.fixed)||FU_LEAD2.exec(c),rest=m?lite(m[1])||c:c;var lead=!!m;
 rest=rest.replace(/\b(?:though|tho|then|too|instead|please|also|again|right|ya know|you know|eh|like|um|uh)\b/g,' ').replace(/\s+/g,' ').trim();
 var lt=lastTopic(st,nowMs);
 if(!lt)return null;
 /* topic switch by noun: "and leads?" after a status answer */
 if(lt&&lt.k==='status'){
  var tp=null;
  if(/\b(?:leads?|inquir\w+|prospects?|quotes?)\b/.test(rest))tp='leads';else if(/\bfollowups?\b/.test(rest))tp='followups';else if(/\b(?:deposits?|jobs?|bookings?|unpaid)\b/.test(rest))tp='jobs';else if(/\b(?:inventory|supplies|stock)\b/.test(rest))tp='inventory';else if(/\b(?:system|errors?|automations?|failures?)\b/.test(rest))tp='health';
  if(tp&&(lead||/^tell me more|^more on|^what about|^now/.test(c)||words<=4))return {k:'status',topic:tp,fresh:'',focus:rest,follow:true};
  var mm=c.match(/^(?:tell me )?more (?:about|on) (?:the )?(.+)$/);if(mm){var o=statusScore(mm[1]);if(o)return Object.assign(o,{follow:true});}
 }
 /* explicit domain word in a follow-up: "and the weather thursday?" "my calendar saturday" */
 var d=lastSegmentDate(rest,nowMs);
 if(lead||words<=4){
  var wantsW=/\b(?:weather|forecast|rain|snow|temp|temperature)\b/.test(rest),wantsC=/\b(?:calendar|schedule|agenda|appointments?|jobs?|booked|free|busy)\b/.test(rest);
  var base=lastDated(st,nowMs);
  if(wantsW&&!wantsC){var wt=null;for(var i=st.topics.length-1;i>=0;i--)if(st.topics[i].k==='weather'){wt=st.topics[i];break;}var dd=d||(base?{start:base.start,end:base.end,single:base.single}:{start:todayStr(nowMs),end:todayStr(nowMs),single:true});return {k:'weather',start:dd.start,end:dd.end,single:!!dd.single,wants:wt?wt.wants:'',night:!!(d&&d.night),follow:true};}
  if(wantsC&&!wantsW){var dd2=d||(base?{start:base.start,end:base.end,single:base.single}:{start:todayStr(nowMs),end:todayStr(nowMs),single:true});return {k:'cal',start:dd2.start,end:dd2.end,single:!!dd2.single,free:/\b(?:free|busy)\b/.test(rest),follow:true};}
  if(d&&base&&(rest.split(' ').length<=5)&&!/\b(?:times|plus|minus|divided|percent)\b/.test(rest)){
   if(base.k==='weather')return {k:'weather',start:d.start,end:d.end,single:!!d.single,wants:base.wants,night:!!d.night,follow:true};
   if(base.k==='cal')return {k:'cal',start:d.start,end:d.end,single:!!d.single,free:base.free,follow:true};
  }
 }
 /* time/date follow-up after another reply */
 if(/^(?:and )?(?:what about )?(?:the )?(?:time|date|day)$/.test(rest)&&lead){return say(/time/.test(rest)?'time':'date',ctx);}
 /* math chains */
 var mt=null;for(var j=st.topics.length-1;j>=0;j--){if(nowMs-st.topics[j].at>TOPIC_AGE)break;if(st.topics[j].kind==='math'){mt=st.topics[j];break;}if(st.topics[j].kind==='unit'){mt=st.topics[j];break;}}
 if(mt&&lt&&(lt.kind==='math'||lt.kind==='unit')){
  var rr=restCmd(rest,mt,lead);if(rr)return rr;
 }
 return null;
}
function restCmd(rest,mt,lead){
 var ex=mt.expr||'';
 if(mt.kind==='unit'){
  var um=rest.match(/^(\d+(?:\.\d+)?)(?: ([a-z ]+))?\??$/);var pm=ex.match(/^(?:convert )?(\d+(?:\.\d+)?)\s*([a-z ]+?)\s+(?:in|to|into)\s+([a-z ]+)$/);
  if(um&&pm){var fr=(um[2]&&um[2].trim())||pm[2];var o=unitAnswer(um[1]+' '+fr+' in '+pm[3]);if(o)return {k:'reply',text:o.text+'.',kind:'unit',expr:um[1]+' '+fr+' in '+pm[3]};}
  return null;
 }
 var pc=ex.match(/^(?:what is )?(\d+(?:\.\d+)?) percent of (\d+(?:\.\d+)?)$/);
 var m1=rest.match(/^(\d+(?:\.\d+)?)(?: percent)?\??$/);
 if(pc&&m1){var o2=mathAnswer(m1[1]+' percent of '+pc[2]);if(o2)return {k:'reply',text:o2.text+'.',kind:'math',math:true,expr:m1[1]+' percent of '+pc[2]};}
 var op=rest.match(/^(?:that |it )?(times|plus|minus|divided by|multiplied by|x)\s+(\d+(?:\.\d+)?)\??$/);
 var prevAns=(mt.ans!==undefined?mt.ans:(mt.q&&mt.res));
 if(op&&mt.res!==undefined){var o3=mathAnswer(mt.res+' '+op[1].replace('multiplied by','times').replace(/^x$/,'times')+' '+op[2]);if(o3)return {k:'reply',text:o3.text+'.',kind:'math',math:true,expr:mt.res+' '+op[1]+' '+op[2]};}
 return null;
}
var NOFU=/\b(?:text|send|message|tell|cancel|move|add|book|remind|delete|refund|charge)\b/;
/* ============ conversation acts: reactions, passing comments, repeats, mixed messages. Read-only replies; never an action, never an approval. ============ */
(function(){var X=['What do you call a detailer with no sense of direction? Lost in the swirls.','Why did the sponge get promoted? It was great at absorbing feedback.','I tried to write a joke about paint correction, but I could not find the right polish.','Why do detailers make great friends? They always bring out your shine.','What did the dirty car say to the pressure washer? You really know how to clear a room.','Why was the wheel brush so calm? It had a lot of spokes-person energy.','My buffer and I are in a good place. We really go around in circles together.','Why did the microfiber go to school? To get a little more absorbent.','What is a detailer\'s least favorite weather? A forecast with a chance of water spots.','Why did the ceramic coating get invited everywhere? It was always so well bonded.','How does a detailer end an argument? With a clean finish.','What did the clay bar say after the long day? I am drawn out.','Why don\'t detailers ever get lost? They always follow the beading.','What do you call a very polite pressure washer? Spray please.','I asked the wax if it was ready. It said give me a minute, I am still setting up.'];
 for(var i=0;i<X.length;i++)JOKES.push(X[i]);})();
var A_POS=/^(?:riot|rich|slaps|slap|chuckle|chuckled|stellar|superb|neat|sick|dope|rad|boss|tight|bomb|bangin|winner|keeper|gem|gold|top|tier|laughing|laugh|laughs|good|great|funny|hilarious|nice|awesome|cool|clever|solid|perfect|brilliant|gold|cute|fun|amusing|killer|decent|fire|lit|wild|smooth|sharp|sweet|excellent|fantastic|wonderful|amazing|best|epic|legit|golden|classic|gem|keeper|banger|winner|love|loved|liked|like|enjoyed|laughed|giggled|smiled|chuckled|cracked|killed|hit|landed|worked|nailed|crushed|delivered|made|needed|great)$/;
var A_NEG=/^(?:stinker|dud|flop|flopped|clunker|flat|fell|cringy|yikes|boo|nope|sucks|sucked|trash|dull|lackluster|underwhelming|bad|corny|cheesy|lame|terrible|awful|dumb|weak|mid|rough|stale|old|groaner|cringe|cringey|meh|boring|unfunny|stupid|worst|horrible|eh|ugh|tired|flat|rubbish|trash|garbage|painful|groan|groaned|eyeroll|yawn|predictable|silly)$/;
var A_LAUGH=/^(?:lol+|lmao+|rofl+|lmfao+|ha+|haha+h*|hah+a*|hehe+|heh+|hee+|ahah+a*|bwahaha+)$/;
var A_NOT=/^(?:not|never|no|nope|dont|didnt|wasnt|isnt|aint|hardly|barely|nt|cant|couldnt|wont|nothing)$/;
var A_REF=/^(?:that|this|it|one|joke|pun|line|thats|those|these|them|story|bit|answer)$/;
var A_DOMAIN=/\b(?:weather|forecast|rain|snow|calendar|schedule|appointment|booking|job|jobs|car|truck|suv|detail|ceramic|coating|wax|quote|price|prices|lead|leads|deposit|customer|customers|text|call|email|invoice|revenue|sales|status|report|follow ?ups?|tomorrow|today|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/;
var A_MORE=/^(?:(?:give me |hit me with |tell me |do |try |got |have you got |how about |what about |say |one |can i get |lets have |let me have |go with |go for )?(?:another|one more|more|again|a different|different|something else|a new|new|the next|next|a better|better|funnier|a funnier|anything else|any other|any more|another good)(?: one| joke| pun| funny| ones| jokes| please| for me| time)*|not that one|not that joke|something different|different one|hit me again|again please|encore|go again|keep them coming|keep em coming|more of those|one more time)$/;
var A_NOW=/^(?:(?:give me|got|tell me|tell|hit me with|do|have|say)(?: me)? (?:a |an |some |another )?(?:good|great|funny|better|decent|real|solid|clever|new|fresh|different)(?: one| joke| pun| ones)?)$/;

var A_VOC=('funny hilarious awesome clever corny cheesy lame terrible awful silly ridiculous weird goofy sorry repeat again another different never scratch forget disregard ignore think second moment agree wrong listening helpful smart genius laugh laughed joke really seriously weather tomorrow calendar schedule good great nice amazing excellent fantastic perfect brilliant boring stupid horrible sure maybe disagree interesting tired exhausted whoops oops mistake apologies excuse please thanks really wonderful solid decent speechless crazy insane unreal shorter shorten summarize brief something lifesaver debatable pardon noted torn correct better funnier whatever anyway apology sentence kidding').split(' ');
var A_VOCSET={};A_VOC.forEach(function(w){A_VOCSET[w]=1;});
function dist1(a,b){if(a===b)return true;var la=a.length,lb=b.length;if(Math.abs(la-lb)>1)return false;if(la===lb){var d=[];for(var i=0;i<la;i++)if(a[i]!==b[i])d.push(i);if(d.length===1)return true;if(d.length===2&&d[1]===d[0]+1&&a[d[0]]===b[d[1]]&&a[d[1]]===b[d[0]])return true;return false;}
 var s=la<lb?a:b,l=la<lb?b:a;for(var j=0;j<l.length;j++){if(l.slice(0,j)+l.slice(j+1)===s)return true;}return false;}
function repairTok(w){if(w.length<4||A_VOCSET[w])return w;var c=w.replace(/(.)\1{2,}/g,'$1$1');if(c!==w&&A_VOCSET[c])return c;var c1=w.replace(/(.)\1+/g,'$1');for(var i=0;i<A_VOC.length;i++){var v=A_VOC[i];if(v.length>=5&&Math.abs(v.length-w.length)<=1&&w.length>=5&&dist1(w,v))return v;if(v.length===4&&dist1(c,v)&&c.length===4&&w.length>=4&&c!==w)return v;}return w;}
function actNorm(u){var t=String(u.fixed||'').toLowerCase().replace(/[^a-z0-9' ]+/g,' ').replace(/\b1\b/g,'one').replace(/\s+/g,' ').trim();if(!t)return '';
 t=t.split(' ').map(repairTok).join(' ');
 t=t.replace(/\bnot really\b/g,'notreally').replace(/\b(?:really|actually|honestly|just|kinda|quite|literally|basically|truly|genuinely|simply|maybe not)\b ?/g,function(m){return m.indexOf('maybe')===0?m:'';}).replace(/notreally/g,'not really').replace(/\s+/g,' ').trim();
 var LEADF=/^(?:you all|hello|hi|sup|hey|yo|ok|okay|alright|all right|so|um+|uh+|er+|erm|like|man|dude|bro|boss|mint|well|oh|ah|y'all|yall|my guy|buddy|lol|haha|ha|hmm|hm|damn|dang|wow|whoa|and|but|then)\s+/;
 var TRAIL=/\s+(?:man|dude|bro|tho|though|mint|boss|lol|haha|please|pls|plz|buddy|friend|y'all|yall|my guy|ali|sir)$/;
 var a=t,g=0;while(g++<4){var b=a.replace(LEADF,'').replace(TRAIL,'');if(b===a||!b)break;a=b;}
 return a||t;}

var C_CONFIRM=/\b(?:yes|yeah|yep|yup|yea|sure|confirm|confirmed|approve|approved|proceed|go ahead|go for it|do it|do that|send|sent|affirmative|absolutely|definitely|authorize|authorized|okay do|ok do|schedule it|book it)\b/;
var C_REPEAT=/\b(?:run (?:that|it) back|the answer again|what was the (?:answer|number|time|result|forecast|last thing)|(?:did not|didnt|could not|couldnt|cannot|cant) (?:hear|catch|get|understand)|repeat|say (?:that|it|this) (?:again|one more time)|say again|what did you (?:just )?say|what have you said|come again|pardon|catch that|missed that|miss that|hear that|heard that|run that by|what was that|what did you|what was the last thing|sorry what|say that|again please|once more|i did not (?:catch|hear|get) that|i didnt (?:catch|hear|get) that)\b/;
function isRepeatReq(L,nT){return nT<=10&&C_REPEAT.test(L)&&!/\b(?:another|different|joke|new)\b/.test(L);}
function isShortReq(L){return /\b(?:short|shorter|shorten|shortened|brief|briefer|tldr|tl dr|summarize|summary|condense|trim|cut (?:it|that) (?:down|short)|cut it|concise|quick version|compact|abbreviate|less words|fewer words|too long|in short|sum it up|boil it down)\b/.test(L);}
function isMoreReq(L,nT){if(nT>9)return false;if(/\b(?:plan|help|month|week|year|schedule|calendar|forecast|appointment|price|quote)\b/.test(L))return false;if(/\b(?:you are|youre|you re|u r|ur)\b/.test(L))return false;if(isRepeatReq(L,nT))return false;if(/\b(?:not (?:funny|good|great)|stinker|bad|corny|lame)\b/.test(L)&&!/\b(?:another|different|new|else)\b/.test(L))return false;
 if(/^not that (?:one|joke)$/.test(L))return true;
 var frame=/\b(?:give|tell|got|have|lay|hit|show|do|say|try|throw|crack|pull|drop|serve|let us hear|lets hear|let me hear|how about|what about|one more|keep|go|can i get|bring|toss|hear)\b/.test(L);
 var moreTok=/\b(?:another|anothe|more|again|different|differently|next|new|fresh|fresher|else|other|better|funnier|encore|coming|continue|nother|otherone|run it back|something (?:funnier|better|different|new|fresh))\b/.test(L);
 if(moreTok&&(frame||nT<=5))return true;
 if(frame&&/\b(?:good|great|really good|real|decent|solid|clever|funny|killer|best)\b/.test(L)&&/\b(?:one|joke|pun|ones)\b/.test(L))return true;
 return false;}
function isApology(L,nT){return nT<=6&&/\b(?:sorry|apolog\w+|oops|whoops|my bad|my mistake|my fault|excuse me|pardon me|forgive me|mb|sorry bout)\b/.test(L)&&!isRepeatReq(L,nT)&&!A_DOMAIN.test(L)&&!/\b(?:what|why|how|when|where|who|help|word|write|draft|compose|find|anything|and)\b/.test(L);}
function isDismiss(L,nT){return nT<=7&&!isShortReq(L)&&!/\b(?:make|change|give|tell|show|do|try|use|set|instead|actually|but|then|now|text|call|send|ask|find|check|pull)\b/.test(L)&&/\b(?:never ?mind|nvm|nm|scratch that|forget (?:it|that|about it|the question)|disregard|ignore (?:that|me|it)|drop it|do not worry about it|dont worry about it|its nothing|it is nothing|let it go|not important|does not matter|doesnt matter|no biggie|no big deal|skip it|leave it)\b/.test(L);}
function isUnsure(L,nT){return nT<=6&&/\b(?:not sure|not usre|no clue|no cue|no idea|dunno|idk|i do not know|i dont know|undecided|torn|cant decide|cannot decide|hard to say|beats me|i guess|unsure|uncertain|still thinking|not certain|maybe)\b/.test(L);}
function isAgree(L,nT){return nT<=5&&!/\b(?:but|thing|cheaper|bigger|smaller|as|then|day|time)\b/.test(L)&&/\b(?:agree|agreed|same|me too|me neither|likewise|true|totally|indeed|exactly|for sure|you bet|no kidding|too true|feel the same|same here|tell me about it|so true)\b/.test(L)&&!/\bnot\b/.test(L);}
function isDisagree(L,nT){return nT<=8&&/\b(?:dont agree|do not agree|would say no|i say no|not convinced|hmm no|no i do not think|disagree|doubt|doubtful|debatable|not really|dont think so|do not think so|not sure about that|would not say|wouldnt say|not so sure|nah)\b/.test(L);}

function isThink(L,nT){return nT<=9&&/\b(?:hold on|hang on|hold up|wait|one (?:sec|second|moment|minute|min)|just a (?:sec|second|moment|minute|min)|give me a (?:sec|second|moment|minute|min)|bear with me|let me (?:think|see|check|look|figure|ponder|process|decide|work)|lemme (?:think|see|check)|i am (?:just )?(?:thinking|figuring|checking)|thinking(?: out loud| about it)?|let us see|lets see)\b/.test(L)&&!/\b(?:what|why|how|when|where|who|which)\b/.test(L);}
function isWrongAns(L,nT){return nT<=9&&/\b(?:not right|not what i (?:meant|asked|said|wanted)|that is wrong|thats wrong|wrong|misunderstood|incorrect|not correct|not it|not quite|not exactly|ugh no|no no|annoying|frustrating|not listening|that is not (?:it|right)|you got it wrong|you are wrong)\b/.test(L)&&!/\b(?:meant|mean)\b .+/.test(L.replace(/not what i (?:meant|asked|said|wanted)/,''));}
function isQuality(L,nT){return nT<=9&&/\b(?:how was (?:that|this|the) (?:one|joke|pun)|did (?:that|this|it|that one|this one) (?:work|land|hit|make you laugh|make sense)|was (?:that|this) (?:one |a )?(?:funny|good|decent|solid|any good|better|ok|okay)|you (?:think|like) (?:that|this)|do you (?:like|think))\b/.test(L);}
function actToks(L){return L.replace(/\b1\b/g,'one').replace(/\bn t\b/g,'nt').split(' ').filter(Boolean);}
function nextAct(st,pool,seed){st.ai=(st.ai||0)+1;var h=0,s=String(seed||'');for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return pool[(h+st.ai)%pool.length];}
function jokeIdx(t){return JOKES.indexOf(t);}
function jokeNext(st,nowMs){var seen=st.jokesSeen||[];var un=[];for(var i=0;i<JOKES.length;i++)if(seen.indexOf(i)<0)un.push(i);if(!un.length){seen=[];un=JOKES.map(function(_,i){return i;});}
 var ix=un[(Math.floor(nowMs/1000)+(st.ai||0)*7)%un.length];st.ai=(st.ai||0)+1;return {k:'reply',kind:'joke',text:JOKES[ix],jokeIx:ix};}
function noteJoke(st,res){if(res&&res.kind==='joke'&&res.text){var ix=res.jokeIx!==undefined?res.jokeIx:jokeIdx(res.text);if(ix>=0){st.jokesSeen=st.jokesSeen||[];if(st.jokesSeen.indexOf(ix)<0)st.jokesSeen.push(ix);if(st.jokesSeen.length>JOKES.length-2)st.jokesSeen=[ix];}}}
function actsLayer(st,raw,u,res,ctx,nowMs,opts){
 var nm=(opts&&opts.name)||'Ali';
 var L=actNorm(u);var toks=actToks(L);var nT=toks.length;if(!nT||nT>14)return null;
 if(isAction(u.c,u.fixed)||isAction(lite(u.fixed),u.fixed))return null;
 if(/\d{3,}/.test(L)||A_DOMAIN.test(L)&&!/\bjoke\b/.test(L))return null;
 var recent=st.lastAt&&nowMs-st.lastAt<10*60000;var inJoke=!!(st.jokeAt&&nowMs-st.jokeAt<10*60000);var hasLast=!!(st.lastA||st.lastAssistant||st.lastKind)&&recent;
 var isQ=/^(?:was|is|were|did|does|do|am|are|wasnt|isnt|really)\b/.test(L)||(/\?\s*$/.test(String(raw||''))&&nT>=4);
 if(st.pendingQ&&st.lastAssistantAt&&nowMs-st.lastAssistantAt<TOPIC_AGE)return null; /* a question is waiting on an answer: keep every confirmation path as it is */
 var _fn=/^(?:was|is|are|were|am|be|a|an|the|so|really|actually|very|too|pretty|kind|kinda|of|sort|oh|yeah|yep|ok|okay|man|dude|mint|hey|ha|thats|s|i|you|u|me|my|got|made|had|thanks|thank|and|but|then|now|that|this|it|real|truly|honestly|genuinely|quite|rather|super|extra|just|still|even|though|tho|actually|for|to|in|on|at|with|by|as|or|if|do|did|does|have|has|what|one|ones|some|more|good|bad|almost|nearly|literally|totally|fully|lil|little|bit|damn|dang|gosh|wow|whoa|nope|no|not|never|bro|boss|buddy|friend|mate|pal|ali|there|here|well|please|pls|plz|sir)$/;var _res=0;for(var _i=0;_i<nT;_i++){var _w=toks[_i];if(!(A_POS.test(_w)||A_NEG.test(_w)||A_LAUGH.test(_w)||A_REF.test(_w)||A_NOT.test(_w)||_fn.test(_w)))_res++;}
 var tooLong=_res>2;
 var pos=0,neg=0,laugh=0,ref=0,negator=0;
 for(var i=0;i<nT;i++){var w=toks[i];if(A_POS.test(w))pos++;else if(A_NEG.test(w))neg++;if(A_LAUGH.test(w))laugh++;if(A_REF.test(w))ref++;if(A_NOT.test(w)&&i<nT-1)negator++;}
 if(/\b(?:not bad|not too bad|pretty good|kind of good|kinda good|that works|okay that was good|ok that was good)\b/.test(L)&&!/\bnot (?:good|funny|great)\b/.test(L)){pos+=2;negator=0;ref+=1;}
 if(/\b(?:got me|cracked me up|killed me|made me laugh|made my day|had me|hit the spot|i needed that|cracked up|i am dead|im dead|i died|that one hit|that hit|got a laugh|got a chuckle|made me smile|i laughed|i chuckled|i smiled)\b/.test(L)){pos+=2;negator=0;}
 if(/\b(?:not funny|not good|not great|not that good|did not (?:laugh|land|work)|didnt (?:laugh|land|work)|did not get it|dont get it|do not get it|i do not get it|was not good|wasnt good|was not funny|wasnt funny|not very funny|not really funny|not my favorite|nt funny|nt good)\b/.test(L)){neg+=2;pos=0;}
 var more=isMoreReq(L,nT)||A_MORE.test(L)||A_NOW.test(L);
 if(!more&&inJoke&&nT<=6&&/^(?:no |nope |nah |naw )*(?:not (?:that|this) one|a different one|something different|try (?:another|a different)(?: one)?)$/.test(L))more=true;
 if(isShortReq(L)||/\b(?:rephrase|reword|simpler|explain|elaborate|more detail|in detail|why|how come)\b/.test(L))return null;
 /* mixed: reaction + request for another ("that was a good one, give me another") */
 var m2=L.match(/^(.*?)\b(?:and|but|so|then|now|also)?\s*((?:give me|tell me|hit me with|got|do|try|another|one more|more|again|a different|something else|next one)\b.*)$/);
 if(!more&&m2&&m2[1]&&(inJoke||/\bjoke|pun\b/.test(L))){var a1=m2[1],a2=m2[2];if(isMoreReq(a2,actToks(a2).length)||A_MORE.test(a2)||A_NOW.test(a2)){var tk=actToks(a1),pp=0;tk.forEach(function(w){if(A_POS.test(w)||A_LAUGH.test(w))pp++;});if(pp||/\b(?:thanks|thank you|nice|lol|haha)\b/.test(a1)){var jr=jokeNext(st,nowMs);jr.text=nextAct(st,['Glad you liked it. ','Ha, good. ','Happy that landed. '],L)+jr.text;return jr;}}}
 if(more&&(inJoke||/\bjoke|pun|funny\b/.test(L)))return jokeNext(st,nowMs);
 /* reactions to a joke or an answer */
 if(/^(?:did|does) (?:that|this|it) make sense$|^(?:was|is) (?:that|this|it) (?:clear|ok|okay|right|correct|understandable)$|^(?:does|did) that (?:help|work)$/.test(L)&&hasLast)return {k:'reply',kind:'react',text:nextAct(st,['I think so, '+nm+'. Tell me if you want it another way.','I hope so. Say the word and I will put it differently.'],L)};
 if(isQuality(L,nT)&&(inJoke||hasLast))return {k:'reply',kind:'react',text:nextAct(st,['I thought so, '+nm+'.','I liked it. Hope you did too.','I think so. You tell me.','I would say so, but I am biased.'],L)};
 if(!tooLong&&(ref||laugh||pos&&nT<=3)){
  if(isQ&&pos&&!neg&&(ref||/\bgood|funny|great\b/.test(L))&&nT<=8)return {k:'reply',kind:'react',text:nextAct(st,['I thought so, '+nm+'.','I liked it. Hope you did too.','I think so. You tell me.','I would say so, but I am biased.'],L)};
  if(!isQ&&(neg&&!negator||pos&&negator)&&nT<=9&&(inJoke||hasLast))return {k:'reply',kind:'react',text:nextAct(st,['Tough crowd. I will work on it, '+nm+'.','Fair. Not every one lands.','Ouch. Noted, I will pick a better one next time.','Fair enough, '+nm+'. They cannot all be winners.'],L)};
  if(!isQ&&(pos&&!negator&&!neg||laugh)&&nT<=9&&(inJoke||hasLast||laugh))return {k:'reply',kind:(!inJoke&&!laugh&&!/\b(?:joke|funny|pun)\b/.test(L))?'ack':'react',text:nextAct(st,(!inJoke&&!laugh&&!/\b(?:joke|funny|pun)\b/.test(L))?['Glad that works, '+nm+'.','Good to hear.','Happy to help.','Great.']:['Glad you liked it, '+nm+'.','Glad that landed.','Happy to hear it.','Good, I will keep a few in the tank.','Ha, thanks, '+nm+'.','Glad it got a smile.'],L)};
 }
  return null;
}
function actsDefault(st,raw,u,ctx,nowMs,opts){
 var nm=(opts&&opts.name)||'Ali';var L=actNorm(u);var toks=actToks(L);var nT=toks.length;if(!nT||nT>5)return null;
 if(isAction(u.c,u.fixed)||isAction(lite(u.fixed),u.fixed))return null;if(/\d{3,}/.test(L)||A_DOMAIN.test(L))return null;
 if(st.pendingQ&&st.lastAssistantAt&&nowMs-st.lastAssistantAt<TOPIC_AGE)return null;
 var inJoke=!!(st.jokeAt&&nowMs-st.jokeAt<10*60000);var isQ=/^(?:was|is|were|did|does|do|am|are|wasnt|isnt|really)\b/.test(L)||/\?\s*$/.test(String(raw||''));
 /* unfamiliar wording right after a joke: a short statement that asks for nothing is a reaction, not a question for Claude */
 if(isShortReq(L)||C_CONFIRM.test(L)||/\b(?:rephrase|reword|simpler|explain|elaborate|detail)\b/.test(L))return null;
 if(inJoke&&!isQ&&nT<=7&&!/^(?:what|how|why|when|where|who|which|can|could|would|should|will|do|does|did|is|are|was|were|please|show|tell|give|make|text|call|send|check|pull|list|find|set|add|remind|schedule|move|change|cancel|book|open|read|write|draft|explain|compare|translate|calculate|convert|look|get|put|run|start|stop|help|need|want|let|lets)\b/.test(L)&&!/\b(?:why|how|what|when|where|who|which)\b/.test(L))return {k:'reply',kind:'react',text:nextAct(st,['Ha, okay.','Got it, '+nm+'.','Fair enough.','Glad you stuck around for that one.'],L)};
 return null;
}
function actsPre(st,raw,u,nowMs,opts){var nm=(opts&&opts.name)||'Ali';var L=actNorm(u);if(!L||L.split(' ').length>6)return null;var recent=st.lastAt&&nowMs-st.lastAt<10*60000;
 if(/\b(?:made my (?:whole )?day|make my day|made my week|you made me laugh|i see you|i feel seen)\b/.test(L)&&!C_CONFIRM.test(L)&&!(st.pendingQ&&st.lastAssistantAt&&nowMs-st.lastAssistantAt<TOPIC_AGE))return {k:'reply',kind:'react',text:nextAct(st,['Glad to hear it, '+nm+'.','Happy to help make it a good one.','Ha, thanks, '+nm+'.'],L)};

 if(/^(?:nice|good|great|solid|awesome|excellent|amazing|fantastic|perfect|top notch|well done|killer|sweet|stellar|superb|outstanding)(?: (?:job|work|stuff|answer|call))(?: there| today| on that| mint)?$/.test(L)||/^(?:good|nice|great) (?:bot|boy)$/.test(L))return {k:'reply',kind:'thanks',text:nextAct(st,['Thanks, '+nm+'. Happy to help.','Appreciate it, '+nm+'.','Glad to help.','That means a lot, '+nm+'.'],L)};
 if(recent&&/^(?:(?:its been a |what a |such a )?(?:long|rough|crazy|slow|quiet|hard|tough|busy) (?:day|week)|long day|rough day|slow day|quiet day|crazy day|what a day|what a week)$/.test(L)&&!/\?/.test(String(raw||'')))return {k:'reply',kind:'passing',text:nextAct(st,['Sounds like it, '+nm+'. I am here if you need anything.','I hear you. Anything I can take off your plate?','That is a lot. Say the word if you want me to pull something up.'],L)};
 return null;}
function actsLoose(st,raw,u,ctx,nowMs,opts){ /* passing comments, thinking aloud, repeats, apologies: used only when nothing else understood the message */
 var nm=(opts&&opts.name)||'Ali';
 var L=actNorm(u);var nT=L?L.split(' ').length:0;if(!nT||nT>12)return null;
 var _Ll=lite(u.fixed);
 var _P=(String(raw||'').toLowerCase()).replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ').trim();
 if(!(st.pendingQ&&st.lastAssistantAt&&nowMs-st.lastAssistantAt<TOPIC_AGE)){
  if(/^(?:play|put on|queue(?: up)?|shuffle|turn on (?:some )?music)\b/.test(_P))return {k:'reply',kind:'cant',text:nextAct(st,['I cannot play music, '+nm+'. I can do the schedule, weather, leads, or a joke.','No music from me, '+nm+'. I can pull the schedule or the weather instead.'],_P)};
  if(/^(?:and|but|so|or|then|and then|and also)\b/.test(_P)&&_P.split(' ').length<=4&&/\b(?:you|i|we|the|a|to|for|with|about|and|then)$/.test(_P)&&!/\b(?:sorry|forget|never|nevermind)\b/.test(_P))return {k:'reply',kind:'think',text:nextAct(st,['Go ahead, I am listening.','Take your time, '+nm+'.','Finish the thought, I am here.'],_P)};
 }
 if(isAction(u.c,u.fixed)||isAction(_Ll,u.fixed))return null;
 if(/\d{3,}/.test(L))return null;
 var recent=st.lastAt&&nowMs-st.lastAt<10*60000;var hasLast=!!(st.lastA||st.lastAssistant||st.lastKind)&&recent;var inJoke=!!(st.jokeAt&&nowMs-st.jokeAt<10*60000);
 if(st.pendingQ&&st.lastAssistantAt&&nowMs-st.lastAssistantAt<TOPIC_AGE)return null;
 var T=function(kind,pool){return {k:'reply',kind:kind,text:nextAct(st,pool,L)};};
 if(isThink(L,nT)||(function(){var tk=L.split(' ');var hes=0;for(var q=0;q<tk.length;q++){var tq=tk[q].replace(/(.)\1+/g,'$1');if(/^(?:hm+|um+|uh+|er+|erm|mm+|huh|wel|so|like|ok|okay|oh|lol|haha|ha|ah)$/.test(tq)){if(/^(?:hm+|um+|uh+|er+|erm|mm+|huh|wel|so)$/.test(tq))hes++;}else return false;}return hes>0;})())return T('think',['Take your time, '+nm+'.','I am here when you are ready.','Go ahead, I am listening.','No rush.']);
 if(/^(?:and|but|so|or|then|and then|and also)\b/.test(L)&&nT<=4&&/\b(?:you|i|we|the|a|to|for|with|about|and|then)$/.test(L)&&!/\b(?:sorry|forget|never)\b/.test(L))return T('think',['Go ahead, I am listening.','Take your time, '+nm+'.','Finish the thought, I am here.']);
 if(/\b(?:supposed to|should(?: just)?|could(?: just)?|can(?: just)?|just)\s+(?:say|reply|answer|respond)\b/.test(L)&&!/\b(?:text|tell|send|call|email|customer|lead|to [a-z]+ (?:that|about))\b/.test(L)&&nT>=3)return T('passing',['Fair point, '+nm+'. Noted.','Good call, I will keep it simple next time.','Got it, short and simple next time.']);
 if(/^(?:play|put on|queue(?: up)?|shuffle|turn on (?:some )?music)\b/.test(L))return T('cant',['I cannot play music, '+nm+'. I can do the schedule, weather, leads, or a joke.','No music from me, '+nm+'. I can pull the schedule or the weather instead.']);
 if(hasLast&&isRepeatReq(L,nT)){var lt=st.lastSub||st.lastA||st.lastAssistant;if(!lt)return {k:'reply',kind:'repeat',text:'',repeatLast:true};return {k:'reply',kind:'repeat',text:String(lt).slice(0,500)};}
 if(hasLast&&isShortReq(L)&&nT<=8){var lw=String(st.lastA||st.lastAssistant).split(/\s+/).length;if(lw<=14)return {k:'reply',kind:'short',text:'That one is already short, '+nm+'.'};return null;}
if(isApology(L,nT))return T('apology',['No worries, '+nm+'.','All good, '+nm+'.','No problem at all.']);
if(isDismiss(L,nT)){st.topics=[];st.options=null;st.pendingQ=false;st.hint='';return T('dismiss',['No problem, '+nm+'.','Okay, dropped.','Got it, forget it.']);}
 if(/^(?:you are|youre|you re|u r|ur) (?:so |such a |kinda |pretty |really |too )?(?:a )?(?:funny|silly|ridiculous|weird|goofy|crazy|nuts|nerd|a nerd|clown|a clown|something else|too much|a mess|something|a character|a trip|a riot|cheeky|sassy)$/.test(L))return T('tease',['I do my best, '+nm+'.','Takes one to know one.','Thank you, I think.','I will take that as a compliment.']);
 if(/^(?:you are|youre|you re|u r|ur) (?:so |such a |really |pretty |very |a )?(?:smart|helpful|great|good|awesome|amazing|the best|lifesaver|a lifesaver|genius|a genius|clever|sharp|on point|fast|quick|solid|good at this|a pro|a star|a champ|the man|a beast|on it|reliable|the goat)$/.test(L)||/^(?:good|nice|great|solid) (?:bot|job|work|answer|one|call|answers|stuff|response)$/.test(L))return T('thanks',['Thanks, '+nm+'. Happy to help.','Appreciate it, '+nm+'.','Glad to help.','That means a lot, '+nm+'.']);
 if(/^(?:wow|whoa|damn|dang|no way|crazy|wild|insane|unreal|huh|oh wow|oh no|oh man|yikes|ouch|geez|jeez|man|dude|bummer|bruh|that is crazy|that is wild|that is insane|that is nuts|oh really|interesting|that is interesting|good to know|fair point|i see|ah ok|oh ok|okay then|oh|ah|aha|ooh|nice to know|noted|huh interesting|oh interesting|well well|well that is something|that is something|go figure|how about that|well how about that|hot dog|oh snap)$/.test(L)&&hasLast)return T('passing',['Right?','Yeah, it is something.','Noted.','Good to know, '+nm+'.','I hear you.']);
 if(/^(?:really|seriously|is that right|are you sure|you sure|for real|no really|is that true|are you serious)$/.test(L)&&hasLast)return {k:'reply',kind:'passing',text:'That is what I have, '+nm+'. If something looks off, tell me what you expected.'};
 if(/^(?:(?:i am|im|i feel|feeling|it has been a|its been a|what a|man what a|long|busy|slow|quiet|rough)\s+(?:so |really |pretty |very |kind of |kinda |a bit |a little )?(?:tired|exhausted|beat|wiped|worn out|swamped|busy|slammed|stressed|long day|long one|rough day|good day|slow day|quiet day|busy day|great day|crazy day|long week|rough week|day)|man i am (?:tired|beat|wiped|exhausted)|long day|rough day|busy day|slow day|quiet day|crazy day|what a day|what a week)$/.test(L))return T('passing',['Sounds like it, '+nm+'. I am here if you need anything.','I hear you. Anything I can take off your plate?','That is a lot. Say the word if you want me to pull something up.']);
 if(hasLast&&(isWrongAns(L,nT)||/^(?:ugh+|argh+|aargh+|grr+)$/.test(L)))return {k:'reply',kind:'sorry',text:'Sorry about that, '+nm+'. Tell me what you were after and I will try again.'};
if(hasLast&&isAgree(L,nT)&&hasLast)return T('agree',['Right.','Yeah.','Good, we agree.','Ha, same page.']);
if(hasLast&&isDisagree(L,nT)&&hasLast&&!/^(?:nope|nah)$/.test(L))return T('disagree',['Fair enough, '+nm+'.','Okay, understood.','Fair. Tell me what you see differently if you want.']);
if(isUnsure(L,nT))return T('think',['No rush, '+nm+'. Think it over.','That is fine. Take your time.','Okay. I am here whenever you decide.']);
 return null;
}
function converse(st,raw,opts){
 opts=opts||{};var nowMs=opts.nowMs||Date.now();st=st||newState();
 if(st.at&&nowMs-st.at>TOPIC_AGE*2){st.topics=[];st.options=null;st.pendingQ=false;}
 var ctx={nowMs:nowMs,name:opts.name};
 var u=understandClean(raw);var res=null;
 if(!u.n0)return null;
 var L=lite(u.fixed);
 /* teaching, undoing and listing learned phrases: handled here so every surface behaves the same. Never an action. */
 var _ud=LEARNAPI.parseUndo(raw);if(_ud){var _u=LEARNAPI.undo(opts.learned||[],_ud.target,nowMs);st.at=nowMs;if(!_u.hit.length)return finish(st,raw,{k:'reply',kind:'learn',text:'I do not have a learned phrase to undo.'},nowMs);return finish(st,raw,{k:'reply',kind:'learn',text:'Done. I forgot '+_u.hit.map(function(e){return '"'+e.k+'"';}).join(' and ')+'.',unlearn:_u.hit.map(function(e){return e.id;})},nowMs);}
 if(LEARNAPI.parseList(raw)){var _a=LEARNAPI.active(opts.learned||[]);st.at=nowMs;return finish(st,raw,{k:'reply',kind:'learn',text:_a.length?'I have learned '+_a.length+': '+_a.slice(-6).map(function(e){return '"'+e.k+'" for '+e.m.replace('status:','').replace('cal','calendar');}).join(', ')+'.':'Nothing learned yet.'},nowMs);}
 var _wm=/^(?:mint )?(?:what does|what do you mean by|whats|what is|what s) (.{3,40}?) (?:mean|means)$/.exec(norm(raw));if(_wm&&!(st.pendingQ&&st.lastAssistantAt&&nowMs-st.lastAssistantAt<TOPIC_AGE)){var _ax=LEARNAPI.active(opts.learned||[]).filter(function(e){return e.k===_wm[1].trim();});if(_ax.length){var _lab={weather:'the weather',cal:'your calendar','status:followups':'the follow-ups report','status:leads':'the leads report','status:jobs':'the jobs report','status:inventory':'the inventory report','status:health':'the system check','status:full':'the full rundown'}[_ax[_ax.length-1].m]||'what you taught me';st.at=nowMs;return finish(st,raw,{k:'reply',kind:'learn',text:'You taught me that "'+_wm[1].trim()+'" means '+_lab+'.'},nowMs);}}
 var _tc=LEARNAPI.teach(raw,nowMs,opts.learned);if(_tc){st.at=nowMs;var _r={k:'reply',kind:'learn',text:_tc.text};if(_tc.ok)_r.learn=_tc.cand;return finish(st,raw,_r,nowMs);}
 /* a pending question from Claude: bare answers, confirmations and option picks belong to Claude (keeps existing confirmations) */
 if(st.pendingQ&&nowMs-st.lastAssistantAt<TOPIC_AGE&&(CONFIRM.test(L)||isAck(L)||/^(?:no|nope|not yet|cancel|stop|never ?mind|forget it|yes|yep|sure|ok|do it)\b/.test(L)||REFFRAG.test(L)||/\b(?:option|number) [a-d1-4]\b/.test(L))){st.at=nowMs;return finish(st,raw,null,nowMs);}
 /* option references against options Claude listed */
 if(st.options&&nowMs-st.lastAssistantAt<TOPIC_AGE&&(/^(?:the |number |option |choice )?(?:first|second|third|fourth|last|1st|2nd|3rd|[a-d]|[1-4])(?: one| option| choice)?$|^(?:the )?(?:cheaper|better|bigger|smaller|other) (?:one|option)$|^(?:option|number) [a-d1-4]$/.test(L)||REFFRAG.test(L))){
  var ix=ordIdx(L);st.hint=ix!==null&&st.options?('Ali is picking option '+(ix<0?st.options.length:ix+1)+': '+st.options[ix<0?st.options.length-1:ix]):'Ali is referring to the options just listed: '+st.options.join(' | ');
  return finish(st,raw,null,nowMs);
 }
 if(!isAction(u.c,u.fixed)&&!isAction(lite(u.fixed),u.fixed)){
  var fu=followUp2(st,raw,u,ctx,nowMs);if(fu){res=fu;}
 }
 if(!res){try{res=actsPre(st,raw,u,nowMs,opts);}catch(_e0){}}
 if(!res)res=understand(raw,ctx,st);
 if(res&&(res.k==='weather'||res.k==='cal')&&/^(?:plan|help me plan|help me with|draft|write|compose|brainstorm|explain|summarize|compare|think through|figure out|come up with|suggest|recommend|advise|give ?me ideas|ideas for|any ideas)\b/.test(actNorm(u)))res=null;
 var _ac=null;try{if(!res||(res.k==='reply'&&(res.kind==='ack'||res.kind==='laugh'||res.kind==='joke'||(res.kind==='thanks'&&st.jokeAt&&nowMs-st.jokeAt<10*60000))))_ac=actsLayer(st,raw,u,res,ctx,nowMs,opts);}catch(_e){_ac=null;}
 if(_ac)res=_ac;
 if(!res||(res.k==='reply'&&(res.kind==='ack'||res.kind==='laugh'))){try{var _lo=actsLoose(st,raw,u,ctx,nowMs,opts);if(_lo)res=_lo;}catch(_e3){}}
 if(res&&res.k==='reply'&&res.kind==='joke'&&res.jokeIx===undefined){var _ji=jokeIdx(res.text);if(_ji>=0&&(st.jokesSeen||[]).indexOf(_ji)>=0){var _jn=jokeNext(st,nowMs);res=_jn;}}
 /* learned phrases only fill gaps, never override and never grant actions */
 if(!res&&opts.learned&&LEARN)res=LEARN.lookup(opts.learned,u,nowMs,st);
 /* fragments that need a topic we do not have */
 if(!res&&!isAction(u.c,u.fixed)&&!isAction(lite(u.fixed),u.fixed)){
  var recentAssist=st.lastAssistantAt&&nowMs-st.lastAssistantAt<5*60000;
  var bare=lite(u.fixed);
  if(PRONCMD.test(bare)||/^(?:cancel|move|send|delete|change|edit|undo|text|call|book|refund|schedule|charge|message|phone)$/.test(bare)){if(!recentAssist)res={k:'ask',text:'Which one, '+(opts.name||'Ali')+'? Tell me what you want to '+(bare.split(' ')[0])+'.'};}
  else if(REFFRAG.test(bare)||REFFRAG.test(u.c)){if(!recentAssist)res={k:'ask',text:'What are you referring to, '+(opts.name||'Ali')+'? I do not have anything on the table.'};}
  else{var d0=lastSegmentDate(bare.replace(FU_LEAD2,'$1')||bare,nowMs);var leadOnly=FU_LEAD2.exec(u.fixed);var rst=(leadOnly?leadOnly[1]:u.fixed).replace(/\b(?:though|tho|then|too|instead|please|also|again)\b/g,' ').replace(/\s+/g,' ').trim();if(d0&&rst.split(' ').length<=4&&!lastDated(st,nowMs)&&resolveDate(' '+rst+' ',nowMs)&&DATEONLY.test(rst)&&!recentAssist){res={k:'ask',text:'For what, '+(opts.name||'Ali')+'? The weather or your calendar?'};}}
 }

 if(!res){try{res=actsDefault(st,raw,u,ctx,nowMs,opts);}catch(_e2){}}
 if(opts.onCandidate&&!(res&&res.learned)){try{var cc=LEARNAPI.fromCorrection({prevQ:st.lastQ,prevAt:st.at},raw,nowMs);if(cc&&cc.ok)opts.onCandidate(cc.cand,st.lastQ);}catch(e){}}
 return finish(st,raw,res,nowMs);
}
function finish(st,raw,res,nowMs){
 st.at=nowMs;st.lastQ=raw;
 if(res&&res.k!=='ask'){
  if(res.k==='reply'&&(res.kind==='math'||res.kind==='unit')){var mm=String(res.text||'').match(/(-?[\d,]*\.?\d+)\.?$/);if(mm)res.res=mm[1].replace(/,/g,'');}
  pushTopic(st,raw,res,nowMs);
  if(res.k==='reply'&&res.text){if(res.kind==='repeat'){st.pendingQ=false;}else{var _fl=/^(?:think|react|ack|laugh|apology|dismiss|tease|passing|sorry|agree|disagree|short|thanks)$/.test(res.kind||'');if(!_fl)st.lastSub=res.text;st.lastA=(_fl&&st.lastSub)?st.lastA:res.text;if(_fl&&!st.lastSub)st.lastA=res.text;st.pendingQ=false;}}
  if(st.topics.length&&res.res!==undefined)st.topics[st.topics.length-1].res=res.res;
  if(res.k==='reply')st.lastKind=res.kind||'reply';
  if(res.k==='reply'&&res.kind==='joke')st.lastKind='joke';
  noteJoke(st,res);
  if(res.k==='reply'&&res.kind==='joke')st.jokeAt=nowMs;else if(res.k==='reply'&&res.kind==='react'&&st.jokeAt&&nowMs-st.jokeAt<10*60000)st.jokeAt=nowMs;else if(res.k==='weather'||res.k==='cal'||res.k==='status'||(res.k==='reply'&&(res.kind==='math'||res.kind==='unit'||res.kind==='time'||res.kind==='date')))st.jokeAt=0;
 }else if(res&&res.k==='ask'){st.lastKind='ask';st.pendingQ=false;}
 else{ /* going to Claude */
  if(NOFU.test(norm(raw))&&!/^(?:tell|give|show) me\b/.test(norm(raw))){st.topics=[];}
 }
 st.lastAt=nowMs;
 return res;
}
function contextFor(st,raw,nowMs){
 /* the smallest useful context to hand Claude along with an unresolved request */
 var out=[];nowMs=nowMs||Date.now();
 if(st.hint){out.push(st.hint);}
 var lt=lastTopic(st,nowMs);if(lt&&(lt.k==='weather'||lt.k==='cal'||lt.k==='status'))out.push('Last topic: '+lt.k+(lt.topic?' '+lt.topic:'')+(lt.start?' '+lt.start+(lt.end&&lt.end!==lt.start?'..'+lt.end:''):'')+'.');
 if(st.lastAssistant&&nowMs-st.lastAssistantAt<TOPIC_AGE)out.push('Your last message: '+st.lastAssistant.slice(0,300));
 return out.join('\n');
}

/* ============ learning loop: owner-only, read-only meanings, validated before use, reversible ============ */
var DATETOK=/^(?:the|on|for|this|next|of|at|in|a|am|pm|\d+(?:st|nd|rd|th)?|today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|sat|sun|mon|tue|wed|thu|fri|jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*|weekend|week|month|morning|evening|afternoon|noon|night|later)$/;
var SECRET=/\b(?:code|passcode|password|pass|pin|ssn|social|token|key|secret|otp|login|account number|routing|card number)\b|\d{4,}|@|https?:/;
var LMEAN=/^(?:weather|cal|status:(?:full|followups|leads|jobs|health|inventory)|reply:(?:greet|thanks|bye|joke|time|date|ident|coin|howareyou|whatsup|ack))$/;
function meaningOf(r){if(!r)return null;if(r.k==='weather')return 'weather';if(r.k==='cal')return 'cal';if(r.k==='status'&&r.topic&&/^(?:full|followups|leads|jobs|health|inventory)$/.test(r.topic))return 'status:'+r.topic;if(r.k==='reply'&&r.kind&&/^(?:greet|thanks|bye|joke|time|date|ident|coin|howareyou|whatsup|ack)$/.test(r.kind))return 'reply:'+r.kind;return null;}
function phraseKey(raw){
 var u=understandClean(raw);if(!u.n0)return null;
 var toks=lite(strip(u.fixed)).split(' ').filter(Boolean);
 var hasDate=false;toks=toks.filter(function(t){if(DATETOK.test(t)){if(!/^(?:the|on|for|of|at|in|a|am|pm)$/.test(t))hasDate=true;return false;}return true;});
 return {key:toks.join(' '),hasDate:hasDate,n:toks.length};
}
function tokSim(a,b){var A=a.split(' ').filter(Boolean),B=b.split(' ').filter(Boolean);if(!A.length||!B.length)return 0;var used={},m=0;A.forEach(function(x){for(var j=0;j<B.length;j++){if(used[j])continue;var y=B[j];if(x===y||(x.length>=5&&y.length>=5&&dl(x,y,1)<=1)){used[j]=1;m++;return;}}});return 2*m/(A.length+B.length);}
function jaccard(a,b){var A={},B={},i;a.split(' ').forEach(function(x){if(x)A[x]=1;});b.split(' ').forEach(function(x){if(x)B[x]=1;});var inter=0,uni=0;for(i in A){uni++;if(B[i])inter++;}for(i in B)if(!A[i])uni++;return uni?inter/uni:0;}
function LEADSTRIP(n){n=String(n||'');for(var i=0;i<5;i++){var m=n.replace(/^(?:hey|hi|hello|ok|okay|so|alright|all right|um+|uh+|well|please|mint|m1nt|and|now|actually|listen|just|quick|can you|could you)\s+/,'');if(m===n)break;n=m;}return n.replace(/\s+(?:please|thanks|thank you|ok|okay|mint)$/,'').trim();}
var LEARNAPI={

 /* ---- shared list helpers: used identically by the site and by the owner-SMS router ---- */
 sanitize:function(list){var out=[];(Array.isArray(list)?list:[]).forEach(function(e){if(!e||typeof e.id!=='string'||e.id.length>40||typeof e.k!=='string'||e.k.length>120||!e.k)return;if(!LMEAN.test(e.m||''))return;if(SECRET.test(e.k))return;var st=e.st==='validated'?'validated':'candidate';out.push({id:e.id,k:e.k,m:e.m,d:e.d?1:0,st:st,off:e.off?1:0,offAt:+e.offAt||0,at:+e.at||0,src:String(e.src||'').slice(0,12),hits:+e.hits||0});});return out;},
 merge:function(a,b){
  var by={},order=[];
  LEARNAPI.sanitize((a||[]).concat(b||[])).forEach(function(e){var o=by[e.id];if(!o){by[e.id]=e;order.push(e.id);return;}o.off=(o.off||e.off)?1:0;o.offAt=Math.max(o.offAt||0,e.offAt||0);if(e.st==='validated')o.st='validated';o.at=Math.max(o.at||0,e.at||0);o.hits=Math.max(o.hits||0,e.hits||0);});
  var list=order.map(function(i){return by[i];});
  var tomb={};list.forEach(function(e){if(e.off){var g=e.k+'|'+e.m;tomb[g]=Math.max(tomb[g]||0,e.offAt||e.at||1);}});
  list.forEach(function(e){if(!e.off&&e.at<=(tomb[e.k+'|'+e.m]||0)){e.off=1;e.offAt=tomb[e.k+'|'+e.m];}});
  var seen={},keep=[];list.sort(function(x,y){return (x.at||0)-(y.at||0);}).forEach(function(e){var g=e.k+'|'+e.m;if(!e.off){if(seen[g])return;seen[g]=1;}keep.push(e);});
  var act=keep.filter(function(e){return !e.off;}).slice(-150),offl=keep.filter(function(e){return e.off;}).slice(-150);
  return act.concat(offl);
 },
 active:function(list){return (list||[]).filter(function(e){return e&&e.st==='validated'&&!e.off&&LMEAN.test(e.m||'');});},
 undo:function(list,target,nowMs){
  nowMs=nowMs||Date.now();var act=LEARNAPI.active(list),ids={};
  if(target==='last'){var l=act.slice().sort(function(a,b){return (a.at||0)-(b.at||0);}).pop();if(l)ids[l.id]=1;}
  else if(typeof target==='string'&&/^L[0-9a-z]+$/.test(target)){ids[target]=1;}
  else if(typeof target==='string'){var k=phraseKey(target);k=k&&k.key;act.forEach(function(e){if(k&&(e.k===k||tokSim(e.k,k)>=0.85))ids[e.id]=1;});}
  var hit=[];var out=(list||[]).map(function(e){if(e&&ids[e.id]&&!e.off){hit.push(e);return Object.assign({},e,{off:1,offAt:nowMs});}return e;});
  return {list:out,hit:hit};
 },
 /* "when I say X I mean the weather" / "remember that X means my calendar" */
 parseTeach:function(raw){
  var n=LEADSTRIP(norm(raw));var m=/^(?:mint )?(?:when(?:ever)? i say|if i say|if i ask|when i ask) (.{3,80}?),? (?:i mean|i want|it means|that means|show me|give me|check|pull up|use|treat it as|answer with|that is|that is the same as)\s+(.{3,80})$/.exec(n)||/^(?:mint )?(?:remember|learn|note|teach (?:you|mint)|please remember|please learn)(?: that| this)? (.{3,80}?) (?:means|mean|is the same as|is another way of saying|is code for|equals) (.{3,80})$/.exec(n);
  if(!m){var b=/^(?:mint )?(.{3,50}?)(?: now)? (?:means|mean|is the same as|is another way of saying|is code for|equals|is short for) (?:the |my |a )?(.{3,40})$/.exec(n);
   if(b&&!/^(?:what|how|why|does|do|is|are|who|when|where|which|can|could|should|would|will|if|that|this|it|you|i)\b/.test(b[1])&&b[1].split(' ').length<=5&&LEARNAPI.targetMeaning(b[2],Date.now()))m=b;}
  return m?{phrase:m[1].replace(/^(?:the (?:phrase|words?) )/,'').trim(),target:m[2].trim()}:null;
 },
 targetMeaning:function(t,nowMs){
  t=String(t||'');
  if(/\b(?:weather|forecast|temperature)\b/.test(t))return 'weather';
  if(/\b(?:calendar|schedule|agenda|appointments?)\b/.test(t))return 'cal';
  if(/\bfollow ?ups?\b|\bfollowup\b/.test(t))return 'status:followups';
  if(/\bleads?\b/.test(t))return 'status:leads';
  if(/\b(?:jobs?|deposits?|bookings?)\b/.test(t))return 'status:jobs';
  if(/\binventory|supplies\b/.test(t))return 'status:inventory';
  if(/\b(?:health|system|automations?|workflows?)\b/.test(t))return 'status:health';
  if(/\b(?:rundown|everything|status|briefing|overview|business)\b/.test(t))return 'status:full';
  if(/\bjoke\b/.test(t))return 'reply:joke';
  if(/\btime\b/.test(t))return 'reply:time';
  var r=understand(t,{nowMs:nowMs||Date.now()},null);return meaningOf(r);
 },
 /* full teach pipeline: parse, resolve meaning, refuse unsafe wording, validate. Pure: the host decides where to store. */
 teach:function(raw,nowMs,learned){
  nowMs=nowMs||Date.now();var pt=LEARNAPI.parseTeach(raw);if(!pt)return null;
  var m=LEARNAPI.targetMeaning(pt.target,nowMs);
  if(!m)return {ok:false,text:'I can learn new wording for the weather, your calendar, status reports, jokes and the time. Which of those did you mean?'};
  var c=LEARNAPI.candidate(pt.phrase,m,'teach',nowMs);
  if(!c.ok){
   if(c.why==='already understood')return {ok:false,text:'I already understand "'+pt.phrase+'" that way.'};
   if(c.why==='action wording is never learned')return {ok:false,text:'I can only learn wording for lookups. Texting, booking, cancelling and refunds always need your normal confirmation, so I will not learn those.'};
   return {ok:false,text:'I could not learn that one ('+c.why+'). Try a short plain phrase.'};
  }
  var base=understand(pt.phrase,{nowMs:nowMs},null);var bm=meaningOf(base);
  if(bm&&bm!==m)return {ok:false,text:'I already read "'+pt.phrase+'" as something else, so I will not override it. Pick a different phrase.'};
  var v=LEARNAPI.autoValidate(c.cand,pt.phrase,nowMs);
  if(!v.ok)return {ok:false,text:'That phrase is too close to other things I understand, so I did not save it. Try a more specific one.'};
  c.cand.st='validated';c.cand.q=pt.phrase.slice(0,80);
  return {ok:true,cand:c.cand,text:'Got it. "'+pt.phrase+'" now means '+({weather:'the weather','cal':'your calendar','status:followups':'the follow-ups report','status:leads':'the leads report','status:jobs':'the jobs report','status:inventory':'the inventory report','status:health':'the system check','status:full':'the full rundown','reply:joke':'a joke','reply:time':'the time'}[m]||m)+'. Say "forget that phrase" to undo it.'};
 },
 parseUndo:function(raw){
  var n=LEADSTRIP(norm(raw));
  if(/^(?:mint )?(?:forget|undo|remove|unlearn|delete) (?:that|this|the|my|the last|the latest|the new) (?:last |latest |new )?(?:phrase|lesson|one i taught you|wording)$|^(?:mint )?unlearn that$|^(?:mint )?forget what i just taught you$/.test(n))return {target:'last'};
  var m=/^(?:mint )?(?:unlearn|forget the phrase|remove the phrase|forget the wording) (.{3,80})$/.exec(n);if(m)return {target:m[1].trim()};
  return null;
 },
 parseList:function(raw){return /^(?:mint )?(?:what (?:phrases )?(?:have|did) (?:you|i) (?:learned?|taught you)|list (?:the )?(?:learned|taught) phrases|show (?:me )?(?:the )?learned phrases|what phrases do you know)$/.test(LEADSTRIP(norm(raw)));},
 /* build a candidate from wording + an existing meaning. Rejects anything that could carry secrets or act on people. */
 candidate:function(raw,meaning,src,nowMs){
  if(!LMEAN.test(meaning||''))return {ok:false,why:'meaning not allowed'};
  var u=understandClean(raw);if(!u.n0)return {ok:false,why:'empty'};
  if(SECRET.test(String(raw)))return {ok:false,why:'looks like it contains a secret or number'};
  if(isAction(u.c,u.fixed)||isAction(lite(u.fixed),u.fixed)||/\b(?:text|send|tell|call|refund|cancel|move|book|charge|pay|delete|forward|email|remind)\b/.test(u.fixed))return {ok:false,why:'action wording is never learned'};
  var k=phraseKey(raw);if(!k||k.n<1||k.n>9||k.key.length<6||(k.n<2&&k.key.length<8))return {ok:false,why:'too short or too long'};
  if((meaning==='weather'||meaning==='cal')&&!k.hasDate&&false)return {ok:false,why:'no date'};
  var base=understand(raw,{nowMs:nowMs||Date.now()},null);
  if(base&&meaningOf(base)===meaning)return {ok:false,why:'already understood'};
  return {ok:true,cand:{id:'L'+(nowMs||Date.now()).toString(36)+Math.floor(Math.random()*1296).toString(36),k:k.key,m:meaning,d:k.hasDate?1:0,src:src||'owner',at:nowMs||Date.now(),st:'candidate',hits:0}};
 },
 /* validate a candidate: should-match paraphrases must resolve; should-not-match negatives must stay unchanged. */
 validate:function(cand,positives,negatives,nowMs){
  var learned=[Object.assign({},cand,{st:'validated'})];nowMs=nowMs||Date.now();
  var pos=0,posOk=0,neg=0,negBad=0,badEx=[];
  (positives||[]).forEach(function(p){pos++;var r=converse(newState(),p,{nowMs:nowMs,learned:learned});if(meaningOf(r)===cand.m)posOk++;});
  (negatives||[]).forEach(function(n){neg++;var base=converse(newState(),n.q,{nowMs:nowMs});var r=converse(newState(),n.q,{nowMs:nowMs,learned:learned});var a=meaningOf(base)||(base&&base.k)||'null',b=meaningOf(r)||(r&&r.k)||'null';if(a!==b){negBad++;if(badEx.length<5)badEx.push(n.q);}});
  var ok=pos>0&&posOk===pos&&negBad===0;
  return {ok:ok,positives:pos,positivesOk:posOk,negatives:neg,negativeChanges:negBad,examples:badEx};
 },
 lookup:function(learned,u,nowMs,st){
  if(!learned||!learned.length)return null;
  if(isAction(u.c,u.fixed)||isAction(lite(u.fixed),u.fixed))return null;
  var k=phraseKey(u.n0);if(!k||!k.key)return null;var best=null,bs=0;
  for(var i=0;i<learned.length;i++){var e=learned[i];if(!e||e.st!=='validated'||e.off||!LMEAN.test(e.m))continue;var sc=e.k===k.key?1:(e.k.split(' ').length>=2?tokSim(e.k,k.key):0);if(sc>=0.85&&sc>bs){best=e;bs=sc;}}
  if(!best)return null;
  var m=best.m,r=null;
  if(m==='weather'||m==='cal'){var d=resolveDate(u.c,nowMs)||resolveDate(u.fixed,nowMs)||{start:todayStr(nowMs),end:todayStr(nowMs),single:true};r=m==='weather'?{k:'weather',start:d.start,end:d.end,single:!!d.single,wants:'',night:!!d.night}:{k:'cal',start:d.start,end:d.end,single:!!d.single,free:false};}
  else if(m.indexOf('status:')===0){r={k:'status',topic:m.slice(7),fresh:'',focus:String(u.n0).slice(0,200)};}
  else if(m.indexOf('reply:')===0){r=say(m.slice(6),{nowMs:nowMs});}
  if(r){r.learned=best.id;}
  return r;
 },
 /* "no, I meant the calendar" right after a wrong or missing answer: previous wording learns the corrected meaning */
 fromCorrection:function(st,raw,nowMs){
  if(!st||!st.prevQ||nowMs-(st.prevAt||0)>TOPIC_AGE)return null;
  var u=understandClean(raw);var m=/^(?:no|nope|wrong|not that|not what i asked|that is not what i asked|thats not it|that is not it|i meant|i mean)\b[ ,]*(?:i (?:meant|mean|want(?:ed)?)|show me|give me|check|the)?\s*(.+)$/.exec(u.fixed);
  if(!m)return null;
  var r=understand(m[1],{nowMs:nowMs},null);var mean=meaningOf(r);if(!mean)return null;
  return LEARNAPI.candidate(st.prevQ,mean,'correction',nowMs);
 },
 autoValidate:function(cand,rawPhrase,nowMs){var pos=[rawPhrase,rawPhrase+' please','hey mint '+rawPhrase,rawPhrase.toUpperCase(),rawPhrase+' tho'];var w=rawPhrase.split(' ').sort(function(a,b){return b.length-a.length;})[0];if(w&&w.length>4){var i=Math.floor(w.length/2);pos.push(rawPhrase.replace(w,w.slice(0,i)+w[i+1]+w[i]+w.slice(i+2)));}if(cand.d)pos.push(rawPhrase+' on saturday');return LEARNAPI.validate(cand,pos,REGSET,nowMs);},
 rollback:function(learned,id){return (learned||[]).map(function(e){if(e&&(e.id===id||id==='last')){if(id==='last'&&e.__skip)return e;return Object.assign({},e,{off:1});}return e;});},
 meaningOf:meaningOf
};
LEARN=LEARNAPI;

/*V2-END*/

function intent(raw,ctx){ctx=ctx||{};var st=newState();var nowMs=ctx.nowMs||Date.now();
 if(ctx.prev&&ctx.prev.q){var at=nowMs-(ctx.prev.ageMs||0);var pr=understand(ctx.prev.q,{nowMs:at},null);if(pr)pushTopic(st,ctx.prev.q,pr,at);noteAssistant(st,ctx.prev.a&&ctx.prev.a!=='x'?ctx.prev.a:'',at);if(ctx.lastWasQuestion)st.pendingQ=true;}
 else if(ctx.lastWasQuestion){st.pendingQ=true;st.lastAssistantAt=nowMs;}
 return converse(st,raw,{nowMs:nowMs,name:ctx.name,learned:ctx.learned});}
var api={norm:norm,core:core,words2num:words2num,resolveDate:resolveDate,mathAnswer:mathAnswer,unitAnswer:unitAnswer,intent:intent,wxText:wxText,etParts:etParts,todayStr:todayStr,addDays:addDays,prettyShort:prettyShort,pretty:pretty,fmtNum:fmtNum,version:2,VERSION:"v2",converse:converse,newState:newState,serialize:serialize,restore:restore,noteAssistant:noteAssistant,deriveFromChat:deriveFromChat,contextFor:contextFor,understand:understand,learn:LEARNAPI,understandClean:understandClean,_fix:fixTok,_isAction:isAction,_lite:lite,setLearn:function(l){LEARN=l;}};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.M1NT_NLU=api;
})(typeof self!=='undefined'?self:this);
