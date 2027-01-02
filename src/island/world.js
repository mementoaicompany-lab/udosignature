/* The miniature of Udo. Distances and elevations are theatrical, not navigational.
   npm ci && npm run build in this directory. Three.js MIT. */
import * as T from 'three';
import {trimShop,jetty,meadow} from './village.js';
import {seaAtlas,seaCode} from './strait.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createFami} from './fami.js';
import {createRider} from './rider.js';
import {createDolphin} from './dolphin.js';
const PI=Math.PI, TAU=PI*2, {sin,cos,pow,abs}=Math, mix=T.MathUtils.lerp, V=T.Vector3;
const stops=[[-8.74,.59],[-2.9,2.78],[3.8,1.59],[9.9,.1]];
const colors=['#ec5186','#fa962f','#eb5735','#3874dc'];
let seed=8192;
function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const white='#fff9ed',blue='#175197',ink='#183955',leaf='#65b943',sand='#ffdfa0',sun='#ffb42b',red='#ef5942',pink='#fe72ab',mint='#32ccac';
function diorama(canvas,redraw){
const gl=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=true;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.12,250);
scene.fog=new T.FogExp2(0xbce8fa,.009);
const light=new T.DirectionalLight(0xfff0db,2.18);
light.position.set(-18,32,16);light.castShadow=true;
Object.assign(light.shadow.camera,{left:-20,right:20,bottom:-17,top:17,near:2,far:82});
light.shadow.mapSize.setScalar(1536);light.shadow.normalBias=.021;light.shadow.bias=-.00031;light.shadow.radius=3;
scene.add(light, new T.HemisphereLight(0xf6fbff,0xffe2cc,1.67));
const bounce=new T.DirectionalLight(0xcceeff,.54);bounce.position.set(4,8,-10);scene.add(bounce);
let fixed=new T.Group();scene.add(fixed);
const materials=new Map(),geos=new Map();
function mat(c){
 if(typeof c!=='string')return c;
 if(!materials.has(c)) materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));
 return materials.get(c)
}
const geo=(k,fn)=>{if(!geos.has(k))geos.set(k,fn());return geos.get(k)};
function group(g,x=0,y=0,z=0,scale=1,rot=0){let a=new T.Group();a.position.set(x,y,z);a.scale.setScalar(scale);a.rotation.y=rot;g.add(a);return a}
function put(g,shape,c,x,y,z,w=1,h=1,d=1){
 const o=new T.Mesh(shape,mat(c));o.position.set(x,y,z);o.scale.set(w,h,d);
 o.castShadow=o.receiveShadow=true;g.add(o);return o
}
function box(g,x,y,z,w,h,d,c,r=0){
 if(!r)return put(g,geo('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d);
 return put(g,geo([w,h,d,r].join(':'),()=>new RoundedBoxGeometry(w,h,d,1,r)),c,x,y,z)
}
function ball(g,x,y,z,r,h,d,c,s=1){
 return put(g,geo('ball'+s,()=>s===0?new T.IcosahedronGeometry(1,0):new T.DodecahedronGeometry(1,s)),c,x,y,z,r,h,d)
}
function cyl(g,x,y,z,r,h,c,top=r,n=12){return put(g,geo('c'+[top/r,n],()=>new T.CylinderGeometry(top/r,1,1,n)),c,x,y,z,r,h,r)}
function bar(g,a,b,r,c,n=8){
 let from=new V(...a),to=new V(...b),v=to.clone().sub(from);
 let ob=cyl(g,...from.lerp(to,.5).toArray(),r,v.length(),c,r,n);ob.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return ob
}
function torus(g,x,y,z,r,t,c,flat=false){
 let o=put(g,geo('tor'+r+','+t,()=>new T.TorusGeometry(r,t,7,24)),c,x,y,z);if(flat)o.rotation.x=PI/2;return o
}
const aspect={value:1},time={value:0},evening={value:0},distant={value:0},height={value:1},horizon={value:.31};
const currents=seaAtlas(),hull={value:new T.Vector4()},wakeForce={value:0};
const skyReady={value:0},panorama={value:null};
const skyField={clock:time,skyMap:panorama,cloudsReady:skyReady,eve:evening,resH:height,ratio:aspect,limit:horizon};
const skyCode=`
 uniform float eve,resH,limit,ratio,clock,cloudsReady;
 uniform sampler2D skyMap;
 float offsetX(){
   return gl_FragCoord.x/resH-ratio*mix(.806,.89,smoothstep(.77,1.5,ratio));
 }
 vec3 atmosphere(float sy){
   float l=smoothstep(0.,limit+.03,sy);
   vec3 noon=mix(vec3(.038,.376,.917),vec3(.686,.923,.979),l);
   vec3 dusk=mix(vec3(.277,.263,.887),vec3(.98,.37,.43),smoothstep(-.05,.74,l));
   dusk=mix(dusk,vec3(1.,.695,.278),smoothstep(.58,1.,l));
   float r=length(vec2(offsetX(),sy-limit+.058));
   float radius=.05*clamp(ratio,.69,1.);
   dusk+=vec3(.42,.235,.08)*exp(-r*10.);
   dusk=mix(dusk,vec3(1.,.94,.69),1.-smoothstep(radius-.001,radius+.001,r));
   // Cover a 2.33:1 sky with a gentle lateral drift. Maintain the cloud
   // proportions on a phone and soften them in the haze at the horizon.
   float ar=ratio/(limit*2.332);
   vec2 fit=vec2(min(1.,ar),min(1.,1./ar));
   vec2 uv=vec2(gl_FragCoord.x/(resH*ratio),sy/limit);
   uv=vec2(.5,.675)+vec2(.924,.89)*fit*(uv-vec2(.5,.62));
   uv.x+=.026*sin(.046*clock)+.125*(1.-fit.x);
   vec3 photo=texture2D(skyMap,vec2(uv.x,1.-uv.y)).rgb;
   float vapor=smoothstep(.02,.28,photo.r-.62*photo.g)*(1.-smoothstep(.76,1.,uv.y));
   vec3 daylight=mix(noon,photo*vec3(.74,.94,1.21),.43)+vapor*vec3(.36,.18,.066);
   vec3 sundown=dusk+vapor*vec3(.39,.238,.167)*(1.-smoothstep(.79,1.,l));
   float blend=cloudsReady*(1.-smoothstep(.79,1.04,sy/limit));
   return mix(mix(noon,dusk,eve),mix(daylight,sundown,eve),blend);
 }`;
let sky=put(scene,new T.SphereGeometry(164,32,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:skyField,
 vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:skyCode+`void main(){
 gl_FragColor=vec4(atmosphere(1.-gl_FragCoord.y/resH),1.);
 #include <colorspace_fragment>
 }`
}),0,0,0);sky.castShadow=sky.receiveShadow=false;
const water=put(scene,new T.PlaneGeometry(610,610),new T.ShaderMaterial({
 uniforms:{...skyField,
   field:{value:currents},hull,speed:wakeForce},
 vertexShader:'varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
 fragmentShader:skyCode+seaCode
}),0,0,0);water.rotation.x=-PI/2;water.castShadow=water.receiveShadow=false;
// Draw the opaque island first. Depth rejection then spares the hidden ocean
// and sky fragments their full shader work, especially in close-ups.
water.renderOrder=5;sky.renderOrder=6;
// A continuous shore with stepped sandbars, cliff, turf and two-tone path.
function coast(a){return 1+.046*sin(a*5+.1)+.027*cos(7*a)+.021*sin(12*a+2)}
function land(a,r,y){let k=r*coast(a);return [16*k*cos(a),y,9.35*k*sin(a)]}
function road(a,r=1){return [13.65*r*cos(a),.858,7.6*r*sin(a)+.1]}
function ribbon(g,f,from,to,c,n=128,start=0,end=TAU){
 let verts=[],ix=[];for(let i=0;i<=n;i++){let a=start+(end-start)*i/n;verts.push(...f(a,...from),...f(a,...to));let j=2*i;if(i)ix.push(j-2,j,j-1,j-1,j,j+1)}
 let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(verts,3));ge.setIndex(ix);ge.computeVertexNormals();
 const o=put(g,ge,c,0,0,0);o.material.side=T.DoubleSide;return o
}
const turf=meadow(ribbon(fixed,land,[.001,.82],[.968,.82],'#a2d957'),stops,currents);
ribbon(fixed,land,[.966,.82],[.995,.39],'#6aae51');
ribbon(fixed,land,[.99,.4],[1.065,.04],'#ffe6ac');
// The thin strip of wet sand sits behind the water shader's breaking foam.
ribbon(fixed,land,[1.064,.04],[1.076,-.014],'#ecd19a').castShadow=false;
const rf=(a,r,y)=>[road(a,r)[0],y,road(a,r)[2]];
ribbon(fixed,rf,[.90,.836],[1.11,.836],'#fff1cd');
ribbon(fixed,rf,[.925,.846],[1.085,.846],'#a8afaf');
for(let i=0;i<96;i++)ribbon(fixed,rf,[.995,.855],[1.005,.855],white,2,i*TAU/96,(i+.54)*TAU/96);
const canopy=geo('crown',()=>new T.SphereGeometry(1,8,6));
function bush(g,x,y,z,s){for(let i=0;i<3;i++)put(g,canopy,['#439533','#7bb830','#38a55d'][i],x+s*(i-1)*.44,y+.23*s,z+rand()*.28,s*.49,(.34+rand()*.31)*s,s*.49)}
function tree(g,x,y,z,s){
 cyl(g,x,y+.53*s,z,.09*s,1.05*s,'#995b39',.055*s,6);
 let h=rand()*.6+.56;
 const c=['#4eaf48','#75c145','#158862','#99c93d','#47ad72'][Math.floor(rand()*5)];
 put(g,canopy,c,x,y+(1+h*.32)*s,z,.52*s,h*s,.52*s);
 put(g,canopy,c,x+.29*s,y+(1-h*.07)*s,z+.23*s,.29*s,h*.58*s,.32*s);
 put(g,canopy,c,x-.27*s,y+(1+h*.19)*s,z+.2*s,.32*s,h*.61*s,.33*s);
}
for(let i=0;i<245;i++){
 let a=i*TAU/245;
 if(a>.61&&a<1.56||a>2.58&&a<2.84)continue;
 let [x,y,z]=land(a,.99+.065*rand(),.35);let k=.22+rand()*.4;
 ball(fixed,x,y,z,k,k*(.5+.55*rand()),k*.92,['#616273','#526277','#404d59','#7b8285'][i%4],0).rotation.y=a;
}
for(let i=0;i<85;i++){
 let a=rand()*TAU;let [x,,z]=land(a,1.08+.13*rand(),0);let k=.05+rand()*.24;
 if(a<.62||a>1.62)ball(fixed,x,0,z,k,k*.69,k,'#506678',0);
}
function home(x,z,s,a,roof){
 let g=group(fixed,x,.82,z,s,a);
 box(g,0,.48,0,1.32,.96,.94,white);
 for(let i of [-1,1]){
 box(g,0,1.1,i*.28,1.55,.16,.73,roof).rotation.x=.53*i;
 box(g,i*.4,.53,.482,.25,.34,.04,'#6cbecf');
 }
 box(g,0,.31,.49,.28,.62,.05,'#956848');box(g,0,.94,0,1.32,.49,.45,roof)
}
for(let j=0;j<3;j++)for(let i=0;i<15;i++){
 let x=-11.8+i*1.58+.24*rand(),z=-.8-j*1.54-.24*rand();
 if(Math.hypot(x/12,z/5)>.98||x>-.5&&x<7&&z<-.88)continue;
 if(rand()<.58)home(x,z,.65+.4*rand(),rand()-.5,[red,'#57b9de',sun,mint,'#f27d4c'][i%5]);
 else tree(fixed,x,.82,z,.52+rand()*.75)
}
for(let i=0;i<164;i++){
 let a=rand()*TAU;let [x,,z]=road(a,.83-.18*rand());
 if(z>0 || x>0&&x<7)continue;
 if(rand()<.5)tree(fixed,x,.82,z,.4+.6*rand());else bush(fixed,x,.84,z,.64)
}
for(let i=0;i<20;i++){let x=-10+i*1.06; bush(fixed,x,.83,.32,.43+rand()*.51)}
// Udobong, a white light and wind farms.
ball(fixed,3.8,.65,-3.6,5.4,3.15,3.62,'#64b94c',1);
ball(fixed,5.8,.8,-3.36,3.74,2.5,3.4,'#8dc942',1);
for(let i=0;i<42;i++){let a=i*TAU/42;tree(fixed,3.6+cos(a)*4.45,1.71,-3.6+sin(a)*2.73,.38+.52*rand())}
function lighthouse(x,y,z,s,c){
 let g=group(fixed,x,y,z,s);
 cyl(g,0,.05,0,.68,.28,white,.68);
 cyl(g,0,1.34,0,.52,2.6,white,.32);cyl(g,0,1.51,0,.438,.48,c,.397);
 cyl(g,0,2.7,0,.62,.2,c);cyl(g,0,3,0,.37,.57,'#ffc854');
 for(let i=0;i<8;i++)cyl(g,.4*sin(i*.785),3,.4*cos(i*.785),.03,.53,blue);
 cyl(g,0,3.48,0,.57,.44,c,.06);ball(g,0,3.8,0,.08,.13,.08,c);
 box(g,0,.48,.481,.33,.61,.08,ink,.04);
 for(let i=0;i<3;i++)box(g,0,.98+i*.65,.455-i*.055,.12,.22,.055,ink,.02)
}
lighthouse(3.6,3.65,-3.4,1.05,red);home(2.35,-3.2,.78,.45,blue);
const wind=[];
for(let i=0;i<3;i++){
 const x=-10.6+i*2.45,z=-4.38-i*.5,s=.76+.09*i;
 cyl(fixed,x,2.32,z,.115,4*s,white,.065);
 let hub=group(scene,x,2.32+2*s,z+.17,s,.5);wind.push(hub);
 for(let j=0;j<3;j++){
  let spoke=group(hub);spoke.rotation.z=j*TAU/3;
  cyl(spoke,0,.91,0,.137,1.58,white,.024,6).scale.z=.055
 }
 ball(hub,0,0,0,.19,.19,.19,'#f98452');
}
// Tourist kiosks are miniature open-air cinemas. Their front faces hold the actual stories.
const boards=[],fronts=[];
// Use the exact encoded film aspect. Keep the awning outside the image.
const screenW=3.68, screenH=screenW*9/16;
function sign(g,x,y,z,w,h,text,color,fg=white){
 const can=document.createElement('canvas');can.width=660;can.height=146;
 let ctx=can.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,660,146);
 ctx.fillStyle=fg;ctx.font='900 104px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,330,68,615);
 let map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 let ob=put(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);ob.castShadow=ob.receiveShadow=false
}
function shop(i){
 const [x,z]=stops[i],c=colors[i];
 const g=group(fixed,x,.84,z,1,[.076,.065,-.10,-.37][i]);fronts.push(g);
 box(g,0,.067,0,5.14,.135,3.04,'#ffefc5',.065);
 box(g,0,1.45,0,4.52,2.71,2.24,white,.12);
 box(g,0,.44,0,4.6,.49,2.33,c,.06);
 for(let j of [-1,1]){
  box(g,j*2.17,1.53,1.14,.23,2.72,.21,c,.05);
  for(let k of [-1,0,1])box(g,j*2.275,1.54,.6*k,.035,1.39,.48,'#4c99ab');
  box(g,j*2.28,2.29,0,.09,.08,2,'#ffc451');
 }
 box(g,0,2.86,0,4.86,.29,2.6,c,.1);
 trimShop(kit,g,i,c);
 box(g,0,1.44,1.29,3.93,2.22,.28,ink,.108);
 const b=group(g,0,1.44,1.441);boards.push(b);
 box(g,0,3.12,.915,3.28,.72,.29,white,.11);
 box(g,0,3.12,1.07,3.11,.59,.085,c,.042);
 sign(g,0,3.12,1.116,2.85,.545,['코코나라','달콤아재','섬소나이','훈데르트바서'][i],c,i===1?'#472914':white);
 return g
}
// Bake the surface colours and transforms of each rigid part together. Pivots
// stay independent, so each wheel can spin without submitting all its spokes.
const coat=new T.MeshStandardMaterial({roughness:.8,vertexColors:true});
function pack(g){
 g.updateWorldMatrix(true,true);
 const inv=g.matrixWorld.clone().invert(), parts=[];
 let size=0,count=0;
 g.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshStandardMaterial||o.material.map||o.material.vertexColors)return;
   parts.push(o);
   const shape=o.geometry;
   size+=shape.attributes.position.count;
   count+=shape.index?.count??shape.attributes.position.count;
 });
 if(!parts.length)return;
 const joined=new T.BufferGeometry();
 const pos=new Float32Array(size*3), normals=new Float32Array(size*3), rgb=new Float32Array(size*3);
 const idx=new (size>65535?Uint32Array:Uint16Array)(count);
 let off=0,start=0;
 for(const o of parts){
   const {geometry:shape,material}=o;
   const {position,normal}=shape.attributes;
   const transform=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
   const nm=new T.Matrix3().getNormalMatrix(transform);
   const v=new V();
   for(let i=0;i<position.count;i++){
     const j=(off+i)*3;
     v.fromBufferAttribute(position,i).applyMatrix4(transform).toArray(pos,j);
     v.fromBufferAttribute(normal,i).applyNormalMatrix(nm).toArray(normals,j);
     material.color.toArray(rgb,j)
   }
   const n=shape.index?.count??position.count;
   for(let i=0;i<n;i++)idx[start++]=off+(shape.index?shape.index.getX(i):i);
   off+=position.count;
   o.removeFromParent()
 }
 joined.setAttribute('position',new T.BufferAttribute(pos,3));
 joined.setAttribute('normal',new T.BufferAttribute(normals,3));
 joined.setAttribute('color',new T.BufferAttribute(rgb,3));
 joined.setIndex(new T.BufferAttribute(idx,1));
 put(g,joined,coat,0,0,0)
}
// Hand-built balloon, twelve lightly inflated gores and a little wicker gondola.
// The entire rigid assembly uses a single draw, independent of the island shadows.
const aerostat=group(scene),airDir=new V();
function makeBalloon(){
 const palette=['#fa5148','#fff3c8','#ffac21','#fff3c8','#ff6040','#ff9a1e'];
 for(let i=0;i<12;i++){
   const gore=new T.SphereGeometry(1,6,20,i*PI/6,PI/6);
   const p=gore.attributes.position;
   for(let j=0;j<p.count;j++){
     const v=p.getY(j),r=(1+.052*sin(PI*(j%7)/6))*(1+.26*v);
     p.setXYZ(j,p.getX(j)*r,v*1.18-.18*v*v,p.getZ(j)*r);
   }
   gore.computeVertexNormals();
   put(aerostat,gore,palette[i%6],0,0,0);
 }
 cyl(aerostat,0,-1.31,0,.219,.155,red,.305);
 cyl(aerostat,0,1,0,.21,.067,sun,.17);
 for(const x of [-1,1])for(const z of [-1,1])
   bar(aerostat,[x*.15,-1.35,z*.15],[x*.22,-1.8,z*.18],.022,'#774326');
 box(aerostat,0,-1.98,0,.48,.39,.42,'#b7502d',.055);
 box(aerostat,0,-1.82,0,.54,.105,.5,sun,.04);
 // A tiny smiling passenger with a white sailor's hat.
 ball(aerostat,0,-1.63,.035,.17,.17,.17,'#ffd753');
 cyl(aerostat,0,-1.52,.038,.19,.076,white,.105);
 for(const side of [-1,1])ball(aerostat,side*.068,-1.61,.188,.023,.034,.023,ink,0);
 pack(aerostat);
 aerostat.traverse(o=>{o.castShadow=o.receiveShadow=false});
}
makeBalloon();
const kit={T:{Color:T.Color,MeshStandardMaterial:T.MeshStandardMaterial,
  CircleGeometry:T.CircleGeometry,Shape:T.Shape,ExtrudeGeometry:T.ExtrudeGeometry,TorusGeometry:T.TorusGeometry,
  BufferGeometry:T.BufferGeometry,Float32BufferAttribute:T.Float32BufferAttribute,
  CatmullRomCurve3:T.CatmullRomCurve3,TubeGeometry:T.TubeGeometry,SphereGeometry:T.SphereGeometry,
  Group:T.Group,Vector3:T.Vector3,MeshBasicMaterial:T.MeshBasicMaterial,MathUtils:T.MathUtils},
  scene,group,put,ball,box,cyl,bar,torus,geo,mat,pack};
