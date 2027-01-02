import * as T from 'three';

// The shrimp and the lifted tangle form a readable silhouette at map scale.
// All the pieces use the same baked colour pipeline as the storefronts.
export function createJjamppong(kit,parent){
  const {put,group,geo,bar}=kit;
  const {sin,cos,PI}=Math, V=T.Vector3;
  const cream='#fff4dc', lacquer='#ed4020', saffron='#ffb239';
  function lathe(color,profile){
    return put(parent,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48),color,0,0,0);
  }
  function oval(g,x,y,z,w,h,d,color,spin=0){
    const o=put(g,geo('seafoodOval',()=>new T.SphereGeometry(1,12,8)),color,x,y,z,w,h,d);
    o.rotation.z=spin;
    return o;
  }
  function strand(points,radius,color,n=16){
    const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
    put(parent,new T.TubeGeometry(curve,n,radius,7),color,0,0,0);
  }

  // A turned porcelain foot, lacquer, gilt stripe and rolled white lip.
  lathe(cream,[[0,0],[.56,0],[.61,.025],[.62,.105],[.57,.15]]);
  lathe(lacquer,[[.57,.13],[.66,.145],[.81,.209],[.99,.322],[1.16,.48],[1.28,.638],[1.42,.898]]);
  lathe('#ffd47d',[[1.292,.652],[1.316,.694]]);
  lathe(cream,[[1.343,.768],[1.412,.795],[1.465,.837],[1.472,.893],[1.452,.944],
    [1.411,.976],[1.359,.981],[1.309,.964],[1.277,.926],[1.263,.854]]);
  lathe('#ab2815',[[1.271,.899],[1.20,.906]]);
  lathe('#f4480d',[[1.21,.905],[.95,.913],[.25,.918],[0,.918]]);

  // Two lacquered sticks pinch the fold of the noodles.
  const stick=new V(.961,.234,-.14).normalize();
  for(const side of [-1,1]){
    const origin=new V(-.25,1.924-.019*side,.091*side);
    const at=t=>origin.clone().addScaledVector(stick,t).add(new V(0,-side*t*.063,side*t*.037)).toArray();
    bar(parent,at(0),at(1.95),.059,'#763321',12);
    oval(parent,...at(0),.06,.06,.06,'#763321');
    bar(parent,at(1.46),at(1.98),.07,'#492131',12);
    for(const t of [1.51,1.62,1.93])bar(parent,at(t),at(t+.035),.072,'#ffbf58',12);
  }
  const pasta=['#ffd16c','#ffb23a','#ffda75','#ffbf45','#ffdc83'];
  for(let i=0;i<5;i++){
    const x=-.112+i*.125, y=2.091+.032*i, bend=sin(i*2.1);
    strand([[x+.06,.9,-.55],[x+.12,1.33,-.26],[x,1.92,-.18],[x,y-.045,-.125],
      [x,y,0],[x+.015,y-.054,.139],[x+.03,1.84,.194],[x+.045*bend,1.4,.215+.05*bend],
      [x+.025,1.145,.34],[x*1.37,.964,.46],[x*.94,.848,.56]],.066,pasta[i],32);
  }
  for(let i=0;i<5;i++){
    const z=.32+i*.143;
    strand([[-.74,.91,z-.37],[-.51,.982,z-.032],[-.28,1.02,z+.032],[.046,1.071-.015*i,z],
      [.386,1.003,z-.04],[.502,.964,z-.198],[.56,.85,z-.34]],.066,pasta[(i*3)%5]);
  }

  // Shell segments follow a common arc with a taper toward the fan.
  const shrimp=group(parent,-.76,1.365,.26,1,-.20);
  const arcStart=-3.06, step=.74;
  const atShell=a=>[.358*cos(a),.358*sin(a),0];
  for(let i=0;i<6;i++){
    const a=arcStart+step*i;
    const r=.222-i*.021;
    const q=a+step*.49;
    oval(shrimp,...atShell(q),r,.208-i*.004,r*.94,i%2?'#ff691e':'#ff822b',q);
    if(i<5){
      const t=a+step-.038;
      oval(shrimp,...atShell(t),r*.941,.115,r*.914,'#ffdb9d',t);
    }
  }
  const tail=group(shrimp,...atShell(arcStart+6*step));
  oval(tail,-.125,.101,0,.128,.272,.082,'#f94d14',.62);
  oval(tail,-.221,-.045,0,.12,.25,.084,'#ff6d16',1.72);
  oval(tail,-.12,.104,.06,.03,.147,.025,'#ff9e44',.62);
  oval(tail,-.238,-.045,.064,.024,.136,.022,'#ffb645',1.72);

  // Mussels: dark pair of valves, blue nacre and a warm orange centre.
  function mussel(x,z,scale,turn){
    const shell=group(parent,x,1.005,z,scale,turn);
    shell.rotation.z=-.54;
    for(const side of [-1,1]){
      const valve=group(shell,0,.134,side*.094);
      valve.rotation.x=side*.46;
      oval(valve,0,0,0,.242,.402,.106,'#19273c');
      oval(valve,0,0,side*.028,.216,.369,.091,'#2a4e68');
      oval(valve,0,-.015,side*.053,.184,.32,.077,'#12223d');
      if(side<0)oval(valve,0,.03,.079,.168,.285,.085,'#f6a437');
    }
  }
  mussel(.821,.225,1,-.65);
  mussel(-.345,-.71,.91,.67);
  const ring=put(parent,new T.TorusGeometry(.22,.079,8,24),cream,.583,1.143,.683);
  ring.rotation.set(-.28,.05,.45);
  ring.scale.y=1.12;

  for(const [x,z,twist] of [[-1.003,-.145,.54],[.773,-.415,-.18],[-.285,.68,.7]]){
    const leaves=group(parent,x,.937,z,z>.6?.65:1,twist);
    for(let i=-1;i<2;i++) {
      oval(leaves,i*.126,.159,-Math.abs(i)*.076,.117,.245,.082,
        ['#4cb234','#86d432','#299248'][i+1],-i*.68);
    }
  }
  const onion=geo('greenOnion',()=>new T.TorusGeometry(.079,.031,5,12));
  for(const [x,y,z] of [[.413,.96,.986],[-.695,.98,.685],[.067,1.024,.775],
    [.42,.95,-.453],[.121,.977,-.865],[-1.065,.946,.346],[.868,.96,.563]]){
    const o=put(parent,onion,'#99ce2c',x,y,z);
    o.rotation.set(-.89,.38*sin(x*13),z*7);
    o.scale.y=.72;
  }
  // Chili oil in the red broth.
  const drop=geo('oilDrop',()=>new T.SphereGeometry(1,8,4));
  for(let i=0;i<14;i++){
    const a=i*2.4,r=1.04+.12*sin(i*4);
    put(parent,drop,i%2?saffron:'#ff8913',r*cos(a),.916,r*sin(a),.068,.014,.042);
  }
}
