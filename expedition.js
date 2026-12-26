'use strict';

const chambers=[
  {name:'Skin',u:50,v:91,radius:490,color:'#ff8257',base:'#a84524',count:8,loot:'blade'},
  {name:'Capillary',u:16,v:74,radius:590,color:'#ff466d',base:'#891540',count:13,loot:'beam'},
  {name:'Gland',u:84,v:74,radius:550,color:'#e6ab55',base:'#724614',count:14,loot:'venom'},
  {name:'Lymph',u:50,v:64,radius:630,color:'#738bff',base:'#131365',boss:'jelly',loot:'arc'},
  {name:'Exchange',u:50,v:50,radius:410,color:'#ffb668',base:'#73401a',count:0},
  {name:'Marrow',u:16,v:51,radius:580,color:'#ff68c7',base:'#781647',count:23,loot:'bomb'},
  {name:'Spleen',u:84,v:51,radius:560,color:'#80ffd2',base:'#006658',count:21,loot:'heart'},
  {name:'Gut',u:50,v:36,radius:640,color:'#acff51',base:'#548500',boss:'scolex',loot:'fin'},
  {name:'Lung',u:50,v:22,radius:665,color:'#f390ff',base:'#71348d',boss:'worm',loot:'heart'},
  {name:'Stomach',u:16,v:29,radius:600,color:'#ffc444',base:'#825626',count:24,loot:'venom'},
  {name:'Liver',u:84,v:29,radius:610,color:'#a294ff',base:'#292078',boss:'giant',loot:'arc'},
  {name:'Heart',u:50,v:7,radius:650,color:'#ff244f',base:'#690919',boss:'heart'}
];
const links=[[0,1],[0,2],[1,3],[2,3],[3,4],[4,5],[4,6],[5,7],[6,7],[7,8],[7,9],[7,10],[9,8],[10,8],[8,11]];
const foes={
  mite:{r:17,hp:8,speed:102,color:'#ff678f'},
  ray:{r:22,hp:14,speed:86,color:'#ffa53c'},
  wisp:{r:14,hp:5,speed:178,color:'#ee8aff'},
  pod:{r:26,hp:22,speed:64,color:'#b7ff5f'},
  jelly:{r:48,hp:315,speed:94,color:'#ff6ed3',name:'Lantern Matriarch'},
  scolex:{r:50,hp:525,speed:126,color:'#d9559c',name:'Crown Leech'},
  worm:{r:39,hp:640,speed:176,color:'#4ff6ff',name:'Storm Serpent'},
  giant:{r:71,hp:510,speed:72,color:'#ffa3ef',name:'Giant Phagocyte'},
  heart:{r:62,hp:850,speed:84,color:'#ff385f',name:'Pulse Keeper'},
  splitter:{r:30,hp:21,speed:82,color:'#d4f6ff'},
  needle:{r:16,hp:9,speed:110,color:'#ffbc3d'},
  manta:{r:24,hp:17,speed:146,color:'#79dfff'},
  blossom:{r:26,hp:24,speed:81,color:'#72ffe7'},
  squid:{r:22,hp:19,speed:85,color:'#ff74ff'},
  shard:{r:11,hp:3,speed:176,color:'#f3fcff'}
};
const room=()=>chambers[run.room];
const camera=()=>({x:player.x*.84,y:player.y*.84});
const directionOf=(a,b)=>Math.atan2(b.v-a.v,b.u-a.u);
const polar=(a,r)=>({x:Math.cos(a)*r,y:Math.sin(a)*r});
const plus=(p,q)=>({x:p.x+q.x,y:p.y+q.y});
const healthColor=['#fa423e','#ff8b38','#ffd248','#afff62','#4bfba7'];

