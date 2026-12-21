{
const $=id=>document.getElementById(id);
const fail=m=>{$('err').hidden=false;$('err').textContent=m;$('go').textContent='Nem indul'};
const main=()=>{
const T=THREE,PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch=matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>0&&!matchMedia('(any-pointer:fine)').matches);
document.body.classList.toggle('touch',touch);
// gomb, ami több ujjal játszva is azonnal reagál (a sima click ilyenkor elveszhet)
const tap=(el,fn)=>{let t=-1e4;el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;e.preventDefault();e.stopPropagation();t=performance.now();fn()});el.addEventListener('click',()=>{if(performance.now()-t>700)fn()})};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

/* ---------- beállítások: itt hangolható a nehézség ---------- */
const CFG={player:3.1,chase:2.55,ramp:.008,lunge:5.4,lungeTime:.9,windup:.8,cooldown:4.4,catchDist:.78};
const DIFF=[{sp:.86,door:2.4,rest:4.5},{sp:1,door:2.5,rest:4},{sp:1.06,door:2.5,rest:3}];
const SET={sens:1,vol:.8,mus:.7,dif:1};
try{Object.assign(SET,JSON.parse(localStorage.sagiSet||'{}'))}catch(e){}

/* ---------- hang: minden effekt és zene szintetizált ---------- */
let AC,master,drone,music,amp;
const audio=()=>{
  if(AC){if(!paused)AC.resume();return}
  try{
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){} // iPhone: némító kapcsolóval is szól
    AC=new (window.AudioContext||window.webkitAudioContext)();
    const comp=AC.createDynamicsCompressor();comp.connect(AC.destination);
    master=AC.createGain();master.gain.value=SET.vol;master.connect(comp);
    music=AC.createGain();music.gain.value=SET.mus;music.connect(master);
    drone=AC.createGain();drone.gain.value=0;drone.connect(master);
    [41,43.5,82.7].forEach(f=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.value=f;g.gain.value=.14;
      const l=AC.createBiquadFilter();l.frequency.value=170;o.connect(l);l.connect(g);g.connect(drone);o.start()});
    // torzított gitárerősítő
    amp=AC.createGain();amp.gain.value=2.2;const ws=AC.createWaveShaper(),c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;c[i]=Math.tanh(x*7)}
    ws.curve=c;ws.oversample='2x';const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=75;const lp=AC.createBiquadFilter();lp.frequency.value=2300;const g=AC.createGain();g.gain.value=.17;
    amp.connect(ws);ws.connect(hp);hp.connect(lp);lp.connect(g);g.connect(music);
    $('mhint').hidden=true;
  }catch(e){AC=null}
};
const out=pan=>{if(!pan||!AC.createStereoPanner)return master;const p=AC.createStereoPanner();p.pan.value=clamp(pan,-1,1);p.connect(master);return p};
const tone=(f0,f1,d,vol,type='sine',at=0,dst)=>{if(!AC)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+d);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(dst||master);o.start(t);o.stop(t+d+.02)};
let nbuf;
const noise=(d,vol,freq,type='lowpass',at=0,dst)=>{if(!AC)return;
  if(!nbuf){nbuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const a=nbuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const t=AC.currentTime+at,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nbuf;f.type=type;f.frequency.value=freq;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(g);g.connect(dst||master);s.start(t,Math.random()*.5,d+.02)};
const S={
  bounce:()=>{tone(150,58,.14,.6);noise(.05,.25,900)},
  slap:()=>noise(.05,.3,1500,'bandpass'),
  miss:()=>tone(220,120,.2,.12,'triangle'),
  step:(v=.25,pan=0)=>{if(!AC)return;const o=out(pan);noise(.1,v,260,'lowpass',0,o);tone(80,42,.12,v,'sine',0,o)},
  crash:()=>{noise(1.1,.8,3800,'highpass');noise(.5,.9,500);for(let i=0;i<14;i++)tone(rnd(1800,5200),rnd(1200,4000),rnd(.08,.3),.07,'triangle',rnd(0,.8))},
  clank:()=>{tone(620,410,.35,.3,'square');noise(.2,.5,2500)},
  spark:()=>noise(.16,.3,5200,'highpass'),
  shutter:()=>{noise(.03,.2,3500,'bandpass');noise(.03,.16,2500,'bandpass',.07)},
  alarm:()=>[0,.13,.26,.39].forEach(t=>tone(1960,1960,.09,.13,'square',t)),
  bell:()=>{for(let i=0;i<44;i++){tone(1180,1170,.13,.1,'triangle',i*.055);tone(2790,2780,.09,.05,'sine',i*.055)}},
  clank2:()=>noise(.06,.25,1200,'bandpass'),
  slam:()=>{noise(.45,1,300);tone(90,32,.5,.9)},
  creak:()=>tone(rnd(210,270),rnd(300,390),.16,.05,'sawtooth'),
  scream:()=>{const f=rnd(500,900);tone(f,f*1.5,.5,.05,'sawtooth');tone(f*1.02,f*1.4,.5,.05,'triangle')},
  roar:(v=1)=>{tone(130,48,1.3,.45*v,'sawtooth');tone(97,40,1.4,.45*v,'square');noise(1.2,.7*v,900,'bandpass')},
  scare:()=>{[523,741,988,1397].forEach(f=>tone(f*1.6,f*.7,1.3,.18,'sawtooth'));noise(1.4,.9,2600);S.roar(1.2)},
  beat:v=>{tone(62,38,.14,v);tone(55,34,.16,v*.8,'sine',.2)},
  blip:p=>tone(p*rnd(.9,1.12),p*.9,.055,.07,'triangle')
};
/* zene: saját szerzésű riffek, 16-od lépésekben. menü: lassú doom + zenedoboz, üldözés: gyors darálás */
const hz=m=>440*2**((m-69)/12);
const gtr=(m,d,at,v=.5)=>[0,7,12].forEach((k,i)=>[-4,4].forEach(c=>{const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.value=hz(m+k);o.detune.value=c;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*(i==2?.1:.2),t+.006);g.gain.setValueAtTime(v*(i==2?.1:.2),t+d*.8);g.gain.linearRampToValueAtTime(0,t+d);o.connect(g);g.connect(amp);o.start(t);o.stop(t+d+.02)}));
const box_=(m,at,v=.1)=>{tone(hz(m),hz(m),1.6,v,'sine',at,music);tone(hz(m)*3.01,hz(m)*3,.5,v*.3,'sine',at,music)};
const drum={k:at=>{tone(125,38,.2,.85,'sine',at,music);noise(.02,.3,2500,'lowpass',at,music)},s:at=>{noise(.17,.5,1900,'bandpass',at,music);tone(200,110,.1,.35,'triangle',at,music)},h:at=>noise(.04,.1,8000,'highpass',at,music),c:at=>noise(1.3,.2,5500,'highpass',at,music)};
const SONG={
  menu:{bpm:76,len:128,f:(i,at,q)=>{
    const riff={0:[40,6],6:[40,2],8:[43,4],12:[42,4],16:[40,6],22:[40,2],24:[46,4],28:[45,2],30:[43,2],32:[40,6],38:[40,2],40:[43,4],44:[48,4],48:[47,8],56:[42,4],60:[39,4]};
    const mel={0:76,4:79,8:83,12:82,16:76,20:79,24:78,28:75,32:76,36:79,40:84,44:83,48:78,54:75,58:71};
    const j=i%64,heavy=i>=64;if(mel[j])box_(mel[j]+(heavy?0:0),at,heavy?.07:.13);
    if(!heavy){if(j%16==0)tone(hz(28),hz(28),q*15,.25,'triangle',at,music);if(j%32==28)noise(q*4,.03,700,'bandpass',at,music);return}
    if(riff[j])gtr(riff[j][0],riff[j][1]*q*.96,at,.55);
    if(j%64==0)drum.c(at);if([0,6,10].includes(j%16))drum.k(at);if(j%16==8||j==62)drum.s(at);if(j%4==0)drum.h(at)}},
  chase:{bpm:158,len:128,f:(i,at,q)=>{
    const j=i%64,root=[40,40,43,39][j>>4],acc={6:3,7:2,14:6,15:5}[j%16];
    if(i>=16||1)gtr(acc!==undefined?root+acc:root,q*(acc!==undefined?.95:.5),at,acc!==undefined?.5:.36);
    if(j==0)drum.c(at);if(i%2==0)drum.k(at);if(i%8==4)drum.s(at);if(i%4==2)drum.h(at);
    if(i>=64&&i%16==0)box_([88,87,91,83][j>>4],at,.1)}}
};
SONG.reel={bpm:104,len:64,f:(i,at,q)=>{const k=reelI*5%7,sc=[0,3,5,7,10,12,15];if(i%8==0)tone(110,45,.12,.3,'sine',at,music);if(i%8==4)noise(.06,.1,2600,'bandpass',at,music);if(i%2==0&&(i*7+k*3)%5<3)tone(hz(57+k+sc[(i*3+k*i)%7]),hz(57+k+sc[(i*3+k*i)%7]),.16,.045,k%2?'square':'triangle',at,music)}};
SONG.dark={bpm:60,len:128,f:(i,at)=>{if(i%16==0)tone(hz(28),hz(27.5),2.6,.3,'triangle',at,music);if(i%32==20)tone(hz(34),hz(33),2,.16,'triangle',at,music);if(i%8==4)noise(.02,.04,3800,'bandpass',at,music);const m={6:76,38:75,70:71,86:72,118:69}[i];if(m)box_(m,at,.045)}};
SONG.free={bpm:70,len:128,f:(i,at)=>{if(i%8==0)noise(.02,.05,3800,'bandpass',at,music);const m={0:64,12:67,24:71,40:70,56:64,72:67,84:72,96:71,112:63}[i];if(m)box_(m,at,.05)}};
let song=null,sI=0,sT=0;
const play=n=>{if(song===n)return;song=n;sI=0;sT=AC?AC.currentTime+.08:0};
setInterval(()=>{if(!AC||!song||AC.state!=='running')return;const s=SONG[song],q=60/s.bpm/4;if(sT<AC.currentTime-.3)sT=AC.currentTime+.06;while(sT<AC.currentTime+.2){s.f(sI,Math.max(0,sT-AC.currentTime),q);sT+=q;sI=(sI+1)%s.len}},40);

/* ---------- alap jelenet ---------- */
const R=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.45;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();scene.background=new T.Color(0x05080a);scene.fog=new T.FogExp2(0x05080a,.028);
const cam=new T.PerspectiveCamera(72,1,.05,70);cam.rotation.order='YXZ';scene.add(cam);
let dpr=Math.min(devicePixelRatio||1,touch?1.75:1.6);
const size=()=>{const w=innerWidth,h=innerHeight,a=w/h;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=a;
  cam.fov=a<1?86:Math.min(72,2*Math.atan(1.29/a)*180/Math.PI); // széles telefonképernyőn ne torzítson a széle
  cam.updateProjectionMatrix();if(phone)phone.scale.setScalar(h<520&&a>1?1.24:1)};
let phone=null;
size();addEventListener('resize',size);addEventListener('orientationchange',()=>[80,350,800].forEach(t=>setTimeout(size,t)));if(window.visualViewport)visualViewport.addEventListener('resize',size);

const lin=c=>new T.Color(c).convertSRGBToLinear();
const mats={},mat=(c,r=.8,m=0)=>mats[c+'|'+r+'|'+m]||(mats[c+'|'+r+'|'+m]=new T.MeshStandardMaterial({color:lin(c),roughness:r,metalness:m}));
let SEG=20; // gömbök részletessége
const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(p,w,h,d,x,y,z,m)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z);
const cyl=(p,a,b,h,x,y,z,m,s=14)=>mesh(new T.CylinderGeometry(a,b,h,Math.min(s,SEG)),m,p,x,y,z);
const ball=(p,r,x,y,z,m,sx=1,sy=1,sz=1)=>{const o=mesh(new T.SphereGeometry(r,SEG,SEG*.7|0),m,p,x,y,z);o.scale.set(sx,sy,sz);return o};
const tube=(p,pts,r,m,seg=18)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),seg,r,8),m,p);
const tex=(w,h,fn,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');fn(g,w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;t.redraw=()=>{g.clearRect(0,0,w,h);fn(g,w,h);t.needsUpdate=true};return t};
const grime=(g,w,h,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,240,210'},${Math.random()*a})`;g.fillRect(Math.random()*w,Math.random()*h,rnd(1,5),rnd(1,5))}};
/* sok kis test összevonása egy hálóba, hogy gyors maradjon */
const vcMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});
const merge=(list,inv,colors)=>{const P=[],N=[],C=[],m4=new T.Matrix4(),n3=new T.Matrix3(),v=V();
  list.forEach(o=>{const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position,n=g.attributes.normal,c=o.material.color;m4.multiplyMatrices(inv,o.matrixWorld);n3.getNormalMatrix(m4);
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m4);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(n3).normalize();N.push(v.x,v.y,v.z);if(colors)C.push(c.r,c.g,c.b)}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));if(colors)g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g};
const bakeStatic=(root,flat)=>{root.updateMatrixWorld(true);const by=new Map(),I=new T.Matrix4();root.traverse(o=>{if(o.isMesh&&!o.material.map){if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(o)}});
  by.forEach((l,m)=>{const o=mesh(merge(l,I),m,scene);if(flat)o.castShadow=o.receiveShadow=false;l.forEach(q=>q.parent.remove(q))})};
const bakeOwn=g=>{const l=g.children.filter(o=>o.isMesh&&!o.material.map);if(l.length){g.updateMatrixWorld(true);const geo=merge(l,g.matrixWorld.clone().invert(),true);l.forEach(o=>g.remove(o));mesh(geo,vcMat,g)}g.children.filter(o=>o.isGroup).forEach(bakeOwn)};

/* ---------- tanterem: elöl a tábla (z=-D), hátul az ajtó (z=BZ), ablakok a bal (x=-WL) falon, ajtó hátul ---------- */
/* H: belmagasság (3,5 vasszekrény), LY: lámpák magassága */
const W=4.5,WL=5.8,WID=W+WL,XC=(W-WL)/2,D=6.9,BZ=8.2,LEN=D+BZ,ZC=(BZ-D)/2,H=6.9,LY=3.2,solids=[],st=new T.Group();scene.add(st);
const solid=(x,z,w,d)=>solids.push([x-w/2,z-d/2,x+w/2,z+d/2]);
const floorT=tex(512,512,(g,w,h)=>{for(let y=0;y<8;y++)for(let x=-1;x<4;x++){const k=rnd(-10,12);g.fillStyle=`rgb(${124+k},${84+k},${50+k*.7})`;g.fillRect(x*160+(y%2)*80,y*64,158,62);g.strokeStyle='#0002';for(let i=0;i<5;i++){g.beginPath();const yy=y*64+rnd(4,60);g.moveTo(x*160+(y%2)*80,yy);g.lineTo(x*160+(y%2)*80+158,yy+rnd(-4,4));g.stroke()}}grime(g,w,h,900,.12)},5,7);
const wallT=tex(512,1024,(g,w,h)=>{g.fillStyle='#d8d0b2';g.fillRect(0,0,w,h);g.fillStyle='#6f8d7a';g.fillRect(0,h*.81,w,h*.19);g.fillStyle='#41584c';g.fillRect(0,h*.807,w,5);grime(g,w,h,2600,.06);const s=g.createLinearGradient(0,h,0,h*.88);s.addColorStop(0,'#0006');s.addColorStop(1,'#0000');g.fillStyle=s;g.fillRect(0,0,w,h)});
const whiteT=tex(512,1024,(g,w,h)=>{g.fillStyle='#e9e6db';g.fillRect(0,0,w,h);grime(g,w,h,2400,.045);const s=g.createLinearGradient(0,h,0,h*.9);s.addColorStop(0,'#0005');s.addColorStop(1,'#0000');g.fillStyle=s;g.fillRect(0,0,w,h)});
const wallM=new T.MeshStandardMaterial({map:wallT,roughness:.93}),whiteM=new T.MeshStandardMaterial({map:whiteT,roughness:.93});
const plane=(w,h,m,x,y,z,ry=0,rx=0)=>{const o=mesh(new T.PlaneGeometry(w,h),m,scene,x,y,z);o.rotation.set(rx,ry,0);o.castShadow=false;return o};
const wp=(w,y0,y1,m,x,z,ry)=>{const o=plane(w,y1-y0,m,x,(y0+y1)/2,z,ry),u=o.geometry.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*w/3.5,lerp(y0/H,y1/H,u.getY(i)));return o};
plane(WID,LEN,new T.MeshStandardMaterial({map:floorT,roughness:.55}),XC,0,ZC,0,-PI/2);
plane(WID,LEN,mat(0xb4b1a4,.95),XC,H,ZC,0,PI/2);
wp(WID,0,H,wallM,XC,-D,0);wp(LEN,0,H,wallM,W,ZC,-PI/2);
// hátsó fehér fal, benne az ajtó a parafatábla mellett
const DX=3.1,DW=1,DH=3.05,DC=DX-DW/2; // DX: a nyíló szárny közepe, DC: a kétszárnyú ajtó közepe
const glass=new T.MeshStandardMaterial({color:0xaac4d8,transparent:true,opacity:.13,roughness:.05,metalness:.2});
wp(DC-DW+WL,0,H,whiteM,(DC-DW-WL)/2,BZ,PI);wp(W-DC-DW,0,H,whiteM,(W+DC+DW)/2,BZ,PI);
const frameM=mat(0x3b2a1c,.6),doorM=mat(0x7a5432,.55);
[-1,1].forEach(q=>box(st,.1,H,.18,DC+q*DW,H/2,BZ,frameM));box(st,DW*2,.12,.18,DC,DH+.06,BZ,frameM);box(st,DW*2,.1,.18,DC,H-.05,BZ,frameM);
// fölötte a plafonig fix, üvegezett rész
box(st,.08,H-DH,.12,DC,(H+DH)/2,BZ,doorM);[4.35,5.6].forEach(y=>box(st,DW*2,.07,.1,DC,y,BZ,doorM));[-.5,.5].forEach(q=>box(st,.04,H-DH,.07,DC+q,(H+DH)/2,BZ,doorM));
plane(DW*2,H-DH,glass,DC,(H+DH)/2,BZ,PI).receiveShadow=false;
{const c=new T.MeshStandardMaterial({color:lin(0xb7b39a),roughness:.9,side:T.BackSide}),n=new T.MeshBasicMaterial({visible:false}),o=mesh(new T.BoxGeometry(9,H+.1,2.8),[c,c,c,c,c,n],scene,DX,H/2,BZ+1.52);o.castShadow=false;const f=mat(0xb7b39a,.9),a=DX-4.5,b=DC-DW,d=DC+DW,e=DX+4.5;plane(b-a,H,f,(a+b)/2,H/2,BZ+.1);plane(e-d,H,f,(e+d)/2,H/2,BZ+.1);
 for(let i=0;i<3;i++)box(st,.7,.5,.05,-.6+i*.9,1.7,BZ+.13,mat([0x8f6a3a,0x4a6a7a,0x7a4a4a][i],.7))}
const hall=new T.PointLight(0xdfffe9,0,9,1.4);hall.position.set(DX,3,BZ+1.4);scene.add(hall);
const leaf=(g,s)=>{const w=DW-.06,c=s*w/2;box(g,w,DH,.06,c,DH/2,0,doorM);box(g,.52,1.15,.075,c,2.2,0,mat(0x1a2622,.15,.4));[-.27,.27].forEach(q=>box(g,.03,1.2,.085,c+q,2.2,0,frameM));box(g,.03,1.15,.085,c,2.2,0,frameM);box(g,.66,.42,.08,c,1.22,0,mat(0x6d4825,.6));box(g,.66,.6,.08,c,.5,0,mat(0x63431f,.6))};
const door=new T.Group();door.position.set(DX+DW/2-.03,0,BZ);scene.add(door);leaf(door,-1);
[-1,1].forEach(s=>{const h=cyl(door,.016,.016,.16,-.82,1.08,s*.075,mat(0xc9b98a,.3,.9));h.rotation.z=PI/2;box(door,.05,.2,.075,-.88,1.08,0,mat(0xc9b98a,.3,.9))});
{const f=new T.Group();f.position.set(DC-DW+.03,0,BZ);st.add(f);leaf(f,1);box(f,.05,DH,.09,.955,DH/2,-.01,frameM);[.14,2.86].forEach(y=>box(f,.03,.2,.03,.86,y,-.05,mat(0xc9b98a,.3,.9)))}
const signT=tex(256,96,(g,w,h)=>{g.fillStyle='#0d7a43';g.fillRect(0,0,w,h);g.fillStyle='#eafff2';g.font='700 46px Cabin,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('KIJÁRAT',w/2,h/2+3)});
box(st,.74,.27,.05,DX,DH+.62,BZ-.1,mat(0x1c3a2a));plane(.7,.24,new T.MeshBasicMaterial({map:signT}),DX,DH+.62,BZ-.13,PI);
const exitL=new T.PointLight(0x4dff9a,.8,5.5,1.8);exitL.position.set(DX,DH+.1,BZ-.55);scene.add(exitL);
// parafatábla
const corkT=tex(1024,512,(g,w,h)=>{g.fillStyle='#b98a55';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=pick(['#8f6437','#d3a86f','#a87845','#7d5630'])+'88';g.fillRect(Math.random()*w,Math.random()*h,rnd(1,5),rnd(1,4))}
 [['#fff',50,50,200,260,['Órarend']],['#ffe98a',290,60,170,170,['Labdázni','TILOS!']],['#fff',500,40,210,280,['Tűzriadó']],['#bfe3ff',750,70,210,170,['Osztálypénz:','ne kérdezd']],['#ffc9d6',300,270,170,190,['Elveszett:','egy türelem']],['#fff',760,280,190,190,['Koncert:','TANTERV']]].forEach(([c,x,y,a,b,t],i)=>{g.save();g.translate(x+a/2,y+b/2);g.rotate((i%3-1)*.04);g.fillStyle='#0004';g.fillRect(-a/2+5,-b/2+6,a,b);g.fillStyle=c;g.fillRect(-a/2,-b/2,a,b);g.fillStyle='#222';g.font='700 28px Cabin,Arial';t.forEach((s,k)=>g.fillText(s,-a/2+14,-b/2+40+k*34));g.fillStyle='#8a8f94';if(i==0||i==2)for(let r=0;r<6;r++)for(let q=0;q<5;q++)g.fillRect(-a/2+14+q*36,-b/2+64+r*30,30,i?6:22);g.fillStyle='#d8382a';g.beginPath();g.arc(0,-b/2+8,8,0,7);g.fill();g.restore()})});
box(st,2.5,1.3,.05,XC,1.65,BZ-.03,mat(0x6b4a2a,.6));plane(2.38,1.18,new T.MeshStandardMaterial({map:corkT,roughness:.95}),XC,1.65,BZ-.06,PI);

// modern fehér tábla, filctollal írva, rajta a filccel rajzolt kosár
const alu=mat(0xc9ced2,.35,.6),wbM=mat(0xf4f6f5,.28);
const whiteboard=(x,w)=>{box(st,w,1.72,.03,x,1.62,-D+.025,wbM);[-1,1].forEach(q=>{box(st,.035,1.76,.05,x+q*w/2,1.62,-D+.03,alu);box(st,w+.035,.035,.05,x,1.62+q*.865,-D+.03,alu)})};
const BX=-.1,boardT=tex(1024,420,(g,w,h)=>{g.fillStyle='#f6f8f7';g.fillRect(0,0,w,h);for(let i=0;i<26;i++){g.fillStyle=`rgba(90,120,170,${rnd(.004,.022)})`;g.beginPath();g.ellipse(rnd(0,w),rnd(0,h),rnd(60,200),rnd(8,30),rnd(-.3,.3),0,7);g.fill()}
 g.lineCap=g.lineJoin='round';g.fillStyle='#1c3fa8';g.font='700 84px Caveat,cursive';g.fillText(boardDay===2?'Ma témazáró!':'Holnap témazáró!',44,110,510);g.strokeStyle='#d12a22';g.lineWidth=6;g.beginPath();g.moveTo(46,128);g.quadraticCurveTo(250,118,480,130);g.stroke();
 g.fillStyle='#1b1d20';g.font='700 60px Caveat,cursive';g.fillText('Aki rongál, az bent marad.',44,205,530);g.fillStyle='#d12a22';g.font='700 78px Caveat,cursive';g.fillText('ÖRÖKRE.',44,290);
 g.strokeStyle='#d12a22';g.lineWidth=8;g.beginPath();g.ellipse(650,70,62,20,0,0,7);g.stroke();g.strokeStyle='#1b1d20';g.lineWidth=4;for(let i=-3;i<4;i++){g.beginPath();g.moveTo(650+i*19,86);g.lineTo(650+i*11,160);g.stroke()}[108,132,156].forEach((y,i)=>{g.beginPath();g.moveTo(600+i*8,y);g.lineTo(700-i*8,y);g.stroke()});
 g.strokeStyle='#1b1d20';g.lineWidth=5;g.beginPath();g.moveTo(760,350);g.lineTo(990,350);g.moveTo(780,370);g.lineTo(780,120);g.stroke();g.strokeStyle='#168a4a';g.lineWidth=6;g.beginPath();g.moveTo(780,340);for(let x=0;x<200;x+=4)g.lineTo(780+x,340-(x*x)/200);g.stroke();g.fillStyle='#168a4a';g.font='700 50px Caveat,cursive';g.fillText('f(x) = x²',812,165)});
whiteboard(BX,4);plane(3.9,1.62,new T.MeshStandardMaterial({map:boardT,roughness:.28}),BX,1.62,-D+.045);
box(st,1.3,.025,.1,BX,.755,-D+.09,alu);[[-.5,0x1c3fa8],[-.33,0xd12a22],[-.16,0x168a4a],[.01,0x1b1d20]].forEach(([x,c])=>{const m=cyl(st,.011,.011,.12,BX+x,.78,-D+.1,mat(0xf5f5f2,.4));m.rotation.z=PI/2;const q=cyl(st,.012,.012,.045,BX+x+.045,.78,-D+.1,mat(c,.4));q.rotation.z=PI/2});box(st,.17,.04,.06,BX+.4,.788,-D+.1,mat(0x27456e,.8));

// vetítőtábla balra, projektor a bal padsor 2. padja felett
const PX=-3.3,projT=tex(512,384,(g,w,h)=>{
 g.clearRect(0,0,w,h);
 if(projT_evil==='tori'){g.fillStyle='#7a2a1c';g.fillRect(24,20,w-48,58);g.fillStyle='#fff';g.font='700 36px Cabin,Arial';g.fillText('Történelem',42,61);g.fillStyle='#223';g.font='600 29px Cabin,Arial';['A mohácsi csata','1526. augusztus 29.','','Tanulság:','ne késs el.'].forEach((t,i)=>g.fillText(t,42,130+i*42))}
 else if(!projT_evil){g.fillStyle='#1f4e8c';g.fillRect(24,20,w-48,58);g.fillStyle='#fff';g.font='700 36px Cabin,Arial';g.fillText('Szabadesés',42,61);g.fillStyle='#223';g.font='600 27px Cabin,Arial';['Ami fent van,','az egyszer leesik.','h = ½ · g · t²'].forEach((t,i)=>g.fillText(t,42,140+i*46));g.strokeStyle='#c23b2a';g.lineWidth=6;g.beginPath();g.moveTo(420,130);g.lineTo(420,310);g.lineTo(402,282);g.moveTo(420,310);g.lineTo(438,282);g.stroke();g.fillStyle='#e07b30';g.beginPath();g.arc(420,118,20,0,7);g.fill()}
 else{for(let i=0;i<260;i++){g.fillStyle=`rgba(200,${rnd(10,60)|0},20,${Math.random()*.16})`;g.fillRect(Math.random()*w,Math.random()*h,rnd(10,90),2)}g.fillStyle='#d01408';g.textAlign='center';g.font='400 104px "Metal Mania","Cabin Sketch",fantasy';g.fillText('BENT',w/2,175);g.fillText('MARADSZ',w/2,285);g.textAlign='left'}});
var projT_evil,boardDay;
whiteboard(PX,2.16);
const projM=new T.MeshBasicMaterial({map:projT,transparent:true});const projP=plane(1.9,1.42,projM,PX,1.64,-D+.047);
const COL=[-4.92,-1.7,2.45],ROW=i=>-3.3+i*1.5;
box(st,.34,.13,.3,COL[0],2.62,ROW(1),mat(0xe8e9ea,.4));box(st,.04,H-2.68,.04,COL[0],(H+2.68)/2,ROW(1),mat(0xb9bcbd,.4,.5));cyl(st,.045,.045,.05,COL[0]-.05,2.62,ROW(1)-.17,mat(0x20262c,.1,.6)).rotation.x=PI/2;
const lens=ball(scene,.032,COL[0]-.05,2.62,ROW(1)-.19,new T.MeshBasicMaterial({color:0xcfe4ff}));lens.castShadow=false;
const beam=new T.Mesh(new T.CylinderGeometry(.03,1.05,1,4,1,true),new T.MeshBasicMaterial({color:0x9fc0ff,transparent:true,opacity:.035,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
{const a=V(COL[0]-.05,2.62,ROW(1)-.2),b=V(PX,1.64,-D+.1);beam.position.copy(a).add(b).multiplyScalar(.5);beam.quaternion.setFromUnitVectors(V(0,1,0),a.clone().sub(b).normalize());beam.rotateY(PI/4);beam.scale.y=a.distanceTo(b);scene.add(beam)}
const projL=new T.PointLight(0xbcd2ff,.5,5,1.6);projL.position.set(PX,1.7,-D+1);scene.add(projL);
if(document.fonts)Promise.allSettled(['700 62px "Cabin Sketch"','700 80px Caveat','700 46px Cabin','400 90px "Metal Mania"'].map(f=>document.fonts.load(f,'áőŰ A'))).then(()=>[boardT,signT,projT,corkT,shirtT].forEach(t=>t.redraw())).catch(()=>{});

// táblavilágítás
const lamp=new T.Group();scene.add(lamp);
const tubeM=new T.MeshStandardMaterial({color:0xffffff,emissive:0xfff1c9,emissiveIntensity:1.6});
{box(lamp,3.1,.1,.17,1.55,0,0,mat(0xd6d8d2,.4,.5));const t=cyl(lamp,.028,.028,2.9,1.55,-.07,.03,tubeM);t.rotation.z=PI/2;t.castShadow=false}
[-1.2,1.2].forEach(x=>box(st,.05,.05,.5,BX+x,2.98,-D+.25,mat(0x77796f,.4,.6)));
const lampL=new T.PointLight(0xffe9bd,1,6,1.7);scene.add(lampL);
const lampUp=()=>{lamp.position.set(BX-1.55,2.9,-D+.48);lamp.rotation.set(0,0,0);lampL.position.set(BX,2.65,-D+.9);lampL.color.set(0xffe9bd);tubeM.emissiveIntensity=1.6};
const lampDown=()=>{lamp.position.set(BX-1.6,.07,-D+.75);lamp.rotation.set(.5,-.06,0);tubeM.emissiveIntensity=0};
const shards=new T.Group();scene.add(shards);
for(let i=0;i<34;i++){const s=box(shards,rnd(.02,.09),.008,rnd(.02,.06),BX+rnd(-1.7,1.7),.008,-D+rnd(.3,1.3),mat(0xdfeeea,.1,.3));s.rotation.y=rnd(0,6)}
bakeOwn(shards);

// 4 nagy ablak: alul szögletes, fent a plafonig érő boltív; alattuk radiátor, odakint kiskert és egy régi bérház
const WZ=[-4.9,-1.4,2.1,5.6],WW=2.8,WY0=.98,WY1=3.2,WR=WW/2,WS=H-.12-WR; // WY1: a nyíló rész teteje, WS: innen indul az ív
const arch=(p,x,r)=>{p.moveTo(x-r,WY0);p.lineTo(x+r,WY0);p.lineTo(x+r,WS);p.absarc(x,WS,r,0,PI,false);p.lineTo(x-r,WY0);return p};
{const sh=new T.Shape([[-BZ,0],[D,0],[D,H],[-BZ,H]].map(a=>new T.Vector2(...a)));WZ.forEach(z=>sh.holes.push(arch(new T.Path(),-z,WR)));const g=new T.ShapeGeometry(sh,28),u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/3.5,p.getY(i)/H);const o=mesh(g,wallM,scene,-WL,0,0);o.rotation.y=PI/2;o.castShadow=false}
const outs=[],outM=(o)=>{const m=new T.MeshBasicMaterial(Object.assign({fog:false},o));outs.push([m,m.color.clone()]);return m};
const YARD=-8,FX=-WL-13; // második emelet: a kiskert 8 m-rel lejjebb, szemben sötétzöld bérház
const facT=tex(1024,1024,(g,w,h)=>{g.fillStyle='#3f6350';g.fillRect(0,0,w,h);grime(g,w,h,5000,.05);
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){const x=256+i*512,y=j*512;
  g.fillStyle='#4d7560';g.fillRect(x-256,y,46,512);g.fillStyle='#0002';g.fillRect(x-210,y,7,512);g.fillStyle='#f0e4c6';g.fillRect(x-262,y+34,58,26);g.fillStyle='#28402f';g.fillRect(x-256,y+60,46,5);
  g.fillStyle='#0003';g.fillRect(x-92,y+146,206,300);g.fillStyle='#efe3c7';g.fillRect(x-104,y+136,208,306);g.fillStyle='#325140';g.fillRect(x-84,y+154,168,288);
  const s=g.createLinearGradient(0,y+165,0,y+440);s.addColorStop(0,'#7f95a6');s.addColorStop(.5,'#3c4a55');s.addColorStop(1,'#232c33');g.fillStyle=s;g.fillRect(x-70,y+168,140,272);
  g.fillStyle='#ffffff22';g.beginPath();g.moveTo(x-70,y+330);g.lineTo(x+20,y+168);g.lineTo(x+60,y+168);g.lineTo(x-70,y+400);g.fill();if((i+j)%2){g.fillStyle='#efe9dccc';g.fillRect(x-66,y+172,26,264);g.fillRect(x+40,y+172,26,264)}
  g.fillStyle='#f3efe4';g.fillRect(x-5,y+168,10,272);g.fillRect(x-70,y+244,140,9);g.fillRect(x-74,y+162,148,8);[-74,66].forEach(q=>g.fillRect(x+q,y+162,8,280));
  g.fillStyle='#f2e7cd';g.fillRect(x-118,y+440,236,18);g.fillStyle='#0004';g.fillRect(x-112,y+458,224,9);[-104,84].forEach(q=>{g.fillStyle='#dfcda4';g.fillRect(x+q,y+458,20,28)});
  g.fillStyle='#0003';g.beginPath();if((i+j)%2){g.moveTo(x-122,y+142);g.lineTo(x,y+74);g.lineTo(x+122,y+142)}else g.ellipse(x,y+142,122,62,0,PI,0);g.fill();
  g.fillStyle='#f4ead2';g.beginPath();if((i+j)%2){g.moveTo(x-122,y+132);g.lineTo(x,y+64);g.lineTo(x+122,y+132)}else g.ellipse(x,y+132,122,62,0,PI,0);g.fill();
  g.fillStyle='#4a705c';g.beginPath();if((i+j)%2){g.moveTo(x-84,y+122);g.lineTo(x,y+80);g.lineTo(x+84,y+122)}else g.ellipse(x,y+122,88,40,0,PI,0);g.fill();g.fillStyle='#f4ead2';g.beginPath();g.arc(x,y+106,11,0,7);g.fill();
  if(i==0&&j==1){g.strokeStyle='#23282b';g.lineWidth=5;g.strokeRect(x-128,y+366,256,82);g.lineWidth=3;for(let k=-118;k<125;k+=15){g.beginPath();g.moveTo(x+k,y+366);g.lineTo(x+k,y+448);g.stroke()}}
  g.fillStyle='#f2e7cd';g.fillRect(x-256,y+488,512,12);g.fillStyle='#0004';g.fillRect(x-256,y+500,512,12);g.fillStyle='#4b735e';g.fillRect(x-256,y,512,10)}});
const facG=tex(1024,614,(g,w,h)=>{g.fillStyle='#38584a';g.fillRect(0,0,w,h);grime(g,w,h,3000,.07);g.strokeStyle='#0003';g.lineWidth=5;for(let y=0;y<h;y+=62){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();for(let x=(y/62%2)*64;x<w;x+=128){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+62);g.stroke()}}
 [256,768].forEach((x,i)=>{g.fillStyle='#d9d3bd';g.beginPath();g.arc(x,250,140,PI,0);g.lineTo(x+140,h);g.lineTo(x-140,h);g.fill();g.fillStyle=i?'#2f4a3c':'#3a2c20';g.beginPath();g.arc(x,250,112,PI,0);g.lineTo(x+112,h);g.lineTo(x-112,h);g.fill();g.strokeStyle='#0006';g.lineWidth=6;g.beginPath();g.moveTo(x,140);g.lineTo(x,h);g.moveTo(x-112,250);g.lineTo(x+112,250);g.stroke();[-84,28].forEach(q=>{g.strokeRect(x+q,290,56,120);g.strokeRect(x+q,440,56,130)})})});
const uvr=(o,a,b)=>{const u=o.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*a,u.getY(i)*b);o.receiveShadow=false;return o};
{const fm=outM({map:facT}),gm=outM({map:facG}),fs=outM({map:facT,color:0xb9bcc4}),gs=outM({map:facG,color:0xb9bcc4}),hi=outM({color:lin(0xe6dfc8)}),lo=outM({color:lin(0x2a4434)});
 // 5 szint, fölötte párkány, cseréptető, tetőablakok, kémények
 const TOP=YARD+21,RD=2.8,RH=5.8,qs=[],q=o=>{o.castShadow=o.receiveShadow=false;if(!o.material.map)qs.push(o);return o};uvr(plane(70,16.8,fm,FX,YARD+12.6,0,PI/2),10,2);uvr(plane(70,4.2,gm,FX,YARD+2.1,0,PI/2),10,1);
 [-21,22.5].forEach(z=>{const a=z<0?0:PI;uvr(plane(14,16.8,fs,FX+7,YARD+12.6,z,a),2,2);uvr(plane(14,4.2,gs,FX+7,YARD+2.1,z,a),2,1)});
 for(let k=0;k<5;k++){const y=YARD+4.2+k*4.2,e=k==4?1.7:1;[[.42*e,.16*e,0,hi],[.36*e,.12*e,-.14*e,lo]].forEach(([d,h,o,m])=>q(box(scene,d,h,46,FX+d/2,y+o,.7,m)))}
 const roofT=tex(512,512,(g,w,h)=>{g.fillStyle='#5c2418';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=-1;x<16;x++){const k=rnd(-22,24),X=x*32+(y%2)*16,Y=y*32;g.fillStyle=`rgb(${168+k},${74+k*.6},${48+k*.4})`;g.beginPath();g.moveTo(X+1,Y);g.lineTo(X+31,Y);g.lineTo(X+31,Y+20);g.quadraticCurveTo(X+16,Y+42,X+1,Y+20);g.fill();g.strokeStyle='#3a130b';g.lineWidth=2.5;g.beginPath();g.moveTo(X+1,Y+20);g.quadraticCurveTo(X+16,Y+42,X+31,Y+20);g.stroke()}}),rm=outM({map:roofT}),ang=Math.atan2(RD,RH),rl=Math.hypot(RD,RH);
 {const o=q(uvr(plane(70,rl,rm,0,0,0,0),26,2.6));const p=new T.Group();p.rotation.y=PI/2;p.position.set(FX+.5,TOP+.1,0);scene.add(p);o.position.set(0,RH/2,-RD/2);o.rotation.x=-ang;p.add(o);q(box(scene,.3,.25,60,FX+.5-RD,TOP+RH+.15,0,outM({color:lin(0x7d3220)})))}
 q(cyl(scene,.11,.11,46,FX+.8,TOP+.1,.7,outM({color:lin(0x5d6a66)}),8)).rotation.x=PI/2;
 [-9,-2,5,12].forEach(z=>{const x=FX-.45;q(box(scene,1.6,1.5,1.5,x,TOP+1.9,z,hi));q(box(scene,.05,1,.95,x+.81,TOP+1.9,z,outM({color:lin(0x2a3942)})));q(box(scene,.07,1,.06,x+.83,TOP+1.9,z,hi));[-1,1].forEach(k=>{const a=q(box(scene,1.9,.1,1.15,x+.1,TOP+2.95,z+k*.45,outM({color:lin(0x9a4128)})));a.rotation.x=k*.62})});
 [-5.5,8.5].forEach(z=>{q(box(scene,.8,2.4,1.5,FX-2.6,TOP+6,z,outM({color:lin(0x8a4a34)})));[-.4,.4].forEach(k=>q(cyl(scene,.14,.16,.5,FX-2.6,TOP+7.4,z+k,outM({color:lin(0xb0603f)}),8)))});
 // iskolai kiskert: ágyások, komposztálók, ösvény, fészer
 const grassT=tex(512,512,(g,w,h)=>{g.fillStyle='#5a7c3a';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.strokeStyle=pick(['#6f9447','#4b6b2f','#86a658','#3f5d28']);g.lineWidth=1.5;const x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd(-4,4),y-rnd(4,10));g.stroke()}});
 uvr(plane(14,46,outM({map:grassT}),FX+7,YARD,.7,0,-PI/2),5,16);const O=(c)=>outM({color:lin(c)}),soil=O(0x4a3020),plank=O(0x9a6f42),plank2=O(0x7c5631),path=O(0xb9ad92),lv=[O(0x4f8f36),O(0x79b04a),O(0x2f6d33)],red=O(0xd23c28),orange=O(0xe07a26),purp=O(0x6a3a78),yel=O(0xe8c43a);
 q(box(scene,1.1,.04,40,-WL-4.4,YARD+.02,0,path));for(let i=0;i<5;i++)q(box(scene,9,.04,.8,-WL-8.2,YARD+.02,-11.6+i*5.6,path));
 const plant=[(x,z)=>{q(ball(scene,.24,x,YARD+.5,z,lv[1],1,.7,1));q(ball(scene,.15,x,YARD+.6,z,lv[0],1,.8,1))},(x,z)=>{q(cyl(scene,.02,.02,1.1,x,YARD+.85,z,plank,5));[.6,.9,1.15].forEach((y,k)=>{q(ball(scene,.17,x+rnd(-.08,.08),YARD+y,z,lv[2],1,.8,1));q(ball(scene,.06,x+.15,YARD+y-.05,z+rnd(-.1,.1),red))})},(x,z)=>{for(let k=0;k<4;k++){const c=q(mesh(new T.ConeGeometry(.05,.4,5),lv[k%2],scene,x+rnd(-.08,.08),YARD+.55,z+rnd(-.08,.08)));c.rotation.x=rnd(-.4,.4)}q(ball(scene,.06,x,YARD+.36,z,orange))},(x,z)=>{q(ball(scene,.2,x,YARD+.48,z,lv[2],1.2,.6,1.2));q(ball(scene,.13,x+.1,YARD+.42,z+.12,k4%2?purp:yel,1,1.3,1))}];let k4=0;
 SEG=7;for(let i=0;i<5;i++)for(let j=0;j<2;j++){const x=-WL-6.6-j*3.4,z=-14.4+i*5.6+0,w=2.6,d=3.9;q(box(scene,w,.32,d,x,YARD+.16,z,plank));q(box(scene,w-.16,.04,d-.16,x,YARD+.33,z,soil));k4++;const f=plant[(i*2+j)%4];for(let a=0;a<3;a++)for(let b=0;b<5;b++)f(x-.8+a*.8,z-1.5+b*.75)}SEG=20;
 // három komposzttartó lécekből
 [0,1,2].forEach(i=>{const x=-WL-2,z=1.2+i*1.9;[[0,-.75,1.5,.07],[0,.75,1.5,.07],[-.75,0,.07,1.5],[.75,0,.07,1.5]].forEach(([a,b,w,d])=>{for(let k=0;k<5;k++)q(box(scene,w,.15,d,x+a,YARD+.14+k*.22,z+b,k%2?plank:plank2))});[[-.75,-.75],[.75,-.75],[-.75,.75],[.75,.75]].forEach(([a,b])=>q(box(scene,.1,1.25,.1,x+a,YARD+.62,z+b,plank2)));q(ball(scene,.68,x,YARD+.55+i*.12,z,soil,1,.7,1));for(let k=0;k<9;k++)q(ball(scene,.09,x+rnd(-.4,.4),YARD+1.0+i*.11,z+rnd(-.4,.4),pick([...lv,orange,yel,red]),1.3,.5,1))});
 // locsolókanna, talicska, madárijesztő, fészer, fa
 q(cyl(scene,.18,.2,.4,-WL-3.2,YARD+.22,-1.2,O(0x3f7f9a),12));q(cyl(scene,.02,.03,.5,-WL-3.2,YARD+.36,-.88,O(0x3f7f9a),6)).rotation.x=.9;
 {const x=-WL-8.4,z=1.9;q(cyl(scene,.04,.04,2.1,x,YARD+1.05,z,plank2,6));q(box(scene,.06,.06,1.5,x,YARD+1.5,z,plank2));q(box(scene,.25,.75,.6,x,YARD+1.3,z,O(0x8a2f2a)));q(ball(scene,.19,x,YARD+1.95,z,O(0xe0c590)));q(cyl(scene,.12,.15,.25,x,YARD+2.2,z,O(0x2c2a28),10));q(cyl(scene,.32,.32,.03,x,YARD+2.08,z,O(0x2c2a28),12))}
 q(box(scene,2.4,2.3,3,-WL-3,YARD+1.15,-9.5,plank));[-1,1].forEach(k=>{q(box(scene,1.6,.08,3.3,-WL-3+k*.65,YARD+2.65,-9.5,O(0x5a3a2a))).rotation.z=-k*.55});
 [[-WL-11.3,-7],[-WL-11.6,9]].forEach(([x,z])=>{q(cyl(scene,.13,.2,2.6,x,YARD+1.3,z,plank2,8));for(let k=0;k<12;k++)q(ball(scene,rnd(.55,.9),x+rnd(-1,1),YARD+rnd(2.7,4.2),z+rnd(-1,1),lv[k%3],1,.8,1));for(let k=0;k<8;k++)q(ball(scene,.09,x+rnd(-1.4,1.4),YARD+rnd(2.4,4),z+rnd(-1.4,1.4),red))});
 // az iskola külső fala (a végén, mászás közben látszik)
 const ownT=tex(512,512,(g,w,h)=>{g.fillStyle='#d9b45a';g.fillRect(0,0,w,h);grime(g,w,h,2600,.07);g.fillStyle='#0002';g.fillRect(0,h-26,w,4)}),om=outM({map:ownT}),sh=new T.Shape([[-22,YARD],[22,YARD],[22,16],[-22,16]].map(a=>new T.Vector2(...a)));WZ.forEach(z=>sh.holes.push(arch(new T.Path(),z,WR)));const og=new T.ShapeGeometry(sh,20);{const u=og.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/4,u.getY(i)/4)}const ow=q(mesh(og,om,scene,-WL-.12,0,0));ow.rotation.y=-PI/2;WZ.forEach(z=>q(box(scene,.3,.12,WW+.5,-WL-.25,WY0-.08,z,hi)));
 const yd=new T.Group();scene.add(yd);qs.forEach(o=>yd.add(o));bakeStatic(yd,true)}
