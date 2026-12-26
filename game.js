'use strict';

const stage = $('stage');
const water = $('water');
const arena = $('arena');
const bg = water.getContext('2d');
const ctx = arena.getContext('2d');
const rand = (low, high) => low + Math.random() * (high - low);
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const angleTo = (a,b) => Math.atan2(b.y-a.y,b.x-a.x);
const keys = new Set();
const mouse = {x:0, y:0, held:false};
const sticks = new Map();
const motes = Array.from({length:95},()=>({
  x:Math.random(), y:Math.random(), speed:rand(.005,.04), phase:rand(0,TAU)
}));
let width, height, mode = 'home', run, player, best = 0, muted = false, audio;
try {
  best = Number(localStorage.getItem('drift.best')) || 0;
  muted = localStorage.getItem('drift.muted') === 'true';
} catch {}
$('best').textContent = best.toLocaleString();

function resize() {
  const scale = Math.min(innerWidth,innerHeight)/710;
  const oldWidth = width, oldHeight = height;
  width = arena.width = Math.round(innerWidth/scale);
  height = arena.height = Math.round(innerHeight/scale);
  water.width = Math.round(innerWidth/2);
  water.height = Math.round(innerHeight/2);
  ctx.imageSmoothingEnabled = false;
  if(run?.expedition) {
    ctx.imageSmoothingEnabled=true;
    drawExpedition();
  } else if (mode!=='home' && run) {
    for(const obj of [player,...run.enemies,...run.shots,...run.drops,...run.sparks]) {
      obj.x *= width/oldWidth;
      obj.y *= height/oldHeight;
      for(const link of obj.tail || []) {
        link.x*=width/oldWidth;
        link.y*=height/oldHeight;
      }
    }
    run.effects.length=0;
    render();
  }
  sticks.clear();
}
resize();
window.addEventListener('resize',resize);

function drift(t) {
  bg.clearRect(0,0,water.width,water.height);
  for(const m of motes) {
    const x = Math.round(m.x*water.width+Math.sin(m.phase+t*.6)*6);
    const y = Math.round((1-(m.y+t*m.speed)%1)*water.height);
    const size = m.phase>5 ? 2 : 1;
    bg.globalAlpha = .35+.27*Math.sin(m.phase+t*1.6);
    bg.fillStyle = m.phase<1?'#ba92ff':'#54ffe9';
    bg.fillRect(x,y,size,size);
    if(m.phase>5.95) {
      bg.fillRect(x-2,y,6,2);
      bg.fillRect(x,y-2,2,6);
    }
  }
}

function tone(start,end,duration,volume=.04,shape='sine') {
  if (muted || !audio || audio.state!=='running') return;
  const osc = audio.createOscillator(), gain = audio.createGain();
  const t = audio.currentTime;
  osc.type = shape;
  osc.frequency.setValueAtTime(start,t);
  osc.frequency.exponentialRampToValueAtTime(end,t+duration);
  gain.gain.setValueAtTime(volume,t);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(t+duration);
}
function unlockSound() {
  if(!window.AudioContext) return;
  audio ??= new AudioContext();
  if(audio.state === 'suspended') audio.resume();
}
document.addEventListener('pointerdown',unlockSound);
function tool(id, label, symbol) {
  const el = $(id);
  el.title = label;
  el.setAttribute('aria-label', label);
  el.firstElementChild.replaceChildren(icon(symbol));
}
function updateSound() {
  tool('sound',muted?'Enable sounds':'Mute sounds',muted?'muted':'sound');
}
updateSound();
$('sound').onclick = () => {
  muted = !muted;
  try {localStorage.setItem('drift.muted',String(muted))} catch {}
  updateSound();
  tone(400,910,.2);
};
$('screen').hidden = !document.fullscreenEnabled;
$('screen').onclick = async () => {
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { $('screen').hidden = true; }
};
document.addEventListener('fullscreenchange',()=>{
  const full = !!document.fullscreenElement;
  tool('screen',full?'Exit fullscreen':'Enter fullscreen',full?'shrink':'expand');
});

