const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;


const icons = {
  lab:['...######...','....#..#....','....#..#....','....#..#....','...##..##...','..##.cc.##..','.##ccbbcc##.','.#cwcccbcc#.','.#cccccccc#.','.#ccbbccbc#.','..########..'],
  bolt:['.......yy...','......yy....','.....yy.....','....yyy.....','...yyyyyyy..','..yyyyyyy...','.....yyy....','....yyy.....','....yy......','...yy.......','..yy........'],
  nova:['.....rr.....','..r......r..','...r.rr.r...','....rrrr....','...rrwwrr...','rr.rrwwrr.rr','...rrwwrr...','....rrrr....','...r.rr.r...','..r......r..','.....rr.....'],
  play:['..##........','..####......','..######....','..########..','..##########','..##########','..########..','..######....','..####......','..##........'],
  book:['.####..####.','######.#####','##..####..##','##...##...##','##...##...##','##...##...##','##...##...##','##..####..##','#####..#####','....####....'],
  sound:['.....#......','....##..#...','...###...#..','######.#..#.','######..#.#.','######..#.#.','######.#..#.','...###...#..','....##..#...','.....#......'],
  muted:['.....#......','....##......','...###......','######.#...#','######..#.#.','######...#..','######..#.#.','...###.#...#','....##......','.....#......'],
  expand:['#####..#####','#####..#####','##........##','##........##','............','............','##........##','##........##','#####..#####','#####..#####'],
  shrink:['...##..##...','...##..##...','#####..#####','#####..#####','............','............','#####..#####','#####..#####','...##..##...','...##..##...'],
  pause:Array(10).fill('.####..####.'),
  cup:['..yyyyyyyy..','yyywyyyyyoyy','y.ywyyyyo..y','y.ywyyyyo..y','.yyoyyyyooy.','...oyyyoo...','....oyoo....','.....yy.....','....oyyo....','...yyyyyy...','...oooooo...'],
  heart:['..rrr..rrr..','.rwwwrrrprr.','rrwwrrrrrrrp','rwrrrrrrrrrp','rrrrrrrrrrrp','.rrrrrrrrpp.','..rrrrrrpp..','...rrrrpp...','....rrpp....','.....pp.....'],
  dash:['.##...##....','..##...##...','...##...##..','....##...##.','.....##...##','.....##...##','....##...##.','...##...##..','..##...##...','.##...##....'],
  crystal:['.....cc.....','....cwwc....','...cwwcbb...','..cwwcccbb..','.cwccccccbb.','..ccccccbb..','...ccccbb...','....ccbb....','.....bb.....'],
  split:['.........yy.','......yyyyy.','.......oyy..','.....oy..y..','...oy.......','.yyyyyyyyyyy','...oy.......','.....oy..y..','.......oyy..','......yyyyy.','.........yy.'],
  orbit:['....cccc....','..cc....cc..','.c........c.','ccc...cc...c','ccc..cwwc..c','..c..cwwc..c','..c...cc..cc','...c.....ccc','....cc..cc..','......cc....']
};
function icon(name, color='#e5faff') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 12;
  const ctx = canvas.getContext('2d');
  const ink = {'#':color,y:'#ffda56',o:'#ed9637',w:'#fff',r:'#ff618d',p:'#c52469',c:'#57ffdc',b:'#0388a5'};
  const rows = icons[name];
  rows.forEach((row,y)=>[...row].forEach((key,x)=>{
    if (key === '.') return;
    ctx.fillStyle = ink[key];
    ctx.fillRect(x, y + Math.floor((12-rows.length)/2), 1, 1);
  }));
  return canvas;
}
function paintIcons(root) {
  for (const el of root.querySelectorAll('[data-icon]')) {
    el.replaceChildren(icon(el.dataset.icon, getComputedStyle(el.parentElement).color));
  }
}
paintIcons(document);

function makeSprite(type, frame) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 48;
  const g = sprite.getContext('2d');
  const palettes = {
    spore:['#b0ffed','#3effc8','#0bd7ae','#0191a1','#085881'],
    spark:['#fffdd1','#ffe478','#ffa63d','#f26747','#823061'],
    nova:['#ffcefc','#ff91dc','#df57e2','#9148d9','#5534ac'],
    eel:['#ccfff7','#6af3ff','#1ba6e3','#4f54cd','#351b77'],
    hunter:['#ffaff4','#ff55bf','#d32198','#93107a','#4e1264'],
    archer:['#fff0ad','#ffc264','#f87950','#cf3655','#751957'],
    dart:['#efc8ff','#ce89ff','#9955ff','#5b31c9','#43218e'],
    queen:['#ffe0f4','#ff70b8','#ef2883','#ab1267','#651070']
  };
  const colors = palettes[type];
  function oval(cx, cy, rx, ry, color) {
    g.fillStyle = color;
    for(let i=-ry; i<=ry; i++) {
      const w = Math.round(rx*Math.sqrt(1-(i/(ry+.35))**2));
      g.fillRect(cx-w, cy+i, w*2+1, 1);
    }
  }
  const hero = ['spore','spark','nova'].includes(type);
  if(hero) {
    for(let i=-1; i<=1; i++) {
      for(let j=0; j<18; j++) {
        const y = 25+i*6+Math.round(2.4*Math.sin(j*.35+frame*TAU/6+i));
        oval(18-j,y,j<9?2:1,1,colors[j<12?2:1]);
      }
    }
    for(let i=-1; i<=1; i++) oval(25+i*7,34,4,3,colors[0]);
  } else {
    const count = type==='queen'?14:type==='dart'?5:9;
    for(let i=0; i<count; i++){
      const angle = i*TAU/count + frame*.06;
      for(let j=11;j<22;j++){
        const radius = type==='hunter' && j>18 ? 2 : Math.floor((23-j)/3);
        oval(24+Math.round(j*Math.cos(angle)),24+Math.round(j*Math.sin(angle)),radius,radius,colors[j>18?1:3]);
      }
    }
  }
  oval(24,24,16,hero?12:16,colors[0]);
  oval(24,24,15,hero?11:15,colors[3]);
  oval(25,23,14,hero?10:14,colors[2]);
  oval(28,23,10,hero?9:12,colors[1]);
  oval(19,17,4,2,colors[0]);
  oval(18,16,2,1,'white');
  oval(14,24,2,2,colors[1]);
  oval(19,29,1,1,colors[0]);
  if(hero) {
    for(const x of [25,34]) {
      oval(x,24,1,3,'#050e39');
      oval(x,22,0,1,'white');
      oval(x+(x===25?-2:2),28,1,0,'#ffbfa2');
    }
  } else {
    oval(25,24,10,11,colors[4]);
    oval(25,23,9,10,'#fff0da');
    oval(27,24,4,8,'#25103c');
    oval(29,20,1,2,'white');
    if(type==='queen') {
      for(let i=-1;i<=1;i++) oval(24+i*7,9-Math.abs(i)*2,2,3,'#ffdf64');
    }
  }
  return sprite;
}
const sprites = {};
for (const type of ['spore','spark','nova','eel','hunter','archer','dart','queen']) {
  sprites[type] = Array.from({length:6},(_,i)=>makeSprite(type,i));
}
