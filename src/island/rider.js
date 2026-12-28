import {makeTtol} from './ttol.js';
import {createBistro,createNoodles} from './bistro.js';
import {createSweets} from './sweets.js';

/* 똘똘씨 and the single-seat pink Coco. Local +X is forward. */
export function createRider(kit) {
  const {T, scene, group, put, ball, box, cyl, bar, torus, pack} = kit;
  const root = group(scene);
  const ink = '#202642', tire = '#1d2132', steel = '#9cb8d7', cream = '#fff5d7';
  const pink = '#ff5399', fur='#ffb469', hoof='#753e2a';
  const {smoothstep:step,lerp:mix}=T.MathUtils, V=T.Vector3;
  const {sin, cos, PI} = Math;
  const radius = .274;
  // Pack only rigid parts. Keep the joints free to rotate independently.
  function rigid(parent, build) {
    const part = group(parent);
    build(part);
    pack(part);
  }
  const wheels = [-.63, .63].map(x => {
    const wheel = group(root, x, radius, 0);
    rigid(wheel, g => {
      torus(g, 0, 0, 0, .202, .072, tire);
      cyl(g, 0, 0, 0, .179, .104, steel).rotation.x = PI/2;
      for (const side of [-1,1]) {
        torus(g, 0, 0, .056*side, .145, .02, cream);
        for (let j=0; j<5; j++) {
          const a = 2*PI*j/5;
          bar(g, [0,0,.059*side], [.14*cos(a),.14*sin(a),.059*side], .014, cream);
        }
      }
    });
    return wheel;
  });
  const suspension = group(root);
  rigid(suspension, g => {
    // The pink cowl, fat wheel arches, black step-through and matching box
    // echo the real bike. The side stripe remains legible from the wide shot.
    for (const side of [-1,1]) {
      const fender = new T.TorusGeometry(.306, .058, 8, 24, .87*PI);
      const arc = put(g, fender, pink, .63*side, radius, 0, 1, 1, 2.28);
      arc.rotation.z = side>0 ? .31 : .09;
      const z = .126*side;
      bar(g,[.63,.274,z],[.447,.91,z],.043,ink);
      bar(g,[-.63,.274,z],[-.387,.645,z],.04,steel);
      bar(g,[-.63,.274,z],[-.21,.296,z],.054,ink);
      for (const x of [-.63,.63]) {
        ball(g,x,radius,z,.072,.072,.044,ink);
        ball(g,x,radius,z*1.3,.033,.033,.018,cream);
      }
    }
    box(g,-.017,.288,0,.831,.119,.404,ink,.05);
    box(g,-.25,.535,0,.56,.376,.414,pink,.108);
    box(g,-.208,.718,0,.683,.14,.453,ink,.069);
    box(g,-.65,.673,0,.49,.065,.304,ink,.03);
    box(g,-.702,.865,0,.437,.36,.426,ink,.149);
    box(g,-.793,.861,0,.292,.072,.452,pink,.035);
    ball(g,-.906,.536,0,.059,.045,.099,'#ff493c');
    bar(g,[.301,.304,0],[.454,.994,0],.081,ink);
    box(g,.486,.704,0,.099,.31,.307,pink,.045).rotation.z = -.264;
    bar(g,[.443,.925,0],[.648,.925,0],.131,ink,18);
    bar(g,[.646,.925,0],[.667,.925,0],.109,steel,20);
    ball(g,.66,.925,0,.044,.095,.095,'#fffcb0');
    bar(g,[.453,1.043,-.359],[.453,1.043,.359],.043,ink);
    for (const side of [-1,1]) {
      ball(g,.536,.888,.143*side,.048,.039,.038,'#ffab22');
      bar(g,[.465,1.046,.202*side],[.551,1.223,.305*side],.016,ink);
      ball(g,.555,1.229,.305*side,.058,.071,.078,ink);
      ball(g,.531,1.229,.306*side,.043,.054,.063,'#adf4ff');
    }
  });
  const guest=group(root), ttol=makeTtol(kit,guest);
  const {ice,coffee}=createSweets(kit,guest);
  const {table}=createBistro(kit,guest), slurp=createNoodles(kit,table);
  const shade=put(root,new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x492531,transparent:true,opacity:.24,depthWrite:false}),0,.009,0);
  shade.rotation.x=-PI/2;
  // Body-space joints. Both sets of hooves follow the same character as
  // the seat, pavement and stool take its weight in turn.
  const up=new V(0,1,0), dir=new V(), mouth=new V();
  function stretch(mesh,a,b){
    dir.subVectors(b,a);
    mesh.position.lerpVectors(a,b,.5);
    mesh.scale.y=dir.length()+.025;
    mesh.quaternion.setFromUnitVectors(up,dir.normalize());
  }
  const limbs=[-1,1].map(side=>{
    const arm=cyl(guest,0,0,0,.115,1,fur,.078);
    const shin=cyl(guest,0,0,0,.084,1,fur,.079);
    const leg=cyl(guest,0,0,0,.125,1,'#80085d',.105);
    const knee=ball(guest,0,0,0,.118,.104,.118,'#861164');
    const hand=group(guest),foot=group(guest);
    for(const i of [-1,1]){
      ball(hand,.033*i,0,0,.063,.074,.078,hoof);
      ball(foot,.046*i,0,0,.063,.069,.113,hoof);
    }
    pack(hand);pack(foot);
    return {side,arm,leg,shin,knee,hand,foot,shoulder:new V(),hip:new V()};
  });
  const steam=[0,1,2].map(()=>{
    const curve=new T.CatmullRomCurve3(Array.from({length:9},(_,i)=>new V(.022*sin(i*.8),i*.036,0)));
    return put(guest,new T.TubeGeometry(curve,13,.012,5),new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xfff7e5}),0,0,0);
  });
  const heart=new T.Shape();
  heart.moveTo(0,-.095);
  heart.bezierCurveTo(-.24,.073,-.078,.163,0,.061);
  heart.bezierCurveTo(.078,.163,.24,.073,0,-.095);
  const hearts=[0,1].map(i=>put(guest,new T.ExtrudeGeometry(heart,{depth:.023,bevelThickness:.01,bevelSize:.011,bevelSegments:2,curveSegments:8}),i?'#ff769d':'#ff254f',0,0,0));

  let last, arrival=0, previousStop=-1, clock=0;
  function animate(t, speed, parked, distance, stop, delta, intent){
    const dt=T.MathUtils.clamp(t-(last??t),0,.085);
    const instant=last===undefined||t===last;
    last=t;
    const phase=distance/radius;
    for(const wheel of wheels)wheel.rotation.z=-phase;
    suspension.position.y=.007*speed*sin(phase*.74);
    if(stop!==previousStop){arrival=0;previousStop=stop}
    // Wait for the front wheel to stop before hopping off. The reverse
    // envelope keeps the rider on the bike even during a long, fast swipe.
    if(stop<2)arrival=clock=0;
    else if(instant){arrival=delta<.145?1:0;clock=t}
    else {
      // A time-based hop completes even if the user pauses on the edge
      // of a stop. Never leave the character suspended in midair.
      if(delta<.145&&intent<.16)arrival=Math.min(1,arrival+dt*1.49);
      else arrival=Math.max(0,arrival-dt*4.6);
      arrival=Math.min(arrival,1-step(delta,.147,.32));
      if(arrival>.82)clock+=dt;
      else clock=0;
    }
    const walk=step(arrival,0,1), ride=1-walk, hop=sin(PI*walk);
    const dine=step(arrival,.68,1), sitting=stop===3?dine:0;
    const scale=1+.32*walk-.041*sitting;
    const cycle=(clock+.36)%3.56;
    const lift=dine*step(cycle,.31,1.25)*(1-step(cycle,1.81,2.62));
    const taste=step(lift,.72,.99), joy=dine*step(cycle,1.23,1.68)*(1-step(cycle,2.19,2.68));
    const bounce=.045*joy*sin((cycle-1.45)*9)+.008*speed*sin(phase*.73);
    const hello=stop===1?step(parked,.21,.99):0;
    guest.position.set(-.147+1.78*step(arrival,.16,1)+.04*sitting,
      .433*ride+.397*hop+.023*sitting+bounce,
      .53*hop-.143*walk-.543*sitting);
    guest.scale.setScalar(scale);
    guest.rotation.y=.229*walk+.694*sitting;
    shade.position.x=guest.position.x;shade.position.z=guest.position.z;
    shade.visible=walk>.1;
    shade.scale.set(.55*walk+.34*sitting,.323*walk+.14*sitting,1);
    const lean=(stop===3?.094:stop===2?.045:-.056)*lift;
    ttol.expression(t,ride,ride*(1.07-.845*parked)+sitting*.102+.033*sin(t*2.1),
      -.06*speed+.056*sin(t*3.4)+hello*.084-.12*joy,lean,
      Math.max(taste,.81*hello,.92*joy),Math.max(.9*joy,taste),bounce);
    mouth.set(0,-.222,.432).applyQuaternion(ttol.head.quaternion).add(ttol.head.position);
    ice.visible=stop===2&&dine>0;coffee.visible=stop===4&&dine>0;
    table.visible=stop===3&&dine>0;
    const cup=stop===2?ice:coffee;
    if(cup.visible){
      cup.scale.setScalar(dine);
      cup.position.set(mix(.187,mouth.x,lift),mix(.72,mouth.y-(stop===2?.309:.138),lift),
        mix(.488,mouth.z+(stop===2?.068:.168),lift));
      cup.rotation.x=stop===2?-.19*lift:.101-.58*lift;
      cup.rotation.z=-.08+.075*lift;
    }
    if(table.visible){
      table.scale.setScalar(dine);
      // Furniture stays planted while the diner nods.
      table.position.y=-guest.position.y/scale;
    }
    for(const {side:s,arm,hand,leg,shin,knee,foot,hip,shoulder} of limbs){
      const handPos=hand.position,footPos=foot.position, bend=knee.position;
      hip.set(.167*s*walk,.453,.174*s*ride);
      bend.set(.18*s*walk+.257*ride,.283-.059*ride+.104*sitting,.246*s*ride+.33*sitting);
      footPos.set(.17*s*walk+.28*ride,.069-.056*ride+.085*sitting+.08*hop*(1+s*sin(walk*PI*2)),.242*s*ride+.359*sitting+.042*walk);
      foot.rotation.y=1.45*ride+.152*s;
      stretch(leg,hip,bend);stretch(shin,bend,footPos);
      shoulder.set(.285*s*walk,.956,.246*s*ride+.071*walk);
      if(table.visible){
        if(s<0)handPos.set(-.012-.135*lift,.889+.155*lift,.57+.083*lift);
        else handPos.set(.394,.712,.127);
      }else handPos.set(cup.position.x+s*(stop===4?.196:.16),cup.position.y,cup.position.z+.013);
      handPos.lerp(dir.set(.471*s,.666,.133),1-dine);
      const wave=s>0?hello:0;
      handPos.lerp(dir.set(.586+.019*wave,.612+wave*(.609+.107*cos(8*t)),s*.289+.105*wave+.053*wave*sin(t*8)),ride);
      hand.rotation.y=ride*1.35;
      stretch(arm,shoulder,handPos);
    }
    if(table.visible)slurp(lift,t, mouth.sub(table.position),dir.copy(limbs[0].hand.position).sub(table.position));
    steam.forEach((v,i)=>{
      v.visible=table.visible||coffee.visible;
      if(!v.visible)return;
      const k=(t*.69+i/3)%1;
      v.position.set((table.visible?.48:coffee.position.x)+.085*(i-1)+k*.04,
        (table.visible?.84:coffee.position.y+.174)+k*.25,table.visible?.416:coffee.position.z);
      v.rotation.z=.13*sin(3*t+i);v.material.opacity=dine*sin(k*PI)*.81*(table.visible?1:1-lift);
    });
    hearts.forEach((h,i)=>{
      const k=(cycle-1.6-.22*i)/1.21;
      h.visible=dine>.85&&k>0&&k<1;
      if(!h.visible)return;
      h.position.set(.54+.203*i+.088*sin(k*3),1.51+.71*k,.18);
      h.rotation.z=-.28+.26*sin(k*4+i);h.scale.setScalar(sin(PI*k)**.5*(i?.71:1.1));
    });
  }
  return {root,animate};
}
