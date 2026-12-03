const PET_CONDITIONS={
 fleas:{name:'Flea infestation',species:['Dog','Cat'],sign:'keeps scratching and has irritated skin',cost:125,severity:15},
 ear:{name:'Ear infection',species:['Dog','Cat'],sign:'is shaking their head and scratching one ear',cost:220,severity:24},
 dental:{name:'Dental disease',species:['Dog','Cat','Horse'],sign:'is reluctant to chew their usual food',cost:520,severity:24},
 arthritis:{name:'Arthritis',species:['Dog','Cat','Horse'],sign:'seems stiff after getting up',cost:300,severity:22,chronic:true},
 respiratory:{name:'Respiratory infection',species:['Dog','Cat','Parrot','Horse'],sign:'has been breathing more noisily than usual',cost:410,severity:36},
 feather:{name:'Feather irritation',species:['Parrot'],sign:'is preening constantly and losing feathers',cost:200,severity:17},
 hoof:{name:'Hoof abscess',species:['Horse'],sign:'is favoring one hoof',cost:480,severity:32}
};
function petHealth(r){
 return r.petHealth??={score:90,condition:null,policy:null,checked:null,treated:null,lastAge:null};
}
function petForCare(id){return g.rel.find(r=>r.id===id&&r.alive&&r.role==='Pet');}
function petPremium(r){return pr(({Dog:260,Cat:190,Parrot:135,Horse:650})[r.kind]||240);}
function petQuote(s,base,covered=false){
 const cost=pr(base),policy=s.policy;
 if(!covered||!policy?.active||policy.starts>g.age||s.condition.excluded)return {cost,reimburse:0,deductible:0};
 const deductible=Math.min(cost,Math.max(0,pr(100)-policy.deductible));
 const reimburse=Math.min(Math.round((cost-deductible)*.75),Math.max(0,pr(4000)-policy.paid));
 return {cost,reimburse,deductible};
}
function petPay(s,quote){
 const net=quote.cost-quote.reimburse;
 if(g.cash<net)return false;
 g.cash-=net;LD('Veterinary care',-quote.cost);
 if(quote.reimburse){
  s.policy.paid+=quote.reimburse;
  LD('Pet insurance reimbursement',quote.reimburse);
 }
 if(s.policy?.active)s.policy.deductible+=quote.deductible;
 return true;
}
function petCare(id,action){
 const pet=petForCare(id);
 if(!pet||!g.alive||g.jail||!['enroll','cancel','exam','treat'].includes(action))return;
 const s=petHealth(pet),name=uiEscape(pet.n);
 if(action==='enroll'){
  if(s.policy?.active)return;
  const premium=petPremium(pet);
  if(g.cash<premium)return toast('The policy costs '+loc(premium)+'.');
  g.cash-=premium;LD('Pet insurance premiums',-premium);
  s.policy={active:true,starts:g.age+1,paid:0,deductible:0,enrolled:g.age};
  if(s.condition)s.condition.excluded=true;
  return A({},'You insured '+name+'. Coverage for new illnesses starts next year.');
 }
 if(action==='cancel'){
  if(!s.policy?.active)return;
  s.policy.active=false;
  return A({},'You ended '+name+'’s pet insurance without a premium refund.');
 }
 const condition=s.condition&&PET_CONDITIONS[s.condition.key];
 if(action==='exam'){
  if(s.checked===g.age&&(!condition||s.condition.diagnosed))return;
  const quote=petQuote(s,150,!!condition);
  if(!petPay(s,quote))return toast('You need '+loc(quote.cost-quote.reimburse)+' for the vet visit.');
  s.checked=g.age;
  if(condition)s.condition.diagnosed=true;
  else s.score=cl(s.score+5);
  return A({relId:id,relDelta:4,p:1},condition?'The vet diagnosed '+name+' with '+condition.name.toLowerCase()+'.':
   'The vet found no active illness during '+name+'’s exam.');
 }
 if(!condition||!s.condition.diagnosed||s.treated===g.age)return;
 const quote=petQuote(s,condition.cost,true);
 if(!petPay(s,quote))return toast('You need '+loc(quote.cost-quote.reimburse)+' for treatment.');
 s.treated=g.age;s.score=cl(s.score+32);
 if(!condition.chronic)s.condition=null;
 A({relId:id,relDelta:5,p:2},condition.chronic?name+' started this year’s care plan for '+condition.name.toLowerCase()+'.':
  name+' recovered after treatment for '+condition.name.toLowerCase()+'.');
}
function petPanel(r){
 const s=petHealth(r),c=s.condition&&PET_CONDITIONS[s.condition.key],policy=s.policy;
 const act=(label,key,disabled=false)=>B(label,`petCare('${r.id}','${key}')`,disabled);
 const exam=petQuote(s,150,!!c),treatment=c?petQuote(s,c.cost,true):null;
 const quote=amount=>loc(amount.cost-amount.reimburse)+(amount.reimburse?' after insurance':'');
 return studioSection('Pet health',Bar('Health',s.score,'#4FB39A')+
  (c?'<p>'+(s.condition.diagnosed?c.name+(c.chronic?' · ongoing care':''):uiEscape(r.n)+' '+c.sign)+'.</p>':'<p>No current symptoms.</p>')+
  act('Vet examination · '+quote(exam),'exam',s.checked===g.age&&(!c||s.condition.diagnosed))+
  (s.condition?.diagnosed?act(s.treated===g.age?'Treatment completed this year':'Treat '+c.name.toLowerCase()+' · '+quote(treatment),
   'treat',s.treated===g.age):'')+
  '<h3>Pet insurance</h3><p>'+loc(petPremium(r))+' per game year. Covers 75% of eligible illness costs after a '+loc(pr(100))+
  ' deductible, up to '+loc(pr(4000))+' in reimbursements per year. Checkups and illnesses already present at enrollment are excluded.</p>'+
  (policy?.active?'<p>'+(policy.starts>g.age?'Waiting until age '+policy.starts:'Coverage active · '+loc(policy.paid)+' reimbursed this year')+'.</p>'+
   act('Cancel pet insurance','cancel'):act('Enroll in pet insurance','enroll')));
}
function petHealthYear(r){
 const s=petHealth(r);
 if(s.lastAge===g.age)return;
 s.lastAge=g.age;
 const name=uiEscape(r.n),policy=s.policy;
 if(policy?.active){policy.paid=0;policy.deductible=0;}
 if(policy?.active&&g.age>policy.starts){
  const premium=petPremium(r);
  if(g.cash>=premium){g.cash-=premium;LD('Pet insurance premiums',-premium);}
  else{
   policy.active=false;L(name+'’s pet insurance lapsed because the premium was unpaid.');
   if(!g.jail)(g.stuffEventQueue??=[]).push({x:'The insurer ended '+name+'’s coverage after an unpaid premium.',c:[
    ['Review the policy',{petCareOpen:r.id},'You checked the renewal cost and coverage terms.'],
    ['Leave the pet uninsured',{},'Future care will be paid out of pocket.']
   ]});
  }
 }
 if(s.condition){
  const c=PET_CONDITIONS[s.condition.key];
  s.score=cl(s.score-(s.treated===g.age-1?5:c.severity));
  if(s.score<=0){
   petHealthDeath(r,c.name.toLowerCase());return;
  }
  if(s.treated!==g.age-1)L(name+' still needs veterinary care.');
 }else if(genRoll(g,'pet illness:'+r.id)<(r.age>8?28:17)){
  const likely=Object.keys(PET_CONDITIONS).filter(k=>PET_CONDITIONS[k].species.includes(r.kind)&&
   (k!=='arthritis'||r.age>=7));
  if(likely.length){
   const key=likely[genRoll(g,'pet diagnosis:'+r.id,likely.length)],c=PET_CONDITIONS[key];
   s.condition={key,diagnosed:false,excluded:false};
   s.score=cl(s.score-Math.floor(c.severity/2));
   L(name+' '+c.sign+'. A vet can examine them.');
   if(!g.jail)(g.stuffEventQueue??=[]).push({x:name+' '+c.sign+'.',c:[
    ['Open pet care',{petCareOpen:r.id},'You looked at the available veterinary care.'],['Wait and see',{},'The illness may worsen without care.']
   ]});
  }
 }else s.score=cl(s.score+8);
 const seniorAge=({Dog:12,Cat:15,Parrot:38,Horse:24})[r.kind]||12;
 if(r.age>=seniorAge&&genRoll(g,'pet aging:'+r.id)<Math.min(83,18+4*(r.age-seniorAge)))petHealthDeath(r,'old age');
}
function petHealthDeath(r,cause){
 r.alive=false;r.deceased=true;r.deathAge=r.age;r.deathAt=g.age;r.deathCause=cause;
 r.memory='You shared '+r.age+' years with '+r.n+'.';
 if(g.stuffEventQueue)g.stuffEventQueue=g.stuffEventQueue.filter(event=>!event.c.some(choice=>choice[1]?.petCareOpen===r.id));
 g.happy=cl(g.happy-5);
 L('Your pet '+uiEscape(r.n)+' passed away from '+cause+'.');
}
function petRebase(r,diff){
 if(!r.petHealth)return;
 const s=r.petHealth;
 for(const key of ['checked','treated','lastAge'])if(s[key]!=null)s[key]+=diff;
 if(s.policy)for(const key of ['starts','enrolled'])s.policy[key]+=diff;
}
