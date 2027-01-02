import * as T from 'three';

const {cos,sin,PI}=Math, TAU=2*PI;

// The cookie stamp and paper print are tiny vector stencils. Map the latter
// to the taper of the tub, so it stays attached as the sign bobs and turns.
function ink(put,g,color,tub){
  const xyz=[],faces=[];
  function vertex(u,v){
    if(tub){
      const r=.702+.115*v;
      xyz.push(r*sin(u/r),v,r*cos(u/r));
    }else xyz.push(u,v,.077);
  }
  function oval(x,y,w,h,r=0,n=16){
    const start=xyz.length/3;
    if(!r){
      vertex(x,y);
      for(let i=0;i<n;i++){
        vertex(x+w*cos(TAU*i/n),y+h*sin(TAU*i/n));
        faces.push(start,start+1+i,start+1+(i+1)%n);
      }
      return;
    }
    for(let i=0;i<n;i++){
      const a=TAU*i/n,k=start+i*2,l=start+(i+1)%n*2;
      vertex(x+w*cos(a),y+h*sin(a));
      vertex(x+r*w*cos(a),y+r*h*sin(a));
      faces.push(k,l,k+1);
      faces.push(l,l+1,k+1);
    }
  }
  function line(x,y,u,v,w){
    const h=.5*w/Math.hypot(u-x,v-y),a=(y-v)*h,b=(u-x)*h,k=xyz.length/3;
    vertex(x-a,y-b);vertex(u-a,v-b);vertex(u+a,v+b);vertex(x+a,y+b);
    faces.push(k,k+1,k+2,k,k+2,k+3);
  }
  function letter(x,y,s,routes){
    for(const route of routes){
      if(!tub)for(let i=0;i<route.length;i+=2){
        oval(x+s*route[i],y-s*route[i+1],s*.825,s*.825,0,8);
      }
      for(let i=2;i<route.length;i+=2){
        line(x+s*route[i-2],y-s*route[i-1],x+s*route[i],y-s*route[i+1],1.65*s);
      }
    }
  }
  if(tub){
    // Dalkom Aje's round badge, scalloped hair, bow tie and stars.
    oval(0,.837,.171,.171,.91,32);
    for(let i=-3;i<=3;i++){
      const x=.136*sin(.615*i),y=.837+.136*cos(.615*i);
      for(let j=0;j<5;j++){
        const a=j*TAU/5;
        line(x,y,x+.019*sin(a),y+.019*cos(a),.012);
      }
    }
    oval(0,.837,.069,.078,.855,20);
    for(let i=-2;i<=2;i++)oval(i*.027,.882+.011*cos(i*1.9),.032,.033,0,9);
    for(const s of [-1,1]){
      oval(.027*s,.838,.006,.009,0,8);
      oval(.018*s,.742,.019,.014,0,8);
      line(.034*s,.752,.072*s,.732,.012);
      line(.051*s,.744,.051*s,.698,.016);
      line(.018*s,.799,0,.791,.008);
    }
    // 달콤아재
    const y=.639,s=.013;
    letter(-.297,y,s,[[5,0,0,0,0,4,5,4],[7,-.7,7,5],[7,2,9,2],[0,6.4,7,6.4,7,8.7,0,8.7,0,11,8,11]]);
    letter(-.135,y,s,[[0,0,8,0,8,4],[0,2.5,8,2.5],[4,3,4,5],[-1,5,9,5],[0,7.4,8,7.4,8,10.6,0,10.6,0,6.9]]);
    oval(.059,.582,.043,.064,.52,16);
    letter(.018,y,s,[[8,-.7,8,11],[8,4,10,4]]);
    letter(.175,y,s,[[-1,0,5,0],[2,0,2,4,-1,9],[2,4,5,9],[6.5,0,6.5,10],[6.5,4,9.5,4],[9.5,-.5,9.5,11]]);
  }else{
    // 안녕 / 우도, in two rows of toasted lettering.
    oval(-.156,.07,.07,.071,.44,20);
    letter(-.225,.14,.022,[[8,-1,8,6],[8,2,10,2],[1,5,1,9,9.5,9]]);
    letter(.037,.14,.022,[[0,-.5,0,4,5,4],[4,0,8,0],[4,2.5,8,2.5],[8,-1,8,5]]);
    oval(.128,-.031,.086,.05,.42,20);
    oval(-.13,-.198,.093,.055,.42,20);
    letter(-.221,-.145,.022,[[-1,6.5,9.5,6.5],[4.25,6.5,4.25,10.5]]);
    letter(.041,-.152,.022,[[8,0,0,0,0,5,8,5],[4,5,4,9],[-1,9,9,9]]);
  }
  const decal=new T.BufferGeometry();
  decal.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  decal.setIndex(faces);decal.computeVertexNormals();
  put(g,decal,color,0,0,0);
}