// cica az egyik szemközti ablakban
const CAT=V(FX+.16,1.36,1.75),catT=tex(256,256,(g)=>{g.clearRect(0,0,256,256);const c='#e08a35';g.lineCap='round';g.strokeStyle=c;g.lineWidth=20;g.beginPath();g.moveTo(180,226);g.quadraticCurveTo(246,220,226,150);g.stroke();g.fillStyle=c;g.beginPath();g.ellipse(126,184,56,62,0,0,7);g.fill();g.beginPath();g.arc(120,96,46,0,7);g.fill();[[80,72,78,22,112,54],[128,54,162,22,160,72]].forEach(a=>{g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.lineTo(a[4],a[5]);g.fill()});g.fillStyle='#f7ead2';g.beginPath();g.ellipse(122,196,28,38,0,0,7);g.fill();g.beginPath();g.ellipse(120,114,22,15,0,0,7);g.fill();[96,144].forEach(x=>{g.fillStyle='#f7ead2';g.beginPath();g.ellipse(x,238,17,11,0,0,7);g.fill()});g.strokeStyle='#a85a18';g.lineWidth=6;[[104,56,104,72],[120,52,120,70],[136,56,136,72],[74,170,96,174],[74,192,94,194]].forEach(a=>{g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.stroke()});g.fillStyle='#1d2a12';[102,138].forEach(x=>{g.beginPath();g.ellipse(x,94,7,9,0,0,7);g.fill()});g.fillStyle='#c2564a';g.beginPath();g.arc(120,108,5,0,7);g.fill();g.strokeStyle='#fff9';g.lineWidth=2;[-1,1].forEach(k=>[0,8].forEach(d=>{g.beginPath();g.moveTo(120+k*22,110+d);g.lineTo(120+k*62,104+d*2);g.stroke()}))});
const cat=plane(.95,.95,outM({map:catT,transparent:true}),CAT.x,CAT.y,CAT.z,PI/2);cat.receiveShadow=false;
const catEyes=[-1,1].map(k=>{const e=ball(scene,.022,CAT.x+.03,CAT.y+.13,CAT.z+k*.067+.03,new T.MeshBasicMaterial({color:0xb8ff6a,fog:false}));e.castShadow=false;e.visible=false;return e});
const leaves=[],white=mat(0xe4e1d4,.55);
WZ.forEach(z=>{box(st,.16,.07,WW+.1,-WL,WY1,z,white);box(st,.3,.05,WW+.16,-WL+.1,WY0,z,white);[-1,1].forEach(k=>box(st,.16,WS-WY0,.07,-WL,(WY0+WS)/2,z+k*WR,white));
 {const a=mesh(new T.TorusGeometry(WR,.045,8,32,PI),white,st,-WL,WS,z);a.rotation.y=PI/2;a.scale.z=1.7;const b=mesh(new T.TorusGeometry(.48,.022,6,20,PI),white,st,-WL,WS,z);b.rotation.y=PI/2;box(st,.1,.06,WW,-WL,WS,z,white);box(st,.08,WS-WY1,.06,-WL,(WS+WY1)/2,z,white);box(st,.06,.045,WW,-WL,(WS+WY1)/2,z,white);
  for(let k=1;k<4;k++){const t=k*PI/4,q=box(st,.05,WR-.48,.045,-WL,WS+Math.sin(t)*(WR+.48)/2,z+Math.cos(t)*(WR+.48)/2,white);q.rotation.x=PI/2-t}
  const gg=new T.Shape();gg.moveTo(-WR,WY1);gg.lineTo(WR,WY1);gg.lineTo(WR,WS);gg.absarc(0,WS,WR,0,PI,false);const q=mesh(new T.ShapeGeometry(gg,20),glass,scene,-WL,0,z);q.rotation.y=PI/2;q.castShadow=false}
 [-1,1].forEach(k=>{const g=new T.Group();g.position.set(-WL+.03,(WY0+WY1)/2,z+k*(WW/2-.05));scene.add(g);const lw=WW/2-.06,h=WY1-WY0-.08,c=-k*lw/2;
  box(g,.05,.07,lw,0,h/2-.03,c,white);box(g,.05,.07,lw,0,-h/2+.03,c,white);box(g,.05,h,.07,0,0,c-lw/2+.03,white);box(g,.05,h,.07,0,0,c+lw/2-.03,white);box(g,.04,.04,lw,0,h*.17,c,white);box(g,.04,.04,lw,0,-h*.17,c,white);bakeOwn(g);
  const q=box(g,.01,h-.1,lw-.1,0,0,c,glass);q.castShadow=false;leaves.push({g,k})});
 for(let k=0;k<13;k++)box(st,.12,.62,.13,-WL+.13,.45,z-.96+k*.16,mat(0xd9d6c9,.45,.1));box(st,.05,.05,2.2,-WL+.13,.1,z,mat(0xbdb9aa,.5,.2))});
solid(-WL+.1,ZC,.24,LEN);
const openWin=k=>leaves.forEach(l=>l.g.rotation.y=-l.k*1.35*k);

// jobb fal: fogas kabátokkal és tesicuccokkal, utána végig a kétsoros kis szekrények
box(st,.04,.16,3.5,W-.03,1.72,-4.35,mat(0x8a5f36,.6));
for(let i=0;i<13;i++){const z=-5.95+i*.27,x=W-.13;box(st,.12,.02,.02,W-.09,1.7,z,mat(0xb9bcbd,.3,.8));
 if(i%3==2){const c=pick([0x2f63a0,0xb9342b,0xe0b23c]);ball(st,.13,x-.02,1.2,z,mat(c,.9),.8,1.35,.95);cyl(st,.012,.012,.36,x,1.5,z,mat(0xeeeeee));if(i==5)[-.05,.06].forEach(o=>box(st,.24,.08,.09,x-.03,.08,z+o*1.4,mat(0xf0f0ee,.6)))}
 else{const c=mat([0x27364d,0x7a2f35,0x3d5a45,0x20201f,0x8a6a3a,0x51607a,0x5a3d63,0x2d5b6b,0xb0532c][i%9],.95),h=rnd(.75,.95);const b=cyl(st,.09,.17,h,x,1.66-h/2,z,c,12);b.scale.set(.75,1,.8);ball(st,.09,x,1.66,z,c,.8,.6,.95);[-1,1].forEach(s=>{const a=cyl(st,.045,.04,h*.75,x-.02,1.6-h*.37,z+s*.115,c,8);a.rotation.x=s*-.08})}}
solid(W-.13,-4.35,.26,3.6);
const LZ=-2.3,LH=1.42,LN=23,LW=(D-LZ)/LN,LR=(LH-.06)/2,wood=mat(0xa87442,.6),woodD=mat(0x6d4726,.7);
box(st,.42,.06,D-LZ,W-.22,.03,(LZ+D)/2,woodD);box(st,.02,LH,D-LZ,W-.02,LH/2,(LZ+D)/2,woodD);box(st,.45,.03,D-LZ+.02,W-.225,LH+.005,(LZ+D)/2,wood);box(st,.41,.02,D-LZ,W-.22,.06+LR,(LZ+D)/2,wood);
for(let i=0;i<=LN;i++)box(st,.41,LH-.06,.016,W-.22,(LH+.06)/2,clamp(LZ+i*LW,LZ+.008,D-.008),wood);
// ajtók: felső sor 1-23, alsó sor 24-46; mindegyik külön nyitható
const lockT=tex(LN*128,440,(g,w,h)=>{for(let n=0;n<LN*2;n++){const x=n%LN*128,y=(n/LN|0)*220,k=rnd(-14,14);g.fillStyle=`rgb(${176+k},${124+k},${72+k*.8})`;g.fillRect(x,y,128,220);
  for(let i=0;i<16;i++){g.strokeStyle=`rgba(${pick(['92,54,22','222,172,112'])},${rnd(.12,.34)})`;g.lineWidth=rnd(1,3);const a=x+rnd(0,128);g.beginPath();g.moveTo(a,y);g.bezierCurveTo(a+rnd(-9,9),y+70,a+rnd(-9,9),y+150,a+rnd(-5,5),y+220);g.stroke()}
  g.fillStyle='#2b1808';g.fillRect(x,y,3,220);g.fillRect(x+125,y,3,220);g.fillRect(x,y,128,3);g.fillRect(x,y+217,128,3);g.strokeStyle='#5a3515aa';g.lineWidth=4;g.strokeRect(x+15,y+15,98,190);g.strokeStyle='#e9bd8455';g.lineWidth=2;g.strokeRect(x+18,y+18,98,190);
  g.fillStyle='#f3ecd8';g.fillRect(x+31,y+34,66,48);g.strokeStyle='#8a7340';g.lineWidth=4;g.strokeRect(x+31,y+34,66,48);g.fillStyle='#1d1711';g.font='700 40px Cabin,Arial';g.textAlign='center';g.fillText(n+1,x+64,y+72);
  g.fillStyle='#caa95a';g.beginPath();g.arc(x+104,y+120,8,0,7);g.fill();g.fillStyle='#7a6128';g.beginPath();g.arc(x+104,y+121,3,0,7);g.fill()}});
const lockM=new T.MeshStandardMaterial({map:lockT,roughness:.6}),lockers=[];
for(let n=0;n<LN*2;n++){const c=n%LN,row=n/LN|0,g=new T.Group(),z=LZ+c*LW,y=row?.06+LR/2:.06+LR*1.5;g.position.set(W-.432,y,z);scene.add(g);
 const p=mesh(new T.PlaneGeometry(LW-.004,LR-.008),lockM,g,0,0,LW/2),u=p.geometry.attributes.uv;p.rotation.y=-PI/2;p.castShadow=false;for(let i=0;i<4;i++)u.setXY(i,(c+u.getX(i))/LN,(1-row+u.getY(i))/2);const bp=mesh(p.geometry.clone(),woodD,g,.004,0,LW/2);bp.rotation.y=PI/2;bp.visible=bp.castShadow=false;lockers.push({bp,g,n:n+1,z:z+LW/2,y,open:false});
 const tt=new T.Group();tt.visible=false;scene.add(tt);lockers[n].tt=tt;const it=n*7%5,f=y-LR/2+.01,cz=z+LW/2;if(it==0)for(let i=0;i<4;i++)box(tt,.2,.03,.26,W-.2,f+.02+i*.032,cz,mat(pick([0xc7472f,0x2f6db0,0xe0b23c,0x3b8a5b]),.7));if(it==1)ball(tt,.13,W-.2,f+.13,cz,mat(pick([0x20344f,0x6b2430,0x2c4a38]),.9),.9,1,1.1);if(it==2)[-.07,.07].forEach(q=>box(tt,.27,.09,.09,W-.22,f+.05,cz+q,mat(0xeeeeea,.6)));if(it==3)cyl(tt,.035,.035,.22,W-.24,f+.11,cz,mat(0x3f9fc0,.3))}
solid(W-.22,(LZ+D)/2,.46,D-LZ);
// szekrények tetején pár holmi, kuka a sarokban
[[-1.6,0xb9342b],[.9,0x2c4a78],[3.4,0x4f7a4b]].forEach(([z,c])=>ball(st,.17,W-.22,LH+.15,z,mat(c,.9),.95,.95,1.2));
{const b=mesh(new T.CylinderGeometry(.2,.15,.42,18,1,true),new T.MeshStandardMaterial({color:lin(0x2f63a0),side:T.DoubleSide,roughness:.6}),scene,W-.42,.21,BZ-.5);cyl(st,.15,.15,.02,W-.42,.01,BZ-.5,mat(0x2f63a0,.6));for(let i=0;i<5;i++)ball(st,.05,W-.42+rnd(-.1,.1),.36+rnd(0,.08),BZ-.5+rnd(-.1,.1),mat(0xf0eee4,.9));solid(W-.42,BZ-.5,.42,.42)}
// vasszekrény a sarokban, mellette feleakkora szekrények
{const m=mat(0x8b9294,.4,.55);box(st,.86,1.98,.5,W-.47,.99,-D+.26,m);box(st,.01,1.86,.01,W-.47,1,-D+.515,mat(0x2c3133));[-.06,.06].forEach(o=>box(st,.02,.2,.03,W-.47+o,1.05,-D+.53,mat(0x2c3133,.3,.7)));[-.22,.22].forEach(o=>{for(let k=0;k<4;k++)box(st,.22,.012,.01,W-.47+o,1.7+k*.05,-D+.513,mat(0x3a4245))});
 [2.24,2.83,3.4].slice(0,2).forEach((x,i)=>{box(st,.57,.98,.46,x+.12,.49,-D+.24,mat(0xa57a48,.55));box(st,.01,.86,.01,x+.12,.5,-D+.475,mat(0x4c351c));[-.05,.05].forEach(o=>ball(st,.014,x+.12+o,.55,-D+.485,mat(0xd8cda8,.3,.8)))});
 for(let i=0;i<7;i++)box(st,.05,.24+i%3*.03,.18,2.2+i*.06,1.11,-D+.22,mat([0x8f2d25,0x2b4d7c,0xd6a637,0x3c6b4e][i%4],.7));ball(st,.13,2.95,1.13,-D+.24,mat(0x3f79a8,.4));cyl(st,.07,.09,.03,2.95,.995,-D+.24,mat(0x33251a));
 solid(3.2,-D+.25,2.6,.54)}
const clockT=tex(256,256,g=>{g.fillStyle='#f2efe2';g.beginPath();g.arc(128,128,124,0,7);g.fill();g.fillStyle='#181818';for(let i=0;i<12;i++){g.save();g.translate(128,128);g.rotate(i*PI/6);g.fillRect(-4,-116,8,i%3?14:26);g.restore()}[[.2,60,10],[2.95,92,6]].forEach(([a,l,w])=>{g.save();g.translate(128,128);g.rotate(a);g.fillRect(-w/2,-l,w,l+10);g.restore()})});
plane(.46,.46,new T.MeshStandardMaterial({map:clockT,transparent:true}),2.75,2.5,-D+.03);

// 3 padsor, soronként 6 kétszemélyes pad, mind a tábla felé néz
const topM=mat(0xc2935c,.5),steel=mat(0x4b5a55,.4,.6),seatM=mat(0xb07c48,.55);
const desk=(x,z,full)=>{const g=new T.Group();g.position.set(x,0,z);st.add(g);
 box(g,1.3,.04,.5,0,.75,0,topM);box(g,1.2,.03,.36,0,.61,0,steel);
 [-.59,.59].forEach(a=>[-.2,.2].forEach(b=>box(g,.035,.74,.035,a,.37,b,steel)));
 [-.32,.32].forEach((a,i)=>{const c=new T.Group();c.position.set(a,0,.36);c.rotation.y=rnd(-.08,.08);g.add(c);box(c,.38,.03,.34,0,.45,0,seatM);box(c,.38,.2,.025,0,.8,.17,seatM);[-.16,.16].forEach(q=>{box(c,.025,.45,.025,q,.22,-.14,steel);box(c,.025,.9,.025,q,.45,.17,steel)});
  if(full[i]){const b=box(g,.2,.02,.28,a+rnd(-.04,.04),.782,rnd(-.04,.04),mat(pick([0xf2efe4,0xc7472f,0x2f6db0,0xe0b23c,0x3b8a5b]),.7));b.rotation.y=rnd(-.3,.3)}});
 if(Math.random()<.5)ball(g,.17,.62,.18,.05,mat(pick([0x20344f,0x6b2430,0x2c4a38]),.9),.7,1.05,.8);
 solid(x,z+.14,1.3,.78)};
/* [oszlop, sor, szék, haj, fiú/lány, menekülés] */
const SEATS=[[0,0,0,'long',0,'d'],[0,1,1,'short',1,'d'],[0,2,0,'pony',0,'d'],[0,3,1,'curly',1,'d'],[0,5,0,'short',1,'d'],[1,0,1,'bun',0,'d'],[1,1,0,'short',1,'d'],[1,2,0,'long',0,'d'],[1,4,1,'curly',0,'d'],[2,1,1,'short',1,'d'],[2,2,0,'pony',0,'d'],[2,3,1,'short',1,'d'],[2,5,1,'long',0,'d'],[2,4,0,'short',1,'d']];
COL.forEach((x,c)=>{for(let r=0;r<6;r++)desk(x,ROW(r),[0,1].map(s=>SEATS.some(q=>q[0]==c&&q[1]==r&&q[2]==s)||Math.random()<.4))});
// tanári asztal közvetlenül a középső padsor első padja előtt
const TZ=ROW(0)-.25-.36;
{const g=new T.Group();g.position.set(COL[1],0,TZ);st.add(g);box(g,1.6,.05,.72,0,.78,0,mat(0x74481f,.4));box(g,.42,.74,.64,-.55,.38,0,mat(0x643c19,.5));box(g,.42,.74,.64,.55,.38,0,mat(0x643c19,.5));box(g,1.5,.5,.03,0,.5,.3,mat(0x643c19,.5));
 for(let i=0;i<5;i++)box(g,.24,.03,.32,-.5,.82+i*.031,rnd(-.03,.03),mat(i%2?0xe8e4d4:0xcfd8dc));cyl(g,.045,.04,.1,.45,.855,.1,mat(0x151515,.3));box(g,.34,.02,.24,.05,.815,-.05,mat(0x2a2d30,.4,.5));box(g,.4,.04,.4,0,.46,-.55,mat(0x2b2b2b,.7));box(g,.4,.5,.04,0,.8,-.74,mat(0x2b2b2b,.7));cyl(g,.03,.03,.46,0,.23,-.55,steel);solid(COL[1],TZ,1.6,.72);solid(COL[1],TZ-.56,.42,.42)}

// odahányt gép egy tanári jellegű asztalon, a vetítőtábla mellett
{const g=new T.Group();g.position.set(-WL+.87,0,-D+.52);st.add(g);const a=mat(0x6b4019,.45),b=mat(0x5c3615,.5),k=mat(0x17191b,.45);box(g,1.25,.05,.66,0,.78,0,a);box(g,.36,.74,.6,-.42,.38,0,b);box(g,.05,.74,.6,.58,.38,0,b);box(g,1.1,.5,.03,.1,.5,-.27,b);
 const m=new T.Group();m.position.set(-.14,.805,-.06);m.rotation.y=.55;g.add(m);box(m,.24,.02,.18,0,.01,0,k);box(m,.05,.16,.04,0,.09,-.02,k);const q=new T.Group();q.position.set(0,.3,.01);q.rotation.set(-.16,0,.07);m.add(q);box(q,.56,.34,.035,0,0,0,k);box(q,.53,.3,.004,0,.005,.02,mat(0x0a1018,.15,.3));
 const kb=new T.Group();kb.position.set(.3,.83,.2);kb.rotation.set(.05,-.62,.1);g.add(kb);box(kb,.44,.02,.15,0,0,0,k);for(let r=0;r<4;r++)for(let i=0;i<13;i++)box(kb,.026,.01,.026,-.195+i*.0325,.014,-.05+r*.033,mat(0x4a4e52,.6));
 const ms=ball(g,.03,.05,.82,.24,k,.9,.55,1.4);ms.rotation.y=1.1;tube(g,[[.2,.82,.1],[.1,.81,-.05],[.35,.81,-.18],[.5,.81,-.25],[.62,.6,-.32],[.6,.1,-.3],[.3,.02,-.2]],.006,k,30);tube(g,[[-.2,.9,-.12],[-.35,.81,-.22],[.1,.81,-.28],[.2,.4,-.34],[.1,.03,-.3]],.007,k,30);for(let i=0;i<3;i++){const p=box(g,.21,.003,.29,-.42+i*.05,.808+i*.004,.12,mat(0xf0eee6,.8));p.rotation.y=.3-i*.35}
 solid(-WL+.87,-D+.5,1.27,.7)}

// lámpák, fények
const ceilM=new T.MeshStandardMaterial({color:0xffffff,emissive:0xfff4da,emissiveIntensity:1});
[-3.25,1.9].forEach(x=>[-4,.65,5.3].forEach(z=>{box(st,.3,.06,1.8,x,LY,z,ceilM);box(st,.34,.05,1.84,x,LY+.05,z,alu);[-.75,.75].forEach(q=>{cyl(st,.009,.009,H-LY,x,(H+LY)/2,z+q,mat(0x2a2c2e,.6),6);cyl(st,.05,.05,.04,x,H-.02,z+q,alu,10)})}));
bakeStatic(st);
const amb=new T.HemisphereLight(0xd6e0ea,0x5a4632,.5);scene.add(amb);
const roomL=[-3.4,4.8].map(z=>{const l=new T.PointLight(0xfff0d0,.6,17,1.15);l.position.set(XC,LY-.15,z);scene.add(l);return l});
const sunL=new T.SpotLight(0xfff0d6,.7,16,1.25,.5,1);sunL.position.set(-.6,LY-.05,-2.6);sunL.target.position.set(-.3,0,-2.6);sunL.castShadow=true;sunL.shadow.mapSize.set(1024,1024);sunL.shadow.camera.near=.3;sunL.shadow.bias=-.003;scene.add(sunL,sunL.target);
const moon=new T.DirectionalLight(0xc3d6ea,.35);moon.position.set(-9,6,-1);scene.add(moon);
const rage=new T.PointLight(0xff2a14,0,5.5,1.8);scene.add(rage);
const torch=new T.SpotLight(0xfff3da,0,17,.56,.55,1.05);torch.castShadow=true;torch.shadow.mapSize.set(1024,1024);torch.shadow.camera.near=.25;torch.shadow.bias=-.002;torch.position.set(.16,-.16,.05);cam.add(torch);torch.target.position.set(0,-.12,-4);cam.add(torch.target);
let power=1; // 1: ég a villany, 0: sötét
const setPower=p=>{power=p;amb.intensity=lerp(.085,.42,p);roomL.forEach(l=>l.intensity=.55*p);sunL.intensity=.75*p;sunL.shadow.autoUpdate=p>.05;ceilM.emissiveIntensity=p;torch.intensity=lerp(1.3,0,p);moon.intensity=lerp(.22,.4,p);
  outs.forEach(([m,c])=>m.color.copy(c).multiplyScalar(lerp(.03,.56,p)));scene.background.copy(lin(0xc4d2dc)).multiplyScalar(lerp(.02,.9,p));catEyes.forEach(e=>e.visible=p<.5)};
