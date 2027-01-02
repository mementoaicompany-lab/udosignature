import * as T from 'three';
import {parasol} from './garden.js';

const {sin,cos,PI}=Math, smooth=T.MathUtils.smoothstep;
function bay(a){return smooth(a,.47,.8)*(1-smooth(a,1.32,1.6))}
function apron(a){
 return bay(a)*(.203+.023*cos(a*9+.68)+.012*sin(a*19))
}

// A continuous slope, from the grassy bank to the last submerged coral
// fragments. All courses meet the same radial points as the ocean shader.
export function seobin(kit,fixed,land,stone,currents,time){
 const {put,group,box,cyl,bar,geo}=kit;
 let state=84324;
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const pos=[],col=[],ix=[];
 const rings=[
  [.987,.432,0,0,'#c39462','#a49687'],[1.003,.406,.042,0,'#edc483','#ddceb3'],
  [1.013,.343,.118,.047,'#ffe2a4','#fff5de'],[1.023,.282,.25,.055,'#ffe3ad','#fffaf0'],
  [1.042,.174,.58,.105,'#ffdf9c','#fff9ef'],[1.055,.096,.81,.044,'#ffe2ae','#fff9f1'],
  [1.065,.035,.94,.011,'#edcf9c','#f4e9d7'],[1.071,.003,1,0,'#e1bc8b','#e6dac8'],
  [1.085,-.038,1,0,'#d6bb96','#c9d9d7']
 ];
 for(let i=0;i<=448;i++){
   const a=2*PI*i/448,w=bay(a),edge=apron(a);
   for(const [r,y,k,dy,ochre,pearl] of rings){
     const j=pos.length/3;
     const fine=sin(a*39+k*2.1)*.015+cos(a*72-k*4.8)*.007;
     const [x,h,z]=land(a,r+k*edge,y+w*(dy+fine*sin(k*PI)));
     pos.push(x,h,z);
     const c=new T.Color(ochre).lerp(new T.Color(pearl),smooth(a,.51,.69)*(1-smooth(a,1.455,1.58)));
     col.push(c.r,c.g,c.b);
     if(i&&k>0){
       const q=j-rings.length;
       ix.push(q-1,j-1,q,q,j-1,j)
     }
   }
 }
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 shape.setAttribute('color',new T.Float32BufferAttribute(col,3));
 shape.setIndex(ix);
 shape.computeVertexNormals();
 const chalk=new T.MeshStandardMaterial({roughness:.91,vertexColors:true});
 chalk.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{pool:{value:currents},washTime:time});
   shader.vertexShader='varying float beachLevel;varying vec2 sandXY;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     sandXY=position.xz;beachLevel=position.y;`);
   shader.fragmentShader='varying float beachLevel;varying vec2 sandXY;uniform sampler2D pool;uniform float washTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec4 grain=texture2D(pool,sandXY*.45);
     vec4 low=texture2D(pool,sandXY*.106);
     diffuseColor.rgb*=.914+.145*grain.b+.17*(grain.g-.5)+.20*(low.a-.5);
     float wash=sin(.96*washTime+1.25*low.b+sandXY.x*.74);
     float wet=1.-smoothstep(.012,.091+.043*wash,beachLevel);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.71,.83,.87),wet);
     float lace=1.-smoothstep(.0,.045,abs(beachLevel-(.029+.032*wash+.021*(grain.b-.5))));
     diffuseColor.rgb+=vec3(.37,.52,.56)*lace*smoothstep(.14,.68,grain.a);
   `);
 };
 const shore=put(fixed,shape,chalk,0,0,0);
 shore.castShadow=false;
 // Matched to the half-height at each parasol, the chairs lean toward
 // the sea with maple rails, padded canvas and a striped headrest.
 function lounger(g,x,z,c,turn){
   const bed=group(g,x,.095,z,1,turn);
   const wood='#c37f43';
   for(const side of [-1,1]){
     const v=.247*side;
     bar(bed,[v,.125,-.39],[v,.029,.439],.027,wood);
     bar(bed,[v,.116,-.16],[v,.516,-.51],.026,wood);
     bar(bed,[v,-.132,-.35],[v,.105,.137],.026,'#efba79');
     bar(bed,[v,-.151,.344],[v,.134,-.26],.026,'#ba7948');
   }
   box(bed,0,.132,.094,.46,.106,.72,'#fff6da',.05).rotation.x=.133;
   const back=group(bed,0,.36,-.311);
   back.rotation.x=.873;
   box(back,0,0,0,.461,.118,.562,'#fff9ea',.056);
   for(let side of [-1,1]){
     box(back,.125*side,.059,0,.062,.011,.495,c,.004);
     box(bed,.128*side,.187,.087,.063,.009,.649,c,.004).rotation.x=.133
   }
   box(back,0,.083,-.167,.373,.093,.143,'#fff3ce',.044)
 }
 const tones=['#ff6754','#ffaf18','#2779c9','#ef493e','#ffb423'];
 for(let [i,a] of [1.334,1.151,.988,.839,.68].entries()){
   const xz=land(a,1.023+.343*apron(a),.309);
   const g=group(fixed,...xz,i===4?.765:1,1.48-a);
   const c=tones[i];
   cyl(g,0,.62,0,.031,1.44,'#9c673b');
   cyl(g,0,.024,0,.103,.074,'#e2bb8d');
   const shade=group(g,0,-.672,0,1.037);
   parasol(kit,shade,0,0,c);
   lounger(g,-.39,.319,c,.132);
   if(i===0||i===2)lounger(g,.262,.38,c,-.112)
 }
 // A beach ball and lifebuoy on the tideline, polished basalt at the ends.
 const patch=geo('beach-ball',()=>new T.SphereGeometry(.234,6,10,0,PI/3));
 const [bx,,bz]=land(1.219,1.04+.545*apron(1.219),0);
 const beachBall=group(fixed,bx,.448,bz);
 beachBall.rotation.z=-.93;beachBall.rotation.x=.4;
 for(let i=0;i<6;i++)put(beachBall,patch,['#ff6146','#fffcef','#42b5e8','#fffbef','#ffb501','#fff9e9'][i],0,0,0).rotation.y=i*PI/3;
 const [tx,,tz]=land(1.411,1.034+.416*apron(1.411),0);
 const ring=group(fixed,tx,.376,tz);
 ring.rotation.x=-1.34;
 const arc=geo('lifesaver',()=>new T.TorusGeometry(.258,.094,8,12,PI*.25));
 for(let i=0;i<8;i++)put(ring,arc,i%2?'#fffaf5':'#ff6942',0,0,0).rotation.z=i*PI*.25;
 for(const [a,r] of [[.579,.27],[.644,.18],[1.509,.22],[1.535,.23],[1.561,.4]]){
   for(let i=0;i<9;i++){
     const u=a+.079*(rand()-.5),k=(.26+rand())*r;
     const [x,,z]=land(u,1.03+apron(u)+rand()*.098,0);
     put(fixed,stone,i%2?'#506477':'#3a4959',x,.037,z,k*1.52,k*.81,k).rotation.y=i*1.71
   }
 }
 const chip=geo('chip',()=>new T.IcosahedronGeometry(1,0));
 for(let j=0;j<236;j++){
   const u=.66+.807*rand(),k=.023+.051*rand(),r=.5+rand()*.445;
   const [x,,z]=land(u,1.016+.053*r+apron(u)*r,0);
   const h=.315*(1-r)+.036+bay(u)*.098*Math.sin(r*PI);
   put(fixed,chip,['#fffbf1','#fff7da','#dcc5a9','#fffdf7'][j%4],x,h-.02,z,k,k*.51,k*.72).rotation.y=j*.63
 }
}
