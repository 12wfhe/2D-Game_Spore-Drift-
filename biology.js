'use strict';

const tissue = new Image();
tissue.src='tissue.png';
tissue.onload=()=>{ if(run?.expedition) paintChamber(); };

function oval(g,x,y,w,h,fill,edge,weight=1) {
  g.beginPath();
  g.ellipse(x,y,w,h,0,0,TAU);
  g.fillStyle=fill;
  g.fill();
  if(edge) {
    g.strokeStyle=edge;
    g.lineWidth=weight;
    g.stroke();
  }
}
function vein(g,color,weight,points) {
  g.strokeStyle=color;
  g.lineWidth=weight;
  g.beginPath();
  g.moveTo(points[0],points[1]);
  g.bezierCurveTo(...points.slice(2));
  g.stroke();
}
function sphere(g,x,y,r,color) {
  const gradient=g.createRadialGradient(x-r*.3,y-r*.4,.1,x,y,r);
  gradient.addColorStop(0,'#ffffff');
  gradient.addColorStop(.28,color);
  gradient.addColorStop(.8,color+'99');
  gradient.addColorStop(1,'#141530');
  oval(g,x,y,r,r,gradient,color,.9);
}
function flare(g,x,y,r,color) {
  const gradient=g.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color);
  gradient.addColorStop(1,color.slice(0,7)+'00');
  g.fillStyle=gradient;
  g.fillRect(x-r,y-r,2*r,2*r);
}
function trail(g,x,y,len,amplitude,phase,color,weight) {
  for(let i=0;i<3;i++) {
    vein(g,color,weight*(1-i*.28),[x,y,x-len*.38,y+amplitude*Math.cos(phase+i*.28),
      x-len*.6,y-amplitude*Math.sin(phase),x-len,y+amplitude*.6*Math.sin(phase+i*.32)]);
  }
}

// The same six anchor points drive the editor, the creature and its muzzles.
function mount(slot) {
  const side=slot%2?1:-1;
  return {x:15-15*Math.floor(slot/2),y:side*12,side};
}
function organism(g,time,slots,form=player.form) {
  g.save();
  g.lineCap='round';
  if(form!=='bacterium') {
    drawFormBody(g,time,form);
  } else {
  for(let i=-2;i<=2;i++) trail(g,-20,i*3,53+i*6,18,time*5+i,'#49eafa99',1.25);
  for(const sign of [-1,1]) {
    const bend=sign*(26+3*Math.sin(time*4));
    const claw=[18,sign*5,42,bend,50,bend,63,sign*9];
    vein(g,'#54932d',4.4,claw);
    vein(g,'#ecff95',1.8,claw);
    if(run?.expedition && player.evolved) {
      vein(g,'#7affe5',3,[17,sign*9,31,bend*1.6,50,bend*1.4,61,sign*23]);
      sphere(g,61,sign*23,3,'#e7ff86');
    }
    for(let i=0;i<3;i++) vein(g,'#daffd8',.52,[23,sign*6,32,sign*10,41,sign*i*5,42+i*4,sign*(3+i*5)]);
  }
  const body=g.createLinearGradient(0,-16,0,16);
  body.addColorStop(0,'#adfff2');
  body.addColorStop(.22,'#07a3a2');
  body.addColorStop(.6,'#064964');
  body.addColorStop(1,'#37edbd');
  oval(g,0,0,32,16,body,'#9bfff1',1.2);
  for(let i=-2;i<=2;i++) {
    vein(g,'#9afdedaa',.56,[-26,0,-12,i*8,15,-i*6,27,0]);
    sphere(g,i*10,Math.sin(time+i)*4,2.1,'#63edda');
  }
  }
  for(const [index,id] of slots.entries()) {
    if(!id) continue;
    const {x,y,side}=mount(index);
    const color=parts[id].color;
    g.save();
    g.translate(x,y);
    g.scale(1,side);
    g.rotate(Math.sin(time*4+index)*.08);
    if(id==='fin') {
      trail(g,0,0,52,17,time*6+index,color,3);
    } else if(id==='blade') {
      vein(g,color,5,[0,0,2,27,22,32,43,22]);
      vein(g,'#ffffff',1,[0,0,2,27,22,32,43,22]);
    } else if(id==='shell' || id==='heart') {
      oval(g,0,6,9,13,color+'66',color,1.3);
      sphere(g,0,9,5,color);
    } else {
      vein(g,color,6,[0,0,1,7,10,14,20,14]);
      vein(g,'#ffffffac',1.6,[0,0,1,7,10,14,20,14]);
      sphere(g,21,14,id==='bomb'?6:4,color);
    }
    sphere(g,0,0,4,color);
    g.restore();
  }
  flare(g,4,0,16,'#ffb900cc');
  sphere(g,4,0,6+Math.sin(time*3)*.65,'#ffbb34');
  g.restore();
}

