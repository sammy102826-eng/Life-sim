function finBankPercent(action,percent){
 if(![25,50,100].includes(percent))return 'Choose a valid percentage.';
 const s=finState(),out={saving:g.bank.sav,checking:g.bank.chk,high:s.high,youth:s.youth};
 const [direction,key]=(action||'').split('-');
 const amount=Math.floor(Math.max(0,direction==='in'?g.cash:out[key]||0)*percent/100);
 return amount?finTransfer(action,amount):'The source balance is empty.';
}
function finMaxContribution(key){
 const s=finState(),limit=pr(finCountry(g.country).retirement+(g.age>=50?1000:0));
 const amount=Math.floor(Math.min(g.cash,limit-(s.activity.tradContrib||0)-(s.activity.rothContrib||0)));
 return amount>0?finRetirement('deposit',key,amount):'No contribution room or personal cash is available.';
}
function financialLifeLog(pay,rows){
 if(g.annualFinanceLogAge===g.age)return;
 g.annualFinanceLogAge=g.age;
 const tax=(pay.inc||0)+(pay.ss||0)+(pay.hc||0);
 L('Annual pay · Salary '+loc(pay.gr||0)+' · Payroll tax '+loc(tax)+' · Net pay '+loc((pay.gr||0)+(pay.royal||0)-tax-(pay.rp||0))+
   (pay.royal?' · Untaxed royal allowance '+loc(pay.royal):'')+'.');
 for(const [label,value] of rows.filter(([label])=>/savings interest|account interest|bond interest|investment|dividend|capital gains/i.test(label)))
  L(label+' · '+(value>=0?'+':'')+loc(value)+'.');
 const income=rows.reduce((sum,[,value])=>sum+Math.max(0,value),0),expenses=rows.reduce((sum,[,value])=>sum+Math.max(0,-value),0);
 L('Annual finances · Income '+loc(income)+' · Expenses '+loc(expenses)+' · Net change '+loc(income-expenses)+'.');
}
function collegeOpenCourse(year,semester,index){
 const owner=g.collegeTrack?.current;
 if(collegeDisclosureOwner!==owner){collegeDisclosureOwner=owner;collegeDisclosures.clear();}
 return collegeDisclosures.has(year+':'+semester+':'+index);
}
let collegeDisclosureOwner;
const collegeDisclosures=new Set();
const musicDisclosures=new Set();
let musicDisclosureOwner;
function collegeToggleCourses(open){
 for(const panel of document.querySelectorAll('details[data-course]')){
  panel.open=open;
  if(open)collegeDisclosures.add(panel.dataset.course);
  else collegeDisclosures.delete(panel.dataset.course);
 }
}
document.addEventListener('toggle',event=>{
 const panel=event.target;
 if(!panel.isConnected)return;
 const key=panel.dataset?.course??panel.dataset?.instrument;
 if(!key)return;
 const set=panel.dataset.course?collegeDisclosures:musicDisclosures;
 if(panel.open)set.add(key);
 else set.delete(key);
},true);
function musicSkillOpen(key){
 if(musicDisclosureOwner!==g){musicDisclosures.clear();musicDisclosureOwner=g;}
 return musicDisclosures.has(key);
}
function patchSavedLife(life){
 life.log=(life.log||[]).filter(line=>!line.includes('Normal costs, requirements and annual limits still apply. Nothing is committed until you choose.'));
 for(const v of life.vent||[])ensureBusinessRoles(v,life);
 const school=life.highSchool,finalReport=school?.years?.find(year=>year.year===17);
 if(school?.finished&&finalReport?.subjects?.some(subject=>subject.score<60))school.graduated=false;
 if(school?.finished&&school.graduated===false){
  delete life.ms?.hs;
  life.msq=(life.msq||[]).filter(x=>x.t!=='High school graduate');
  life.hsQueue=(life.hsQueue||[]).filter(x=>!['graduation','valedictorian'].includes(x.type));
  if(['graduation','valedictorian'].includes(life.hsPopup?.type))life.hsPopup=null;
 }
 if(life.engagement?.pending){
  if(life.event?.c?.some(choice=>choice[1]?.lifeDecision))life.event=null;
  life.engagement.pending=null;
 }
 if(life.result?.t==='Your activity decision was recorded.')life.result=null;
 if(life.age<16&&life.publicity){
  life.publicity.queue=[];
  const p=life.publicity.pending;
  if(p&&(p.type==='event'||life.age<PUBLICITY_ACTIONS[p.action]?.age)){
   if(life.event?.c?.some(c=>c[1]?.publicityDecision))life.event=null;
   life.publicity.pending=null;
  }
 }
 if(life.age<12&&life.royalty){
  life.royalty.queue=life.royalty.queue.filter(q=>q.kind!=='royal-life');
  if(/^Royal life:/.test(life.event?.x||'')||['death','coronation'].includes(life.royalty.pending?.eventId)){
   if(life.event?.x&&!/^Royal life:/.test(life.event.x))life.log.unshift('Age '+life.age+': '+life.event.x);
   life.event=null;life.royalty.pending=null;
  }
 }
 const allowance=life.led?.['Royal allowance'];
 if(life.royalty?.paidAge===life.age&&life.fin&&allowance>0&&life.fin.royal==null){
  life.fin.royal=allowance;
  life.fin.net=(life.fin.net||0)+allowance;
 }
 return life;
}
const patchPriorFix=fix2;
fix2=function(life){return patchSavedLife(patchPriorFix(life));};
function householdVacation(){
 if(g.age<6||g.age>=18||g.jail||!g.rel.some(r=>r.alive&&['Mother','Father','Parent'].includes(r.role))||
    genRoll(g,'family vacation')>19)return;
 const trips=[['a coastal town','You collected shells and shared a picnic by the water.'],['a mountain village','You tried a short hiking trail and bought postcards.'],
  ['another city','You rode the train together and visited a science museum.'],['a lakeside campground','You learned how to put up a tent and played cards after dark.']];
 const [place,detail]=trips[genRoll(g,'vacation destination',trips.length)];
 L('Your parents took you on vacation to '+place+'. '+detail);
 g.happy=cl(g.happy+3);
}
const patchAge=ageUp;
ageUp=function(){
 const before=g?.age;
 if(g?.financial?.collection&&!g.jail&&!g.event&&!g.result&&!g.ysum&&!g.financial.modal){
  g.financial.modal={kind:'collection'};return draw();
 }
 const result=patchAge();
 if(g?.alive&&g.age>before){
  householdVacation();
  if(tab==='Life'&&!document.querySelector('.mo'))draw();
 }
 return result;
};
function renovateHome(id){
 const home=stuffAsset('home',id),scale=Number(document.getElementById('renovation-tier')?.value);
 if(!home?.own||home.crownOwned||!g.alive||g.jail||g.age<18||![1,2,3].includes(scale))return;
 const cost=renovationCost(home,scale);
 if(g.cash<cost)return toast('Renovation needs '+loc(cost)+'.');
 if((home.condition??80)>=100)return toast('The home is already in excellent condition.');
 const before=home.condition??80;
 g.cash-=cost;LD('Home renovation',-cost);
 home.condition=cl(before+[0,8,17,30][scale]);
 A({},'You renovated '+uiEscape(home.n)+'. Condition '+before+' → '+home.condition+'.');
}
const renovationCost=(h,scale)=>Math.max(pr(1500*scale),Math.round(h.v*[0,.025,.055,.10][scale]));
const patchHomeDetail=stuffItemDetail;
stuffItemDetail=function(kind,id){
 const html=patchHomeDetail(kind,id),h=kind==='home'?stuffAsset('home',id):null;
 return h?.own&&!h.crownOwned?html+studioSection('Renovate the home',
  studioSelect('renovation-tier','Renovation budget',[1,2,3].map((scale,i)=>[scale,['Minor repairs','Interior renovation','Major renovation'][i]+' · '+loc(renovationCost(h,scale))]))+
  B('Renovate',`renovateHome('${h.id}')`,g.age<18||(h.condition??80)>=100)):html;
};
function royalSeparateParents(parents){
 if(!royalActive())return;
 const r=royalState(),members=parents.map(person=>r.members.find(m=>m.personId===person.id)).filter(Boolean);
 if(!members.some(m=>r.rulers.includes(m.id)))return;
 for(const m of members){
  if(r.rulers.includes(m.id)||m.renounced)continue;
  m.renounced=true;m.eligible=false;m.formerRank=m.rank;
  const person=g.rel.find(p=>p.id===m.personId);
  if(person){person.formerRoyalTitle=person.royalTitle;delete person.royalTitle;delete person.royalMemberId;person.inc=0;person.j='Unemployed';}
  royalLog(uiEscape(m.n)+' left the royal household and relinquished the title, allowance, and succession rights.');
 }
}
const ROYAL_SERVICE={
 library:['Visit a library literacy program','You listened to adult learners and helped the library recruit tutors.',4000,3],
 flood:['Support a flood recovery center','You helped volunteers distribute recovery supplies and check on displaced families.',9500,5],
 hospital:['Visit a children’s hospital','You met staff and funded a quiet room for families during long appointments.',7500,4],
 environment:['Join a river clean-up','You collected litter with local volunteers and supported the next clean-up.',3000,3]
};
function royalServe(key){
 if(!royalActive()||g.age<8||!Object.hasOwn(ROYAL_SERVICE,key))return;
 const r=royalState(),[title,text,base,impact]=ROYAL_SERVICE[key],cost=pr(base);
 if(r.used['service-'+key]===g.age)return;
 if(r.treasury<cost)return toast('The service activity needs '+loc(cost)+' in royal funds.');
 const before=r.opinion;r.treasury-=cost;r.used['service-'+key]=g.age;royalApplyOpinion(impact);
 const report=text+' Royal funds spent '+loc(cost)+' · Public opinion +'+(r.opinion-before)+'.';
 royalLog(report);toast(report);
}
function royalServiceMenu(){
 if(!royalActive()||g.age<8)return '';
 const r=royalState();
 return studioSection('Public service',Object.entries(ROYAL_SERVICE).map(([key,[label,,base]])=>
  B(label+' <small>Royal funds · '+loc(pr(base))+'</small>',`royalServe('${key}')`,r.used['service-'+key]===g.age)).join(''));
}
function genIslandWithdraw(id,amount){
 const island=genIslandAsset(id);
 if(!island?.population||!g.alive||g.jail||g.age<18||!finSafe(amount)||amount<=0||amount>(island.distributable||0))
  return 'Choose an amount within your available stewardship proceeds.';
 island.distributable-=amount;
 finOwnerDistribution(amount,'Island stewardship profit','Island stewardship distribution tax');
 return '';
}
const patchMiddle=middleSchoolP,patchHigh=highSchoolP;
function patchPE(html){
 const box=document.createElement('div');box.innerHTML=html;
 for(const btn of box.querySelectorAll('button[onclick]')){
  if(/^(msDoTask|hsTask)\('PE',/.test(btn.getAttribute('onclick')))btn.remove();
 }
 return box.innerHTML;
}
middleSchoolP=function(){return patchPE(patchMiddle());};
highSchoolP=function(){return patchPE(patchHigh());};
function collegeDraft(c){
 if(c.club?.kind!=='sport'||c.club.performance<60||c.yearsElapsed<2||g.athDraftOffered||royalRestricted())return;
 g.athDraftOffered=true;g.sport=c.club.name;g.ath={r:Math.round(cl(c.club.performance*.75+g.fit*.15+g.health*.1))};
 (g.stuffEventQueue??=[]).push({x:'After graduation, a professional '+c.club.name.toLowerCase()+' team offers you a draft contract.',c:[
  ['Sign with the team',{collegeDraft:true},'You accepted the draft offer.'],
  ['Decline the draft offer',{},'You chose a different career path.']
 ]});
}
const patchCollegeGraduate=collegeGraduate;
collegeGraduate=function(){
 const c=g.collegeTrack?.current;
 const result=patchCollegeGraduate(),degree=g.collegeTrack?.degrees.at(-1);
 if(c&&!g.collegeTrack?.current&&degree)collegeDraft(c);
 return result;
};
const patchCareerEffect=E;
E=function(effect){
 patchCareerEffect(effect);
 if(effect?.collegeDraft!=null&&g.athDraftOffered&&!g.job&&!g.jail&&!royalRestricted())pro();
};
function justiceAttempts(state,key){return state.attempts?.age===g.age?state.attempts.counts?.[key]||0:0;}
function bizTakeoverShares(company){return Math.floor((company.shares||100000)/2)+1;}
const BIZ_ROLE_DESCRIPTIONS={
 entry:'Entry-level staff run production',specialist:'Specialists improve throughput',lead:'Leads keep teams coordinated',
 manager:'Managers improve output',operations:'Operations directors reduce input costs',
 finance:'CFOs negotiate lower costs',research:'Researchers turn annual funding into patents'
};
function ensureBusinessRoles(v,life=g){
 if(v?.biz?.roles&&!v.biz.roles.research)v.biz.roles.research={count:0,pay:Math.round(BUSINESS_ROLES.research[1]*(.3+(life.w?.[life.country]?.n?.E??70)/100))};
}
function venueRenameView(index){
 const key=index==='museum'?'museum':String(index),id='venue-name-'+key;
 return '<label for="'+id+'">New name</label><input class="txt" id="'+id+'" maxlength="48">'+
  B('Rename',`venueRename('${key}')`);
}
function venueRename(key){
 if(!g.alive||g.jail)return;
 const name=document.getElementById('venue-name-'+key)?.value.trim();
 if(!name||name.length>48||/[<>]/.test(name))return toast('Enter a name of up to 48 characters.');
 if(key==='museum'){
  if(!g.heritage?.museum)return;
  g.heritage.museum.name=name;
 }else{
  const v=g.vent[Number(key)];
  if(!v||v.ceo)return;
  v.n=name;
  if(v.biz)finCompanyQuote(finInitMarket(),v);
 }
 A({},'You renamed the venture to '+uiEscape(name)+'.');
}
function venueFinanceView(v){
 return '<details class="card"><summary>Financial report</summary>'+
  (v.finances?Object.entries(v.finances).map(([label,amount])=>'<p>'+label+' · '+loc(amount)+'</p>').join(''):'<p>The first breakdown arrives at Age Up.</p>')+'</details>';
}
function museumDealerGroup(key){
 if(DIG_FINDS[key][4])return DIG_FINDS[key][4];
 const name=DIG_FINDS[key][0];
 if(/coin|seal|inscription|column|mosaic/i.test(name))return 'Classical and ancient cities';
 if(/glass|ceramic|pottery/i.test(name))return 'Trade and domestic life';
 if(/bone|blade|stone|charcoal/i.test(name))return 'Prehistoric sites';
 return 'Material culture';
}
function museumDealerStock(s){
 const m=s.museum,keys=Object.keys(DIG_FINDS);
 if(keys.filter(key=>m.used['dealer:'+key]===g.age).length>=4)return [];
 const start=genRoll(g,'museum dealer inventory',keys.length);
 const limit=Math.min(keys.length,11+m.staff.curator*2);
 return Array.from({length:limit},(_,i)=>keys[(start+i)%keys.length])
  .filter(k=>m.used['dealer:'+k]!==g.age)
  .sort((a,b)=>museumDealerGroup(a).localeCompare(museumDealerGroup(b)));
}
const PATCH_NAMES={
 male:['Adrian','Daniel','Elias','Hugo','Isaac','Javier','Liam','Malik','Mateo','Noah','Omar','Rafael','Theo','Yusuf'],
 female:['Amira','Ana','Elena','Hana','Isabel','Leila','Lucia','Maya','Nadia','Nora','Sofia','Zara'],
 neutral:['Alex','Avery','Casey','Jordan','Parker','Quinn','Robin','Sage']
};
const patchNameView=nameV;
nameV=function(){
 const box=document.createElement('div');box.innerHTML=patchNameView();
 const node=box.querySelector('#nmi');
 if(!node)return box.innerHTML;
 node.insertAdjacentHTML('afterend',studioSelect('character-gender','Gender presentation',
  [['auto','Use generated profile'],['male','Masculine'],['female','Feminine'],['neutral','Neutral']])
  .replace('<select ','<select onchange="updateNameChoices()" ')+'<div id="name-choices"></div>');
 for(const button of box.querySelectorAll('[onclick^="setNm("]'))button.remove();
 const body=medicalEnsure().profile.body;
 box.querySelector('#medical-body')?.setAttribute('onchange','updateNameChoices()');
 box.querySelector('#name-choices').innerHTML=nameChoices(body);
 const suggested=suggestedFullName(body);
 node.setAttribute('value',suggested);node.dataset.suggested=suggested;
 return box.innerHTML;
};
const patchBirth=begin;
begin=function(){
 const presentation=document.getElementById('character-gender')?.value;
 if(['male','female','neutral'].includes(presentation))g.genderPresentation=presentation;
 return patchBirth();
};
function suggestedFullName(style){
 const names=PATCH_NAMES[style]||PATCH_NAMES.neutral;
 return names[GameArt.hash(g.name)%names.length]+' '+g.name.split(' ').at(-1);
}
function nameChoices(style){
 const names=PATCH_NAMES[style]||PATCH_NAMES.neutral,offset=GameArt.hash(g.name)%names.length;
 return Array.from({length:4},(_,i)=>names[(i+offset)%names.length])
  .map(name=>B(name,`setNm('${name}')`)).join('');
}
function updateNameChoices(){
 const style=document.getElementById('character-gender').value;
 const profile=document.getElementById('medical-body')?.value;
 const values=style==='auto'?(['male','female'].includes(profile)?profile:profile==='intersex'?'neutral':medicalEnsure().profile.body):style;
 document.getElementById('name-choices').innerHTML=nameChoices(values);
 const input=document.getElementById('nmi');
 if(input.value===g.name||input.dataset.suggested===input.value){
  input.value=suggestedFullName(values);
  input.dataset.suggested=input.value;
 }
 const hair=document.getElementById('looks-style');
 if(!hair)return;
 const preferred=values==='female'?[1,3,4,5,9,10,11,12]:values==='male'?[0,2,4,6,7,8,11,12]:[];
 const selected=hair.value;
 hair.replaceChildren(...[...APPEARANCE.style.keys()].sort((a,b)=>Number(preferred.includes(b))-Number(preferred.includes(a)))
  .map(i=>new Option(APPEARANCE.style[i][0],String(i),false,String(i)===selected)));
}
const patchDraw=draw;
draw=function(reset){
 if(scr==='game'&&g){
  const s=g.justice,p=s?.pending;
  if(p&&['booked','hearing','reschedule'].includes(p.kind)&&!s.cases.some(c=>c.id===p.id))s.pending=null;
 }
 const result=patchDraw(reset);
 const life=g;
 if(scr==='game'&&life?.hsQueue?.length&&!document.querySelector('.mo'))queueMicrotask(()=>{
  if(scr==='game'&&g===life&&g.hsQueue?.length&&!g.jail&&!g.hsPopup&&!document.querySelector('.mo')){
   g.hsPopup=g.hsQueue.shift();draw();
  }
 });
 return result;
};
function museumWingView(m,key,name,slots){
 const groups=['Mixed collection',...new Set(Object.keys(DIG_FINDS).map(museumDealerGroup))];
 const focus=m.wingThemes?.[key]||groups[0];
 const exhibits=museumItems(heritageState()).filter(item=>focus===groups[0]||museumDealerGroup(item.key)===focus).slice(0,slots);
 return '<p>'+name+' · '+slots+' spaces · Open</p><p>Featured objects: '+(exhibits.map(item=>uiEscape(item.name)).join(', ')||'No matching objects in the collection yet.')+'</p>'+
  studioSelect('wing-theme-'+key,'Exhibition focus for '+name,groups.map(group=>[group,group,group===(m.wingThemes?.[key]||groups[0])]))+
  B('Set exhibition focus',`museumSetWingTheme('${key}')`);
}
function museumSetWingTheme(key){
 const m=g.heritage?.museum,theme=document.getElementById('wing-theme-'+key)?.value;
 if(!m?.wings.includes(key)||g.jail||!theme||
  theme!=='Mixed collection'&&!Object.keys(DIG_FINDS).some(k=>museumDealerGroup(k)===theme))return;
 (m.wingThemes??={})[key]=theme;
 toast(MUSEUM_WINGS[key][0]+' now highlights '+theme.toLowerCase()+'.');
}
let ownedLandDetail=false;
function genOwnedPropertyOpen(page,id){
 ownedLandDetail=true;
 genPropertyOpen(page,id);
}
function athleteSkill(){
 return Math.max(g.sp?.[g.sport]||0,g.ath?.r||0,...[g.highSchool?.club,g.middle?.club,g.collegeTrack?.current?.club]
  .filter(club=>club?.kind==='sport').map(club=>club.performance||0));
}
