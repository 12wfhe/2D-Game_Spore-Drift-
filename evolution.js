'use strict';

const forms={
  bacterium:{name:'Bacterium',color:'#68ffe0',hp:8,speed:262,gear:['beam','spray',null,null,'fin',null],
    passive:'Every third volley fires in a fan.',evolved:'Six rays split from your dash.'},
  fungus:{name:'Fungal Spore',color:'#ff89ca',hp:9,speed:220,gear:['venom','bomb',null,null,'heart',null],
    passive:'Defeated enemies bloom into acid.',evolved:'Blooms scatter homing spores.'},
  helminth:{name:'Helminth',color:'#ffbe68',hp:10,speed:235,gear:['blade','spray',null,null,'fin',null],
    passive:'Dash twice as hard and leave a cutting wake.',evolved:'Twin blades orbit your body.'},
  nanobot:{name:'Nanobot',color:'#9dbeff',hp:7,speed:253,gear:['beam','arc',null,null,'shell',null],
    passive:'Energy charges 50% faster.',evolved:'Surge launches a second lightning storm.'}
};
const recipes=[
  ['beam','spray','Solar lattice','Three pairs of golden beams cross the target.'],
  ['bomb','venom','Blight garden','Six acid blooms erupt around your target.'],
  ['blade','spray','Razor tide','Launch a wide fan of cutting crescents.'],
  ['arc','beam','Thunderhead','Branching lightning strikes up to six foes.'],
  ['bomb','spray','Shard nova','A rotating ring of 28 shards bursts outward.'],
  ['arc','spray','Fireflies','Release a swarm of electric seekers.'],
  ['beam','blade','Scissor rays','Sweep converging laser blades across a wide arc.'],
  ['beam','bomb','Sunfall','A focused beam ignites a shockwave on impact.'],
  ['beam','venom','Corrosive lens','A toxic ray lays down a path of acid.'],
  ['arc','bomb','Ball lightning','Spark a blast and shock nearby targets.'],
  ['arc','blade','Plasma halo','Cut nearby bullets and retaliate with lightning.'],
  ['arc','venom','Ion cloud','Electrify three pools beneath nearby enemies.'],
  ['blade','bomb','Shatter wheel','Crescents fly outward from the target.'],
  ['blade','venom','Briar ring','Clear bullets and root nearby enemies in acid.'],
  ['spray','venom','Toxic swarm','Launch homing darts that grow acid pools.']
].map(([a,b,name,info])=>({a,b,name,info}));
const rushRoute=[3,7,10,8,11];
const rushGear={
  bacterium:['beam','spray','arc','bomb','blade','venom'],
  fungus:['venom','bomb','spray','arc','beam','blade'],
  helminth:['blade','spray','arc','beam','bomb','venom'],
  nanobot:['beam','arc','spray','bomb','blade','venom']
};
function gateOpen(to) {
  if(!run.rush) return run.cleared.has(to) || run.gates.some(g=>g.to===to);
  return to===rushRoute[rushRoute.indexOf(run.room)+1];
}
function comboFor(a,b) {
  return recipes.find(recipe=>(recipe.a===a && recipe.b===b) || (recipe.b===a && recipe.a===b));
}
function chooseForm() {
  run=null;
  formMenu(false);
}
function evolveInto(id) {
  const missing=player.max-player.hp;
  player.form=id;
  syncBody();
  player.hp=Math.max(1,player.max-missing);
  refreshVitals();
  show('playing');
  tell(forms[id].name+' · '+forms[id].evolved,3);
  burst(player,forms[id].color,40);
  tone(330,1450,.56);
}
function formMenu(evolving,rush=false) {
  const modes='<div id="modes"><button id="journey" aria-pressed="'+!rush+'">Expedition</button><button id="rush" aria-pressed="'+rush+'">Boss rush</button></div>';
  const note=evolving?'Keep your parts and DNA. Choose a body for the rest of the run.':
    rush?'Five guardians in a row. Start evolved with three combos and a full Surge.':'Clear chambers, collect weapons and evolve after the first guardian.';
  dialog('forms',evolving?'Choose an evolution':'Choose a form',
    (evolving?'':modes)+'<p id="modeNote">'+note+'</p><div id="forms" data-rush="'+rush+'"></div>',
    evolving?[]:[['Back',home]]);
  if(!evolving) {
    $('journey').onclick=()=>formMenu(false,false);
    $('rush').onclick=()=>formMenu(false,true);
  }
  for(const [id,form] of Object.entries(forms)) {
    const combo=comboFor(...form.gear);
    const button=document.createElement('button');
    button.style.setProperty('--hue',form.color);
    button.innerHTML=`<canvas width="360" height="320" aria-hidden="true" id="form-${id}"></canvas>
      <b>${form.name}</b><small>${form.passive}</small>
      <span>${evolving?(id===player.form?'Keep & evolve':'Transform'):combo.name}</span>
      <small>${evolving?form.evolved:combo.info}</small>`;
    if(rush) {
      button.innerHTML=`<canvas width="360" height="320" aria-hidden="true" id="form-${id}"></canvas>
        <b>${form.name}</b><small>${form.evolved}</small>`+
        [0,2,4].map(i=>'<span class="rush">'+comboFor(...rushGear[id].slice(i,i+2)).name+'</span>').join('');
    }
    button.onclick=()=>evolving?evolveInto(id):startExpedition(id,rush);
    $('forms').append(button);
  }
  $('forms').firstElementChild.focus({preventScroll:true});
}

