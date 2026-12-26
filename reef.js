'use strict';

const cores = [
  {id:'spore', name:'Ripple', icon:'crystal', color:'#42ffdb', rate:.175, speed:750, damage:1,
    description:'Rapid fire. Every fourth volley fans out into three shots.'},
  {id:'spark', name:'Volt', icon:'bolt', color:'#ffdc57', rate:.34, speed:850, damage:2,
    description:'Lightning jumps from the first target to two nearby enemies.'},
  {id:'nova', name:'Nova', icon:'nova', color:'#ff86da', rate:.47, speed:590, damage:3,
    description:'Lob a heavy star that explodes on impact and hits a whole cluster.'}
];
let activeCore = cores[0];
let previewCore;
try {
  activeCore = cores.find(c=>c.id===localStorage.getItem('drift.core')) || cores[0];
} catch {}

function openLab() {
  previewCore = activeCore;
  dialog('lab','Spore Lab',`
    <canvas id="preview" width="360" height="116" aria-label="Weapon preview"></canvas>
    <div id="cores">${cores.map(c=>`<button data-core="${c.id}" style="--glow:${c.color}"><i data-icon="${c.icon}"></i>${c.name}</button>`).join('')}</div>
    <p id="description" aria-live="polite"></p>`,
    [['Equip & Play',()=>{
      activeCore=previewCore;
      try {localStorage.setItem('drift.core',activeCore.id)} catch {}
      start();
    },'primary'],['Back',home]]);
  for(const button of $('cores').children) {
    button.onclick=()=>{
      selectCore(cores.find(c=>c.id===button.dataset.core));
      tone(420,980,.18);
    };
  }
  selectCore(activeCore);
}
function selectCore(core) {
  previewCore=core;
  $('description').textContent=core.description;
  for(const button of $('cores').children)
    button.setAttribute('aria-pressed',String(button.dataset.core===core.id));
}

function drawStar(g,x,y,angle,color) {
  g.save();
  g.translate(x,y);
  g.rotate(angle);
  g.shadowColor=color;
  g.shadowBlur=14;
  g.fillStyle=color;
  g.beginPath();
  for(let i=0;i<10;i++) {
    const r=i%2===0?14:7;
    g.lineTo(r*Math.cos(i*TAU/10),r*Math.sin(i*TAU/10));
  }
  g.fill();
  g.fillStyle='#fffbec';
  g.fillRect(-3,-3,6,6);
  g.restore();
}

function drawLab(time) {
  const panel=$('preview');
  const g=panel.getContext('2d');
  const core=previewCore;
  const phase=time%1;
  g.imageSmoothingEnabled=false;
  g.clearRect(0,0,panel.width,panel.height);
  g.fillStyle=core.color;
  for(let i=0;i<33;i++) {
    g.globalAlpha=.18+.15*Math.sin(i+time);
    g.fillRect((360+i*47-time*9%360)%360, (i*37)%116,2,2);
  }
  g.globalAlpha=1;
  const frame=Math.floor(time*8)%6;
  g.shadowColor=core.color;
  g.shadowBlur=14;
  g.drawImage(sprites[core.id][frame],10,Math.round(20+4*Math.sin(time*4)),76,76);
  g.shadowBlur=0;
  for(const [x,y] of [[255,58],[315,25],[315,91]]) {
    g.drawImage(sprites.hunter[frame],x-19,y-19,38,38);
  }
  g.shadowBlur=10;
  g.strokeStyle=core.color;
  g.lineWidth=3;
  if(core.id==='spore') {
    for(let i=0;i<4;i++) {
      const t=(phase+i/4)%1;
      const n=i===0?1:0;
      for(let j=-n;j<=n;j++) g.fillRect(76+170*t,55+j*t*29,10,5);
    }
  } else if(phase<.6 && core.id==='nova') {
    drawStar(g,76+phase*280,58,time*6,core.color);
  } else if(phase<.6) {
    g.beginPath();
    g.arc(76+phase*280,58,5,0,TAU);
    g.fill();
  } else if(core.id==='spark') {
    for(const dy of [-1,1]) {
      g.beginPath();
      g.moveTo(255,58);
      for(let i=1;i<=6;i++) g.lineTo(255+i*10,58+dy*i*5+Math.sin(i*8+time*53)*7);
      g.stroke();
    }
  } else {
    g.globalAlpha=1-(phase-.6)*2.5;
    g.beginPath();
    g.arc(255,58,(phase-.6)*200,0,TAU);
    g.stroke();
  }
  g.globalAlpha=1;
  g.shadowBlur=0;
}

