// Jonli osmon va tabiat: yulduzlar, uchar yulduz, yaltiroq qurtlar, kapalaklar, qushlar, kamalak
import * as THREE from './lib/three.module.js';
const rnd=(a,b)=>a+Math.random()*(b-a);
export function makeJonli(scene,world){
  const root=new THREE.Group();scene.add(root);
  // tungi yulduzlar
  const starMat=new THREE.PointsMaterial({color:'#dfe8ff',size:1.8,sizeAttenuation:false,fog:false,transparent:true,depthWrite:false});
  const stars=new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({length:500},()=>{
    const v=new THREE.Vector3().randomDirection();v.y=Math.abs(v.y)*.95+.05;return v.normalize().multiplyScalar(130);})),starMat);
  stars.frustumCulled=false;root.add(stars);
  // uchar yulduz
  const meteor=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),
    new THREE.LineBasicMaterial({color:'#fff',fog:false,transparent:true}));
  meteor.frustumCulled=false;meteor.visible=false;root.add(meteor);
  const head=new THREE.Vector3(),dir=new THREE.Vector3();let fall=0,next=rnd(4,12);
  // yaltiroq qurtlar
  const N=60,flyPos=new Float32Array(N*3),flies=Array.from({length:N},()=>({x:0,y:-99,z:0,p:rnd(0,6)}));
  const flyGeo=new THREE.BufferGeometry();flyGeo.setAttribute('position',new THREE.BufferAttribute(flyPos,3));
  const fly=new THREE.Points(flyGeo,new THREE.PointsMaterial({color:'#e8ff6a',size:.11,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  fly.frustumCulled=false;root.add(fly);
  // qanotli jonzotlar (kapalak va qush)
  const winged=(w,h,color,fog=true)=>{
    const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,fog});
    const wings=[-1,1].map(s=>{const p=new THREE.Group(),q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);q.rotation.x=-Math.PI/2;q.position.x=s*w/2;p.add(q);g.add(p);return p;});
    g.userData={wings,m,base:new THREE.Color(color),flap(a){wings[0].rotation.z=-a;wings[1].rotation.z=a;}};
    root.add(g);return g;
  };
  const butter=['#ff8a3d','#ffd93d','#6ec6ff','#ff6fb5','#ffffff','#b98cff','#ff8a3d','#ffd93d'].map(c=>({g:winged(.13,.16,c),a:rnd(0,6),s:rnd(.6,1.4),p:rnd(0,6),set:false}));
  const flock=Array.from({length:9},(_,i)=>({g:winged(.8,.3,'#2b2b33',false),row:Math.ceil(i/2),side:i%2?1:-1,p:i*.7}));
  const lead=new THREE.Vector3();let heading=0,birdT=0;
  // kamalak
  const bow=new THREE.Group();
  ['#ff3b3b','#ff9a2e','#ffe53b','#4cd964','#3bbcff','#4a5dff','#9b4dff'].forEach((c,i)=>bow.add(new THREE.Mesh(
    new THREE.TorusGeometry(68-i*1.3,.66,6,80,Math.PI),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0,fog:false,depthWrite:false}))));
  root.add(bow);
  let t=0,wasWet=false,bowLeft=0;
  // joy ustidagi birinchi qattiq blok balandligi
  const ground=(x,z,from)=>{for(let y=Math.floor(from)+6;y>from-10;y--)if(world.get(Math.floor(x),y,Math.floor(z)))return y+1;return null;};
  return {
    update(dt,p,{night,wet}){
      t+=dt;
      root.visible=!world.dim;
      if(world.dim){wasWet=false;bowLeft=0;return;}
      const dark=night&&!wet;
      // yulduzlar
      starMat.opacity+=((dark?.9:0)-starMat.opacity)*Math.min(1,dt*.6);
      stars.visible=starMat.opacity>.02;stars.position.copy(p);stars.rotation.y=t*.004;
      next-=dt;
      if(dark&&next<0){next=rnd(6,18);fall=1;const a=rnd(0,6.28);head.set(Math.cos(a)*80,rnd(45,80),Math.sin(a)*80);dir.set(-Math.sin(a),-.45,Math.cos(a)).normalize();}
      fall-=dt*1.3;meteor.visible=fall>0&&dark;
      if(meteor.visible){head.addScaledVector(dir,dt*70);const a=meteor.geometry.attributes.position;
        a.setXYZ(0,head.x,head.y,head.z);a.setXYZ(1,head.x-dir.x*12,head.y-dir.y*12,head.z-dir.z*12);a.needsUpdate=true;
        meteor.position.copy(p);meteor.material.opacity=Math.min(1,fall*1.5);}
      // yaltiroq qurtlar
      fly.visible=dark;
      if(dark){
        flies.forEach((f,i)=>{
          if(Math.abs(f.x-p.x)>16||Math.abs(f.z-p.z)>16||Math.abs(f.y-p.y)>9){
            f.x=p.x+rnd(-15,15);f.z=p.z+rnd(-15,15);const y=ground(f.x,f.z,p.y);f.y=y===null?p.y+1:y+rnd(.3,2);}
          f.x+=Math.sin(t*.7+f.p)*dt*.5;f.z+=Math.cos(t*.5+f.p*2)*dt*.5;f.y+=Math.sin(t*1.3+f.p*3)*dt*.25;
          const on=Math.sin(t*2.2+f.p*5)>-.3;
          flyPos.set(on?[f.x,f.y,f.z]:[f.x,-99,f.z],i*3);
        });
        flyGeo.attributes.position.needsUpdate=true;
      }
      // kapalaklar
      for(const b of butter){
        const q=b.g.position;b.g.visible=!night&&!wet;if(!b.g.visible)continue;
        if(!b.set||Math.hypot(q.x-p.x,q.z-p.z)>18){
          const x=p.x+rnd(-12,12),z=p.z+rnd(-12,12),y=ground(x,z,p.y);if(y===null)continue;q.set(x,y+rnd(.5,1.8),z);b.set=true;}
        b.a+=(Math.sin(t*1.7+b.p)*2.2)*dt;
        const nx=q.x+Math.sin(b.a)*b.s*dt,nz=q.z+Math.cos(b.a)*b.s*dt,ny=q.y+Math.sin(t*3+b.p)*dt*.7;
        if(world.get(Math.floor(nx),Math.floor(ny),Math.floor(nz)))b.a+=Math.PI/2,q.y+=dt*2;else q.set(nx,ny,nz);
        b.g.rotation.y=b.a;b.g.userData.flap(Math.sin(t*16+b.p)*1.1);
      }
      // qushlar galasi
      birdT-=dt;
      if(birdT<0){birdT=rnd(30,55);heading=rnd(0,6.28);lead.set(p.x-Math.sin(heading)*70,p.y+rnd(18,28),p.z-Math.cos(heading)*70);}
      lead.x+=Math.sin(heading)*dt*6;lead.z+=Math.cos(heading)*dt*6;
      for(const b of flock){
        b.g.visible=!night&&!wet;
        const back=b.row*1.6,side=b.side*b.row*1.3;
        b.g.position.set(lead.x-Math.sin(heading)*back+Math.cos(heading)*side,lead.y+Math.sin(t*1.5+b.p)*.3,lead.z-Math.cos(heading)*back-Math.sin(heading)*side);
        b.g.rotation.y=heading;b.g.userData.flap(Math.sin(t*5+b.p)*.6);
      }
      // yomg'irdan keyin kunduzi kamalak
      if(wasWet&&!wet&&!night)bowLeft=40;
      wasWet=wet;bowLeft=wet||night?0:Math.max(0,bowLeft-dt);
      bow.visible=bowLeft>0;
      if(bow.visible){bow.position.set(p.x,p.y-12,p.z-100);const o=.45*Math.min(1,(40-bowLeft)/4,bowLeft/6);for(const m of bow.children)m.material.opacity=o;}
    }
  };
}