function drawForms(time) {
  for(const [id,form] of Object.entries(forms)) {
    const g=$('form-'+id).getContext('2d');
    g.clearRect(0,0,360,320);
    g.save();
    g.translate(180,147+5*Math.sin(time*2));
    flare(g,0,0,155,form.color+'34');
    for(let i=0;i<22;i++) {
      const t=time*.15+i*1.63;
      const orbit=76+60*Math.sin(i*3.2);
      oval(g,Math.cos(t)*orbit,Math.sin(t)*orbit,1.8,1.8,form.color+'80');
    }
    g.rotate(-Math.PI/2+.1*Math.sin(time*1.6));
    g.scale(1.93,1.93);
    organism(g,time,run?.expedition?player.slots:$('forms').dataset.rush==='true'?rushGear[id]:form.gear,id);
    g.restore();
  }
}

function polygon(g,points,fill,edge,weight=1) {
  g.beginPath();
  for(const [x,y] of points) g.lineTo(x,y);
  g.closePath();
  g.fillStyle=fill;
  g.fill();
  g.strokeStyle=edge;
  g.lineWidth=weight;
  g.stroke();
}
function drawFormBody(g,t,id) {
  const color=forms[id].color;
  const evolved=run?.expedition && player.evolved;
  g.save();
  if(id==='fungus'){
    for(let i=0;i<8;i++){
      g.rotate(TAU/8);
      const bend=Math.sin(t*3+i*1.9)*14;
      vein(g,'#972069',5,[16,0,34,bend,37,-bend,53,bend]);
      vein(g,'#ffb2eb',1,[16,0,34,bend,37,-bend,53,bend]);
      sphere(g,53,bend,evolved?5:3,color);
      oval(g,17,0,16,10,'#b53479','#ff8aaa',1);
      if(evolved) oval(g,24,0,7,3,'#fff2fc');
    }
    oval(g,0,0,23,23,'#43183c',color,2);
    for(let i=0;i<6;i++) {
      g.rotate(TAU/6);
      vein(g,'#ffa9e8',1,[0,0,8,2,14,-4,20,0]);
      sphere(g,16,0,3,'#ff5ad8');
    }
  } else if(id==='helminth'){
    for(let i=10;i>=0;i--){
      const size=15-i*1.09;
      const x=-i*6.4,y=Math.sin(t*5-i*.55)*i*1.42;
      oval(g,x,y,size*.92,size,'#492034',color,.8);
      oval(g,x+1,y,size*.66,size*.7,'#c55d30');
      sphere(g,x+1,y,2.6,'#ffd250');
    }
    for(const side of [-1,1]){
      g.save();
      g.scale(1,side);
      for(let j=0;j<3;j++){
        g.rotate(.53);
        const length=(evolved?67:52)+6*Math.sin(t*3+j);
        polygon(g,[[6,-5],[36,-3],[length,0],[34,4],[6,5]],'#7e2744','#ff9765');
        sphere(g,22,0,4,color);
      }
      g.restore();
    }
    oval(g,8,0,20,18,'#5d243a',color);
    oval(g,19,0,13,12,'#912646','#ffa95f',2);
  } else {
    for(const sign of [-1,1]) {
      g.save();
      g.scale(1,sign);
      for(let i=-1;i<=1;i++) {
        const x=i*18;
        const len=(evolved?58:45)+4*Math.cos(t*3+i);
        polygon(g,[[x-9,6],[x*1.7-5,24],[x*2,len],[x*1.7+6,25],[x+8,6]],'#273884',color);
        vein(g,'#78f4ff',1.4,[x,9,x,15,x*1.7,30,x*2,len]);
        sphere(g,x*1.7,24,4,evolved?'#fff16c':'#88d9ff');
      }
      g.restore();
    }
    polygon(g,[[40,0],[17,18],[-18,18],[-43,0],[-18,-18],[17,-18]],'#10183c','#c4faff',2);
    polygon(g,[[32,0],[0,13],[-32,0],[0,-13]],'#5260be','#c9fcff',1.6);
    for(let i=0;i<3;i++) trail(g,-30,6*i-6,43,9,t*6+i,color+'88',1.3);
  }
  g.restore();
}

