import * as THREE from './lib/three.module.js';
const $=s=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// kartalar: paydo bo‘lish va sichqonchaga qarab egilish
document.documentElement.classList.add('js');
const seen=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&e.target.classList.add('in')),{threshold:.2});
document.querySelectorAll('.reveal').forEach(el=>seen.observe(el));
for(const a of document.querySelectorAll('article')){
  a.onpointermove=e=>{if(calm||e.pointerType!=='mouse')return;const r=a.getBoundingClientRect();
    a.style.transform=`rotateY(${((e.clientX-r.x)/r.width-.5)*16}deg) rotateX(${-((e.clientY-r.y)/r.height-.5)*16}deg)`;};
  a.onpointerleave=()=>a.style.transform='';
}

const canvas=$('#sahna');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(45,1,.1,300);
const hemi=new THREE.HemisphereLight('#cfe6ff','#6b4a2b',1.6),sun=new THREE.DirectionalLight('#fff1cf',1.8);
sun.position.set(8,14,6);scene.add(hemi,sun);

// 16x16 piksel tekstura
let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
function tex(base,band){
  const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){
    g.fillStyle=band&&y<3+(x*7%3)?band:base;g.fillRect(x,y,1,1);
    const v=rand()-.5;g.fillStyle=v>0?`rgba(255,255,255,${v*.3})`:`rgba(0,0,0,${-v*.35})`;g.fillRect(x,y,1,1);
  }
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;return t;
}
const mat=(color,o={})=>new THREE.MeshLambertMaterial({map:tex(color),...o});
const grass=mat('#63a83a'),side=new THREE.MeshLambertMaterial({map:tex('#8a5a36','#63a83a')}),dirt=mat('#8a5a36');
const kinds={grass:[side,side,grass,dirt,side,side],dirt:mat('#8a5a36'),stone:mat('#8d8d92'),sand:mat('#e3cf8c'),
  water:mat('#3a8ee0',{transparent:true,opacity:.8}),log:mat('#6b4526'),leaf:mat('#3f8a2e'),cherry:mat('#f29ac4'),
  plank:mat('#c49355'),brick:mat('#b5533c'),glow:new THREE.MeshBasicMaterial({map:tex('#ffd766')}),gold:mat('#f2c230')};

// orol
const island=new THREE.Group();scene.add(island);
const cube=new THREE.BoxGeometry(1,1,1),blocks=[];
function add(kind,x,y,z){const m=new THREE.Mesh(cube,kinds[kind]);m.position.set(x,y,z);island.add(m);blocks.push(m);return m;}
const R=8,top={};
for(let x=-R;x<=R;x++)for(let z=-R;z<=R;z++){
  const d=Math.hypot(x,z);if(d>R+.3)continue;
  const pond=Math.hypot(x-3,z-3)<2.4,h=pond?0:Math.max(0,Math.round(Math.sin(x*.55)*Math.cos(z*.45)*1.3+(x<-2&&z<-1?2:0)));
  const depth=Math.round((R-d)*.8+rand()*1.6)+1;
  top[x+','+z]=h;
  for(let y=-depth;y<=h;y++){
    // faqat ko‘rinadigan bloklar: chet, tag va ustki qatlamlar
    if(y<h-2&&d<R-2&&y>-depth+1)continue;
    add(y===h?(pond?'water':Math.hypot(x-3,z-3)<3.6?'sand':'grass'):y<-2?'stone':'dirt',x,y,z);
  }
}
function tree(x,z,leaf){
  const h=top[x+','+z];for(let y=1;y<=4;y++)add('log',x,h+y,z);
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let y=3;y<=6;y++){
    const r=y<5?2:1;if(Math.abs(a)>r||Math.abs(b)>r||(Math.abs(a)===r&&Math.abs(b)===r)||(!a&&!b&&y<5))continue;
    add(leaf,x+a,h+y,z+b);
  }
}
tree(-4,-3,'leaf');tree(-3,4,'cherry');tree(4,-4,'leaf');
// uycha
for(let x=-1;x<=2;x++)for(let z=-4;z<=-1;z++){
  const wall=x===-1||x===2||z===-4||z===-1;
  for(let y=1;y<=2;y++)if(wall&&!(z===-1&&x===0))add(z===-1&&x===1&&y===2?'glow':'plank',x,y+top['0,-3'],z);
  add('brick',x,top['0,-3']+3,z);
}
for(let x=0;x<=1;x++)for(let z=-3;z<=-2;z++)add('brick',x,top['0,-3']+4,z);
add('gold',-6,top['-6,1']+1,1);

// qo‘y va kapalaklar
const box=(w,h,d,color)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color}));
const sheep=new THREE.Group(),legs=[];
{const b=box(1,.75,1.4,'#f4f0e6');b.position.y=.85;const h=box(.6,.6,.55,'#d9b99b');h.position.set(0,1.2,.85);sheep.add(b,h);
for(const x of [-.3,.3])for(const z of [-.45,.45]){const l=box(.22,.5,.22,'#4a3a30');l.position.set(x,.25,z);sheep.add(l);legs.push(l);}}
island.add(sheep);
const flyers=['#ff8a3d','#ffd93d','#ff6fb5','#6ec6ff','#b98cff'].map((c,i)=>{
  const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide});
  const w=[-1,1].map(s=>{const p=new THREE.Group(),q=new THREE.Mesh(new THREE.PlaneGeometry(.28,.34),m);q.rotation.x=-Math.PI/2;q.position.x=s*.15;p.add(q);g.add(p);return p;});
  island.add(g);return {g,w,i};
});