$('edit').onclick=openEditor;
$('atlas').onclick=openMap;
$('pulse').onclick=surge;
$('evade').onclick=dash;
$('interact').onclick=interact;
function tell(message,seconds=2.6) {
  $('news').textContent=message;
  run.notice=seconds;
}
function startExpedition(form='bacterium',rush=false) {
  unlockSound();
  ctx.imageSmoothingEnabled=true;
  player={x:0,y:0,r:18,form,hp:forms[form].hp,max:forms[form].hp,angle:-Math.PI/2,immune:1,dash:0,cooldown:0,charge:35,fire:0,
    genes:new Set(),dna:0,volleys:0,evolved:false,slots:[...forms[form].gear],bag:{blade:1,bomb:1},timers:Array(6).fill(0)};
  run={expedition:true,rush,room:0,time:0,cleared:new Set(),kills:0,score:0,bank:0};
  if(rush) Object.assign(player,{evolved:true,slots:[...rushGear[form]],charge:100,bag:{heart:1,fin:1,shell:1}});
  syncBody();
  player.hp=player.max;
  refreshVitals();
  refreshGenes();
  enterChamber(rush?rushRoute[0]:0);
}
function refreshVitals() {
  $('funds').textContent=run.bank+' cells';
  $('life').replaceChildren();
  for(let i=0;i<player.max;i++) {
    const cell=document.createElement('span');
    cell.style.background=i<player.hp?healthColor[Math.floor(i/player.max*5)]:'#252440';
    $('life').append(cell);
  }
  $('life').setAttribute('aria-label',player.hp+' / '+player.max+' health');
}
function enterChamber(index) {
  const origin=room();
  Object.assign(run,{room:index,enemies:[],shots:[],sparks:[],effects:[],drops:[],hazards:[],pools:[],mines:[],numbers:[],
    gates:[],rocks:[],spawnDelay:.18,elapsed:0,spawned:0,interact:null});
  const zone=room();
  run.offers=index===4 ? ['spray','venom','bomb','blade','shell','beam'].map((id,i)=>({
    ...polar(i*TAU/6,183),id
  })) : [];
  const arrived=origin!==zone;
  const clear=run.cleared.has(index);
  const entryAngle=arrived?directionOf(zone,origin):Math.PI/2;
  const startPos=polar(entryAngle,zone.radius*.44);
  Object.assign(player,startPos,{immune:1.55,dash:0,cooldown:0,angle:entryAngle+Math.PI});
  const route=run.rush?rushRoute.slice(1).map((next,i)=>[rushRoute[i],next]):links;
  for(const edge of route) {
    if(!edge.includes(index)) continue;
    const to=edge[0]===index?edge[1]:edge[0];
    if(run.rush && !gateOpen(to)) continue;
    const a=directionOf(zone,chambers[to]);
    run.gates.push({...polar(a,wallDistance(a)-54),a,to});
  }
  if(index!==4){
    for(let i=0;i<(index===0?2:4);i++){
      const a=i*TAU/4+rand(-.48,.48);
      const rock={...polar(a,zone.radius*rand(.38,.57)),r:rand(44,79)};
      if(distance(rock,player)>rock.r+85 && run.gates.every(g=>distance(g,rock)>rock.r+80)) run.rocks.push(rock);
    }
  }
  paintChamber();
  run.count=clear?0:zone.boss?1:zone.count;
  if(!clear && zone.boss) spawnMicrobe(zone.boss);
  if(run.rush) {
    const boss=run.enemies[0];
    boss.hp=boss.max=Math.ceil(boss.max*1.35);
    run.reinforce=.25;
    player.immune=2;
  }
  if(!clear && !zone.count && !zone.boss) run.cleared.add(index);
  $('guardian').hidden=!zone.boss || clear;
  $('guardian').firstElementChild.textContent=foes[zone.boss]?.name || '';
  $('mission').hidden=!$('guardian').hidden;
  $('region').textContent=zone.name;
  $('interact').hidden=true;
  if(run.rush) tell('Boss rush · '+(rushRoute.indexOf(index)+1)+' / 5 · '+zone.name,2);
  else if(!arrived) tell(forms[player.form].name+' · '+player.combos[0].name,3);
  else if(index===4) tell('Approach a part to inspect it',1.8);
  else tell(zone.name+'   ·   '+(clear?'Cleared':zone.boss?'Guardian':'Hunt'),1.8);
  show('playing');
  tone(170,710,.38,.055);
  updateObjective();
}
function updateObjective() {
  const open=run.cleared.has(run.room);
  const near=run.gates.find(g=>distance(g,player)<102);
  const previousAction=run.interact;
  run.interact=null;
  if(open) {
    const offer=run.offers.find(item=>distance(item,player)<76);
    if(run.rush) run.interact=run.gates[0];
    else if(near) run.interact=near;
    else if(offer) run.interact=offer;
    else if(run.room===4 || Math.hypot(player.x,player.y)<132) run.interact='shop';
    else run.interact='map';
  }
  const left=run.enemies.length+run.count-run.spawned;
  const message=open?(run.rush?'Ready for the next guardian':'Swim to a gate or choose on Map'):left+(left===1?' defender':' defenders');
  if($('objective').textContent!==message) $('objective').textContent=message;
  const action=run.interact;
  $('interact').hidden=!action;
  if(action?.id) {
    const item=parts[action.id];
    $('interact').disabled=run.bank<item.price;
    if(previousAction!==action)
      $('interact').innerHTML='Buy '+item.name+' · '+item.price+' cells<small>'+item.info+'</small>';
    return;
  }
  $('interact').disabled=false;
  if(previousAction===action) return;
  if(action) $('interact').textContent=action==='shop'?'Cell exchange':action==='map'?'Choose route':'Enter '+chambers[action.to].name;
}
function interact() {
  if(mode!=='playing' || !run.interact) return;
  if(run.interact.id) return buyPart(run.interact.id);
  if(run.interact==='map') openMap();
  else if(run.interact==='shop') openShop();
  else enterChamber(run.interact.to);
}
function spawnMicrobe(type) {
  const spec=foes[type];
  let at;
  for(let i=0;i<16;i++){
    const a=rand(0,TAU);
    at=polar(a,wallDistance(a)*rand(.55,.82));
    if(distance(player,at)>340 && run.rocks.every(r=>distance(at,r)>r.r+65)) break;
  }
  const e={...spec,...at,type,boss:!!spec.name,flash:0,fire:rand(.8,1.9),special:3.3,phase:rand(0,TAU),index:0};
  if(type==='worm' || type==='scolex'){
    const n=type==='worm'?24:10;
    e.segments=Array.from({length:n},(_,i)=>({...at,r:(type==='worm'?16:26)*(1-.68*i/n)}));
  }
  run.enemies.push(e);
  if(!spec.name) addPulse(e,spec.color,45);
  if(!spec.name && run.room>=5) {
    e.hp*=1.85;
    if(run.spawned%5===0) {
      e.elite=true;
      e.r*=1.24;
      e.hp*=1.6;
      e.volley=1.5;
    }
  }
  e.max=e.hp;
  if(run.spawned<run.count) run.spawned++;
}
function expeditionHit(e,amount) {
  if(e.hp<=0) return;
  amount*=hasGene('fury')?1.25:1;
  e.hp-=amount;
  e.flash=.095;
  e.recentDamage=(e.recentDamage || 0)+amount;
  player.charge=Math.min(100,player.charge+amount*.25*(player.form==='nanobot'?1.5:1)*(hasGene('surge')?2:1));
}
function injury() {
  if(player.immune>0) return;
  player.hp--;
  player.immune=1.23;
  run.shake=.22;
  burst(player,'#ff4979',22);
  refreshVitals();
  tone(190,44,.3,.085,'triangle');
}
function shock(radius,damage) {
  addPulse(player,'#74f9ff',radius,.47);
  for(const e of run.enemies) {
    if(distance(e,player)<radius+e.r) expeditionHit(e,damage);
  }
  run.shots=run.shots.filter(s=>!s.hostile || distance(s,player)>radius);
  burst(player,'#7bf4ff',32);
  tone(95,660,.35,.08,'triangle');
}
function surge() {
  if(mode!=='playing') return;
  if(player.charge<100) return tell('Hit enemies to charge Surge',1.5);
  player.charge=0;
  player.immune=1.35;
  shock(435,32);
  if(player.evolved && player.form==='nanobot') arcStorm(player,22);
  run.shake=.22;
  for(let i=0;i<20;i++) fireShot(player,TAU*i/20,510,'spray',3);
}
function fireShot(at,angle,speed,type,damage) {
  const v=polar(angle,speed);
  run.shots.push({x:at.x,y:at.y,vx:v.x,vy:v.y,type,damage,life:2.4,r:type==='bomb'?10:6,hostile:type==='red'});
}
function segmentDistance(p,a,b) {
  const x=b.x-a.x,y=b.y-a.y;
  const t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y || 1),0,1);
  return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);
}
function beam(a,b,color,life=.16) {
  run.effects.push({points:[[a.x,a.y],[b.x,b.y]],color,life,duration:life});
}
function bolt(a,b,color) {
  const points=[];
  for(let i=0;i<=12;i++) {
    const jitter=i===0 || i===12?0:12;
    points.push([a.x+(b.x-a.x)*i/12+rand(-jitter,jitter),a.y+(b.y-a.y)*i/12+rand(-jitter,jitter)]);
  }
  run.effects.push({points,color,life:.27,duration:.27});
}
function firePart(id,slot,angle,target) {
  const {x,y}=mount(slot);
  const origin=plus(player,polar(player.angle+Math.atan2(y,x),Math.hypot(x,y)));
  const color=parts[id].color;
  if(id==='beam' || id==='venom'){
    const end=plus(origin,polar(angle,680));
    beam(origin,end,color);
    for(const enemy of run.enemies) {
      if(segmentDistance(enemy,origin,end)>=enemy.r+5) continue;
      expeditionHit(enemy,3);
      if(id==='venom') run.pools.push({x:enemy.x,y:enemy.y,r:78,life:2.1,hit:0});
    }
    tone(950,300,.18,.018);
    return id==='beam' ? .6 : 1.15;
  }
  if(id==='arc') {
    const struck=new Set();
    let from=origin;
    for(let i=0;i<3;i++) {
      const victim=nearest(from,i===0?430:235,struck);
      if(!victim) break;
      struck.add(victim);
      bolt(from,victim,color);
      expeditionHit(victim,6);
      from=victim;
    }
    tone(1380,68,.22,.025,'triangle');
    return 1;
  }
  if(id==='blade'){
    const paired=player.slots[slot^1]===id;
    if(!paired && (!target || distance(player,target)>145)) return .07;
    if(paired) fireShot(origin,angle,620,'blade',5);
    run.effects.push({sweep:player.angle,x:player.x,y:player.y,color,life:.28,duration:.28});
    for(const enemy of run.enemies) {
      if(distance(enemy,player)<145+enemy.r) expeditionHit(enemy,9);
    }
    run.shots=run.shots.filter(s=>!s.hostile || distance(s,player)>145);
    tone(420,50,.25,.04,'triangle');
    return .66;
  }
  if(id==='bomb') {
    fireShot(origin,angle,490,id,7);
    return .91;
  }
  fireShot(origin,angle,770,id,2);
  return .28;
}
function nearest(origin,limit,skip) {
  let target=null;
  for(const enemy of run.enemies) {
    if(enemy.hp<=0 || skip?.has(enemy)) continue;
    const d=distance(origin,enemy);
    if(d<limit) {
      target=enemy;
      limit=d;
    }
  }
  return target;
}
function swim(dt) {
  const move=input('move'),aim=input('aim');
  player.immune-=dt;
  player.cooldown=Math.max(0,player.cooldown-dt);
  if(player.dash>0) {
    const speed=polar(player.dashAngle,1120*dt);
    player.x+=speed.x;
    player.y+=speed.y;
    player.dash-=dt;
    burst(player,'#74efff',2);
    if(player.dash<=0) afterDash();
  } else if(move) {
    player.x+=move.x*dt*player.speed;
    player.y+=move.y*dt*player.speed;
  }
  confine(player);
  const target=nearest(player,430);
  let angle=player.angle;
  if(aim) angle=Math.atan2(aim.y,aim.x);
  else if(mouse.held) angle=angleTo(player,plus(camera(),{x:mouse.x-width/2,y:mouse.y-height/2}));
  else if(target) angle=angleTo(player,target);
  else if(move) angle=Math.atan2(move.y,move.x);
  const delta=angle-player.angle;
  player.angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*22);
  const attackDt=dt*(hasGene('rush') && player.hp<=3 ? 2 : 1);
  player.fire-=attackDt;
  chargeCombos(dt,target);
  const shooting=(aim || mouse.held || target) && player.dash<=0;
  if(shooting && player.fire<=0) {
    fireShot(player,angle,765,'core',1.5);
    player.volleys++;
    if(player.form==='bacterium' && player.volleys%3===0) {
      for(const side of [-1,1]) fireShot(player,angle+side*.22,760,'core',2);
    }
    player.fire=.31;
    tone(680,210,.085,.023);
  }
  for(const [i,id] of player.slots.entries()) {
    if(!id || ['shell','fin','heart'].includes(id)) continue;
    player.timers[i]-=attackDt;
    if(shooting && player.timers[i]<=0) {
      const paired=player.slots[i^1]===id;
      player.timers[i]=firePart(id,i,angle,target)*(paired ? .8 : 1);
    }
  }
}

