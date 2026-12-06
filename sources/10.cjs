'use strict';

// Fireworks over still water: a 30-minute show that never repeats inside the loop. A seeded schedule mixes
// busy stretches, quiet sky and the odd finale; ambience.py reads the same schedule so every boom lands on its flash.
const W = 1920, H = 1080, horizon = 700, loopSeconds = 1800;
// Every slow motion (stars, shore lights, ripples) turns a whole number of times per 12 s, so the loop is seamless.
// Left 2D: fireworks and their reflections are all light; there are no objects to build.
const K = Math.PI * 2 / 12;
// A shell is drawn from 0.95 s before its burst (the launch) until its smoke has cleared 8 s after.
const LAUNCH = .95, LINGER = 8;

// peony: projected sphere. willow: slow, long, drooping trails. strobe: sparks blink late in life.
// pistil: a peony with a smaller sphere of a second colour inside. change: sparks turn from c to c2 mid-flight.
// kamuro: dense pale-gold crown that sags slowly, with a little glitter along its trails.
// palm: a few thick fronds that bend down. leaves: a handful of big embers that sway as they drift down.
// dahlia: fewer, fatter stars than a peony. horsetail: a small burst that pours down like a waterfall.
// saturn: a small sphere inside a flat, nearly level ring of a second colour.
const KINDS = [['peony', 3, 270, 330], ['dahlia', 2, 230, 280], ['pistil', 2, 270, 320], ['change', 2, 280, 330],
  ['kamuro', 2, 320, 360], ['willow', 1.5, 330, 370], ['palm', 1.5, 230, 270], ['horsetail', 1.5, 170, 210],
  ['saturn', 1, 280, 320], ['leaves', 1, 180, 220], ['strobe', 1, 260, 320]];

// The whole schedule, in time order: {t, x, y, r, c, c2, type, tilt, rot, finale}.
function makeShow() {
  let seed = 1618033;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const total = KINDS.reduce((sum, k) => sum + k[1], 0);
  const shells = [];
  const pick = () => { let roll = rnd() * total; for (const k of KINDS) if ((roll -= k[1]) < 0) return k; return KINDS[0]; };
  const shell = (t, finale) => {
    // Draw again once if it repeats the last shell's type, so the same kind rarely comes twice running.
    let kind = pick();
    if (shells.length && kind[0] === shells.at(-1).type) kind = pick();
    const type = kind[0], r = Math.round(kind[2] + rnd() * (kind[3] - kind[2]));
    // Keep the whole burst (radius, plus wind drift) inside the frame, and clear of the last two shells
    // so bursts spread across the sky.
    const margin = r * 1.05 + 50;
    let x = 0;
    for (let tries = 0; tries < 12; tries++) {
      x = margin + rnd() * (W - 2 * margin);
      if (shells.slice(-2).every(b => Math.abs(b.x - x) > 280)) break;
    }
    const gold = type === 'kamuro' || type === 'horsetail';
    const c = gold ? (rnd() < .7 ? 5 : 0) : Math.floor(rnd() * 5);
    const c2 = (c + 1 + Math.floor(rnd() * 4)) % 5;
    shells.push({ t: +t.toFixed(3), x: Math.round(x), y: Math.round(230 + rnd() * 170), r,
      c, c2, type, tilt: .18 + rnd() * .08, rot: (rnd() - .5) * .1, finale: !!finale });
  };
  let t = 6, lastFinale = 0;
  while (t < loopSeconds - 40) {
    // A busy stretch: one shell every 0.7 to 6 s for 40 to 150 s.
    const end = Math.min(t + 40 + rnd() * 110, loopSeconds - 30), pace = 1.4 + rnd() * 2.6;
    while (t < end) { shell(t); t += pace * (.5 + rnd()); }
    // Sometimes it closes with a finale: four to six shells inside about 1.5 s. The longer since the last
    // one, the likelier, so finales spread over the whole half hour.
    if (rnd() < (t - lastFinale > 300 ? .9 : .3)) {
      lastFinale = t;
      const count = 4 + Math.floor(rnd() * 3);
      for (let i = 0; i < count; i++) { shell(t, true); t += .18 + rnd() * .15; }
    }
    // Then quiet sky for 15 to 75 s.
    t += 15 + rnd() * 60;
  }
  return shells;
}
const show = makeShow();