const regions = ['Glow Gardens','Amber Shelf','Frost Chasm','Violet Bloom','Crown Trench'];
const currents = ['#21bfc6','#ee9943','#3c88ff','#b15cff','#ed347f'];
function drawWater(ctx,w,h,time,wave) {
  const color=currents[wave-1];
  const light=ctx.createRadialGradient(w*.53,h*.42,0,w*.5,h*.45,Math.max(w,h)*.61);
  light.addColorStop(0,color+'2b');
  light.addColorStop(.68,color+'10');
  light.addColorStop(1,'#00001440');
  ctx.fillStyle=light;
  ctx.fillRect(0,0,w,h);
  for(let i=0;i<21;i++){
    const x=(i*.382%1)*w+Math.cos(i+time*.23)*18;
    const y=h+100-((i*.737%1)*(h+200)+time*(6+i%9))%(h+200);
    const r=9+(i*29%62);
    ctx.fillStyle=color+'0a';
    ctx.strokeStyle=color+'26';
    ctx.lineWidth=1.5;
    ctx.beginPath();
    for(let n=0;n<40;n++) {
      const a=TAU*n/40;
      const size=r*(1+.085*Math.cos(a*5+i+time));
      ctx.lineTo(x+Math.cos(a)*size,y+Math.sin(a)*size);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x+r*.16,y-r*.16,r*.42,0,TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x,y,r*.84,3.8,4.32);
    ctx.stroke();
  }
}

function addPulse(at,color,radius,duration=.36) {
  run.effects.push({x:at.x,y:at.y,color,radius,duration,life:duration});
}
function lightning(from,to) {
  const points=[];
  for(let i=0;i<=8;i++) {
    const jitter=i===0 || i===8?0:11;
    points.push([from.x+(to.x-from.x)*i/8+rand(-jitter,jitter),
      from.y+(to.y-from.y)*i/8+rand(-jitter,jitter)]);
  }
  run.effects.push({points,color:activeCore.color,duration:.19,life:.19});
}
function drawEffects(ctx) {
  ctx.save();
  for(const fx of run.effects) {
    const fade=fx.life/fx.duration;
    ctx.globalAlpha=fade;
    ctx.shadowColor=fx.color;
    ctx.shadowBlur=11;
    if(fx.label) {
      ctx.font='25px Jersey,monospace';
      ctx.fillStyle=fx.color;
      ctx.textAlign='center';
      ctx.fillText(fx.label,fx.x,fx.y-25-(1-fade)*43);
      continue;
    }
    ctx.beginPath();
    if(fx.sweep!==undefined) {
      ctx.arc(fx.x,fx.y,140-fade*68,fx.sweep-2*fade,fx.sweep+3*(1-fade));
    } else if(fx.points) {
      for(const [x,y] of fx.points) ctx.lineTo(x,y);
    } else {
      ctx.arc(fx.x,fx.y,fx.radius*(1-fade*fade),0,TAU);
      ctx.fillStyle=fx.color+'25';
      ctx.fill();
    }
    ctx.strokeStyle=fx.color;
    ctx.lineWidth=1+fade*5;
    ctx.stroke();
    ctx.lineWidth=1.5;
    ctx.strokeStyle='white';
    ctx.stroke();
  }
  ctx.restore();
}

