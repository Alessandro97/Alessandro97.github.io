const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 768px)').matches;
// phones, upright or sideways, only see a thin slice of the scene, with satellites drifting
// behind the name: they get the earth and stars alone, as a still picture (no animation loop)
const phone = matchMedia('(max-width: 768px), (max-height: 500px)');
const DPR = Math.min(devicePixelRatio || 1, 2);

const c=document.getElementById('hero-bg'),x=c.getContext('2d');
function rs(){c.width=innerWidth*DPR;c.height=innerHeight*DPR;x.setTransform(DPR,0,0,DPR,0,0);}
rs();
// resizing clears the canvas; repaint it when no animation loop is running (reduced motion, or faded)
addEventListener('resize',()=>{rs();if(prefersReduced||faded||phone.matches)frame();});
const w=()=>innerWidth,h=()=>innerHeight;

// as the hero scrolls away the satellites, beams and links fade out completely and the
// earth and stars dim to a quiet backdrop, so nothing crosses the text below; once that
// is reached the loop stops (nothing moves any more) and it resumes on the way back up
const heroEl=document.getElementById('hero'),DIM_TO=.28,SATS_GONE_AT=.6;
let dimQueued=false,faded=false,rafId=0,satAlpha=1;
function dim(){dimQueued=false;const p=Math.min(Math.max(scrollY/(heroEl.offsetHeight*.7),0),1);
  c.style.opacity=(1-(1-DIM_TO)*p).toFixed(3);
  const prevSat=satAlpha;satAlpha=Math.max(0,1-p/SATS_GONE_AT);
  const wasFaded=faded;faded=p>=1;
  if(faded&&!wasFaded)frame();                      // last frame, drawn without satellites
  else if(prefersReduced&&satAlpha!==prevSat)frame(); // no loop with reduced motion: redraw here
  if(wasFaded&&!faded)schedule();}
addEventListener('scroll',()=>{if(!dimQueued){dimQueued=true;requestAnimationFrame(dim);}},{passive:true});

// brighter starfield
const stars=Array.from({length:isMobile?70:150},()=>({x:Math.random(),y:Math.random(),s:Math.random()*1.6+.3,tw:Math.random()*6.28}));

const gAngles=[-2.02,-1.72,-1.42,-1.12];

// slower, layered satellites
const sats=[
  {layer:.30,ang:-2.1,sp:.0008,phase:0},
  {layer:.30,ang:-1.2,sp:.0008,phase:.5},
  {layer:.47,ang:-1.9,sp:.0006,phase:.2},
  {layer:.47,ang:-1.0,sp:.0006,phase:.7},
  {layer:.64,ang:-1.55,sp:.00045,phase:.4},
];
sats.length = isMobile ? 3 : sats.length;

// bigger satellite
function drawSat(px,py,ang){
  x.save();x.translate(px,py);x.scale(1.7,1.7);
  x.fillStyle='rgba(180,160,255,.95)';
  x.fillRect(-15,-3,9,6);x.fillRect(6,-3,9,6);
  x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=.6;
  x.strokeRect(-15,-3,9,6);x.strokeRect(6,-3,9,6);
  // panel cross lines
  x.beginPath();x.moveTo(-10.5,-3);x.lineTo(-10.5,3);x.moveTo(10.5,-3);x.lineTo(10.5,3);x.stroke();
  x.fillStyle='#fff';x.shadowBlur=16;x.shadowColor='#ffd0d0';x.fillRect(-3.5,-3.5,7,7);x.shadowBlur=0;
  x.fillStyle='#ff6b6b';x.fillRect(-2,-2,4,4);
  // dish
  x.beginPath();x.arc(0,4,2.4,0,Math.PI*2);x.fillStyle='rgba(255,255,255,.8)';x.fill();
  x.restore();
}

