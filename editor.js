'use strict';

const parts={
  beam:{name:'Prism ray',symbol:'↗',color:'#65edf9',price:14,info:'A piercing beam deals 3 damage every 0.6 seconds.'},
  spray:{name:'Spore gun',symbol:'✧',color:'#ff839b',price:10,info:'Rapid spores deal 2 damage every 0.28 seconds.'},
  bomb:{name:'Burst sac',symbol:'✺',color:'#ffbd67',price:14,info:'A slow shell hits everything within its blast for 7 damage.'},
  blade:{name:'Crescent',symbol:'☽',color:'#99ff92',price:9,info:'Slash for 9 damage. A matched pair launches a travelling blade.'},
  fin:{name:'Flagellum',symbol:'≈',color:'#73a7ff',price:7,info:'Swim 18% faster and shorten the dash cooldown.'},
  shell:{name:'Carapace',symbol:'⬡',color:'#c6a2ff',price:9,info:'An orbiting plate intercepts incoming shots.'},
  heart:{name:'Ventricle',symbol:'♥',color:'#ff6a92',price:8,info:'Add two health segments. Heal one extra after clearing a room.'},
  arc:{name:'Arc gland',symbol:'ϟ',color:'#ffee7e',price:15,info:'Chain lightning strikes up to three nearby targets every second.'},
  venom:{name:'Bile needle',symbol:'✴',color:'#bcff52',price:12,info:'A piercing green ray leaves damaging acid pools.'}
};
const countPart=id=>player.slots.filter(part=>part===id).length;
function syncBody() {
  const max=forms[player.form].hp+2*countPart('heart')+(hasGene('armor')?2:0)-(hasGene('fury')?1:0);
  player.hp=Math.min(max,player.hp);
  player.max=max;
  player.speed=forms[player.form].speed*(1+.18*countPart('fin'));
  player.delay=1.6/(1+.24*countPart('fin')+(hasGene('slip') ? .4 : 0));
  player.orbit=countPart('shell')+(hasGene('shield')?1:0);
  for(const [i,id] of player.slots.entries()) {
    if(id) player.timers[i]=Math.max(.09,player.timers[i]);
  }
  syncCombos();
  refreshVitals();
}
function expeditionGuide(back) {
  dialog('manual','Expedition',`
    <p>Fight through the host to the Heart. Clear chambers to unlock gates and earn DNA for your plasmid tree.</p>
    <p class="desktop"><strong>WASD</strong> move · <strong>Mouse or arrows</strong> aim<br>
    <strong>Space</strong> dash · <strong>Q</strong> surge · <strong>Esc</strong> pause<br>
    <strong>E / Tab</strong> editor · <strong>M</strong> map · <strong>F</strong> interact · <strong>G</strong> plasmids</p>
    <p class="touch">Drag left to swim, drag right to aim. Tap the right side to dodge. Tap Editor or Map to pause and plan.</p>
    <p>Release aim for automatic fire. Dash through bullets. Fill the helix by hunting, then use Surge to blast nearby enemies.</p>
    <p>Tap or drag parts onto sockets. Identical weapons fire faster. Mix weapons on one row for special attacks. Open Combos in the editor for recipes.</p>`,
    [['Back',back,'primary']]);
}
function pauseExpedition() {
  dialog('paused','Paused',`<p>${room().name} · ${run.score} points · ${run.bank} cells</p>`,[
    ['Resume',()=>show('playing'),'primary'],['Cell editor',openEditor],['Chamber map',openMap],
    ['How to play',()=>expeditionGuide(pauseExpedition)],
    [muted?'Enable sounds':'Mute sounds',()=>{$('sound').click();pauseExpedition()}],
    [run.rush?'Restart boss rush':'Restart expedition',()=>startExpedition(player.form,run.rush)],['Main menu',home]]);
}
function expeditionKey(event) {
  const code=event.code==='Tab' && ['editor','playing'].includes(mode)?'KeyE':event.code;
  if(event.code==='Tab' && code==='KeyE') event.preventDefault();
  if(mode==='plasmids' && code==='KeyG') {show('playing');return true}
  if((mode==='editor' && code==='KeyE') || (mode==='atlas' && code==='KeyM')){
    show('playing');
    return true;
  }
  if(mode!=='playing') return false;
  const action={KeyE:openEditor,KeyM:openMap,KeyF:interact,KeyQ:surge,KeyG:openPlasmids}[code];
  if(!action) return false;
  action();
  return true;
}