function hit(enemy,damage) {
  enemy.hp-=damage;
  enemy.flash=.085;
}
function impact(shot,enemy) {
  hit(enemy,player.damage);
  burst(shot,activeCore.color,5);
  if(activeCore.id==='nova'){
    addPulse(shot,activeCore.color,110);
    for(const other of run.enemies) {
      if(other!==enemy && distance(shot,other)<110+other.r) hit(other,player.damage);
    }
    tone(155,50,.22,.07,'triangle');
  }
  if(activeCore.id==='spark'){
    const struck=new Set([enemy]);
    let previous=enemy;
    for(let jump=0;jump<2;jump++) {
      let next=null;
      let nearest=235;
      for(const other of run.enemies) {
        const d=distance(previous,other);
        if(!struck.has(other) && other.hp>0 && d<nearest) {
          nearest=d;
          next=other;
        }
      }
      if(!next) break;
      struck.add(next);
      lightning(previous,next);
      hit(next,player.damage);
      previous=next;
    }
  }
}

function dashBurst() {
  const color=activeCore.color;
  addPulse(player,color,136,.42);
  burst(player,color,18);
  for(const e of run.enemies) {
    if(touches(e,{x:player.x,y:player.y,r:136})) hit(e,5);
  }
  run.shots=run.shots.filter(s=>!s.hostile || distance(s,player)>136);
  tone(140,590,.15,.045,'triangle');
}

function touches(enemy,object) {
  if(distance(enemy,object)<enemy.r+object.r) return true;
  return enemy.tail?.some(link=>distance(link,object)<link.r+object.r);
}
function updateEel(e,dt,angle) {
  e.charge-=dt;
  if(e.charge<=-.48) {
    e.charge=3.8;
    e.lock=null;
    for(let i=0;i<8;i++) shoot(e,angle+i*TAU/8,150,true);
    addPulse(e,'#64e7ff',80);
  }
  if(e.charge<.78) {
    if(e.lock==null) {
      e.lock=angle;
      tone(220,780,.65,.04);
    }
    const speed=e.charge<=0?735:0;
    e.vx=Math.cos(e.lock)*speed;
    e.vy=Math.sin(e.lock)*speed;
    if(e.x<32 || e.x>width-32) e.vx=0;
    if(e.y<32 || e.y>height-32) e.vy=0;
  } else {
    const steer=angle+.73*Math.sin(run.time*3);
    e.vx=Math.cos(steer)*e.speed;
    e.vy=Math.sin(steer)*e.speed;
  }
  let head=e;
  for(const link of e.tail) {
    const d=distance(head,link);
    const spacing=(head.r+link.r)*.81;
    if(d>spacing) {
      link.x=head.x+(link.x-head.x)*spacing/d;
      link.y=head.y+(link.y-head.y)*spacing/d;
    }
    head=link;
  }
}
function drawEel(e) {
  if(e.charge<.78 && e.charge>0) {
    ctx.save();
    ctx.translate(e.x,e.y);
    ctx.rotate(e.lock);
    ctx.fillStyle='#ff537533';
    ctx.fillRect(0,-29,360,58);
    ctx.strokeStyle='#ff799e';
    ctx.lineWidth=3;
    ctx.setLineDash([12,8]);
    ctx.strokeRect(0,-29,360,58);
    ctx.restore();
  }
  for(let i=e.tail.length-1;i>=0;i--) {
    const s=e.tail[i];
    const color=e.flash>0?'#ffffff':e.charge<.78?'#ff88bb':'#6beefe';
    ctx.fillStyle='#143473';
    ctx.beginPath();
    ctx.arc(s.x,s.y,s.r,0,TAU);
    ctx.fill();
    ring(s.x,s.y,s.r,color);
    orb(s.x,s.y,Math.round(s.r*.55),color);
  }
}