// the pointer is a moving obstruction: links that pass through it break and traffic reroutes.
// mouse and pen block while hovering; touch blocks while the finger is down (a swipe still scrolls)
const ptr={x:0,y:0,on:false},BLOCK_R=isMobile?48:60;
addEventListener('pointerdown',e=>{ptr.x=e.clientX;ptr.y=e.clientY;ptr.on=true;},{passive:true});
addEventListener('pointermove',e=>{ptr.x=e.clientX;ptr.y=e.clientY;if(e.pointerType!=='touch')ptr.on=true;},{passive:true});
addEventListener('pointerup',e=>{if(e.pointerType==='touch')ptr.on=false;},{passive:true});
addEventListener('pointercancel',()=>{ptr.on=false;},{passive:true});
addEventListener('mouseout',e=>{if(!e.relatedTarget)ptr.on=false;});
// where segment a-b passes through the obstruction o (closest point), or null if it is clear
function cutPoint(a,b,o){const dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy||1;
  const u=Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.y-a.y)*dy)/l2)),px=a.x+dx*u,py=a.y+dy*u;
  return Math.hypot(o.x-px,o.y-py)<o.r?{x:px,y:py}:null;}
function drawBeam(p,tip,i){
  const ang=Math.atan2(tip.y-p.y,tip.x-p.x),spread=10;
  x.beginPath();x.moveTo(p.x,p.y);
  x.lineTo(tip.x+Math.cos(ang+Math.PI/2)*spread,tip.y+Math.sin(ang+Math.PI/2)*spread);
  x.lineTo(tip.x+Math.cos(ang-Math.PI/2)*spread,tip.y+Math.sin(ang-Math.PI/2)*spread);
  x.closePath();
  const cg=x.createLinearGradient(p.x,p.y,tip.x,tip.y);cg.addColorStop(0,'rgba(255,80,84,.30)');cg.addColorStop(1,'rgba(255,80,84,.02)');
  x.fillStyle=cg;x.fill();
  const lg=x.createLinearGradient(p.x,p.y,tip.x,tip.y);lg.addColorStop(0,'rgba(255,90,94,.95)');lg.addColorStop(1,'rgba(255,90,94,.15)');
  x.beginPath();x.moveTo(p.x,p.y);x.lineTo(tip.x,tip.y);x.strokeStyle=lg;x.lineWidth=3.5;x.stroke();
  for(let k=0;k<3;k++){const tt=((t*.011)+k*.33+i*.2)%1;
    x.beginPath();x.arc(p.x+(tip.x-p.x)*tt,p.y+(tip.y-p.y)*tt,2.6,0,6.28);x.fillStyle='#ffd0d0';x.shadowBlur=10;x.shadowColor='#ff3b3f';x.fill();x.shadowBlur=0;}
  if(t%80===i*14)rings.push({x:tip.x,y:tip.y,r:0});
}
// traffic along a multi-hop path: a glowing line with packets moving at a steady speed
function drawFlow(pts){const cum=[0];for(let n=1;n<pts.length;n++)cum.push(cum[n-1]+Math.hypot(pts[n].x-pts[n-1].x,pts[n].y-pts[n-1].y));
  const tot=cum[cum.length-1]||1;
  x.beginPath();x.moveTo(pts[0].x,pts[0].y);for(let n=1;n<pts.length;n++)x.lineTo(pts[n].x,pts[n].y);
  x.strokeStyle='rgba(214,200,255,.85)';x.lineWidth=2.2;x.shadowBlur=8;x.shadowColor='#a78bfa';x.stroke();x.shadowBlur=0;
  for(let k=0;k<4;k++){const d=(t*1.4+k*tot/4)%tot;let n=1;while(n<cum.length-1&&cum[n]<d)n++;
    const u=(d-cum[n-1])/((cum[n]-cum[n-1])||1);
    x.beginPath();x.arc(pts[n-1].x+(pts[n].x-pts[n-1].x)*u,pts[n-1].y+(pts[n].y-pts[n-1].y)*u,2.6,0,6.28);
    x.fillStyle='#efe9ff';x.shadowBlur=8;x.shadowColor='#a78bfa';x.fill();x.shadowBlur=0;}}
function drawBroken(a,b,rgb){x.save();x.setLineDash([3,7]);x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);
  x.strokeStyle='rgba('+rgb+',.32)';x.lineWidth=1.4;x.stroke();x.restore();}