function syncCombos() {
  const old=player.combos || [];
  player.combos=[];
  for(let i=0;i<6;i+=2) {
    const recipe=comboFor(player.slots[i],player.slots[i+1]);
    if(!recipe) continue;
    const existing=old.find(c=>c.row===i && c.name===recipe.name);
    player.combos.push(existing || {...recipe,row:i,timer:.4+i*.19});
  }
  $('triggers').replaceChildren();
  for(const combo of player.combos) {
    const link=document.createElement('div');
    link.textContent=combo.name;
    link.style.setProperty('--tone',parts[combo.a].color);
    combo.element=link;
    $('triggers').append(link);
  }
}
function canAssemble(recipe) {
  return [recipe.a,recipe.b].every(id=>player.bag[id] || player.slots.includes(id));
}
function assemble(recipe) {
  if(!canAssemble(recipe)) return;
  const rows=[0,2,4];
  const score=i=>player.slots.slice(i,i+2).reduce((s,id)=>s+(!id?2:id===recipe.a || id===recipe.b?3:0),0);
  const row=rows.sort((a,b)=>score(b)-score(a))[0];
  for(let i=row;i<row+2;i++) {
    stow(player.slots[i]);
    player.slots[i]=null;
  }
  for(const [n,id] of [recipe.a,recipe.b].entries()) {
    if(player.bag[id]) removePart(id);
    else removePart(player.slots.indexOf(id));
    player.slots[row+n]=id;
  }
  syncBody();
  tone(400,1350,.23);
  openEditor();
}
function openRecipes() {
  dialog('recipes','Combos',`<p>Link two weapons on the same row. Tap an available combo to fit it. Displaced parts return to your stash.</p><div id="recipes"></div>`,[['Back to editor',openEditor,'primary']]);
  const available=recipes.slice().sort((a,b)=>Number(canAssemble(b))-Number(canAssemble(a)));
  for(const pair of available) {
    const linked=player.combos.some(c=>c.name===pair.name);
    const button=document.createElement('button');
    button.innerHTML=`<b>${pair.name} ${linked?'✓':''}</b><span>${parts[pair.a].name} + ${parts[pair.b].name}</span><small>${pair.info}</small>`;
    button.disabled=linked || !canAssemble(pair);
    button.classList.toggle('linked',linked);
    button.onclick=()=>assemble(pair);
    $('recipes').append(button);
  }
}