function followSpine(e) {
  let prev=e;
  for(const seg of e.segments) {
    const gap=distance(seg,prev);
    const length=(prev.r+seg.r)*.76;
    if(gap>length){
      seg.x=prev.x+(seg.x-prev.x)*length/gap;
      seg.y=prev.y+(seg.y-prev.y)*length/gap;
    }
    prev=seg;
  }
}
function enemyBurst(e,angle,count,spacing,speed) {
  for(let i=0;i<count;i++) fireShot(e,angle+(i-(count-1)/2)*spacing,speed,'red',1);
}
function warn(a,b,type) {
  run.hazards.push({a:{x:a.x,y:a.y},b,life:1.04,type,fired:false});
}
function guardianAttack(e,angle) {
  if(e.type==='heart' || e.type==='giant') return organAttack(e,angle);
  const injured=e.hp<e.max*.5;
  if(e.fire<=0){
    if(e.type==='jelly') {
      enemyBurst(e,angle,injured?7:5,.21,190);
      e.fire=1.65;
    } else if(e.type==='scolex'){
      const count=injured?17:13;
      enemyBurst(e,e.index*.32,count,TAU/count,154);
      e.fire=1.16;
    } else {
      enemyBurst(e,angle,5,.28,230);
      e.fire=1.3;
    }
    e.index++;
  }
  if(e.special>0) return;
  if(e.type==='jelly') {
    for(let i=-1;i<=1;i++) warn(e,plus(e,polar(angle+.42*i,780)),'laser');
    if(run.enemies.length<6) {
      spawnMicrobe('wisp');
      spawnMicrobe('wisp');
    }
    e.special=4.5;
  } else if(e.type==='scolex') {
    e.lock=angle;
    e.rush=1.32;
    warn(e,plus(e,polar(angle,390)),'rush');
    e.special=4.1;
  } else {
    for(let i=0;i<(injured?3:2);i++) {
      const dir=angle+Math.PI*i/3;
      warn(plus(player,polar(dir,-660)),plus(player,polar(dir,660)),'storm');
    }
    e.special=3.35;
  }
}
function swimEnemy(e,dt) {
  if(e.elite) {
    e.volley-=dt;
    if(e.volley<=0) {
      enemyBurst(e,run.time,10,TAU/10,165);
      e.volley=3.1;
    }
  }
  e.fire-=dt;
  e.special-=dt;
  e.flash-=dt;
  const angle=angleTo(e,player);
  const gap=distance(e,player);
  const ranged=['ray','jelly','pod','squid','blossom','giant','heart'].includes(e.type);
  let dir=angle+Math.sin(run.time*3+e.phase)*(e.type==='worm' ? .94 : .28);
  if(ranged && gap<260) dir=angle+1.73;
  let speed=e.speed;
  if(e.type==='manta') dir=angle+Math.sin(run.time*4+e.phase)*.98;
  if(e.type==='needle' && e.special<.8) speed=0;
  if(e.type==='blossom') dir=angle+1.32*Math.sin(run.time+e.phase);
  if(e.rush>0) {
    e.rush-=dt;
    speed=e.rush>.53?0:730;
    dir=e.lock;
  }
  for(const rock of run.rocks) {
    if(distance(rock,e)>rock.r+e.r+45 || e.rush>0) continue;
    const turn=angleTo(e,rock)-dir;
    if(Math.cos(turn)>.3) dir+=Math.sin(turn)>0?-1.26:1.26;
  }
  if(e.root>0) {e.root-=dt;speed=0}
  e.x+=Math.cos(dir)*speed*dt;
  e.y+=Math.sin(dir)*speed*dt;
  confine(e);
  if(player.evolved && player.form==='helminth'){
    e.cutTimer=(e.cutTimer || 0)-dt;
    for(let i=0;i<2 && e.cutTimer<=0;i++) {
      if(distance(plus(player,polar(run.time*5+i*Math.PI,90)),e)<e.r+24){
        expeditionHit(e,5);
        e.cutTimer=.24;
      }
    }
  }
  if(e.segments) followSpine(e);
  if(e.boss) guardianAttack(e,angle);
  else if(['blossom','squid','needle','manta'].includes(e.type)) specialAttack(e,angle);
  else if(e.type==='pod' && e.fire<=0) {
    run.pools.push({x:player.x,y:player.y,r:90,life:3.3,hostile:true});
    e.fire=3.4;
  } else if(ranged && e.fire<=0) {
    enemyBurst(e,angle,3,.18,204);
    e.fire=2.35;
  }
  if(distance(e,player)<e.r+player.r || e.segments?.some(s=>distance(s,player)<s.r+player.r)) injury();
}
function updateHazards(dt) {
  for(const pool of run.pools) {
    pool.life-=dt;
    if(pool.hostile) {
      if(pool.life<2.45 && distance(pool,player)<pool.r) injury();
    } else {
      pool.hit-=dt;
      if(pool.hit<=0) {
        for(const e of run.enemies) if(distance(e,pool)<pool.r+e.r) expeditionHit(e,2);
        pool.hit=.38;
      }
    }
  }
  run.pools=run.pools.filter(p=>p.life>0);
  for(const hazard of run.hazards) {
    hazard.life-=dt;
    if(hazard.fired || hazard.life>.25) continue;
    hazard.fired=true;
    const {a,b,type}=hazard;
    if(type==='rush') continue;
    if(type==='storm') bolt(a,b,'#c7fcff');
    else beam(a,b,'#ff497d',.3);
    if(segmentDistance(player,a,b)<27) injury();
    tone(70,490,.21,.08,'triangle');
  }
  run.hazards=run.hazards.filter(h=>h.life>0);
}
function advanceShots(dt) {
  for(const shot of run.shots) {
    guideMissile(shot,dt);
    shot.x+=shot.vx*dt;
    shot.y+=shot.vy*dt;
    shot.life-=dt;
    if(Math.hypot(shot.x,shot.y)>wallDistance(Math.atan2(shot.y,shot.x))) shot.life=0;
    if(run.rocks.some(rock=>distance(rock,shot)<rock.r)) shot.life=0;
    if(shot.life<=0) continue;
    if(shot.hostile) {
      for(let i=0;i<player.orbit;i++) {
        if(distance(satellite(i),shot)<23) shot.life=0;
      }
      if(shot.life>0 && distance(player,shot)<player.r+shot.r) {
        shot.life=0;
        injury();
      }
    } else {
      for(const enemy of run.enemies) {
        if(enemy.hp<=0) continue;
        if(distance(shot,enemy)>shot.r+enemy.r && !enemy.segments?.some(seg=>distance(seg,shot)<seg.r+shot.r)) continue;
        expeditionHit(enemy,shot.damage);
        if(shot.type==='toxin') leaveAcid(shot);
        burst(shot,'#98fff4',4);
        shot.life=0;
        if(shot.type==='bomb') {
          addPulse(shot,parts.bomb.color,125);
          for(const other of run.enemies) if(other!==enemy && distance(shot,other)<125+other.r) expeditionHit(other,7);
        }
        break;
      }
    }
  }
  run.shots=run.shots.filter(s=>s.life>0);
}
function reap(dt) {
  const split=[];
  for(const e of run.enemies) {
    if(e.recentDamage && (run.time>=(e.nextNumber || 0) || e.hp<=0)) {
      run.numbers.push({x:e.x+rand(-14,14),y:e.y-e.r,life:.53,value:Math.round(e.recentDamage)});
      e.nextNumber=run.time+.16;
      e.recentDamage=0;
    }
    if(e.boss) $('guardian').lastElementChild.style.backgroundSize=Math.max(0,100*e.hp/e.max)+'% 100%';
    if(e.hp>0) continue;
    if(e.type==='splitter') split.push(e);
    if(player.form==='fungus') {
      leaveAcid(e);
      if(player.evolved) radialVolley(e,4,'seeker',310,2);
    }
    run.score+=e.boss?1500:125;
    run.kills++;
    const amount=e.boss?14:e.elite?4:rand(0,1)<.25?2:1;
    run.drops.push({x:e.x,y:e.y,amount});
    burst(e,e.color,e.boss?55:15);
    if(e.boss) {
      $('guardian').hidden=true;
      $('mission').hidden=false;
      for(const link of e.segments || []) burst(link,e.color,6);
      run.shake=.34;
      run.hazards.length=0;
      run.shots.length=0;
    }
    tone(340,67,.16,.035,'triangle');
  }
  run.enemies=run.enemies.filter(e=>e.hp>0);
  for(const body of split) hatch(body);
  const clear=run.enemies.length===0 && run.spawned>=run.count;
  if(clear) {
    run.shots.length=0;
    run.pools.length=0;
    run.mines.length=0;
    run.hazards.length=0;
  }
  run.drops=run.drops.filter(drop=>{
    const d=distance(drop,player);
    if(d<34) {
      run.bank+=drop.amount;
      player.charge=Math.min(100,player.charge+3);
      refreshVitals();
      tone(900,1560,.09,.024);
      return false;
    }
    if(d<192 || clear){
      const step=Math.min(1,dt*(clear?1100:585)/d);
      drop.x+=(player.x-drop.x)*step;
      drop.y+=(player.y-drop.y)*step;
    }
    return true;
  });
  if(!clear || run.drops.length || run.cleared.has(run.room)) return;
  run.cleared.add(run.room);
  if(run.room===11) return endExpedition(true);
  player.dna=Math.min(Object.keys(genes).length,player.dna+1);
  refreshGenes();
  if(run.room===3 && !run.rush) {
    player.evolved=true;
    syncBody();
  }
  player.hp=Math.min(player.max,player.hp+2+countPart('heart')+(hasGene('repair')?2:0));
  const loot=room().loot;
  if(loot) stow(loot);
  refreshVitals();
  tell(parts[loot].name+' found · '+player.dna+' DNA total',3);
  tone(400,1370,.51,.055);
  if(run.room===3 && !run.rush) formMenu(true);
}
function endExpedition(won) {
  if(run.score>best) {
    best=run.score;
    $('best').textContent=best.toLocaleString();
    try {localStorage.setItem('drift.best',String(best))} catch {}
  }
  const guardians=chambers.filter((c,n)=>c.boss && run.cleared.has(n)).length;
  dialog('ended',won?(run.rush?'Boss rush complete':'Host conquered'):'Cell lost',`
    <p><strong>${run.score.toLocaleString()} points</strong> · ${run.kills} defeated</p>
    <p>${guardians} / 5 guardians · ${run.rush?Math.floor(run.time)+' seconds':run.cleared.size+' / '+chambers.length+' chambers'}</p>
    <p>${player.slots.filter(Boolean).map(id=>parts[id].name).join(' · ') || 'Core only'}</p>`,
    [[run.rush?'Retry boss rush':'New expedition',run.rush?()=>startExpedition(player.form,true):chooseForm,'primary'],['Main menu',home]]);
  tone(won?450:260,won?1480:52,.7,.08,'triangle');
}
function updateExpedition(dt) {
  run.time+=dt;
  run.elapsed+=dt;
  run.notice-=dt;
  if(run.notice<=0 && $('news').textContent) $('news').textContent='';
  run.shake=Math.max(0,(run.shake || 0)-dt);
  run.spawnDelay-=dt;
  if(run.rush && run.enemies.some(e=>e.boss)) {
    run.reinforce-=dt;
    if(run.reinforce<=0) {
      const pack=['manta','blossom','splitter','squid','needle','ray','wisp','pod','mite'];
      const wave=Math.floor(run.elapsed/6);
      for(let i=0;i<4 && run.enemies.length<9;i++) spawnMicrobe(pack[(run.room+wave*4+i)%pack.length]);
      run.reinforce=6;
    }
  }
  if(run.spawned<run.count && run.spawnDelay<=0) {
    const group=Math.min(run.count-run.spawned,3+Math.floor(run.room/3));
    for(let i=0;i<group;i++) {
      spawnMicrobe(defenderFor(run.room,run.spawned));
    }
    run.spawnDelay=run.room>=5?1.8:2.25;
  }
  swim(dt);
  for(const enemy of run.enemies) if(enemy.hp>0) swimEnemy(enemy,dt);
  updateHazards(dt);
  tickMines(dt);
  advanceShots(dt);
  if(player.hp<=0) return endExpedition(false);
  reap(dt);
  for(const p of run.sparks) {
    p.x+=p.vx*dt;
    p.y+=p.vy*dt;
    p.life-=dt;
  }
  for(const fx of run.effects) fx.life-=dt;
  run.effects=run.effects.filter(s=>s.life>0);
  run.sparks=run.sparks.filter(s=>s.life>0);
  if(mode!=='playing') return;
  updateObjective();
  if(run.interact?.to!==undefined && distance(player,run.interact)<42) enterChamber(run.interact.to);
}

