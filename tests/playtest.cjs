// Run with node tests/playtest.cjs from the project root.
// Exercise game logic without a renderer or persistent browser state.
const vm = require("node:vm"),fs = require("node:fs");
const noop=()=>{};
function element(){
  return {dataset:{},style:{setProperty:noop},classList:{toggle:noop},getContext:()=>({fillRect:noop}),focus:noop,append:noop,querySelector:element,querySelectorAll:()=>[],replaceChildren:noop,setAttribute:noop,firstElementChild:{focus:noop,replaceChildren:noop,style:{}},lastElementChild:{style:{}}};
}
const elements={};
const doc={addEventListener:noop,createElement:element,getElementById:id=>elements[id]??=element(),querySelectorAll:()=>[]};
const context={Image:class {},document:doc,window:{addEventListener:noop},innerWidth:1280,innerHeight:720,console,performance,requestAnimationFrame:noop};
vm.runInNewContext(["pixels.js","reef.js","game.js","biology.js","editor.js","expedition.js","evolution.js","defenders.js"].map(path=>fs.readFileSync(path,"utf8")).join("\n")+`

paintChamber=()=>{};


let seed=38;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
openEditor=()=>{};
function inventory() {return Object.keys(parts).map(k=>(player.bag[k]||0)+countPart(k)).join(',')}
startExpedition();
for(const id in parts)stow(id);
const before=inventory();
const names=new Set();
for(const recipe of recipes){
  assemble(recipe);
  const c=player.combos.find(x=>x.name===recipe.name);
  if(!c||inventory()!==before) throw Error(recipe.name+" fit failed");
  enterChamber(11);
  const foe=run.enemies[0];
  Object.assign(foe,{x:player.x+80,y:player.y});
  discharge(c,foe);
  if(!(foe.hp<foe.max || run.shots.length || run.pools.length))throw Error(c.name+' no effect');
  names.add(c.name);
}
console.log(names.size,'recipes fired, no missing parts');
for(const id in forms) {
 startExpedition(id);enterChamber(3);
 run.enemies[0].hp=0;
 Object.assign(player,{x:run.enemies[0].x,y:run.enemies[0].y});
 reap(.01);
 if(mode!=='forms'||!player.evolved)throw Error('Evolution');
 const fitted=player.slots.join();
 evolveInto('fungus');
 if(player.form!=='fungus'||player.slots.join()!==fitted||mode!=='playing')throw Error('body');
 player.genes=new Set(Object.keys(genes));syncBody();
 const orbit=player.orbit;
 player.genes.clear();syncBody();
 if(player.orbit!==orbit-1)throw Error("reset");
}
console.log('all 4 evolutions, retained loadouts, reset genes');

updateEditor=()=>{};
const routes=[
  [0,1,3,4,5,7,10,8,11],
  [0,2,3,4,6,7,9,8,11],
  rushRoute
];
const upgrades=['slip','surge','echo','armor','repair','shield','fury','rush','overload'];
for(const id in forms) for(const route of routes) {
  const rush=route===rushRoute;
  startExpedition(id,rush);
  if(!rush) assemble(comboFor('blade','bomb'));
  for(const n of route) {
    if(n!==route[0]) {
      if(!gateOpen(n) || !run.cleared.has(run.room)) throw Error('Route blocked at '+n);
      if(rush) {
        updateObjective();
        interact();
      } else enterChamber(n);
    }
    if(run.room!==n) throw Error('Gate failed at '+n);
    if(player.dna>player.genes.size) {
      player.genes.add(upgrades[player.genes.size]);
      syncBody();
    }
    if(n===4 && run.bank>=15) {
      buyPart('arc');
      pickPart(5);
    }
    let elapsed=0;
    while(mode==="playing" && run.room===n && !run.cleared.has(n) && elapsed<95) {
      const t=elapsed*1.14;
      const x=155*Math.cos(t)-player.x, y=155*Math.sin(t)-player.y;
      keys.clear();
      if(Math.abs(x)>8)keys.add(x>0?"KeyD":"KeyA");
      if(Math.abs(y)>8)keys.add(y>0?"KeyS":"KeyW");
      if(player.charge>=100 && nearest(player,300)) surge();
      if(nearest(player,86)) dash();
      updateExpedition(1/90);elapsed+=1/90;
    }

    if(mode==='forms') evolveInto(id);
    if(!run.cleared.has(n)) throw Error(id+' failed in '+room().name+' at '+elapsed);
  }
  if(mode!=='ended') throw Error('Heart did not finish the run');
  console.log(id,route.join(' → '),player.hp+' hp left');
}
`,context);