let t=0,rings=[],sparks=[],wasActive=new Set();
function frame(){
  t++;const Wd=w(),Hd=h();x.clearRect(0,0,Wd,Hd);

  stars.forEach(s=>{const a=.4+Math.abs(Math.sin(t*.02+s.tw))*.6;x.globalAlpha=a;x.fillStyle='#fff';x.beginPath();x.arc(s.x*Wd,s.y*Hd*.8,s.s,0,6.28);x.fill();});
  x.globalAlpha=1;

  const cx=Wd*.5, R=Hd*1.45, cy=Hd*.82+R;   // bigger earth

  // base
  const grd=x.createRadialGradient(cx,cy-R*1.0,R*.05,cx,cy,R);
  grd.addColorStop(0,'rgba(120,40,55,.98)');grd.addColorStop(.55,'rgba(70,22,38,.97)');grd.addColorStop(1,'rgba(28,10,20,.98)');
  x.beginPath();x.arc(cx,cy,R,0,6.28);x.fillStyle=grd;x.fill();

  // city lights along the surface, clipped to the globe
  x.save();x.beginPath();x.arc(cx,cy,R,0,6.28);x.clip();
  x.fillStyle='rgba(255,220,150,.8)';
  for(let i=0;i<26;i++){const a=-2.2+ (i/26)*1.3;x.beginPath();x.arc(cx+R*Math.cos(a),cy+R*Math.sin(a),.9,0,6.28);x.fill();}
  x.restore();

  // bright atmosphere limb
  x.beginPath();x.arc(cx,cy,R,0,6.28);x.strokeStyle='rgba(255,150,150,.75)';x.lineWidth=2.5;x.stroke();
  x.beginPath();x.arc(cx,cy,R+7,0,6.28);x.strokeStyle='rgba(180,160,255,.30)';x.lineWidth=14;x.stroke();

  // ground stations
  const gs=gAngles.map(a=>({x:cx+R*Math.cos(a),y:cy+R*Math.sin(a),a}));
  gs.forEach(g=>{x.beginPath();x.moveTo(g.x,g.y);x.lineTo(g.x,g.y-14);x.strokeStyle='rgba(255,170,170,.85)';x.lineWidth=2;x.stroke();
    x.beginPath();x.arc(g.x,g.y-15,2.4,0,6.28);x.fillStyle='#ff8a8a';x.shadowBlur=8;x.shadowColor='#ff6b6b';x.fill();x.shadowBlur=0;});

  // satellites, links, beams and pulses: one layer that fades out on scroll
  if(satAlpha<=0||phone.matches)return;
  x.globalAlpha=satAlpha;
  const satPos=sats.map(s=>{s.ang+=s.sp;if(s.ang>-0.55)s.ang=-2.35;const Ro=R+Hd*s.layer;return{x:cx+Ro*Math.cos(s.ang),y:cy+Ro*Math.sin(s.ang),s};});

  [...new Set(sats.map(s=>s.layer))].forEach(L=>{const Ro=R+Hd*L;x.beginPath();x.ellipse(cx,cy,Ro,Ro,0,Math.PI*1.16,Math.PI*1.84);x.strokeStyle='rgba(180,160,255,.14)';x.lineWidth=1;x.stroke();});

  // the links that exist this frame, and whether the pointer obstruction cuts them
  const ISL_RANGE=Hd*.36,DL_RANGE=Hd*.95,blk=ptr.on&&!prefersReduced?{x:ptr.x,y:ptr.y,r:BLOCK_R}:null;
  const isl=[];
  for(let i=0;i<satPos.length;i++)for(let j=i+1;j<satPos.length;j++){const d=Math.hypot(satPos[i].x-satPos[j].x,satPos[i].y-satPos[j].y);
    if(d<ISL_RANGE)isl.push({i,j,d,cut:blk&&cutPoint(satPos[i],satPos[j],blk),flow:null});}
  const dl=satPos.map(p=>gs.map((g,k)=>{const tip={x:g.x,y:g.y-13},d=Math.hypot(p.x-tip.x,p.y-tip.y);
    return{k,tip,d,cut:blk&&cutPoint(p,tip,blk)};}).filter(l=>l.d<DL_RANGE).sort((a,b)=>a.d-b.d));

  // route each satellite to the ground: the nearest clear downlink, otherwise relay over clear
  // inter-satellite links through a satellite that has one (fewest hops, then shortest path).
  // A satellite with no ground station in range behaves as before: no beam, no relay.
  const route=satPos.map((_,i)=>{const l=dl[i].find(l=>!l.cut);return l?{hops:1,len:l.d,down:l}:null;});
  const better=(c,r)=>!r||c.hops<r.hops||(c.hops===r.hops&&c.len<r.len);
  for(let pass=0;pass<satPos.length;pass++){let changed=false;
    isl.forEach(e=>{if(e.cut)return;[[e.i,e.j],[e.j,e.i]].forEach(([a,b])=>{const rb=route[b];
      if(!rb||!dl[a].length)return;const c={hops:rb.hops+1,len:rb.len+e.d,via:b,edge:e};
      if(better(c,route[a])){route[a]=c;changed=true;}});});
    if(!changed)break;}
  route.forEach((r,a)=>{if(r&&r.edge)r.edge.flow=[a,r.via];});

  const active=new Set(),detours=[];
  const spark=(key,pt)=>{if(wasActive.has(key))for(let n=0;n<8;n++){const an=Math.random()*6.28,sp=.6+Math.random()*1.6;
    sparks.push({x:pt.x,y:pt.y,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp,life:28});}};

  // inter-satellite links: idle (as before), carrying rerouted traffic (bright), or cut (broken)
  isl.forEach(e=>{const a=satPos[e.i],b=satPos[e.j],key='s'+e.i+'-'+e.j;
    if(e.cut){drawBroken(a,b,'180,160,255');spark(key,e.cut);detours.push(e);return;}
    active.add(key);
    if(e.flow){const f=satPos[e.flow[0]],g=satPos[e.flow[1]];
      x.beginPath();x.moveTo(f.x,f.y);x.lineTo(g.x,g.y);x.strokeStyle='rgba(214,200,255,.8)';x.lineWidth=2.2;x.stroke();
      for(let k=0;k<3;k++){const tt=((t*.014)+k*.33)%1;
        x.beginPath();x.arc(f.x+(g.x-f.x)*tt,f.y+(g.y-f.y)*tt,2.6,0,6.28);x.fillStyle='#ffd0d0';x.shadowBlur=10;x.shadowColor='#ff3b3f';x.fill();x.shadowBlur=0;}
      return;}
    x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.strokeStyle='rgba(180,160,255,'+(.42*(1-e.d/ISL_RANGE))+')';x.lineWidth=1.6;x.stroke();
    const tt=(t*.008+e.i+e.j)%1;
    x.beginPath();x.arc(a.x+(b.x-a.x)*tt,a.y+(b.y-a.y)*tt,2.4,0,6.28);x.fillStyle='#d6c8ff';x.shadowBlur=6;x.shadowColor='#a78bfa';x.fill();x.shadowBlur=0;});

  // downlinks: the beam in use, plus the nearest one drawn broken when the pointer cuts it
  satPos.forEach((p,i)=>{const near=dl[i][0],r=route[i];
    if(near&&near.cut)drawBroken(p,near.tip,'255,90,94');
    dl[i].forEach(l=>{if(l.cut)spark('d'+i+'-'+l.k,l.cut);});
    if(r&&r.down){drawBeam(p,r.down.tip,i);active.add('d'+i+'-'+r.down.k);}});

  // inter-satellite traffic whose link is cut takes another path (fewest hops, then shortest):
  // through a third satellite, or down to a ground station, across the terrestrial network
  // that joins neighbouring stations along the surface (the pointer cannot cut it), and back up
  if(detours.length){const N=satPos.length,V=N+gs.length,adj=Array.from({length:V},()=>[]);
    const link=(a,b,len)=>{adj[a].push([b,len]);adj[b].push([a,len]);};
    isl.forEach(e=>{if(!e.cut)link(e.i,e.j,e.d);});
    dl.forEach((ls,i)=>ls.forEach(l=>{if(!l.cut)link(i,N+l.k,l.d);}));
    for(let k=0;k+1<gs.length;k++)link(N+k,N+k+1,R*Math.abs(gAngles[k+1]-gAngles[k]));
    detours.forEach(e=>{const cost=new Array(V).fill(Infinity),prev=new Array(V).fill(-1),done=new Array(V).fill(false);cost[e.i]=0;
      for(;;){let u=-1;for(let v=0;v<V;v++)if(!done[v]&&cost[v]<Infinity&&(u<0||cost[v]<cost[u]))u=v;
        if(u<0||u===e.j)break;done[u]=true;
        adj[u].forEach(([v,len])=>{const c=cost[u]+1e4+len;if(c<cost[v]){cost[v]=c;prev[v]=u;}});}
      if(cost[e.j]===Infinity)return;
      const path=[];for(let v=e.j;v>=0;v=prev[v])path.unshift(v);
      const pts=[];
      path.forEach((v,n)=>{if(v<N){pts.push(satPos[v]);return;}
        const k=v-N,g=gs[k],tip={x:g.x,y:g.y-13},from=path[n-1],to=path[n+1];
        if(from<N){pts.push(tip);active.add('d'+from+'-'+k);}
        pts.push({x:g.x,y:g.y});
        if(to>=N){const a0=gAngles[k],a1=gAngles[to-N];for(let s=1;s<8;s++){const a=a0+(a1-a0)*s/8;pts.push({x:cx+R*Math.cos(a),y:cy+R*Math.sin(a)});}}
        else{pts.push(tip);active.add('d'+to+'-'+k);}});
      drawFlow(pts);});}

  // satellites; one that needs a path to the ground and has none pulses red
  satPos.forEach((p,i)=>{drawSat(p.x,p.y);
    if(dl[i].length&&!route[i]){const o=.45+.35*Math.sin(t*.15);
      x.beginPath();x.arc(p.x,p.y,22,0,6.28);x.strokeStyle='rgba(255,80,84,'+o+')';x.lineWidth=2;x.stroke();}});

  // the obstruction, shown only while it is cutting something
  if(blk&&(isl.some(e=>e.cut)||dl.some(l=>l.some(m=>m.cut)))){x.save();x.setLineDash([4,6]);
    x.beginPath();x.arc(blk.x,blk.y,blk.r,0,6.28);x.fillStyle='rgba(255,90,94,.05)';x.fill();
    x.strokeStyle='rgba(255,208,208,.4)';x.lineWidth=1.2;x.stroke();x.restore();}

  sparks=sparks.filter(s=>{s.x+=s.vx;s.y+=s.vy;s.life--;x.beginPath();x.arc(s.x,s.y,1.6,0,6.28);
    x.fillStyle='rgba(255,208,208,'+(s.life/28)+')';x.fill();return s.life>0;});
  wasActive=active;

  rings=rings.filter(r=>{r.r+=.9;const o=Math.max(0,1-r.r/85);x.beginPath();x.arc(r.x,r.y,r.r,Math.PI,0);x.strokeStyle='rgba(255,120,120,'+(o*.7)+')';x.lineWidth=1.6;x.stroke();return o>0;});
  x.globalAlpha=1;
}

