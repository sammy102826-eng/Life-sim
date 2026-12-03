const HEIRLOOM_DAY=24*60*60*1000;
const HEIRLOOM_CATALOG=[
 ['Boot from a retired trail guide',18,0,1950],['Tin of brass coat buttons',12,0,1950],
 ['Brass house key with a cloth tag',9,0,1950],['Hand-carved wooden whistle',22,0,1950],
 ['Faded railway luggage label',16,0,1950],['1953 county fair ribbon',30,0,1953],
 ['Diner sugar spoon with an engraved handle',24,0,1950],['Ceramic thimble painted with swallows',42,0,1950],
 ['1958 ferry ticket stub',38,0,1958],['Handwritten bread recipe book',46,0,1950],
 ['1962 summer camp patch',28,0,1962],['Canvas camera case with initials',39,0,1950],
 ['1975 concert ticket stub',70,0,1975],['1979 neighborhood festival cassette',35,0,1979],
 ['1986 arcade token on a keyring',32,0,1986],['1994 astronomy club badge',43,0,1994],
 ['2004 local film festival program',52,0,2004],['Single wool mitten with a stitched name',7,0,1950],
 ['Pocket compass from a fire lookout',210,1,1950],['1930s machinist’s micrometer',260,1,1950],
 ['Pocket watch with an enamel dial',580,1,1950],['1957 union hall poster',185,1,1957],
 ['Silver brooch shaped like a fern',320,1,1950],['1961 amateur radio logbook',225,1,1961],
 ['Hand-labeled glass negatives of a harbor',390,1,1950],['1974 club championship pennant',340,1,1974],
 ['1977 neighborhood cinema marquee letter',290,1,1977],['1982 touring band test pressing',680,1,1982],
 ['1989 handheld console in its original box',420,1,1989],['1999 independent game studio prototype disc',720,1,1999],
 ['1840s coastal survey notebook',4500,2,1950],['1910 enamel railway station clock',8300,2,1950],
 ['Art Deco watch with its original receipt',6300,2,1950],['1890s observatory star atlas',11200,2,1950],
 ['1972 World Series souvenir ball signed by a broadcaster',4200,2,1972],
 ['1976 championship ticket with a press credential',3750,2,1976],
 ['1985 glass sculpture from a closed studio',5400,2,1985],['1997 film festival jury watch',7800,2,1997],
 ['1888 hand-drawn city flood map',31000,3,1950],['Early marine chronometer in its fitted case',48500,3,1950],
 ['1931 silent cinema organ score and cue sheets',56000,3,1950],
 ['1969 lunar broadcast engineer’s annotated cue book',73000,3,1969],
 ['1972 World Series game ball with authenticated provenance',94000,3,1972],
 ['1980 handmade synthesizer workshop prototype',34000,3,1980]
];
const HEIRLOOM_TIERS=['Common','Uncommon','Rare','Exceptional'];
const HEIRLOOM_WEIGHTS=[71,23,5,1];
let heirloomDatabase,heirloomClock=null,heirloomTracker=false,heirloomSelected=null,heirloomRecipient=false,heirloomError=false;
let heirloomTickPending=false,heirloomCheckpoint=performance.now(),heirloomRevision=null;