function drawMicrobe(e,t,g=ctx) {
  if(drawSpecialEnemy(e,t,g)) return;
  const color=foes[e.type].color;
  const r=e.r;
  g.save();
  g.translate(e.x,e.y);
  g.rotate(angleTo(e,player));
  g.lineCap='round';
  if(e.flash>0) g.filter='brightness(210%)';
  if(e.segments) {
    g.save();
    g.rotate(-angleTo(e,player));
    g.translate(-e.x,-e.y);
    for(let i=e.segments.length-1;i>=0;i--) {
      const seg=e.segments[i];
      if(e.type==='worm') {
        const prev=e.segments[i-1] || e;
        g.lineWidth=seg.r*2;
        g.strokeStyle=i%2?'#784bc5':'#64cfff';
        g.beginPath();
        g.moveTo(prev.x,prev.y);
        g.lineTo(seg.x,seg.y);
        g.stroke();
        flare(g,seg.x,seg.y,seg.r*1.65,'#6cfaff99');
      } else {
        sphere(g,seg.x,seg.y,seg.r,'#8e358f');
        sphere(g,seg.x+4,seg.y-3,seg.r*.28,'#ff91f7');
      }
    }
    g.restore();
  }
  if(e.type==='jelly' || e.type==='worm' || e.type==='ray') {
    for(let i=-3;i<=3;i++) trail(g,-r*.45,i*r*.18,r*(1.9+Math.cos(i)),r*.85,t*5+i,color+'bb',2.4);
  }
  const spikes=e.type==='mite'?11:e.type==='ray'?3:7;
  for(let i=0;i<spikes;i++){
    g.rotate(TAU/spikes);
    const sway=Math.sin(t*4+i);
    const end=r*(e.type==='jelly'?1.65:1.26);
    vein(g,color,r*.12,[r*.57,0,r*.88,sway*7,r,sway*9,end,sway*6]);
    oval(g,end,sway*6,r*.08,r*.08,'#fff');
  }
  flare(g,0,0,r*1.65,color+'80');
  oval(g,0,0,r,r*.86,'#201432cc',color,2);
  oval(g,0,0,r*.9,r*.77,color+'47',color+'aa');
  for(let i=0;i<8;i++) {
    const a=TAU*i/8+t*.6;
    sphere(g,Math.cos(a)*r*.69,Math.sin(a)*r*.55,r*.12,color);
  }
  sphere(g,r*.14,0,r*.42,color);
  if(e.boss) {
    g.rotate(Math.PI/2);
    for(const s of [-1,1]) vein(g,'#fcfff0',2,[0,-r*.4,s*r*.58,-r*.2,s*r*.54,r*.52,0,r*.32]);
  }
  g.restore();
}