const setEvil=e=>{if(projT_evil!==e){projT_evil=e;projT.redraw();projL.color.set(e===true?0xff3a22:0xbcd2ff);beam.material.color.set(e===true?0xff3a22:0x9fc0ff);lens.material.color.set(e===true?0xff5a40:0xcfe4ff)}};

/* ---------- szereplők ---------- */
const limb=(p,r1,r2,len,m)=>{cyl(p,r1,r2,len,0,-len/2,0,m,12);ball(p,r1,0,0,0,m);ball(p,r2,0,-len,0,m)};
const person=o=>{
  const root=new T.Group(),b=new T.Group();root.add(b);scene.add(root);
  const skin=mat(o.skin,.68),top=mat(o.top,.88),leg=mat(o.leg,.9),hair=mat(o.hair,.62),shoe=mat(o.shoe,.5);
  const hip=o.h*.5,sh=o.h*.82,L={b,root,legs:[],arms:[],hip};
  [-1,1].forEach(s=>{const l=new T.Group();l.position.set(s*o.w*.42,hip,0);b.add(l);limb(l,.088*o.t,.068*o.t,hip*.48,leg);const k=new T.Group();k.position.y=-hip*.48;l.add(k);limb(k,.068*o.t,.052*o.t,hip*.44,leg);box(k,.1,.07,.25,0,-hip*.485,.055,shoe);ball(k,.052,0,-hip*.475,.17,shoe,1,.75,1.1);L.legs.push({l,k})});
  const tor=new T.Group();tor.position.y=hip;b.add(tor);L.tor=tor;
  const th=sh-hip;
  const prof=[[.001,-.03],[.8,-.03],[.84,.08],[.78,.3],[.9,.68],[1,.88],[.82,1],[.32,1.07],[.001,1.08]].map(([r,y])=>new T.Vector2(r*o.w,y*th));
  const t=mesh(new T.LatheGeometry(prof,SEG+2),top,tor);t.scale.z=.64;
  [-1,1].forEach(s=>{const a=new T.Group();a.position.set(s*o.w*1.02,th*.92,0);tor.add(a);
    if(o.tee){limb(a,.052*o.t,.05*o.t,o.arm*.5,skin);const c=cyl(a,.072*o.t,.082*o.t,o.arm*.32,0,-o.arm*.15,0,top,14);ball(a,.074*o.t,0,.004,0,top)}else limb(a,.066*o.t,.052*o.t,o.arm*.5,top);
    const e=new T.Group();e.position.y=-o.arm*.5;a.add(e);limb(e,.05*o.t,.036*o.t,o.arm*.44,o.tee?skin:top);
    const h=new T.Group();h.position.y=-o.arm*.47;e.add(h);ball(h,.046,0,-.03,0,skin,.8,1.15,.55);
    for(let i=0;i<4;i++){const f=cyl(h,.011,.008,o.finger,(i-1.5)*.019,-.07-o.finger/2,.005,skin,7);f.rotation.z=(i-1.5)*.07;f.rotation.x=-.18}
    {const f=cyl(h,.012,.009,.05,-s*.045,-.045,.012,skin,7);f.rotation.z=-s*.7}
    L.arms.push({a,e,h})});
  const head=new T.Group();head.position.y=th*1.05;tor.add(head);L.head=head;
  cyl(head,.052*o.t,.064*o.t,.13,0,.03,0,skin);
  const s=o.face,hp=[[.001,0],[.045,.004],[.068*s.jaw,.035],[.084*s.cheek,.09],[.098,.15],[.104,.2],[.095,.25],[.062,.287],[.001,.3]].map(([r,y])=>new T.Vector2(r,y*s.len));
  const sk=new T.Group();sk.position.y=.06;head.add(sk);
  const skull=mesh(new T.LatheGeometry(new T.SplineCurve(hp).getPoints(SEG>14?22:9).map(p=>(p.x=Math.max(p.x,.0005),p)),SEG+8),skin,sk);skull.scale.z=1.14;
  const yy=v=>v*s.len;
  [-1,1].forEach(q=>ball(sk,.027,q*.101,yy(.15),0,skin,.45,1.2,.8));
  tube(sk,[[0,yy(.178),.108],[0,yy(.145),.121],[0,yy(.118),.133]],.0105,skin,8);ball(sk,.0165,0,yy(.115),.128,skin,1.2,.85,1);
  L.eyes=[];L.brows=[];
  const whiteM=new T.MeshStandardMaterial({color:0xf3efe6,roughness:.25}),iris=new T.MeshStandardMaterial({color:lin(o.iris),roughness:.2,emissive:0xff1a08,emissiveIntensity:0});L.iris=iris;L.white=whiteM;
  [-1,1].forEach(q=>{ball(sk,.0175,q*.039,yy(.16),.098,whiteM,1.15,.8,.75);const i=ball(sk,.0092,q*.039,yy(.16),.109,iris,1,1,.5);ball(sk,.0045,q*.039,yy(.16),.1135,mat(0x050505,.1),1,1,.4);L.eyes.push(i);
    const lid=ball(sk,.019,q*.039,yy(.1645),.0965,skin,1.18,.7,.76);
    const br=box(sk,.046,.0095*(o.brow||1),.014,q*.04,yy(.19),.105,hair);br.rotation.set(0,q*.25,q*-.05);L.brows.push(br)});
  L.mouth=ball(sk,.026,0,yy(.068),.079,mat(o.lip||0x7a3a34,.6),1,.16,.55);
  L.teeth=[];if(o.teeth)for(let i=0;i<6;i++){const c=box(sk,.0065,.01,.005,(i-2.5)*.0078,yy(.068)+.004,.0935,mat(0xe6dcb8,.4));c.visible=false;L.teeth.push(c)}
  Object.assign(L,{sk,yy,hair,skin,th,o});
  L.set=(x,z,yaw,y=0)=>{root.position.set(x,y,z);if(yaw!==undefined)root.rotation.y=yaw};
  L.walk=(ph,a)=>{L.legs.forEach(({l,k},i)=>{const p=ph+i*PI;l.rotation.x=Math.sin(p)*a;k.rotation.x=Math.max(0,-Math.cos(p))*a*1.25});b.position.y=Math.abs(Math.cos(ph))*.045*a;tor.rotation.z=Math.sin(ph)*.05*a};
  L.arm=(i,x,z,e)=>{L.arms[i].a.rotation.set(x,0,z);L.arms[i].e.rotation.x=e};
  L.yawTo=v=>Math.atan2(v.x-root.position.x,v.z-root.position.z);
  return L};
const cap=(k,m,o={})=>{const c=mesh(new T.SphereGeometry(o.r||(SEG<14?.125:.12),SEG+8,SEG,0,6.3,0,o.to||1.72),m,k,0,o.y||.168,-.014);c.scale.set(1,o.sy||1.02,1.1);c.rotation.x=o.tilt||(SEG<14?-.7:-.52);return c};
const hairdo=(L,type)=>{const m=L.hair,k=L.sk;
  if(SEG>14)for(let i=0;i<7;i++){const f=mesh(new T.ConeGeometry(.024,.075,7),m,k,(i-3)*.027,.243-Math.abs(i-3)*.007,.094-Math.abs(i-3)*.009);f.rotation.set(2.75,0,(i-3)*.1)}
  cap(k,m);
  if(type==='long'){ball(k,.1,0,.09,-.075,m,1.12,1.75,.62);[-1,1].forEach(q=>ball(k,.045,q*.098,.08,.005,m,.62,2.4,.9))}
  if(type==='pony'){ball(k,.035,0,.215,-.135,m);tube(k,[[0,.215,-.14],[0,.19,-.2],[0,.09,-.205],[0,.0,-.18]],.028,m,8)}
  if(type==='bun')ball(k,.055,0,.275,-.085,m);
  if(type==='curly')for(let i=0;i<34;i++){const a=rnd(0,6.28),e=rnd(.25,1.5);const x=Math.cos(a)*Math.cos(e),z=Math.sin(a)*Math.cos(e);if(z>.35&&e<.75)continue;ball(k,.034,x*.115,.175+Math.sin(e)*.115,z*.12-.012,m)}};

// Dani: osztálytárs, kék kapucnis pulcsi, hátizsák
const dani=person({h:1.72,w:.19,t:1,arm:.62,finger:.055,skin:0xe6b993,top:0x2d6fb8,leg:0x2a3140,hair:0x15120f,shoe:0xf0efe8,iris:0x2c1a10,lip:0xa3584c,face:{len:.92,jaw:1,cheek:1.05}});
hairdo(dani,'short');
{box(dani.tor,.27,.38,.14,0,dani.th*.52,-.18,mat(0xc4472f,.8));[-1,1].forEach(q=>tube(dani.tor,[[q*.09,dani.th*.94,-.1],[q*.1,dani.th*1.0,.02],[q*.105,dani.th*.8,.125],[q*.12,dani.th*.45,.1]],.013,mat(0x9c3422,.8)));
 const h=mesh(new T.TorusGeometry(.085,.032,8,18),mat(0x275f9e,.9),dani.tor,0,dani.th*1.02,-.02);h.rotation.x=1.35;[-1,1].forEach(q=>cyl(dani.tor,.005,.005,.12,q*.035,dani.th*.86,.135,mat(0xf0efe8)))}

// Sági: kitalált osztályfőnök. Fiatal, kossuthos szakáll-bajusz, hátrakötött haj, metálos póló (a zenekar is kitalált)
const boss=person({h:1.92,w:.235,t:1.16,arm:.8,finger:.075,tee:1,brow:1.7,skin:0xd9ad8a,top:0x121214,leg:0x2b3240,hair:0x35210f,shoe:0x15100c,iris:0x4b3a22,lip:0x7d3d35,teeth:1,face:{len:1.04,jaw:1.06,cheek:1.02}});
const shirtT=tex(512,512,(g,w,h)=>{g.textAlign='center';g.lineJoin='miter';
  g.save();g.translate(w/2,150);g.transform(1,0,0,1.25,0,0);g.font='400 116px "Metal Mania","Cabin Sketch",fantasy';g.strokeStyle='#5a0f08';g.lineWidth=12;g.strokeText('TANTERV',0,20,470);g.fillStyle='#e9e6dd';g.fillText('TANTERV',0,20,470);g.restore();
  g.strokeStyle='#e9e6dd';g.lineWidth=7;[-1,1].forEach(s=>{g.beginPath();g.moveTo(w/2+s*225,120);g.lineTo(w/2+s*252,250);g.lineTo(w/2+s*215,230);g.stroke()});
  // lángoló füzet két kereszttett vonalzóval
  g.save();g.translate(w/2,330);[-1,1].forEach(s=>{g.save();g.rotate(s*.75);g.fillStyle='#b9b4a5';g.fillRect(-15,-140,30,280);g.fillStyle='#222';for(let i=-130;i<135;i+=13)g.fillRect(-15,i,i%26?9:15,3);g.restore()});
  g.fillStyle='#e0451f';g.beginPath();g.moveTo(-80,40);[[-95,-40],[-60,-20],[-55,-110],[-20,-50],[5,-135],[28,-52],[62,-105],[62,-22],[97,-45],[80,40]].forEach(p=>g.lineTo(...p));g.fill();g.fillStyle='#ffc04a';g.beginPath();g.moveTo(-50,40);[[-50,-25],[-25,-5],[0,-75],[25,-5],[50,-30],[50,40]].forEach(p=>g.lineTo(...p));g.fill();
  g.fillStyle='#e9e6dd';g.fillRect(-62,10,124,84);g.fillStyle='#a01c12';g.font='700 62px Cabin,Arial';g.fillText('1',0,74);g.restore();
  g.fillStyle='#e9e6dd';g.font='700 27px Cabin,Arial';g.fillText('ÖRÖK BENTMARADÁS TURNÉ',w/2,478,470)});
{const k=boss.sk,m=boss.hair,y=boss.yy,B=mat(0x3d2712,.85),G=boss.tor,h=boss.th;
 // hátrafésült haj, hátul összekötve
 cap(k,m,{y:y(.176),r:.123,to:1.5,tilt:-.24,sy:1.13}).position.z=-.001;[-1,1].forEach(q=>{ball(k,.035,q*.09,y(.19),-.01,m,.5,1.5,1.3)});
 for(let i=0;i<15;i++){const a=(i-7)*.16;tube(k,[[Math.sin(a)*.098,y(.225)-Math.abs(a)*.01,.106*Math.cos(a)+.004],[Math.sin(a)*.1,y(.283)-Math.abs(a)*.02,.092*Math.cos(a)],[Math.sin(a)*.1,y(.318)-Math.abs(a)*.045,-.01],[Math.sin(a)*.07,y(.275),-.11],[0,y(.215),-.145]],.0065,m,14)}
 ball(k,.03,0,y(.215),-.147,mat(0xa01c12,.7),.9,.9,.7);ball(k,.047,0,y(.215),-.183,m,1,1.05,.9);tube(k,[[0,y(.21),-.2],[0,y(.16),-.225],[.005,y(.07),-.205],[0,y(-.03),-.165]],.026,m,12);mesh(new T.ConeGeometry(.026,.08,8),m,k,0,y(-.055),-.157).rotation.x=PI-.3;
 // körszakáll fültől fülig, kiugró állszakáll, felpödört bajusz
 [-1,1].forEach(q=>{tube(k,[[q*.099,y(.19),.012],[q*.1,y(.12),.026],[q*.088,y(.065),.05],[q*.058,y(.02),.086],[0,y(.002),.1]],.0225,B);tube(k,[[q*.096,y(.14),.036],[q*.085,y(.085),.062],[q*.05,y(.038),.095],[0,y(.024),.107]],.017,B);
  tube(k,[[0,y(.093),.118],[q*.024,y(.09),.121],[q*.048,y(.077),.11],[q*.068,y(.078),.095],[q*.082,y(.095),.084]],.0098,B,14);ball(k,.0135,q*.018,y(.09),.119,B,1.5,.85,.8);ball(k,.0045,q*.083,y(.098),.083,B)});
 ball(k,.04,0,y(.0),.098,B,1.15,1.1,.8);const c=mesh(new T.ConeGeometry(.043,.12,12),B,k,0,y(-.055),.1);c.rotation.x=PI-.1;ball(k,.011,0,y(.047),.107,B,1,1.2,.6);
 for(let i=0;i<54;i++){const a=rnd(-1.35,1.35),q=Math.sin(a),f=mesh(new T.ConeGeometry(.0065,rnd(.035,.065),5),B,k,q*.092,y(.012+.075*Math.abs(q)**2.4+rnd(-.012,.012)),.03+.078*Math.cos(a));f.rotation.set(PI-.25*Math.cos(a),0,q*.35)}
 // póló mintája a mellkason, szegecses öv, lánc, csuklópánt
 const p=mesh(new T.CylinderGeometry(.985,.86,.62,24,1,true,-.82,1.64),new T.MeshStandardMaterial({map:shirtT,transparent:true,roughness:.85}),G,0,h*.6,0);p.scale.set(boss.o.w*1.035,h*.98,boss.o.w*.64*1.06);p.castShadow=false;
 const belt=mesh(new T.CylinderGeometry(boss.o.w*.86,boss.o.w*.86,.05,24,1,true),mat(0x0b0b0b,.4),G,0,.02,0);belt.scale.z=.67;box(G,.06,.045,.02,0,.02,boss.o.w*.58,mat(0xc9c9c4,.25,.9));for(let i=-4;i<5;i++)if(i)ball(G,.008,Math.sin(i*.22)*boss.o.w*.87,.02,Math.cos(i*.22)*boss.o.w*.585,mat(0xd9d9d4,.2,.9));
 tube(G,[[.16,.0,.1],[.2,-.12,.09],[.19,-.17,.0],[.18,-.06,-.1]],.006,mat(0xc9c9c4,.2,.95),20);
 const nl=mesh(new T.TorusGeometry(.075,.006,8,24),mat(0xb9b9b4,.25,.95),G,0,h*1.02,.012);nl.rotation.x=1.15;
 boss.arms.forEach(({e})=>{cyl(e,.046,.044,.06,0,-.31,0,mat(0x0c0c0c,.5),14);for(let i=0;i<8;i++){const a=i*PI/4;const s=mesh(new T.ConeGeometry(.009,.022,6),mat(0xd9d9d4,.2,.95),e,Math.cos(a)*.052,-.31,Math.sin(a)*.052);s.rotation.set(0,-a,-PI/2,'YXZ')}})}
let anger=0;
const setAnger=a=>{anger=a;boss.iris.emissiveIntensity=a*4;boss.eyes.forEach(e=>e.scale.set(1+a*.55,1+a*.35,.5));boss.white.color.setRGB(.95,.94-.5*a,.9-.55*a);boss.b.scale.setScalar(1+a*.07);
  boss.brows.forEach((b,i)=>{const q=i?1:-1;b.rotation.z=q*(-.05+a*.5);b.position.y=boss.yy(.19)-a*.011});
  bossMouth(lerp(.16,1.1,a));boss.teeth.forEach(t=>{t.visible=a>.5;t.position.y=boss.yy(.068)+.011});rage.intensity=a*.9};
const bossMouth=v=>{boss.mouth.scale.y=v;boss.mouth.scale.z=.8};boss.mouth.position.z=.085;boss.teeth.forEach(t=>t.position.z=.107);

// osztálytársak
SEG=9;
const flashT=tex(128,128,(g,w)=>{const s=g.createRadialGradient(64,64,0,64,64,64);s.addColorStop(0,'#fff');s.addColorStop(.2,'#fffffff0');s.addColorStop(.35,'#dfeaff66');s.addColorStop(1,'#dfeaff00');g.fillStyle=s;g.fillRect(0,0,w,w)});
const TOPS=[0xc7472f,0xe0b23c,0x3b8a5b,0x7a4b8c,0xd98fa6,0x59636e,0x2b7f8c,0xe8e4d8,0x8c5a34,0x33415c,0xb9d06a,0xa33048,0x4f6fb0,0x222428];
const kids=SEATS.map(([c,r,s,hd,boy,exit],i)=>{const h=boy?rnd(1.68,1.8):rnd(1.58,1.7);
  const k=person({h,w:boy?.185:.165,t:boy?.98:.86,arm:h*.36,finger:.05,tee:i%4==1,skin:[0xe8bd98,0xf0c9a8,0xc98f66,0xe0b08a][i%4],top:TOPS[i],leg:[0x2a3448,0x3a3a40,0x4b5f7d,0x1f2024][i%4],hair:[0x2a1a10,0x5b3a1d,0xb98a4a,0x17120f,0x7a3b1c][i*3%5],shoe:[0xf0efe8,0x26282c,0xb9342b][i%3],iris:0x3a2a1a,lip:0xa85a50,face:{len:rnd(.9,.97),jaw:boy?1:.9,cheek:1}});
  hairdo(k,hd);bakeOwn(k.root);
  const ph=new T.Group();k.arms[1].h.add(ph);ph.position.set(0,-.1,.02);box(ph,.075,.15,.012,0,0,0,mat(0x15161a,.3,.4));const sc=box(ph,.066,.135,.004,0,0,-.009,new T.MeshBasicMaterial({color:0xbfe0ff}));sc.castShadow=false;
  const f=new T.Sprite(new T.SpriteMaterial({map:flashT,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));f.scale.setScalar(.9);ph.add(f);f.position.z=.05;
  const sx=COL[c]+(s?.32:-.32),sz=ROW(r)+.36;
  Object.assign(k,{ph,f,ft:0,sx,sz,row:r,col:c,exit,delay:rnd(0,.5),pose:'sit',seed:rnd(0,9)});
  k.sit=()=>{k.pose='sit';k.set(sx,sz,PI,.5-k.hip);k.b.position.y=0;k.b.rotation.set(0,0,0);k.legs.forEach(({l,k:q})=>{l.rotation.x=-1.5;q.rotation.x=1.5});k.arm(0,-.75,.08,-.85);k.arm(1,-.75,-.08,-.85);k.tor.rotation.set(.06,0,0);k.head.rotation.set(0,0,0);ph.visible=false;f.visible=false;k.root.visible=true};
  k.stand=()=>{k.pose='film';k.set(sx,sz+.02,k.yawTo({x:BX,z:-D+1}));k.legs.forEach(({l,k:q})=>{l.rotation.x=0;q.rotation.x=0});k.tor.rotation.set(0,0,0);k.arm(0,-.9,.35,-1.1);k.arm(1,-1.35,-.18,-.45);ph.visible=true;ph.rotation.x=1.75};
  return k});
SEG=20;
const flash=k=>{k.ft=.13;S.shutter();lampL.color.set(0xe6efff);lampL.position.set(k.root.position.x,1.9,k.root.position.z-.5);lampL.intensity=1.6};

// Oros: barna hajú fiú, egyik kezében e-cigi, a másikban telefon
const oros=person({h:1.76,w:.188,t:.98,arm:.63,finger:.052,skin:0xe8bd98,top:0x4a5a3a,leg:0x23262c,hair:0x5a3418,shoe:0xd8d4c8,iris:0x4a3018,lip:0xa85a50,brow:1.2,face:{len:.95,jaw:.98,cheek:1}});
hairdo(oros,'short');
{const h=mesh(new T.TorusGeometry(.085,.032,8,18),mat(0x3e4c30,.9),oros.tor,0,oros.th*1.02,-.02);h.rotation.x=1.35;box(oros.tor,.2,.1,.02,0,oros.th*.32,.125,mat(0x3e4c30,.9))}
const orVape=cyl(oros.arms[0].h,.011,.011,.12,0,-.09,.035,mat(0x2f7f9a,.25,.6),10);orVape.rotation.x=1.3;const orLed=ball(oros.arms[0].h,.008,0,-.105,.095,new T.MeshBasicMaterial({color:0x7ad8ff}));orLed.castShadow=false;
const orPhone=new T.Group();oros.arms[1].h.add(orPhone);orPhone.position.set(0,-.1,.03);orPhone.rotation.x=1.75;box(orPhone,.075,.15,.012,0,0,0,mat(0x15161a,.3,.4));box(orPhone,.066,.135,.004,0,0,-.009,new T.MeshBasicMaterial({color:0x9fe0c0})).castShadow=false;
const puffT=tex(128,128,(g,w)=>{const s=g.createRadialGradient(64,64,0,64,64,62);s.addColorStop(0,'#f2f5f7cc');s.addColorStop(.5,'#e6ecf055');s.addColorStop(1,'#e6ecf000');g.fillStyle=s;g.fillRect(0,0,w,w)});
const puffs=Array.from({length:18},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:puffT,transparent:true,depthWrite:false}));o.visible=false;scene.add(o);return{o,t:0,v:V()}});
// szék, amihez Dani hozzá van kötve
const CH=[-1.2,5.7],chair=new T.Group(),ropes=new T.Group();scene.add(chair);chair.add(ropes);chair.position.set(CH[0],0,CH[1]);
{const m=mat(0x7b4f2a,.6),e=mat(0x3b4744,.4,.6);box(chair,.44,.04,.42,0,.46,0,m);box(chair,.44,.36,.03,0,.86,-.2,m);[-.19,.19].forEach(q=>{box(chair,.03,.46,.03,q,.23,.18,e);box(chair,.03,1.02,.03,q,.51,-.2,e)});bakeOwn(chair);const ro=mat(0xc9ab72,.95);[.72,.8,.88,.98].forEach((y,i)=>{const t=mesh(new T.TorusGeometry(.225,.014,7,26),ro,ropes,0,y,-.05);t.rotation.x=PI/2+(i%2?.12:-.1);t.scale.y=.95});tube(ropes,[[.1,.8,-.27],[.16,.7,-.3],[.05,.62,-.28],[.12,.4,-.26]],.012,ro);[-.1,.1].forEach(q=>{const t=mesh(new T.TorusGeometry(.075,.012,7,18),ro,ropes,q,.2,.32);t.rotation.x=PI/2})}
// a projektor hosszabbítója a bal padsor 2. padján, töltő, letett telefon, zsebkendők, kötél
const STR=V(COL[0]+.42,.8,ROW(1)+.02),strip=new T.Group();scene.add(strip);strip.position.copy(STR);
{const w=mat(0xf0f0ec,.5);box(strip,.34,.04,.07,0,0,0,w);for(let i=0;i<4;i++)cyl(strip,.022,.022,.006,-.12+i*.08,.022,0,mat(0x2a2a2c,.6),12);const l=box(strip,.02,.012,.03,.155,.024,0,new T.MeshBasicMaterial({color:0xff3a22}));l.castShadow=false;tube(scene,[[COL[0]+.05,2.56,ROW(1)],[COL[0]+.12,1.8,ROW(1)+.04],[COL[0]+.08,1.1,ROW(1)-.02],[COL[0]+.22,.8,ROW(1)+.02]],.008,w,26)}
const mkCharger=()=>{const g=new T.Group(),w=mat(0xf6f6f2,.35);box(g,.05,.05,.035,0,.025,0,w);[-.01,.01].forEach(q=>cyl(g,.004,.004,.02,q,.025,.027,mat(0xc9c9c4,.3,.9),6).rotation.x=PI/2);[0,1,2].forEach(i=>{const t=mesh(new T.TorusGeometry(.05+i*.006,.005,6,20),w,g,.09,.01+i*.01,0);t.rotation.x=PI/2});g.scale.setScalar(1.6);scene.add(g);g.visible=false;return g};
const charger=mkCharger(),plugged=new T.Group();scene.add(plugged);plugged.position.set(STR.x+.02,.785,STR.z+.17);box(plugged,.15,.012,.075,0,0,0,mat(0x15161a,.3,.4));box(plugged,.136,.004,.066,0,.008,0,new T.MeshBasicMaterial({color:0x5dff9a})).castShadow=false;tube(plugged,[[.07,0,0],[.13,.03,-.05],[.08,.04,-.14]],.005,mat(0xf6f6f2,.35));
const HCOL=[['#c9382c','#f3e9dc'],['#2c5fa8','#e9eef5'],['#2f7d4a','#eef3e6'],['#8a3f86','#f3e8f2']];
const hankM=HCOL.map(([a,b])=>new T.MeshStandardMaterial({roughness:.95,side:T.DoubleSide,emissive:0xffffff,emissiveIntensity:.1,map:tex(128,128,(g,w)=>{g.fillStyle=b;g.fillRect(0,0,w,w);g.fillStyle=a+'99';for(let i=0;i<4;i++){g.fillRect(i*32+8,0,14,w);g.fillRect(0,i*32+8,w,14)}g.strokeStyle=a;g.lineWidth=8;g.strokeRect(4,4,w-8,w-8)})}));hankM.forEach(m=>m.emissiveMap=m.map);
const hanks=hankM.map((m,i)=>{const g=new T.Group();box(g,.21,.035,.19,0,.018,0,m);const c=box(g,.17,.03,.15,.02,.045,.01,m);c.rotation.y=.5;scene.add(g);g.visible=false;return g});
const mkRope=(n,len)=>{const g=new T.Group();for(let i=0;i<n;i++){const m=hankM[i%4],p=mesh(new T.CylinderGeometry(.05,.05,len*.86,7),m,g,0,-len*(i+.5),0);p.scale.z=.5;p.rotation.y=i;ball(g,.075,0,-len*i,0,m,1,.8,1)}scene.add(g);g.visible=false;return g};
const ropeOut=mkRope(8,.95),ropeDesk=new T.Group();scene.add(ropeDesk);for(let i=0;i<4;i++){const t=mesh(new T.TorusGeometry(.13-i*.012,.026,7,20),hankM[i],ropeDesk,COL[1]+.12,.83+i*.035,-3.95);t.rotation.x=PI/2}