// bulutlar va yulduzlar
const cloudMat=new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.8});
const clouds=Array.from({length:14},(_,i)=>{const m=new THREE.Mesh(cube,cloudMat);m.scale.set(3+rand()*5,.8,2+rand()*3);m.position.set(rand()*70-35,i%2?11+rand()*5:-13-rand()*5,rand()*50-35);scene.add(m);return m;});
const stars=new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({length:600},()=>new THREE.Vector3(rand()-.5,rand()-.5,rand()-.5).normalize().multiplyScalar(120))),
  new THREE.PointsMaterial({color:'#fff',size:1.6,sizeAttenuation:false,transparent:true,opacity:0}));
scene.add(stars);

let night=false;
$('#kun').onclick=()=>{night=!night;document.body.classList.toggle('tun',night);$('#kun').textContent=night?'☀️ Kun':'🌙 Tun';};

// sudrab aylantirish va bosib blok qo‘yish
let spin=0,vel=0,down=null;const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),fresh=[],placed=[];
canvas.onpointerdown=e=>{down={x:e.clientX,y:e.clientY,last:e.clientX,moved:0};canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(!down)return;const d=e.clientX-down.last;down.last=e.clientX;down.moved+=Math.abs(d);spin+=d*.006;vel=d*.006;};
canvas.onpointercancel=()=>down=null;
canvas.onpointerup=e=>{
  const tap=down&&down.moved<6&&Math.abs(e.clientY-down.y)<10;down=null;if(!tap)return;
  pointer.set(e.clientX/canvas.clientWidth*2-1,-(e.clientY/canvas.clientHeight)*2+1);ray.setFromCamera(pointer,cam);
  const hit=ray.intersectObjects(blocks,false)[0];if(!hit)return;
  const p=hit.object.position.clone().add(hit.face.normal).round();
  const m=add(['plank','brick','glow','gold','cherry'][placed.length%5],p.x,p.y,p.z);m.scale.setScalar(.1);fresh.push(m);placed.push(m);
  if(placed.length>60){const old=placed.shift();island.remove(old);blocks.splice(blocks.indexOf(old),1);}
};

function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
const mix=(a,b,t)=>a+(b-a)*t;
let t=0,dark=0,scroll=0,last=performance.now();
renderer.setAnimationLoop(now=>{
  const dt=Math.min((now-last)/1000,.05);last=now;if(!calm)t+=dt;
  const max=document.documentElement.scrollHeight-innerHeight;
  scroll+=((max>0?scrollY/max:0)-scroll)*Math.min(1,dt*4);
  if(!down){vel*=.95;spin+=vel+(calm?0:dt*.12);}
  island.rotation.y=spin+scroll*Math.PI*2;island.position.y=Math.sin(t*.8)*.35;
  // tor ekranda orol sig‘ishi uchun uzoqlashamiz
  const far=Math.max(1,.68/cam.aspect),dist=(46-Math.sin(scroll*Math.PI)*10)*far;
  cam.position.set(0,mix(16,24,Math.sin(scroll*Math.PI)),dist);cam.lookAt(0,mix(6,0,scroll),0);
  dark+=((night?1:0)-dark)*Math.min(1,dt*3);
  hemi.intensity=mix(1.6,.45,dark);sun.intensity=mix(1.8,.35,dark);sun.color.set('#fff1cf').lerp(new THREE.Color('#8fa8ff'),dark);
  stars.material.opacity=dark;cloudMat.opacity=mix(.8,.18,dark);
  for(const c of clouds){if(!calm)c.position.x+=dt*.7;if(c.position.x>38)c.position.x=-38;}
  const a=t*.35,x=-1+Math.cos(a)*2.4,z=3+Math.sin(a)*1.8;
  sheep.position.set(x,(top[Math.round(x)+','+Math.round(z)]??0)+.5,z);sheep.rotation.y=Math.atan2(-Math.sin(a)*2.4,Math.cos(a)*1.8);
  legs.forEach((l,i)=>l.rotation.x=Math.sin(t*6+(i%3?Math.PI:0))*.4);
  for(const f of flyers){
    const k=t*(.5+f.i*.08)+f.i*1.3,r=4+f.i;
    f.g.position.set(Math.cos(k)*r,4+f.i*.5+Math.sin(t*2+f.i),Math.sin(k)*r);f.g.rotation.y=-k;
    f.w[0].rotation.z=-Math.sin(t*14+f.i);f.w[1].rotation.z=Math.sin(t*14+f.i);
  }
  for(let i=fresh.length-1;i>=0;i--){const m=fresh[i];m.scale.setScalar(Math.min(1,m.scale.x+dt*6));if(m.scale.x===1)fresh.splice(i,1);}
  renderer.render(scene,cam);
});
