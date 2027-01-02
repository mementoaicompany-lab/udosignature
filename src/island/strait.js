// One repeating, filtered field, generated once. RG encodes the slopes of a
// capillary-wave spectrum. B and A carry independent surf and reef noise.
// No animated videos, external calls or per-frame geometry on the water.
import * as T from 'three';

export function seaAtlas(){
  const size=256, count=size*size, tile=new Uint8Array(count*4);
  let seed=0x8e7731;
  const rnd=()=>{ seed=(1664525*seed+1013904223)>>>0; return seed/4294967296 };
  const byte=v=>Math.max(0,Math.min(255,128+v*127));
  const fade=k=>k*k*(3-2*k);
  function fbm(channel){
    const field=new Float32Array(count);
    for(let cells=4;cells<=128;cells*=2){
      const lattice=Float32Array.from({length:cells*cells},()=>rnd()*2-1);
      const amp=.61*Math.pow(cells/4,-.69);
      for(let y=0;y<size;y++){
        const v=cells*y/size, j=Math.floor(v), j1=(j+1)%cells, fy=fade(v-j);
        for(let x=0;x<size;x++){
          const u=cells*x/size, i=Math.floor(u), i1=(i+1)%cells, fx=fade(u-i);
          const a=lattice[j*cells+i]*(1-fx)+lattice[j*cells+i1]*fx;
          const b=lattice[j1*cells+i]*(1-fx)+lattice[j1*cells+i1]*fx;
          field[y*size+x]+=amp*(a*(1-fy)+b*fy)
        }
      }
    }
    for(let i=0;i<count;i++)tile[i*4+channel]=byte(field[i]);
  }
  fbm(2);fbm(3);
  // Integer harmonics tile without any seam. Precompute sin/cos by row and
  // column; the startup cost stays independent of screen size.
  const sx=new Float32Array(count),sz=new Float32Array(count);
  const ca=new Float32Array(size),sa=new Float32Array(size);
  for(let i=0;i<32;i++){
    const phi=6.2831853*rnd(), freq=3.5*Math.pow(16,i/31);
    const dx=Math.round(Math.cos(phi)*freq),dz=Math.round(Math.sin(phi)*freq);
    const offset=rnd()*6.2831853, scale=.078/freq;
    for(let x=0;x<size;x++){
      const a=offset+x*6.2831853*dx/size;
      ca[x]=Math.cos(a);sa[x]=Math.sin(a)
    }
    for(let y=0;y<size;y++){
      const b=y*6.2831853*dz/size,cb=Math.cos(b)*scale,sb=Math.sin(b)*scale;
      for(let x=0;x<size;x++){
        const k=ca[x]*cb-sa[x]*sb,index=y*size+x;
        sx[index]+=dx*k;
        sz[index]+=dz*k
      }
    }
  }
  for(let i=0;i<count;i++){
    tile[i*4]=byte(sx[i]*1.36);tile[i*4+1]=byte(sz[i]*1.36);
  }
  const texture=new T.DataTexture(tile,size,size,T.RGBAFormat,T.UnsignedByteType);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.needsUpdate=true;
  return texture
}