/* ---------- 2. nap helyszínei: hálószoba, folyosó, mosdó (messze a teremtől, külön helyen) ---------- */
const RO=[200,300,400]; // hálószoba, mosdó, folyosó x eltolása
const HX=RO[0],MX=RO[1],FXO=RO[2],MW=5.6,ML=8,FL=18,FW=1.7;
const solB=[],solM=[],solF=[],addS=(l,x,z,w,d)=>l.push([x-w/2,z-d/2,x+w/2,z+d/2]);
const zsombor=person({h:1.7,w:.19,t:1,arm:.61,finger:.052,skin:0xf0c9a8,top:0x7d4a8c,leg:0x3a3f4a,hair:0xb98a4a,shoe:0x2a2c30,iris:0x3f6a8a,lip:0xb0625a,face:{len:.93,jaw:1.02,cheek:1.06}});
hairdo(zsombor,'curly');ball(zsombor.sk,.0185,0,zsombor.yy(.115),.131,mat(0xd9604e,.6),1.2,.85,1);{const h=box(zsombor.arms[1].h,.13,.012,.12,0,-.1,.03,hankM[1]);h.rotation.set(.5,.4,0)}
const viewT=tex(512,512,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#a9c8e2');s.addColorStop(.7,'#f3e0c4');g.fillStyle=s;g.fillRect(0,0,w,h);[[0,210,150],[150,260,120],[270,190,130],[400,240,112]].forEach(([x,y,b],i)=>{g.fillStyle=['#8fa3ad','#a89a8c','#7f939f','#9aa58f'][i];g.fillRect(x,y,b,h);for(let r=0;r<8;r++)for(let c=0;c<4;c++){g.fillStyle=(r*3+c+i)%5?'#d6e2ea':'#ffd98a';g.fillRect(x+12+c*b/4.4,y+16+r*36,b/8,20)}});g.fillStyle='#5d7f45';for(let i=0;i<9;i++){g.beginPath();g.arc(i*64+10,h-10,58,0,7);g.fill()}});
const gardT=tex(512,512,(g,w,h)=>{g.fillStyle='#b9cddb';g.fillRect(0,0,w,h);g.fillStyle='#3f6350';g.fillRect(0,40,w,h);for(let r=0;r<4;r++)for(let c=0;c<4;c++){const x=26+c*126,y=66+r*116;g.fillStyle='#e8dfc6';g.fillRect(x-8,y-10,76,92);g.fillStyle='#4a5b68';g.fillRect(x,y,60,74);g.fillStyle='#e8e4d6';g.fillRect(x+27,y,6,74);g.fillRect(x,y+24,60,5)}g.fillStyle='#e8dfc6';[174,290,406].forEach(y=>g.fillRect(0,y-12,w,7));g.fillStyle='#4f7f38';for(let i=0;i<8;i++){g.beginPath();g.arc(i*76,h-6,62,0,7);g.fill()}});
const tileT=tex(512,1024,(g,w,h)=>{const L=h*(1-2.3/H);g.fillStyle='#dfe3d8';g.fillRect(0,0,w,L);grime(g,w,L,1100,.05);g.fillStyle='#a9b5b0';g.fillRect(0,L,w,h-L);for(let y=L;y<h;y+=32)for(let x=0;x<w;x+=32){const k=rnd(-7,8);g.fillStyle=`rgb(${206+k},${226+k},${222+k})`;g.fillRect(x+1.5,y+1.5,29,29)}g.fillStyle='#2f6f78';g.fillRect(0,L-4,w,16);grime(g,w,h,700,.09)});
const tfT=tex(256,256,(g)=>{g.fillStyle='#6f7a78';g.fillRect(0,0,256,256);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const k=rnd(-8,8),d=(x+y)%2;g.fillStyle=d?`rgb(${66+k},${84+k},${88+k})`:`rgb(${196+k},${200+k},${192+k})`;g.fillRect(x*64+1,y*64+1,62,62)}grime(g,256,256,300,.12)});
const wp2=(wd,h,m,x,z,ry,tw)=>{const o=plane(wd,h,m,x,h/2,z,ry),u=o.geometry.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*wd/tw,u.getY(i)*h/H);return o};
const flr=(x,z,w,d,t,s,h,cm)=>{const o=plane(w,d,new T.MeshStandardMaterial({map:t,roughness:.45}),x,0,z,0,-PI/2),u=o.geometry.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*w/s,u.getY(i)*d/s);plane(w,d,cm,x,h,z,0,PI/2)};
const tM=new T.MeshStandardMaterial({map:tileT,roughness:.35}),ceilC=mat(0xc4c1b5,.95);
const hangLamp=(g,x,z,h,ry=0)=>{const q=new T.Group();q.position.set(x,0,z);q.rotation.y=ry;g.add(q);box(q,.3,.06,1.6,0,LY,0,ceilM);box(q,.34,.05,1.64,0,LY+.05,0,alu);[-.65,.65].forEach(k=>cyl(q,.009,.009,h-LY,0,(h+LY)/2,k,mat(0x2a2c2e,.6),6))};
const signs=[];
const sign=(t,x,y,z,ry,w=.9,c='#23303a')=>{const s=tex(384,112,(g,W2,H2)=>{g.fillStyle='#f3f0e4';g.fillRect(0,0,W2,H2);g.strokeStyle=c;g.lineWidth=8;g.strokeRect(6,6,W2-12,H2-12);g.fillStyle=c;g.font='700 52px Cabin,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(t,W2/2,H2/2+4,W2-30)});signs.push(s);return plane(w,w*.29,new T.MeshStandardMaterial({map:s,roughness:.6}),x,y,z,ry)};
const dblDoor=(g,x,z,ry)=>{const d=new T.Group();d.position.set(x,0,z);d.rotation.y=ry;g.add(d);const a=new T.Group(),b=new T.Group();a.position.x=-.97;b.position.x=.97;d.add(a,b);leaf(a,1);leaf(b,-1);[-1,1].forEach(q=>box(d,.1,DH+.1,.2,q*1.02,DH/2,0,frameM));box(d,2.15,.12,.2,0,DH+.08,0,frameM);[-.12,.12].forEach(q=>{box(d,.05,.24,.09,q,1.08,0,mat(0xc9b98a,.3,.9));const h=cyl(d,.014,.014,.14,q*1.6,1.12,.07,mat(0xc9b98a,.3,.9));h.rotation.z=PI/2});cyl(d,.012,.012,.1,.12,1.02,0,mat(0x0a0a0a,.9),8).rotation.x=PI/2};
// --- hálószoba ---
{const g=new T.Group();scene.add(g);const w=4.4,d=4.8,h=2.75,wl=mat(0x9fb4c0,.95),wd=mat(0xb98a55,.55),wd2=mat(0x8a5f36,.6),X=HX;
 const fT=floorT.clone();fT.needsUpdate=true;fT.repeat.set(2.2,2.4);plane(w,d,new T.MeshStandardMaterial({map:fT,roughness:.6}),X+w/2,0,d/2,0,-PI/2);plane(w,d,mat(0xe6e2d6,.95),X+w/2,h,d/2,0,PI/2);
 plane(d,h,wl,X,h/2,d/2,PI/2);plane(d,h,wl,X+w,h/2,d/2,-PI/2);plane(w,h,wl,X+w/2,h/2,0,0);plane(w,h,wl,X+w/2,h/2,d,PI);
 [[X+w/2,.03,w,.02],[X+w/2,d-.03,w,.02]].forEach(([x,z,a,b])=>box(g,a,.1,b,x,.05,z,white));[X+.01,X+w-.01].forEach(x=>box(g,.02,.1,d,x,.05,d/2,white));
 // ablak, függöny, íróasztal géppel
 const v=plane(1.6,1.35,outM({map:viewT}),X+.03,1.62,2.2,PI/2);v.receiveShadow=false;[-1,0,1].forEach(k=>box(g,.07,1.45,.06,X+.05,1.62,2.2+k*.8,white));[-.7,.7].forEach(k=>box(g,.07,.07,1.7,X+.05,1.62+k,2.2,white));box(g,.24,.04,1.8,X+.12,.92,2.2,white);
 const cu=mat(0xc9553d,.95);[-1,1].forEach(k=>{for(let i=0;i<5;i++)cyl(g,.05,.06,1.95,X+.16,1.5,2.2+k*(.82+i*.075),cu,8)});box(g,.03,.03,2.6,X+.16,2.5,2.2,wd2);
 box(g,.65,.04,1.6,X+.36,.74,2.2,wd);[-.75,.75].forEach(k=>box(g,.6,.72,.04,X+.36,.36,2.2+k,wd));box(g,.03,.36,.6,X+.24,1.03,2.05,mat(0x17191b,.4));box(g,.004,.31,.55,X+.258,1.03,2.05,new T.MeshBasicMaterial({color:0x223a55}));box(g,.12,.02,.2,X+.26,.77,2.05,mat(0x17191b,.4));box(g,.04,.16,.04,X+.23,.84,2.05,mat(0x17191b,.4));box(g,.15,.02,.42,X+.52,.77,2.05,mat(0x2a2d30,.5));for(let i=0;i<4;i++)box(g,.22,.03,.3,X+.3,.78+i*.031,2.75,mat([0xc7472f,0x2f6db0,0xe0b23c,0x3b8a5b][i],.7));cyl(g,.04,.035,.1,X+.42,.81,1.55,mat(0xd9604e,.4));
 // szék, szőnyeg, ágy
 box(g,.42,.05,.42,X+1.0,.46,2.15,mat(0x2c3a4a,.8));box(g,.05,.5,.42,X+1.2,.78,2.15,mat(0x2c3a4a,.8));cyl(g,.03,.03,.44,X+1.0,.22,2.15,steel);cyl(g,.24,.26,.03,X+1.0,.03,2.15,steel);
 cyl(g,.95,.95,.015,X+2.3,.008,2.7,mat(0xd9a24a,.98),40);cyl(g,.7,.7,.02,X+2.3,.01,2.7,mat(0x2f6f78,.98),40);
 const bx=X+3.82,bd=mat(0x3d6f9a,.95);box(g,1.06,.28,2.15,bx,.2,1.2,wd2);box(g,1.0,.18,2.08,bx,.42,1.2,mat(0xf0ede2,.9));box(g,1.06,.75,.06,bx,.5,.12,wd2);ball(g,.3,bx,.55,.42,mat(0xf6f4ea,.95),1.25,.35,.7);box(g,1.06,.12,1.3,bx,.54,1.6,bd);ball(g,.4,bx-.1,.58,1.15,bd,1.2,.22,.5);box(g,.36,.4,.36,X+3.05,.2,.3,wd);cyl(g,.05,.07,.02,X+3.05,.41,.3,steel);cyl(g,.01,.01,.22,X+3.05,.52,.3,steel);cyl(g,.06,.11,.13,X+3.05,.68,.3,mat(0xf2d9a0,.8));
 // ruhásszekrény, ajtó, poszterek, polc, labda
 const kx=X+1.05;box(g,1.4,2.1,.6,kx,1.05,d-.3,wd);[-1,1].forEach(k=>{box(g,.67,1.96,.02,kx+k*.345,1.06,d-.61,wd2);box(g,.55,1.8,.01,kx+k*.345,1.06,d-.625,wd);box(g,.02,.16,.03,kx+k*.05,1.1,d-.635,alu)});
 const dx=X+3.3;box(g,.95,2.1,.05,dx,1.05,d-.03,mat(0xeeeadd,.5));[-1,1].forEach(k=>box(g,.08,2.18,.09,dx+k*.51,1.09,d-.04,white));box(g,1.1,.08,.09,dx,2.17,d-.04,white);cyl(g,.015,.015,.13,dx+.36,1.03,d-.09,alu).rotation.z=PI/2;[.65,1.5].forEach(y=>box(g,.65,.62,.01,dx,y,d-.06,mat(0xe0dccb,.5)));
 box(g,.02,1.0,.8,X+w-.02,1.7,3.5,mat(0x0d0d0f,.8));plane(.74,.92,new T.MeshStandardMaterial({map:shirtT,transparent:true}),X+w-.035,1.7,3.5,-PI/2);
 box(g,1.1,.03,.2,X+1.7,1.75,.1,wd);for(let i=0;i<9;i++)box(g,.06,.2+i%3*.03,.15,X+1.25+i*.075,1.88,.1,mat([0x8f2d25,0x2b4d7c,0xd6a637,0x3c6b4e][i%4],.7));cyl(g,.05,.03,.14,X+2.1,1.84,.1,mat(0xe0b23c,.3,.8),10);
 cyl(g,.16,.2,.1,X+2.2,h-.05,2.4,ceilM);
 bakeStatic(g);addS(solB,X+.36,2.2,.75,1.65);addS(solB,X+1.05,2.15,.42,.42);addS(solB,bx,1.2,1.06,2.3);addS(solB,X+3.05,.3,.38,.4);addS(solB,kx,d-.3,1.4,.64)}
// --- mosdó a beküldött alaprajz szerint: z=0 az ajtós fal, x=0 az ablakos fal ---
const MWZ=[6.45,3.87,1.05],MDX=MX+1.65; // 1., 2., 3. ablak közepe; ajtó közepe
{const g=new T.Group();scene.add(g);const X=MX;
 flr(X+MW/2,ML/2,MW,ML,tfT,1.6,H,ceilC);wp2(ML,H,tM,X,ML/2,PI/2,2.3);wp2(ML,H,tM,X+MW,ML/2,-PI/2,2.3);wp2(MW,H,tM,X+MW/2,0,0,2.3);wp2(MW,H,tM,X+MW/2,ML,PI,2.3);
 const fr=outM({color:lin(0xdfeaf0)}),gv=outM({map:gardT}),r=.75,sp=H-.25-r;
 MWZ.forEach((z,i)=>{const s=new T.Shape();s.moveTo(-r,1.15);s.lineTo(r,1.15);s.lineTo(r,sp);s.absarc(0,sp,r,0,PI,false);const p=mesh(new T.ShapeGeometry(s,18),fr,scene,X+.02,0,z);p.rotation.y=PI/2;p.castShadow=p.receiveShadow=false;
  [-1,1].forEach(k=>box(g,.12,sp-1.15,.08,X+.05,(sp+1.15)/2,z+k*r,white));box(g,.05,sp-1.15+.6,.05,X+.05,(sp+1.75)/2,z,white);[1.15,2.55,4,sp].forEach(y=>box(g,.09,.07,1.5,X+.05,y,z,white));box(g,.3,.05,1.7,X+.12,1.12,z,white);const a=mesh(new T.TorusGeometry(r,.045,8,24,PI),white,g,X+.05,sp,z);a.rotation.y=PI/2;
  if(!i){const v=plane(1.42,1.36,gv,X+.035,1.87,z,PI/2);v.receiveShadow=false;[-1,1].forEach(k=>{const l=new T.Group();l.position.set(X+.08,1.87,z+k*.72);l.rotation.y=-k*1.25;g.add(l);[-.65,.65].forEach(y=>box(l,.04,.06,.7,0,y,-k*.35,white));[0,-.7].forEach(q=>box(l,.04,1.36,.06,0,0,k*q,white));box(l,.012,1.24,.62,0,0,-k*.35,mat(0xdfe9ea,.3))})}
  for(let k=0;k<7;k++)box(g,.11,.6,.12,X+.12,.45,z-.48+k*.16,mat(0xd9d6c9,.45,.1))});addS(solM,X+.1,ML/2,.22,ML);
 // ajtó
 dblDoor(g,MDX,.06,0);sign('KIJÁRAT',MDX,DH+.45,.12,0,.8,'#0d7a43');
 // WC-fülkék jobb fent, három ajtóval
 const sx=X+3.4,sw=MW-3.4,cz=4.05/3,pn=mat(0x3f7f86,.45),pn2=mat(0x356d73,.45),cer=mat(0xf7f7f3,.15);
 for(let i=0;i<=3;i++)box(g,sw,2.05,.04,sx+sw/2,1.18,.02+i*cz,pn);
 for(let i=0;i<3;i++){const z=(i+.5)*cz;box(g,.04,2.05,.32,sx,1.18,z-cz/2+.18,pn);box(g,.04,2.05,.32,sx,1.18,z+cz/2-.18,pn);const q=new T.Group();q.position.set(sx-.01,1.18,z-.34);q.rotation.y=[0,0,-.9][i];g.add(q);box(q,.035,1.96,.68,0,0,.34,pn2);box(q,.05,.05,.05,-.02,0,.6,alu);box(q,.02,.03,.08,-.03,.1,.6,mat(i?0x3fae5a:0xc2372c,.4));
  const tx=X+MW-.42;cyl(g,.17,.13,.36,tx-.12,.18,z,cer);ball(g,.21,tx-.14,.38,z,cer,1.2,.38,.95);box(g,.2,.36,.4,tx+.28,.72,z,cer);cyl(g,.18,.18,.03,tx-.14,.46,z,mat(0xe9e9e4,.3),20);cyl(g,.05,.05,.1,sx+sw-.5,.95,z+cz/2-.09,mat(0xffffff,.9),12).rotation.x=PI/2}
 box(g,sw,.05,4.05,sx+sw/2,2.23,2.03,pn2);addS(solM,sx+sw/2,2.02,sw+.1,4.1);
 // elválasztófal
 const ez=4.3,ex=X+2.9,ew=MW-2.9;box(g,ew,3.1,.36,ex+ew/2,1.55,ez,mat(0xcfe0dc,.5));box(g,ew+.06,.06,.42,ex+ew/2,3.12,ez,mat(0x2f6f78,.5));box(g,ew+.02,.07,.38,ex+ew/2,2.26,ez,mat(0x2f6f78,.5));addS(solM,ex+ew/2,ez,ew,.36);
 // piszoárok jobb lent
 for(let i=0;i<4;i++){const z=5+i*.82;const x=X+MW;ball(g,.2,x-.14,.72,z,cer,.85,1.5,.95);ball(g,.13,x-.27,.7,z,mat(0xb9c4c4,.3),.6,1.2,.8);box(g,.1,.7,.36,x-.06,.95,z,cer);cyl(g,.018,.018,.3,x-.08,1.45,z,alu);box(g,.05,.09,.09,x-.05,1.6,z,alu);if(i<3)box(g,.42,.95,.03,x-.21,1.0,z+.41,pn)}
 box(g,.5,.02,3.4,X+MW-.3,.012,6.25,mat(0x8a9a9a,.4,.4));addS(solM,X+MW-.2,6.25,.44,3.4);
 // mosdókagyló lent, az ablakok felé
 const mx=X+1.55;box(g,1.55,.1,.55,mx,.84,ML-.28,mat(0xe9e6da,.3));box(g,1.5,.3,.45,mx,.64,ML-.24,mat(0x2f6f78,.5));[-.38,.38].forEach(k=>{ball(g,.23,mx+k,.9,ML-.3,cer,1.1,.16,.8);ball(g,.18,mx+k,.905,ML-.3,mat(0xc4d2d2,.2),1.1,.12,.8);cyl(g,.014,.014,.2,mx+k,1.0,ML-.09,alu);cyl(g,.012,.012,.14,mx+k,1.09,ML-.16,alu).rotation.x=PI/2});cyl(g,.03,.03,.13,mx,.95,ML-.13,mat(0xe07a9a,.3));
 const mirT=tex(256,192,(q,w,h)=>{const s=q.createLinearGradient(0,0,w,h);s.addColorStop(0,'#b9ccd0');s.addColorStop(.5,'#eaf3f4');s.addColorStop(1,'#93aab0');q.fillStyle=s;q.fillRect(0,0,w,h);q.strokeStyle='#ffffffaa';q.lineWidth=7;[40,64].forEach(x=>{q.beginPath();q.moveTo(x,h);q.lineTo(x+90,0);q.stroke()});q.strokeStyle='#55666a';q.lineWidth=1.5;q.beginPath();q.moveTo(200,0);q.lineTo(190,50);q.lineTo(214,84);q.lineTo(205,120);q.moveTo(190,50);q.lineTo(160,62);q.stroke();q.fillStyle='#b81f14';q.font='400 24px "Metal Mania",fantasy';q.fillText('TANTERV',18,h-16)});signs.push(mirT);
 box(g,1.5,1.02,.03,mx,1.78,ML-.02,alu);plane(1.42,.94,new T.MeshStandardMaterial({map:mirT,roughness:.1,metalness:.2}),mx,1.78,ML-.04,PI);addS(solM,mx,ML-.27,1.55,.56);
 box(g,.26,.34,.13,X+2.75,1.35,ML-.07,mat(0xf0f0ec,.4));cyl(g,.17,.14,.45,X+2.85,.23,ML-.25,mat(0x59636e,.5));addS(solM,X+2.85,ML-.25,.34,.34);
 [[1.6,1.7],[1.6,6.1],[4.3,6.2]].forEach(([x,z])=>hangLamp(g,X+x,z,H));bakeStatic(g)}
// --- folyosó: bal oldalt a terem, jobb oldalt a mosdó, a végén a tanári ---
const FDZ=4.2,FMZ=13;
{const g=new T.Group();scene.add(g);const X=FXO;flr(X,FL/2,FW*2,FL,tfT,2.2,H,ceilC);wp2(FL,H,wallM,X-FW,FL/2,PI/2,3.5);wp2(FL,H,wallM,X+FW,FL/2,-PI/2,3.5);wp2(FW*2,H,wallM,X,0,0,3.5);wp2(FW*2,H,wallM,X,FL,PI,3.5);
 dblDoor(g,X-FW+.05,FDZ,PI/2);dblDoor(g,X+FW-.05,FMZ,-PI/2);dblDoor(g,X,FL-.05,PI);dblDoor(g,X+FW-.05,4.2,-PI/2);dblDoor(g,X-FW+.05,13,PI/2);
 sign('13. TEREM',X-FW+.03,DH+.42,FDZ,PI/2);sign('MOSDÓ',X+FW-.03,DH+.42,FMZ,-PI/2,.9,'#1f5f8a');sign('TANÁRI',X,DH+.42,FL-.03,PI,.9,'#a01c12');sign('SZERTÁR',X+FW-.03,DH+.42,4.2,-PI/2);sign('14. TEREM',X-FW+.03,DH+.42,13,PI/2);
 // nagy ívelt ablak az elején
 const s=new T.Shape(),r=1.1,sp=H-.4-r;s.moveTo(-r,1);s.lineTo(r,1);s.lineTo(r,sp);s.absarc(0,sp,r,0,PI,false);const p=mesh(new T.ShapeGeometry(s,20),outM({color:lin(0xdce9f2)}),scene,X,0,.02);p.castShadow=p.receiveShadow=false;[-1,0,1].forEach(k=>box(g,.07,sp-1+(k?0:r),.1,X+k*r,(sp+1+(k?0:r))/2,.05,white));[1,2.4,3.8,sp].forEach(y=>box(g,2.2,.07,.1,X,y,.05,white));mesh(new T.TorusGeometry(r,.05,8,26,PI),white,g,X,sp,.05);for(let k=0;k<12;k++)box(g,.13,.6,.11,X-.9+k*.163,.45,.12,mat(0xd9d6c9,.45,.1));
 // padok, faliújságok, tabló
 [[-1,8.6],[1,8.6]].forEach(([q,z])=>{box(g,.36,.05,2.2,X+q*(FW-.25),.45,z,seatM);[-.9,.9].forEach(k=>box(g,.32,.44,.05,X+q*(FW-.25),.22,z+k,steel));addS(solF,X+q*(FW-.22),z,.44,2.25)});
 [[-1,8.6],[1,8.6]].forEach(([q,z],i)=>{box(g,.04,1.15,2.1,X+q*(FW-.03),1.75,z,frameM);plane(2,1.05,new T.MeshStandardMaterial({map:corkT,roughness:.95}),X+q*(FW-.055),1.75,z,-q*PI/2)});
 box(g,.18,.62,.3,X-FW+.1,1.1,16,mat(0xc2372c,.4));[1.5,6.6,11,15.6].forEach(z=>hangLamp(g,X,z,H));bakeStatic(g)}
// megragasztott táblavilágítás a 2. napon
const tape=new T.Group();lamp.add(tape);[.5,1.4,1.55,2.5].forEach((x,i)=>{const b=box(tape,.09,.125,.195,x,0,0,mat(0xb9bdb4,.35,.2));b.rotation.z=(i-1.5)*.06});tape.visible=false;
if(document.fonts)Promise.allSettled(['700 52px Cabin','400 24px "Metal Mania"'].map(f=>document.fonts.load(f,'ÁÓ'))).then(()=>signs.forEach(s=>s.redraw()));

// a játékos keze a labdához
const armG=new T.Group();scene.add(armG);
{const f=cyl(armG,.042,.055,1,0,0,.5,mat(0x8e2f2a,.9));f.rotation.x=PI/2;f.scale.y=1;const h=new T.Group();armG.add(h);armG.userData.h=h;const sk=mat(0xe6b993,.7);ball(h,.05,0,0,0,sk,1,.5,1.15);for(let i=0;i<4;i++){const q=cyl(h,.012,.009,.075,(i-1.5)*.023,-.004,-.082,sk,7);q.rotation.x=PI/2-.25;q.rotation.z=(1.5-i)*.1}const q=cyl(h,.013,.01,.06,-.055,-.004,-.02,sk,7);q.rotation.set(PI/2,0,.9)}

const bk=mesh(new T.SphereGeometry(.121,24,18),new T.MeshStandardMaterial({roughness:.75,map:tex(256,128,(g,w,h)=>{g.fillStyle='#d9702a';g.fillRect(0,0,w,h);grime(g,w,h,500,.1);g.strokeStyle='#25160c';g.lineWidth=4;g.strokeRect(-9,h/2,w+20,h);[0,64,128,192].forEach(x=>{g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()})})}),scene);
const sparks=Array.from({length:46},()=>{const s=new T.Mesh(new T.BoxGeometry(.018,.018,.018),new T.MeshBasicMaterial({color:0xffd27a}));s.visible=false;scene.add(s);return{s,v:V(),t:0}});
const spark=(p,n)=>{S.spark();sparks.filter(q=>q.t<=0).slice(0,n).forEach(q=>{q.t=rnd(.4,1);q.s.position.copy(p);q.v.set(rnd(-2,2),rnd(0,2.5),rnd(.2,2.6));q.s.visible=true})};

/* ---------- időzítés: minden a játék órájához kötve, így a szünet is megállítja ---------- */
let clock=0,cutT=0,waits=[],tweens=[];
const wait=s=>new Promise(r=>waits.push({t:clock+s,r}));
const tween=(d,f)=>new Promise(r=>tweens.push({t0:clock,d,f,r}));
const ease=t=>t*t*(3-2*t);
const tick=()=>{const tw=tweens;tweens=[];const keep=tw.filter(w=>{const k=clamp((clock-w.t0)/w.d,0,1);w.f(k);if(k>=1)w.r();return k<1});tweens=keep.concat(tweens);waits=waits.filter(w=>{if(clock>=w.t){w.r();return false}return true})};

let who={},line=null,blipT=0,blipN=0;
const VO={me:['#ffe08a',300],dani:['#8fc8ff',235],boss:['#ff6b55',88],kid:['#c9f0b0',360],oros:['#c8b6ff',205],zsombor:['#ffc2dc',265]};
const say=(k,text,d)=>{const s=$('sub');s.textContent='';const b=document.createElement('b');b.textContent=who[k];b.style.color=VO[k][0];s.append(b,text);
  blipN=Math.min(text.length/2.4,22);line={k};d=d||Math.max(1.7,text.length*.06+.7);
  return new Promise(r=>{const w={t:clock+d,r:()=>{if(line&&line.w===w){s.textContent='';line=null;blipN=0}r()}};line.w=w;waits.push(w)})};
const hush=()=>{$('sub').textContent='';line=null;blipN=0};

/* ---------- állapot ---------- */
const RM={b:[-WL,-D,W,BZ],sol:solids};
const LIVE=['cut','chase','phone','free','p2','d2'];
let state='menu',paused=false,yaw=0,pitch=0,shake=0,look=null,lookSpd=4,zoom=1,zoomT=1,playerName='Játékos';
const START=[-1.95,-5.35],P={x:START[0],z:START[1],bob:0},EYE=1.62;
const B={mode:'',t:0,cool:0,dir:0,time:0,ph:0,held:false,nt:0,np:[0,0]};
let doorP=0,beatT=0,cryT=0,DF=DIFF[1];
const aim=v=>{const dx=v.x-cam.position.x,dy=v.y-cam.position.y,dz=v.z-cam.position.z;return[Math.atan2(-dx,-dz),Math.atan2(dy,Math.hypot(dx,dz))]};
const fade=(a,d)=>{const f=$('fade'),s=+f.style.opacity||0;return tween(d,k=>f.style.opacity=lerp(s,a,k))};
const arc=(a,b,h,d)=>tween(d,k=>{bk.position.lerpVectors(a,b,k);bk.position.y+=4*h*k*(1-k);bk.rotation.x-=.16;bk.rotation.z+=.04});
const headOf=p=>{const v=V();p.head.getWorldPosition(v);v.y+=.17;return v};
const mid=(a,b,t)=>a.clone().lerp(b,t);
const panOf=(x,z)=>{const dx=x-P.x,dz=z-P.z,l=Math.hypot(dx,dz)||1;return(dx*Math.cos(yaw)-dz*Math.sin(yaw))/l*.8};

/* ---------- pattogtatás: E a megfelelő pillanatban ---------- */
let Q=null;
const HAND=()=>V(P.x+1.0,1.08,P.z+.12); // Dani felé, kicsit jobbra
const beatUI=(s,t)=>{$('beat').lastElementChild.textContent=t};
const dribble=(need,per)=>new Promise(r=>{Q={need,per,t:0,hits:0,miss:0,streak:0,win:touch?.2:.17,drop:0,early:false,r,b:false};$('beat').hidden=false;$('beat').firstChild.data=touch?'•':'E';beatUI(0,`0 / ${need}`)});
const single=(label,lead)=>new Promise(r=>{Q={one:true,label,per:lead,t:0,win:.24,r};$('beat').hidden=false;beatUI(0,label)});
const endQ=()=>{const q=Q;Q=null;$('beat').hidden=true;if(q)q.r()};
const pressE=()=>{if(paused)return;if(state==='phone'){standUp();return}if(state==='free'||state==='p2'||state==='d2'){interact();return}if(!Q)return;const e=Q.t-Q.per;
  if(Q.one){if(e>-Q.win||Q.free)endQ();else beatUI(0,'Várj egy picit!');return}
  if(Q.drop>0||Q.early)return;
  if(Math.abs(e)<=Q.win){S.slap();Q.hits++;Q.streak=0;Q.t=0;Q.b=false;Q.push=1;beatUI(0,Q.hits>=Q.need?'Megvan!':`${Q.hits} / ${Q.need}`);if(Q.hits>=Q.need)endQ()}
  else if(Q.t>.12){Q.early=true;beatUI(0,'Túl korán!')}};
const stepQ=dt=>{Q.t+=dt;Q.push=Math.max(0,(Q.push||0)-dt*5);const h=HAND(),b=$('beat'),k=clamp((Q.per-Q.t)/Q.per,-.2,1);
  b.firstElementChild.style.transform=`scale(${1+Math.max(0,k)*1.5})`;b.classList.toggle('now',Math.abs(Q.t-Q.per)<=Q.win&&!Q.early&&!(Q.drop>0));
  if(Q.one){if(Q.t>Q.per+Q.win){Q.free=true;b.classList.add('now')}return}
  if(Q.drop>0){Q.drop-=dt;const a=.95-Q.drop;bk.position.set(h.x+Math.sin(a*3.3)*.3,.13+Math.abs(Math.cos(a*8))*.5*Math.max(0,1-a),h.z-Math.sin(a*3.3)*.35);if(Q.drop<=0){Q.t=0;Q.b=false;Q.early=false;beatUI(0,`${Q.hits} / ${Q.need}`)}return}
  const u=Q.t/Q.per,w=1-Math.abs(2*Math.min(u,1)-1),lo=.13;bk.position.set(h.x,lo+(h.y-lo)*(1-w*w),h.z);bk.rotation.x-=dt*4;
  if(u>=.5&&!Q.b){Q.b=true;S.bounce()}
  if(Q.t>Q.per+(Q.early?0:Q.win)){Q.miss++;Q.streak++;S.miss();if(!Q.early)beatUI(0,'Elkésett!');Q.drop=.95;if(Q.streak>1)Q.win=Math.min(.32,Q.win+.05);if(Q.miss>=8)endQ()}};
const stepArm=()=>{if(state==='free'&&hasBall){const c=Math.cos(yaw),n=Math.sin(yaw),at=(x,y,z)=>V(P.x+x*c+z*n,y,P.z-x*n+z*c);armG.visible=true;bk.position.copy(at(.2,1.2+Math.sin(P.bob*2)*.02,-.56));armG.position.copy(at(.24,1.3+Math.sin(P.bob*2)*.02,-.5));const s=at(.42,1.12,-.02);armG.lookAt(s);const l=armG.position.distanceTo(s);armG.children.forEach(q=>{if(q.isMesh){q.scale.y=l-.03;q.position.z=l/2+.03}});return}const on=state==='cut'&&(Q&&!Q.one||holdBall);armG.visible=!!on;if(!on)return;
  const h=HAND(),s=V(P.x+.18,1.2,P.z+.34),y=holdBall?bk.position.y+.13:Math.max(h.y+.03,Math.min(h.y+.15,bk.position.y+.135))-(Q?Q.push*.12:0);
  armG.position.set(bk.position.x-.03,y,bk.position.z);if(Q&&Q.drop>0)armG.position.set(h.x-.08,h.y+.1,h.z);
  armG.lookAt(s);const l=armG.position.distanceTo(s);armG.children.forEach(c=>{if(c.isMesh){c.scale.y=l-.03;c.position.z=l/2+.03}});};
let holdBall=false;

let hasBall=false,target=17,camAt=null,cutNext=null,retry=null;
const clearScript=()=>{waits=[];tweens=[];hush();look=null;Q=null;holdBall=false;$('beat').hidden=true;$('act').hidden=true;$('card').hidden=true};
const reset=()=>{
  clearScript();resetP2();resetD2();shake=0;zoomT=1;doorP=0;dani.root.visible=true;door.rotation.y=0;hall.intensity=0;lampUp();lampL.intensity=1;shards.visible=false;setPower(1);setAnger(0);setEvil(false);projM.opacity=1;openWin(0);
  B.held=false;boss.root.visible=false;boss.walk(0,0);boss.arm(0,0,-.12,-.18);boss.arm(1,0,.12,-.18);boss.head.rotation.set(0,0,0);boss.tor.rotation.set(0,0,0);boss.b.rotation.set(0,0,0);
  dani.set(1.35,-4.95,-PI/2);dani.b.rotation.set(0,0,0);dani.walk(0,0);dani.arm(0,-.2,-.08,-.35);dani.arm(1,-.2,.08,-.35);dani.head.rotation.set(0,0,0);dani.mouth.scale.y=.16;dani.tor.rotation.set(0,0,0);
  kids.forEach(k=>k.sit());
  P.x=START[0];P.z=START[1];cam.position.set(P.x,EYE,P.z);bk.visible=true;bk.position.copy(HAND());$('danger').style.opacity=0;$('fade').style.opacity=0;cam.rotation.z=0};
const ui=s=>{state=s;const h=s==='chase'||s==='free'||s==='phone'||s==='p2'||s==='d2';$('menu').hidden=s!=='menu';$('settings').hidden=true;$('end').hidden=s!=='end';$('hud').hidden=!h;$('skip').hidden=!['cut','phone','free'].includes(s);document.body.classList.toggle('cine',s==='cut');document.body.classList.toggle('side',s==='phone');$('stick').hidden=!touch||s==='phone';$('dot').hidden=s==='phone';$('bPause').hidden=!touch||!LIVE.includes(s);if(touch&&!LIVE.includes(s)){stick.id=lk.id=null;stick.x=stick.y=0;$('stick').style.cssText=''}$('doorbar').hidden=true;$('act').hidden=true;$('hint').textContent='';$('act').style.top=s==='phone'?'83%':'';$('keyh').hidden=true;$('slats').hidden=$('stress').hidden=$('tb').hidden=true;$('doorbar').firstElementChild.textContent='Feszíted az ajtót…';phone.visible=s==='phone';cutT=clock};

/* ---------- 1. rész: telefon a padban. Saját, rajzolt videók ---------- */
const SW=360,SH=700,txt=(g,t,x,y,f,c='#fff',a='center')=>{g.font=f;g.textAlign=a;g.lineWidth=5;g.lineJoin='round';g.strokeStyle='#0009';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)};
const circ=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()},ln=(g,p,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()},bg=(g,a,b)=>{const s=g.createLinearGradient(0,0,0,SH);s.addColorStop(0,a);s.addColorStop(1,b);g.fillStyle=s;g.fillRect(0,0,SW,SH)};
const REELS=[
 {u:'cirmos_hivatalos',c:'Nem én voltam. A gravitáció volt.',n:41200,d(g,t){bg(g,'#f2c98f','#d98a5a');g.fillStyle='#7a4a28';g.fillRect(0,430,SW,24);g.fillRect(30,454,20,250);g.fillRect(300,454,20,250);const k=t%3.4,p=clamp((k-.9)/.5,0,1),f=Math.max(0,k-1.4);
   ln(g,[[70,415],[30,360+Math.sin(t*4)*18],[44,310]],16,'#e0792a');g.fillStyle='#e8842f';g.beginPath();g.ellipse(120,385,62,48,0,0,7);g.fill();circ(g,165,318,44,'#e8842f');[[130,290,126,246,160,276],[172,274,206,246,202,294]].forEach(a=>{g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.lineTo(a[4],a[5]);g.fill()});circ(g,152,314,8,'#1b2b12');circ(g,184,314,8,'#1b2b12');circ(g,154,311,3,'#fff');circ(g,186,311,3,'#fff');circ(g,169,328,5,'#7a2f22');ln(g,[[168,395],[190+p*52,402]],20,'#e8842f');
   g.save();g.translate(238+p*66+f*30,408+f*f*420);g.rotate(f*5);g.fillStyle='#4f8fc0';g.fillRect(-18,-26,36,44);g.restore();if(k>2.2)txt(g,'PUFF',250,610,'700 46px Cabin,Arial','#ffe27a')}},
 {u:'dobomester07',c:'98. próbálkozás. A tanárok nem tudnak róla.',n:88700,d(g,t){bg(g,'#26406b','#101c33');g.fillStyle='#b77a43';g.fillRect(0,540,SW,170);g.fillStyle='#e9e9e4';g.fillRect(250,170,90,70);ln(g,[[236,244],[306,244]],7,'#e0532a');for(let i=0;i<5;i++)ln(g,[[240+i*16,246],[250+i*11,296]],2,'#fff');const k=t%2.6/1.5,b=Math.min(k,1);
   ln(g,[[90,470],[70,540]],14,'#22324f');ln(g,[[90,470],[112,540]],14,'#22324f');ln(g,[[90,380],[90,470]],30,'#c23b2a');circ(g,90,345,24,'#e6b993');ln(g,[[90,395],[120,350-(k<.15?0:30)]],11,'#e6b993');const x=lerp(120,271,b),y=lerp(330,236,b)-Math.sin(b*PI)*170+(k>1?(k-1)*420:0);circ(g,x,Math.min(y,560),19,'#e07b30');if(k>1.05)txt(g,'BEMENT!!!',180,120,'700 50px Cabin,Arial','#7dff9a')}},
 {u:'nagyi_konyhaja',c:'Tejföl, sajt, fokhagyma. Vita nincs.',n:120400,d(g,t){bg(g,'#4a2c20','#2a1710');circ(g,180,360,150,'#2b2b2d');circ(g,180,360,134,'#d9a13a');for(let i=0;i<16;i++)circ(g,180+Math.cos(i*2.4+t)*(60+i*4.4),360+Math.sin(i*2.4+t)*(60+i*4.4),4+Math.sin(t*6+i)*2,'#f5d27a');circ(g,180,360,104,'#c98436');circ(g,180,360,92,'#e8b35f');const k=t%6;if(k>1.5)circ(g,180,360,Math.min(74,(k-1.5)*70),'#fbf7ec');if(k>3)for(let i=0;i<Math.min(60,(k-3)*40);i++){const a=i*2.39,r=Math.sqrt(i)*9.4;ln(g,[[180+Math.cos(a)*r,360+Math.sin(a)*r],[180+Math.cos(a)*r+9,360+Math.sin(a)*r+5]],4,'#f2c43a')}txt(g,'LÁNGOS 15 PERC ALATT',180,150,'700 29px Cabin,Arial')}},
 {u:'pov_hatso_sor',c:'POV: "tegyétek el a telefont"',n:67300,d(g,t){bg(g,'#cfd6c4','#8fa08a');const k=t%4,z=1+k*.35;for(let i=0;i<3;i++){const x=70+i*110;circ(g,x,510,26,'#e6b993');g.fillStyle=['#c7472f','#2f6db0','#3b8a5b'][i];g.fillRect(x-32,536,64,90);g.fillStyle='#111';g.fillRect(x-9,555-(k>2.4?0:10),18,30)}g.save();g.translate(180,420);g.scale(z,z);g.fillStyle='#15151a';g.beginPath();g.ellipse(0,-60,46,90,0,0,7);g.fill();circ(g,0,-160,26,'#15151a');circ(g,-9,-162,4,'#ff3a22');circ(g,9,-162,4,'#ff3a22');g.restore();txt(g,k>2.4?'...':'még 1 videó',180,130,'700 36px Cabin,Arial')}},
 {u:'tancolo_palcika',c:'Ezt a táncot a testnevelő is tudja',n:203000,d(g,t){g.fillStyle=`hsl(${t*60%360},60%,22%)`;g.fillRect(0,0,SW,SH);for(let i=0;i<7;i++)circ(g,(i*83+t*50)%SW,(i*139+t*30)%SH,34,`hsla(${i*50+t*90},90%,60%,.28)`);const a=Math.sin(t*7),b=Math.cos(t*7);ln(g,[[180+a*14,330],[180,440]],15,'#fff');circ(g,180+a*20,290,32,'#fff');ln(g,[[180+a*12,350],[120,330+b*60],[92,290-a*60]],12,'#fff');ln(g,[[180+a*12,350],[240,330-b*60],[268,290+a*60]],12,'#fff');ln(g,[[180,440],[146+a*18,500],[140,570]],13,'#fff');ln(g,[[180,440],[216+a*18,500],[222,570]],13,'#fff')}},
 {u:'vasgyuro.gym',c:'Utolsó ismétlés (hazudtam)',n:15900,d(g,t){bg(g,'#3a3f45','#17191c');const k=Math.abs(Math.sin(t*1.8)),y=390-k*150;g.fillStyle='#0f1012';g.fillRect(0,600,SW,110);ln(g,[[180,470],[140,600]],22,'#23262a');ln(g,[[180,470],[220,600]],22,'#23262a');ln(g,[[180,360],[180,470]],52,'#d8452e');circ(g,180,316,30,'#d6a57c');ln(g,[[158,365],[110,y+70],[118,y]],18,'#d6a57c');ln(g,[[202,365],[250,y+70],[242,y]],18,'#d6a57c');ln(g,[[30,y],[330,y]],8,'#c9ced2');[34,58,302,326].forEach((x,i)=>{g.fillStyle=i%3?'#2f6db0':'#c23b2a';g.fillRect(x-9,y-52,18,104)});txt(g,(1+(t*1.8/PI|0))+'.',180,150,'700 70px Cabin,Arial','#ffd24a')}},
 {u:'suli_rejtelyek',c:'MI VAN a tanári ajtaja mögött??? 3. rész',n:666,d(g,t){g.fillStyle='#07070a';g.fillRect(0,0,SW,SH);const k=t%5;g.fillStyle='#2b1d14';g.fillRect(90,170,180,430);g.fillStyle='#000';g.fillRect(90,170,30+k*26,430);if(k>1.6){const e=clamp((k-1.6)/2,0,1);g.globalAlpha=e;g.fillStyle='#16110f';g.beginPath();g.ellipse(140,420,46,120,0,0,7);g.fill();circ(g,140,290,32,'#16110f');ln(g,[[166,280],[186,310],[178,350]],12,'#16110f');circ(g,129,288,5,'#ff3018');circ(g,151,288,5,'#ff3018');g.globalAlpha=1}for(let i=0;i<60;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.1})`;g.fillRect(Math.random()*SW,Math.random()*SH,40,1)}txt(g,k>3.4?'HALLOTTÁTOK?':'figyeljétek a sötétet',180,120,'700 32px Cabin,Arial',k>3.4?'#ff5a40':'#fff')}},
 {u:'tanterv.zenekar',c:'ÖRÖK BENTMARADÁS, az új klip',n:9100,d(g,t){bg(g,'#2a0603','#050202');for(let i=0;i<12;i++){const x=i*33,h=120+Math.sin(t*8+i*2)*50+Math.sin(t*13+i)*30;g.fillStyle=i%2?'#e0451f':'#ffb03a';g.beginPath();g.moveTo(x-26,SH);g.lineTo(x+4,SH-h);g.lineTo(x+34,SH);g.fill()}g.save();g.translate(180,370);g.rotate(-.6+Math.sin(t*12)*.06);g.fillStyle='#d9d6cc';g.fillRect(-9,-210,18,200);g.fillStyle='#b81f14';g.beginPath();g.moveTo(0,-20);g.lineTo(90,-70);g.lineTo(46,40);g.lineTo(80,130);g.lineTo(0,70);g.lineTo(-80,130);g.lineTo(-46,40);g.lineTo(-90,-70);g.fill();g.restore();txt(g,'TANTERV',180,130,'400 76px "Metal Mania","Cabin Sketch",fantasy')}},
 {u:'megnyugtato',c:'Nézd végig. Aztán még egyszer.',n:330500,d(g,t){g.fillStyle='#101424';g.fillRect(0,0,SW,SH);for(let i=0;i<140;i++){const a=i*2.39996+t*.6,r=Math.sqrt(i)*16*(1+Math.sin(t+i*.05)*.12);circ(g,180+Math.cos(a)*r,350+Math.sin(a)*r,7,`hsl(${i*3+t*50},80%,62%)`)}}}
];
let reelI=0,reelP=0,reelN=0,reelT=0,phoneT=0,msg=0,likes=new Set(),pend=false;
const scrC=document.createElement('canvas');scrC.width=SW;scrC.height=SH;const sg=scrC.getContext('2d'),scrT=new T.CanvasTexture(scrC);scrT.encoding=T.sRGBEncoding;scrT.minFilter=T.LinearFilter;scrT.generateMipmaps=false;
phone=new T.Group();cam.add(phone);phone.visible=false;size();
{const k=mat(0x121316,.35,.4),sk=mat(0xe6b993,.7),sl=mat(0x8e2f2a,.9),q=o=>{o.castShadow=false;return o};q(box(phone,.158,.302,.012,0,0,-.007,k));q(mesh(new T.PlaneGeometry(.146,.284),new T.MeshBasicMaterial({map:scrT,toneMapped:false,fog:false}),phone,0,0,.0005));
 q(ball(phone,.05,.085,-.125,-.035,sk,.75,1.2,.7));for(let i=0;i<4;i++){const f=q(cyl(phone,.0105,.0095,.06,-.082,-.02-i*.026,-.008,sk,8));f.rotation.x=PI/2-.4;q(ball(phone,.0105,-.081,-.012-i*.026,.014,sk))}const th=q(cyl(phone,.0125,.014,.085,.072,-.085,.012,sk,8));th.rotation.z=.6;phone.userData.th=th;const a=q(cyl(phone,.045,.06,.4,.17,-.32,.0,sl,14));a.rotation.z=.45}
const fmt=n=>n>=1000?(n/1000).toFixed(1).replace('.',',')+' E':n;
const drawReel=(g,i,t)=>{const r=REELS[(i%REELS.length+REELS.length)%REELS.length],L=likes.has(r.u);g.save();g.beginPath();g.rect(0,0,SW,SH);g.clip();r.d(g,t);const s=g.createLinearGradient(0,SH-190,0,SH);s.addColorStop(0,'#0000');s.addColorStop(1,'#000c');g.fillStyle=s;g.fillRect(0,SH-190,SW,190);
  circ(g,38,SH-84,17,'#ffb257');txt(g,r.u[0].toUpperCase(),38,SH-77,'700 20px Cabin,Arial');txt(g,r.u,64,SH-77,'700 20px Cabin,Arial','#fff','left');g.font='400 18px Cabin,Arial';txt(g,r.c,20,SH-40,'400 '+(r.c.length>36?15.5:18)+'px Cabin,Arial','#fff','left');
  g.save();g.translate(326,400);g.fillStyle=L?'#ff3b4e':'#fff';g.beginPath();g.moveTo(0,16);g.bezierCurveTo(-34,-8,-16,-30,0,-13);g.bezierCurveTo(16,-30,34,-8,0,16);g.fill();g.restore();txt(g,fmt(r.n+(L?1:0)),326,438,'600 15px Cabin,Arial');
  g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(326,478,14,.9,6.6);g.lineTo(338,494);g.stroke();txt(g,fmt(r.n*.04|0),326,514,'600 15px Cabin,Arial');ln(g,[[312,552],[342,544],[328,572],[324,558],[342,544]],3.5,'#fff');g.restore()};
const drawPhone=()=>{const g=sg,o=reelP,i=Math.floor(o),f=o-i;g.save();g.translate(0,-f*SH);drawReel(g,i,reelT);if(f>.001){g.translate(0,SH);drawReel(g,i+1,reelT)}g.restore();
  txt(g,'InstaPörgő',18,38,'700 24px Cabin,Arial','#fff','left');txt(g,'11:42',340,37,'600 17px Cabin,Arial','#fff','right');
  if(msg>0){const e=ease(clamp(msg*3,0,1));g.save();g.translate(0,-170+e*170);g.fillStyle='#f7f5efF5';g.fillRect(12,54,SW-24,132);circ(g,46,92,20,'#2d6fb8');g.fillStyle='#fff';g.font='700 23px Cabin,Arial';g.textAlign='center';g.fillText('D',46,100);g.textAlign='left';g.fillStyle='#14110d';g.font='700 20px Cabin,Arial';g.fillText('Dani',76,86);g.fillStyle='#666';g.font='400 15px Cabin,Arial';g.fillText('most',306,86);g.fillStyle='#14110d';g.font='400 18.5px Cabin,Arial';['Kelj fel, és keresd meg a labdát!',`A ${target}. szekrénybe dugtam.`,'Utána gyere a tanári asztalhoz!'].forEach((t,k)=>g.fillText(t,76,112+k*24));g.restore()}
  scrT.needsUpdate=true};
const scroll=d=>{if(state!=='phone')return;const n=Math.max(0,reelI+d);if(n===reelI)return;reelI=n;reelN++;reelT=0;S.slap();phone.userData.sw=1};
const like=()=>{const u=REELS[reelI%REELS.length].u;likes.has(u)?likes.delete(u):likes.add(u);S.blip(520)};
const SEAT=[COL[1]+.32,ROW(2)+.3];
const phoneStep=dt=>{phoneT+=dt;reelT+=dt;reelP=lerp(reelP,reelI,1-Math.exp(-13*dt));if(Math.abs(reelP-reelI)<.002)reelP=reelI;
  const w=phone.userData;w.sw=Math.max(0,(w.sw||0)-dt*4);w.th.position.y=-.085+w.sw*.05;phone.position.set(.012+Math.sin(clock*.9)*.002,-.012+Math.sin(clock*1.3)*.002,-.35);phone.rotation.set(-.05,-.05,.015);
  yaw=clamp(yaw,-.6,.6);pitch=clamp(pitch,-.55,.15);cam.position.set(SEAT[0],1.2,SEAT[1]);
  if(!msg&&(reelN>=5||phoneT>28)&&reelT>.8){msg=.001;tone(880,880,.18,.16);tone(1320,1320,.3,.16,'sine',.13)}
  if(msg){msg+=dt;if(msg>.8&&$('act').hidden&&!pend){$('goal').textContent='Üzenet jött Danitól';$('hint').textContent='';$('act').textContent=touch?'Felállok':'E: felállok';$('act').hidden=false}}drawPhone()};
const sitDani=()=>{dani.set(COL[2]-.32,ROW(0)+.36,PI,.5-dani.hip);dani.legs.forEach(({l,k})=>{l.rotation.x=-1.5;k.rotation.x=1.5});dani.arm(0,-.75,.08,-.85);dani.arm(1,-.75,-.08,-.85);dani.b.position.y=0};
const intro=()=>{reset();ui('phone');play('reel');lockers.forEach(l=>{l.open=l.bp.visible=l.tt.visible=false;l.g.rotation.y=0});let n;do n=1+(Math.random()*LN*2|0);while(n===target);target=n;hasBall=false;
  bk.visible=false;reelI=reelP=(Math.random()*REELS.length|0);reelN=reelT=phoneT=msg=0;pend=false;likes.clear();sitDani();P.x=SEAT[0];P.z=SEAT[1];yaw=0;pitch=-.16;$('goal').textContent='';$('hint').textContent=touch?'Húzd felfelé az ujjad a következő videóhoz. Koppintás: like.':'Egérgörgő, kattintás vagy S: következő videó. W: előző. L: like.';$('fade').style.opacity=1;fade(0,1.2)};
const standUp=()=>{if(msg<.8||pend)return;pend=true;$('act').hidden=true;$('hint').textContent='';S.creak();clearScript();
  const a=[SEAT[0],1.2,SEAT[1]],b=[COL[1]+.65+.45,EYE,SEAT[1]+.1];state='rise';tween(.35,k=>{phone.position.y=-.012-k*.45}).then(()=>phone.visible=false);
  tween(1.1,k=>{const e=ease(k),u=ease(clamp(k*1.6,0,1));cam.position.set(lerp(a[0],b[0],e),lerp(a[1],b[1],u),lerp(a[2],b[2],e));pitch=lerp(pitch,0,.08)}).then(toFree)};
/* ---------- 2. rész: szabad mászkálás, labdakeresés ---------- */
const toFree=()=>{ui('free');play('free');P.x=COL[1]+.65+.45;P.z=SEAT[1]+.1;keys.clear();bk.visible=true;const l=lockers[target-1];bk.position.set(W-.22,l.y-LR/2+.135,l.z);sitDani();
  $('goal').textContent=`Vedd ki a kosárlabdát a ${target}. szekrényből`;$('hint').textContent=touch?'':'Nézz körül nyugodtan. Az E mindenre jó.';wait(6).then(()=>{if(state==='free')$('hint').textContent=''});
  (async()=>{await wait(1.5);dani.legs.forEach(({l,k})=>{l.rotation.x=k.rotation.x=0});let p=[[COL[2]-.32,-2.55],[-.1,-2.55],[-.1,-4.95],[1.35,-4.95]];dani.root.position.y=0;for(const q of p){const a=dani.root.position.clone(),b=V(q[0],0,q[1]),n=Math.max(.05,a.distanceTo(b)/1.7);dani.root.rotation.y=dani.yawTo(b);await tween(n,k=>{dani.root.position.lerpVectors(a,b,k);const f=clock*7;dani.walk(f,.45);dani.arm(0,Math.sin(f)*-.4,-.1,-.3);dani.arm(1,Math.sin(f)*.4,.1,-.3)})}dani.walk(0,0);dani.arm(0,-.2,-.08,-.35);dani.arm(1,-.2,.08,-.35);dani.root.rotation.y=-.6})()};
const SPOTS=[
 [-WL+.87,-D+.5,1.5,'A gép','Valaki csak úgy odahányta. A billentyűzet fele le is lóg.'],[-.1,-D,1.7,'Tábla','Holnap témazáró. Szuper. Senki nem szólt.'],[-3.3,-D,1.7,'Vetítőtábla','Szabadesés: ami fent van, az egyszer leesik. Ezt megjegyzem.'],
 [W-.47,-D+.2,1.5,'Vasszekrény','Zárva. Belülről mintha halk dobolás szólna.'],[W,-4.35,1.5,'Kabátok','Ez az én kabátom. A zsebében egy tavalyi szendvics.'],[XC,BZ,1.8,'Parafatábla','„Labdázni TILOS!" Ezt biztos nem ránk értik.'],
 [W-.42,BZ-.5,1.2,'Kuka','Papírgalacsin és egy összetört ellenőrző.'],[DX,BZ,1.4,'Ajtó','Most nem mehetek ki. Előbb a labda.'],[COL[1],-3.92,1.3,'Tanári asztal','Sági bögréje. Még meleg.']];
const KIDSAY=['Ne takarj ki, épp posztolok.','Holnap témazáró, te meg labdát keresel?','Sági ma rossz passzban van. Vigyázzatok.','Adj egy tollat! Visszaadom. Nem.','Ha letörtök valamit, én semmit se láttam.','Nézted már a „mi van a tanáriban" videót? Félelmetes.'];
let foc=null;
const seeCat=()=>{const[y,p]=aim(CAT);return Math.abs(angDiff(y,yaw))<.13&&Math.abs(p-pitch)<.15},CATF={t:'Cica!',f:()=>{tone(620,980,.22,.12,'triangle');tone(980,520,.35,.1,'triangle',.2);think('me','Egy cica! Ő legalább jól elvan.')}};
const face=(x,z)=>Math.abs(angDiff(Math.atan2(-(x-P.x),-(z-P.z)),yaw));
const findFocus=()=>{const c=Math.cos(pitch),dx=-Math.sin(yaw)*c,dy=Math.sin(pitch),dz=-Math.cos(yaw)*c;
  if(dx>.05){const t=(W-.44-cam.position.x)/dx,y=cam.position.y+dy*t,z=cam.position.z+dz*t;if(t<2&&y>.03&&y<LH+.04&&z>LZ&&z<D){const l=lockers[(y>.06+LR?0:LN)+clamp(Math.floor((z-LZ)/LW),0,LN-1)];if(!l.open)return{t:`${l.n}. szekrény`,f:()=>openL(l)};if(l.n===target&&!hasBall)return{t:'Labda kivétele',f:takeBall};return null}}
  let b=null,m=.62;if(!hasBall||1){SPOTS.forEach(([x,z,r,t,s])=>{const d=Math.hypot(x-P.x,z-P.z),a=face(x,z);if(d<r&&a<m){m=a;b={t,f:()=>think('me',s)}}});kids.forEach(k=>{const p=k.root.position,d=Math.hypot(p.x-P.x,p.z-P.z),a=face(p.x,p.z);if(d<1.25&&a<m){m=a;b={t:'Osztálytárs',f:()=>think('kid',KIDSAY[Math.floor(k.seed*7)%KIDSAY.length])}}})}
  if(P.x<-4&&seeCat())return CATF;
  if(!b&&P.x<-4&&Math.abs(angDiff(yaw,PI/2))<.8)b={t:'Ablak',f:()=>think('me','Második emelet. Lent a suli kiskertje, szemben a zöld bérház.')};return b};
const think=(k,s)=>{if(line){waits=waits.filter(w=>w!==line.w);hush()}say(k,s)};
const openL=l=>{l.open=l.bp.visible=true;l.tt.visible=l.n!==target;S.creak();tween(.45,k=>l.g.rotation.y=-1.85*ease(k)).then(()=>S.clank2());if(l.n!==target)think('me',pick(['Nem ez az.','Büdös tesicucc. Csukd be. Nem csukom be.','Régi füzetek. Semmi labda.','Itt sincs.']));else think('me','Megvan a labda!')};
const takeBall=()=>{hasBall=true;S.bounce();$('goal').textContent='Dani a tanári asztalnál vár. Vidd oda a labdát!';think('dani','Megvan? Na, gyere, kosarazzunk!')};
const interact=()=>{if(foc)foc.f()};
const freeStep=dt=>{movePlayer(dt);foc=findFocus();const a=$('act');a.hidden=!foc;if(foc){const t=(touch?'':'E: ')+foc.t;if(a.textContent!==t)a.textContent=t}
  if(hasBall&&P.z<-3.9&&Math.hypot(P.x-dani.root.position.x,P.z-dani.root.position.z)<2.7&&dani.root.position.z<-4.8){state='rise';$('act').hidden=true;$('hud').hidden=true;hush();fade(1,.5).then(()=>{hasBall=false;cutscene()})}};

/* ---------- átvezető ---------- */
const bossStep=v=>{const p=boss.root.position;S.step(v,panOf(p.x,p.z))};
const walkBoss=async(pts,spd)=>{for(const[x,z]of pts){const a=boss.root.position.clone(),b=V(x,0,z),d=a.distanceTo(b),y0=boss.root.rotation.y,y1=Math.atan2(b.x-a.x,b.z-a.z),n=d/spd;let l=0;
  await tween(n,k=>{boss.root.position.lerpVectors(a,b,k);boss.root.rotation.y=y0+angDiff(y1,y0)*Math.min(1,k*n*5);const ph=k*d*2.3;boss.walk(ph,.42+spd*.06);boss.arm(0,Math.sin(ph)*-.4,-.12,-.35);boss.arm(1,Math.sin(ph)*.4,.12,-.35);if(Math.floor(ph/PI)>l){l++;bossStep(.8);shake=Math.max(shake,.005+spd*.004)}})}boss.walk(0,0)};
const runKid=(k,pts,spd)=>pts.reduce((p,q)=>p.then(async()=>{const a=k.root.position.clone(),b=V(q[0],q[2]||0,q[1]),h=q[3]||0,d=Math.hypot(b.x-a.x,b.z-a.z);k.root.rotation.y=k.yawTo(b);
  await tween(Math.max(.12,d/spd),u=>{k.root.position.lerpVectors(a,b,u);k.root.position.y+=4*h*u*(1-u);k.walk(clock*13+k.seed,h?.95:.85);k.arm(0,Math.sin(clock*13+k.seed)*1.1,-.15,-1.3);k.arm(1,-Math.sin(clock*13+k.seed)*1.1,.15,-1.3);k.b.rotation.x=h?.35:.14})}),Promise.resolve());
const panic=()=>{S.scream();hall.intensity=1.2;tween(.25,k=>door.rotation.y=-1.75*k).then(()=>S.slam());
  kids.forEach(async k=>{k.pose='run';k.ph.visible=false;await wait(k.delay*.6+(5-k.row)*.12);const gap=k.sz+.42,ax=[-3.3,.1,.9][k.col]+rnd(-.25,.25);if(Math.random()<.3)S.scream();
    await runKid(k,[[k.sx,gap],[ax,gap],[ax,6.2],[DX+rnd(-.15,.15),7.1],[DX,BZ+1.3],[DX+3.6,BZ+1.6]],5.4);k.root.visible=false})};
const cutscene=async()=>{
  reset();cutNext=chase;play(null);ui('cut');cutT=clock;$('fade').style.opacity=1;holdBall=true;
  const both=()=>mid(headOf(dani),V(bk.position.x+.5,.62,P.z),.36);
  look=()=>headOf(dani);[yaw,pitch]=aim(headOf(dani));zoomT=1.3;fade(0,1.6);
  tween(1.2,()=>{bk.position.copy(HAND())});await wait(1.2);
  await say('dani',`Na, ${playerName}, ma végre megtanítalak pattogtatni.`);
  await say('me','Te? Múltkor a saját lábadra ejtetted a labdát.');
  await say('dani','Az taktika volt. Mutasd, mit tudsz!');
  zoomT=1;look=both;
  say('dani',touch?'Amikor a gyűrű összeér, koppints a gombra!':'Amikor a labda felér a kezedhez, nyomd meg az E-t!',3);
  await wait(1);holdBall=false;await dribble(6,1.02);holdBall=true;
  await say('dani','Nem is olyan rossz. Passzold ide!',1.8);
  holdBall=false;S.slap();dani.arm(0,-1.25,.12,-.5);dani.arm(1,-1.25,-.12,-.5);const DB=()=>V(dani.root.position.x-.42,1.22,dani.root.position.z);
  await arc(HAND(),DB(),.3,.5);S.slap();dani.arm(0,-.4,-.05,-.6);dani.arm(1,-.55,.08,-.7);
  say('dani','Így kell ezt, figyelj!',2);
  await tween(2.1,k=>{const u=(k*3)%1,w=1-Math.abs(2*u-1),n=Math.floor(k*3+.5);if(n!==dani.n&&k>0){dani.n=n;if(n)S.bounce()}bk.position.set(dani.root.position.x-.36,.13+.92*(1-w*w),dani.root.position.z+.2);dani.arm(1,-.55,.08,-.95+w*.35)});dani.n=0;
  await say('dani','Na, kapd el!',1);S.slap();dani.arm(0,-1.3,.12,-.2);dani.arm(1,-1.3,-.12,-.2);
  const cat=single('Kapd el!',.62);await arc(bk.position.clone(),HAND(),.35,.62);holdBall=true;await cat;S.slap();dani.arm(0,-.2,-.08,-.35);dani.arm(1,-.2,.08,-.35);
  await say('kid','Hé, ne labdázzatok bent, Sági megöl titeket!',2.3);
  await say('dani','Nyugi, Sági a tanáriban metált hallgat. Most gyorsabban!');
  holdBall=false;await dribble(8,.74);holdBall=true;
  zoomT=1.25;look=()=>headOf(dani);
  await say('dani','Oké, ez már megy. És dobni is tudsz?');
  bk.visible=false;look=()=>V(.5,2.12,-D);lookSpd=4;
  await say('me','Látod azt a filccel rajzolt kosarat a táblán? Oda fog menni.');
  await say('dani','Közvetlenül a táblavilágítás alá? Biztos jó ötlet ez?');
  zoomT=1.45;await single('Dobás!',1.1);
  holdBall=false;bk.visible=true;zoomT=1;lookSpd=7;look=()=>bk.position;S.slap();
  await arc(V(P.x+.3,1.55,P.z-.3),V(BX+.45,2.86,-D+.5),.45,.68);
  // telitalálat, csak nem a kosár
  S.clank();shake=.05;const hit=bk.position.clone();spark(hit,18);
  arc(hit,V(1.9,.13,-5.7),.3,.7).then(()=>{S.bounce();arc(V(1.9,.13,-5.7),V(2.9,.13,-5.5),.35,.5).then(()=>S.bounce())});
  look=()=>V(BX,2.4,-D+.4);lookSpd=6;
  const lp=lamp.position.clone();
  await tween(1.2,k=>{const on=k<.2||(k>.35&&k<.5)||(k>.6&&k<.66);lampL.intensity=on?1:.1;tubeM.emissiveIntensity=lampL.intensity*1.6;lamp.rotation.z=-Math.abs(Math.sin(k*9))*.12-k*.28});
  S.clank();const r0=lamp.rotation.z;
  await tween(.42,k=>{const q=k*k;lamp.position.set(lerp(lp.x,BX-1.6,q),lerp(lp.y,.07,q),lerp(lp.z,-D+.75,q));lamp.rotation.set(.5*q,-.06*q,lerp(r0,0,q))});
  lampDown();lampL.intensity=0;shards.visible=true;S.crash();shake=.13;spark(V(BX,.15,-D+.8),28);look=()=>V(BX,.6,-D+.6);
  dani.root.rotation.y=dani.yawTo({x:BX,z:-D});dani.arm(0,-2.5,-.35,-.9);dani.arm(1,-2.5,.35,-.9);dani.mouth.scale.y=.8;
  await wait(1.3);
  // az osztály fotózni kezd
  kids.forEach(k=>wait(k.delay*1.6).then(()=>k.stand()));let snap=true;(async()=>{while(snap){flash(pick(kids));await wait(rnd(.09,.38))}})();
  look=()=>V(-.6,1.35,1.2);lookSpd=3.5;zoomT=1.05;await wait(.9);
  await say('kid','Úristen, letörték! Ezt felveszem!',1.9);
  await say('kid','Ez megy a csoportba!',1.6);
  look=()=>headOf(dani);zoomT=1.45;dani.root.rotation.y=dani.yawTo(P);dani.arm(0,-.4,-.1,-1.3);dani.arm(1,-.4,.1,-1.3);dani.mouth.scale.y=.3;
  await say('dani',`${playerName}… mondd, hogy ez nem a táblavilágítás volt.`);
  await say('me','Ez… a táblavilágítás volt.',1.9);
  snap=false;let thud=true;(async()=>{for(let i=0;thud;i++){S.step(Math.min(1.1,.45+i*.07),panOf(DX,BZ));shake=Math.max(shake,.006+Math.min(i,12)*.0012);await wait(Math.max(.42,.72-i*.025))}})();
  await wait(1);await say('dani','Pszt! Halljátok ezt?',1.4);
  look=()=>V(DX-.8,1.4,BZ);lookSpd=3;zoomT=1.1;await wait(.5);
  await say('kid','Ez Sági lépte. JÖN SÁGI!',1.5);
  look=()=>V(-1.1,1.25,.6);lookSpd=5;zoomT=1;panic();await wait(.8);
  look=()=>V(.4,1.3,3);lookSpd=3;say('kid','KI INNEN! AZ AJTÓHOZ!',1.6);await wait(2);
  look=()=>V(DX-.6,1.3,BZ-1);await wait(2.6);
  tween(.5,k=>door.rotation.y=-1.75*(1-k)).then(()=>{hall.intensity=0;S.slam()});
  look=()=>headOf(dani);lookSpd=4;zoomT=1.35;
  await say('me','Mi miért nem futunk?',1.6);
  await say('dani','Mert minket vettek videóra. Hallgass, itt van az ajtónál!',2.2);
  look=()=>V(DX,1.55,BZ);zoomT=1.9;lookSpd=3.5;await wait(.9);thud=false;await wait(1.1);
  boss.root.visible=true;boss.set(DX,BZ+.75,PI);hall.intensity=1.8;kids.forEach(k=>k.root.visible=false);
  S.slam();shake=.09;tween(.2,k=>door.rotation.y=-1.75*k);
  setPower(.6);zoomT=3.6;look=()=>headOf(boss).add(V(0,-.32,0));
  await wait(1.6);await walkBoss([[DX,BZ-1.1]],1.1);
  await say('boss','MI VOLT EZ A ZAJ?',2);
  zoomT=1.8;await walkBoss([[.6,6.5],[.6,-3.7],[2.7,-5.2],[1.75,-5.95]],2.9);dani.root.rotation.y=dani.yawTo(boss.root.position);
  zoomT=1.5;boss.root.rotation.y=boss.yawTo({x:BX,z:-D});look=()=>headOf(boss).add(V(0,-.2,0));await wait(.6);
  look=()=>V(BX+.3,.5,-D+.8);lookSpd=3;await wait(1.2);
  look=()=>mid(headOf(dani),headOf(boss),.45);
  await say('dani','Tanár úr, ez… már így volt.',2);
  zoomT=2.6;lookSpd=5;look=()=>headOf(boss).add(V(0,-.16,0));tween(.7,k=>boss.root.rotation.y=lerp(boss.root.rotation.y,boss.yawTo(P),k));
  await say('boss','A táblavilágításom.',2.1);
  await say('boss','Tegnap szereltem fel. A SAJÁT KEZEMMEL.',2.8);
  tween(1.4,k=>{boss.head.rotation.z=Math.sin(k*3.1)*.45});await wait(.8);
  // elsötétül, minden bezárul
  S.roar();shake=.1;tween(1.2,k=>{setPower(k<.2?.6:k<.45?.1:k<.65?.4:0);setAnger(ease(k))});setEvil(true);
  tween(.5,k=>{door.rotation.y=-1.75*(1-k)}).then(()=>{S.slam();S.clank();hall.intensity=0});
  boss.arm(0,-.5,-.75,-.7);boss.arm(1,-.5,.75,-.7);
  await say('boss','INNEN SENKI NEM MEGY HAZA!',2.4);
  zoomT=1;lookSpd=8;boss.arm(0,-1.5,-.1,-.15);boss.arm(1,-1.5,.1,-.15);
  await walkBoss([[2.05,-5]],5);
  S.slam();shake=.12;boss.root.rotation.y=-PI/2;B.held=true;look=()=>headOf(dani);poseHeld(0);S.roar(.6);
  await say('dani',`SEGÍTSÉG! ${playerName.toLocaleUpperCase('hu')}, SEGÍTS!`,1.8);
  await say('dani','FUSS HÁTRA, AZ AJTÓHOZ!',1.4);
  chase()};

const poseHeld=t=>{const y=boss.root.rotation.y,p=boss.root.position,rx=Math.cos(y),rz=-Math.sin(y),fx=Math.sin(y),fz=Math.cos(y);
  dani.set(p.x-rx*.5-fx*.24,p.z-rz*.5-fz*.24,y+.25,.14);dani.b.rotation.set(.22,0,-.2+Math.sin(t*9)*.05);
  dani.arm(0,-2.3+Math.sin(t*11)*.6,-.5,-.5);dani.arm(1,-2.1+Math.sin(t*10+2)*.6,.5,-.5);dani.walk(t*10,.6);dani.mouth.scale.y=.7+Math.sin(t*13)*.25;
  boss.arm(0,-.75,-.5,-.35)};
const chase=()=>{
  reset();retry=chase;DF=DIFF[SET.dif]||DIFF[1];lampDown();lampL.intensity=0;shards.visible=true;setPower(0);setAnger(1);setEvil(true);bk.position.set(2.9,.13,-5.9);kids.forEach(k=>k.root.visible=false);
  boss.root.visible=true;boss.set(2.05,-5,-PI/2);B.held=true;poseHeld(0);
  Object.assign(B,{mode:'roar',t:1.0,cool:5.6,time:0,ph:0,hint:0,nt:0});cryT=2;S.roar(.7);
  const a=aim(headOf(boss));yaw=a[0];pitch=a[1];
  keys.clear();ui('chase');play('chase');$('goal').textContent='Kerüld ki Ságit, és juss ki a hátsó ajtón!';grab()};

/* ---------- ütközés és útkeresés ---------- */
const push=(o,r)=>{for(let n=0;n<2;n++)for(const[a,b,c,d]of RM.sol){const nx=clamp(o.x,a,c),nz=clamp(o.z,b,d),dx=o.x-nx,dz=o.z-nz,l=Math.hypot(dx,dz);
  if(l>=r)continue;if(l>1e-5){o.x=nx+dx/l*r;o.z=nz+dz/l*r}else{const e=[o.x-a,c-o.x,o.z-b,d-o.z],i=e.indexOf(Math.min(...e));if(i==0)o.x=a-r;if(i==1)o.x=c+r;if(i==2)o.z=b-r;if(i==3)o.z=d+r}}
  o.x=clamp(o.x,RM.b[0]+r+.15,RM.b[2]-r);o.z=clamp(o.z,RM.b[1]+r+.12,RM.b[3]-r)};
const C=.15,GX=Math.round(WID/C),GZ=Math.round(LEN/C),free=new Uint8Array(GX*GZ),dist=new Int16Array(GX*GZ),BR=.27;
const hits=(x,z,r)=>x<RM.b[0]+r||x>RM.b[2]-r||z<RM.b[1]+r||z>RM.b[3]-r||RM.sol.some(([a,b,c,d])=>Math.hypot(x-clamp(x,a,c),z-clamp(z,b,d))<r);
for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++)free[j*GX+i]=!hits(-WL+(i+.5)*C,-D+(j+.5)*C,BR)?1:0;
const cell=(x,z)=>{let i=clamp(Math.floor((x+WL)/C),0,GX-1),j=clamp(Math.floor((z+D)/C),0,GZ-1);if(free[j*GX+i])return[i,j];let b=[i,j],m=1e9;for(let q=-4;q<=4;q++)for(let p=-4;p<=4;p++){const u=i+p,v=j+q;if(u>=0&&v>=0&&u<GX&&v<GZ&&free[v*GX+u]&&p*p+q*q<m){m=p*p+q*q;b=[u,v]}}return b};
const seeS=(x,z,a,b,r)=>{const l=Math.hypot(a-x,b-z),n=Math.ceil(l/.12);for(let i=1;i<n;i++)if(hits(lerp(x,a,i/n),lerp(z,b,i/n),r))return false;return true};
const NB=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const nextPoint=(bx,bz,tx,tz)=>{ // szélességi keresés a céltól visszafelé, majd a legtávolabbi látható pont
  if(seeS(bx,bz,tx,tz,BR-.03))return[tx,tz];
  dist.fill(-1);const[sx,sz]=cell(tx,tz),q=[sz*GX+sx];dist[q[0]]=0;
  for(let h=0;h<q.length;h++){const c=q[h],i=c%GX,j=c/GX|0;for(const[p,o]of NB){const u=i+p,v=j+o;if(u<0||v<0||u>=GX||v>=GZ)continue;const n=v*GX+u;if(!free[n]||dist[n]>=0||(p&&o&&(!free[j*GX+u]||!free[v*GX+i])))continue;dist[n]=dist[c]+1;q.push(n)}}
  let[i,j]=cell(bx,bz),best=[-WL+(i+.5)*C,-D+(j+.5)*C];
  for(let s=0;s<26;s++){let m=dist[j*GX+i],to=null;for(const[p,o]of NB){const u=i+p,v=j+o;if(u<0||v<0||u>=GX||v>=GZ||(p&&o&&(!free[j*GX+u]||!free[v*GX+i])))continue;const d=dist[v*GX+u];if(d>=0&&d<m){m=d;to=[u,v]}}if(!to)break;[i,j]=to;const w=[-WL+(i+.5)*C,-D+(j+.5)*C];if(s>0&&!seeS(bx,bz,w[0],w[1],BR-.04))break;best=w}
  return best};

/* ---------- irányítás ---------- */
const keys=new Set(),stick={id:null,x:0,y:0},lk={id:null,x:0,y:0},mouse={x:0,y:0};let noLock=false,letGo=false,pausedAt=0;
const locked=()=>document.pointerLockElement===R.domElement;
const grab=()=>{if(touch||locked())return;try{const p=R.domElement.requestPointerLock();if(p&&p.catch)p.catch(()=>{if(!locked())noLock=true})}catch(e){noLock=true}};
const release=()=>{if(locked()){letGo=true;document.exitPointerLock()}};
document.addEventListener('pointerlockerror',()=>noLock=true);
document.addEventListener('pointerlockchange',()=>{if(locked()){noLock=false;letGo=false}else{if(!letGo&&LIVE.includes(state))pause(true);letGo=false}});
const pause=p=>{if(p&&!LIVE.includes(state))return;pausedAt=performance.now();paused=p;$('pause').hidden=!p;document.body.classList.toggle('paused',p);keys.clear();if(AC)p?AC.suspend():AC.resume();if(p)release()};
const toMenu=()=>{paused=false;document.body.classList.remove('paused');$('pause').hidden=true;if(AC)AC.resume();release();menuScene()};
addEventListener('keydown',e=>{if(e.target===$('pname')||e.target===$('sDif'))return;
  if(e.code==='Escape'||e.code==='KeyP'){if(LIVE.includes(state)&&performance.now()-pausedAt>400)pause(!paused);return}
  if(e.code==='KeyE'&&!e.repeat){pressE();return}
  if(state==='p2'&&!paused&&!e.repeat){if(e.code==='KeyC'){toggleCrouch();return}if(e.code==='KeyQ'){nextCam(1);return}if(/^Digit[1-4]$/.test(e.code)){G.cam=+e.code[5]-1;return}}
  if(state==='phone'&&!paused){if(/^(KeyS|ArrowDown|Space)$/.test(e.code)){e.preventDefault();if(!e.repeat)scroll(1);return}if(/^(KeyW|ArrowUp)$/.test(e.code)){e.preventDefault();if(!e.repeat)scroll(-1);return}if(e.code==='KeyL'&&!e.repeat){like();return}}
  if(e.code==='Enter'&&['cut','phone','free'].includes(state)&&!paused&&!e.repeat&&clock-cutT>.5){e.preventDefault();skip();return}
  if(/^(Key[WASD]|Arrow)/.test(e.code)){keys.add(e.code);if(state==='chase'||state==='free'||state==='p2'||state==='d2')e.preventDefault()}});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();if((state==='chase'||state==='free'||state==='p2'||state==='d2')&&!paused)pause(true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause(true);if(AC)AC.suspend()}else if(AC&&!paused)AC.resume()});
['pointerdown','keydown','touchend','click'].forEach(n=>addEventListener(n,()=>{if(state==='menu'){audio();play('menu')}else if(AC&&!paused&&AC.state!=='running')AC.resume()},true));
document.addEventListener('touchmove',e=>{if(!e.target.closest('.screen')&&e.cancelable)e.preventDefault()},{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('contextmenu',e=>{if(touch)e.preventDefault()});
$('pname').addEventListener('blur',()=>setTimeout(()=>{scrollTo(0,0);size()},120));
// teljes képernyő + fektetés (Android); iPhone-on ezt a Főképernyőhöz adás oldja meg
const goFull=()=>{if(!touch||document.fullscreenElement||!document.fullscreenEnabled)return;try{const p=document.documentElement.requestFullscreen({navigationUI:'hide'});if(p&&p.then)p.then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}catch(e){}};
let upright=false;const rotCheck=()=>{const p=touch&&innerHeight>innerWidth&&!upright&&document.activeElement!==$('pname');$('rot').hidden=!p;if(p&&LIVE.includes(state)&&!paused)pause(true)};
addEventListener('resize',rotCheck);$('rotgo').onclick=()=>{upright=true;rotCheck()};
$('beat').addEventListener('pointerdown',e=>{e.preventDefault();pressE()});
const turn=(dx,dy,s)=>{yaw-=dx*s*SET.sens;pitch=clamp(pitch-dy*s*SET.sens,-1.35,1.35)};
addEventListener('mousemove',e=>{mouse.x=e.clientX/innerWidth*2-1;if((state==='chase'||state==='free'||state==='phone'||state==='p2'||state==='d2')&&!paused&&!touch&&Math.abs(e.movementX)<300)turn(e.movementX,e.movementY,locked()?.0023:.0042)});
const cv=R.domElement;
cv.addEventListener('pointerdown',e=>{
  if(state==='cut'&&line&&!Q)line.w.t=clock;
  if(state==='phone'){if(e.pointerType==='mouse'){if(locked()||noLock)scroll(1);else grab()}else swipe=e.clientY;return}
  if(state!=='chase'&&state!=='free'&&state!=='p2'&&state!=='d2')return;
  if(e.pointerType==='mouse'){if(state==='p2'&&(locked()||noLock)&&e.button===0)togglePhone();if(locked()&&(state==='free'||state==='d2'))interact();grab();return}
  if(e.clientX<innerWidth*.45&&stick.id===null){stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;const k=$('stick');k.className='on';k.style.left=e.clientX-58+'px';k.style.top=e.clientY-58+'px';k.style.bottom='auto'}else if(lk.id===null){lk.id=e.pointerId;lk.x=e.clientX;lk.y=e.clientY}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{
  if(e.pointerId===stick.id){const x=e.clientX-stick.ox,y=e.clientY-stick.oy,l=Math.max(1,Math.hypot(x,y)/46);stick.x=x/l/46;stick.y=y/l/46;$('stick').firstElementChild.style.transform=`translate(${stick.x*37}px,${stick.y*37}px)`}
  else if(e.pointerId===lk.id){turn(e.clientX-lk.x,e.clientY-lk.y,.0062);lk.x=e.clientX;lk.y=e.clientY}});
let swipe=null,wheelT=0;
addEventListener('wheel',e=>{if((state!=='phone'&&state!=='p2')||paused)return;const n=performance.now();if(Math.abs(e.deltaY)<4||n-wheelT<260)return;wheelT=n;state==='p2'?nextCam(Math.sign(e.deltaY)):scroll(Math.sign(e.deltaY))},{passive:true});
tap($('act'),()=>pressE());
const up=e=>{if(swipe!==null&&state==='phone'){const d=swipe-e.clientY;swipe=null;if(Math.abs(d)>30)scroll(Math.sign(d));else like()}if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;const k=$('stick');k.firstElementChild.style.transform='';k.className='';k.style.cssText=''}if(e.pointerId===lk.id)lk.id=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);

/* ---------- menekülés ---------- */
const CRY=['SEGÍTSÉG!','NE HAGYJ ITT!','ENGEDJEN EL!','HÁTRA! MENJ AZ AJTÓHOZ!'],HOWL=['ÁLLJ MEG!','EZT KI FIZETI KI?!','NINCS KICSENGETÉS!','INTŐ! INTŐ! INTŐ!'];
const movePlayer=dt=>{
  let f=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-stick.y,s=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+stick.x;
  const l=Math.max(1,Math.hypot(f,s));f/=l;s/=l;
  if(noLock&&!touch){const e=Math.abs(mouse.x)>.72?(Math.abs(mouse.x)-.72)/.28*Math.sign(mouse.x):0;yaw-=e*2.6*dt}
  const sp=CFG.player*(f<0?.8:1)*(state==='p2'&&G.crouch?.5:1),sn=Math.sin(yaw),cs=Math.cos(yaw),ox=P.x,oz=P.z;
  P.x+=(-sn*f+cs*s)*sp*dt;P.z+=(-cs*f-sn*s)*sp*dt;push(P,.25);
  const mv=Math.hypot(P.x-ox,P.z-oz),pb=P.bob;P.bob+=mv*2.3;if(Math.floor(pb/PI)!==Math.floor(P.bob/PI))S.step(state==='p2'&&G.crouch?.04:.13);
};
const chaseStep=dt=>{
  B.time+=dt;
  movePlayer(dt);
  // tanár
  const b=boss.root.position,dx=P.x-b.x,dz=P.z-b.z,d=Math.hypot(dx,dz);B.t-=dt;B.cool-=dt;let spd=0,face=Math.atan2(dx,dz);
  if(B.mode==='roar'){if(B.t<=0)B.mode='chase'}
  else if(B.mode==='chase'){
    if((B.nt-=dt)<=0){B.nt=.08;B.np=nextPoint(b.x,b.z,P.x,P.z)}const[tx,tz]=B.np;face=Math.atan2(tx-b.x,tz-b.z);spd=(CFG.chase+Math.min(.4,B.time*CFG.ramp))*DF.sp;
    if(B.cool<=0&&d>1.4&&d<3.4&&seeS(b.x,b.z,P.x,P.z,BR-.03)){B.mode='windup';B.t=CFG.windup;S.roar(.9);bossSay(HOWL)}}
  else if(B.mode==='windup'){B.dir=face;if(B.t<=0){B.mode='lunge';B.t=CFG.lungeTime}}
  else if(B.mode==='lunge'){face=B.dir;spd=CFG.lunge*DF.sp;if(B.t<=0)tired()}
  else if(B.mode==='rest'){face=boss.root.rotation.y;if(B.t<=0){B.mode='chase';B.nt=0;B.cool=CFG.cooldown}}
  boss.root.rotation.y+=clamp(angDiff(face,boss.root.rotation.y),-7*dt,7*dt);
  if(spd){const wx=b.x+Math.sin(face)*spd*dt,wz=b.z+Math.cos(face)*spd*dt;b.x=wx;b.z=wz;push(b,BR-.03);
    if(B.mode==='lunge'&&Math.hypot(b.x-wx,b.z-wz)>spd*dt*.6){S.slam();shake=.07;tired(.5)}
    const o=B.ph;B.ph+=spd*dt*2.6;if(Math.floor(o/PI)!==Math.floor(B.ph/PI)){bossStep(clamp(1.1-d*.1,.15,.95));if(d<4)shake=Math.max(shake,.012)}}
  boss.walk(B.ph,spd?.62:0);
  const lean=B.mode==='lunge'?.5:B.mode==='windup'?-.22:B.mode==='rest'?.62:.14;boss.tor.rotation.x=lerp(boss.tor.rotation.x,lean,1-Math.exp(-9*dt));
  boss.arm(1,B.mode==='rest'?-.3:-1.45+Math.sin(clock*6)*.12,.1,-.3);
  boss.head.rotation.x=lerp(boss.head.rotation.x,B.mode==='rest'?.2:-lean*.8,.15);boss.head.rotation.z=Math.sin(clock*2.3)*.13+(Math.sin(clock*.9)>.96?.4:0);
  poseHeld(clock);
  // ajtó
  const near=P.z>BZ-1.15&&Math.abs(P.x-DX)<.8;$('doorbar').hidden=!near;
  if(near){const o=doorP;doorP+=dt/DF.door;if(Math.floor(o*9)!==Math.floor(doorP*9))S.creak();$('doorbar').querySelector('i').style.width=clamp(doorP,0,1)*100+'%'}
  if(doorP>=1)return win();
  if(d<CFG.catchDist&&B.mode!=='rest'&&B.mode!=='roar')return caught();
  // hangulat
  const close=clamp(1-(d-1)/6,0,1);$('danger').style.opacity=close*.75;beatT-=dt;if(beatT<=0){S.beat(.25+close*.6);beatT=lerp(1.15,.42,close)}
  projM.opacity=Math.random()<.06?.2:lerp(projM.opacity,.9,.2);
  cryT-=dt;if(cryT<=0&&!line){say('dani',pick(CRY),1.5);cryT=rnd(4,7)}
};
const bossSay=a=>{if(line)waits=waits.filter(w=>w!==line.w);say('boss',pick(a),1.4)};
const tired=(x=0)=>{B.mode='rest';B.t=DF.rest+x;if(!B.hint){B.hint=1;$('goal').textContent='Kifulladt. Most fuss a hátsó ajtóhoz!'}};
let deadTip='';
const endScreen=(t,p,w)=>{$('again').textContent=w?'Újra a menekülés':'Újra innen';$('endt').textContent=t;$('endp').textContent=p;ui('end');$('again').focus()};
const caught=async()=>{
  const tip=state==='p2';ui('dead');clearScript();play(null);phone.visible=false;deadTip=tip?'Ha lépteket hallasz, bújj a vasszekrénybe, és maradj bent, amíg Sági kimegy. A padok mögött kúszva is elrejtőzhetsz.':'';dani.root.visible=false;S.scare();shake=calm?.02:.09;$('danger').style.opacity=1;
  const b=boss.root.position,a=Math.atan2(b.x-P.x,b.z-P.z);boss.walk(0,0);boss.tor.rotation.set(.38,0,0);boss.head.rotation.set(-.35,0,.12);boss.b.position.y=0;
  boss.set(P.x+Math.sin(a)*.98,P.z+Math.cos(a)*.98,a+PI);boss.arm(0,-1.75,-.2,-.25);boss.arm(1,-1.75,.2,-.25);look=()=>headOf(boss);lookSpd=16;torch.intensity=.9;
  await tween(1.3,k=>{boss.head.rotation.z=Math.sin(k*30)*.14;boss.tor.rotation.x=.38+ease(k)*.12});
  await fade(1,.35);release();$('danger').style.opacity=0;$('fade').style.opacity=.82;
  endScreen('Elkapott',deadTip||'Csald közel magadhoz! Amikor ordít, neki fog iramodni: térj ki oldalra egy pad mögé. Utána kifullad, akkor fuss az ajtóhoz.')};
const win=async()=>{
  ui('won');clearScript();play(null);S.slam();hall.intensity=2.4;const t=B.time,p0=cam.position.clone();look=()=>V(DX,1.6,BZ+3);lookSpd=7;$('danger').style.opacity=0;
  tween(.35,k=>door.rotation.y=-1.75*k);await wait(.3);
  await tween(1.1,k=>cam.position.lerpVectors(p0,V(DX,EYE,BZ+.8),ease(k)));
  tween(.3,k=>door.rotation.y=-1.75*(1-k)).then(()=>S.slam());
  await wait(.8);await say('dani',`${playerName}! NE HAGYJ ITT!`,1.9);
  await fade(1,.9);release();$('fade').style.opacity=.8;
  let best=0;const key='sagiBest'+SET.dif;try{best=+localStorage[key]||0;if(!best||t<best)localStorage[key]=t}catch(e){}
  cs2()};

/* =====================================================================
   2. FELVONÁS: vissza Daniért, vasszekrény, Oros telefonja, töltő, kötél
   ===================================================================== */
const PT={app:16,see:.5,speed:2.6,stressMax:90,drain:.34,charge:1.1}; // app: ennyi mp-ig látszik közeledni a kamerákon
// ennyi ideig van távol Sági két látogatás közt; szorzó: könnyű, normál, rémálom
const AWAY=[.85,2/3,.5],away=ph=>Math.max(17,(ph==='rope'?rnd(30,60):rnd(60,90))*AWAY[SET.dif]);
const G={ph:'',crouch:false,hid:false,stress:0,bat:10,on:false,cam:0,plug:false,charger:false,n:0,rope:false,four:[],lootN:0,next:99,v:null,seen:0,prog:{},act:null,time:0,eye:EYE,calm:0,hk:[],dhid:false,first:false,hb:0};
const CB=[W-.47,-D+.35],CBF=[W-.6,-D+.98],DSP=[2.55,-5.45]; // vasszekrény, előtte a hely, Dani helye mellette
const HSP=[[4.12,1.12,-3.1,'a kabátoknál'],[W-.42,.44,BZ-.5,'a kukában. Bocs'],[-WL+1.28,.815,-D+.62,'a gépes asztalon'],[2.75,1,-D+.33,'a kis szekrények tetején, elöl'],[COL[0]+.5,.02,ROW(4)+.1,'a bal padsor vége felé, a padlón'],[COL[1]-.4,.02,ROW(5)-.1,'a középső padsor utolsó padja alatt'],[COL[2]-.5,.02,ROW(3),'a jobb padsor közepén, a pad alatt'],[COL[1]+.4,.02,ROW(1)+.1,'elöl középen, a második pad alatt'],[-WL+.42,.02,-4.35,'az első radiátornál'],[W-.24,LH+.03,2.6,'a szekrénysor tetején'],[XC-.9,.02,BZ-.35,'a parafatábla alatt'],[COL[1],.5,TZ-.55,'Sági székén']];
const resetP2=()=>{camAt=null;oros.root.visible=chair.visible=ropes.visible=charger.visible=plugged.visible=ropeOut.visible=ropeDesk.visible=false;hanks.forEach(h=>h.visible=false);puffs.forEach(p=>{p.t=0;p.o.visible=false});dani.root.visible=true;dani.b.rotation.set(0,0,0);Object.assign(G,{crouch:false,hid:false,on:false,v:null,act:null,eye:EYE,dhid:false});$('slats').hidden=$('stress').hidden=true};
const seatDani=()=>{dani.set(CH[0],CH[1]-.02,Math.atan2(DX-CH[0],BZ-CH[1]),.5-dani.hip);chair.rotation.y=dani.root.rotation.y;dani.legs.forEach(({l,k})=>{l.rotation.x=-1.5;k.rotation.x=1.5});dani.arm(0,.55,-.05,-.5);dani.arm(1,.55,.05,-.5);dani.b.position.y=0;dani.tor.rotation.set(0,0,0)};
const standDani=(x,z,a)=>{dani.set(x,z,a,0);dani.walk(0,0);dani.arm(0,-.2,-.08,-.35);dani.arm(1,-.2,.08,-.35)};
const walkP=async(p,pts,spd,hands=true)=>{for(const q of pts){const a=p.root.position.clone(),b=V(q[0],0,q[1]),n=Math.max(.05,a.distanceTo(b)/spd);p.root.rotation.y=p.yawTo(b);await tween(n,k=>{p.root.position.lerpVectors(a,b,k);const f=clock*(4+spd*1.6);p.walk(f,.3+spd*.12);if(hands){p.arm(0,Math.sin(f)*-.4,-.1,-.3);p.arm(1,Math.sin(f)*.4,.1,-.3)}})}p.walk(0,0);p.b.position.y=0};
const dusk=()=>{setPower(.36);lampDown();lampL.intensity=0;shards.visible=true;setEvil(false);bk.position.set(2.9,.13,-5.9);kids.forEach(k=>k.root.visible=false);rage.intensity=0};
let puffT0=0,puffN=0;
const orosStep=dt=>{const c=clock%3.6,up=c<1.4?ease(clamp(c/.4,0,1)):1-ease(clamp((c-1.4)/.5,0,1));oros.arm(0,-.35-up*.5,-.05+up*.42,-.7-up*1.5);if(!G.ow)oros.arm(1,-.75,.05,-1.05);orLed.scale.setScalar(up>.8?1.8:.8);
  if(c>1.8&&c<2.5&&(puffT0-=dt)<=0){puffT0=.07;const p=puffs[puffN++%puffs.length],h=headOf(oros),y=oros.root.rotation.y;p.t=1.8;const a=y+1.15;p.o.position.set(h.x+Math.sin(a)*.16,h.y-.08,h.z+Math.cos(a)*.16);p.v.set(Math.sin(a)*.75+rnd(-.1,.1),rnd(.1,.35),Math.cos(a)*.75+rnd(-.1,.1))}
  if(line&&line.k==='oros')oros.mouth.scale.y=.18+Math.abs(Math.sin(clock*13))*.4};
const stepPuffs=dt=>puffs.forEach(p=>{if(p.t<=0)return;p.t-=dt;p.o.visible=p.t>0;p.v.multiplyScalar(1-dt*1.3);p.o.position.addScaledVector(p.v,dt);p.o.scale.setScalar(.12+(1.8-p.t)*.34);p.o.material.opacity=clamp(p.t/1.8,0,1)*.42});

/* ---- 2. átvezető: Sági leülteti Danit ---- */
const cs2=async()=>{
  reset();cutNext=()=>startP2('untie');retry=()=>startP2('untie');dusk();ui('cut');play('dark');$('fade').style.opacity=1;hall.intensity=1.2;door.rotation.y=-.35;
  chair.visible=ropes.visible=true;seatDani();setAnger(.25);boss.root.visible=true;boss.set(-1.75,6.75,0);boss.root.rotation.y=1.75;boss.arm(0,-.9,.2,-1.5);boss.arm(1,-.9,-.2,-1.5);
  camAt=V(DX-.25,1.5,BZ-.12);look=()=>mid(headOf(dani),headOf(boss),.5).add(V(0,-.25,0));[yaw,pitch]=aim(look());zoomT=zoom=1.7;fade(0,1.2);await wait(1);
  await say('boss','Itt ülsz. És itt is maradsz.',2.2);await say('dani','Tanár úr, zsibbad a lábam.',1.8);
  zoomT=2.6;look=()=>headOf(boss).add(V(0,-.1,0));await say('boss','El kell mennem egy megbeszélésre. A tanáriba.',2.6);await say('boss','Ha visszajövök, és nem ülsz ezen a széken, írásbeli lesz. MINDENBŐL.',3.3);
  zoomT=1.3;look=()=>boss.root.position.clone().add(V(0,1.3,0));await walkBoss([[1.4,6.9]],1.8);
  await fade(1,.35);camAt=V(DX-3.7,1.45,BZ+2.35);boss.set(DX,BZ-.6,0);hall.intensity=1.5;[yaw,pitch]=aim(V(DX,1.4,BZ+.6));look=()=>boss.root.position.clone().add(V(0,1.45,0));zoomT=zoom=1.15;tween(.3,k=>door.rotation.y=-.35-1.4*k);fade(0,.35);
  await walkBoss([[DX,BZ+1.1],[DX+4,BZ+1.5]],2.1);boss.root.visible=false;tween(.5,k=>door.rotation.y=-1.75+1.4*k).then(()=>S.creak());
  look=()=>V(DX,1.2,BZ);await say('me','Elment. Most vagy soha.',1.8);await fade(1,.5);cutNext()};

/* ---- indulás egy adott ponttól (ellenőrzőpont is) ---- */
const pickFour=()=>{const a=[];while(a.length<4){const n=1+(Math.random()*LN*2|0);if(!a.includes(n)&&n!==target)a.push(n)}G.four=a.sort((x,y)=>x-y);G.lootN=pick(a);G.four.forEach(n=>{const l=lockers[n-1];l.open=l.bp.visible=l.tt.visible=false;l.g.rotation.y=0})};
const pickHanks=()=>{const p=HSP.slice();G.hk=hanks.map((h,i)=>{const[x,y,z,t]=p.splice(Math.random()*p.length|0,1)[0];h.position.set(x,y,z);h.rotation.y=rnd(0,6);h.visible=true;return{h,t,got:false}})};
const startP2=ph=>{
  const o={bat:G.bat,charger:G.charger};reset();dusk();setAnger(0);hall.intensity=.5;ui('p2');play('dark');keys.clear();fade(0,.6);retry=()=>startP2(ph);cutNext=null;
  Object.assign(G,{ph,crouch:false,hid:false,on:false,plug:false,seen:0,prog:{},act:null,v:null,calm:0,n:0,rope:false,first:ph==='untie',time:ph==='untie'?0:G.time});door.rotation.y=0;yaw=0;pitch=0;
  if(ph==='untie'){Object.assign(G,{stress:15,bat:10,charger:false,next:9e9});P.x=DX;P.z=BZ-.6;chair.visible=ropes.visible=true;seatDani();$('hint').style.bottom='';goal('Kússz oda Danihoz, és kötözd ki!');$('hint').textContent=touch?'A Kúszás gombbal lemész a padlóra.':'C: kúszás a padlón. Így a padok mögött nem látnak meg.';yaw=.9;G.crouch=true}
  else{P.x=CBF[0];P.z=CBF[1]+.3;standDani(...DSP,.9);yaw=PI*.8;phone.visible=true;$('hint').style.bottom='84px';$('stress').hidden=false;blackPhone();G.dhid=false;G.stress=ph==='charger'?25:Math.min(G.stress,40);
    if(ph==='charger'){Object.assign(G,{bat:10,charger:false,next:away('charger')});if(!G.four.length)pickFour();G.four.forEach(n=>{const l=lockers[n-1];l.locked=true;l.open=l.bp.visible=l.tt.visible=false;l.g.rotation.y=0});goalP2();$('hint').textContent=touch?'':'Bal klikk: telefon be és ki. Q, görgő vagy 1-4: kamera. Vigyázz, merül!'}
    if(ph==='rope'){Object.assign(G,{bat:Math.max(o.bat||0,5),charger:true,next:away('rope')});pickHanks();goalP2();$('hint').textContent='A telefont a projektor hosszabbítóján töltheted: bal padsor, második pad.'}}
  $('tb').hidden=!touch;wait(9).then(()=>{if(state==='p2')$('hint').textContent=''});grab()};
const goal=t=>$('goal').textContent=t;
const goalP2=()=>{if(G.ph==='charger')goal(`Keresd meg a töltőt! Törd fel: ${G.four.filter(n=>lockers[n-1].locked).join(', ')||'nincs több'}`);
  else if(G.ph==='rope')goal(G.rope?'Kész a kötél! Nyiss ki egy ablakot, és mássz ki!':G.n<4?`Zsombor zsebkendői: ${G.n} / 4`:'Megvan mind a 4! Kösd össze őket a tanári asztalon!')};

/* ---- telefon és kamerák ---- */
const CAMS=[['1. AJTÓ ELŐTT',5],['2. FOLYOSÓ',20],['3. LÉPCSŐHÁZ',40],['4. TANÁRI',60]];
const whereSagi=()=>{const v=G.v;if(!v)return[3,.5+Math.sin(clock*.3)*.3,true];if(v.s==='app'){const k=clamp(v.t/v.T*4,0,3.99);return[3-Math.floor(k),k%1,false]}return[-1,0,false]};
const drawCams=()=>{const g=sg,[n,m]=CAMS[G.cam],[si,sp,idle]=whereSagi();g.save();g.fillStyle='#0b0f0e';g.fillRect(0,0,SW,SH);
  g.save();g.beginPath();g.rect(0,96,SW,400);g.clip();g.translate(0,96);const F=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.fill()};
  F([[0,0],[360,0],[230,130],[130,130]],'#26302c');F([[0,400],[360,400],[230,250],[130,250]],'#3a453f');F([[0,0],[130,130],[130,250],[0,400]],'#4b5a52');F([[360,0],[230,130],[230,250],[360,400]],'#43514a');g.fillStyle='#1b2320';g.fillRect(130,130,100,120);
  if(G.cam===0){F([[300,60],[340,22],[340,378],[300,331]],'#2c2118');txt(g,'2. EM.',62,120,'700 20px Cabin,Arial','#b9c9bf');g.fillStyle='#d8cfa0';g.fillRect(286,150,8,16)}
  if(G.cam===1)[[20,60,340],[70,95,300]].forEach(([a,b,c])=>{F([[a,b-10],[a+28,b+16],[a+28,c-26],[a,c]],'#2a332e');F([[360-a,b-10],[332-a,b+16],[332-a,c-26],[360-a,c]],'#2a332e')});
  if(G.cam===2)for(let i=0;i<8;i++){g.fillStyle=i%2?'#5a6a61':'#49574f';g.fillRect(110-i*13,250+i*18,140+i*26,18)}
  if(G.cam===3){g.fillStyle='#59482f';g.fillRect(60,268,240,24);g.fillRect(74,292,14,90);g.fillRect(272,292,14,90);g.fillStyle='#1d2422';g.fillRect(200,226,62,42);circ(g,96,258,10,'#8a2a22')}
  if(si===G.cam){const z=idle?1.25:lerp(.55,2.3,sp),x=idle?165:lerp(180,G.cam===0?245:180+Math.sin(sp*9)*16,sp),y=idle?300:lerp(250,372,sp);g.save();g.translate(x,y+(idle?0:Math.abs(Math.sin(clock*7))*-4));g.scale(z,z);if(idle)g.rotate(Math.sin(clock*6)*.05);g.fillStyle='#0c0d0e';g.beginPath();g.ellipse(0,-62,17,30,0,0,7);g.fill();g.fillRect(-13,-40,10,40);g.fillRect(3,-40,10,40);circ(g,0,-101+(idle?Math.sin(clock*9)*5:0),11,'#c9a184');g.fillStyle='#2a1809';g.beginPath();g.ellipse(0,-94,9,9,0,0,PI);g.fill();ln(g,[[8,-108],[15,-98],[13,-84]],5,'#2a1809');if(!idle){circ(g,-4,-103,1.8,'#ff3a22');circ(g,4,-103,1.8,'#ff3a22')}g.restore();if(!idle)txt(g,'MOZGÁS!',180,48,'700 28px Cabin,Arial','#ff5a40')}
  g.fillStyle='#9fffc81a';g.fillRect(0,0,SW,400);for(let i=0;i<70;i++){g.fillStyle=`rgba(210,255,230,${Math.random()*.12})`;g.fillRect(Math.random()*SW,Math.random()*400,rnd(10,90),1.5)}g.fillStyle='#0003';for(let y=0;y<400;y+=5)g.fillRect(0,y,SW,2);g.restore();
  txt(g,'SuliKamera',16,40,'700 22px Cabin,Arial','#dfffe9','left');const b=Math.ceil(G.bat);g.strokeStyle='#dfffe9';g.lineWidth=2.5;g.strokeRect(290,22,48,22);g.fillStyle=b<=10?'#ff4a36':'#6dffa8';g.fillRect(293,25,42*Math.min(1,G.bat/100),16);txt(g,b+'%',280,40,'700 19px Cabin,Arial',b<=10?'#ff7a66':'#dfffe9','right');
  txt(g,n,16,82,'700 24px Cabin,Arial','#fff','left');if(Math.sin(clock*5)>0)circ(g,338,75,7,'#ff3a22');txt(g,`A teremtől ${m} méterre`,180,540,'700 25px Cabin,Arial','#dfffe9');
  CAMS.forEach((c,i)=>{const x=14+i*85;g.fillStyle=i===G.cam?'#dfffe9':'#26332e';g.fillRect(x,572,77,64);g.fillStyle=i===G.cam?'#0b0f0e':'#dfffe9';g.font='700 26px Cabin,Arial';g.textAlign='center';g.fillText(i+1,x+38,603);g.font='600 15px Cabin,Arial';g.fillText(c[1]+' m',x+38,625)});g.restore();scrT.needsUpdate=true};
const blackPhone=()=>{sg.fillStyle='#050607';sg.fillRect(0,0,SW,SH);if(G.bat<=0){txt(sg,'0%',180,350,'700 54px Cabin,Arial','#ff4a36');txt(sg,'Lemerült',180,400,'600 26px Cabin,Arial','#a99')}scrT.needsUpdate=true};
const hasPhone=()=>G.ph==='charger'||G.ph==='rope';
const togglePhone=()=>{if(state!=='p2'||paused||!hasPhone())return;if(G.plug){think('me','A telefon a töltőn van. Onnan nem látom a kamerákat.');return}if(!G.on&&G.bat<=0){think('me',G.charger?'Lemerült. Töltőre kell tennem.':'Lemerült. Kell az a töltő!');blackPhone();return}G.on=!G.on;S.blip(G.on?700:420);if(!G.on)blackPhone()};
const nextCam=d=>{if(state==='p2'&&G.on){G.cam=(G.cam+d+4)%4;S.blip(560)}};
const toggleCrouch=()=>{if(state==='p2'&&!G.hid)G.crouch=!G.crouch};

/* ---- Sági látogatásai ---- */
const PATR=[[DX,7.1],[.4,6.6],[.4,-4.4],[2.7,-5.3,2.2,[CB[0],CB[1]]],[.4,-5.4],[-3.3,-5.2],[-3.3,6.6,.6,[CH[0],CH[1]]],[DX,7.1]];
const SNIFF=['Hol vagytok?','Tudom, hogy itt vagytok.','Érzem a félelem szagát. Meg egy szendvicsét.','Aki előjön, az csak egyest kap.','Csend van. Túl nagy csend.'];
const callSagi=T=>{G.v={s:'app',t:0,T:T||PT.app,st:0}};
const visitStep=dt=>{const v=G.v,b=boss.root.position;v.t+=dt;
  if(v.s==='app'){const l=v.T-v.t;if(l<7){if((v.st-=dt)<=0){v.st=.52;S.step(clamp(1-l*.12,.15,.95),panOf(DX,BZ));shake=Math.max(shake,.004)}if(l<5.5&&!v.w){v.w=1;if(hasPhone()||G.ph==='hide1')think('dani',pick(['Jön! A szekrénybe!','Lépések! Bújj el!','Itt van! Gyere be!']))}}
    if(l<4.2&&G.ph!=='hide1')G.dhid=true;
    if(v.t>=v.T){v.s='in';v.i=0;v.p=0;v.t=0;v.path=Math.random()<.5||G.first?PATR:[PATR[0],PATR[6],PATR[5],PATR[4],PATR[3],[.4,-4.4],[.4,6.6],PATR[7]];boss.root.visible=true;boss.set(DX,BZ+.8,PI);setAnger(.55);hall.intensity=1.5;S.slam();shake=.05;v.d=1;G.dhid=true;v.says=1}
    return}
  door.rotation.y=lerp(door.rotation.y,v.d?-1.75:0,1-Math.exp(-9*dt));
  if(v.s==='in'){
    if(v.p>0){v.p-=dt;boss.walk(0,0);boss.root.rotation.y+=clamp(angDiff(Math.atan2(v.l[0]-b.x,v.l[1]-b.z),boss.root.rotation.y),-4*dt,4*dt);boss.head.rotation.z=Math.sin(clock*2)*.2}
    else{const w=v.path[v.i],dx=w[0]-b.x,dz=w[1]-b.z,d=Math.hypot(dx,dz);
      if(d<.12){if(w[2]&&!v['p'+v.i]){v['p'+v.i]=1;v.p=w[2];v.l=w[3];if(v.says){think('boss',G.first?'HOL VAN DANI?!':pick(SNIFF));v.says=0}}else if(++v.i>=v.path.length){v.s='out'}}
      else{const m=Math.min(d,PT.speed*dt);b.x+=dx/d*m;b.z+=dz/d*m;boss.root.rotation.y+=clamp(angDiff(Math.atan2(dx,dz),boss.root.rotation.y),-5*dt,5*dt);stride(m)}}
    if(v.i>0)v.d=0;if(v.i>=v.path.length-1)v.d=1;look1(dt)}
  else if(v.s==='out'){const dz=BZ+1.2-b.z;if(dz>.05){b.z+=Math.min(dz,PT.speed*dt);b.x=lerp(b.x,DX,.1);boss.root.rotation.y=0;stride(PT.speed*dt)}else{boss.root.visible=false;setAnger(0);v.d=0;if(!v.e){v.e=1;v.t=0;S.slam()}if(v.t>1.2){G.v=null;door.rotation.y=0;hall.intensity=.5;G.dhid=false;G.next=away(G.ph);if(G.ph==='hide1'){G.ph='exit1';G.next=9e9;G.dhid=true;goal('Tiszta a levegő. Gyere ki a szekrényből!')}}}}
  else if(v.s==='spot'){if((B.nt-=dt)<=0){B.nt=.08;B.np=nextPoint(b.x,b.z,P.x,P.z)}const a=Math.atan2(B.np[0]-b.x,B.np[1]-b.z);b.x+=Math.sin(a)*5.4*dt;b.z+=Math.cos(a)*5.4*dt;push(b,BR-.03);boss.root.rotation.y+=clamp(angDiff(a,boss.root.rotation.y),-9*dt,9*dt);boss.tor.rotation.x=.4;boss.arm(0,-1.5,-.1,-.2);boss.arm(1,-1.5,.1,-.2);stride(5.4*dt);if(Math.hypot(P.x-b.x,P.z-b.z)<.95)caught()}};
const stride=m=>{const o=B.ph;B.ph+=m*2.4;boss.walk(B.ph,.55);if(G.v.s!=='spot'){boss.arm(0,Math.sin(B.ph)*-.35,-.12,-.35);boss.arm(1,Math.sin(B.ph)*.35,.12,-.35)}if(Math.floor(o/PI)!==Math.floor(B.ph/PI)){const b=boss.root.position,d=Math.hypot(b.x-P.x,b.z-P.z);bossStep(clamp(1.1-d*.08,.25,.95));if(d<4)shake=Math.max(shake,.01)}};
const canSee=()=>{const b=boss.root.position,dx=P.x-b.x,dz=P.z-b.z,d=Math.hypot(dx,dz);if(d<1.2)return true;if(Math.abs(angDiff(Math.atan2(dx,dz),boss.root.rotation.y))>1.15)return false;return G.crouch&&G.eye<.95?d<8&&seeS(b.x,b.z,P.x,P.z,.02):true};
const look1=dt=>{if(G.hid)return;G.seen=canSee()?G.seen+dt:Math.max(0,G.seen-dt);if(G.seen>PT.see)spotted()};
const spotted=()=>{if(!G.v||G.v.s==='spot')return;G.v.s='spot';G.v.d=0;B.nt=0;setAnger(1);S.roar(1);play('chase');think('boss',pick(['MEGVAGY!','ITT VAGY!','NA MOST ÁLLJ MEG!']))};

/* ---- mit lehet csinálni ---- */
const act=(key,label,T,x,z,done,snd)=>{G.act={key,label,T,x,z,done,snd,s:0}};
const enterCab=()=>{if(G.v&&G.v.s==='spot'){think('me','Késő! Már látott!');return}G.hid=true;G.act=null;G.crouch=false;S.clank2();S.creak();yaw=PI;pitch=0;$('slats').hidden=false;if(G.ph==='hide1')goal('Maradj bent, amíg Sági kimegy!')};
const exitCab=()=>{G.hid=false;$('slats').hidden=true;P.x=CBF[0];P.z=CBF[1];S.creak();if(G.v&&G.v.s==='in'){spotted();return}if(G.ph==='exit1')cs3()};
const near=(x,z,d,a=.7)=>Math.hypot(x-P.x,z-P.z)<d&&face(x,z)<a;
const lookAt3=(o,d,a)=>{if(Math.hypot(o.x-P.x,o.z-P.z)>d)return false;const[y,p]=aim(o);return Math.abs(angDiff(y,yaw))<a&&Math.abs(p-pitch)<a*1.15};
const lockRay=()=>{const c=Math.cos(pitch),dx=-Math.sin(yaw)*c;if(dx<.05)return null;const t=(W-.44-cam.position.x)/dx,y=cam.position.y+Math.sin(pitch)*t,z=cam.position.z-Math.cos(yaw)*c*t;return t<2&&y>.03&&y<LH+.04&&z>LZ&&z<D?lockers[(y>.06+LR?0:LN)+clamp(Math.floor((z-LZ)/LW),0,LN-1)]:null};
const az=(n,u)=>(u?'A':'a')+(n==1||n==5?'z ':' ')+n+'-ös'.slice(0,0)+'.';
const quiet=()=>!G.v||G.v.s==='app';
const focus2=()=>{
  if(G.hid)return{t:'Kiszállás',f:exitCab};
  if(G.ph!=='untie'&&near(CB[0],CB[1],1.75,.75))return{t:'Bújj a szekrénybe',f:enterCab};
  if(G.ph==='untie')return near(CH[0],CH[1],1.5,.9)?{t:'Kikötözöd Danit',f:()=>act('untie','Kötözöd ki Danit…',9,P.x,P.z,freed,'rope')}:near(CB[0],CB[1],1.6)?{t:'Vasszekrény',f:()=>think('me','Ide ketten is beférünk. Szűken.')}:null;
  if(G.ph==='rope'){for(const h of G.hk)if(!h.got&&lookAt3(h.h.position,1.75,.42))return{t:'Zsebkendő felvétele',f:()=>{h.got=true;h.h.visible=false;G.n++;S.slap();goalP2();think('me',['Az első. Fúj, használt.','Kettő. Ez legalább vasalt.','Három! Mennyit tüsszög ez a Zsombor?','Megvan mind a négy! Irány a tanári asztal!'][G.n-1])}}}
  const l=lockRay();if(l){if(l.locked)return{t:`${l.n}. szekrény feltörése`,f:()=>act('l'+l.n,`Töröd fel: ${l.n}. szekrény…`,4.5,P.x,P.z,()=>{l.locked=false;S.slam();openP2(l)},'metal')};if(!l.open)return{t:`${l.n}. szekrény`,f:()=>openP2(l)};if(l.n===G.lootN&&charger.visible)return{t:'Töltő kivétele',f:()=>{if(!quiet())return;charger.visible=false;G.charger=true;cs4()}}}
  if(hasPhone()&&lookAt3(STR,1.8,.5)){if(G.plug)return{t:`Telefon levétele (${Math.floor(G.bat)}%)`,f:()=>{G.plug=false;plugged.visible=false;phone.visible=true;blackPhone();S.blip(600)}};return{t:G.charger?'Telefon töltőre':'Projektor hosszabbító',f:()=>{if(!G.charger){think('me','Itt lenne konnektor. Csak töltő nincs.');return}if(!quiet()){think('me','Amíg Sági bent van, nem merem.');return}G.plug=true;G.on=false;phone.visible=false;plugged.visible=true;S.blip(880);think('me','Tölt. Addig vakon vagyunk.')}}}
  if(G.ph==='rope'&&near(COL[1],TZ,1.6,.8)){if(G.rope)return null;return{t:G.n<4?'Tanári asztal':'Kötél összekötése',f:()=>{if(G.n<4){think('me',`Itt kötöm majd össze őket. Még ${4-G.n} kell.`);return}act('rope','Kötözöd össze a zsebkendőket…',8,P.x,P.z,()=>{G.rope=true;ropeDesk.visible=false;S.blip(900);goalP2();think('dani','Kész a kötél! Az ablakhoz!')},'rope')}}}
  if(P.x<-4&&seeCat())return CATF;
  if(P.x<-4&&Math.abs(angDiff(yaw,PI/2))<.9)return{t:G.rope?'Ablak kinyitása':'Ablak',f:()=>{if(!G.rope){think('me','Második emelet. Kötél nélkül nem megyek.');return}if(!quiet())return;act('win','Nyitod az ablakot…',3,P.x,P.z,ending,'metal')}};
  if(!G.dhid&&near(dani.root.position.x,dani.root.position.z,1.7,.7))return{t:'Dani',f:talk};
  if(near(DX,BZ,1.4))return{t:'Ajtó',f:()=>think('me','Kint Sági járkál. Az ajtón rögtön észrevenne.')};return null};
const talk=()=>{if(clock>G.calm){G.calm=clock+22;G.stress=Math.max(8,G.stress-14)}const h=G.hk.filter(h=>!h.got);
  if(G.ph==='charger')think('dani',pick([`${G.four.filter(n=>lockers[n-1].locked).join(', ')}. Valamelyik az a négy közül.`,'Lélegezz. Be, ki. Én is azt csinálom.','Nézd a kamerát, de ne sokáig!']));else if(G.rope)think('dani','Bármelyik ablak jó. Menjünk!');else if(h.length)think('dani',`Nyugi. Egyet láttam ${pick(h).t}.`);else think('dani','Az összes megvan? Kösd össze az asztalon!')};
const openP2=l=>{l.open=l.bp.visible=true;const hit=l.n===G.lootN&&G.ph==='charger';l.tt.visible=!hit&&l.n!==target;S.creak();tween(.4,k=>l.g.rotation.y=-1.85*ease(k)).then(()=>S.clank2());if(hit){charger.visible=true;charger.position.set(W-.3,l.y-LR/2+.02,l.z);think('me','A TÖLTŐ! Megvan!')}else think('me',pick(['Üres. Vagyis majdnem.','Itt nincs töltő.','Ez se az.']));goalP2()};
const UNT=[[.02,'dani','Visszajöttél? Azt hittem, már a villamoson ülsz.'],[.27,'me','Nálad van a matekházim. Muszáj volt.'],[.48,'dani','Gyorsan! Hátul van a csomó!'],[.68,'me','Ki köt ilyen csomót? Tengerész volt?'],[.86,'dani','Várj… hallod ezt?']];
const freed=()=>{ropes.visible=false;G.ph='hide1';standDani(CH[0]+.5,CH[1]+.2,PI);goal('JÖN SÁGI! Bújjatok a vasszekrénybe, elöl a sarokban!');think('dani','JÖN SÁGI! A VASSZEKRÉNYBE!');callSagi(10.5);walkP(dani,[[.4,5.2],[.4,-4.6],[3.4,-5.5]],3.6).then(()=>G.dhid=true)};
const actStep=dt=>{const a=G.act,bar=$('doorbar');if(!a){bar.hidden=true;return}
  if(Math.hypot(P.x-a.x,P.z-a.z)>.35||(G.v&&G.v.s==='spot')||G.hid){G.act=null;return}
  const o=G.prog[a.key]||0,n=o+dt/a.T;G.prog[a.key]=n;bar.hidden=false;bar.firstElementChild.textContent=a.label;bar.querySelector('i').style.width=Math.min(1,n)*100+'%';
  if((a.s-=dt)<=0){a.s=a.snd==='metal'?.7:.9;a.snd==='metal'?(S.clank2(),S.creak()):noise(.12,.12,900,'bandpass')}
  if(a.key==='untie')UNT.forEach(u=>{if(o<u[0]&&n>=u[0]){think(u[1],u[2]);if(u[0]>.8)S.step(.35,panOf(DX,BZ))}});
  if(n>=1){G.act=null;bar.hidden=true;a.done()}};

/* ---- képkockánként ---- */
const p2Step=dt=>{G.time+=dt;
  if(!G.hid)movePlayer(dt);else{yaw=PI+clamp(angDiff(yaw,PI),-.75,.75);pitch=clamp(pitch,-.35,.3)}
  G.eye=lerp(G.eye,G.crouch?.62:EYE,1-Math.exp(-8*dt));if(G.hid)cam.position.set(CB[0],1.6,CB[1]);else cam.position.set(P.x,G.eye+(calm?0:Math.sin(P.bob*2)*(G.crouch?.012:.026)),P.z);
  if(!G.v&&(G.next-=dt)<=PT.app&&hasPhone())callSagi();
  if(G.v)visitStep(dt);if(state!=='p2')return;
  dani.root.visible=!(G.dhid);
  if(!G.dhid&&hasPhone()){dani.root.rotation.y+=angDiff(dani.yawTo(P),dani.root.rotation.y)*Math.min(1,dt*4)}
  if(G.v&&G.v.s==='in'&&G.plug&&Math.hypot(boss.root.position.x+3.3,boss.root.position.z-ROW(1))<1.6){G.plug=false;plugged.visible=false;phone.visible=true;G.bat=Math.max(3,G.bat*.5);G.stress+=10;blackPhone();think('boss','Kinek a telefonja ez? Kihúzom.');}
  // telefon
  if(hasPhone()){if(G.on){G.bat-=PT.drain*dt;if(G.bat<=0){G.bat=0;G.on=false;blackPhone();think('me','Lemerült!')}else drawCams()}if(G.plug)G.bat=Math.min(100,G.bat+PT.charge*dt);
    const t=G.on?[.0,-.012,-.36,-.05]:[.17,-.235,-.42,-.55],p=phone.position,k=1-Math.exp(-11*dt);p.set(lerp(p.x,t[0],k),lerp(p.y,t[1]+Math.sin(P.bob*2)*.004,k),lerp(p.z,t[2],k));phone.rotation.set(lerp(phone.rotation.x,t[3],k),0,.02)}
  // izgulás
  if(hasPhone()){let r=-1.05;const v=G.v;if(v){if(v.s==='app')r=v.T-v.t<7?1.2:-.3;if(v.s==='in')r=G.hid?1:G.crouch?2.3:6;if(v.s==='spot')r=14}else{if(G.crouch)r-=.3;if(G.hid)r-=.5}if(G.bat<=0&&!G.plug)r+=.55;if(G.on&&(!v||v.s==='app'))r-=.5;G.stress=clamp(G.stress+r*dt,8,100);
    const e=$('stress'),c=G.stress;e.firstElementChild.textContent=`Izgulás: ${Math.round(c)}%`;const i=e.querySelector('i');i.style.width=c+'%';i.style.background=c>70?'#ff4a36':c>45?'#ffb257':'#6dffa8';$('danger').style.opacity=clamp((c-40)/60,0,.8);if((G.hb-=dt)<=0){S.beat(.08+c/130);G.hb=lerp(1.3,.36,c/100)}
    if(c>=PT.stressMax)return panicked()}
  document.body.classList.toggle('side',G.on);
  if(touch){$('bPh').hidden=!hasPhone()||G.plug;$('bCam').hidden=!G.on;$('bCr').hidden=G.hid;$('bCr').className=G.crouch?'ghost sel':'ghost';$('bPh').className=G.on?'ghost sel':'ghost'}
  actStep(dt);if(state!=='p2')return;foc=focus2();const a=$('act');a.hidden=!foc||!!G.act;if(foc){const t=(touch?'':'E: ')+foc.t;if(a.textContent!==t)a.textContent=t}};
const panicked=async()=>{ui('dead');clearScript();play(null);phone.visible=false;S.beat(1);tone(900,900,2.4,.12);$('danger').style.opacity=1;await tween(1.6,k=>{cam.rotation.z=k*.3;P.x+=0});await fade(1,.6);release();$('danger').style.opacity=0;$('fade').style.opacity=.85;endScreen('Kikészültél','Az izgulás 90% fölé ment, és nem bírta a szíved. Beszélj Danival, kússz, nézd a kamerákat, és ne maradj kint, ha Sági bent van.')};

/* ---- 3. átvezető: Oros ---- */
const cs3=async()=>{
  const four=()=>{pickFour()};four();retry=()=>startP2('charger');cutNext=()=>startP2('charger');clearScript();ui('cut');G.hid=false;G.v=null;boss.root.visible=false;P.x=CBF[0];P.z=CBF[1]+.1;G.ow=false;
  dani.root.visible=true;standDani(1.7,-5.3,PI/2);door.rotation.y=0;look=()=>headOf(dani);zoomT=1.3;lookSpd=5;dani.root.rotation.y=dani.yawTo(P);await say('dani','Elment? Szerintem elment.',1.8);
  const D0=[2.45,-2.75];oros.root.visible=true;orPhone.visible=true;oros.set(...D0,0,-1.35);oros.root.rotation.y=oros.yawTo(P);S.clank2();
  look=()=>V(D0[0],1.15,D0[1]);lookSpd=6;await say('dani','Mi volt ez?!',1.3);
  tween(1.3,k=>oros.root.position.y=lerp(-1.35,0,ease(k)));await wait(1.5);look=()=>headOf(oros).add(V(0,-.12,0));zoomT=2;
  await say('oros','Nyugi. Csak én vagyok, Oros.',2);await say('me','Te végig a pad alatt voltál?',1.8);await say('oros','Második óra óta. Itt a legjobb a net.',2.3);
  zoomT=1.5;await walkP(oros,[[3.55,-2.6],[3.5,-4.55]],1.5,false);oros.root.rotation.y=oros.yawTo(P);zoomT=1.35;
  await say('oros','Van a telefonomon egy alkalmazás. Hozzáfér a suli kameráihoz.',2.9);await say('oros','Ha jön Sági, látjátok, merre jár. Tessék.',2.4);
  G.ow=true;tween(.7,k=>oros.arm(1,lerp(-.75,-1.35,k),.05,lerp(-1.05,-.15,k)));await wait(.9);orPhone.visible=false;phone.visible=true;G.bat=10;G.cam=0;drawCams();phone.position.set(.0,-.5,-.45);phone.rotation.set(-.05,0,.02);tween(.5,k=>phone.position.y=lerp(-.5,.035,ease(k)));S.blip(700);tween(.4,k=>oros.arm(1,lerp(-1.35,-.2,k),.05,-.3));
  await say('oros','Csak egy baj van. Tíz százalékon van.',2.3);await say('me','Tíz?! És hol a töltő?',1.7);
  tween(.4,k=>phone.position.y=lerp(.035,-.5,k));look=()=>headOf(dani);zoomT=1.5;dani.root.rotation.y=dani.yawTo(P);
  await say('dani','Láttam egyet valamelyik szekrényben! De nem tudom pontosan, melyikben.',3.1);const f=G.four;await say('dani',`${az(f[0],1)}, ${az(f[1])}, ${az(f[2])} vagy ${az(f[3])} Zárva vannak, fel kell törni.`,4);
  look=()=>headOf(oros);await say('oros','Nekem ki kell mennem a mosdóba. Sok sikert!',2.4);
  look=()=>oros.root.position.clone().add(V(0,1.3,0));walkP(oros,[[3.6,-2.4],[3.6,6],[DX,7.1],[DX,BZ+1.4]],2.7,false).then(()=>oros.root.visible=false);await wait(3.6);tween(.3,k=>door.rotation.y=-1.75*k);await wait(1.5);tween(.4,k=>door.rotation.y=-1.75*(1-k)).then(()=>S.slam());
  await say('me','A mosdóba. Persze.',1.6);cutNext()};

/* ---- 4. átvezető: megvan a töltő ---- */
const cs4=async()=>{
  retry=()=>startP2('rope');cutNext=()=>startP2('rope');clearScript();ui('cut');G.v=null;G.plug=false;boss.root.visible=false;door.rotation.y=0;G.hid=false;$('danger').style.opacity=0;P.x=2.9;P.z=-5.2;dani.root.visible=true;standDani(1.2,-5.1,PI/2);look=()=>headOf(dani);[yaw,pitch]=aim(headOf(dani));zoomT=1.35;
  charger.visible=true;charger.position.set(2.35,1.36,-5.17);charger.rotation.set(.4,1,0);dani.arm(0,-2.6,-.3,-.4);dani.arm(1,-2.6,.3,-.4);S.blip(700);S.blip(900);tween(1.6,k=>{dani.b.position.y=Math.abs(Math.sin(k*9))*.12});
  await say('dani','MEGVAN A TÖLTŐ! Zseni vagy!',2);await say('me','Pszt! De igen. Megvan!',1.6);dani.b.position.y=0;dani.arm(0,-.4,-.1,-1.3);dani.arm(1,-.4,.1,-1.3);
  await say('dani','A projektor hosszabbítójába dugd. Máshol nincs áram.',2.7);await say('me','És hogy jutunk ki? Az ajtónál Sági rögtön észrevesz.',2.8);
  charger.visible=false;look=()=>V(-WL,2.2,-1.4);lookSpd=3;zoomT=1.1;await wait(1.1);await say('dani','Az ablakon. Csinálunk egy kötelet!',2.2);await say('me','Miből?',1.1);look=()=>headOf(dani);lookSpd=5;zoomT=1.5;
  await say('dani','Zsombor zsebkendőiből. Folyton náthás, és mindenhova eldug egyet.',3);await say('dani','Négy kell. A tanári asztalon összekötjük, és lemászunk.',2.7);cutNext()};

/* ---- befejezés: ki az ablakon ---- */
const ending=async()=>{
  const total=G.time,wi=WZ.reduce((a,z,i)=>Math.abs(z-P.z)<Math.abs(WZ[a]-P.z)?i:a,0),z=clamp(P.z,WZ[wi]-.7,WZ[wi]+.7);clearScript();ui('cut');cutNext=()=>finish(total);G.v=null;G.on=false;phone.visible=false;boss.root.visible=false;door.rotation.y=0;$('danger').style.opacity=0;play('free');setPower(.5);
  P.z=clamp(P.z,-6,BZ-.6);camAt=cam.position.clone();const c0=camAt.clone();lookSpd=4;look=()=>V(-WL-2,.8,z);const L=[leaves[wi*2],leaves[wi*2+1]];S.creak();tween(.9,k=>L.forEach(l=>l.g.rotation.y=-l.k*1.45*ease(k)));tween(.8,k=>camAt.lerpVectors(c0,V(-WL+1.7,EYE,z),ease(k)));await wait(1);
  ropeOut.visible=true;ropeOut.position.set(-WL-.32,1,z+.35);S.slap();tween(.9,k=>ropeOut.scale.y=Math.max(.02,ease(k)));look=()=>V(-WL-1,.3,z+.4);await wait(1.3);
  dani.root.visible=true;standDani(-WL+.5,z+.85,1.2);look=()=>headOf(dani);await say('me','Ez négy zsebkendő. Hogy ért le?',2);await say('dani','Zsombor nagy zsebkendőket hord. Megyek elöl!',2.4);
  look=()=>V(dani.root.position.x,Math.max(.5,dani.root.position.y+1.2),dani.root.position.z);{const a=dani.root.position.clone();await tween(1,k=>{dani.root.position.set(lerp(a.x,-WL-.62,k),Math.sin(k*PI*.85)*1.15,lerp(a.z,z+.35,k));dani.arm(0,-2.4,-.1,-.5);dani.arm(1,-2.4,.1,-.5)});dani.root.rotation.y=PI/2;await tween(1.9,k=>{dani.root.position.y=lerp(.5,YARD,k);dani.walk(k*22,.35)})}look=()=>V(-WL-1,.9,z+.3);standDani(-WL-2.6,z+1.4,0);dani.root.position.y=YARD;
  tween(.25,k=>door.rotation.y=-1.75*k);hall.intensity=1.8;S.slam();shake=.08;boss.root.visible=true;setAnger(1);boss.set(DX,BZ-.4,PI);look=()=>headOf(boss);lookSpd=9;zoomT=1.7;S.roar(1);await say('boss','ÁLLJATOK MEG!',1.4);
  walkBoss([[1,6.4],[-2.4,6]],5);zoomT=1;lookSpd=6;const c1=camAt.clone();look=()=>V(-WL-.6,-3,z+.35);await tween(.9,k=>camAt.set(lerp(c1.x,-WL-.95,ease(k)),EYE+Math.sin(k*PI)*.5,z));
  look=()=>V(-WL-.2,camAt.y-.9,z+.35);let st=0;await tween(4.2,k=>{camAt.y=lerp(EYE,YARD+EYE,k)+Math.abs(Math.sin(k*26))*.05;camAt.z=z+Math.sin(k*7)*.14;const n=Math.floor(k*14);if(n>st){st=n;S.slap()}});S.step(.6);shake=.05;
  boss.root.position.set(-WL+.42,0,z);boss.root.rotation.y=-PI/2;boss.tor.rotation.x=.45;boss.arm(0,-1.3,-.5,-.3);boss.arm(1,-1.9,.5,-.3);const c2=camAt.clone();tween(1.2,k=>camAt.lerpVectors(c2,V(-WL-5.2,YARD+EYE,z-.6),ease(k)));look=()=>V(-WL,1.6,z);lookSpd=3;zoomT=1.9;S.roar(.8);await wait(1.2);
  await say('boss','A HOLNAPI TÉMAZÁRÓ ÁLL!',2.3);zoomT=1.1;dani.root.rotation.y=dani.yawTo(camAt);look=()=>headOf(dani);await say('dani','Megcsináltuk! Holnap foci?',2.2);await say('me','Holnap itthon maradok.',1.8);await fade(1,1);finish(total)};


/* =====================================================================
   MÁSODIK NAP: ébresztő, suli, mosdó, töltés, kulcslyuk
   ===================================================================== */
mesh(bk.geometry,bk.material,scene,HX+2,.121,4.45).rotation.set(.4,.8,0);
const ROOMS={class:{b:[-WL,-D,W,BZ],sol:solids,l:null},bed:{b:[HX,0,HX+4.4,4.8],sol:solB,l:[[1.2,2.3,1.6],[3,2.3,3.4],[2.2,2.65,2.3]]},wc:{b:[MX,0,MX+MW,ML],sol:solM,l:[[2.2,LY-.15,2],[2.4,LY-.15,6],[2,LY,4.4]]},hall:{b:[FXO-FW,0,FXO+FW,FL],sol:solF,l:[[0,LY-.15,4],[0,LY-.15,13.5],[0,LY,8.8]]}};
const L0=[roomL[0].position.clone(),roomL[1].position.clone(),sunL.position.clone(),sunL.target.position.clone()];
let room='class',day=1;
const setRoom=n=>{room=n;const r=ROOMS[n];RM.b=r.b;RM.sol=r.sol;if(!r.l){roomL[0].position.copy(L0[0]);roomL[1].position.copy(L0[1]);sunL.position.copy(L0[2]);sunL.target.position.copy(L0[3])}else{const o={bed:HX,wc:MX,hall:FXO}[n];roomL.forEach((l,i)=>l.position.set(o+r.l[i][0],r.l[i][1],r.l[i][2]));sunL.position.set(o+r.l[2][0],r.l[2][1],r.l[2][2]);sunL.target.position.set(o+r.l[2][0]+.1,0,r.l[2][2]+.3)}sunL.shadow.needsUpdate=true;setPower(power)};
const setDay=n=>{if(day!==n){day=n;boardDay=n;boardT.redraw()}tape.visible=n===2};
const D2={st:'',fol:false,n:0,bat:87,plug:false,np:[0,0],nt:0,chat:0,busy:false};
const resetD2=()=>{phone.userData.th.visible=true;setRoom('class');setDay(1);zsombor.root.visible=false;D2.fol=D2.plug=D2.busy=false;D2.st='';lids(1);$('keyh').hidden=true;$('card').hidden=true;orPhone.visible=true;$('hint').style.bottom=''};
const lids=k=>{const l=$('lids');l.hidden=k>=1;l.style.background=k<=.01?'#0b0504':`radial-gradient(ellipse ${70+k*90}% ${k*130}% at 50% 50%,#0b050400 62%,#0b0504 100%)`};
const seatP=(p,x,z)=>{p.set(x,z,PI,.5-p.hip);p.legs.forEach(({l,k})=>{l.rotation.x=-1.5;k.rotation.x=1.5});p.arm(0,-.75,.08,-.85);p.arm(1,-.75,-.08,-.85);p.b.position.y=0;p.tor.rotation.set(0,0,0);p.head.rotation.set(0,0,0)};
const DSEAT=[COL[2]-.32,ROW(0)+.36],ZSEAT=[COL[2]+.32,ROW(0)+.36],HERE=[0,3,6,8,11,13];
const classDay=(all)=>{dusk();lampUp();lampL.intensity=.8;shards.visible=false;setPower(1);setAnger(0);boss.root.visible=false;kids.forEach((k,i)=>{k.sit();k.root.visible=all||HERE.includes(i)});zsombor.root.visible=true;seatP(zsombor,...ZSEAT)};
const cardShow=async(a,b,t=2.6)=>{const c=$('card');c.hidden=false;c.children[0].textContent=a;c.children[1].textContent=b||'';c.style.opacity=0;await tween(.6,k=>c.style.opacity=k);await wait(t);await tween(.6,k=>c.style.opacity=1-k);c.hidden=true};

/* --- az első nap vége --- */
const finish=async t=>{clearScript();play(null);ui('cut');cutNext=day2;$('fade').style.opacity=1;let b=0;try{b=+localStorage.sagiP2||0;if(!b||t<b)localStorage.sagiP2=t}catch(e){}
  const f=n=>`${Math.floor(n/60)} perc ${Math.floor(n%60)} mp`;S.slam();await cardShow('Első nap',`Kijutottatok. A második rész ideje: ${f(t)}${b&&b<=t?`, a rekordod: ${f(b)}`:', új rekord'}.`,3.4);day2()};

/* --- üzenetek a telefonon --- */
const drawChat=(ms,typing)=>{const g=sg;g.fillStyle='#e9e4d8';g.fillRect(0,0,SW,SH);g.fillStyle='#2d5f7a';g.fillRect(0,0,SW,78);circ(g,40,44,20,'#2d6fb8');g.fillStyle='#fff';g.textAlign='center';g.font='700 22px Cabin,Arial';g.fillText('D',40,52);g.textAlign='left';g.font='700 25px Cabin,Arial';g.fillText('Dani',72,46);g.font='400 16px Cabin,Arial';g.fillText(typing==='d'?'éppen ír…':'elérhető',72,67);g.textAlign='right';g.font='600 17px Cabin,Arial';g.fillText('6:45',SW-14,30);
  const L=[];ms.forEach(([w,t])=>{g.font='400 20px Cabin,Arial';const ln2=[];let c='';t.split(' ').forEach(q=>{if(g.measureText(c+' '+q).width>232){ln2.push(c);c=q}else c=c?c+' '+q:q});ln2.push(c);L.push([w,ln2])});let y=SH-86;for(let i=L.length-1;i>=0&&y>90;i--){const[w,l]=L[i],h=l.length*25+20,bw=Math.max(...l.map(t=>g.measureText(t).width))+28,x=w==='me'?SW-14-bw:14;y-=h;g.fillStyle=w==='me'?'#bfe6b0':'#fff';g.beginPath();g.moveTo(x+12,y);g.arcTo(x+bw,y,x+bw,y+h,12);g.arcTo(x+bw,y+h,x,y+h,12);g.arcTo(x,y+h,x,y,12);g.arcTo(x,y,x+bw,y,12);g.fill();g.fillStyle='#1b1d1a';g.textAlign='left';l.forEach((t,k)=>g.fillText(t,x+14,y+28+k*25));y-=9}
  g.fillStyle='#d8d2c4';g.fillRect(0,0,0,0);g.fillStyle='#fff';g.fillRect(10,SH-64,SW-20,48);g.fillStyle=typing&&typing!=='d'?'#1b1d1a':'#9a958a';g.textAlign='left';g.font='400 19px Cabin,Arial';let t=typing&&typing!=='d'?typing:'Üzenet';while(g.measureText(t).width>SW-56)t=t.slice(1);g.fillText(t+(typing&&typing!=='d'&&Math.sin(clock*9)>0?'|':''),24,SH-33);scrT.needsUpdate=true};
const chat=async list=>{const ms=[];for(const[w,t]of list){if(w==='me'){const n=t.length*.045+.3;let l=0;await tween(n,k=>{const c=Math.ceil(k*t.length);if(c!==l){l=c;if(c%2)S.blip(700)}drawChat(ms,t.slice(0,c)||' ')});await wait(.25)}else{await tween(.55+t.length*.018,()=>drawChat(ms,'d'))}ms.push([w,t]);drawChat(ms);w==='me'?tone(520,760,.12,.1):(tone(880,880,.14,.12),tone(1175,1175,.2,.1,'sine',.1));await wait(.75+t.length*.028)}};

/* --- 1. átvezető: ébresztő --- */
const day2=async()=>{
  reset();setDay(2);retry=day2;cutNext=()=>toBed();ui('cut');play(null);dusk();kids.forEach(k=>k.root.visible=false);dani.root.visible=false;setRoom('bed');setPower(.75);lids(0);$('fade').style.opacity=1;camAt=V(HX+3.8,.82,.62);yaw=PI;pitch=1.15;look=()=>V(HX+3.7,2.7,1.5);lookSpd=3;zoomT=zoom=1;
  await cardShow('Második nap','',2.2);$('fade').style.opacity=0;lids(0);
  let ring=true;(async()=>{while(ring){S.alarm();await wait(1)}})();await wait(2.6);await tween(.5,k=>lids(k*.22));await wait(.35);await tween(.3,k=>lids(.22*(1-k)));await say('me','Még öt perc…',1.4);
  await tween(.5,k=>lids(k*.4));await wait(.3);await tween(.2,k=>lids(.4*(1-k)));await wait(.7);await tween(.9,k=>lids(ease(k)));look=()=>V(HX+3.05,.5,.35);await wait(.9);ring=false;S.slap();await wait(.5);
  look=()=>V(HX+3.3,1.2,3.2);tween(1.1,k=>camAt.y=lerp(.82,1.12,ease(k)));await wait(.9);await say('me','Ez… megtörtént tegnap, ugye?',2);
  phone.visible=true;phone.userData.th.visible=false;phone.position.set(0,-.55,-.36);phone.rotation.set(-.05,0,.02);drawChat([]);tween(.6,k=>phone.position.y=lerp(-.55,.0,ease(k)));tone(880,880,.14,.12);await wait(.6);
  await chat([['d','ébren vagy?'],['d','akkor ma bemész?'],['d','mert én nem merek'],['d','egész éjjel azt álmodtam hogy szigszalagot kér tőlem'],['me','Be kell mennünk.'],['me','Előbb-utóbb úgyis találkozunk Ságival.'],['d','az utóbb nekem jobban tetszik'],['me','Meg amúgy is vissza kell adni Orosnak a telefonját.'],['d','az nálam van. jó. viszem.'],['d','de te mész be elsőnek']]);
  await wait(.8);await tween(.5,k=>phone.position.y=-.55*k);phone.visible=false;await say('me','Na jó. Fel kell kelni.',1.6);cutNext()};

/* --- irányítható részek --- */
const toD2=(st,n,x,z,y)=>{clearScript();camAt=null;phone.userData.th.visible=true;setRoom(n);P.x=x;P.z=z;yaw=y;pitch=0;keys.clear();D2.st=st;ui('d2');lids(1);phone.visible=false;$('fade').style.opacity=1;fade(0,.45);goal(GOAL[st]);grab()};
const GOAL={dress:'Menj a szekrényhez, és öltözz fel!',go:'Indulj a suliba!',dani:'Menj oda Danihoz!',wc1:'Oros a mosdóban vár. Menjetek ki a folyosóra, és keressétek meg a mosdót!',charge:'Menjetek vissza a terembe, és töltsétek fel a telefont a projektor alatt!',wait:'Várd meg, amíg 100% lesz!',wc2:'100%! Vigyétek vissza Orosnak a mosdóba!',key:'Menjetek vissza a teremhez, és nézzetek be a kulcslyukon!',wc3:'Vissza Oroshoz a mosdóba!'};
const setSt=s=>{D2.st=s;goal(GOAL[s])};
const toBed=()=>{setPower(.75);toD2('dress','bed',HX+2.7,1.7,2.4)};
const go=async(n,x,z,y,cb)=>{if(D2.busy)return;D2.busy=true;S.creak();$('act').hidden=true;await fade(1,.28);setRoom(n);P.x=x;P.z=z;yaw=y;pitch=0;setPower(1);hall.intensity=0;if(D2.fol){const f=[Math.sin(y),Math.cos(y)];standDani(x+f[0]*.15+f[1]*.55,z+f[1]*.15-f[0]*.55,y+PI);dani.root.visible=true}if(n==='wc')orosWait();else oros.root.visible=false;if(cb)cb();S.clank2();await fade(0,.3);D2.busy=false};
const toHall=from=>from==='class'?go('hall',FXO-FW+.65,FDZ,-PI/2):go('hall',FXO+FW-.65,FMZ,PI/2),toClass=()=>go('class',DX,BZ-.75,0),toWc=()=>go('wc',MDX,.75,PI);
const OP=[MX+.72,6.35];
const orosWait=()=>{oros.root.visible=true;orPhone.visible=false;G.ow=false;oros.walk(0,0);oros.set(OP[0],OP[1],1.9,0)};
const inspect=[[ 'bed',HX+.4,2.2,1.6,'Íróasztal','Nyitva maradt a házi. Tegnapelőttről.'],['bed',HX+3.8,1.2,1.7,'Ágy','Nem. Ha visszafekszem, vége.'],['bed',HX+2,4.45,1.2,'Kosárlabda','Soha többet. Vagyis ma nem.'],['bed',HX+4.4,3.5,1.5,'Poszter','TANTERV. Tegnap óta másképp nézek erre a zenekarra.'],['bed',HX+1.7,0,1.5,'Kupa','„A legjobb kispados." Büszke vagyok rá.'],
 ['wc',MX+4.4,.7,1.9,'1. fülke','Foglalt. Bentről valaki halkan szipog.'],['wc',MX+4.4,2,1.9,'2. fülke','Az ajtón: „Sági mindent lát." Megnyugtató.'],['wc',MX+4.4,3.4,1.9,'3. fülke','Nincs papír. Sosincs papír.'],['wc',MX+MW,6.2,1.7,'Piszoár','Most nem ezért jöttünk.'],['wc',MX+1.55,ML,1.5,'Mosdókagyló','Csak hideg víz jön. Mint mindig.'],['wc',MX,3.87,1.3,'2. ablak','Tejüveg. Kifelé semmi se látszik.'],['wc',MX,1.05,1.3,'3. ablak','Be van ragadva. Valaki lefestette zárva.'],
 ['hall',FXO,FL,1.6,'Tanári','Bentről dobolás hallatszik. Kétlábgépes.'],['hall',FXO+FW,4.2,1.3,'Szertár','Zárva.'],['hall',FXO-FW,13,1.3,'14. terem','Ott óra van.'],['hall',FXO-FW,8.6,1.4,'Faliújság','„Eltűnt 4 zsebkendő. Aki látta, szóljon. Zsombor."'],['hall',FXO+FW,8.6,1.4,'Faliújság','„Keresünk: táblavilágítás-szerelőt."'],['hall',FXO,0,1.6,'Ablak','Reggel van. Még el lehetne szaladni.']];
const focusD=()=>{if(D2.busy)return null;const s=D2.st,p=dani.root.position;
  if(room==='bed'){if(near(HX+1.05,4.5,1.6))return{t:s==='dress'?'Felöltözöl':'Szekrény',f:()=>s==='dress'?act('dress','Öltözöl…',3,P.x,P.z,()=>{setSt('go');S.clank2();think('me','Kész. Ha már meghalok, legalább ne pizsamában.')},'rope'):think('me','Már felöltöztem.')};if(near(HX+3.3,4.8,1.5))return{t:'Ajtó',f:()=>s==='dress'?think('me','Pizsamában? Inkább nem.'):csClass()}}
  if(room==='class'){
    if(s==='dani'&&near(p.x,p.z,1.8,.7))return{t:'Dani',f:csDani};
    if((s==='charge'||s==='wait')&&lookAt3(STR,1.9,.5)){if(!D2.plug&&D2.bat<100)return{t:'Telefon töltőre',f:()=>{D2.plug=true;plugged.visible=true;S.blip(880);setSt('wait');think('dani','Már csak pár perc. Ne nézz rá, attól lassabb.')}};if(D2.bat>=100)return{t:'Telefon levétele (100%)',f:()=>{D2.plug=false;plugged.visible=false;S.blip(900);setSt('wc2');think('dani','Száz! Vigyük, mielőtt kilencvenkilenc lesz.')}};return{t:`Tölt: ${Math.floor(D2.bat)}%`,f:()=>think('me','Türelem.')}}
    if(near(DX,BZ,1.6))return{t:'Ki a folyosóra',f:()=>s==='dani'?think('me','Előbb Dani.'):s==='wait'?think('dani','Várjuk meg a telefont!'):toHall('class')};
    if(D2.st!=='dani'&&near(p.x,p.z,1.3,.5))return{t:'Dani',f:()=>think('dani',pick(['Ma nagyon halk mindenki.','Ha bejön, én a kabátok közé ugrom.','Láttad? Szigszalaggal ragasztotta vissza a lámpát.']))};
    if(near(...ZSEAT,1.5,.5))return{t:'Zsombor',f:()=>think('zsombor',pick(['Hapci!','Négyet találtam meg. Összekötve. Egy ablakon.','Kértek zsebkendőt? Ja, nem adok.']))};
    if(near(BX,-D,1.8))return{t:'Tábla',f:()=>think('me','„Ma témazáró!" És a lámpa… szigszalaggal van felragasztva.')};
    for(const k of kids)if(k.root.visible&&near(k.root.position.x,k.root.position.z,1.25,.5))return{t:'Osztálytárs',f:()=>think('kid',['Háromezer megtekintésed van. A lámpás videó.','Te még élsz?','Sági ma reggel mosolygott. Félek.','Tanultál a témazáróra? Én se.'][Math.floor(k.seed*7)%4])};
    if(P.x<-4&&seeCat())return CATF}
  if(room==='hall'){if(near(FXO-FW,FDZ,1.6))return s==='key'?{t:'Benézel a kulcslyukon',f:csKey}:{t:'13. terem',f:()=>s==='wc3'?think('me','Oda be nem megyek.'):toClass()};
    if(near(FXO+FW,FMZ,1.6))return{t:'Mosdó',f:()=>s==='key'?think('dani','Előbb nézzük meg, bent van-e!'):toWc()}}
  if(room==='wc'){if(near(...OP,1.9,.75)&&s!=='charge'&&s!=='key'&&s!=='wait')return{t:'Oros',f:()=>s==='wc1'?csWc1():s==='wc2'?csWc2():csWc3()};if(near(...OP,1.7,.6))return{t:'Oros',f:()=>think('oros',s==='key'?'Na, menjetek, nézzétek meg!':'Száz százalék. Nem kilencvenkilenc.')};if(near(MDX,0,1.6))return{t:'Ki a folyosóra',f:()=>toHall('wc')}}
  let b=null,m=.6;inspect.forEach(([r,x,z,d,t,q])=>{if(r===room&&Math.hypot(x-P.x,z-P.z)<d&&face(x,z)<m){m=face(x,z);b={t,f:()=>think('me',q)}}});return b};
const d2Step=dt=>{if(!D2.busy)movePlayer(dt);cam.position.set(P.x,EYE+(calm?0:Math.sin(P.bob*2)*.026),P.z);
  if(D2.plug&&D2.bat<100){D2.bat=Math.min(100,D2.bat+dt*1.05);const b=Math.floor(D2.bat);goal(b<100?`Várd meg, amíg 100% lesz! Most: ${b}%`:'Kész! Vedd le a telefont a töltőről!');if(b>=100)tone(1320,1320,.3,.14)}
  if(D2.fol&&!D2.busy){const p=dani.root.position,d=Math.hypot(P.x-p.x,P.z-p.z);if(d>1.35){let t=[P.x,P.z];if(room==='class'){if((D2.nt-=dt)<=0){D2.nt=.1;D2.np=nextPoint(p.x,p.z,P.x,P.z)}t=D2.np}const a=Math.atan2(t[0]-p.x,t[1]-p.z),v=Math.min(3.4,(d-1.1)*4)*dt;p.x+=Math.sin(a)*v;p.z+=Math.cos(a)*v;push(p,.22);D2.ph=(D2.ph||0)+v*2.6;dani.root.rotation.y+=clamp(angDiff(a,dani.root.rotation.y),-9*dt,9*dt);dani.walk(D2.ph,.5);dani.arm(0,Math.sin(D2.ph)*-.4,-.1,-.3);dani.arm(1,Math.sin(D2.ph)*.4,.1,-.3)}else{dani.walk(0,0);dani.root.rotation.y+=angDiff(dani.yawTo(P),dani.root.rotation.y)*Math.min(1,dt*3)}}
  if(state!=='d2')return;actStep(dt);if(state!=='d2')return;foc=focusD();const a=$('act');a.hidden=!foc||!!G.act;if(foc){const t=(touch?'':'E: ')+foc.t;if(a.textContent!==t)a.textContent=t}};

/* --- 2. átvezető: kinyílik a terem ajtaja --- */
const csClass=async()=>{
  clearScript();ui('cut');cutNext=()=>{classDay();dani.root.visible=true;seatP(dani,...DSEAT);door.rotation.y=0;hall.intensity=0;toD2('dani','class',DX,BZ-.8,.25)};S.creak();await fade(1,.6);
  setRoom('class');classDay();dani.root.visible=true;seatP(dani,...DSEAT);hall.intensity=1.5;door.rotation.y=0;camAt=V(DX+.05,EYE,BZ+1.35);look=()=>V(DX,1.5,BZ);[yaw,pitch]=aim(V(DX,1.5,BZ));zoomT=zoom=1.15;await cardShow('Egy órával később','',1.2);fade(0,.8);await wait(1);await say('me','Jó. Csak egy átlagos nap.',1.8);
  S.creak();tween(1.1,k=>door.rotation.y=-1.75*ease(k));look=()=>V(.6,1.2,-2);lookSpd=3;await wait(.7);tween(2.2,k=>camAt.z=lerp(BZ+1.35,BZ-.8,ease(k)));kids.forEach(k=>k.look=1);await wait(1.8);
  await say('kid','Ez az! Ő törte le a lámpát!',1.7);await say('kid','Azt hittük, már nem élsz.',1.7);zoomT=2.4;look=()=>headOf(dani);dani.arm(0,-2.7,-.2,-.3);dani.root.rotation.y=.35;await say('dani','Psszt! Ide!',1.6);dani.root.rotation.y=PI;zoomT=1;kids.forEach(k=>k.look=0);tween(.5,k=>door.rotation.y=-1.75*(1-k)).then(()=>S.clank2());await wait(.5);cutNext()};

/* --- Dani odaadja a telefont, Zsombor kérdez --- */
const csDani=async()=>{clearScript();$('fade').style.opacity=0;ui('cut');const x=1.05,z=-3.85;cutNext=()=>{phone.visible=false;setAng();D2.fol=true;standDani(x+.75,z-.55,-1);toD2('wc1','class',x,z,-PI*.75);};const setAng=()=>{zsombor.root.rotation.y=PI;zsombor.head.rotation.set(0,0,0)};
  camAt=cam.position.clone();const c=camAt.clone();tween(.7,k=>camAt.lerpVectors(c,V(1.35,1.5,-4.5),ease(k)));look=()=>headOf(dani);lookSpd=5;zoomT=1.35;P.x=1.35;P.z=-4.5;await wait(.7);await say('dani','Hát tényleg bejöttél.',1.6);await say('me','Megírtam, nem?',1.3);
  dani.arm(1,-1.35,-.05,-.2);await say('dani','Itt a telefon. Egész éjjel a párnám alatt volt.',2.4);G.bat=87;G.cam=3;phone.visible=true;phone.position.set(0,-.55,-.42);phone.rotation.set(-.05,0,.02);drawCams();S.slap();dani.arm(1,-.75,-.08,-.85);await tween(.5,k=>phone.position.y=lerp(-.55,.01,ease(k)));await wait(1.1);await tween(.4,k=>phone.position.y=-.55*k);phone.visible=false;
  look=()=>headOf(zsombor);zoomT=1.6;zsombor.head.rotation.x=-.2;await say('zsombor','Figyeljetek csak.',1.4);await say('zsombor','Miért voltak összekötve a zsebkendőim?',2.4);
  look=()=>headOf(dani);dani.head.rotation.y=.5;await wait(1.6);await say('dani','…',1.3);await say('me','…',1.3);look=()=>headOf(zsombor);await say('zsombor','Az egyik kint lógott az ablakból. Nyolc méteren.',2.4);await say('me','…',1.5);dani.head.rotation.y=0;
  await say('zsombor','Jó. Nem kérdezek semmit.',1.7);zsombor.arm(1,-1.9,-.25,-1.5);noise(.35,.5,1400,'bandpass');await say('zsombor','Hapci! Egyébként mondta Oros, hogy vár titeket a mosdóban.',3);zsombor.arm(1,-.75,-.08,-.85);look=()=>headOf(dani);await say('dani','Még mindig a mosdóban van?!',1.8);cutNext()};

/* --- a mosdóban --- */
const wcScene=(next)=>{clearScript();$('fade').style.opacity=0;ui('cut');cutNext=next;setRoom('wc');setPower(1);orosWait();P.x=MX+2.2;P.z=5.55;dani.root.visible=true;standDani(MX+1.95,6.95,0);dani.root.rotation.y=dani.yawTo(oros.root.position);const c=cam.position.clone();camAt=c.clone();tween(.8,k=>camAt.lerpVectors(c,V(MX+2.35,EYE,5.3),ease(k)));look=()=>headOf(oros).add(V(0,-.1,0));lookSpd=4;zoomT=1.35;oros.root.rotation.y=oros.yawTo({x:MX+2.35,z:5.3})};
const back=st=>()=>{phone.visible=false;oros.arm(1,-.2,.05,-.3);toD2(st,'wc',MX+2.1,5.2,.9);D2.fol=true;standDani(MX+2.6,5.9,2);orosWait()};
const csWc1=async()=>{wcScene(back('charge'));await wait(.7);await say('oros','Na végre. Tegnap óta itt vagyok.',2);await say('me','Végül megszöktünk Sági elől.',1.9);look=()=>mid(headOf(dani),headOf(oros),.35);await say('dani','Az ablakon át. Zsebkendőkön.',1.9);look=()=>headOf(oros).add(V(0,-.1,0));await say('oros','Ez a legmenőbb dolog, amit ebben a mosdóban hallottam.',2.6);
  G.bat=87;drawCams();phone.visible=true;phone.position.set(.1,-.55,-.42);phone.rotation.set(-.05,0,.02);tween(.5,k=>phone.position.y=lerp(-.55,-.08,ease(k)));await say('me','És elhoztuk a telefonodat is. Tessék.',2);await wait(.4);zoomT=1.7;tween(.4,k=>phone.position.y=lerp(-.08,-.55,k)).then(()=>phone.visible=false);
  await say('oros','Nyolcvanhét százalék.',1.7);await say('oros','Ezt így nem veszem vissza.',1.8);await say('dani','Tízen adtad oda!',1.5);await say('oros','És százon kérem. Ennyi a tisztesség.',2.2);zoomT=1.3;await say('me','A teremben ott a hosszabbító, a projektor alatt.',2.2);await say('oros','Megvárlak titeket. Úgyse megyek sehova.',2.2);cutNext()};
const csWc2=async()=>{wcScene(back('key'));await wait(.7);G.bat=100;drawCams();phone.visible=true;phone.position.set(.1,-.55,-.42);phone.rotation.set(-.05,0,.02);tween(.5,k=>phone.position.y=lerp(-.55,-.04,ease(k)));await say('me','Száz százalék. Tessék.',1.7);G.ow=true;tween(.5,k=>oros.arm(1,lerp(-.75,-1.35,k),.05,lerp(-1.05,-.15,k)));await wait(.5);S.slap();await tween(.35,k=>phone.position.y=lerp(-.04,-.55,k));phone.visible=false;orPhone.visible=true;G.ow=false;
  await say('oros','Gyönyörű. Köszi, srácok.',1.7);S.bell();shake=.02;look=()=>V(MDX,3,0);lookSpd=3;zoomT=1.1;await wait(2.4);look=()=>headOf(dani);zoomT=1.4;lookSpd=5;await say('dani','Becsöngettek. Mi az első óra?',1.9);await say('me','Töri.',1.1);await wait(.5);await say('dani','A törit Sági tartja.',2);look=()=>headOf(oros).add(V(0,-.1,0));await say('oros','Lehet, hogy ma nem jött be. Nézzetek be a kulcslyukon!',2.8);cutNext()};

/* --- kulcslyuk --- */
const csKey=async()=>{clearScript();ui('cut');cutNext=()=>{$('keyh').hidden=true;boss.root.visible=false;setAnger(0);setEvil(false);kids.forEach(k=>k.look=0);dani.root.visible=true;D2.fol=true;standDani(FXO-.3,FDZ+1,-2);toD2('wc3','hall',FXO-FW+.75,FDZ,-PI/2);think('dani','MENJÜNK! VISSZA OROSHOZ!')};
  await fade(1,.4);classDay(true);setRoom('class');dani.root.visible=false;setEvil('tori');$('keyh').hidden=false;boss.root.visible=true;setAnger(0);boss.set(-1.5,-5.35,0);boss.tor.rotation.set(0,0,0);boss.head.rotation.set(0,0,0);boss.b.position.y=0;boss.walk(0,0);boss.arm(0,-1.7,-.25,-.4);boss.arm(1,0,.12,-.18);camAt=V(DX-.12,1.08,BZ-.13);look=()=>headOf(boss).add(V(0,-.2,0));[yaw,pitch]=aim(look());zoomT=zoom=2.7;fade(0,.5);await wait(1);
  await say('boss','Mohács, 1526. Írjátok: aki későn jön, az elbukik.',3);await say('dani','(Suttogva) Ott van?',1.4);await say('me','(Suttogva) Ott van.',1.4);await walkBoss([[-2.5,-5.3]],1.1);boss.root.rotation.y=.3;await say('boss','Ki hiányzik?',1.6);await say('kid',`Dani. Meg ${playerName}.`,1.8);await wait(.5);
  tween(.5,k=>boss.root.rotation.y=lerp(.3,boss.yawTo(camAt),k));zoomT=4.2;play(null);await wait(.9);await say('boss','Tudom.',1.5);setAnger(.6);kids.forEach(k=>k.look=1);zoomT=2;await walkBoss([[.4,-4.4],[.4,6.2],[DX-.1,BZ-1.25]],4.6);
  boss.root.rotation.y=boss.yawTo(camAt);boss.arm(0,-.2,-.12,-.3);boss.arm(1,-.2,.12,-.3);zoomT=1.5;lookSpd=9;look=()=>headOf(boss).add(V(0,.02,0));setAnger(1);S.scare();shake=.05;await tween(.35,k=>{boss.tor.rotation.x=.95*ease(k);boss.head.rotation.x=-.85*ease(k);boss.root.position.y=-.34*ease(k)});await wait(1);await fade(1,.12);S.slam();boss.root.position.y=0;await wait(.4);cutNext()};

/* --- utolsó átvezető: kell egy terv --- */
const csWc3=async()=>{wcScene(()=>theEnd());play('dark');await wait(.6);await say('dani','Ott van. És TUDJA, hogy itt vagyunk!',2.2);await say('oros','Mennyire tudja?',1.4);await say('me','Benézett a kulcslyukon. A másik oldalról.',2.3);zoomT=1.7;await wait(1.8);await say('oros','Akkor kell egy terv.',2);look=()=>headOf(dani);zoomT=1.6;await say('dani','Milyen terv?',1.3);look=()=>headOf(oros).add(V(0,-.08,0));zoomT=2.3;await wait(1.2);await say('oros','Egy jó terv.',2);await fade(1,1.4);theEnd()};
const theEnd=async()=>{clearScript();ui('cut');cutNext=()=>endD2();play(null);$('fade').style.opacity=1;S.slam();await cardShow('Folytatjuk…','',3.6);endD2()};
const endD2=()=>{clearScript();release();$('card').hidden=true;$('fade').style.opacity=.85;play('menu');retry=day2;endScreen('Folytatjuk…','A második nap eddig tart. Oros már gondolkodik. Ez nála eltarthat egy darabig.');$('again').textContent='Második nap elölről'};

/* ---------- fő ciklus ---------- */
const step=dt=>{
  clock+=dt;tick();
  if(state==='menu'){const a=calm?0:Math.sin(clock*.25)*.04;cam.position.set(-3.1,1.5,-1.9);yaw=menuYaw+a;pitch=.02;projM.opacity=Math.random()<.05?.3:1}
  if(state==='chase')chaseStep(dt);
  if(state==='free')freeStep(dt);if(state==='phone')phoneStep(dt);
  if(state==='chase'||state==='dead'||state==='free')cam.position.set(P.x,EYE+(calm?0:Math.sin(P.bob*2)*.026),P.z);
  if(state==='p2')p2Step(dt);if(state==='d2')d2Step(dt);if(oros.root.visible)orosStep(dt);stepPuffs(dt);
  if(state==='cut'&&camAt)cam.position.copy(camAt);else if(state==='cut')cam.position.set(P.x+Math.sin(clock*.8)*.012,EYE+Math.sin(clock*1.3)*.01,P.z);
  if(Q)stepQ(dt);stepArm();
  if(look){const[y,p]=aim(look()),k=1-Math.exp(-lookSpd*dt);yaw+=angDiff(y,yaw)*k;pitch+=(p-pitch)*k}
  zoom=lerp(zoom,state==='cut'?zoomT:1,1-Math.exp(-(state==='cut'?2.2:7)*dt));if(Math.abs(cam.zoom-zoom)>.002){cam.zoom=zoom;cam.updateProjectionMatrix()}
  shake*=Math.exp(-4.5*dt);const q=calm?0:shake/cam.zoom;cam.rotation.set(pitch+rnd(-q,q),yaw+rnd(-q,q),rnd(-q,q)*.6);
  if(state==='cut'&&B.held)poseHeld(clock);
  if(state==='cut'&&!B.held&&line)if(line.k==='zsombor')zsombor.mouth.scale.y=.18+Math.abs(Math.sin(clock*13))*.4;else if(line.k==='dani')dani.mouth.scale.y=.18+Math.abs(Math.sin(clock*13))*.4;
  if(state==='cut'&&anger<.1&&boss.root.visible)bossMouth(line&&line.k==='boss'?.16+Math.abs(Math.sin(clock*10))*.6:.16);
  if(state==='cut'||state==='phone'||state==='free'||state==='d2'){let on=false;kids.forEach(k=>{if(k.ft>0)k.ft-=dt;k.f.visible=k.ft>0;on=on||k.ft>0;if(k.pose==='sit'){if(k.look)k.head.rotation.y=lerp(k.head.rotation.y,clamp(angDiff(k.yawTo(cam.position),PI),-1.5,1.5),dt*4);else k.head.rotation.y=Math.sin(clock*.5+k.seed)*.35;k.head.rotation.x=.12+Math.sin(clock*.8+k.seed*2)*.08}else if(k.pose==='film')k.tor.rotation.y=Math.sin(clock*1.4+k.seed)*.08});if(shards.visible&&!on)lampL.intensity=0}
  if(blipN>0&&(blipT-=dt)<=0&&line){S.blip(VO[line.k][1]);blipT=.085;blipN--}
  sparks.forEach(p=>{if(p.t<=0)return;p.t-=dt;p.v.y-=8*dt;p.s.position.addScaledVector(p.v,dt);if(p.s.position.y<.02)p.v.y=Math.abs(p.v.y)*.4;p.s.visible=p.t>0});
  beam.material.opacity=.035*projM.opacity;projL.intensity=.5*projM.opacity;
  const bp=boss.root.position;rage.position.set(bp.x+Math.sin(boss.root.rotation.y)*.6,1.85,bp.z+Math.cos(boss.root.rotation.y)*.6);
  if(drone)drone.gain.value=lerp(drone.gain.value,state==='chase'?.3:state==='p2'?(G.v?.34:.14):state==='cut'?(power<.65?.32:0):state==='menu'?.05:.05,.03);
};
let menuYaw=0;
const menuScene=()=>{reset();ui('menu');play('menu');hasBall=false;lockers.forEach(l=>{l.open=l.bp.visible=l.tt.visible=false;l.g.rotation.y=0});kids.forEach(k=>k.root.visible=false);lampDown();lampL.intensity=0;shards.visible=true;setPower(.06);setEvil(true);setAnger(.6);boss.root.visible=true;boss.set(-1.7,-4.95,0);boss.root.rotation.y=boss.yawTo({x:-3.1,z:-1.9});dani.set(3.1,3,0);dani.root.visible=false;boss.head.rotation.z=.16;boss.arm(0,-.15,-.3,-.7);boss.arm(1,-.15,.3,-.7);torch.intensity=1.5;
  menuYaw=-.42+(innerWidth<700?0:.2);boss.b.rotation.x=.06};
let last=0,manual=false,ema=16,fn=0;
// ha lassú a gép vagy a telefon, magától csökkenti a felbontást, végül az árnyékot
const tune=ms=>{if(ms>250||document.hidden)return;ema+=(ms-ema)*.05;if(++fn<100)return;fn=0;if(ema>27){if(dpr>.8){dpr=Math.max(.75,dpr*.84);size()}else if(sunL.castShadow){sunL.castShadow=torch.castShadow=false}}};
const frame=t=>{if(manual)return;requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);if(last)tune(t-last);last=t;if(!paused)step(dt);R.render(scene,cam)};

$('start').addEventListener('submit',e=>{e.preventDefault();playerName=$('pname').value.trim()||'Játékos';try{localStorage.sagiName=$('pname').value.trim()}catch(_){}
  who={me:playerName,dani:'Dani',boss:'Sági tanár úr',kid:'Osztálytárs',oros:'Oros',zsombor:'Zsombor'};audio();$('pname').blur();goFull();grab();e.submitter===$('day2b')?day2():intro()});
const skip=()=>{if(paused)return;if(state==='phone'){clearScript();toFree()}else if(state==='free'){clearScript();hasBall=false;cutscene()}else if(state==='cut'){clearScript();cutNext()}};
tap($('skip'),()=>skip());
$('resume').onclick=()=>{pause(false);grab()};
$('pmenu').onclick=$('emenu').onclick=toMenu;
$('again').onclick=()=>{audio();retry()};
tap($('bPh'),()=>togglePhone());tap($('bCam'),()=>nextCam(1));tap($('bCr'),()=>toggleCrouch());tap($('bPause'),()=>pause(true));
$('opts').onclick=()=>{$('menu').hidden=true;$('settings').hidden=false;$('sback').focus()};
$('sback').onclick=()=>{$('settings').hidden=true;$('menu').hidden=false;$('opts').focus()};
$('full').onclick=()=>{try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();if(p&&p.catch)p.catch(()=>{$('full').hidden=true})}catch(e){$('full').hidden=true}};
[['sSens','sens'],['sVol','vol'],['sMus','mus'],['sDif','dif']].forEach(([id,k])=>{$(id).value=SET[k];$(id).addEventListener('input',()=>{SET[k]=+$(id).value;if(master)master.gain.value=SET.vol;if(music)music.gain.value=SET.mus;try{localStorage.sagiSet=JSON.stringify(SET)}catch(e){}})});
try{$('pname').value=localStorage.sagiName||''}catch(e){}
if(!touch)$('skip').textContent+=' (Enter)';
if(touch){$('help').textContent='Bal hüvelykujj: mozgás. Jobb hüvelykujj: nézelődés és gombok.';$('mhint').textContent='Koppints bárhova, és megszólal a zene.'}
if(!document.fullscreenEnabled)$('full').hidden=true;
try{const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);$('ios').hidden=!(ios&&self===top&&!navigator.standalone)}catch(e){}
rotCheck();
menuScene();$('go').disabled=false;$('go').textContent='Belépek a terembe';requestAnimationFrame(frame);
window.demo={step,setPower,render:()=>R.render(scene,cam),hold:()=>manual=true,P,B,boss,dani,kids,keys,CFG,SET,cam,R,nextPoint,pressE,G,D2,RM,day2,finish,go,csClass,csDani,csWc1,csWc2,csKey,csWc3,toBed,away,get room(){return room},setRoom,startP2,cs2,cs3,cs4,ending,oros,free:(x,z)=>!hits(x,z,.25),get v(){return G.v},hitAct:()=>pressE(),chase,cutscene,intro,toFree,lockers,scroll,face:(x,z)=>{yaw=Math.atan2(-(x-P.x),-(z-P.z))},get target(){return target},get hasBall(){return hasBall},get foc(){return foc&&foc.t},reset,DX,D:BZ,get Q(){return Q},view:(a,b)=>{yaw=a;if(b!==undefined)pitch=b},get state(){return state},get door(){return doorP},get clock(){return clock},get line(){return $('sub').textContent}};
};
if(!window.THREE)fail('A 3D motor nem töltődött be. Frissítsd az oldalt.');
else try{main()}catch(e){console.error(e);fail('Ez a böngésző nem tudja futtatni a 3D-t (WebGL kell hozzá).')}
}