function heirloomDB(){
 return heirloomDatabase??=new Promise((resolve,reject)=>{
  const request=indexedDB.open('born-to-run-heirlooms',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('progress');
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
}
function heirloomUpdateLedger(db,update){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('progress','readwrite'),store=tx.objectStore('progress'),request=store.get('ledger');
  let result;
  request.onsuccess=()=>{
   const ledger=request.result??{elapsed:0,due:0,revision:0,grants:[]};
   result=update(ledger);
   if(result.changed)store.put(ledger,'ledger');
   result.ledger=ledger;
  };
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(tx.error);
 });
}
function heirloomRoll(year){
 const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/2**32;
 let roll=random()*100;
 const tier=HEIRLOOM_WEIGHTS.findIndex(weight=>(roll-=weight)<0);
 const category=HEIRLOOM_CATALOG.map((entry,index)=>({entry,index})).filter(({entry})=>entry[2]===tier);
 const eligible=category.filter(({entry})=>entry[3]<=Math.max(1950,year));
 return eligible[Math.floor(random()*eligible.length)].index;
}
function heirloomCanGrant(){
 return g?.alive&&!g.jail&&scr==='game'&&g.generations?.id&&g.age>=0&&!g.event?.x?.startsWith('Your name is ');
}
function heirloomItems(life=g){return life.heirlooms??=[];}
async function heirloomTick(clock=performance.now()){
 if(heirloomTickPending)return;
 heirloomTickPending=true;
 const elapsed=Math.max(0,clock-heirloomCheckpoint),revision=heirloomRevision;
 heirloomCheckpoint=clock;
 try{
  const db=await heirloomDB(),life=heirloomCanGrant()?g:null;
  const result=await heirloomUpdateLedger(db,ledger=>{
   // Discard overlapping samples from another tab. Clock changes never enter the ledger.
   const advance=revision===ledger.revision&&ledger.elapsed<ledger.due&&elapsed>0;
   if(advance)ledger.elapsed=Math.min(ledger.due,ledger.elapsed+elapsed);
   let grant=null;
   if(life&&g===life&&heirloomCanGrant()&&ledger.elapsed>=ledger.due){
    const catalog=heirloomRoll(eraYear(life));
    grant={id:genIdentity().replace(/^life-/,'heirloom-'),life:life.generations.id,owner:life.name,catalog,
     value:pr(HEIRLOOM_CATALOG[catalog][1]),condition:72};
    ledger.grants.push(grant);
    ledger.due=ledger.elapsed+HEIRLOOM_DAY;
   }
   if(advance||grant)ledger.revision++;
   return {grant,changed:!!(advance||grant)};
  });
  const previous=heirloomClock;
  heirloomClock=result.ledger;heirloomRevision=heirloomClock.revision;
  let awarded=false;
  if(life&&g===life){
   const items=heirloomItems(),ids=new Set(items.map(item=>item.id));
   for(const {id,catalog,value,condition} of heirloomClock.grants.filter(grant=>grant.life===life.generations.id&&!ids.has(grant.id))){
    items.push({id,catalog,value,condition,status:'owned',received:g.age});
    L('You received an heirloom: '+HEIRLOOM_CATALOG[catalog][0]+'.');
    awarded=true;
   }
  }
  if(awarded&&g.ms['heirloom-found']==null){
   g.ms['heirloom-found']=g.age;
   L('Milestone: First heirloom.');
  }
  const inventory=tab==='Stuff'&&NV.S[1]==='heirlooms';
  const trackerChanged=heirloomTracker&&previous?.grants.length!==heirloomClock.grants.length;
  if(trackerChanged||awarded&&(tab==='Life'||inventory)&&!document.querySelector('.mo')||!previous&&inventory)draw();
  heirloomError=false;
 }catch{
  if(!heirloomError){
   heirloomError=true;
   if(heirloomTracker||NV.S[1]==='heirlooms')draw();
  }
 }finally{
  heirloomTickPending=false;
  heirloomRefreshClock();
 }
}
function heirloomTimeText(){
 if(heirloomError)return 'The browser could not open heirloom storage.';
 if(!heirloomClock)return 'Loading the heirloom clock…';
 const seconds=Math.ceil(Math.max(0,heirloomClock.due-heirloomClock.elapsed)/1000);
 if(!seconds)return 'An heirloom is ready to collect when you open a life.';
 return 'Next heirloom in '+[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function heirloomRefreshClock(){
 const label=document.getElementById('heirloom-countdown');
 if(label)label.textContent=heirloomTimeText();
}
function heirloomClockView(){
 return '<p id="heirloom-countdown">'+heirloomTimeText()+'</p><p class="d">The countdown runs while the game is open, including offline. It pauses when the game is closed.</p>';
}
function heirloomShowTracker(open){heirloomTracker=open;draw(1);if(open)heirloomTick();}
const heirloomSettings=setV;
setV=function(){
 if(!heirloomTracker||debugOpen)return heirloomSettings()+(!debugOpen?B('Heirloom tracker','heirloomShowTracker(true)'):'');
 const items=heirloomClock?.grants||[];
 return B('Back to Settings','heirloomShowTracker(false)')+'<h1>Heirloom tracker</h1>'+heirloomClockView()+
  '<p>'+new Set(items.map(x=>x.catalog)).size+' / '+HEIRLOOM_CATALOG.length+' discovered across all lives.</p>'+
  (items.slice().reverse().map(item=>{
   const [name,,tier]=HEIRLOOM_CATALOG[item.catalog];
   return '<article class="card"><h2>'+uiEscape(name)+'</h2><p>'+HEIRLOOM_TIERS[tier]+' · '+uiEscape(item.owner)+'</p></article>';
  }).join('')||'<p>No heirlooms collected yet.</p>');
};
function heirloomOpen(id=null){
 heirloomSelected=id;heirloomRecipient=false;draw(1);heirloomTick();
}
function heirloomView(){
 const item=heirloomItems().find(x=>x.id===heirloomSelected&&x.status==='owned');
 const back=B(item?'Back to heirlooms':'Back to My stuff',item?'heirloomOpen()':"cleanupRoute('Stuff',['Owned'])");
 const owned=heirloomItems().filter(x=>x.status==='owned');
 if(!item)return back+'<h2>Heirlooms</h2>'+heirloomClockView()+(owned.map(x=>
  inventoryIllustrated(uiEscape(HEIRLOOM_CATALOG[x.catalog][0])+' <small>'+loc(x.value)+'</small>',
   `heirloomOpen('${x.id}')`,'heirloom',HEIRLOOM_CATALOG[x.catalog][0])).join('')||'<p>This life has no heirlooms yet.</p>');
 const [name,,tier]=HEIRLOOM_CATALOG[item.catalog];
 const command=(label,action,disabled=false)=>B(label,`heirloomAct('${item.id}','${action}')`,disabled);
 return back+studioSection(name,GameArt.svg('heirloom',name,'hero')+'<p>'+HEIRLOOM_TIERS[tier]+' · Appraisal '+loc(item.value)+'</p>'+
  Bar('Condition',item.condition,'#4FB39A')+
  command('Clean gently','clean',item.cleaned===g.age||item.condition>=100)+
  command('Sell for '+loc(item.value),'sell')+
  B('Choose a gift recipient','heirloomRecipient=true;draw()',!g.rel.some(r=>r.alive&&r.role!=='Pet'))+
  (heirloomRecipient?g.rel.filter(r=>r.alive&&r.role!=='Pet').map(r=>B(uiEscape(r.n),
   `heirloomAct('${item.id}','gift','${r.id}')`)).join(''):'')+
  command('Throw away','discard'));
}
function heirloomAct(id,action,recipient){
 const item=heirloomItems().find(x=>x.id===id&&x.status==='owned');
 if(!item||g.jail||!g.alive||publicityBusy()||!['clean','sell','gift','discard'].includes(action))return;
 const name=HEIRLOOM_CATALOG[item.catalog][0];
 if(action==='clean'){
  if(item.cleaned===g.age||item.condition>=100)return;
  const improvement=Math.min(10,100-item.condition);
  item.cleaned=g.age;item.condition+=improvement;item.value+=Math.max(1,Math.round(item.value*improvement/130));
  return A({},'You cleaned your '+name+' and improved its condition.');
 }
 if(action==='discard'){
  g.event={x:'Throw away your '+name+'?',c:[['Throw it away',{heirloomDiscard:id},'You let the heirloom go.'],['Keep it',{},'']]};
  return draw();
 }
 if(action==='gift'){
  const person=g.rel.find(r=>r.id===recipient&&r.alive&&r.role!=='Pet');
  if(!person)return;
  item.status='gifted';heirloomSelected=null;
  return A({relId:person.id,relDelta:6,p:1},'You gave your '+name+' to '+uiEscape(person.n)+'.');
 }
 item.status='sold';heirloomSelected=null;g.cash+=item.value;LD('Heirloom sales',item.value);
 A({},'You sold your '+name+' for '+loc(item.value)+'.');
}
function heirloomYear(){
 for(const item of g.heirlooms||[]){
  if(item.status!=='owned'||item.appraised===g.age)continue;
  item.appraised=g.age;
  const change=genRoll(g,'heirloom:'+item.id,28)-13;
  const before=item.value;
  item.value=Math.max(1,Math.round(before*(1+change/100)));
  if(Math.abs(change)>=10&&Math.abs(item.value-before)>=30)
   L('The appraisal for your '+HEIRLOOM_CATALOG[item.catalog][0]+' '+(item.value>before?'rose':'fell')+' to '+loc(item.value)+'.');
 }
}
function heirloomAssets(){
 return (g.heirlooms||[]).filter(item=>item.status==='owned').map(item=>({id:item.id,n:HEIRLOOM_CATALOG[item.catalog][0],v:item.value}));
}
window.setInterval(()=>heirloomTick(),1000);
window.addEventListener('pagehide',()=>heirloomTick());
window.addEventListener('pageshow',event=>{if(event.persisted)heirloomCheckpoint=performance.now();});
document.addEventListener('visibilitychange',()=>heirloomTick());