function drawNavigation() {
  const g=$('radar').getContext('2d');
  g.clearRect(0,0,160,124);
  g.save();
  g.translate(80,62);
  const scale=53/room().radius;
  g.scale(scale,scale);
  g.beginPath();
  for(let i=0;i<80;i++) {
    const a=TAU*i/80;
    const pos=polar(a,wallDistance(a));
    g.lineTo(pos.x,pos.y);
  }
  g.closePath();
  g.fillStyle=room().color+'55';
  g.fill();
  g.strokeStyle=room().color;
  g.lineWidth=10;
  g.stroke();
  for(const rock of run.rocks) oval(g,rock.x,rock.y,rock.r,rock.r,'#100d22');
  for(const gate of run.gates) oval(g,gate.x,gate.y,34,34,run.cleared.has(run.room)?'#8bffd9':'#9092ab');
  for(const enemy of run.enemies) oval(g,enemy.x,enemy.y,25,25,'#ff4968');
  oval(g,player.x,player.y,39,39,'#ffffff','#6fffea',13);
  g.restore();

  const portrait=$('portrait').getContext('2d');
  portrait.clearRect(0,0,94,116);
  portrait.save();
  portrait.translate(47,54);
  portrait.rotate(-Math.PI/2);
  portrait.scale(.78,.78);
  organism(portrait,run.time,player.slots);
  portrait.restore();

  const dna=$('genome').firstElementChild.getContext('2d');
  dna.clearRect(0,0,180,28);
  for(let i=0;i<60;i++) {
    const offset=Math.sin(i*.22+run.time*2)*9;
    dna.fillStyle=i/60<player.charge/100?'#6defff':'#73749c';
    dna.fillRect(i*3,13-offset,3,3);
    dna.fillRect(i*3,13+offset,3,3);
    if(i%2===0) dna.fillRect(i*3,14-offset,1,2*offset);
  }
  $('pulse').style.setProperty('--ready',player.charge+'%');
  $('evade').style.setProperty('--ready',100*(1-player.cooldown/player.delay)+'%');
}
function drawGates() {
  const open=run.cleared.has(run.room);
  for(const gate of run.gates) {
    const color=open?'#92ffe4':'#c998ac';
    ctx.save();
    ctx.translate(gate.x,gate.y);
    ctx.rotate(gate.a);
    flare(ctx,0,0,88,color+(open?'95':'22'));
    oval(ctx,0,0,30,57,'#09162bc0',color,3);
    for(let i=0;i<9;i++){
      const y=i*10-40;
      const x=Math.cos(run.time*2+i*.45)*18;
      ctx.fillStyle=color;
      ctx.fillRect(-x,y,2*x,1.3);
      oval(ctx,x,y,2.5,2.5,color);
      oval(ctx,-x,y,2.5,2.5,color);
    }
    ctx.restore();
    if(open) {
      const pos=plus(gate,polar(gate.a,-98));
      ctx.fillStyle='#060b1dcc';
      ctx.fillRect(pos.x-65,pos.y-16,130,32);
      ctx.fillStyle=color;
      ctx.font='bold 17px system-ui';
      ctx.textAlign='center';
      ctx.fillText(chambers[gate.to].name,pos.x,pos.y+6);
    }
  }
  if(open && !run.rush) {
    for(const item of run.offers) {
      const part=parts[item.id];
      flare(ctx,item.x,item.y,52,part.color+'80');
      oval(ctx,item.x,item.y,26,26,'#101129',part.color,2);
      ctx.textAlign='center';
      ctx.font='25px system-ui';
      ctx.fillStyle=part.color;
      ctx.fillText(part.symbol,item.x,item.y+8);
      ctx.font='bold 15px system-ui';
      ctx.fillStyle='#fff9ea';
      ctx.fillText(part.name+' · '+part.price,item.x,item.y+48);
    }
    flare(ctx,0,0,86,'#ffbd5799');
    for(let i=0;i<5;i++){
      const p=polar(TAU*i/5+run.time*.55,34);
      sphere(ctx,p.x,p.y,11,Object.values(parts)[i].color);
    }
    sphere(ctx,0,0,19,'#ffca66');
    ctx.textAlign='center';
    ctx.font='bold 17px system-ui';
    ctx.fillStyle='#ffedbd';
    ctx.fillText('Exchange',0,72);
  }
}
function drawThreats() {
  drawMines();
  for(const p of run.pools) {
    const color=p.hostile?'#ff7339':'#baff37';
    const armed=!p.hostile || p.life<2.45;
    oval(ctx,p.x,p.y,p.r,p.r,color+(armed?'55':'17'),color,2);
    if(armed) {
      for(let i=0;i<11;i++) {
        const pt=plus(p,polar(i*2.4,p.r*Math.sqrt(i/13)));
        flare(ctx,pt.x,pt.y,18+6*Math.cos(run.time*5+i),color+'bb');
      }
    }
  }
  for(const h of run.hazards) {
    if(h.fired) continue;
    const color=h.type==='storm'?'#75faff':'#ff626a';
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(h.a.x,h.a.y);
    ctx.lineTo(h.b.x,h.b.y);
    ctx.strokeStyle=color+'3a';
    ctx.lineWidth=h.type==='rush'?78:30;
    ctx.stroke();
    ctx.setLineDash([12,6]);
    ctx.strokeStyle=color;
    ctx.lineWidth=3;
    ctx.stroke();
    ctx.restore();
  }
  for(const e of run.enemies) {
    if(e.elite) {
      const radius=e.r+10+Math.max(0,1-e.volley)*18;
      ring(e.x,e.y,radius,'#ffc44faa');
      for(let i=0;i<10;i++) {
        const p=plus(e,polar(i*TAU/10+run.time,radius));
        oval(ctx,p.x,p.y,e.volley<.6?4:2,3,'#ffde84');
      }
    }
    drawMicrobe(e,run.time);
  }
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(const s of run.shots) {
    if(s.type==='blade') {
      ctx.save();
      ctx.translate(s.x,s.y);
      ctx.rotate(Math.atan2(s.vy,s.vx));
      vein(ctx,'#57dfff',9,[-28,-35,19,-18,19,18,-28,35]);
      vein(ctx,'#cfffff',3,[-28,-35,19,-18,19,18,-28,35]);
      ctx.restore();
      continue;
    }
    const color=s.hostile?'#ff3e24':parts[s.type]?.color || missileColors[s.type] || '#48ffaf';
    ctx.strokeStyle=color+'77';
    ctx.lineWidth=s.r;
    ctx.beginPath();
    ctx.moveTo(s.x,s.y);
    ctx.lineTo(s.x-s.vx*.028,s.y-s.vy*.028);
    ctx.stroke();
    flare(ctx,s.x,s.y,s.r*2.6,color+'bc');
    sphere(ctx,s.x,s.y,s.r,color);
  }
  ctx.restore();
}
function drawExpedition() {
  const cam=camera();
  const t=run.time;
  ctx.save();
  ctx.fillStyle='#09071b';
  ctx.fillRect(0,0,width,height);
  const shake=run.shake || 0;
  ctx.translate(width/2-cam.x+rand(-14,14)*shake,height/2-cam.y+rand(-14,14)*shake);
  ctx.drawImage(run.backdrop,-960,-960);
  for(let i=0;i<85;i++) {
    const x=Math.sin(i*3.13)*680+Math.sin(t+i)*10;
    const y=700-(i*452.87+t*(6+i%10))%1400;
    oval(ctx,x,y,1.8,1.8,room().color+'99');
  }
  drawGates();
  for(const drop of run.drops) {
    flare(ctx,drop.x,drop.y,20,'#77caffaf');
    sphere(ctx,drop.x,drop.y,8,'#49d6ff');
    oval(ctx,drop.x,drop.y,3,3,'#fd4569');
  }
  drawThreats();
  drawEffects(ctx);
  drawDamage();
  for(const p of run.sparks) {
    ctx.globalAlpha=Math.min(1,p.life*6);
    ctx.strokeStyle=p.color;
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(p.x,p.y);
    ctx.lineTo(p.x-p.vx*.065,p.y-p.vy*.065);
    ctx.stroke();
  }
  ctx.globalAlpha=1;
  for(let i=0;i<player.orbit;i++) {
    const sat=satellite(i);
    sphere(ctx,sat.x,sat.y,14,parts.shell.color);
  }
  if(player.immune>0) ring(player.x,player.y,46,'#abffe1ba');
  if(player.evolved && player.form==='helminth'){
    for(let i=0;i<2;i++){
      const a=run.time*5+i*Math.PI;
      ctx.beginPath();
      ctx.arc(player.x,player.y,90,a-.55,a+.05);
      ctx.strokeStyle='#ffb04a';
      ctx.lineWidth=7;
      ctx.stroke();
    }
  }
  ctx.translate(player.x,player.y);
  ctx.rotate(player.angle);
  flare(ctx,0,0,65,'#4eebfe55');
  organism(ctx,t,player.slots);
  ctx.restore();

  for(const side of ['move','aim']) {
    const active=[...sticks.values()].find(s=>s.side===side);
    if(!active && !matchMedia('(pointer:coarse)').matches) continue;
    const x=active?.x ?? (side==='move'?105:width-105);
    const y=active?.y ?? height-175;
    ring(x,y,71,'#ffffff61');
    const scale=55/Math.max(55,Math.hypot(active?.dx || 0,active?.dy || 0));
    oval(ctx,x+(active?.dx || 0)*scale,y+(active?.dy || 0)*scale,23,23,'#ffffff8a');
  }
  drawNavigation();
  drawCombos();
}