function clearInputs() {
  keys.clear();
  mouse.held = false;
  sticks.clear();
}
function show(next) {
  clearInputs();
  mode = next;
  const menu = mode==='home' || mode==='lab' || (!run && ['guide','manual','forms'].includes(mode));
  $('home').hidden = !menu;
  stage.classList.toggle('battle',!menu);
  $('arena').hidden = $('hud').hidden = menu;
  const expedition = !menu && !!run?.expedition;
  stage.classList.toggle('expedition',expedition);
  $('explore').hidden = !expedition;
  if(expedition) $('hud').hidden=true;
  $('dialog').dataset.view=next;
  $('dialog').scrollTop=0;
  $('pause').hidden = mode!=='playing';
  $('shade').hidden = mode==='playing' || mode==='home';
  $('tools').inert = $('home').inert = $('hud').inert = !$('shade').hidden;
  $('explore').inert=!$('shade').hidden;
  document.activeElement?.blur();
}
function dialog(next,title,html,actions) {
  show(next);
  $('heading').textContent = title;
  $('content').innerHTML = html;
  for(const [label,action,style] of actions){
    const button = document.createElement('button');
    button.className = style || '';
    button.innerHTML = label;
    button.onclick = action;
    $('content').append(button);
  }
  paintIcons($('content'));
  if(next!=='ended') $('content').querySelector('button:enabled')?.focus({preventScroll:true});
}
function home() {
  show('home');
  run = null;
}
function guide(returnTo) {
  if(!run || run.expedition) return expeditionGuide(returnTo);
  dialog('guide','How to play',`
    <p>Survive five waves. Defeat the <strong>Glass Eel</strong> and <strong>Queen Urchin</strong>. Choose your weapon in the Spore Lab.</p>
    <dl class="desktop">
      <dt>Move</dt><dd>W A S D</dd>
      <dt>Aim &amp; fire</dt><dd>Hold click or arrows</dd>
      <dt>Dash</dt><dd>Space</dd>
      <dt>Pause</dt><dd>Esc or P</dd>
    </dl>
    <p class="touch">Drag on the left to move, drag on the right to aim and fire. Tap the double arrow to dash.</p>
    <p>Release aim to auto-fire. Finish a dash near enemies to blast them and clear shots. Every <strong>10 pearls</strong> heals one heart. Spend pearls to redraw upgrades.</p>
  `,[['Back',returnTo,'primary']]);
}
function pause() {
  if(!run) return;
  if(run.expedition) return pauseExpedition();
  dialog('paused','Paused',`<p>${regions[run.wave-1]} &nbsp; · &nbsp; Score <strong>${run.score}</strong></p>
    <p><strong>${activeCore.name}</strong> &nbsp; ${activeCore.description}</p><p>${run.build.join(' · ')}</p>`,
    [['Resume',()=>show('playing'),'primary'],['How to Play',()=>guide(pause)],['Restart',start],['Main Menu',home]]);
}
$('guide').onclick = ()=>guide(home);
$('lab').onclick = openLab;
$('pause').onclick = pause;
$('start').onclick = ()=>chooseForm();

