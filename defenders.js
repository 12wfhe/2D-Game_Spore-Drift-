'use strict';

const missileColors={shard:'#b8eeff',seeker:'#ba96ff',toxin:'#bcff64'};
const families={
  0:['splitter','manta','needle','mite','ray','wisp'],
  1:['needle','manta','ray','splitter','manta','blossom'],
  2:['squid','pod','manta','wisp','splitter'],
  5:['needle','splitter','ray','blossom','wisp','manta'],
  6:['pod','squid','blossom','needle','manta','wisp'],
  9:['squid','pod','needle','splitter','blossom','manta','ray']
};
function defenderFor(index,n) {
  const family=families[index];
  return family[n%family.length];
}
function hatch(body) {
  for(let i=0;i<3;i++) {
    const pos=plus(body,polar(i*TAU/3,35));
    const spec=foes.shard;
    const baby={...pos,...spec,type:'shard',max:spec.hp,phase:i*2,flash:0,fire:1,special:1,index:0};
    confine(baby);
    run.enemies.push(baby);
  }
  addPulse(body,'#befaff',58);
}
function scatterMines(center,n,radius) {
  for(let i=0;i<n;i++) {
    const pos=plus(center,polar(i*TAU/n+run.time,radius));
    if(Math.hypot(pos.x,pos.y)>wallDistance(Math.atan2(pos.y,pos.x))) continue;
    run.mines.push({...pos,life:1.55+i*.082,r:61});
  }
}
function tickMines(dt) {
  for(const mine of run.mines) {
    mine.life-=dt;
    if(mine.life<=0) {
      addPulse(mine,'#ff822d',mine.r);
      if(distance(mine,player)<mine.r+6) injury();
      burst(mine,'#ff9022',7);
      tone(110,44,.14,.026,'triangle');
    }
  }
  run.mines=run.mines.filter(m=>m.life>0);
  for(const n of run.numbers) n.life-=dt;
  run.numbers=run.numbers.filter(n=>n.life>0);
}
function drawMines() {
  for(const mine of run.mines) {
    const {x,y,r,life}=mine;
    oval(ctx,x,y,r,r,'#ff651926','#ff822a',2);
    ring(x,y,r*clamp(1-life/1.6,.01,1),'#ffb13e');
    flare(ctx,x,y,26,'#ff4a19');
    sphere(ctx,x,y,7+2*Math.sin(life*12),'#ff7134');
  }
}
function drawDamage() {
  ctx.save();
  ctx.textAlign='center';
  ctx.font='bold 17px system-ui';
  ctx.shadowColor='#080523';
  ctx.shadowBlur=4;
  for(const n of run.numbers){
    ctx.globalAlpha=Math.min(1,n.life*4);
    ctx.fillStyle=n.value>=8?'#ffd35e':'#f1ffff';
    ctx.fillText(n.value,n.x,n.y-35+55*n.life);
  }
  ctx.restore();
}
function specialAttack(e,angle) {
  if(e.type==='needle' && e.special<=0) {
    e.lock=angle;
    e.rush=1.32;
    warn(e,plus(e,polar(angle,390)),'rush');
    e.special=4.5;
  }
  if(e.fire>0) return;
  if(e.type==='squid') {
    scatterMines(player,5,109);
    e.fire=4.65;
  } else if(e.type==='manta') {
    enemyBurst(e,angle,2,.22,217);
    e.fire=2.75;
  } else if(e.type==='blossom') {
    const friend=run.enemies.find(other=>other!==e && other.hp>0 && distance(e,other)<280);
    if(friend) {
      friend.hp=Math.min(friend.max,friend.hp+5);
      beam(e,friend,'#8effc9',.48);
      addPulse(friend,'#8effc9',48);
    }
    enemyBurst(e,run.time,7,TAU/7,144);
    e.fire=2.6;
  }
}
function organAttack(e,angle) {
  const low=e.hp<e.max*.5;
  if(e.type==='giant') {
    if(e.fire<=0) {
      const petals=low?8:6;
      for(let i=0;i<petals;i++) fireShot(e,TAU*i/petals+e.index*.12,156,'red',1);
      e.index++;
      e.fire=e.index%5===0?1.55:.23;
    }
    if(e.special<=0) {
      if(run.enemies.length<6) hatch(e);
      scatterMines(player,5,132);
      e.special=5.6;
    }
    return;
  }
  if(e.fire<=0) {
    const count=low?11:8;
    enemyBurst(e,angle+e.index*.31,count,TAU/count,176);
    addPulse(e,'#ff3759',113,.56);
    e.index++;
    e.fire=low ? .87 : 1.18;
  }
  if(e.special<=0) {
    const axis=e.index*Math.PI/6;
    for(let i=0;i<(low?4:3);i++) {
      const dir=axis+i*Math.PI/(low?4:3);
      warn(plus(player,polar(dir,-790)),plus(player,polar(dir,790)),'laser');
    }
    if(low) scatterMines(e,7,196);
    e.special=low?3.2:4.15;
  }
}

