import * as T from './lib/three.module.min.js';
import {SVGLoader} from './lib/SVGLoader.js';
import G from './lib/trazos.js';

const $=i=>document.getElementById(i);
const C={azul:'#6bbcf5',amarillo:'#f8fd5b',morado:'#704698',trazo:'#855398',verde:'#66bd88',rosa:'#eba6dc',tinta:'#1b1230'};
// sube:1 = banda más alta para un mensaje largo
// Escenas: dur en segundos, fondo, muro (color de las letras), trazo, banda (altura de su borde), pose 1 = muro legible
const E=[
 {dur:10.5,fondo:C.azul, muro:C.amarillo,trazo:C.trazo,banda:-9,pose:0,ola:3.55},
 {dur:6.5,fondo:C.azul,  muro:C.amarillo,trazo:C.trazo,banda:-9,pose:1,ola:0},
 {dur:8.5,fondo:C.azul,  muro:C.amarillo,trazo:C.trazo,banda:-1,pose:0,ola:0,titulo:['EDGAR SILVA']},
 {dur:5.5,fondo:C.morado,muro:'#7d52a6',trazo:C.azul,banda:-9,pose:0,ola:0},
 {dur:13, fondo:C.verde, muro:C.amarillo,trazo:C.trazo,banda:-1,sube:1,pose:0,ola:0,titulo:['HOUSE EN VIVO']},
 {dur:6,  fondo:C.azul,  muro:C.amarillo,trazo:C.trazo,banda:-1,pose:0,ola:0,titulo:['EL ESTRENO']},
 {dur:9,  fondo:C.rosa,  muro:C.amarillo,trazo:C.trazo,banda:-1,pose:0,ola:0,titulo:['EL VIDEOCLIP']},
 {dur:15, fondo:C.morado,muro:'#7d52a6',trazo:C.trazo,banda:-9,pose:0,ola:0,titulo:['LO QUE GANA ELCLUB']},
 {dur:9,  fondo:C.azul,  muro:C.amarillo,trazo:C.trazo,banda:-1,pose:0,ola:0,titulo:['¿LO HACEMOS?']}];
const caps=E.map((_,i)=>$('c'+i));
$('tiempo').innerHTML=E.map(()=>'<i><b></b></i>').join('');
const marcas=[...document.querySelectorAll('#tiempo b')];
const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;

const {sin,cos,PI,min,max,pow,floor}=Math;
const cl=x=>min(1,max(0,x)),mix=(a,b,k)=>a+(b-a)*k;
const seg=(t,a,d)=>cl((t-a)/d);
const io=x=>x<.5?4*x*x*x:1-pow(2-2*x,3)/2;
const out=x=>1-pow(1-x,4);
const back=x=>x<=0?0:1+2.6*pow(x-1,3)+1.6*pow(x-1,2);
const azar=n=>{const x=sin(n*127.1+31.7)*43758.5453;return x-floor(x)};

try{await iniciar()}catch(e){console.error(e);document.body.classList.add('plano')}