// Vertical flutes from the star nozzle narrow into a folded, off-centre tip.
// Each ring has its own radius, so the thick folds at the base stay rounded.
function softServe(put,g,citrus){
  const profile=[[.94,.541],[1.1,.548],[1.21,.525],[1.27,.47],[1.315,.48],[1.38,.503],
    [1.465,.487],[1.54,.405],[1.575,.402],[1.645,.422],[1.734,.414],[1.8,.345],
    [1.847,.326],[1.886,.346],[1.934,.344],[2.025,.304],[2.146,.253],[2.264,.199],
    [2.34,.151],[2.395,.106],[2.43,.06],[2.445,.024],[2.447,.002]];
  const points=[],count=48,ids=[[],[],[]];
  for(let i=0;i<profile.length;i++){
    const [y,r]=profile[i],t=i/(profile.length-1),bend=Math.max(0,(y-2.01)/.44);
    for(let j=0;j<count;j++){
      const a=TAU*j/count,angle=a+t*1.44;
      const petal=(.5+.5*cos(8*a))**.56;
      const R=r*(.827+.215*petal);
      const x=(citrus?1:-1)*(.188*bend**2+.036*sin(t*8));
      points.push(x+R*cos(angle),y+.052*sin(angle+6*t)*(1-bend)-.043*bend**6,R*sin(angle)-.048);
      if(i===profile.length-1)continue;
      const k=i*count+j,l=i*count+(j+1)%count;
      const groove=j%6===2||j%6===3;
      const syrup=citrus&&groove&&i<(j%12<6?20:15)+sin(3*j);
      ids[syrup?2:groove?1:0].push(k,k+count,l,l,k+count,l+count);
    }
  }
  const surface=new T.BufferGeometry();
  surface.setAttribute('position',new T.Float32BufferAttribute(points,3));
  surface.setIndex(ids.flat());surface.computeVertexNormals();
  const colors=citrus?['#fff6dc','#ffe4aa','#ffa513']:['#ffdeaf','#e4af77'];
  colors.forEach((color,i)=>{
    const part=new T.BufferGeometry(),map=new Map(),xyz=[],norm=[];
    const normals=surface.attributes.normal.array;
    part.setIndex(ids[i].map(k=>{
      if(!map.has(k)){
        map.set(k,map.size);
        xyz.push(points[3*k],points[3*k+1],points[3*k+2]);
        norm.push(normals[3*k],normals[3*k+1],normals[3*k+2]);
      }
      return map.get(k);
    }));
    part.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    part.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    put(g,part,color,0,0,0);
  });
}