const genes={
  fury:{name:'Sacrifice',text:'+25% damage, −1 max health.'},
  rush:{name:'Adrenaline',text:'Double fire rate at 3 health or less.',needs:'fury'},
  overload:{name:'Overload',text:'Combos recharge 40% faster.',needs:'rush'},
  armor:{name:'Fortify',text:'Raise max health by two.'},
  repair:{name:'Repair',text:'Heal two extra after combat.',needs:'armor'},
  shield:{name:'Deflector',text:'Orbit a free shield plate.',needs:'repair'},
  slip:{name:'Quickstep',text:'Dash recharges 40% faster.'},
  surge:{name:'Capacitor',text:'Charge Surge twice as fast.',needs:'slip'},
  echo:{name:'Echo',text:'Dashing triggers all linked combos.',needs:'surge'}
};
function hasGene(id) {
  return player.genes.has(id);
}
function refreshGenes() {
  $('genes').textContent='DNA · '+(player.dna-player.genes.size);
  $('genes').classList.toggle('earned',player.dna>player.genes.size);
}
function openPlasmids() {
  const free=player.dna-player.genes.size;
  dialog('plasmids','Plasmids',`<p><strong>${free} DNA available</strong> · Earn one per cleared chamber. Grow each branch from the top.</p>
    <div id="tree"></div>
    <p>${forms[player.form].name} · ${player.evolved?'Evolved':'Defeat the first guardian to evolve'}<br>${forms[player.form].evolved}</p>`,[
    ['Reassign',()=>{player.genes.clear();syncBody();refreshGenes();openPlasmids()}],
    ['Return to chamber',()=>show('playing'),'primary']]);
  for(const [id,gene] of Object.entries(genes)){
    const el=document.createElement('button');
    const active=hasGene(id);
    el.disabled=active || free===0 || (gene.needs && !hasGene(gene.needs));
    el.classList.toggle('linked',active);
    el.innerHTML=`<b>${gene.name} ${active?'✓':''}</b><small>${gene.text}</small>`;
    el.onclick=()=>{
      player.genes.add(id);
      syncBody();
      refreshGenes();
      tone(590,1300,.24);
      openPlasmids();
    };
    $('tree').append(el);
  }
}
$('genes').onclick=openPlasmids;