function start() {
  ctx.imageSmoothingEnabled=false;
  unlockSound();
  player = {x:width/2,y:height/2,r:17,hp:5,max:5,angle:0,fire:0,rate:activeCore.rate,damage:activeCore.damage,
    speed:230,spread:0,orbit:0,dash:0,cooldown:0,immune:0,pearls:0};
  run = {enemies:[],shots:[],drops:[],sparks:[],effects:[],build:[],time:0,wave:0,score:0,kills:0,volleys:0,bank:0};
  $('loadout').replaceChildren(icon(activeCore.icon),activeCore.name);
  $('loadout').style.color=activeCore.color;
  beginWave();
}
function beginWave() {
  run.wave++;
  run.spawned = 0;
  run.count = [0,12,17,10,26,1][run.wave];
  run.spawnDelay = .55;
  run.banner = 1.65;
  run.shots.length = 0;
  run.sparks.length = 0;
  run.effects.length = 0;
  player.dash = 0;
  player.cooldown = 0;
  player.immune = 1;
  $('wave').textContent = 'Wave '+run.wave+' / 5';
  const bossName=run.wave===5?'Queen Urchin':run.wave===3?'Glass Eel':'';
  $('banner').textContent = bossName || regions[run.wave-1];
  $('banner').style.color = currents[run.wave-1];
  $('bossName').textContent=bossName;
  $('boss').hidden = !bossName;
  $('power').value = 1;
  refreshStats();
  show('playing');
  tone(240,650,.35);
}
function refreshStats() {
  $('health').replaceChildren();
  $('health').setAttribute('aria-label',player.hp+' of '+player.max+' hearts');
  for(let i=0;i<player.max;i++){
    const heart = document.createElement('i');
    heart.append(icon('heart'));
    if(i>=player.hp) heart.style.opacity = '.25';
    $('health').append(heart);
  }
  $('score').textContent = run.score.toLocaleString()+' pts  ·  '+run.bank+' pearls';
}
const traits = [
  ['Twin Bloom','Fire two extra spores in a fan.','split',()=>player.spread++],
  ['Rapid Pulse','Fire 35% faster.','dash',()=>player.rate/=1.35],
  ['Prism Core','Each spore deals +1 damage.','crystal',()=>player.damage++],
  ['Satellite','Grow a spinning shield that hurts enemies.','orbit',()=>player.orbit++],
  ['Thick Shell','Gain a heart and fully heal.','heart',()=>player.hp=++player.max],
  ['Slipstream','Swim 25% faster and heal two hearts.','play',()=>{
    player.speed*=1.25;
    player.hp=Math.min(player.max,player.hp+2);
  }]
];
function evolve(previous=[]) {
  const pool = traits.filter(t=>t[0]!=='Twin Bloom' || player.spread<2);
  const choices = [];
  const picked = [];
  for(let i=1;i<=3;i++){
    const fresh=pool.filter(t=>!previous.includes(t));
    const available=fresh.length?fresh:pool;
    const trait=available[Math.floor(Math.random()*available.length)];
    pool.splice(pool.indexOf(trait),1);
    picked.push(trait);
    const [name,info,symbol,apply] = trait;
    choices.push([`<i data-icon="${symbol}"></i><span>${name}<small>${info}</small></span>`,
      ()=>{apply(); run.build.push(name); beginWave()},'choice']);
  }
  choices.push(['Redraw · 8 pearls',()=>{
    if(run.bank<8) return;
    run.bank-=8;
    refreshStats();
    evolve(picked);
  },'redraw']);
  dialog('evolve','Evolve',`<p>Wave ${run.wave} clear! Pick one upgrade.<br><strong>${run.bank} pearls</strong> available</p>`,choices);
  $('content').lastElementChild.disabled=run.bank<8;
  tone(560,1450,.4);
}
function finish(won) {
  const record = run.score>best;
  if(record) {
    best = run.score;
    $('best').textContent = best.toLocaleString();
    try {localStorage.setItem('drift.best',String(best))} catch {}
  }
  dialog('ended',won?'Reef saved!':'Run over',`
    <p>${record?'New best score':'Score'} &nbsp; <strong>${run.score.toLocaleString()}</strong></p>
    <p>Wave ${run.wave} / 5 &nbsp; · &nbsp; ${run.kills} enemies defeated</p>
    <p>${[activeCore.name,...run.build].join(' · ')}</p>`,
    [['Play Again',start,'primary'],['Main Menu',home]]);
  tone(won?450:260,won?1480:52,.7,.08,'triangle');
}
function direction(x,y) {
  const length = Math.hypot(x,y);
  return length ? {x:x/length,y:y/length} : null;
}
function input(side) {
  for(const stick of sticks.values()) {
    if(stick.side === side) return direction(stick.dx,stick.dy);
  }
  const axis = (pos,neg)=>Number(keys.has(pos))-Number(keys.has(neg));
  return side==='move'
    ? direction(axis('KeyD','KeyA'),axis('KeyS','KeyW'))
    : direction(axis('ArrowRight','ArrowLeft'),axis('ArrowDown','ArrowUp'));
}
const dashDelay = 1.8;
function dash() {
  if(mode!=='playing' || player.cooldown>0) return;
  const move = input('move');
  player.dashAngle = move ? Math.atan2(move.y,move.x) : player.angle;
  player.dash = .16;
  player.cooldown = run.expedition ? player.delay : dashDelay;
  player.immune = Math.max(player.immune,.33);
  tone(440,70,.25,.06,'triangle');
}
$('dash').onpointerdown = dash;
document.addEventListener('keydown',e=>{
  if(e.ctrlKey || e.altKey || e.metaKey) return;
  if(!e.repeat) unlockSound();
  if(e.code==='Escape' || e.code==='KeyP') {
    if(e.repeat) return;
    if(['editor','atlas','shop','plasmids'].includes(mode)) show('playing');
    else if(mode==='recipes') openEditor();
    else if(mode==='forms' && run?.expedition) evolveInto(player.form);
    else if(mode==='lab' || mode==='forms') home();
    else if(mode==='playing') pause();
    else if(mode==='paused') show('playing');
    else if(mode==='guide' || mode==='manual') $('content').querySelector('button').click();
    return;
  }
  if(mode==='home' && e.code==='Enter' && document.activeElement===document.body && !e.repeat) {
    e.preventDefault();
    chooseForm();
    return;
  }
  if(run?.expedition && !e.repeat && expeditionKey(e)) return;
  if(mode==='evolve' && /^Digit[123]$/.test(e.code) && !e.repeat)
    $('content').querySelectorAll('button')[Number(e.code.at(-1))-1]?.click();
  if(mode!=='playing') return;
  keys.add(e.code);
  if(e.code==='Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if(e.code==='Space' && !e.repeat) dash();
});
document.addEventListener('keyup',e=>keys.delete(e.code));
function loseFocus() {
  if(mode==='playing') pause();
  clearInputs();
}
window.addEventListener('blur',loseFocus);
document.addEventListener('visibilitychange',()=>{if(document.hidden) loseFocus()});
function pointer(e) {
  return {x:e.clientX*width/innerWidth,y:e.clientY*height/innerHeight};
}
arena.onpointerdown = e=>{
  if(mode!=='playing') return;
  arena.setPointerCapture(e.pointerId);
  const pos = pointer(e);
  if(e.pointerType==='mouse') Object.assign(mouse,pos,{held:true});
  else sticks.set(e.pointerId,{...pos,side:pos.x<width/2?'move':'aim',dx:0,dy:0,t:performance.now()});
};
arena.onpointermove = e=>{
  const pos = pointer(e);
  if(e.pointerType==='mouse') Object.assign(mouse,pos);
  const stick = sticks.get(e.pointerId);
  if(!stick) return;
  stick.dx = pos.x-stick.x;
  stick.dy = pos.y-stick.y;
};
arena.onlostpointercapture = arena.onpointercancel = arena.onpointerup = e=>{
  const stick=sticks.get(e.pointerId);
  if(run?.expedition && e.type==='pointerup' && stick?.side==='aim' &&
    Math.hypot(stick.dx,stick.dy)<14 && performance.now()-stick.t<250) dash();
  mouse.held = false;
  sticks.delete(e.pointerId);
};
arena.oncontextmenu = e=>e.preventDefault();

const species = {
  hunter:{r:17,hp:3,speed:82},
  archer:{r:20,hp:5,speed:68,points:180},
  dart:{r:14,hp:2,speed:152},
  eel:{r:32,hp:96,speed:152,points:900},
  queen:{r:52,hp:235,speed:68,points:2000}
};
function spawn(type) {
  const horizontal = Math.random()<.5;
  let x = horizontal ? rand(30,width-30) : -25;
  let y = horizontal ? -25 : rand(30,height-30);
  if(Math.random()<.5) {
    if(horizontal) y = height+25;
    else x = width+25;
  }
  if(Math.hypot(player.x-x,player.y-y)<320){
    x = width-x;
    y = height-y;
  }
  if(type==='queen' || type==='eel') {
    x = width/2;
    y = player.y>height/2?-50:height+50;
  }
  const spec = species[type];
  const enemy={...spec,type,x,y,flash:0,spin:rand(0,TAU),fire:1.55,
    summon:4,contact:0,speed:spec.speed+5*(run.wave-1)};
  if(type==='eel') {
    enemy.tail=Array.from({length:8},(_,i)=>({x,y,r:21-i*1.6}));
    enemy.charge=3.3;
  }
  run.enemies.push(enemy);
}
function spawnGroup() {
  if(run.wave===3 && !run.spawned) {
    spawn('eel');
    run.spawned++;
    run.spawnDelay=3.5;
    return;
  }
  const n = Math.min(run.count-run.spawned,run.wave===1?3:4);
  for(let i=0;i<n;i++) {
    run.spawned++;
    let type = 'hunter';
    if(run.wave===5) type = 'queen';
    else if(run.wave>=2 && run.spawned%4===0) type = 'archer';
    else if(run.wave>=3 && run.spawned%3===0) type = 'dart';
    spawn(type);
  }
  run.spawnDelay = run.wave===3?4:2.55-run.wave*.18;
}
function burst(at,color,count) {
  for(let i=0;i<count;i++){
    const a=rand(0,TAU), v=rand(30,185);
    run.sparks.push({x:at.x,y:at.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.16,.45),color});
  }
}
function shoot(from,angle,speed,hostile=false) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  run.shots.push({x:from.x+dx*from.r,y:from.y+dy*from.r,vx:dx*speed,vy:dy*speed,hostile,
    r:hostile?7:activeCore.id==='nova'?10:5,life:4});
}
function satellite(i) {
  const angle = run.time*3+i*TAU/player.orbit;
  return {x:player.x+Math.cos(angle)*79,y:player.y+Math.sin(angle)*79,r:13};
}
function movePlayer(dt) {
  const p = player;
  p.cooldown = Math.max(0,p.cooldown-dt);
  p.immune -= dt;
  const move = input('move');
  if(p.dash>0) {
    p.x+=Math.cos(p.dashAngle)*dt*1050;
    p.y+=Math.sin(p.dashAngle)*dt*1050;
    p.dash-=dt;
    burst(p,activeCore.color,3);
    if(p.dash<=0) dashBurst();
  } else if(move) {
    p.x+=move.x*p.speed*dt;
    p.y+=move.y*p.speed*dt;
  }
  p.x=clamp(p.x,24,width-24);
  p.y=clamp(p.y,28,height-28);
  const aim = input('aim');
  let target = null;
  let range = 350;
  for(const enemy of run.enemies) {
    const d = distance(p,enemy);
    if(d < range) {
      range = d;
      target = enemy;
    }
  }
  if(aim) p.angle=Math.atan2(aim.y,aim.x);
  else if(mouse.held) p.angle=angleTo(p,mouse);
  else if(target) {
    const flightTime = range/activeCore.speed;
    p.angle=angleTo(p,{
      x:target.x+(target.vx || 0)*flightTime,
      y:target.y+(target.vy || 0)*flightTime
    });
  } else if(move) p.angle=Math.atan2(move.y,move.x);
  p.fire-=dt;
  if((aim || mouse.held || target) && p.fire<=0 && p.dash<=0){
    run.volleys++;
    const bonus=activeCore.id==='spore' && run.volleys%4===0 ? 1 : 0;
    const spread=p.spread+bonus;
    for(let i=-spread;i<=spread;i++) shoot(p,p.angle+.17*i,activeCore.speed);
    p.fire = p.rate;
    tone(activeCore.speed,activeCore.id==='nova'?80:245,.13,.026);
  }
}
function hurt() {
  if(player.immune>0) return;
  player.hp--;
  player.immune=1.15;
  burst(player,'#ff577d',16);
  refreshStats();
  tone(155,52,.28,.09,'triangle');
}
function moveEnemy(e,dt) {
  const queen = e.type==='queen';
  const ranged = queen || e.type==='archer';
  const angle = angleTo(e,player);
  const d = distance(e,player);
  const weave = Math.sin(run.time*3+e.spin);
  const steer = ranged && d<280 ? angle+1.6+weave*.24 : angle+weave*(e.type==='dart'?.62:.17);
  e.vx = Math.cos(steer)*e.speed;
  e.vy = Math.sin(steer)*e.speed;
  if(e.tail) updateEel(e,dt,angle);
  e.x += e.vx*dt;
  e.y += e.vy*dt;
  if(ranged && d<280) {
    e.x=clamp(e.x,e.r,width-e.r);
    e.y=clamp(e.y,e.r,height-e.r);
  }
  e.flash-=dt;
  e.contact-=dt;
  e.fire-=dt;
  if(ranged && e.fire<=0 && e.x>0 && e.x<width && e.y>0 && e.y<height) {
    if(queen){
      const count = e.hp<90?15:11;
      for(let j=0;j<count;j++) shoot(e,angle+j*TAU/count,176,true);
      e.fire=e.hp<90?.98:1.3;
    } else {
      shoot(e,angle,226,true);
      e.fire=2.1;
    }
  }
  if(queen) {
    e.summon-=dt;
    if(e.summon<=0 && run.enemies.length<6) {
      spawn('hunter');
      spawn('dart');
      e.summon=5;
    }
  }
  if(touches(e,player)) hurt();
  for(let i=0;i<player.orbit && e.contact<=0;i++) {
    if(touches(e,satellite(i))) {
      e.hp-=4;
      e.contact=.26;
      e.flash=.1;
      burst(e,'#71fff5',5);
    }
  }
}
function projectiles(dt) {
  for(const s of run.shots) {
    s.x+=s.vx*dt;
    s.y+=s.vy*dt;
    s.life-=dt;
    if(s.hostile) {
      for(let i=0;i<player.orbit;i++) {
        if(distance(satellite(i),s)<s.r+13) s.life=0;
      }
      if(s.life>0 && distance(player,s)<s.r+player.r){
        hurt();
        s.life=0;
      }
    } else {
      for(const e of run.enemies) {
        if(e.hp<=0 || !touches(e,s)) continue;
        impact(s,e);
        s.life=0;
        break;
      }
    }
  }
  run.shots=run.shots.filter(s=>s.life>0 && s.x>-60 && s.x<width+60 && s.y>-60 && s.y<height+60);
}
function rewards(dt) {
  let won=false;
  for(const e of run.enemies) {
    if(e.type==='queen' || e.tail) $('power').value = Math.max(0,e.hp/species[e.type].hp);
    if(e.hp>0) continue;
    if(e.type==='queen') won=true;
    if(e.tail) {
      $('boss').hidden=true;
      for(const link of e.tail) burst(link,'#73efff',12);
    }
    burst(e,'#ff6ed3',18);
    const points=species[e.type].points || 100;
    run.score+=points;
    run.effects.push({x:clamp(e.x,35,width-35),y:Math.max(76,e.y),label:'+'+points,color:'#ffdb78',life:.65,duration:.65});
    run.kills++;
    run.drops.push({x:clamp(e.x,15,width-15),y:clamp(e.y,15,height-15)});
    tone(290,66,.19,.055,'triangle');
    refreshStats();
  }
  run.enemies=run.enemies.filter(e=>e.hp>0);
  const clear=run.enemies.length===0 && run.spawned===run.count;
  if(clear) run.shots.length=0;
  run.drops=run.drops.filter(drop=>{
    const d = distance(drop,player);
    if(d<30) {
      run.score+=25;
      run.bank++;
      if(++player.pearls===10) {
        player.pearls=0;
        player.hp=Math.min(player.max,player.hp+1);
      }
      burst(player,'#ffd64f',5);
      tone(860,1510,.14,.026);
      refreshStats();
      return false;
    }
    if(d<165 || clear) {
      const travel = Math.min(1,dt*(clear?1250:510)/d);
      drop.x+=(player.x-drop.x)*travel;
      drop.y+=(player.y-drop.y)*travel;
    }
    return true;
  });
  if(won) finish(true);
  else if(clear && run.drops.length===0) evolve();
}
function update(dt) {
  run.time+=dt;
  run.banner-=dt;
  run.spawnDelay-=dt;
  if(run.spawned<run.count && run.spawnDelay<=0) spawnGroup();
  movePlayer(dt);
  for(const e of run.enemies) moveEnemy(e,dt);
  projectiles(dt);
  if(player.hp<=0) return finish(false);
  rewards(dt);
  for(const s of run.sparks) {
    s.x+=s.vx*dt;
    s.y+=s.vy*dt;
    s.life-=dt;
  }
  run.sparks=run.sparks.filter(s=>s.life>0);
  for(const fx of run.effects) fx.life-=dt;
  run.effects=run.effects.filter(fx=>fx.life>0);
}