function drawSpecialEnemy(e,t,g) {
  if(!['splitter','shard','needle','manta','blossom','squid','heart','giant','jelly'].includes(e.type)) return false;
  const r=e.r;
  const color=e.color;
  const phase=e.phase+t*4;
  g.save();
  g.translate(e.x,e.y);
  g.rotate(angleTo(e,player));
  g.lineCap='round';
  g.lineJoin='round';
  if(e.flash>0) g.filter='brightness(165%)';
  flare(g,0,0,r*1.6,color+'55');
  if(e.type==='splitter'||e.type==='giant'||e.type==='shard') {
    g.rotate(t*.7+e.phase);
    const count=e.boss?7:3;
    for(let i=0;i<32;i++) {
      const a=i*TAU/32;
      const arm=r*(1.09+.1*Math.sin(i*7+phase));
      vein(g,color+'cb',r*.04,[r*.78*Math.cos(a),r*.78*Math.sin(a),r*Math.cos(a),r*Math.sin(a),
        arm*Math.cos(a+.04),arm*Math.sin(a+.04),arm*Math.cos(a+.08),arm*Math.sin(a+.08)]);
    }
    oval(g,0,0,r,r*.96,color+'92',color,2);
    for(let i=0;i<count;i++) {
      const a=i*TAU/count;
      sphere(g,r*.53*Math.cos(a),r*.53*Math.sin(a),r*(e.boss ? .23 : .3),e.boss?'#ff6fc1':'#71a9fa');
    }
    flare(g,-r*.22,-r*.26,r*.8,'#ffffffaa');
  } else if(e.type==='needle') {
    g.scale(1.3,1.3);
    polygon(g,[[25,0],[-13,-7],[-31,-22],[-19,0],[-31,22],[-13,7]],'#d2612b',color,1.6);
    vein(g,'#ffde87',2,[-25,0,-8,2,17,0,32,0]);
    sphere(g,2,0,6,'#ffe475');
  } else if(e.type==='manta') {
    for(const side of [-1,1]) {
      g.save();
      g.scale(1,side);
      const bend=30+Math.cos(phase*1.6)*6;
      g.beginPath();
      g.moveTo(20,0);
      g.bezierCurveTo(16,14,-4,18,-28,bend);
      g.quadraticCurveTo(-15,8,-20,0);
      g.fillStyle='#336bea';
      g.fill();
      g.strokeStyle='#97eeff';
      g.lineWidth=1.7;
      g.stroke();
      trail(g,-14,6,40,9,phase,color+'b5',1);
      g.restore();
    }
    oval(g,0,0,23,9,'#7ebfff','#c8fcff',1.2);
    sphere(g,6,0,7,'#ff3e73');
  } else if(e.type==='blossom') {
    g.rotate(t*.56);
    for(let i=0;i<6;i++) {
      g.rotate(TAU/6);
      const tip=39+Math.cos(phase+i)*9;
      vein(g,'#42deb1',2,[0,0,14,-16,27,12,tip,0]);
      oval(g,tip,0,6,3,'#9bffb5');
      oval(g,13,0,10,7,'#3ac9b9',color,1.5);
    }
    sphere(g,0,0,10,'#fb82ff');
  } else if(e.type==='squid' || e.type==='jelly') {
    for(let i=-2;i<=2;i++) trail(g,-r*.2,i*r*.18,r*(2.5+.4*Math.sin(i)),r*.92,phase+i,color,2.4);
    g.beginPath();
    g.moveTo(-r*.45,-r*.9);
    g.bezierCurveTo(r*1.7,-r*1.1,r*1.7,r*1.1,-r*.45,r*.9);
    g.quadraticCurveTo(-r*1.25,0,-r*.45,-r*.9);
    g.fillStyle='#892770';
    g.fill();
    g.strokeStyle=color;
    g.lineWidth=2;
    g.stroke();
    for(let i=-1;i<=1;i++) sphere(g,r*.25,i*r*.43,r*.2,'#ff98ba');
    for(let i=-4;i<=4;i++) sphere(g,-r*.46,i*r*.19,r*.07,'#fff4dc');
  } else {
    const beat=1+.1*Math.pow(Math.sin(phase),6);
    g.scale(beat,beat);
    for(let i=0;i<12;i++){
      g.rotate(TAU/12);
      const tip=111+24*Math.sin(i*8+phase*.6);
      vein(g,'#b00936',12,[15,0,55,0,85,22,tip,0]);
      vein(g,'#ff486d',3,[15,0,55,0,85,22,tip,0]);
      vein(g,'#ff587b',1.5,[60,7,79,7,74,-12,tip-12,-19]);
      sphere(g,tip,0,5,'#ff5483');
    }
    sphere(g,0,0,61,'#cb073b');
    for(let i=0;i<7;i++) {
      g.rotate(TAU/7);
      sphere(g,34,0,15,'#fe235d');
    }
    flare(g,0,0,39,'#ffba55');
    sphere(g,0,0,20,'#ffb985');
  }
  g.restore();
  return true;
}
