// One rigid prop centered at the diner's feet. The noodles lift from the
// open center of the broth at (.38, .82, .42).
export function createBistro({T,group,ball,box,cyl,put,torus,bar,pack}, guest) {
  const table=group(guest);
  const wood='#d77a38', honey='#ffbd65', cream='#fff8da', ink='#312937';
  const mint='#00a997', red='#ed3a21', yellow='#ffcc33';
  const {PI,cos,sin}=Math;

  // The curved chair back wraps around the character without crossing its arms.
  for(const s of [-1,1]){
    for(const j of [-1,1]){
      bar(table,[s*.263,.012,j*.176-.07],[s*.236,.284,j*.157-.07],.029,wood);
      ball(table,s*.263,.021,j*.176-.07,.035,.021,.035,mint,0);
    }
    bar(table,[s*.282,.29,-.19],[s*.313,.738,-.33],.027,wood);
  }
  box(table,0,.283,-.05,.70,.081,.512,wood,.039);
  box(table,0,.335,-.05,.68,.065,.498,'#67d6b0',.032);
  box(table,0,.698,-.351,.715,.251,.096,mint,.037);
  for(const side of [-1,1]){
    ball(table,side*.326,.742,-.354,.052,.052,.069,'#b3f6be');
    bar(table,[side*.331,.301,-.225],[side*.349,.702,-.34],.037,mint);
  }
  // Bistro pedestal, rounded wood top and scalloped apron.
  cyl(table,.405,.027,.44,.238,.054,mint,.198,24);
  cyl(table,.405,.236,.44,.069,.385,mint,.053);
  cyl(table,.405,.395,.44,.068,.09,mint,.136);
  box(table,.405,.454,.44,.919,.095,.534,wood,.035);
  box(table,.405,.502,.44,1.01,.076,.62,honey,.037);
  for(let i=-4;i<=4;i++){
    ball(table,.405+i*.095,.443,.702,.048,.044,.014,i%2?cream:'#ff8147',0);
  }
  // A flared vermilion bowl with a ceramic foot, a cream lip and a smile.
  const bowl=group(table,.38,.54,.42);
  cyl(bowl,0,.016,0,.119,.032,cream,.112,24);
  cyl(bowl,0,.067,0,.113,.091,'#bd2015',.211,28);
  cyl(bowl,0,.162,0,.21,.102,red,.266,28);
  cyl(bowl,0,.242,0,.266,.058,red,.288,28);
  torus(bowl,0,.272,0,.278,.014,cream,true);
  const face=group(bowl,0,.172,.241);
  face.rotation.x=-.50;
  for(const s of [-1,1]){
    ball(face,s*.07,.005,-.007,.015,.022,.013,ink);
    ball(face,s*.108,-.02,-.022,.027,.015,.012,'#ffaaa0');
  }
  put(face,new T.TorusGeometry(.031,.007,5,12,.87*PI),ink,0,0,.006).rotation.z=1.065*PI;
  cyl(bowl,0,.274,0,.26,.012,'#fc540f',.268,32);
  // Small curls of noodles, split mussels and a striped shrimp with a fan tail.
  for(let i=0;i<3;i++){
    const arc=new T.TorusGeometry(.119+.033*i,.012,6,20,1.43*PI);
    const noodle=put(bowl,arc,'#ffdd71',0,.282,0);
    noodle.rotation.order='YXZ';
    noodle.rotation.set(PI/2,i*1.99,0);
  }
  for(const s of [-1,1]){
    const mussel=group(bowl,s*.163,.298,-.09,1,-s*.8);
    ball(mussel,0,.012,-.01,.064,.092,.022,'#233851').rotation.x=-.41;
    ball(mussel,0,.016,.01,.046,.067,.018,'#476783').rotation.x=-.41;
    ball(mussel,0,.003,.034,.046,.042,.033,yellow);
  }
  const shrimp=group(bowl,.156,.29,.109,1,.47);
  for(let i=0;i<7;i++){
    const a=.1+i*.391, r=.039-i*.0025;
    ball(shrimp,.078*cos(a),.086*sin(a),0,r,r,r,i%2?'#ffc392':'#ff6940');
  }
  for(const s of [-1,1]){
    ball(shrimp,-.097,.034,s*.017,.042,.013,.018,'#ff512c').rotation.y=s*.36;
  }
  for(let i=0;i<10;i++){
    const a=i*2.43, r=.105+.037*(i%3);
    box(bowl,r*cos(a),.299,r*sin(a),.041,.034,.025,
      ['#569625','#9ed337','#fff3ac'][i%3]).rotation.set(.31,a,.57);
  }
  pack(table);
  return {table};
}

