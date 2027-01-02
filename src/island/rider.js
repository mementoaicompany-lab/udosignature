import {makeTtol} from './ttol.js';
import {createBistro,createNoodles} from './bistro.js';
import {createExhibition} from './exhibition.js';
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
  const ice=createSweets(kit,guest);
  const exhibit=createExhibition(kit,root);
  // Little amber dashes follow the waving hoof at the first stop.
  const dashes=group(guest);
  for(const angle of [.12,.68,1.24]){
    const x=cos(angle),y=sin(angle);
    bar(dashes,[.147*x,.147*y,0],[.278*x,.278*y,0],.026,'#f89109');
    for(const radius of [.147,.278])ball(dashes,radius*x,radius*y,0,.026,.026,.026,'#f89109');
  }
  pack(dashes);
  // Furniture belongs to the pavement. Its position is independent of
  // the diner's bounce, nod and breathing. Keep both in front of the shop.
  const {table}=createBistro(kit,root), slurp=createNoodles(kit,table);
  const seatYaw=.87, seatHeight=.064, seatScale=1.279;
  table.position.set(1.67,0,.032);
  table.rotation.y=seatYaw;
  const tip=new V(), paw=new V(), grip=new V(), coneTip=new V();
  const {smootherstep:ease,clamp}=T.MathUtils;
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
    const arm=cyl(guest,0,0,0,.127,1,fur,.105);
    const elbow=ball(guest,0,0,0,.111,.111,.111,fur);
    const forearm=cyl(guest,0,0,0,.111,1,fur,.086);
    const shin=cyl(guest,0,0,0,.097,1,fur,.091);
    const leg=cyl(guest,0,0,0,.134,1,'#80085d',.118);
    const knee=ball(guest,0,0,0,.118,.104,.118,'#861164');
    const hand=group(guest),foot=group(guest);
    for(const i of [-1,1]){
      ball(hand,.035*i,0,0,.068,.079,.086,hoof);
      ball(foot,.047*i,0,0,.071,.073,.125,hoof);
    }
    pack(hand);pack(foot);
    return {side,arm,elbow,forearm,leg,shin,knee,hand,foot,shoulder:new V(),hip:new V()};
  });
  const steam=[0,1,2].map(()=>{
    const curve=new T.CatmullRomCurve3(Array.from({length:9},(_,i)=>new V(.022*sin(i*.8),i*.036,0)));
    return put(table,new T.TubeGeometry(curve,13,.012,5),new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xfff7e5}),0,0,0);
  });
  const heart=new T.Shape();
  heart.moveTo(0,-.095);
  heart.bezierCurveTo(-.24,.073,-.078,.163,0,.061);
  heart.bezierCurveTo(.078,.163,.24,.073,0,-.095);
  const hearts=[0,1].map(i=>put(guest,new T.ExtrudeGeometry(heart,{depth:.023,bevelThickness:.01,bevelSize:.011,bevelSegments:2,curveSegments:8}),i?'#ff769d':'#ff254f',0,0,0));

  let last, previousStop=-1, arrival=0, clock=0, resting=false, welcome=0;
  function animate(t, speed, parked, distance, stop, delta, intent, turn, gaze){
    const dt=clamp(t-(last??t),0,.085);
    // Still renders may seek straight to a different scene at a fixed time.
    // Holding time on the same scene must not restart a bite or a wave.
    const seek=last===undefined||t<last||(t===last&&previousStop!==stop);
    last=t;
    const phase=distance/radius;
    for(const wheel of wheels)wheel.rotation.z=-phase;
    suspension.position.y=.007*speed*sin(phase*.74);

    if(stop!==previousStop){
      arrival=clock=welcome=0;
      resting=false;
      previousStop=stop;
    }
    // Hysteresis avoids repeated hops if the wheel hovers at a boundary.
    // Travel is reversible, including halfway through sitting down.
    const near=Math.max(delta,intent);
    if(turn>0)resting=false;
    else if(near<.147)resting=true;
    else if(near>.185)resting=false;
    const onFoot=stop>=2&&resting;
    if(seek){
      arrival=onFoot?1:0;
      clock=onFoot?t:0;
      welcome=stop===1&&resting?1:0;
    }else{
      const duration=.32-.074*step(intent,1,2.65);
      arrival=clamp(arrival+dt*(onFoot?1.21:-1/duration),0,1);
      // A short swipe through a shop should never spawn a half-seated guest.
      arrival=Math.min(arrival,1-step(delta,.175,.39));
      welcome=clamp(welcome+dt*(stop===1&&resting?2.36:-4.58),0,1);
      if(arrival>.78)clock+=dt;
      else if(arrival<.55)clock=0;
    }
    const walk=step(arrival,0,.925), ride=1-walk;
    const arc=sin(PI*walk), travel=step(arrival,.085,.915);
    const land=ease(arrival,.71,.905)*(1-ease(arrival,.905,1));
    const visiting=stop===4, seated=stop===3;
    const dine=visiting?0:step(arrival,.61,1);
    // After dismounting, take a short sidestep. Keep one foot planted while
    // the other moves. The head follows the painting before the hoof lifts.
    const art=visiting?step(arrival,.54,1):0;
    const gallery=clock%(PI*2/1.2);
    const study=art*(.73+.27*ease(gallery,.02,.76)-.27*ease(gallery,4.15,5.2));
    const point=art*ease(gallery,.81,1.67)*(1-ease(gallery,2.6,3.53));
    const delight=art*ease(gallery,2.43,3.04)*(1-ease(gallery,3.2,3.70));
    const stride=art*ease(gallery,.12,1.1)*(1-ease(gallery,3.69,4.96));
    exhibit(visiting?step(arrival,.25,.82):0,(gallery-1.13)/1.48);
    const sitting=seated?step(arrival,.45,.935):0;
    const scale=1+.32*walk-.041*sitting;
    const cycle=(clock+.29)%3.97;
    const lift=dine*ease(cycle,.35,1.46)*(1-ease(cycle,1.99,2.98));
    const taste=step(lift,.61,.992);
    const joy=dine*step(cycle,1.28,1.77)*(1-step(cycle,2.27,2.98));
    const hello=step(welcome,0,1)*parked;
    const chatter=hello*(.49+.26*cos(10.1*t)+.21*sin(6.91*t));
    const bounce=.021*point+.019*delight-.013*stride+.024*joy*sin((cycle-1.45)*7)+.008*speed*sin(phase*.73)-.027*land;
    guest.position.set(-.147+1.777*travel+.04*sitting+.182*stride-.052*art,
      .433*ride+.292*arc+seatHeight*sitting,
      .11*walk+.409*arc-.078*sitting+.049*stride-.055*art);
    guest.scale.setScalar(scale);
    guest.rotation.y=.229*walk+(seatYaw-.229)*sitting+.46*study;
    shade.position.x=guest.position.x;
    shade.position.z=guest.position.z;
    shade.material.opacity=.225*walk*(1-.45*arc);
    shade.visible=walk>.001;
    shade.scale.set(.55*walk+.34*sitting,.323*walk+.14*sitting,1);

    const lean=(seated?.102:.045)*lift+study*(.044+.071*sin(gallery*1.2))-.047*point;
    const look=.514*study-.635*delight+.067*point+ride*gaze+sitting*.102+.035*sin(t*2.1)+hello*.069*sin(2.56*t);
    const tilt=study*(.138*sin(1.2*gallery)-.112*point)-.06*speed*(1-2*turn)+.048*sin(t*3.4)+hello*.084-.115*joy+.094*arc;
    ttol.expression(t,ride,look,tilt,lean,Math.max(taste,chatter,.72*joy,.49*point+.15*study),
      Math.max(.98*joy,.86*taste,delight),bounce,turn);
    mouth.copy(ttol.mouth.position);
    mouth.applyQuaternion(ttol.head.quaternion).add(ttol.head.position);

    // Move the cone along a shallow arc so its tip meets the mouth.
    const serve=step(arrival,.59,.98);
    ice.visible=stop===2&&serve>.001;
    if(ice.visible){
      ice.scale.setScalar(serve);
      ice.rotation.x=-.19*lift;
      ice.rotation.z=(-.08+.075*lift)+.025*sin(3.2*t)*(1-lift);
      coneTip.set(0,.326,0).applyQuaternion(ice.quaternion);
      ice.position.set(mix(.168,mouth.x-coneTip.x,lift),
        mix(.7+.014*sin(3*t),mouth.y-coneTip.y,lift)+.02*sin(PI*lift),
        mix(.56,mouth.z-coneTip.z,lift)+.044*sin(PI*lift));
    }
    const place=seated?step(arrival,.215,.756):0;
    table.visible=place>.001;
    if(table.visible)table.scale.setScalar(seatScale*place);

    for(const {side:s,arm,elbow,forearm,hand,leg,shin,knee,foot,hip,shoulder} of limbs){
      const handPos=hand.position,footPos=foot.position,bend=knee.position;
      hip.set(.167*s*walk,.427+bounce,.174*s*ride);
      bend.set(.18*s*walk+.257*ride,.248-.032*ride-.011*sitting+.071*arc+.52*bounce,
        .246*s*ride+.33*sitting+.08*arc);
      footPos.set(.167*s*walk+.28*ride,.073-.057*ride+.055*sitting+.079*arc*(1+s*sin(walk*PI*2)),
        .242*s*ride+.376*sitting+.062*walk+.066*s*arc);
      if(visiting){
        const lead=s>0;
        const reach=art*ease(gallery,lead?.12:.55,lead?.68:1.10)*
          (1-ease(gallery,lead?4.28:3.69,lead?4.96:4.35));
        const dx=reach-stride,raise=.079*sin(PI*reach);
        footPos.x+=.074*dx;footPos.z+=.162*dx;
        footPos.y+=raise;bend.y+=.51*raise;bend.z+=.09*dx+raise;
      }
      foot.rotation.y=1.45*ride+.152*s;
      foot.rotation.x=.155*arc*s;
      stretch(leg,hip,bend);stretch(shin,bend,footPos);
      shoulder.set(.31*s*walk,.906+bounce,.262*s*ride+.089*walk);
      handPos.set(.471*s,.666+.1*arc,.133+.036*arc);
      if(seated){
        // The foot of the table is the vertical reference for the chopsticks.
        if(s<0)grip.set(-.012-.135*lift,.852+.172*lift,.57+.083*lift);
        else grip.set(.421,.698,.121);
        handPos.lerp(grip,dine);
      }else if(visiting){
        if(s>0)grip.set(.446+.104*point,.735+.467*point+.085*point*sin(gallery*3),.221+.199*point);
        else grip.set(-.39+.17*study,.678+.243*study,.247+.19*study);
        handPos.lerp(grip,art);
      }else if(ice.visible){
        grip.set(s*.16,0,.013).applyQuaternion(ice.quaternion).add(ice.position);
        handPos.lerp(grip,serve);
      }
      const wave=s>0?hello:0;
      const wag=wave*sin(t*6.34);
      handPos.lerp(dir.set(.586+.143*wave+.055*wag,.612+wave*(.553+.072*cos(6.34*t)),
        s*.289+.043*wave-.034*wag),ride);
      hand.rotation.y=ride*1.35-.86*wave;
      hand.rotation.z=-.42*wag;
      if(s>0){
        const pulse=hello*step(cos(6.34*t),-.24,1);
        dashes.visible=pulse>.04;
        if(dashes.visible){
          dashes.position.copy(handPos);dashes.rotation.z=.19*wag;
          dashes.scale.setScalar(1.21*pulse);
        }
      }
      // A bent foreleg curls around the belly as it lifts the chopsticks or cone.
      // Leave a gap between the waving hoof and the outer cheek.
      const joint=elbow.position.lerpVectors(shoulder,handPos,.53);
      joint.y-=.059+.053*dine+.069*wave;
      joint.x+=s*walk*(.081+.082*dine)+.058*wave;
      joint.z+=s*ride*.067+walk*.063;
      stretch(arm,shoulder,joint);stretch(forearm,joint,handPos);
    }
    if(table.visible){
      // Once the chair has settled, the two rigs share the same frame of
      // reference apart from the seat height. Keep chopsticks at rest until then.
      const seatedHeight=seatHeight/seatScale;
      tip.copy(mouth);tip.y+=seatedHeight;
      paw.copy(limbs[0].hand.position);paw.y+=seatedHeight;
      paw.lerp(dir.set(-.012,.852+seatedHeight,.57),1-sitting);
      slurp(lift,t,tip,paw);
    }
    steam.forEach((v,i)=>{
      v.visible=table.visible;
      if(!v.visible)return;
      const k=(t*.62+i/3)%1;
      v.position.set(.48+.085*(i-1)+k*.045,.84+k*.25,.416);
      v.rotation.z=.13*sin(3*t+i);
      v.material.opacity=place*sin(k*PI)**2*.76;
    });
    hearts.forEach((h,i)=>{
      const k=clamp((cycle-1.72-.245*i)/1.42,0,1);
      const size=step(k,0,.24)*(1-ease(k,.59,1))*dine;
      h.visible=size>.001;
      if(!h.visible)return;
      h.position.set(.54+.203*i+.088*sin(k*3),1.51+.71*k,.18);
      h.rotation.z=-.28+.26*sin(k*4+i);
      h.scale.setScalar(size*(i?.71:1.08)*(1+.07*sin(PI*k*3)));
    });
  }
  return {root,animate,get mounted(){return arrival===0 && welcome===0}};
}