function wallDistance(angle) {
  const k=run.room;
  return room().radius*(1+.1*Math.sin(angle*3+k)+.07*Math.cos(angle*5-k)+.04*Math.sin(angle*8+2*k));
}
function confine(obj) {
  const a=Math.atan2(obj.y,obj.x);
  const max=wallDistance(a)-obj.r-9;
  if(Math.hypot(obj.x,obj.y)>max) {
    obj.x=max*Math.cos(a);
    obj.y=max*Math.sin(a);
  }
  for(const rock of run.rocks) {
    const gap=distance(obj,rock);
    if(gap<rock.r+obj.r) {
      const dir=angleTo(rock,obj);
      obj.x=rock.x+Math.cos(dir)*(rock.r+obj.r);
      obj.y=rock.y+Math.sin(dir)*(rock.r+obj.r);
    }
  }
}

function paintChamber() {
  const layer=document.createElement('canvas');
  layer.width=layer.height=1920;
  const g=layer.getContext('2d');
  g.translate(960,960);
  const zone=room();
  const color=zone.color;
  const rim=new Path2D();
  for(let i=0;i<=420;i++) {
    const a=TAU*i/420;
    const radius=wallDistance(a);
    rim.lineTo(radius*Math.cos(a),radius*Math.sin(a));
  }
  rim.closePath();
  g.fillStyle='#08071a';
  g.fillRect(-960,-960,1920,1920);
  for(let i=0;i<4300;i++) {
    const x=rand(-920,920),y=rand(-920,920);
    const dist=Math.hypot(x,y)-wallDistance(Math.atan2(y,x));
    if(dist < -50 || dist>370) continue;
    const r=rand(12,46);
    oval(g,x,y,r,r*.83,'#100d25',color+'42',2);
    flare(g,x-r*.22,y-r*.35,r,color+'38');
    oval(g,x-r*.22,y-r*.4,r*.36,r*.12,color+'20');
  }
  g.save();
  g.clip(rim);
  g.fillStyle=zone.base;
  g.fillRect(-900,-900,1800,1800);
  if(tissue.complete && tissue.naturalWidth) {
    g.globalCompositeOperation='luminosity';
    g.globalAlpha=.72;
    g.drawImage(tissue,-820,-820,1640,1640);
    g.globalAlpha=1;
    g.globalCompositeOperation='source-over';
  }
  for(let i=0;i<32;i++) {
    const x=rand(-680,680),y=rand(-680,680);
    flare(g,x,y,rand(70,220),color+'28');
    oval(g,x,y,rand(40,120),rand(30,80),'#02010d28',color+'10',3);
  }
  for(let i=0;i<1600;i++) {
    const x=rand(-700,700),y=rand(-700,700);
    const r=rand(.4,2.4);
    oval(g,x,y,r,r,Math.random()<.2?'#ffecca44':color+'47');
  }
  g.restore();
  g.shadowColor=color;
  g.shadowBlur=15;
  g.strokeStyle=color+'77';
  g.lineWidth=15;
  g.stroke(rim);
  g.strokeStyle=color;
  g.lineWidth=2;
  g.stroke(rim);
  g.shadowBlur=0;
  for(let i=0;i<840;i++) {
    const a=rand(0,TAU),d=wallDistance(a);
    g.save();
    g.rotate(a);
    g.translate(d,0);
    const len=rand(3,27);
    vein(g,color+'88',rand(1,3),[2,0,-len*.3,0,-len*.65,5,-len,rand(-7,7)]);
    if(i%7===0) sphere(g,-len,0,rand(2,5),color);
    g.restore();
  }
  for(const rock of run.rocks) {
    const {x,y,r}=rock;
    oval(g,x,y,r,r,'#0e0920',color+'af',3);
    for(let i=0;i<80;i++) {
      const a=i*2.4,d=r*.84*Math.sqrt(i/80);
      const px=x+d*Math.cos(a),py=y+d*Math.sin(a);
      oval(g,px,py,r*.14,r*.13,'#160d27',color+'46');
      flare(g,px-2,py-4,r*.14,color+'42');
    }
  }
  run.backdrop=layer;
}
