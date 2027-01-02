import * as T from 'three';
import {buildJetboat} from './jetboat.js';
const {PI,cos,sin}=Math;
const segments=100, drops=81, rollRate=1.66, arc=3*PI/rollRate;

// Select the open water on resize. A tall phone has room below
// the pier. Shorter windows use the channel beyond the windmills.
export function sailingArea(ratio,small,limit){
  if(small && limit>=13.91){
    const rz=T.MathUtils.clamp((limit-12.42)*.5,.74,3.12);
    return {cx:-7.82,cz:12.42+rz,rx:1.96+.395*rz,rz,scale:.917+.074*rz}
  }
  if(small)return {cx:-16.62,cz:-12.46,rx:2.52,rz:3.11,scale:.88};
  const room=T.MathUtils.smoothstep(ratio,1.54,2.18);
  return {cx:-20.85-room*3.84,cz:-7.5+room*5.2,
    rx:2.49+room*1.46,rz:3.74+.74*room,scale:1.038}
}

// Match the straight run to the speed and tangent of the loop. Position,
// tangent and banking depend only on the island clock, never on frame rate.
export function course(out,t,{cx,cz,rx,rz}){
  const a=rollRate*Math.min(arc,Math.max(0,t)),dx=rx*cos(a),dz=-rz*sin(a);
  const straight=Math.min(0,t)+Math.max(0,t-arc);
  const inv=1/Math.hypot(dx,dz);
  out.x=cx+rx*sin(a)+straight*dx*rollRate*(1+.097*straight*straight);
  out.z=cz+rz*cos(a);
  out.u=dx*inv;
  out.v=dz*inv;
  return out
}

// The aerated ribbon runs through the historical stern positions, so the
// loop stays on the water and continues to diffuse after the turn.
function ribbon(scene,field,clock,eve){
 const shape=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(6*(segments+1)),3);
 positions.setUsage(T.DynamicDrawUsage);
 const uv=[],ix=[];
 for(let i=0;i<=segments;i++){
   const j=i*2,v=i/segments;
   uv.push(-1,v,1,v);
   if(i)ix.push(j-2,j-1,j,j,j-1,j+1)
 }
 shape.setIndex(ix);
 shape.setAttribute('position',positions);
 shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const foam=new T.Mesh(shape,new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{sea:{value:field},clock,eve},
   vertexShader:`varying vec2 line,xz;
     void main(){line=uv;xz=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D sea;
     uniform float clock,eve;
     varying vec2 line,xz;
     void main(){
       vec4 a=texture2D(sea,xz*.39+vec2(.02,-.034)*clock);
       vec4 b=texture2D(sea,xz*.94+vec2(-.07,.012)*clock);
       float life=line.y;
       float dist=abs(line.x+.28*(a.a-.5)+.21*(b.b-.5));
       float lip=1.-smoothstep(.03,.205,abs(dist-.681));
       float churn=1.-smoothstep(.025,.46,dist);
       float lather=(.27+lip*.72+.85*churn)*smoothstep(.06,.73,.51*a.b+.37*b.r+.12*b.a);
       float density=(1.-smoothstep(.74,1.,abs(line.x)))*(1.-smoothstep(.106,1.,life))*smoothstep(.0,.045,life);
       vec3 salt=mix(vec3(.18,.905,.95),vec3(1.),smoothstep(.035,.54,lather));
       gl_FragColor=vec4(salt*mix(vec3(1.),vec3(1.,.769,.68),eve),density*min(.97,.25+lather));
       #include <colorspace_fragment>
     }`
 }));
 foam.frustumCulled=false;
 scene.add(foam);
 return [foam,positions]
}

export function runJet(kit,scene,field,clock,eve){
 const boat=buildJetboat(kit,scene);
 boat.traverse(o=>{o.castShadow=o.receiveShadow=false});
 const [foam,positions]=ribbon(scene,field,clock,eve);
 const mist=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xf6ffff}),drops);
 mist.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mist.frustumCulled=false;
 scene.add(mist);
 const shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`varying vec2 st;void main(){st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;void main(){
     float a=1.-smoothstep(.26,1.,dot(st,st));
     gl_FragColor=vec4(.016,.279,.31,a*.58);
   }`
 }));
 shadow.rotation.order='YXZ';
 shadow.rotation.x=-PI*.5;
 scene.add(shadow);
 const mark={},point=new T.Object3D();
 const bubbles=Array.from({length:drops},(_,i)=>({
   speed:.39+.155*sin(441*i),delay:(i*.618034)%1,
   span:.821+.76*cos(63.46*i),lift:.326+.207*sin(i*149.2),side:i%2?1:-1
 }));
 return (t,p,path)=>{
   const phase=(t+2.11)%14-3.47;
   const visible=p<.78;
   boat.visible=foam.visible=shadow.visible=mist.visible=visible;
   if(!visible)return;
   const {scale}=path;
   const {x,z,u,v}=course(mark,phase,path);
   const angle=-Math.atan2(v,u);
   const bank=T.MathUtils.smoothstep(phase,-.22,.32)*(1-T.MathUtils.smoothstep(phase,arc-.26,arc+.31));
   boat.position.set(x,.031+.024*sin(11*t),z);
   boat.rotation.set(-.285*bank+.026*sin(9*t),angle,.051+.029*cos(11*t),'YXZ');
   boat.scale.setScalar(scale);
   shadow.position.set(x,.009,z+.098);
   shadow.rotation.y=angle;
   shadow.scale.set(1.74*scale,.83*scale,1);
   for(let i=0;i<=segments;i++){
     const k=i/segments,age=k*4.16;
     const c=course(mark,phase-age,path);
     const w=scale*(.50+.47*T.MathUtils.smoothstep(age,0,.65)+.228*age);
     const X=c.x-.42*scale*c.u,Z=c.z-.42*scale*c.v;
     positions.setXYZ(i*2,X-c.v*w,.018,Z+c.u*w);
     positions.setXYZ(i*2+1,X+c.v*w,.018,Z-c.u*w)
   }
   positions.needsUpdate=true;
   for(let i=0;i<drops;i++){
     const {speed,delay,span,lift,side}=bubbles[i];
     const k=(t/speed+delay)%1;
     const c=course(mark,phase-speed*k,path);
     const lateral=side*(.33+k*span)*scale,trail=(.9+.63*k)*scale;
     point.position.set(c.x-trail*c.u-lateral*c.v,.045+4*k*(1-k)*lift,c.z-trail*c.v+lateral*c.u);
     const r=(.031+.047*span)*(1-k*.81);
     point.scale.set(1.7*r,.77*r,.78*r);
     point.rotation.set(0,-Math.atan2(c.v,c.u),1.64*k-.75,'YXZ');
     point.updateMatrix();
     mist.setMatrixAt(i,point.matrix)
   }
   mist.instanceMatrix.needsUpdate=true
 }
}