const cshop=shop(0);
createFami(kit,cshop,0,3.23,-.22,1.42,-.66);
const ice=shop(1);
function sundae(g,x,y,z,s,tint){
 let u=group(g,x,y,z,s);
 cyl(u,0,.51,0,.385,1,'#f59d46',.68,18);cyl(u,0,.85,0,.65,.35,white,.71);
 torus(u,0,.99,0,.695,.073,'#ffcd78',true);
 for(let j=0;j<4;j++)ball(u,-.04+j*.024,1.18+j*.25,0,.79-.138*j,.339,.75-.13*j,j%2?white:tint,1);
 ball(u,.088,2.164,0,.176,.262,.192,tint).rotation.z=.41;
}
sundae(ice,-.52,3.04,0,1.04,'#fcd393');sundae(ice,.73,3.04,-.15,.88,'#ffa429');
for(let j=0;j<4;j++)ball(ice,1.44+j*.14,3.37+(j%2)*.2,.28,.235,.245,.216,'#ff990d');
let som=shop(2);
const bowl=group(som,0,3.03,-.08);
cyl(bowl,0,.41,0,.672,.87,'#f14d27',1.38,28);
torus(bowl,0,.82,0,1.36,.085,white,true);cyl(bowl,0,.85,0,1.33,.04,'#d44d17');
for(let i=0;i<9;i++){
 let a=i*TAU/9;ball(bowl,.91*cos(a),.92,.91*sin(a),.26,.245,.245,[leaf,ink,sun,white][i%4],0);
 torus(bowl,0,.95+.029*i,0,.72-i*.041,.075,'#ffd454',true)
}
for(let i=0;i<2;i++)bar(bowl,[.17+i*.27,.9,0],[.73+1.01*i,2.58,-.38],.071,'#773529');
const art=shop(3);
function dome(g,x,y,z,s,shade){
 let k=group(g,x,y,z,s);
 cyl(k,0,.32,0,.575,.7,white);cyl(k,0,.52,0,.674,.18,ink);cyl(k,0,.68,0,.56,.19,sun);
 const profile=[[0,.66],[.49,.66],[.86,1.05],[.97,1.53],[.87,1.94],[.64,2.23],[.25,2.46],[0,2.69]];
 put(k,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32),shade,0,0,0);
 for(let i=0;i<8;i++){let a=i*PI/4;
 for(let j=1;j<profile.length-1;j++){
  let point=([r,y])=>[r*cos(a),y,r*sin(a)];bar(k,point(profile[j]),point(profile[j+1]),.022,ink,5)
 }}
 cyl(k,0,2.73,0,.032,.46,ink);ball(k,0,2.99,0,.116,.116,.116,ink);
}
dome(art,.58,3,-.3,1.09,'#2984f8');dome(art,-1.09,3,.06,.72,'#ffbf18');
for(let i=0;i<15;i++)box(art,(i-7)*.29,2.905,1.315,.241,.177,.08,[red,mint,blue,white,sun][i%5]);
// Beach tables, basalt gates, canola gardens.
for(let i of [-5.92,.54,6.94,-12.42,12.8]){
 for(let j=0;j<6;j++)tree(fixed,i+rand()*.86-.46,.82,(i<-12?.55:1.4)-j*.48,.7+rand()*.7);
 bush(fixed,i,.82,i<-12?.91:2.04,.66);
}
for(let j=0;j<21;j++){
 const a=.33+j*.049-(j===14?.067:0);
 let [x,,z]=road(a,1.15);
 if(j%4===2){
  cyl(fixed,x,1.49,z,.033,1.32,ink);
  cyl(fixed,x,2.14,z,.62,.35,[red,blue,sun,mint][j%3],.04,12);
  for(let i=0;i<6;i++){let v=i*PI/3;put(fixed,canopy,white,x+.45*cos(v),1.99,z+.45*sin(v),.138,.08,.138)}
  box(fixed,x-.45,.94,z+.28,.45,.15,.84,white).rotation.y=-.5
 }
}
for(let j=0;j<105;j++){
 let a=1.7+rand()*1.17;let[x,,z]=road(a,1.115+rand()*.076);
 put(fixed,canopy,j%2?'#83bb31':'#6ba426',x,.97,z,.176,.147,.174);
 for(let n=0;n<4;n++){
  const v=j+n*PI*.5;
  put(fixed,canopy,j%4?'#ffcf21':white,x+.071*cos(v),1.104+.048*sin(v),z+.059*sin(v),.067,.064,.058);
 }
 put(fixed,canopy,'#ff9915',x,1.116,z+.043,.048,.047,.054);
}
for(let j=0;j<82;j++){
 let a=.22+j*.034;let [x,,z]=road(a,.891);
 if(a>.39&&a<2.88)continue;
 if(Math.min(...stops.map(([sx,sz])=>Math.hypot(x-sx,z-sz)))<2.54)continue;
 ball(fixed,x,1,z,.272,.2,.229,'#596370',0)
}
for(let x of [-6,-.1,6.55]){
 let z=x>6?1.96:2.85;
 cyl(fixed,x,1.83,z,.054,2,ink);ball(fixed,x,2.91,z,.17,.197,.17,'#fffad3');
}
jetty(kit,fixed,-8.42,8.68);lighthouse(-9, .83,10.36,.52,red);
// A tiny life ring and a cheery face for the Howmokdong boat.
const dock=group(fixed,-8.03,1.36,10.61,1,.05);
for(const x of [-.575,.575])cyl(dock,x,-.302,0,.041,.55,ink);
box(dock,0,0,0,1.69,.476,.122,white,.053);
sign(dock,0,0,.066,1.61,.392,'하우목동항','#195194');
const ferry=group(scene,0,0,0,.87);
cyl(ferry,0,.27,0,1.24,.64,blue,1.65,12).scale.z=.395;
box(ferry,0,.64,0,2.92,.23,1.25,white,.09);box(ferry,-.22,.984,0,1.99,.61,1.05,white,.05);
box(ferry,-.33,1.375,0,1.48,.31,.92,white,.068);
for(let i=-2;i<=2;i++)for(let side of [1,-1])box(ferry,i*.37-.22,1.048,side*.53,.25,.24,.041,'#3b99ce',.02);
box(ferry,-.28,1.595,0,1.64,.093,1.074,blue);
cyl(ferry,-.72,1.87,0,.23,.52,red);cyl(ferry,-.72,2.11,0,.238,.13,ink);
cyl(ferry,.19,1.98,0,.029,.93,ink);
box(ferry,.43,2.33,0,.49,.24,.047,'#ff6142');
for(let i of [-1,1])torus(ferry,.67,.775,.651*i,.172,.046,red);
for(let side of [-1,1]){
 for(let x of [-.7,-.29]){
   ball(ferry,x,.333,side*.568,.057,.067,.042,ink);
   ball(ferry,x-.011,.355,side*.605,.017,.017,.011,white)
 }
 ball(ferry,-.84,.263,side*.555,.088,.043,.04,pink);
 ball(ferry,-.148,.263,side*.561,.088,.043,.04,pink);
 put(ferry,new T.TorusGeometry(.085,.02,5,12,PI*.84),ink,-.495,.316,side*.582).rotation.z=1.08*PI
}
pack(ferry);
const dolphin=createDolphin(kit);
dolphin.root.position.set(2.66,0,12.39);dolphin.root.scale.setScalar(1.16);
const ttol=createRider(kit);
const cars=Array.from({length:5},()=>createFami(kit,scene,0,.86,0,.51,0,true));
// Travel at constant speed around the ellipse, spacing the cars by road distance.
const roadCurve = new T.CatmullRomCurve3(Array.from({length:80},(_,i)=>new V(...road(-i*TAU/80,1.056))),true);
roadCurve.arcLengthDivisions=600;
const lap=roadCurve.getLength(),tangent=new V();
// Camera depth and the four poses differ. Keep the whole character and
// scooter close to 22% of the usable landscape shot at each shop.
const stopScale=[.48,.48,.40,.39,.38];
const driveWay = new T.CatmullRomCurve3([
 new V(-12.31,.865,2.55),new V(-8.93,.865,5.16),new V(-3.16,.865,6.91),
 new V(2.81,.865,5.72),new V(7.83,.865,4.04)
]);
// A paved scooter path curves behind the lane used by passing Famis.
function walk(a,offset,y){
 const v=driveWay.getPoint(a),dir=driveWay.getTangent(a);
 return [v.x-dir.z*offset,y,v.z+dir.x*offset]
}
ribbon(fixed,walk,[.56,.845],[-.56,.845],'#ffe7bb',86,0,1);
ribbon(fixed,walk,[.44,.852],[-.44,.852],'#eedda9',86,0,1);
const previousPoint=new V();
let odometer=0;
// A little contact shade follows the wheels and ferry instead of baking their shadows in place.
function dynamicShade(parent,w,d,dy){
 parent.traverse(o=>{o.castShadow=false});
 let mesh=put(parent,new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x192639,transparent:true,opacity:.24,depthWrite:false}),0,dy,0,w,d,1);
 mesh.rotation.x=-PI/2;mesh.castShadow=false
}
for (const car of cars)dynamicShade(car.root,1.08,.586,.007);
dynamicShade(ttol.root,.97,.357,.012);
ferry.traverse(o=>{o.castShadow=false});
// Steam curls from the bowl, as the sun sets the park lamps come on.
const wisps=[],lights=[];
for(let j=0;j<3;j++){
 const path=new T.CatmullRomCurve3(Array.from({length:12},(_,n)=>new V(.08*sin(n*.6),n*.115,0)));
 let steam=put(scene,new T.TubeGeometry(path,14,.031,5,false),new T.MeshBasicMaterial({transparent:true,color:0xffffff,opacity:.55,depthWrite:false}),3.25+.46*j,4.84,2.42);
 steam.castShadow=false;wisps.push(steam)
}
for(let i=-6;i<=6;i++){
 let pos=new V(i*.346,2.86,1.79);
 art.localToWorld(pos);
 let lamp=put(scene,new T.SphereGeometry(.061,8,8),new T.MeshBasicMaterial({color:0xfff8ad}),...pos.toArray());
 lamp.castShadow=false;lights.push(lamp)
}
const clouds=[];
for(let i=0;i<38;i++){
 let a=TAU*i/38;
 let g=group(scene,52*cos(a),3.2+rand()*5.75,54*sin(a),.27+rand()*.58);
 for(let k=-2;k<=2;k++)ball(g,k*1.13,rand()*.42,0,1.48,1.74-.47*abs(k),1.17,'#fffefa',1);
 pack(g);clouds.push([g,g.position.x,g.position.y,g.scale.x])
}
const gulls=[];
for(let i=0;i<5;i++){
 const g=group(scene,0,0,0,.38+.18*rand());
 for(let side of [-1,1]){
 let wing=group(g);bar(wing,[0,0,0],[side*.71,.25,0],.068,white);bar(wing,[side*.71,.25,0],[side*1.16,.1,.09],.054,white)
 }gulls.push(g)
}
wind.forEach(pack);
gulls.forEach(g=>g.children.forEach(pack));
// Collapse identical shapes across the scene into shared GPU buffers.
fixed.updateMatrixWorld(true);
const batches=new Map();
fixed.traverse(o=>{if(!o.isMesh)return;let key=o.geometry.uuid;if(o.material.map||o.material.vertexColors||!o.material.isMeshStandardMaterial)return;
 let arr=batches.get(key)||[];arr.push(o);batches.set(key,arr)});