// a single animation loop: never started twice, idle while the tab is hidden, the animation is faded, or on phones
function tick(){rafId=0;frame();schedule();}
function schedule(){if(!rafId&&!prefersReduced&&!document.hidden&&!faded&&!phone.matches)rafId=requestAnimationFrame(tick);}

const words=["Non-Terrestrial Networks","Integrated Access & Backhaul","UAV & HAP Edge Computing","6G Connectivity","Satellite IoT","MIMO Beamforming"];
let wi=0,rotPaused=false;const el=document.getElementById('rot');el.style.transition='opacity .25s';
// keyword stays still with reduced motion, and pauses while the pointer is over the line
if(!prefersReduced){
  const roleLine=el.parentElement;
  roleLine.addEventListener('mouseenter',()=>{rotPaused=true;});
  roleLine.addEventListener('mouseleave',()=>{rotPaused=false;});
  setInterval(()=>{if(rotPaused||document.hidden)return;wi=(wi+1)%words.length;el.style.opacity=0;setTimeout(()=>{el.textContent=words[wi];el.style.opacity=1;},250);},2400);
}

document.addEventListener('visibilitychange',schedule);
phone.addEventListener('change',()=>{frame();schedule();}); // e.g. a desktop window narrowed to phone width
dim();frame();schedule();

// mobile menu toggle
const navToggle=document.querySelector('.nav-toggle'),navLinks=document.querySelector('.nav-links');
navToggle.addEventListener('click',()=>{const open=navLinks.classList.toggle('open');navToggle.setAttribute('aria-expanded',open);});
navLinks.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{navLinks.classList.remove('open');navToggle.setAttribute('aria-expanded',false);}));
// active section highlight
const navMap=[...document.querySelectorAll('.nav-links a[href^="#"]')];
const obs=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){const id=e.target.id;
  navMap.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+id));}});},{rootMargin:'-45% 0px -50% 0px'});
['hero','research','publications','education','contact'].forEach(id=>{const el=document.getElementById(id);if(el)obs.observe(el);});
const revObs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');revObs.unobserve(e.target);}}),{threshold:.15});
document.querySelectorAll('.reveal').forEach(el=>revObs.observe(el));
document.getElementById('year').textContent=new Date().getFullYear();