export function createGelato({put,group,cyl},parent){
  const lathe=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),40);
  const tub=lathe([[.01,.018],[.664,.018],[.689,.03],[.693,.048],[.807,1.04],[.775,1.049],[.738,1.019]]);
  const rim=lathe([[.798,1.01],[.833,1.02],[.847,1.048],[.838,1.076],[.813,1.09],[.782,1.08],[.767,1.06],[.766,1.018]]);
  const sphere=new T.SphereGeometry(1,8,5),rice=new T.SphereGeometry(1,6,4);
  const fleck=new T.CircleGeometry(1,7);
  // The souvenir biscuit is cut to the island outline, then stamped on its flat face.
  const outline=[
    [-.25,-.443],[-.331,-.347],[-.329,-.249],[-.395,-.179],[-.36,-.111],
    [-.412,.011],[-.377,.128],[-.301,.161],[-.266,.23],[-.202,.228],[-.268,.344],
    [-.234,.426],[-.13,.489],[-.054,.47],[.022,.394],[.083,.393],[.124,.296],
    [.086,.235],[.236,.233],[.28,.196],[.31,.15],[.335,.041],[.309,-.026],
    [.365,-.107],[.355,-.195],[.32,-.231],[.345,-.359],[.277,-.463],
    [.141,-.434],[.044,-.469],[-.12,-.448]
  ].map(([x,y])=>new T.Vector2(x,y));
  const cookie=new T.Shape(outline.flatMap((pt,i)=>{
    const next=outline[(i+1)%outline.length];
    return [.22,.78].map(w=>pt.clone().lerp(next,w));
  }));
  const toast=new T.ExtrudeGeometry(cookie,{depth:.07,bevelThickness:.031,bevelSize:.021,bevelSegments:2});
  const pulp=new T.BufferGeometry(),pulpPts=[],pulpIds=[];
  for(let i=0;i<=8;i++){
    const a=.023+i*(TAU/10-.046)/8,r=.397-.015*cos(PI*i/4);
    pulpPts.push(.048*cos(a),.048*sin(a),.044,r*cos(a),r*sin(a),.044);
    const j=i*2;if(i)pulpIds.push(j-2,j-1,j,j,j-1,j+1);
  }
  pulp.setAttribute('position',new T.Float32BufferAttribute(pulpPts,3));
  pulp.setIndex(pulpIds);pulp.computeVertexNormals();
  for(const citrus of [true,false]){
    const side=citrus?-1:1;
    const cup=group(parent,side*.852,.012,citrus?-.108:.037,citrus ? .943 : 1,-side*.065);
    cup.rotation.z=-side*.017;
    put(cup,tub,'#fffaf0',0,0,0);
    put(cup,rim,'#fffdf5',0,0,0);
    ink(put,cup,'#3e251e',true);
    cyl(cup,0,1.038,0,.77,.052,citrus?'#ffab19':'#bf733d',.768,32);
    softServe(put,cup,citrus);
    const stamp=group(cup,side*.023,1.503,.565,.948);
    stamp.rotation.x=-.18;
    stamp.rotation.z=side*.043;
    put(stamp,toast,'#ffca78',0,0,-.035);
    ink(put,stamp,'#813412',false);
    for(let j=0;j<24;j++){
      const t=TAU*j/24,a=.313*cos(t),b=.37*sin(t);
      if(b>.206||Math.abs(a)<.275)continue;
      put(stamp,fleck,'#d58940',a,b,.07,.014+.004*cos(j*4),.013);
    }
    for(let i=0;i<7;i++){
      const x=-.087+.106*cos(7.3*i)*sin(2.5*i),y=.323+.098*sin(3.68*i);
      put(stamp,fleck,i%2?'#ed9b47':'#ffdf9a',x,y,.07,.016,.012);
    }
    const toppings=citrus?['#ff9612','#ffbf24','#f6850b']:['#842b1b','#ffcd7e','#a03c24','#da8744'];
    for(let i=0;i<28;i++){
      const a=i*2.397,r=.629+.036*sin(i*5.4),y=1.113+.077*sin(i*1.73);
      if(sin(a)>.812)continue;
      const piece=put(cup,sphere,toppings[i%toppings.length],r*cos(a),y,r*sin(a),.132,.094,.102);
      piece.rotation.set(.263*cos(i),-a,.55*sin(i*7.11));
    }
    for(let j=-3;j<=3;j++){
      const a=PI/2+j*.27;
      put(cup,sphere,toppings[(j+3)%toppings.length],.696*cos(a),1.088+.011*cos(6.9*j),.696*sin(a),.101,.063,.066).rotation.y=PI/2-a;
    }
    if(citrus){
      // Sun-dried cross section with membranes, pith and peel.
      const orange=group(cup,-.573,1.476,-.046,1.015,.159);
      orange.rotation.x=-.24;
      for(const [r,d,c] of [[.456,.068,'#f77c0b'],[.421,.079,'#ffe5a3']]){
        cyl(orange,0,0,0,r,d,c,r,36).rotation.x=PI/2;
      }
      for(let i=0;i<10;i++){
        const segment=group(orange);
        segment.rotation.z=i*TAU/10;
        put(segment,pulp,i%2?'#ff940d':'#ffb71d',0,0,0);
        for(let k=0;k<3;k++){
          const a=.148+k*.146,r=.235+.048*sin(k*2.9+7*i);
          const glint=put(segment,fleck,k%2?'#ffc431':'#ffce52',r*cos(a),r*sin(a),.047,.082,.014);
          glint.rotation.z=a;
        }
      }
    }else{
      // A fanned wafer with individually raised puffed rice.
      const fan=group(cup,.622,1.445,-.019,1,-.22);
      fan.rotation.z=-.635;
      put(fan,new T.SphereGeometry(1,16,10),'#ecc68c',0,0,0,.369,.516,.072);
      for(let i=0;i<61;i++){
        const a=i*2.399,t=Math.sqrt(i/61);
        const grain=put(fan,rice,['#ffefd0','#fff9e1','#ffe0af'][i%3],
          .339*t*cos(a),.49*t*sin(a),.059*Math.sqrt(1-t*t),.078,.05,.048);
        grain.rotation.z=sin(13*i)*1.45;
      }
    }
  }
}