let selectedPart=null;
function openEditor() {
  selectedPart=null;
  dialog('editor','Cell editor',`
    <div id="editorGrid">
      <div id="specimen"><canvas id="bodyArt" width="510" height="510"></canvas></div>
      <div><b id="balance"></b><div id="inventory"></div>
        <p id="detail"></p>
        <button id="recycle">Recycle</button>
      </div>
    </div><div id="linksActive"></div>`,[['Combos',openRecipes],['Return to chamber',()=>show('playing'),'primary']]);
  $('recycle').onclick=recycle;
  updateEditor();
}
function drawEditor(time) {
  const g=$('bodyArt').getContext('2d');
  g.clearRect(0,0,510,510);
  g.save();
  g.translate(255,255);
  g.rotate(-Math.PI/2);
  g.scale(3.15,3.15);
  for(const radius of [37,56,73]) oval(g,0,0,radius,radius,'transparent','#98cefa22',.35);
  organism(g,time,player.slots);
  for(let i=0;i<6;i++) {
    const {x,y}=mount(i);
    vein(g,'#cbfff766',.6,[x,y,x*1.6,y*2.7,x*2,y*3.5,x*2.8,y*4.5]);
  }
  g.restore();
}
function partAt(source) {
  return typeof source==='number'?player.slots[source]:source;
}
function stow(id) {
  if(id) player.bag[id]=(player.bag[id] || 0)+1;
}
function removePart(source) {
  if(typeof source==='number') player.slots[source]=null;
  else if(--player.bag[source]===0) delete player.bag[source];
}
function recycle() {
  const id=partAt(selectedPart);
  if(!id) return;
  removePart(selectedPart);
  run.bank+=Math.floor(parts[id].price/2);
  changedBody();
}
function changedBody() {
  selectedPart=null;
  syncBody();
  updateEditor();
  tone(480,1060,.17);
}
function pickPart(source) {
  const id=partAt(source);
  if(selectedPart!==null && typeof source==='number' && source!==selectedPart) {
    const incoming=partAt(selectedPart);
    if(typeof selectedPart==='number') player.slots[selectedPart]=id;
    else {
      removePart(selectedPart);
      stow(id);
    }
    player.slots[source]=incoming;
    return changedBody();
  }
  selectedPart=id && selectedPart!==source ? source:null;
  updateEditor();
}
function makePartButton(source) {
  const el=document.createElement('button');
  const id=partAt(source);
  const item=parts[id];
  const slot=typeof source==='number';
  el.style.setProperty('--ink',item?.color || '#89a5bb');
  el.classList.toggle('selected',source===selectedPart);
  if(slot) {
    el.dataset.slot=source;
    el.style.left=source%2?'83%':'17%';
    el.style.top=(24+26*Math.floor(source/2))+'%';
    el.textContent=item?.symbol || '+';
    el.setAttribute('aria-label','Socket '+(source+1)+' · '+(item?.name || 'Empty'));
  } else {
    el.innerHTML=`<span>${item.symbol} ${item.name}</span>× ${player.bag[id]}`;
  }
  el.onclick=()=>pickPart(source);
  if(!id) return el;
  el.onpointerdown=e=>{
    if(e.button!==0) return;
    el.setPointerCapture(e.pointerId);
    let ghost;
    el.onpointermove=move=>{
      if(!ghost && Math.hypot(move.clientX-e.clientX,move.clientY-e.clientY)<7) return;
      if(!ghost) {
        ghost=document.createElement('span');
        ghost.id='dragPart';
        ghost.style.color=item.color;
        ghost.textContent=item.name;
        stage.append(ghost);
      }
      ghost.style.left=move.clientX+'px';
      ghost.style.top=move.clientY+'px';
    };
    el.onlostpointercapture=el.onpointercancel=el.onpointerup=up=>{
      el.onpointermove=el.onlostpointercapture=el.onpointercancel=el.onpointerup=null;
      if(!ghost) return;
      ghost.remove();
      el.onclick=null;
      if(up.type==='pointerup'){
        selectedPart=source;
        const dest=document.elementFromPoint(up.clientX,up.clientY)?.closest('button');
        if(dest?.dataset.slot!==undefined) return pickPart(Number(dest.dataset.slot));
        if(dest?.id==='recycle') return recycle();
        if(slot && document.elementFromPoint(up.clientX,up.clientY)?.closest('#inventory')) {
          stow(id);
          removePart(source);
          return changedBody();
        }
      }
      updateEditor();
    };
  };
  return el;
}
function updateEditor() {
  $('specimen').querySelectorAll('button').forEach(button=>button.remove());
  player.slots.forEach((_,i)=>$('specimen').append(makePartButton(i)));
  $('inventory').replaceChildren(...Object.keys(player.bag).map(makePartButton));
  if(!$('inventory').children.length) $('inventory').textContent='No spare parts';
  $('balance').textContent=run.bank+' cells · '+player.slots.filter(Boolean).length+'/6 fitted';
  $('linksActive').textContent=player.combos.length?'Linked · '+player.combos.map(c=>c.name).join('  /  '):'Open Combos to link different weapons.';
  const item=parts[partAt(selectedPart)];
  const pairs=[0,2,4].filter(i=>player.slots[i] && player.slots[i]===player.slots[i+1] && !['heart','fin','shell'].includes(player.slots[i]));
  $('detail').textContent=item?item.name+' · '+item.info+' Select a socket to fit or swap.':
    'Tap or drag parts to fit, swap or recycle. '+(pairs.length?'Paired · '+pairs.map(i=>parts[player.slots[i]].name).join(', ')+' fires 25% faster.':'Mix weapons across a row to trigger combos.');
  $('recycle').disabled=!item;
  $('recycle').textContent=item?'Recycle · +'+Math.floor(item.price/2)+' cells':'Recycle';
}

