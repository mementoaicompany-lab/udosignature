// Udo's little speedboat. +X is the bow, Y=0 the loaded waterline.
// Both passengers and the skipper are rigid so turns cost one draw call.
export function buildJetboat(kit,scene){
  const {T,group,geo,box,bar,put,pack}=kit;
  const boat=group(scene);
  const navy='#15273e',rubber='#263952',ivory='#fff9e7',orange='#ff7108',
    mango='#ffae08',lemon='#ffdc40',red='#fa3328',chrome='#aad8e1';
  const orb=(g,x,y,z,w,h,d,c,n=8)=>put(g,geo('jet-round-'+n,
    ()=>new T.SphereGeometry(1,n,n/2)),c,x,y,z,w,h,d);
  const line=(a,b,r,c)=>bar(boat,a,b,r,c,6);

  // The sponsons rise and taper into one continuous U at the stem.
  // All the rubber and piping bands share the same smooth section normals.
  const rail=[[-1.295,.23,.423],[-1.243,.23,.423],[-1.14,.23,.423],
    [-.76,.23,.427],[-.25,.234,.43],[.24,.245,.427],[.64,.277,.402],
    [.925,.324,.34],[1.127,.386,.243],[1.265,.435,.13],[1.31,.45,0]];
  rail.push(...rail.slice(0,-1).reverse().map(([x,y,z])=>[x,y,-z]));
  const sections=rail.map(([x,y,z],i)=>{
    const a=rail[Math.max(0,i-1)],b=rail[Math.min(rail.length-1,i+1)];
    const t=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const out=new T.Vector3(-t.z,0,t.x).normalize();
    const up=new T.Vector3().crossVectors(out,t);
    const k=Math.min(i,rail.length-1-i);
    return {p:new T.Vector3(x,y,z),out,up,t,r:k===0?.006:k===1?.13:.19};
  });
  let angle=-150;
  for(const [paint,arcs] of [[navy,[-110,-68]], [ivory,[-47,-32]],
    [red,[-14]],[rubber,[0,9]],[ivory,[16]],[orange,[40,62]],
    [mango,[81,104]],[orange,[135]],[navy,[165,189,210]]]){
    const xyz=[],normals=[],faces=[];
    for(const deg of [angle,...arcs]){
      const q=deg*Math.PI/180;
      for(const [i,{p,out,up,t,r}] of sections.entries()){
        const n=out.clone().multiplyScalar(Math.cos(q)).addScaledVector(up,Math.sin(q));
        const j=xyz.length/3;
        xyz.push(...p.clone().addScaledVector(n,r).toArray());
        n.addScaledVector(t,Math.sign(i-10)*(.19-r)*18).normalize();
        normals.push(...n.toArray());
        if(i&&j>=sections.length){
          const h=j-sections.length;
          faces.push(h-1,h,j,j,j-1,h-1);
        }
      }
    }
    const skin=new T.BufferGeometry();
    skin.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    skin.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    skin.setIndex(faces);
    put(boat,skin,paint,0,0,0);
    angle=arcs[arcs.length-1];
  }

  // Keel, raised foredeck, seat cushions and grab lines.
  box(boat,-.158,.077,0,2.11,.324,1.04,navy,.15);
  orb(boat,.823,.21,0,.60,.175,.409,ivory,12).rotation.z=.32;
  orb(boat,.99,.39,0,.38,.103,.324,mango,12).rotation.z=.22;
  box(boat,-.15,.266,0,1.927,.127,.684,rubber,.057);
  box(boat,-.56,.359,0,.45,.188,.745,ivory,.067);
  box(boat,-.06,.415,0,.102,.35,.45,ivory,.05);
  line([-.28,.611,-.188],[-.28,.611,.188],.026,chrome);
  for(const s of [-1,1])line([-.28,.611,s*.175],[-.337,.364,s*.175],.024,navy);
  box(boat,-.863,.426,0,.15,.38,.803,ivory,.071).rotation.z=.18;
  box(boat,-.958,.432,0,.105,.338,.685,navy,.05).rotation.z=.18;
  for(const s of [-1,1]){
    for(const x of [-.98,-.2,.585]){
      orb(boat,x,.418+Math.max(x,0)*.048,s*.445,.069,.035,.062,navy);
    }
    for(const x of [-.98,-.2]){
      const a=[x,.43,s*.448],b=[x+.384,.492,s*.467],c=[x+.78,x>-.8?.459:.43,s*.445];
      line(a,b,.018,ivory);line(b,c,.018,ivory);
    }
  }
  // A compact waterjet with a bright red cowling and paired outlets.
  box(boat,-1.232,.304,0,.46,.395,.49,navy,.114);
  box(boat,-1.218,.47,0,.412,.141,.48,red,.069);
  box(boat,-1.224,.544,0,.223,.033,.302,ivory,.015);
  for(const s of [-1,1]){
    line([-1.24,.113,s*.129],[-1.48,.108,s*.129],.091,chrome);
    line([-1.48,.108,s*.129],[-1.497,.108,s*.129],.068,navy);
  }
  // Swept blue console glass, with a reflected band of sky.
  box(boat,.61,.413,0,.32,.29,.557,ivory,.082).rotation.z=.25;
  box(boat,.6,.588,0,.117,.232,.558,'#226091',.052).rotation.z=.48;
  box(boat,.642,.657,0,.024,.043,.493,'#91e7ff',.011).rotation.z=.48;
  line([.535,.686,-.257],[.535,.686,.257],.022,navy);
  line([.438,.524,-.224],[.438,.524,.224],.033,navy);

  // The skipper steers. Each guest holds the rail and waves outwards.
  function rider(x,y,z,side,cap,jersey,skin){
    const person=group(boat,x,y,z);
    const head=group(person,-.052,.263,0,1,-side*.82);
    orb(person,-.021,0,0,.164,.214,.166,jersey);
    orb(person,.017,-.02,0,.17,.185,.19,side?red:mango);
    orb(person,.024,-.033,0,.169,.042,.195,navy);
    for(const s of [-1,1]){
      orb(person,.128,.05,.089*s,.065,.105,.063,side?lemon:orange);
      const shoulder=[-.014,.046,.146*s];
      const hand=side===s?[-.139,.475,.355*s]:[.243,.039,.139*s];
      bar(person,shoulder,hand,.048,jersey,6);
      orb(person,...hand,.064,.07,.064,skin);
    }
    orb(head,-.043,.033,0,.196,.187,.189,navy,10);
    orb(head,.045,0,0,.164,.159,.176,skin,10);
    orb(head,-.019,.13,0,.215,.143,.209,cap,10);
    orb(head,.129,.116,0,.155,.032,.193,cap);
    for(const s of [-1,1]){
      orb(head,.194,.017,.066*s,.019,.033,.019,navy,6);
      orb(head,.168,-.037,.106*s,.015,.021,.025,'#fa7261',6);
    }
    orb(head,.201,-.053,0,.014,.029,.032,navy,6);
  }
  rider(.169,.501,0,0,ivory,'#117acc','#f0a375');
  rider(-.523,.572,.215,1,lemon,'#16bfae','#ffc197');
  rider(-.523,.572,-.215,-1,'#ff6199',ivory,'#f4b084');
  const shell=pack(boat);
  shell.castShadow=shell.receiveShadow=false;
  shell.material=shell.material.clone();
  shell.material.roughness=.32;
  return boat;
}
