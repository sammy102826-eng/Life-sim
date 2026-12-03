const LICENSE_EXAMS={
 [DL]:[
  ['What do you do at a steady red light?',0,['Stop before the marked line','Sound your horn and keep going','Follow the vehicle in front without stopping']],
  ['The road is wet. How should you adjust your following distance?',1,['Leave less space','Leave more space','Keep the same distance in all conditions']],
  ['Before changing lanes, what should you check?',2,['The dashboard only','Your rear-view mirror only','Mirrors and blind spot, then signal and move when clear']],
  ['A school crossing guard signals you to stop. What should you do?',1,['Keep driving if the light is green','Stop and wait until they clear you to proceed','Drive around the guard slowly']],
  ['You feel too drowsy to concentrate. What is the safest choice?',0,['Pull over somewhere safe and rest','Turn up the radio and drive faster','Follow another vehicle closely']],
  ['An emergency vehicle approaches with lights and siren. What is the priority?',2,['Race to the next junction','Stop abruptly in an intersection','Yield safely and keep its path clear']]
 ],
 'Boat license':[
  ['When should you put on a properly fitted life jacket?',1,['Only after falling in','Before getting underway','Only when you see a patrol boat']],
  ['You see a swimmer close to your boat. What comes first?',2,['Pass at cruising speed','Sound the horn and maintain course','Slow down, keep clear, and avoid propeller contact']],
  ['What should you check before setting out?',0,['Weather, required equipment, and the route','Fuel only','Passenger seating only']],
  ['What should you do near a marked no-wake zone?',1,['Increase speed to pass quickly','Reduce speed so you produce minimal wake','Follow the nearest boat at its speed']],
  ['Your boat has a posted capacity. When does it apply?',0,['Every trip, including short trips','Only in deep water','Only on weekends']],
  ['A storm is developing ahead. What is the safer plan?',2,['Continue and hope it passes','Remove life jackets to move faster','Seek safe shelter or postpone the trip']]
 ],
 'Pilot license':[
  ['Who makes the final decision to cancel a flight for safety?',2,['The passengers','The aircraft owner','The pilot in command']],
  ['Before departure, what should you review?',0,['Weather, fuel, aircraft condition, and route','Only the arrival time','Only the runway length']],
  ['Conditions fall below your training or operating limits. What should you do?',1,['Continue because you filed a flight plan','Delay, divert, or stay on the ground as appropriate','Continue if passengers agree']],
  ['Why use a written checklist?',0,['To verify essential steps consistently','To replace preflight inspection','To avoid learning the aircraft']],
  ['A passenger asks to open a door during takeoff. What is your priority?',2,['Let them try the handle','Turn back immediately without checking surroundings','Maintain control of the aircraft and follow the applicable procedure']],
  ['Why plan a fuel reserve?',1,['To skip checks before departure','To allow for delays, diversions, or unexpected fuel use','To carry more luggage']]
 ]
};
const licenseNonExam=buyLic;
buyLic=function(index){
 const entry=LICS[index];
 if(!entry||!g?.alive||g.jail)return;
 const [name,base,age]=entry;
 if(!Object.hasOwn(LICENSE_EXAMS,name))return licenseNonExam(index);
 if(publicityBusy()||g.lic.includes(name)||g.age<age||g.cash<pr(base))return;
 if(name===DL&&(!g.lic.includes(PERMIT)||g.age<(g.permitAge||0)+1))
  return toast('You need to hold a driver’s permit for a year before the license test.');
 const pool=LICENSE_EXAMS[name].map((_,i)=>i);
 const questions=Array.from({length:3},()=>pool.splice(R(0,pool.length-1),1)[0]);
 g.licenseExam={name,questions,step:0,correct:0,token:uid(),age:g.age};
 const fee=pr(base);g.cash-=fee;LD('License exam fees',-fee);
 licenseAsk();draw(1);
};
function licenseAsk(){
 const exam=g.licenseExam;
 const [question,,answers]=LICENSE_EXAMS[exam.name][exam.questions[exam.step]];
 g.event={x:exam.name+' exam · Question '+(exam.step+1)+' of 3. '+question,
  c:answers.map((label,answer)=>[label,{licenseAnswer:{token:exam.token,step:exam.step,answer}},''])};
 g.event.c.push(['End exam',{licenseAnswer:{token:exam.token,step:exam.step,answer:-1}},'']);
}
function licenseAnswer(result){
 const exam=g.licenseExam;
 if(!exam||exam.token!==result.token||exam.age!==g.age||exam.step!==result.step||
  ![-1,0,1,2].includes(result.answer)||g.lic.includes(exam.name)||g.jail)return;
 if(result.answer===-1){
  g.licenseExam=null;
  g.result={t:'You ended the exam. The exam fee was used.',d:''};
  return;
 }
 if(result.answer===LICENSE_EXAMS[exam.name][exam.questions[exam.step]][1])exam.correct++;
 exam.step++;
 if(exam.step<3)return licenseAsk();
 g.licenseExam=null;
 const passed=exam.correct===3;
 if(passed)g.lic.push(exam.name);
 g.happy=cl(g.happy+(passed?3:-1));
 g.result={t:(passed?'You passed and earned your '+exam.name.toLowerCase()+'.':'You need 3 correct answers to pass. You can try again.')+
  ' Your score was '+exam.correct+'/3.',d:''};
 L(g.result.t);
}
const VAL_SPEECHES={
 gratitude:['Thank the people who helped','We arrived here with different stories. Thank you to everyone who helped us learn from one another.',{p:4,stress:-4}],
 resilience:['Speak about starting over','Every wrong answer gave us a chance to ask a better question. Take that habit with you wherever you go.',{p:3,s:2,pop:4,stress:4}],
 future:['Challenge the class to serve its community','The diploma opens a door. What we do for the people on the other side is up to us.',{p:3,pop:7,stress:7}]
};
function valedictorianQueue(school,report){
 if(school.valedictorian||school.gpa<3.75||report.yearGpa<3.75||school.years.length<4)return;
 school.valedictorian={speech:null,year:eraYear()+1};
 report.awards.push('Valedictorian');
 g.hsQueue.push({type:'event',data:{title:'Valedictorian speech',
  text:'Your record placed you at the top of the simulated graduating class. Choose an address for graduation.',
  choices:[...Object.entries(VAL_SPEECHES).map(([key,[label,text,fx]])=>({label,result:'You told your class: “'+text+'”',fx:{...fx,valedictorian:key},
   family:key==='gratitude'?6:0,peer:key==='future'?5:0})),
   {label:'Decline the speech',result:'You accepted the honor and let another graduate speak.',fx:{valedictorian:'declined',stress:-3}}]}});
}
function currentStress(){return g.stress??0;}
function stressYear(){
 if(g.age<7||g.stressUpdatedAge===g.age)return;
 g.stressUpdatedAge=g.age;
 const before=currentStress();
 const load=(g.job?11:0)+Math.min(g.pt.length,3)*4+(g.intern?4:0)+(g.study||g.collegeTrack?.current?7:0)+(g.office>=0?10:0);
 g.stress=cl(before+load-8,0,100);
 if(g.stress<72||g.jail||g.stressNotice!=null&&g.age-g.stressNotice<3)return;
 g.stressNotice=g.age;
 L('You noticed that prolonged stress was affecting your energy.');
 (g.stuffEventQueue??=[]).push({x:'It has been hard to switch off lately.',c:[
  ['Set aside time to rest',{stress:-19,p:2},'A regular break gave you some breathing room.'],
  ['Make a plan with a health professional',{stress:-12,stressCare:true},'You opened the health menu to look at support.'],
  ['Keep your current pace',{stress:7,h:-3},'Fatigue began to take a toll on your health.']
 ]});
}
const lifeCareEffect=E;
E=function(x){
 lifeCareEffect(x);
 if(!x)return;
 if(Number.isFinite(x.stress))g.stress=cl(currentStress()+x.stress,0,100);
 if(x.licenseAnswer)licenseAnswer(x.licenseAnswer);
 if(x.petCareOpen&&petForCare(x.petCareOpen)){tab='Rel';sel=x.petCareOpen;}
 if(x.stressCare){tab='Other';NV.O=['Health','Prevention'];}
 if(x.heirloomDiscard){
  const item=heirloomItems().find(y=>y.id===x.heirloomDiscard&&y.status==='owned');
  if(item){item.status='discarded';heirloomSelected=null;}
 }
 if(x.valedictorian&&g.highSchool?.valedictorian?.speech===null&&
  (Object.hasOwn(VAL_SPEECHES,x.valedictorian)||x.valedictorian==='declined'))g.highSchool.valedictorian.speech=x.valedictorian;
};
MS.push(['valedictorian','Valedictorian','You earned top honors at your high school graduation.','Education',()=>!!g.highSchool?.valedictorian,'journal'],
 ['heirloom-found','First heirloom','You added a family keepsake to your collection.','Collectibles',()=>!!g.heirlooms?.length,'journal'],
 ['pet-recovery','Animal care','You provided treatment for a sick pet.','Life events',()=>g.rel.some(r=>r.petHealth?.treated!=null),'journal']);