function radialVolley(at,n,type,speed,damage) {
  for(let i=0;i<n;i++) fireShot(at,TAU*i/n+run.time,speed,type,damage);
}
function strikeLine(a,b,color,amount) {
  beam(a,b,color,.33);
  for(const enemy of run.enemies) {
    if(segmentDistance(enemy,a,b)<enemy.r+8) expeditionHit(enemy,amount);
  }
}
function arcStorm(at,amount) {
  const close=run.enemies.filter(e=>distance(at,e)<470 && e.hp>0).slice(0,6);
  for(const e of close){
    bolt(at,e,'#bcfaff');
    expeditionHit(e,amount);
    for(let i=0;i<4;i++) bolt(e,plus(e,polar(i*TAU/4+rand(-.4,.4),rand(55,138))),'#a5cdff');
  }
}
function leaveAcid(at) {
  run.pools.push({x:at.x,y:at.y,r:63,life:1.55,hit:0});
}
function discharge(combo,target) {
  const angle=angleTo(player,target);
  const cyan='#6cfaff';
  const gold='#ffc253';
  const around=run.enemies.filter(e=>distance(e,target)<165);
  switch(combo.name) {
    case 'Solar lattice':
      for(const side of [-1,1]) {
        for(let i=-1;i<=1;i++) {
          const center=plus(target,polar(angle+Math.PI/2,i*39));
          const axis=angle+side*.47;
          strikeLine(plus(center,polar(axis,-365)),plus(center,polar(axis,365)),gold,2.4);
        }
      }
      break;
    case 'Blight garden':
      for(let i=0;i<6;i++) {
        const pos=plus(target,polar(i*TAU/6,70));
        leaveAcid(pos);
        addPulse(pos,'#abff53',70);
      }
      break;
    case 'Razor tide':
      for(let i=-3;i<=3;i++) fireShot(player,angle+i*.24,580,'blade',6);
      break;
    case 'Thunderhead':
      arcStorm(player,12);
      break;
    case 'Shard nova':
      radialVolley(player,28,'shard',480,4);
      break;
    case 'Fireflies':
      radialVolley(player,8,'seeker',330,2.4);
      break;
    case 'Scissor rays':
      for(let i=-3;i<=3;i++) strikeLine(player,plus(player,polar(angle+i*.21,510)),cyan,5);
      break;
    case 'Sunfall':
      strikeLine(player,target,gold,5);
      addPulse(target,'#ffb239',165);
      for(const e of around) expeditionHit(e,8);
      break;
    case 'Corrosive lens':
      strikeLine(player,plus(player,polar(angle,640)),'#bdff4a',6);
      for(let i=1;i<=6;i++) leaveAcid(plus(player,polar(angle,i*83)));
      break;
    case 'Ball lightning':
      arcStorm(target,8);
      addPulse(target,'#ff8745',165);
      for(const e of around) expeditionHit(e,5);
      break;
    case 'Plasma halo':
      shock(205,5);
      arcStorm(player,6);
      break;
    case 'Ion cloud':
      for(const e of around.slice(0,3)) {
        bolt(player,e,cyan);
        leaveAcid(e);
        expeditionHit(e,8);
      }
      break;
    case 'Shatter wheel':
      radialVolley(target,12,'blade',420,1.3);
      break;
    case 'Briar ring':
      shock(220,7);
      for(const e of around) {
        e.root=1;
        leaveAcid(e);
      }
      break;
    case 'Toxic swarm':
      radialVolley(player,5,'toxin',400,2);
      break;
  }
  tone(280+combo.row*65,1150,.18,.036,'triangle');
}
function chargeCombos(dt,target) {
  for(const combo of player.combos) {
    combo.timer-=dt*(hasGene('overload')?1.4:1);
    if(combo.timer<=0 && target) {
      discharge(combo,target);
      combo.timer=3.45;
      combo.flash=.46;
    }
    combo.flash=Math.max(0,(combo.flash || 0)-dt);
  }
}
function drawCombos() {
  for(const combo of player.combos) {
    combo.element.style.setProperty('--charge',clamp(100-100*combo.timer/3.45,0,100)+'%');
    combo.element.classList.toggle('fired',combo.flash>0);
  }
}
function afterDash() {
  const helminth=player.form==='helminth';
  shock(142,helminth?18:9);
  if(helminth) radialVolley(player,8,'blade',460,3);
  if(player.evolved && player.form==='bacterium') {
    for(let i=0;i<6;i++) strikeLine(player,plus(player,polar(player.angle+i*TAU/6,450)),'#62ffcb',6);
  }
  if(hasGene('echo')) for(const combo of player.combos) combo.timer=0;
}
function guideMissile(s,dt) {
  if(s.type!=='toxin' && s.type!=='seeker') return;
  const target=nearest(s,610);
  if(!target) return;
  const angle=angleTo(s,target);
  const speed=420;
  s.vx+=(Math.cos(angle)*speed-s.vx)*dt*6.5;
  s.vy+=(Math.sin(angle)*speed-s.vy)*dt*6.5;
}