async function iniciar(){
const ren=new T.WebGLRenderer({canvas:$('lienzo'),antialias:true,powerPreference:'high-performance'});
await Promise.race([Promise.all(['300','500','700'].map(w=>document.fonts.load(w+' 40px Poppins'))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
const esc=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.1,120),DIST=5/Math.tan(17.5*PI/180);

// ---------- entorno para reflejos: paneles con los colores del flyer
{const s=new T.Scene();s.background=new T.Color('#0a0d18');
 const p=(c,i,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 p('#ffffff',5,0,9,5,12,3);p(C.azul,4,-9,1,2,4,12);p(C.morado,5,9,0,3,4,12);p(C.amarillo,3,4,-8,4,12,3);p('#ffffff',2,0,2,12,14,4);p(C.verde,3,-6,-6,5,6,4);
 const g=new T.PMREMGenerator(ren);esc.environment=g.fromScene(s,.03).texture;g.dispose()}
const amb=new T.AmbientLight('#fff',.9),sol=new T.DirectionalLight('#fff',1.6);sol.position.set(-4,7,9);
const l1=new T.PointLight(C.azul,0,40,1.4),l2=new T.PointLight(C.morado,0,40,1.4);esc.add(amb,sol,l1,l2);

// ---------- geometrías desde trazos
const cargador=new SVGLoader();
const formas=d=>cargador.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`).paths.flatMap(p=>SVGLoader.createShapes(p));
const extruir=(f,prof,bis,seg=6)=>{const g=new T.ExtrudeGeometry(f,{depth:prof,bevelEnabled:bis>0,bevelThickness:bis,bevelSize:bis*.7,bevelOffset:-bis*.7,bevelSegments:3,curveSegments:seg});g.rotateX(PI);g.translate(0,0,prof/2);return g};
const caja=g=>{g.computeBoundingBox();return g.boundingBox};
// centra y lleva a alto 1
const norma=g=>{const b=caja(g),h=b.max.y-b.min.y,w=b.max.x-b.min.x;g.translate(-(b.min.x+b.max.x)/2,-(b.min.y+b.max.y)/2,0);g.scale(1/h,1/h,1/h);g.userData={w:w/h};return g};
const basico=(c,o={})=>new T.MeshBasicMaterial({color:c,...o});

// ---------- fondo a pantalla completa con olas de color
const fon=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()},w:{value:0},asp:{value:1},osc:{value:0},t:{value:0},c:{value:new T.Vector2(0,0)}},
vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
fragmentShader:`varying vec2 v;uniform vec3 a,b;uniform float w,asp,osc,t;uniform vec2 c;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=v*vec2(asp,1.);float r=length(p-c),an=atan(p.y,p.x);
 float g=n(p*26.+n(p*9.)*3.),l=length(p);
 vec3 neg=vec3(.004,.009,.012)+smoothstep(.35,1.5,l)*g*mix(vec3(.02,.16,.13),vec3(.02,.14,.3),.5+.5*sin(an+t*.5));
 neg+=vec3(.42,.74,.96)*.10*exp(-l*2.2)*(.6+.4*sin(t*2.));
 vec3 k=mix(a,neg,osc);float bor=.035*sin(an*9.+t*3.)+.02*sin(an*17.-t*4.);
 float R=w*(max(asp,1.)*1.6+1.6)-.08;
 k=mix(k,vec3(.44,.275,.596),step(r+bor,R));k=mix(k,vec3(.973,.992,.357),step(r+bor*1.2,R-.16));k=mix(k,b,step(r+bor*1.4,R-.34));
 gl_FragColor=vec4(k,1.);}`}));
fon.frustumCulled=false;fon.renderOrder=-10;esc.add(fon);
const cru=c=>{const x=new T.Color(c);return x.convertLinearToSRGB()}; // el shader escribe sRGB directo

// ---------- muro de letras TUKKS MUSIC WEEK, en las posiciones del flyer (lienzo 1271 x 1612)
const muro=new T.Group();esc.add(muro);
const mLetra=basico(C.amarillo),mCanto=basico('#cfd43a');
const gM={};for(const c in G.anton)gM[c]=norma(extruir(formas(G.anton[c].d),9,0,8)),gM[c].scale(1.16,1,1),gM[c].userData.w*=1.16;
const FL=[['T',70,480,480,11],['U',370,440,470,10],['K',660,310,500,13],['K',960,255,500,12],['S',1235,160,470,9],
 ['M',105,1010,480,8],['U',395,900,450,9],['S',655,820,450,8],['I',880,770,450,10],['C',1165,730,480,9],
 ['W',240,1420,500,9],['E',575,1330,460,8],['E',840,1260,460,9],['K',1130,1300,540,11]];
const fila=i=>i<5?0:i<10?1:2,letras=[];
const anchos=[0,1,2].map(f=>FL.filter((_,i)=>fila(i)===f).reduce((s,l)=>s+gM[l[0]].userData.w+.06,-.06));
for(let r=-2;r<=2;r++){const x=[0,0,0];FL.forEach((l,i)=>{const f=fila(i),g=gM[l[0]],m=new T.Mesh(g,[mLetra,mCanto]);
 letras.push({m,r,i,f,fx:l[1]+r*1400,fy:l[2],h:l[3],rot:l[4]*PI/180,lx:x[f]+g.userData.w/2-anchos[f]/2,n:i+r*14+40});x[f]+=g.userData.w+.06;muro.add(m)})}

// ---------- trazos de spray morado
const cinta=(pts,ancho,z)=>{const N=140,cu=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3((p[0]-635),(806-p[1]),z))),pos=[],uv=[],ix=[];
 for(let i=0;i<=N;i++){const u=i/N,p=cu.getPointAt(u),d=cu.getTangentAt(u);for(const s of[-1,1]){pos.push(p.x-d.y*s*ancho/2,p.y+d.x*s*ancho/2,z);uv.push(u,s)}if(i<N){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{k:{value:0},c:{value:new T.Color()},t:{value:0}},
 vertexShader:'varying vec2 v;uniform float t;void main(){v=uv;vec3 p=position;p.x+=sin(uv.x*9.+t*1.3)*14.;p.y+=cos(uv.x*7.+t*1.1)*14.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
 fragmentShader:'varying vec2 v;uniform float k;uniform vec3 c;void main(){float e=1.-smoothstep(.72,1.,abs(v.y));float q=1.-smoothstep(k-.025,k,v.x+.02*v.y*v.y);e*=q*smoothstep(0.,.02,v.x);gl_FragColor=vec4(c,e*.97);}'}));
 m.frustumCulled=false;return m};
const TR=[[[120,300],[30,360],[70,480],[190,580],[250,730],[190,880],[90,980]],
 [[470,190],[560,260],[470,440],[460,600],[560,700],[740,700],[860,570],[840,400],[780,270],[860,150],[990,170],[1070,320],[1170,430],[1310,450]],
 [[1400,1010],[1210,1000],[1090,1050],[1070,1140],[1160,1210]],[[1060,1300],[1180,1285],[1290,1330],[1400,1300]]];
const cintas=[];for(let r=-1;r<=1;r++)TR.forEach((p,i)=>{const m=cinta(p.map(q=>[q[0]+r*1400,q[1]]),i>2?70:115,i===1?150:130);m.userData={i,r};cintas.push(m);muro.add(m)});

// ---------- stickers del flyer
const lienzo=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const grano=(a,b)=>{const t=lienzo(256,256,(x,w,h)=>{const g=x.createRadialGradient(128,110,5,128,128,150);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,w,h);for(let i=0;i<5000;i++){x.fillStyle=i%2?'#ffffff16':'#5a000016';x.fillRect(azar(i)*w,azar(i+.5)*h,2,2)}});t.offset.set(.5,.5);t.wrapS=t.wrapT=T.MirroredRepeatWrapping;return t};
const sticker=(d,a,b,canto)=>{const g=norma(extruir(formas(d),40,0,3)),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i),p.getY(i));return()=>new T.Mesh(g,[basico('#fff',{map:grano(a,b)}),basico(canto)])};
const palma=sticker(G.trace.palm,'#f47a45','#e2342f','#a81f26'),flor=sticker(G.trace.sun,'#f58a3c','#ea4f2c','#b03018'),pua=sticker(G.trace.burst,'#8a59a8','#734a9b','#4c2c70');

// ---------- texto 3D
const gT={};const glifo=(c,prof)=>gT[c+prof]??=(()=>{const g=extruir(formas(G.pop[c].d),prof,1.6,8);g.scale(.01,.01,.01);return g})();
const palabra=(txt,frente,canto,prof=16)=>{const g=new T.Group();let x=0;g.userData={l:[]};
 for(const c of txt){if(c===' '){x+=.24;continue}const geo=glifo(c,prof),b=caja(geo),cx=(b.min.x+b.max.x)/2,w=G.pop[c].w/100-.035,m=new T.Mesh(geo.clone().translate(-cx,-.35,0),[frente,canto]);m.position.x=x+cx;m.userData.x=m.position.x;g.add(m);g.userData.l.push(m);x+=w}
 g.userData.w=x-.03;g.userData.l.forEach(m=>{m.userData.x-=x/2;m.position.x=m.userData.x});return g};
const brillo=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.28,metalness:0,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:.55,...o});
const blanco=brillo('#ffffff',{emissive:'#ffffff',emissiveIntensity:.28}),cantoM=brillo('#4b2a70'),cantoV=brillo('#2f7d52'),cantoR=brillo('#d56fc0');

// ---------- logo elclub trazado del original
const mkLogo=(canto,prof=170)=>{const g=new T.Group();g.userData={l:[]};
 formas(G.trace.logo).map(f=>extruir([f],prof,14,10)).map(q=>{const b=caja(q);return{q,x:(b.min.x+b.max.x)/2,y:(b.min.y+b.max.y)/2,a:b.min.x,z:b.max.x,s:b.min.y,n:b.max.y}}).sort((a,b)=>a.x-b.x).forEach((o,i,A)=>{
 const x0=A[0].a,x1=max(...A.map(k=>k.z)),y0=min(...A.map(k=>k.s)),y1=max(...A.map(k=>k.n)),e=1/(x1-x0);
 o.q.translate(-o.x,-o.y,0);o.q.scale(e,e,e);const m=new T.Mesh(o.q,[blanco,canto]);m.userData={x:(o.x-(x0+x1)/2)*e,y:(o.y-(y0+y1)/2)*e};m.position.set(m.userData.x,m.userData.y,0);g.add(m);g.userData.l.push(m)});return g};
const losa=(c,s)=>new T.Mesh(new T.BoxGeometry(1,1,1),[s,s,s,s,c,c].map(k=>basico(k)));

// ---------- banda morada
const banda=losa(C.morado,'#55327a');banda.position.z=-1.6;esc.add(banda);

// ---------- escenas
const gr=E.map(()=>{const g=new T.Group();esc.add(g);return g});
const tit=E.map((e,i)=>{if(!e.titulo)return null;const p=palabra(e.titulo[0],blanco,i>6?cantoR:brillo('#3d2160'));gr[i].add(p);return p});
// 0 intro
const logo=mkLogo(brillo('#ffffff',{metalness:.55,roughness:.16,envMapIntensity:1.6})),placa=losa(C.verde,'#3f8f61'),pua0=pua();
const giro=new T.Group();giro.add(logo);gr[0].add(giro,placa,pua0);
const palmas=[0,1,2,3].map(i=>{const m=palma();esc.add(m);return m}),flores=[0,1].map(()=>{const m=flor();esc.add(m);return m});
// 2 Edgar recortado, delante del muro y detrás de la banda, como en el flyer
const tEdgar=await new T.TextureLoader().loadAsync('edgar.webp');tEdgar.colorSpace=T.SRGBColorSpace;tEdgar.anisotropy=8;
const aEdgar=tEdgar.image.width/tEdgar.image.height,foto=new T.Group();
{const g=new T.PlaneGeometry(aEdgar,1);g.translate(0,-.5,0);const m=new T.Mesh(g,basico('#fff',{map:tEdgar,transparent:true,depthWrite:false})),s=new T.Mesh(g,new T.MeshBasicMaterial({map:tEdgar,color:C.morado,transparent:true,depthWrite:false}));
 // sombra plana morada con la misma silueta
 s.material.onBeforeCompile=h=>{h.fragmentShader=h.fragmentShader.replace('#include <map_fragment>','diffuseColor.a*=texture2D(map,vMapUv).a;')};s.position.z=-.03;s.renderOrder=2;m.renderOrder=3;foto.add(s,m);foto.userData.s=s}
const flor2=flor();gr[2].add(foto,flor2);
// 3 título del tema
const a1=palabra('ALTA',blanco,cantoR,30),a2=palabra('SOCIEDAD',blanco,cantoR,30),solg=flor(),grupo3=new T.Group();grupo3.add(a1,a2);gr[3].add(solg,grupo3);
// 4 micrófono
const mic=new T.Group();{const cab=new T.Mesh(new T.SphereGeometry(1,48,32),new T.MeshPhysicalMaterial({color:'#f4f0fa',metalness:.7,roughness:.32,clearcoat:.6,map:lienzo(1024,512,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.strokeStyle='#5b4a78';x.lineWidth=6;for(let i=-h;i<w+h;i+=32){x.beginPath();x.moveTo(i,0);x.lineTo(i+h,h);x.moveTo(i,0);x.lineTo(i-h,h);x.stroke()}})}));cab.position.y=1.5;
 const aro=new T.Mesh(new T.CylinderGeometry(1.04,1.04,.3,48),brillo(C.amarillo));aro.position.y=1.3;
 const cue=new T.Mesh(new T.CylinderGeometry(.86,.5,3.6,48),brillo(C.morado));cue.position.y=-.65;const c2=new T.Mesh(new T.CylinderGeometry(.9,.86,.22,48),brillo(C.rosa));c2.position.y=1.08;const bt=new T.Mesh(new T.BoxGeometry(.26,.6,.2),brillo('#ffffff'));bt.position.set(0,.1,.74);mic.add(cab,aro,cue,c2,bt)}gr[4].add(mic);
// 5 vinilo
const vin=new T.Group();{const cara=lienzo(1024,1024,(x)=>{x.translate(512,512);x.fillStyle='#120d1f';x.beginPath();x.arc(0,0,512,0,7);x.fill();for(let r=200;r<500;r+=7){x.strokeStyle=r%5?'#2b2142':'#3b2d5c';x.lineWidth=2;x.beginPath();x.arc(0,0,r,0,7);x.stroke()}
 for(const a of[-.6,2.54]){const g=x.createConicGradient(a-.3,0,0);g.addColorStop(0,'#ffffff00');g.addColorStop(.05,'#ffffff55');g.addColorStop(.1,'#ffffff00');x.fillStyle=g;x.beginPath();x.arc(0,0,500,0,7);x.arc(0,0,195,0,7,true);x.fill()}
 x.fillStyle=C.amarillo;x.beginPath();x.arc(0,0,190,0,7);x.fill();x.fillStyle='#5b3385';x.textAlign='center';x.font='700 54px Poppins,Arial';x.fillText('ALTA',0,-62);x.fillText('SOCIEDAD',0,-12);x.font='500 30px Poppins,Arial';x.fillText('Edgar Silva',0,84);x.fillStyle='#120d1f';x.beginPath();x.arc(0,28,14,0,7);x.fill()});
 const m=new T.Mesh(new T.CylinderGeometry(2.2,2.2,.12,96),[basico('#2b2142'),basico('#fff',{map:cara}),basico('#fff',{map:cara})]);m.rotation.set(PI/2,PI/2,0);const g=new T.Group();g.add(m);vin.add(g);vin.userData.g=g}
const flor5=flor();gr[5].add(flor5,vin);
// 6 claqueta
const cla=new T.Group(),palo=new T.Group();{const ray=lienzo(1024,128,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle=C.morado;for(let i=-1;i<9;i++){x.beginPath();x.moveTo(i*128,h);x.lineTo(i*128+64,h);x.lineTo(i*128+128,0);x.lineTo(i*128+64,0);x.fill()}});
 const cu=lienzo(1024,700,(x,w,h)=>{x.fillStyle=C.tinta;x.fillRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=5;for(const y of[250,475]){x.beginPath();x.moveTo(50,y);x.lineTo(974,y);x.stroke()}x.beginPath();x.moveTo(512,475);x.lineTo(512,660);x.stroke();x.fillStyle=C.amarillo;x.font='700 108px Poppins,Arial';x.fillText('Alta Sociedad',50,180);x.fillStyle='#fff';x.font='500 76px Poppins,Arial';x.fillText('Edgar Silva',50,390);x.font='700 76px Poppins,Arial';x.fillText('elclub',50,595);x.fillText('2027',560,595)});
 const o=basico('#0e0820'),k=basico('#fff',{map:ray});const cuerpo=new T.Mesh(new T.BoxGeometry(4.2,2.87,.3),[o,o,o,o,basico('#fff',{map:cu}),o]);cuerpo.position.y=-.5;const fijo=new T.Mesh(new T.BoxGeometry(4.2,.5,.34),[o,o,o,o,k,o]);fijo.position.y=1.18;
 const pm=new T.Mesh(new T.BoxGeometry(4.2,.5,.34),[o,o,o,o,k,o]);pm.position.set(2.1,.25,0);palo.position.set(-2.1,1.45,0);palo.add(pm);cla.add(cuerpo,fijo,palo)}gr[6].add(cla);
// 7 beneficios: cuatro tarjetas 3D
const BEN=[['Su fiesta en el videoclip','elclub será el escenario de un video que saldrá en todas las redes sociales.',C.verde,'#3f8f61'],
 ['Material para elclub','Les queda el video y el material de la experiencia grabada esa noche.',C.amarillo,'#bfc63a'],
 ['Un estreno exclusivo','Su público será el primero en vivir “Alta Sociedad”.',C.rosa,'#b56fa6'],
 ['Equipo propio','Edgar llega con su equipo de grabación para producir el video.',C.azul,'#3f86b8']];
const tarj=BEN.map(([a,b,c,d],i)=>{const g=new T.Group(),s=basico(d),f=basico('#fff',{map:lienzo(1200,396,(x,w,h)=>{x.fillStyle=c;x.fillRect(0,0,w,h);x.fillStyle='#2c1745';x.font='700 76px Poppins,Arial';x.fillText(a,54,112);x.font='500 57px Poppins,Arial';
  let l='',y=202;for(const p of b.split(' ')){if(x.measureText(l+p).width>w-120){x.fillText(l,54,y);l='';y+=72}l+=p+' '}x.fillText(l,54,y)})});
 const k=new T.Mesh(new T.BoxGeometry(1,.33,.05),[s,s,s,s,f,s]),st=[flor,pua,flor,palma][i]();st.position.set(.485,.15,.05);g.add(k,st);g.userData.st=st;gr[7].add(g);return g});
// 8 cierre
const logo7=mkLogo(cantoV,120),placa7=losa(C.verde,'#3f8f61'),nom=palabra('EDGAR SILVA',blanco,cantoM),placaN=losa(C.tinta,'#0b0618'),por=palabra('×',basico('#fff'),basico(C.rosa)),pua7=pua();gr[8].add(placa7,logo7,placaN,nom,por,pua7);

// ---------- medidas
let W=10,H=10,vert=true,K=1;
const medir=()=>{const w=innerWidth,h=innerHeight;ren.setPixelRatio(min(devicePixelRatio||1,1.75));ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();W=H*w/h;vert=W<9;K=(vert?max(W/1271,H/1612):H/1612*1.12)*1.06;fon.material.uniforms.asp.value=w/h};
medir();

// ---------- un cuadro: escena i, segundo t dentro de ella, reloj r
const cA=new T.Color(),cB=new T.Color();let act=0,ant=-1,t=0,reloj=0,corre=!quieto,mx=0,my=0;
const alza=e=>e.sube?(vert?1.25:.55):0;
const cascada=(p,t0,t,alto)=>p.userData.l.forEach((m,i)=>{const k=seg(t,t0+i*.045,.6),b=back(k);m.position.y=(1-b)*-alto;m.rotation.x=(1-out(k))*-2.4;m.scale.setScalar(max(.001,min(1,k*4)))});
const caber=(p,w,h)=>p.scale.setScalar(min(w/p.userData.w,h/.72));
function cuadro(i,prev,t,r){
 const e=E[i],p=prev<0?null:E[prev],viv=quieto?0:1,tr=i===0?seg(t,3.55,1.1):io(seg(t,0,.95)),z=(DIST+4)/DIST;
 // cámara
 const golpe=i===0?0:sin(PI*seg(t,0,.8)),cx=(sin(r*.45)*.7+mx*.9)*viv,cy=(cos(r*.37)*.35-my*.5)*viv;
 cam.position.set(cx,cy,DIST+golpe*1.6-(i===0?(1-out(seg(t,0,3)))*3:0));
 if(i===0){const s=(1-seg(t,3.6,.5))*(t>3.6?1:0)*.12;cam.position.x+=sin(t*70)*s;cam.position.y+=cos(t*57)*s}
 cam.lookAt(0,0,0);cam.rotation.z=golpe*.05*(i%2?1:-1);
 // fondo
 const u=fon.material.uniforms;u.osc.value=i===0?1:0;u.a.value.copy(cru(p?p.fondo:'#000'));u.b.value.copy(cru(e.fondo));u.w.value=i===0?pow(seg(t,3.55,.95),1.4):p?io(seg(t,0,1)):1;u.t.value=r;
 // muro
 const pa=p?p.pose:0,pc=p?p.muro:e.muro;
 mLetra.color.set(pc).lerp(cA.set(e.muro),tr);mCanto.color.copy(mLetra.color).multiplyScalar(.62);
 muro.position.set(0,0,-4);
 const kz=K*z,hL=min(W*.86/max(...anchos),vert?1.75:1.9),nace=i===0?t-3.6:9;
 for(const l of letras){const ps=mix(pa,e.pose,io(seg(t,.03*l.i,.8))),cen=max(0,Math.abs(l.r)*.5+Math.abs(l.i%5-2)*.05),b=back(seg(nace,cen*.4+azar(l.n)*.25,.75));
  const fx=(l.fx-635)*kz,fy=(806-l.fy)*kz,w=viv*(1-ps*.5),lej=l.r===0?1:1-ps;
  const giroL=i===0?(1-out(seg(nace,0,1.1)))*4*(azar(l.n)-.5):PI*2*io(seg(t,.02*(l.n%14),.95))*(viv);
  l.m.visible=b>.001&&lej>.01;
  l.m.position.set(mix(fx,l.lx*hL*z,ps)*b+sin(r*.8+l.n)*.07*w,mix(fy,(1.35+(1-l.f)*1.07*hL)*z+sin(r*1.6-l.i*.5)*.06*viv,ps)*b+cos(r*.7+l.n*1.7)*.07*w,sin(r*.6+l.n*2.1)*.3*w+(1-b)*3);
  l.m.rotation.set(sin(r*.9+l.n)*.1*w,giroL+sin(r*.55+l.n*1.3)*.2*w,mix(l.rot,0,ps)+sin(r*.5+l.n)*.025*w);
  l.m.scale.setScalar(max(.001,mix(l.h*kz*.94,hL*z,ps)*b*lej))}
 for(const c of cintas){const k=i===0?io(seg(t,3.9+c.userData.i*.2,1.5)):io(seg(t,.35+c.userData.i*.12,1.4)),q=c.material.uniforms;c.scale.set(kz,kz,kz*.6);q.k.value=k*1.05*(e.pose?0:1);q.c.value.copy(cru(e.trazo));q.t.value=r*viv;c.visible=!e.pose&&k>0}
 // banda
 const ya=p?p.banda+alza(p):-9,yb=mix(ya,e.banda+alza(e),back(seg(t,.15,.7)));banda.visible=yb>-6;banda.scale.set(W*2.4,8,.5);banda.position.y=yb*(DIST+1.35)/DIST-4;
 // palmas y flores: en las esquinas como en el video del evento
 const pz=i===0?back(seg(t,4.2,.8)):1,pal=[[-1,-1,.9],[1,-1,-.35],[1,1,2.6],[-1,1,3.7]];
 palmas.forEach((m,j)=>{const on=(i===0&&j<3?1:i===1||i===3?1:0),of=(prev===0&&j<3||prev===1||prev===3)?1:0,k=(i===0?on*back(seg(t,4.1+j*.12,.8)):mix(of,on,io(seg(t,.1+j*.06,.7)))),q=pal[j],s=vert?2.5:3.3,bj=i===1||i===3?1:1;
  m.visible=k>.01;m.position.set(q[0]*(W/2-.25+(1-k)*3),q[1]*(4.1*bj+(1-k)*2),1.2);m.rotation.set(0,sin(r*.8+j)*.35*viv,q[2]*.35+sin(r*1.1+j*2)*.09*viv);m.scale.setScalar(s)});
 flores.forEach((m,j)=>{const on=i===1||i===4||(j&&(i===6||i===8))?1:0,k=back(seg(t,.6+j*.15,.7))*on;m.visible=k>.01;m.position.set((j?1:-1)*(W/2-.55),i===1?(j?-1.6:4.0):(j?3.7:.4),.8);m.rotation.set(0,0,r*(j?-.5:.6)*viv);m.scale.setScalar(max(.001,k*(vert?1.35:2)))});
 // luces del intro
 const li=i===0?1-seg(t,3.5,.6):0;amb.intensity=mix(.9,.05,li);sol.intensity=mix(1.6,.15,li);l1.intensity=li*260;l2.intensity=li*320;l1.position.set(mix(-9,9,seg(t,.8,2.4)),3,5);l2.position.set(mix(9,-9,seg(t,.8,2.4)),-3,5);
 blanco.emissiveIntensity=mix(.28,.02,li);
 // grupos: el que sale y el que entra
 gr.forEach((g,j)=>{const sale=j===prev&&t<.55,entra=j===i;g.visible=sale||entra;g.position.set(0,0,0);g.rotation.set(0,0,0);g.scale.setScalar(1);
  if(sale){const k=pow(seg(t,0,.55),2);g.position.set(-k*(W+4),k*1.5,k*4);g.rotation.set(0,k*1.6,k*.3)}
  if(entra)pintar(j,t,r,viv);else if(sale)pintar(j,E[j].dur,r,viv)});
 // textos
 caps.forEach((c,j)=>{if(!c)return;const d=j===0?4.7:1.05,k=j===i?out(seg(t,d,.6)):0;c.style.visibility=k>0?'visible':'hidden';c.style.opacity=k;c.style.transform=`translate3d(${j===0?(1-k)*-100:0}%,${j===0?0:(1-k)*40}px,0)`});
 {const k=i===0?back(seg(t,5.7,.7)):0;$('para').style.transform=`scale(${max(0,k)}) rotate(${(1-k)*-8}deg)`}
 marcas.forEach((m,j)=>m.style.transform=`scaleX(${j<i?1:j>i?0:cl(t/e.dur)})`);
 ren.render(esc,cam)}
function pintar(j,t,r,viv){
 const sw=viv*sin(r*.9);
 if(tit[j]){caber(tit[j],W*.84,vert?1.05:1.35);tit[j].position.set(0,-1.95+alza(E[j]),.2);tit[j].rotation.y=sw*.12;cascada(tit[j],.45,t,1.6)}
 if(j===0){const a=min(W*.8,8);
  logo.userData.l.forEach((m,i)=>{const k=out(seg(t,.25+i*.2,1.15)),q=1-k,s=i%2?1:-1;m.position.set(m.userData.x+q*s*.9,m.userData.y+q*(azar(i+3)-.5)*2.4,q*(DIST*1.15)/a);m.rotation.set(q*5*s,q*4,q*3*s);m.visible=t>.25+i*.2});
  const v=io(seg(t,3.05,1.15)),ap=sin(PI*seg(t,3.0,.55));
  const ag=a*mix(vert?1.14:1.25,1,v);giro.scale.set(ag*(1-ap*.12),ag*(1-ap*.12),a*mix(1.5,.75,v));giro.position.set(0,mix(0,.35,v),mix(0,.7,v));
  giro.rotation.set(mix(.42,.2,seg(t,.3,2.75))*(1-v)+cos(r*.8)*.05*viv,mix(-1.05,-.42,seg(t,.3,2.75))*(1-v)+v*PI*2+sw*.16,0);
  const b=back(seg(t,3.95,.6));placa.visible=b>.01;placa.scale.set(max(.001,(a+1)*b),a*.27+.75,.35);placa.position.set(0,.35,-.35);placa.rotation.set(cos(r*.8)*.04*viv,sw*.12,0);
  const c=back(seg(t,4.3,.7));pua0.visible=c>.01;pua0.scale.setScalar(max(.001,c*min(1.5,a*.32)));pua0.position.set(-a/2-.15,a*.135+.75,.5);pua0.rotation.z=r*.5*viv}
 if(j===2){const k=out(seg(t,.25,1)),al=vert?8:7.6;foto.scale.setScalar(al);foto.position.set((1-k)*-(W/2+3),(vert?4.3:4.75)-(1-back(seg(t,.25,.9)))*1.5,-1.9);foto.rotation.set(0,(1-k)*1.2+viv*sin(r*.7)*.1,(1-k)*.25);
  foto.userData.s.position.x=-.045*out(seg(t,.9,.6));
  const e=back(seg(t,1,.6));flor2.scale.setScalar(max(.001,e*1.5));flor2.position.set(vert?1.4:1.9,-.6,1);flor2.rotation.z=r*.6*viv}
 if(j===3){const an=min(W*.8,9);a1.scale.setScalar(min(an/a1.userData.w*.72,2.6));a2.scale.setScalar(min(an/a2.userData.w,2.6));const h1=a1.scale.x,h2=a2.scale.x;a1.position.y=h1*.42+.12;a2.position.y=-h2*.42-.12;cascada(a1,.35,t,1.4);cascada(a2,.55,t,1.4);
  grupo3.position.set(0,0,1.2);grupo3.rotation.set(viv*cos(r*.7)*.12,viv*sin(r*.6)*.32,0);
  const k=back(seg(t,.25,.9));solg.scale.setScalar(max(.001,k*min(W*1.15,7.6)));solg.position.set(0,.1,-1.2);solg.rotation.z=r*.3*viv}
 if(j===4){const k=out(seg(t,.3,1));mic.scale.setScalar(vert?.74:.92);mic.position.set(0,mix(9,vert?2.35:2.05,back(seg(t,.3,.85))),.3);mic.rotation.set(.22,(1-k)*9+r*.9*viv,-.42+viv*sin(r*1.3)*.12)}
 if(j===5){const k=back(seg(t,.3,.9)),e=min(1.02,W*.84/4.4);vin.scale.setScalar(max(.001,k*e));vin.position.set(0,1.75,.4);vin.rotation.set(-.3+viv*cos(r*.8)*.1,(1-out(seg(t,.3,1.3)))*7+viv*sin(r*.7)*.38,0);vin.userData.g.rotation.z=viv*-r*1.1;
  flor5.visible=true;flor5.scale.setScalar(max(.001,k*min(6.2,W*1.2)));flor5.position.set(0,1.75,-.9);flor5.rotation.z=r*.25*viv}
 if(j===6){const e=min(.95,W*.78/4.2);cla.scale.setScalar(e*max(.001,back(seg(t,.3,.7))));cla.position.set(0,vert?1.15:1.2,.3);cla.rotation.set(.06,(1-out(seg(t,.3,1.1)))*-5+viv*sin(r*.8)*.3,-.05);
  const q=(t%2.6),ab=t<1.2?.42:q<.14?.42*(1-q/.14):.42*io(seg(q,.7,.8));palo.rotation.z=ab}
 if(j===7){const w=vert?W*.86:min(W*.44,8.4),h=w*.33,sep=vert?.16:.28,y0=vert?2.55:2.35;tit[7].position.set(0,vert?3.15:3.05,.4);if(!vert)tit[7].scale.setScalar(min(tit[7].scale.x,1.05));
  tarj.forEach((g,n)=>{const a=.7+n*.55,k=out(seg(t,a,.9)),b=back(seg(t,a,.75)),c=vert?0:n%2,f=vert?n:floor(n/2);g.visible=k>.01;g.scale.setScalar(w);g.position.set((vert?0:(c?1:-1)*(w+sep)/2)+(1-k)*(n%2?W:-W),y0-h/2-f*(h+sep)+viv*sin(r*1.1+n)*.035,.2+(1-k)*5);g.rotation.set(viv*cos(r*.8+n)*.035,(1-k)*(n%2?-4:4)+viv*sin(r*.7+n*.9)*.07,(1-b)*.3);
   const e=back(seg(t,a+.5,.5));g.userData.st.scale.setScalar(max(.001,e*.17));g.userData.st.rotation.z=n===3?viv*sin(r)*.1:r*.5*viv})}
 if(j===8){const a=min(W*.72,5.6),h=a*.27+.6,k=back(seg(t,.3,.7)),k2=back(seg(t,.65,.7));logo7.scale.set(a*max(k,.001),a*max(k,.001),a*.8);logo7.position.set(0,2.75,.6);placa7.scale.set(max(.001,(a+.8)*k),h,.35);placa7.position.set(0,2.75,-.3);logo7.rotation.y=placa7.rotation.y=(1-out(seg(t,.3,1.2)))*4+sw*.14;
  const y=2.75-h/2-1.15;por.scale.setScalar(.95);por.position.set(0,2.75-h/2-.31,1);por.userData.l[0].scale.setScalar(max(.001,k2));caber(nom,a,.62);nom.position.set(0,y,.6);cascada(nom,.8,t,.8);placaN.scale.set(max(.001,(a+.8)*k2),1,.35);placaN.position.set(0,y,-.2);placaN.rotation.y=nom.rotation.y=-sw*.1;
  pua7.scale.setScalar(max(.001,back(seg(t,1,.6))*1.15));pua7.position.set(-a/2-.2,2.75+h/2,.7);pua7.rotation.z=r*.5*viv}
}

// ---------- reproducción
const ir=i=>{if(i<0)i=0;if(i>=E.length)return;ant=i===act?-1:act;act=i;t=quieto?E[i].dur:0;if(i===0)ant=-1;if(quieto)pide()};
const icono=()=>{$('pausa').setAttribute('aria-label',corre?'Pausar':'Reproducir');$('pausa').querySelector('path').setAttribute('d',corre?'M1 0h3v10H1zM6 0h3v10H6z':'M2 0v10l7-5z')};
const pausa=()=>{corre=!corre;icono();if(corre&&quieto&&act<E.length-1)ir(act+1)};
$('zona').onclick=e=>ir(act+(e.clientX<innerWidth*.3?-1:1));
$('atras').onclick=()=>ir(act-1);$('sigue').onclick=()=>ir(act+1);$('pausa').onclick=pausa;$('otra').onclick=()=>{corre=!quieto;icono();ir(0)};
addEventListener('keydown',e=>{if(e.key==='ArrowRight')ir(act+1);else if(e.key==='ArrowLeft')ir(act-1);else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();pausa()}});
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1});
let rueda=0;addEventListener('wheel',e=>{const n=performance.now();if(n-rueda<900||Math.abs(e.deltaY)<12)return;rueda=n;ir(act+(e.deltaY>0?1:-1))},{passive:true});
addEventListener('resize',()=>{medir();if(quieto)pide()});
const pide=()=>requestAnimationFrame(()=>cuadro(act,ant,t,reloj));
icono();
if(quieto)ir(0);
let ult=0,vivo=true;
const bucle=n=>{if(!vivo)return;requestAnimationFrame(bucle);const d=min(.1,(n-ult)/1000);ult=n;if(quieto)return;
 // en pausa el decorado sigue vivo, solo se detiene el avance (una vez asentada la escena)
 const fin=E[act].dur;reloj+=d;if(corre||t<fin-1.5)t+=d;if(t>=fin){if(act<E.length-1)ir(act+1);else t=fin}
 cuadro(act,ant,t,reloj)};
requestAnimationFrame(bucle);
window.pelicula={ver(i,s,prev=i-1){vivo=false;cuadro(i,prev,s,s+i*7)}}; // para revisar un cuadro concreto
}