// Work in linear light. Perspective-correct world coordinates keep the reef
// fixed to the shore as the camera dives, while waves move across its surface.
export const seaCode=`
 varying vec3 p;

 uniform sampler2D field;
 uniform vec4 hull;
 uniform float speed;
 void main(){
   vec2 uv=p.xz;
   float t=clock;
   float sy=1.-gl_FragCoord.y/resH;
   float depth=max(0.,sy-limit);
   float dx=offsetX();
   vec4 swell=texture2D(field,uv*vec2(.035,.081)+t*vec2(.006,.016));
   vec4 chop=texture2D(field,vec2(uv.x+.09*uv.y,uv.y-.11*uv.x)*vec2(.11,.254)
       +t*vec2(-.017,.036)+.015*swell.rg);
   vec4 fine=texture2D(field,uv*vec2(.28,.72)+t*vec2(.035,-.05)+.019*chop.rg);
   vec2 slope=(swell.rg-.5)*.32+(chop.rg-.5)*.24+(fine.rg-.5)*.145;
   slope.x*=.59;
   // Same harmonic coastline used by the beach mesh. A bright bed of
   // sand grades into submerged lava fields and open Jeju-blue water.
   vec2 q=uv/vec2(16.,9.35);
   float theta=atan(q.y,q.x);
   float radius=1.+.046*sin(5.*theta+.1)+.027*cos(7.*theta)+.021*sin(12.*theta+2.);
   // Match the Seobin cove profile in seobin.js, including the
   // shallow sand tongues visible through the clear water.
   float cove=smoothstep(.47,.8,theta)*(1.-smoothstep(1.32,1.6,theta));
   float apron=cove*(.203+.023*cos(theta*9.+.68)+.012*sin(theta*19.));
   float bank=(length(q)/radius-1.065-apron)*11.8;
   vec4 reef=texture2D(field,uv*.063+slope*.048);
   float channel=smoothstep(1.8,21.,bank+1.8*reef.b+2.2*reef.a);
   float shelf=1.-smoothstep(.25,7.6,bank);
   float rock=smoothstep(.5,.85,reef.a+.22*(chop.a-.5)+.085*fine.b)*shelf*smoothstep(.0,1.7,bank);
   float tide=swell.b*.6+chop.b*.32+fine.b*.08;
   vec3 blue=mix(vec3(.009,.56,.61),vec3(.004,.278,.646),channel);
   blue=mix(blue,vec3(.013,.195,.448),smoothstep(7.,33.,bank));
   blue=mix(blue,vec3(.137,.839,.695),shelf*(.64+.44*reef.b));
   blue=mix(blue,vec3(.19,.88,.733),1.-smoothstep(-.14,1.52,bank+.34*tide));
   vec3 lagoon=mix(vec3(.75,.979,.884),vec3(.036,.827,.69),smoothstep(.08,1.91,bank+.39*(tide-.55)));
   lagoon=mix(lagoon,vec3(.008,.535,.69),smoothstep(1.66,6.9,bank+reef.a));
   blue=mix(blue,lagoon,cove*(1.-smoothstep(3.,8.,bank)));
   blue*=1.-rock*(.47-.27*cove);
   blue*=.88+.22*reef.b+.105*(swell.a-.5)+.32*(tide-.5);
   // Moving, refracted caustic filaments on the shallows.
   float c=abs(swell.g+chop.r+.26*fine.g-1.13);
   float caustic=1.-smoothstep(.0,.085+.31*fwidth(c),c);
   blue+=vec3(.11,.125,.081)*caustic*shelf*(.32+reef.b);
   vec3 normal=normalize(vec3(slope.x,1.,slope.y));
   vec3 eye=normalize(cameraPosition-p);
   float incidence=max(0.,dot(normal,eye));
   float fresnel=.037+.81*pow(1.-incidence,4.);
   vec3 refl=reflect(-eye,normal);
   float skyTone=smoothstep(.0,.65,refl.y);
   vec3 mirror=mix(vec3(.61,.923,1.),vec3(.055,.56,1.),skyTone);
   vec3 sunset=mix(vec3(.055,.331,.454),vec3(.22,.145,.37),channel);
   sunset+=vec3(.68,.171,.046)*exp(-depth*12.);
   mirror=mix(mirror,mix(vec3(1.,.57,.26),vec3(.45,.24,.57),skyTone),eve);
   vec3 col=mix(mix(blue,sunset+.15*blue,eve),mirror,fresnel*.75);
   col+=vec3(.03,.085,.128)*(slope.y*4.+.55*swell.g+.32*chop.a-.41);
   // Irregular glints on crests. Drift is tied to the surface, including
   // the path of reflected light trailing the sun at sunset.
   float spec=clamp(dot(refl,normalize(vec3(.32,.39,-.875))),0.,1.);
   float glimmer=pow(spec,230.);
   float flecks=smoothstep(.065,.17,slope.y+.18*slope.x);
   float sunline=1.-smoothstep(.003,.069+depth*.29,abs(dx+slope.x*.35+slope.y*.074));
   float streak=sunline*(.29+2.5*flecks+.13*chop.a)*(1.-smoothstep(.04,.72,depth));
   col+=mix(vec3(.91,.97,1.)*(glimmer*.95+flecks*.7),vec3(1.,.61,.24)*(streak+.19*flecks),eve);
   // Two wet, broken fronts roll shoreward, break and fade at the tideline.
   float edge=bank+.32*(tide-.5)+.13*(fine.a-.5);
   float cycle=fract(edge*.79+t*.178+.11*swell.a+.04*fine.b);
   float crest=1.-smoothstep(.005,.084+fwidth(cycle)*.18,abs(cycle-.36));
   float froth=crest*smoothstep(.14,.62,fine.a*.45+chop.b*.41+.14*reef.b);
   froth*=1.-smoothstep(.0,1.87,edge);
   froth+=.9*(1.-smoothstep(-.05,.19+.2*chop.a,edge));
   froth+=.25*max(.0,1.-edge)*smoothstep(.37,.78,fine.a);
   // Contact shadow, near reflection and the feathered bow wake follow
   // the moving ferry, even while it turns around in the harbour.
   vec2 posts=abs(uv-vec2(-8.42,8.91)+slope*.45)-vec2(.85,1.95);
   float dockShadow=1.-smoothstep(-.12,.52,max(posts.x,posts.y));
   col*=1.-.49*dockShadow;
   froth*=1.-.92*dockShadow;
   vec2 delta=uv-hull.xy-slope*.51;
   vec2 local=mat2(hull.z,hull.w,-hull.w,hull.z)*delta;
   float under=length(local/vec2(1.6,.72));
   col*=1.-.47*(1.-smoothstep(.54,1.38,under));
   float radial=length((delta-vec2(.08,.56))*vec2(.62,1.7));
   col=mix(col,vec3(.58,.86,.96),.21*(1.-smoothstep(.1,1.48,radial))*smoothstep(.33,.8,chop.r));
   float trail=abs(abs(local.y)-.47+.184*local.x+.36*(chop.b-.5));
   float wake=(1.-smoothstep(.015,.10+.115*fine.a,trail))*smoothstep(-4.74,-1.41,local.x)*(1.-smoothstep(-.8,.94,local.x));
   froth+=speed*wake*(.75+fine.a*.45);
   col=mix(col,mix(vec3(.884,1.,1.),vec3(.915,.725,.634),eve),clamp(froth,.0,1.)*.95);
   // Haze softens the horizon but leaves a recognizable water line.
   if(sy<limit+.086)col=mix(atmosphere(sy),col,smoothstep(limit-.006,limit+.084,sy));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }
`;