// Both lacquered sticks share a rigid pivot. The paw slides naturally along
// their length as the diner lifts the tips from the soup toward the mouth.
export function createNoodles({T,group,cyl,ball,put,pack},table){
  const {sin,cos,PI}=Math, V=T.Vector3;
  const grip=group(table);
  for(const side of [-1,1]){
    const stick=group(grip,side*.021,0,0);
    stick.rotation.z=-side*.062;
    cyl(stick,0,.189,0,.0085,.378,'#873824',.014,10);
    ball(stick,0,0,0,.0085,.009,.0085,'#873824',0);
    cyl(stick,0,.476,0,.014,.196,'#b62325',.017,10);
    for(const y of [.39,.532,.556]){
      cyl(stick,0,y,0,.018,.012,'#ffc238',.018,10);
    }
  }
  pack(grip);
  const up=new V(0,1,0), direction=new V(), tip=new V();
  const strands=3, steps=22, sides=7;
  const shape=new T.BufferGeometry(), indices=[];
  const points=new T.Float32BufferAttribute(new Float32Array(strands*(steps+1)*sides*3),3);
  const normals=new T.Float32BufferAttribute(new Float32Array(points.array.length),3);
  shape.setAttribute('position',points);
  shape.setAttribute('normal',normals);
  const path=Array.from({length:steps+1},()=>new V());
  const circle=Array.from({length:sides},(_,j)=>[cos(2*PI*j/sides),sin(2*PI*j/sides)]);
  for(let s=0;s<strands;s++){
    for(let i=0;i<steps;i++){
      const base=(s*(steps+1)+i)*sides;
      for(let j=0;j<sides;j++){
        const k=base+j, l=base+(j+1)%sides;
        indices.push(k,l,k+sides,l,l+sides,k+sides);
      }
    }
  }
  shape.setIndex(indices);
  const noodles=put(table,shape,'#ffcf38',0,0,0);
  noodles.frustumCulled=noodles.castShadow=noodles.receiveShadow=false;
  const tangent=new V(), across=new V(), depth=new V();
  return (bite,time,mouth,paw)=>{
    const lift=Math.max(0,Math.min(1,bite));
    const arc=sin(PI*lift);
    tip.set(.38+lift*(mouth.x+.029-.38)+.03*arc,
      .82+lift*(mouth.y-.024-.82)+.064*arc,
      .42+lift*(mouth.z+.025-.42)+.026*arc);
    grip.position.copy(tip);
    grip.quaternion.setFromUnitVectors(up,direction.subVectors(paw,tip).normalize());
    noodles.visible=lift>.005;
    if(!noodles.visible)return;
    // The last few rings slip through the tips and into the mouth. Build all
    // three tubes in one buffer, reusing their ring frames on every bite.
    const contact=T.MathUtils.smoothstep(lift,.79,.995);
    const size=T.MathUtils.smoothstep(lift,0,.18);
    let k=0;
    for(let s=0;s<strands;s++){
      const side=s-1, phase=2.1*s-13*time;
      for(let i=0;i<=steps;i++){
        const u=Math.min(1,i/(steps-2)), end=Math.max(0,(i-steps+2)*.5);
        const curve=sin(PI*u), wave=(.006+.01*curve)*size;
        const spread=size*(1-.78*u)*(1-end);
        path[i].set(
          .38+(tip.x-.38)*u-.038*curve*lift+.036*side*spread,
          .812+(tip.y-.812)*u-.012*curve*lift,
          .42+(tip.z-.42)*u+.024*curve*lift+.013*spread*(s===1?-1:1)
        );
        path[i].x+=wave*sin(phase+15*u)*curve;
        path[i].z+=wave*cos(phase+13*u)*curve;
        if(end>0){
          path[i].x-=.012*end*size;
          path[i].y+=.006*end*size;
          path[i].lerp(mouth,end*contact);
        }
      }
      for(let i=0;i<=steps;i++){
        tangent.subVectors(path[Math.min(i+1,steps)],path[Math.max(0,i-1)]).normalize();
        across.set(tangent.y,-tangent.x,0).normalize();
        depth.crossVectors(tangent,across);
        const p=path[i], radius=.011*size*(1-.42*(i/steps)**4);
        for(let j=0;j<sides;j++){
          const c=circle[j][0], d=circle[j][1];
          const nx=c*across.x+d*depth.x, ny=c*across.y+d*depth.y, nz=d*depth.z;
          normals.setXYZ(k,nx,ny,nz);
          points.setXYZ(k++,p.x+radius*nx,p.y+radius*ny,p.z+radius*nz);
        }
      }
    }
    points.needsUpdate=true;
    normals.needsUpdate=true;
  };
}
