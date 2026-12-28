/* World space water sits at y=0. The animal and both splashes share a local
   shoreline, so we can move the whole jump for different camera angles. */
export function createDolphin({T, scene, group, put, ball, torus, pack}) {
  const root = group(scene), flight = group(root), body = group(flight);
  const blue = '#2287f5', fin = '#2268cf', cream = '#f6ffff', ink = '#062658';
  const {sin, cos, PI} = Math;
  // Tailstock, shoulders, melon. Each station defines x, spine, height and breadth.
  const sections = [
    [-.62,-.118,.078,.086],[-.51,-.070,.123,.121],[-.31,-.019,.221,.212],
    [-.07,.028,.315,.292],[.17,.054,.367,.339],[.35,.063,.353,.323],
    [.49,.073,.302,.284],[.60,.064,.222,.221],[.666,.021,.119,.127],[.68,.01,.01,.01]
  ];
  function skin(start, end, color, n) {
    const vertices = [], indices = [], uv = [];
    sections.forEach(([x,y,h,w], row) => {
      for (let i=0;i<=n;i++) {
        const a = start+(end-start)*i/n;
        const j = vertices.length/3;
        vertices.push(x,y+cos(a)*h,sin(a)*w);
        uv.push(row/(sections.length-1), i/n);
        if (i && row) indices.push(j-n-2,j-n-1,j-1, j-1,j-n-1,j);
      }
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    put(body,geometry,color,0,0,0);
  }
  skin(-1.91,1.91,blue,16);
  skin(1.91,2*PI-1.91,cream,10);
  ball(body,.705,-.075,0,.235,.106,.158,cream);
  ball(body,.721,-.032,0,.226,.094,.158,blue);
  // A swept dorsal fin and two rounded pectoral fins.
  ball(body,-.154,.375,0,.103,.25,.073,fin).rotation.z=.59;
  for (const side of [-1,1]) {
    const flipper=ball(body,-.095,-.10,.291*side,.236,.078,.099,fin);
    flipper.rotation.set(0,side*.52,.57);
    const eye = ball(body,.375,.095,.312*side,.073,.092,.041,ink);
    eye.rotation.y=.17*side;
    ball(body,.39,.128,.346*side,.024,.027,.014,'#ffffff');
    ball(body,.255,-.008,.33*side,.068,.032,.013,'#ff86a6');
    const smile = new T.CatmullRomCurve3([
      new T.Vector3(.465,.004,.291*side),new T.Vector3(.54,-.058,.231*side),
      new T.Vector3(.632,-.077,.153*side),new T.Vector3(.751,-.073,.157*side),
      new T.Vector3(.898,-.064,.096*side)
    ]);
    put(body,new T.TubeGeometry(smile,12,.014,5,false),ink,0,0,0);
  }
  pack(body);
  const tail = group(flight,-.545,-.084,0);
  ball(tail,-.106,-.022,0,.181,.087,.092,blue).rotation.z=.27;
  for(const side of [-1,1]) {
    const fluke=ball(tail,-.288,-.055,.167*side,.109,.052,.256,fin);
    fluke.rotation.y=-.57*side;
  }
  pack(tail);
  tail.rotation.x=-.41;
  // The splash follows the entry and exit of the snout, before the centre of mass.
  const bursts = [-1,1].map(side=>{
    const burst=group(root,2.15*side,0,0);
    const rings = [0,1].map(i=>torus(burst,0,.034+i*.005,0,1,.039,
      new T.MeshBasicMaterial({color:0xf2ffff, transparent:true, depthWrite:false}),true));
    const drops = Array.from({length:10},(_,i)=>{
      const a=i*PI*.2, v=.55+.48*sin(i*1.87)**2;
      return {
        ob:ball(burst,0,0,0,1,1,1,i%3?'#f1ffff':'#95edff',0),
        vx:cos(a)*v, vz:sin(a)*v, span:.43+.35*v, lift:i%2?.42:.91
      };
    });
    return function splash(dt) {
      burst.visible=dt>=0 && dt<1.4;
      if (!burst.visible) return;
      rings.forEach((ring,i)=>{
        const v=(dt-i*.24)/1.16;
        ring.visible=v>=0 && v<=1;
        if (!ring.visible) return;
        ring.scale.setScalar(.14+1.17*(1-(1-v)**2));
        ring.material.opacity=.94*(1-v);
      });
      for(const {ob,vx,vz,span,lift} of drops) {
        const u=dt/span;
        ob.visible=u<1;
        if (!ob.visible) continue;
        ob.position.set(vx*u+.19*u,4*lift*u*(1-u),vz*u);
        const r=.072*(1-u*u);
        ob.scale.set(r,1.5*r,r);
        ob.rotation.z=-vx*(1-2*u);
      }
    };
  });
  root.traverse(o=>{o.castShadow=false;o.receiveShadow=false});
  function jump(t) {
    const dt=(t+.42)%9.4-1.42;
    flight.visible=Math.abs(dt)<1.18;
    if (flight.visible) {
      flight.position.set(2.68*dt,1.54-2.4*dt*dt,0);
      flight.rotation.z=Math.atan2(-4.8*dt,2.68);
      flight.rotation.x=-.24+.12*sin(dt*4);
      flight.rotation.order='ZXY';
      tail.rotation.z=.2+.48*sin(6.5*dt+.27);
    }
    bursts[0](dt+.94);
    bursts[1](dt-.64);
  }
  jump(1);
  return {root,jump};
}