function orb(x,y,r,color) {
  x=Math.round(x);
  y=Math.round(y);
  ctx.fillStyle=color;
  ctx.shadowColor=color;
  ctx.shadowBlur=12;
  ctx.fillRect(x-r,y-r+2,r*2,r*2-4);
  ctx.fillRect(x-r+2,y-r,r*2-4,r*2);
  ctx.shadowBlur=0;
  ctx.fillStyle='#fffee4';
  ctx.fillRect(x-2,y-2,4,4);
}
function ring(x,y,r,color) {
  ctx.strokeStyle=color;
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.arc(x,y,r,0,TAU);
  ctx.stroke();
}
function creature(obj,type,size,glow) {
  const idx=Math.floor(run.time*9+(obj.spin||0))%6;
  ctx.save();
  ctx.translate(Math.round(obj.x),Math.round(obj.y));
  if(obj===player) {
    const sign = Math.cos(player.angle)<0?-1:1;
    ctx.scale(sign,1);
    ctx.rotate(.4*Math.sin(player.angle));
    if(player.immune>0 && Math.floor(run.time*12)%2) ctx.globalAlpha=.6;
  } else {
    ctx.scale(obj.x<player.x?1:-1,1);
    if(obj.flash>0) ctx.filter='brightness(210%)';
  }
  ctx.shadowBlur=16;
  ctx.shadowColor=glow;
  ctx.drawImage(sprites[type][idx],-size/2,-size/2,size,size);
  ctx.restore();
}
function render() {
  ctx.clearRect(0,0,width,height);
  drawWater(ctx,width,height,run.time,run.wave);
  $('banner').style.opacity=clamp(run.banner*2,0,1);
  $('energy').value=1-player.cooldown/dashDelay;
  for(const drop of run.drops) orb(drop.x,drop.y,6,'#ffb624');
  for(const e of run.enemies) {
    if(e.tail) drawEel(e);
    creature(e,e.type,e.r*3,e.tail?'#73efff':'#fd32be88');
    if(e.type==='archer' && e.fire<.35) ring(e.x,e.y,e.r+6,'#ffb673');
    if(e.hp<species[e.type].hp && e.type!=='queen' && !e.tail) {
      ctx.fillStyle='#681346';
      ctx.fillRect(e.x-16,e.y-34,32,4);
      ctx.fillStyle='#ff9ada';
      ctx.fillRect(e.x-16,e.y-34,32*e.hp/species[e.type].hp,4);
    }
  }
  for(const shot of run.shots) {
    const color=shot.hostile?'#ff466e':activeCore.color;
    ctx.strokeStyle=color+'77';
    ctx.lineWidth=shot.r*.9;
    ctx.beginPath();
    ctx.moveTo(shot.x,shot.y);
    ctx.lineTo(shot.x-shot.vx*.028,shot.y-shot.vy*.028);
    ctx.stroke();
    if(!shot.hostile && activeCore.id==='nova') {
      drawStar(ctx,shot.x,shot.y,run.time*6,color);
    } else {
      orb(shot.x,shot.y,shot.r,color);
    }
  }
  drawEffects(ctx);
  for(const s of run.sparks) {
    ctx.globalAlpha=Math.min(1,s.life*5);
    ctx.fillStyle=s.color;
    ctx.fillRect(Math.round(s.x),Math.round(s.y),4,4);
  }
  ctx.globalAlpha=1;
  if(player.orbit) ring(player.x,player.y,79,'#55ffe339');
  for(let i=0;i<player.orbit;i++) {
    const sat=satellite(i);
    orb(sat.x,sat.y,12,'#8e8dff');
  }
  if(player.immune>0) ring(player.x,player.y,34,'#70ffeaaa');
  creature(player,activeCore.id,76,activeCore.color);
  ctx.save();
  ctx.translate(player.x,player.y);
  ctx.rotate(player.angle);
  ctx.fillStyle='#a5ffe9';
  ctx.beginPath();
  ctx.moveTo(44,0);
  ctx.lineTo(35,-5);
  ctx.lineTo(35,5);
  ctx.fill();
  ctx.restore();
  for(const stick of sticks.values()) {
    ring(stick.x,stick.y,54,'#88faff8a');
    const scale=42/Math.max(42,Math.hypot(stick.dx,stick.dy));
    ring(stick.x+stick.dx*scale,stick.y+stick.dy*scale,18,'#b4fff2');
  }
}

let previous = performance.now();
function frame(now) {
  let dt = Math.min(.09,(now-previous)/1000);
  previous=now;
  drift(now/1000);
  if(mode==='lab') drawLab(now/1000);
  if(mode==='editor') drawEditor(now/1000);
  if(mode==='forms') drawForms(now/1000);
  if(mode==='playing') {
    while(dt>0 && mode==='playing') {
      const step=Math.min(dt,1/90);
      if(run.expedition) updateExpedition(step);
      else update(step);
      dt-=step;
    }
    if(run.expedition) drawExpedition();
    else render();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