// Sparks of shell i, from a seed of its own, so any shell can be rebuilt the same at any time.
function sparksOf(i){
const b=show[i];let seed=(i*2654435761+97)>>>0;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const ty=b.type, willow=ty==='willow', kamuro=ty==='kamuro', palm=ty==='palm', leaves=ty==='leaves', dahlia=ty==='dahlia', horse=ty==='horsetail', saturn=ty==='saturn';
const n=willow?230:kamuro?210:palm?9:leaves?22:dahlia?80:horse?130:saturn?280:270;
const k=willow?.8:kamuro?.7:palm?.9:horse?1.6:1.1;
// Palms and leaves have few stars; turn each shell by its own angle so they don't all look alike.
const spin=palm||leaves?rnd()*Math.PI*2:0;
// Front/back sparks of a sphere project toward the center, so a peony fills in instead of reading as a hoop.
const p=Array.from({length:n},(_,i)=>{
// Saturn: the first 130 sparks make the ring, the rest a smaller sphere.
const band=saturn&&i<130;
const angle=(band?i/130:saturn?(i-130)/(n-130):i/n)*Math.PI*2+spin+rnd()*.06, depth=rnd()*2-1, ember=!palm&&!leaves&&!dahlia&&!horse&&!saturn&&i%4===0, inner=ty==='pistil'&&i%4===1;
let ux=Math.cos(angle),uy=Math.sin(angle),v;
if(band){v=.95+rnd()*.1;uy*=b.tilt;const cr=Math.cos(b.rot),sr=Math.sin(b.rot);[ux,uy]=[ux*cr-uy*sr,ux*sr+uy*cr];}
else if(palm)v=.88+rnd()*.14;
else if(leaves)v=.45+rnd()*.55;
else if(horse){v=.35+rnd()*.35;uy=uy*.6-.35;}
else v=ember?.025+rnd()*.38:Math.sqrt(1-depth*depth)*(.72+rnd()*.35);
if(inner)v*=.45;
if(saturn&&!band)v*=.5;
return {ux:ux*v,uy:horse?uy*.5:uy*v,inner:inner||band,band,
life:willow?3.2+rnd()*1.3:dahlia?1.9+rnd()*.8:horse?2.6+rnd()*.8:kamuro?3.3+rnd()*1.1:palm?2.6+rnd()*.7:leaves?3.4+rnd()*1.2:ember?2.1+rnd()*1.4:1.8+rnd()*1.5,phase:rnd()*7,
thick:willow?.5+rnd()*.9:dahlia?2.2+rnd()*1.1:horse?.7+rnd()*.7:kamuro?.45+rnd()*.6:palm?2.4+rnd()*1.1:leaves?2.2+rnd()*.8:ember?.65+rnd()*.8:.65+rnd()*1.6,
gravity:willow?40+rnd()*12:dahlia?16+rnd()*8:horse?70+rnd()*20:kamuro?30+rnd()*10:palm?34+rnd()*8:leaves?5+rnd()*5:ember?10+rnd()*10:22+rnd()*14,
tail:willow||kamuro?.35+rnd()*.25:horse?.45+rnd()*.25:dahlia?.1+rnd()*.06:palm?.5+rnd()*.2:leaves?.14+rnd()*.06:.12+rnd()*.15,
sway:leaves?14+rnd()*12:0};});
return {k,p};}

