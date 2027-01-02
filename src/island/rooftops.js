import * as T from 'three';
import {createGelato} from './gelato.js';
import {createSouvenirCar} from './souvenir-car.js';
import {createJjamppong} from './jjamppong.js';
import {createPavilion} from './pavilion.js';

export function modelOnRoof(kit,index){
 const pivot=new T.Group();
 [createSouvenirCar,createGelato,createJjamppong,createPavilion][index](kit,pivot);
 return kit.pack(pivot)
}

// Broad sky reflection and two narrow highlights like a glaze under a window.
// Three's view-space normals keep the reflections travelling with the camera.
function enamel(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.395,metalness:.04});
 mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 eyeDir=normalize(vViewPosition);
     vec3 mirror=reflect(-eyeDir,normal);
     float shine=pow(1.0-clamp(dot(eyeDir,normal),0.,1.),3.);
     vec2 glint=(mirror.xy-vec2(-.43,.64))*vec2(2.3,6.1);
     vec2 strip=(mirror.xy-vec2(.7,.18))*vec2(10.,2.1);
     float sparkle=(.49*exp(-dot(glint,glint))+.24*exp(-dot(strip,strip)))*smoothstep(-.06,.29,mirror.z);
     float sky=smoothstep(.12,.93,mirror.y);
     outgoingLight+=vec3(.92,.965,1.)*(sparkle+shine*(.042+.16*sky)+.048*sky);
     #include <opaque_fragment>`)
 };
 return mat
}

export function finishRoofs(kit,displays,labels,hits,signal,textures){
 const glaze=enamel();
 const occlusion=ROOFTOP_SHADE;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d'),r=ctx.createRadialGradient(64,64,0,64,64,64);
 r.addColorStop(0,'rgba(45,19,36,.64)');r.addColorStop(.57,'rgba(47,17,43,.36)');r.addColorStop(1,'rgba(25,14,39,0)');
 ctx.fillStyle=r;ctx.fillRect(0,0,128,128);
 const tex=new T.CanvasTexture(canvas);
 textures.push(tex);
 const shadow=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
 const spring=displays.map((mesh,i)=>{
   const colors=mesh.geometry.getAttribute('color').array;
   const shade=atob(occlusion[i]);
   if(shade.length&&shade.length*2<colors.length/3)throw Error('Rebuild rooftop shadows');
   for(let v=0;v<colors.length/3;v++){
     const darkness=((shade.charCodeAt(v>>1)>>((v&1)*4))&15)/15;
     const factor=1-.7*darkness;
     colors[3*v]*=factor;colors[3*v+1]*=factor;colors[3*v+2]*=factor;
   }
   mesh.material=glaze;
   const foot=kit.put(mesh.parent,kit.geo('foot',()=>new T.PlaneGeometry(1,1)),shadow,0,3.017,-.092,[4.03,4.25,3.44,4.03][i],2.17,1);
   foot.rotation.x=-Math.PI/2;foot.castShadow=foot.receiveShadow=false;
   const state={last:-100,hit:false};
   for(const link of [labels[i],hits[i]]){
     const jump=()=>{state.hit=true};
     link.addEventListener('pointerenter',jump,{signal,passive:true});
     link.addEventListener('focus',jump,{signal})
   }
   return state
 });
 signal.addEventListener('abort',()=>{
   glaze.dispose();shadow.dispose();
   for(const mesh of displays)mesh.geometry.dispose()
 },{once:true});
 let lastStop=0;
 return (time,p)=>{
   const focus=Math.round(p);
   if(focus!==lastStop&&Math.abs(focus-p)<.085){
     lastStop=focus;
     if(focus)spring[focus-1].hit=true
   }
   for(let i=0;i<4;i++){
     const state=spring[i],mesh=displays[i];
     if(state.hit){
       if(time-state.last>.42)state.last=time;
       state.hit=false
     }
     // Damped hop: squat briefly before take-off, touch down, then settle.
     const elapsed=time-state.last;
     const u=Math.min(1,Math.max(0,elapsed/.69));
     const arc=Math.max(0,1-((u-.405)/.3)**2);
     const impact=Math.sin(u*4*Math.PI)*(1-u);
     mesh.position.y=3.02+.218*arc;
     mesh.rotation.z=(i%2?1:-1)*(.068*arc+.025*impact);
     mesh.rotation.y=.021*Math.sin(time*1.74+i*1.83)+.061*arc;
     const squash=.041*impact;
     mesh.scale.set(1+squash*.46,1-squash,1+squash*.46)
   }
 }
}