const common=new T.MeshStandardMaterial({roughness:.84});
for(let arr of batches.values()){
 // The final static batch below covers the less common shapes together.
 if(arr.length<10)continue;
 const m=new T.InstancedMesh(arr[0].geometry,common,arr.length);
 arr.forEach((o,i)=>{m.setMatrixAt(i,o.matrixWorld);m.setColorAt(i,o.material.color);o.removeFromParent()});
 m.castShadow=m.receiveShadow=true;scene.add(m)
}

// One batch for the road markings and remaining unique, static ornaments.
pack(fixed);
const imgs=['car','two','som-lift-900','park-blue-1580'];
let ready=0,invalid=true;
const loader=new T.TextureLoader();
const films=[...document.querySelectorAll('.journey-stop')].map(place=>place.querySelector('video[data-film]'));
const mediaEvents=new AbortController(),textures=[turf];
// A failed local sky still leaves the original sky and miniature cloud banks.
textures.push(loader.load('/assets/ride/udo-sky.webp',texture=>{
 if(mediaEvents.signal.aborted){texture.dispose();return}
 texture.colorSpace=T.SRGBColorSpace;
 panorama.value=texture;
 skyReady.value=1;
 invalid=true;
 redraw?.();
},undefined,()=>{}));
function cover(texture){
 const pic=texture.image;
 const scale=(pic.videoWidth||pic.width)/(pic.videoHeight||pic.height)/(screenW/screenH);
 texture.colorSpace=T.SRGBColorSpace;
 texture.repeat.set(Math.min(1,1/scale),Math.min(1,scale));
 texture.offset.set((1-texture.repeat.x)/2,(1-texture.repeat.y)/2);
 if(!texture.isVideoTexture)texture.anisotropy=4;
 return texture;
}
for(const [i,g] of boards.entries()){
 const material=new T.MeshBasicMaterial({fog:false,toneMapped:false});
 const face=put(g,new T.PlaneGeometry(screenW,screenH),material,0,0,0);
 face.castShadow=face.receiveShadow=false;
 const still=loader.load('/assets/ride/'+imgs[i]+'.webp',t=>{cover(t);ready++;invalid=true},undefined,()=>{ready++;invalid=true});
 material.map=still;
 textures.push(still);
 const film=films[i];
 if(!film)continue;
 // A paused video keeps the exact frame. A missing, denied or failed film
 // leaves the local poster visible. Three tracks decoded frames via rVFC.
 let texture;
 function bind(){
   if(!film.videoWidth||!film.videoHeight||film.readyState<2)return;
   if(!texture){
     texture=cover(new T.VideoTexture(film));
     textures.push(texture);
   }
   texture.needsUpdate=true;
   if(material.map!==texture){
     material.map=texture;
     material.needsUpdate=true;
   }
   invalid=true;
 }
 const options={signal:mediaEvents.signal};
 film.addEventListener('playing',bind,options);
 film.addEventListener('error',()=>{
   material.map=still;
   material.needsUpdate=invalid=true;
   redraw?.();
 },options);
 if(!film.paused)bind();
}
let w=0,h=0,small,fit,centerY;
const el=canvas.parentElement;
const stage=el.closest('.stage')||el;
const labels=stage.querySelectorAll('.port-link');
const windows=stage.querySelectorAll('.glass');
const hits=stage.querySelectorAll('.store-hit'),boat=stage.querySelectorAll('.boat-hit')[0];
const point=new V();
const guide=stage.querySelector('.ferry-link');
// Project a local cuboid into stage coordinates. The bounds follow the
// camera, including device rotation, without reading DOM layout each frame.
function placeHit(anchor,mesh,x0,y0,z0,x1,y1,z1){
 if(!anchor)return;
 mesh.updateWorldMatrix(true,false);
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 for(let i=0;i<8;i++){
   point.set(i&1?x1:x0,i&2?y1:y0,i&4?z1:z0).applyMatrix4(mesh.matrixWorld).project(camera);
   const x=(.5+point.x*.5)*w,y=(.5-point.y*.5)*h;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 const style=anchor.style;
 const width=Math.max(44,Math.ceil(r-l))+'px',height=Math.max(44,Math.ceil(b-t))+'px';
 if(style.width!==width)style.width=width;
 if(style.height!==height)style.height=height;
 const x=((l+r)*.5).toFixed(2),y=((t+b)*.5).toFixed(2);
 if(anchor===boat){
   const position='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';
   if(style.transform!==position)style.transform=position;
   if(guide){
     const css=guide.style;
     css.setProperty('--boat-x',x+'px');
     css.setProperty('--boat-top',t.toFixed(2)+'px');
     css.setProperty('--boat-mid',y+'px');
   }
 }else{
   style.left=x+'px';style.top=y+'px';
 }
}
const configs=[];
const letters=[...stage.querySelectorAll('.story-letter')];
const pad=(v,a,b)=>Math.min(b,Math.max(a,v));
let portrait,offshore;
const notice=stage.querySelector('.seller-strip');
function size(){
 w=el.clientWidth;h=el.clientHeight;
 portrait=w/h<=1.04;small=(w<760||portrait)&&!(h<=510&&w>h);
 gl.setPixelRatio(Math.min(window.devicePixelRatio||1,small?2:1.8,Math.sqrt(2450000/(w*h))));
 gl.setSize(w,h,false);
 camera.aspect=aspect.value=w/h;
 let ratio=w/h;
 dolphin.root.position.z=small?14.04:13.14;
 dolphin.root.scale.setScalar(small?1.39:1.16);
 // Fit the full harbour manoeuvre above the controls. Wide, short
 // screens see a shallower shoreline angle to leave room for the labels.
 const short=h<=510&&!small;
 const reserve=short?(h<=350?55:48):small&&w>h?80:64;
 const edge=1-((notice?.offsetHeight||0)+reserve)/h;
 const anchor=small?.5:.538;
 const lens=2*Math.tan(19*PI/180);
 const altitude=small?.605:.38;
 const base=small?.582:short?.538:.58;
 const minimum=small?(h<530?.553:.531):short?(h<=350?.454:.492):.529;
 let tilt=altitude;
 fit=Math.max(small?43.3:35.9,(small?47.5:55)/ratio);
 // Project the near edge, allowing for the bow at full turn and parallax.
 const depth=small?10.53:11.35,drop=small?2.13:2.25;
 function front(a){
   return (drop*cos(a)+depth*sin(a))/(lens*(fit+drop*sin(a)-depth*cos(a)))
 }
 const shortage=minimum+front(tilt)-edge;
 if(shortage>0){
   tilt=Math.max(small?.283:.214,altitude-shortage*(fit-10)*lens/depth);
   if(front(tilt)>edge-minimum){
     const range=(drop*cos(tilt)+depth*sin(tilt))/(lens*Math.max(.14,edge-minimum));
     fit=Math.max(fit,Math.min(small?62:45.5,range+depth*cos(tilt)-drop*sin(tilt)));
   }
 }
 centerY=Math.max(minimum,Math.min(base,edge-front(tilt)));
 // A ferry may pivot in either direction. Allow for hull width, flag,
 // depth foreshortening and camera parallax along the offshore edge.
 offshore=Math.max(-18.7,1.95-(anchor-.015)*lens*ratio*(fit-10.7*cos(tilt)));
 configs[0]=[0,2.08,.35,fit,0,tilt,anchor,centerY];
 // Letter heights vary with Korean line wrapping, browser zoom and font
 // availability. Fit to the real space, on resize only. Leave room for
 // the shop sign above and the scooter path below the video.
 for(const [i,front] of fronts.entries()){
   boards[i].getWorldPosition(point);
   const letter=letters[i];
   const top=small?Math.max(56,h*.064):Math.max(20,h*.043);
   const bottom=small ? (letter.offsetTop-15) : Math.min(h*.884,h-68);
   const free=Math.max(125,bottom-top);
   const maxWidth=small?w*.806:Math.min(w*.426,(w-letter.offsetLeft-letter.offsetWidth)*.78);
   const scale=Math.max(1,Math.min(maxWidth/screenW,free/5.03));
   const yaw=front.rotation.y;
   const center=small?.5:pad((w+letter.offsetLeft+letter.offsetWidth)/2/w,.69,.733);
   const height=small?(top+free*.495)/h:(top+free*.499)/h;
   // A longer lens reduces perspective expansion on the road. Both the
   // shop and its small foreground host can now fit a portrait viewport.
   configs[i+1]=[point.x,point.y,point.z,h/(2*scale*Math.tan(12*PI/180)),yaw,.213,center,height]
 }
 invalid=true
}
let prev=-1,oldT=-1,lastPX=0,lastPY=0;
function frame(p,t,px=0,py=0,force=false,intent=p,shade=T.MathUtils.smootherstep(p,3.28,4),turn=0){
 if(!w)size();
 const project=force||invalid||p!==prev||Math.abs(px-lastPX)+Math.abs(py-lastPY)>.0002;
 if(!project&&t===oldT&&evening.value===shade)return;
 if(project){lastPX=px;lastPY=py}
 const rolling=prev>=0 && t>oldT && p!==prev;
 prev=p;oldT=t;invalid=false;
 const n=Math.min(Math.floor(p),3),u=p-n;
 // Follow the scooter's lane while keeping the storefront in the upper
 // part of the frame. Ease in and out, including when scrolling in reverse.
 const ride=T.MathUtils.smootherstep(u,n>1?.225:.035,n>0?.775:.96);
 const f=mix(u*u*(3-2*u),ride,n===0?0:.22);
 const [x,y,z,d,a,b,X,Y]=configs[n].map((v,k)=>mix(v,configs[n+1][k],f));
 const fly=4*f*(1-f),az=a+.031*px,ang=b+.074*fly+py*.016;
 const range=(n>0?d+2.05*fly:Math.exp(mix(Math.log(configs[0][3]),Math.log(configs[1][3]),f))+.78*fly);
 camera.fov=mix(38,24,n===0?f:1);
 camera.position.set(x+range*cos(ang)*sin(az),y+range*sin(ang),z+range*cos(ang)*cos(az));
 camera.lookAt(x,y,z);
 camera.setViewOffset(w,h,w*(.5-X),h*(.5-Y),w,h);
 camera.updateMatrixWorld();
 sky.position.copy(camera.position);
 time.value=t;distant.value=d;height.value=canvas.height;horizon.value=mix(small?.365:.35,.26,T.MathUtils.smoothstep(p,.08,.89));
 evening.value=shade;
 aerostat.visible=p<.71;
 if(aerostat.visible){
   const lift=T.MathUtils.smoothstep(p,.04,.71);
   const ax=(small?(h<530?.124:.151):.534)+.039*sin(.148*t)+.023*px;
   const ay=(small?(h<530?.279:h<640?.361:.354):.186)+.012*sin(.64*t)-.34*lift-.013*py;
   airDir.set(2*ax-1,1-2*ay,.4).unproject(camera).sub(camera.position).normalize();
   aerostat.position.copy(camera.position).addScaledVector(airDir,23);
   aerostat.scale.setScalar((small?.55:.626)*(1+.22*lift));
   aerostat.quaternion.copy(camera.quaternion);
   aerostat.rotateZ(.085*sin(.73*t)-.082);
   aerostat.rotateY(.24*sin(.48*t));
 }
 for(const [i,m] of lights.entries()){
   m.visible=evening.value>.32;
   m.scale.setScalar(evening.value*(.89+.18*sin(t*2+i*.47)))
 }
 for(const [i,v] of wisps.entries()){
  let k=(t*.44+i*.32)%1;
  v.position.y=4.78+k*.97;v.rotation.z=.11*sin(t*2+i);
  v.scale.y=.58+k*.41;v.material.opacity=.66*sin(PI*k);v.visible=p>2.4&&p<3.62
 }
 light.color.setRGB(1,.89-.35*evening.value,.735-.41*evening.value);
 scene.fog.color.setRGB(.504+.445*shade,.807-.378*shade,.951-.607*shade);
 scene.fog.density=.0065*Math.min(1,24/d);
 for(let [i,v] of wind.entries())v.rotation.z=t*1.12+2.16*i;
 for(let [g,x,y,s] of clouds){
   let high=T.MathUtils.smoothstep(d,54,93);g.position.x=x+2.2*sin(t*.125+x);g.position.y=y-high*2.8;
   g.scale.setScalar(s*(1+.35*high));g.visible=!skyReady.value&&g.position.z<0
 }
 for(let [i,g] of gulls.entries()){
  g.position.set(7+i*1.11+sin(t*.17+i*.15)*2,8.45+sin(i*1.13+t*.85)*.65,-1.8-i*1.56+cos(t*.3)*1.2);
  g.rotation.y=.46*sin(i*4+t*.42);g.rotation.z=.16*sin(i+t*2);
  g.children[0].rotation.z=sin(t*3.5+i)*.27;g.children[1].rotation.z=-g.children[0].rotation.z
 }
 // The harbour is at the front-left lighthouse. Cruise in, slow to a
 // stop just beside the pier, pivot, then sail back offshore with a wake.
 const boatTime=(t+4.73)%21;
 const incoming=boatTime<10;
 const progress=incoming?T.MathUtils.smoothstep(boatTime,0,7.8):1-T.MathUtils.smoothstep(boatTime,10.2,18.6);
 const boatTurn=T.MathUtils.smootherstep(boatTime,8.05,9.94)-T.MathUtils.smootherstep(boatTime,18.87,20.92);
 const speed=4*progress*(1-progress);
 // On portrait displays the ferry runs a little farther south so its
 // hull and the guide above it stay clear of the shoreline and screen edge.
 const phone=small?1:0;
 const zTide=8.9-.84*sin(progress*PI)+.69*progress+phone*(1.18-.68*progress);
 ferry.position.set(mix(offshore,-10.97,progress),.057+.048*sin(t*2.21),zTide);
 ferry.rotation.y=-boatTurn*PI+.196*cos(progress*PI)*(1-2*boatTurn);
 ferry.rotation.z=.035*sin(t*1.76);
 hull.value.set(ferry.position.x,ferry.position.z,cos(ferry.rotation.y),sin(ferry.rotation.y));
 wakeForce.value=speed;
 dolphin.root.visible=p<.82;
 if(dolphin.root.visible){dolphin.root.scale.setScalar((small?1.46:1.2)*(1-T.MathUtils.smoothstep(p,.13,.82)));dolphin.jump(t)}
 for(let j=0;j<cars.length;j++){
   const car=cars[j],dist=t*2.28+j*lap/cars.length-.15*lap;
   const pct=T.MathUtils.euclideanModulo(dist/lap,1);
   roadCurve.getPointAt(pct,car.root.position);
   roadCurve.getTangentAt(pct,tangent);
   car.root.rotation.y=Math.atan2(-tangent.z,tangent.x);
   car.drive(dist/.51)
 }
 const stop=Math.round(p), delta=Math.abs(p-stop);
 const moving=4*ride*(1-ride);
 const parked=1-T.MathUtils.smoothstep(moving,.003,.58);
 // In the close-up the rider waits in the lane below the display. Grow
 // gently between stops to keep the scooter legible when the lens pulls out.
 const close=T.MathUtils.smootherstep(p,.08,.85);
 const waiting=mix(stopScale[n],stopScale[n+1],f);
 const riderScale=mix(.62,waiting+.065*moving,close);
 previousPoint.copy(ttol.root.position);
 driveWay.getPoint((n+ride)/4,ttol.root.position);
 driveWay.getTangent((n+ride)/4,tangent);
 // The wheel radius is in model space. Accumulate unsigned ground travel
 // at the current scale, excluding fixed-time seeks and in-place pivots.
 if(rolling) odometer+=previousPoint.distanceTo(ttol.root.position)/((riderScale+ttol.root.scale.x)*.5);
 ttol.root.scale.setScalar(riderScale);
 const heading=mix(Math.atan2(-tangent.z,tangent.x),a,parked);
 ttol.root.rotation.y=heading-.12*parked*(1-2*turn)-PI*turn;
 // Ease the gaze towards the viewer on both sides of the road.
 const gaze=a-ttol.root.rotation.y+mix(.74,.105,parked)*(1-2*turn);
 ttol.animate(t,rolling?Math.sqrt(moving):0,parked,odometer,
    stop,delta,Math.abs(intent-stop),turn,gaze);
 if(p<.5)placeHit(boat,ferry,-1.66,-.05,-.64,1.66,2.46,.64);
 if(project&&p<.5)for(let [i,[x,z]]of stops.entries()){
   placeHit(hits[i],fronts[i],-2.29,.07,1.12,2.29,3.47,1.76);
   point.set(x,[5.65,6.17,6.26,6.91][i],z).project(camera);
   labels[i].style.left=((point.x*.5+.5)*100).toFixed(3)+'%';
   labels[i].style.top=((.5-point.y*.5)*100).toFixed(3)+'%';
 }
 if(project&&p>=.5){
  const index=Math.max(0,Math.round(p)-1);
  placeHit(windows[index],boards[index],-screenW/2,-screenH/2,0,screenW/2,screenH/2,0);
 }
 gl.render(scene,camera)
}
// Resizing the drawing buffer clears it, including while animation is paused.
const ro=new ResizeObserver(()=>{
 if(!el.clientWidth||!el.clientHeight)return;
 size();redraw?.()
});ro.observe(el);if(notice)ro.observe(notice);letters.forEach(letter=>ro.observe(letter));
size();
return {frame,get ready(){return ready===4},get mounted(){return ttol.mounted},dispose(){ro.disconnect();mediaEvents.abort();textures.forEach(t=>t.dispose());currents.dispose();gl.dispose()}}
}
window.udoBuild= diorama;