function buyPart(id) {
  const item=parts[id];
  if(run.bank<item.price) return;
  run.bank-=item.price;
  stow(id);
  tone(540,1250,.23);
  refreshVitals();
  openEditor();
  pickPart(id);
}
function openShop() {
  dialog('shop','Cell exchange',`<p><strong>${run.bank} cells</strong> · Buy a part, then fit it in the editor.</p>
    <div id="stock"></div>`,[['Cell editor',openEditor,'primary'],['Return to chamber',()=>show('playing')]]);
  for(const [id,item] of Object.entries(parts)) {
    const el=document.createElement('button');
    el.style.setProperty('--ink',item.color);
    el.innerHTML=`<span>${item.symbol} ${item.name}</span><small>${item.info}</small><b>${item.price} cells</b>`;
    el.disabled=run.bank<item.price;
    el.onclick=()=>buyPart(id);
    $('stock').append(el);
  }
}
function drawNetwork() {
  const g=$('routes').getContext('2d');
  for(const [a,b] of links) {
    const begin=chambers[a],end=chambers[b];
    g.lineWidth=5;
    g.strokeStyle=run.cleared.has(a)||run.cleared.has(b)?'#71e5cb':'#514266';
    g.beginPath();
    g.moveTo(begin.u*10,begin.v*6);
    g.lineTo(end.u*10,end.v*6);
    g.stroke();
  }
}
function openMap() {
  const open=run.cleared.has(run.room);
  const actions=[['Return to chamber',()=>show('playing'),'primary']];
  if(open) actions.unshift(['Cell exchange · '+run.bank+' cells',openShop]);
  if(run.rush) return openRushMap(actions);
  dialog('atlas','Chamber map',`
    <p>${open?'Choose a connected chamber or revisit any cleared one.':'Defeat the defenders to open the gates.'}</p>
    <div id="network"><canvas id="routes" width="1000" height="600"></canvas></div>`,
    actions);
  drawNetwork();
  chambers.forEach((zone,i)=>{
    const el=document.createElement('button');
    el.style.left=zone.u+'%';
    el.style.top=zone.v+'%';
    el.style.setProperty('--ink',zone.color);
    if(i===run.room) el.className='here';
    el.textContent=(run.cleared.has(i)?'✓ ':zone.boss?'◆ ':'')+zone.name;
    el.disabled=i===run.room || !open || !gateOpen(i);
    el.onclick=()=>enterChamber(i);
    $('network').append(el);
  });
}

function openRushMap(actions) {
  const tips={
    jelly:'Slip between the three warning lines.',
    scolex:'Sidestep its charge, then attack the tail.',
    giant:'Weave through the spiral and avoid orange mines.',
    worm:'Dash across the lightning before it strikes.',
    heart:'Leave the crossing point when the red lines appear.'
  };
  dialog('atlas','Boss rush','<div id="gauntlet"></div>',actions);
  for(const n of rushRoute) {
    const zone=chambers[n], type=zone.boss, boss=foes[type];
    const el=document.createElement('button');
    const ready=run.cleared.has(run.room) && gateOpen(n);
    el.disabled=!ready;
    el.style.setProperty('--ink',boss.color);
    const status=run.cleared.has(n)?'✓':run.room===n?'Here':ready?'Enter':'';
    el.innerHTML=`<canvas width="210" height="152" aria-hidden="true"></canvas>
      <span>${zone.name} · ${boss.name}<small>${tips[type]}</small></span><b>${status}</b>`;
    el.onclick=()=>enterChamber(n);
    $('gauntlet').append(el);
    const g=el.querySelector('canvas').getContext('2d');
    g.translate(105,76);
    const zoom=type==='heart'?.5:48/boss.r;
    g.scale(zoom,zoom);
    g.rotate(-angleTo({x:0,y:0},player));
    drawMicrobe({...boss,x:0,y:0,boss:true,phase:0,type},1,g);
  }
}