function createScene(createCanvas) {
const sky=createCanvas(W,horizon);const s=sky.getContext('2d');
// A 1/8-size copy of the sky; scaling it back up blurs it for the soft light on the water.
const soft=createCanvas(W/8,horizon/8);const sg=soft.getContext('2d');
let seed=271828;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const stars=Array.from({length:260},()=>({x:rnd()*W,y:rnd()*(horizon-70),r:.3+rnd()*1.3,a:.12+rnd()*.55,phase:rnd()*6.28}));
const colors=['255,192,96','255,105,167','102,232,223','184,162,255','232,238,255','255,214,150'];
const rgb=colors.map(c=>c.split(',').map(Number));
const moon={x:1720,y:120};
// Which shells are on screen during each whole second, so a frame only looks at a handful.
const buckets=Array.from({length:loopSeconds},()=>[]);
show.forEach((b,i)=>{for(let k=Math.max(0,Math.floor(b.t-LAUNCH));k<=Math.min(loopSeconds-1,Math.floor(b.t+LINGER));k++)buckets[k].push(i);});
// Sparks are built when a shell first appears, from a seed of its own, and dropped once it is gone.
const cache=new Map();
function sparks(i){if(!cache.has(i))cache.set(i,sparksOf(i));return cache.get(i);}
const lights=Array.from({length:46},()=>({x:rnd()*W,y:horizon-3-rnd()*6,a:.25+rnd()*.5,warm:rnd()<.75,phase:rnd()*6.28}));
const hill=x=>horizon-30+Math.sin(x*.0042+1.3)*16+Math.sin(x*.011)*8, shore=x=>horizon-16+Math.sin(x*.019)*4+Math.sin(x*.043)*3;
function line(g,x,y,px,py,color,alpha,width){g.strokeStyle=`rgba(${color},${Math.max(0,alpha)})`;g.lineWidth=width;g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke();}
function glow(g,x,y,r,c,a){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${c},${a})`);gr.addColorStop(.2,`rgba(${c},${a*.3})`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}
function renderAt(ctx,t){
const bg=s.createLinearGradient(0,0,0,horizon);bg.addColorStop(0,'#020613');bg.addColorStop(.6,'#081326');bg.addColorStop(1,'#1a2438');s.fillStyle=bg;s.fillRect(0,0,W,horizon);
for(const st of stars){s.fillStyle=`rgba(208,224,255,${st.a*(.75+.25*Math.sin(t*K+st.phase))})`;s.beginPath();s.arc(st.x,st.y,st.r,0,7);s.fill();}
glow(s,moon.x,moon.y,70,'157,188,235',.09);s.fillStyle='#d2dbea';s.beginPath();s.arc(moon.x,moon.y,19,0,7);s.fill();s.fillStyle='#040b19';s.beginPath();s.arc(moon.x+9,moon.y-6,18,0,7);s.fill();
const active=buckets[Math.min(loopSeconds-1,Math.floor(t))];
for(const i of cache.keys())if(!active.includes(i))cache.delete(i);
s.fillStyle='#0b1323';s.beginPath();s.moveTo(0,horizon);for(let x=0;x<=W;x+=24)s.lineTo(x,hill(x));s.lineTo(W,horizon);s.fill();
// Smoke left by each shell drifts with the wind and thins out.
for(const i of active){const b=show[i],age=t-b.t;if(age<.3||age>LINGER)continue;const m=Math.min(1,(age-.3)/1.2)*Math.exp(-age/4);
glow(s,b.x+age*14,b.y+10-age*3,b.r*(.55+age*.12),'92,104,128',.05*m);}
s.globalCompositeOperation='lighter';
for(const i of active){const b=show[i],age=t-b.t,c=colors[b.c];if(age<-LAUNCH||age>6)continue;
if(age<0){const u=(age+LAUNCH)/LAUNCH, pos=v=>{const e=1-(1-v)*(1-v);return [b.x-45*(1-e)+Math.sin(v*17+b.x)*3,horizon-5+(b.y-horizon+5)*e];};
for(let k=8;k>=1;k--){const v=u-k*.03;if(v<0)continue;const [tx,ty]=pos(v);s.fillStyle=`rgba(${c},${.55*(1-k/9)})`;s.fillRect(tx-1,ty-1,2,2);}
const [x,y]=pos(u),[px,py]=pos(Math.max(0,u-.06));line(s,x,y,px,py,'255,240,215',.85,1.6);glow(s,x,y,14,c,.6);continue;}
const {k,p}=sparks(i);
glow(s,b.x,b.y,b.r*1.3,c,.05*Math.exp(-age*1.3));glow(s,b.x+age*18,b.y-12,100+age*60,c,.015*Math.exp(-age*.7));
if(age<.25)glow(s,b.x,b.y,b.r*.3,c,.5*Math.pow(1-age/.25,2));
glow(s,b.x+age*8,b.y+age*age*14,38+age*14,c,.12*Math.exp(-age*2.5));
const ty=b.type, strobe=ty==='strobe', kamuro=ty==='kamuro', palm=ty==='palm', leaves=ty==='leaves', change=ty==='change';
const bend=ty==='willow'||kamuro||palm||ty==='horsetail';
// Spark position at a given age: spread, wind, gravity, and for leaves a slow side-to-side sway.
const at=(q,tt)=>{const e=(1-Math.exp(-tt*k))*b.r;let x=b.x+q.ux*e+tt*8;const y=b.y+q.uy*e+tt*tt*q.gravity;
if(leaves)x+=Math.sin(tt*2.2+q.phase)*q.sway*Math.min(1,tt);return [x,y];};
for(const q of p){if(age>q.life)continue;const life=Math.max(0,1-age/q.life);
let col=q.inner?colors[b.c2]:c;
if(change){// Each spark turns colour between about 1.0 and 1.35 s, a little before or after its neighbours.
const f=Math.min(1,Math.max(0,(age-.75-q.phase*.05)/.5)),m=f*f*(3-2*f),c0=rgb[b.c],c1=rgb[b.c2];
col=c0.map((v,j)=>Math.round(v+(c1[j]-v)*m)).join(',');}
const tail=bend?q.tail+age*.09:(q.tail+Math.min(age,1)*.09)*(.35+.65*life), old=Math.max(0,age-tail);
const [x,y]=at(q,age),[px,py]=at(q,old);
// Once a whole trail has dropped below the horizon it is off the sky canvas (and behind the shore): skip it.
if(py>horizon&&y>horizon)continue;
let a=(bend?.8*Math.pow(life,.45):leaves?Math.pow(life,.5)*(.85+.15*Math.sin(age*3+q.phase)):Math.pow(life,.7)*(.65+.35*Math.sin(age*18+q.phase)**2));
const lit=strobe&&age>.7&&Math.sin(age*31+q.phase*9)>.35;
if(strobe&&age>.7&&!lit)a*=.08;
// The ring and the horsetail pack many sparks into a small area, so each spark is dimmer.
if(q.band)a*=.5*Math.min(1,age/.5);if(ty==='horsetail')a*=.6;
if(!bend&&!strobe&&!leaves&&age>1.3)a*=.45+.55*Math.sin(age*23+q.phase*5)**2;
// Soft halo ramps in over 0.4 s so a fresh shell doesn't open as a white blob.
line(s,x,y,px,py,col,a*(palm?.08:q.band?.03:.13)*Math.min(1,age/.4),q.thick*(palm?4:6));
if(bend){// Bending trails pass through their midpoint so they curve with gravity.
const [mx,my]=at(q,(age+old)/2);
line(s,mx,my,px,py,col,a*.6,q.thick);line(s,x,y,mx,my,col,a,q.thick);
if(palm)line(s,x,y,mx,my,'255,240,210',a*.35,q.thick*.35);}
else line(s,x,y,px,py,col,a,q.thick);if(age<.65){s.fillStyle=`rgba(255,249,222,${a*.5})`;s.fillRect(x,y,1.8,1.8);}
if(lit){s.fillStyle=`rgba(255,250,235,${a})`;s.fillRect(x-1.3,y-1.3,2.6,2.6);}
if(ty==='willow'&&age>.8&&q.phase>4){line(s,x-2,y+9,x,y,col,a*.3,.6);}
// Kamuro glitter: two soft specks per trail on half the sparks, shimmering slowly.
if(kamuro&&age>.5&&q.phase>3.5){for(const f of [.35,.7]){const [gx,gy]=at(q,age-tail*f);
s.fillStyle=`rgba(255,236,190,${a*.55*(.55+.45*Math.sin(age*7+q.phase*11+f*9))})`;s.fillRect(gx-.7,gy+f*4,1.4,1.4);}}
if(leaves)glow(s,x,y,13,col,a*.55);
}
}
s.globalCompositeOperation='source-over';
// A distant shore, kept low and dark.
s.fillStyle='#040a13';s.beginPath();s.moveTo(0,horizon);for(let x=0;x<=W;x+=18)s.lineTo(x,shore(x));s.lineTo(W,horizon);s.fill();
for(const l of lights){if(l.y<shore(l.x)+2)continue;s.fillStyle=`rgba(${l.warm?'255,196,130':'190,215,255'},${l.a*(.85+.15*Math.sin(t*2*K+l.phase))})`;s.fillRect(l.x,l.y,1.6,1.6);}
ctx.fillStyle='#030913';ctx.fillRect(0,0,W,H);ctx.drawImage(sky,0,0);
// Reflection: rows mirror the sky (compressed, since the water band is short), each row shifted by the ripple.
const span=640;ctx.globalAlpha=.6;for(let y=horizon;y<H;y+=2){let d=(y-horizon)/(H-horizon),sy=Math.max(0,horizon-d*span),dx=Math.sin(y*.2+t*4*K)*(3+d*15)+Math.sin(y*.071-t*2*K)*8;ctx.drawImage(sky,0,sy,W,2,dx,y,W,2);}
// Soft spill: the blurred sky, mirrored with the same compression, added on top.
sg.drawImage(sky,0,0,soft.width,soft.height);const k=(H-horizon)/span;
ctx.save();ctx.beginPath();ctx.rect(0,horizon,W,H-horizon);ctx.clip();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35;
ctx.setTransform(1,0,0,-k,0,horizon*(1+k));ctx.drawImage(soft,0,0,W,horizon);ctx.restore();
ctx.globalAlpha=1;const water=ctx.createLinearGradient(0,horizon,0,H);water.addColorStop(0,'rgba(3,10,20,.1)');water.addColorStop(1,'rgba(2,7,15,.55)');ctx.fillStyle=water;ctx.fillRect(0,horizon,W,H-horizon);
for(let i=0;i<45;i++){let y=horizon+14+i*(H-horizon-14)/45;ctx.strokeStyle=`rgba(110,156,195,${.025+.02*Math.sin(i*5+t*2*K)})`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
const vignette=ctx.createRadialGradient(960,430,320,960,440,1120);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.5)');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
}

  return (ctx, phase) => {
    const u = ((phase % 1) + 1) % 1;
    renderAt(ctx, u * loopSeconds);
  };
}

module.exports = {
  title: '물 위로 터지는 불꽃',
  slug: 'fireworks-over-still-water',
  sound: 'fireworks',
  // The poster catches the first finale just as its shells open.
  posterPhase: (show.find(b => b.finale).t + 1.1) / loopSeconds,
  show,
  sparksOf,
  // ambience.py times the launch hiss to this climb.
  launchSeconds: LAUNCH,
  createScene,
};
