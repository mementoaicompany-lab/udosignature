// A stationary showpiece, separate from the much smaller road actors.
// The local axle runs along Z. The two seats sit in tandem behind one fork.
export function createSouvenirCar(kit,parent) {
  const {T,group,put,bar,cyl}=kit;
  const car=group(parent,.055,0,-.028,1.52,-.43);
  const pink='#ff6198', berry='#d83770', ivory='#fff6df';
  const gold='#ffb414', navy='#1d3047', steel='#a9c9d6', rubber='#202437', rim='#f3ffff';
  const orb=(root,x,y,z,w,h,d,color,n=10)=>put(root,new T.SphereGeometry(1,n,n/2),color,x,y,z,w,h,d);
  const rail=(root,path,r,color,n=12,edges=6)=>{
    const spline=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    put(root,new T.TubeGeometry(spline,n,r,edges,false),color,0,0,0);
  };
  function panel(z,depth,color,curve,edge=.014) {
    const s=new T.Shape();
    curve(s);s.closePath();
    put(car,new T.ExtrudeGeometry(s,{depth,bevelSize:edge,bevelThickness:edge,
      bevelSegments:2,curveSegments:4}),color,0,0,z-depth*.5);
  }
  // Span the cabin with a softly crowned surface. Small curved reflection
  // bands use the exact same parameterisation as the tinted windshield.
  function skin(point,color,rows=10,cols=10) {
    const xyz=[],idx=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      xyz.push(...point(j/rows,2*i/cols-1));
      if(j&&i){
        const a=j*(cols+1)+i,b=a-cols-1;
        idx.push(b-1,b,a,a,a-1,b-1);
      }
    }
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    mesh.setIndex(idx);mesh.computeVertexNormals();
    put(car,mesh,color,0,0,0);
  }
  const roof=(u,v)=>{
    const a=3.03-2.02*u;
    return [-.218+(.63-.029*v*v)*Math.cos(a),.669+(.87-.058*v*v)*Math.sin(a),v*.366]
  };
  skin(roof,pink,15);
  const screen=(u,v,d=0)=>{
    const a=1.22-1.03*u;
    return [-.212+(.945-.09*v*v+d)*Math.cos(a),.689+(.868-.04*v*v+d)*Math.sin(a),v*.365]
  };
  skin((u,v)=>{
    const a=roof(.02+u*.29,v);
    return [a[0]-.012,a[1],a[2]];
  },'#417594',7);
  skin(screen,'#327a9b',12);
  skin((u,v)=>screen(.44*u,v,.006),'#64b4d2',6);
  for(const [offset,width] of [[.14,.098],[.28,.025]])
    skin((u,v)=>screen(offset+.099*v+u*width,v*.95,.011),'#c5eff4',2,12);
  // Solid pink fairings follow the screen and round into the rear.
  orb(car,.612,.686,0,.321,.24,.418,pink,16);
  orb(car,-.662,.676,0,.207,.25,.387,pink,14);
  panel(0,.643,navy,s=>s.moveTo(-.8,.7).lineTo(.6,.67).lineTo(.4,.222)
    .quadraticCurveTo(.348,.173,.277,.173).lineTo(-.646,.2).lineTo(-.798,.39),.044);
  panel(0,.7,pink,s=>s.moveTo(-.792,.754).lineTo(.586,.706).lineTo(.728,.592)
    .quadraticCurveTo(.57,.513,.495,.283).lineTo(-.542,.274).lineTo(-.8,.48),.038);
  // Fine eyebrow lamp and rounded smile grille.
  for(const [x,y,w,h,d,c] of [[.849,.695,.082,.115,.329,berry],[.876,.711,.058,.085,.3,ivory],
    [.928,.715,.03,.062,.114,'#fffad0'],[.906,.588,.022,.015,.14,navy]])
    orb(car,x,y,0,w,h,d,c,12);
  for(const side of [-1,1]){
    const z=.394*side;
    rail(car,[[-.728,.849,z*.925],[-.258,.84,z*.96],[.569,.8,z*.94]],.026,navy,6);
    const points=[[.411,.329],[.586,.662],[.633,.843],[.483,1.111],[.223,1.338],
      [-.139,1.44],[-.509,1.398],[-.729,1.203],[-.786,.884],[-.688,.567],[-.511,.327],[-.37,.253],[.241,.236],[.414,.323]];
    orb(car,.411,.329,z,.062,.062,.062,ivory);rail(car,points.map(([x,y])=>[x,y,z]),.061,ivory,42,8);
    panel(z,.03,pink,s=>s.moveTo(-.739,.849).lineTo(.601,.81).lineTo(.364,.348)
      .quadraticCurveTo(.31,.257,.181,.266).lineTo(-.33,.286)
      .quadraticCurveTo(-.574,.312,-.739,.849),.018);
    panel(side*.415,.019,gold,s=>s.moveTo(-.713,.856).lineTo(.58,.803)
      .lineTo(.517,.636).quadraticCurveTo(-.165,.731,-.628,.594));
    orb(car,-.463,.754,side*.441,.097,.049,.024,navy);
    orb(car,-.47,.774,side*.46,.058,.009,.006,steel,8);
    orb(car,.305,.581,side*.435,.037,.037,.014,'#fb7523',8);
    // Swept pair of side flashes, and an overhanging wing mirror.
    panel(side*.43,.006,ivory,s=>s.moveTo(-.435,.559).lineTo(.202,.406)
      .quadraticCurveTo(.13,.355,.072,.381).lineTo(-.38,.495),.003);
    bar(car,[.51,.815,z],[.43,.916,side*.523],.021,navy);
    orb(car,.435,.931,side*.523,.09,.068,.075,navy,12);
    orb(car,.412,.943,side*.587,.064,.045,.018,'#9cdce7');
    orb(car,.39,.959,side*.6,.028,.01,.007,rim,8);
    orb(car,-.823,.611,side*.249,.058,.07,.108,'#ff3f45');
    orb(car,.89,.711,side*.192,.051,.058,.061,'#ffd961');
  }
  orb(car,.356,.806,0,.104,.11,.328,navy);
  orb(car,-.194,.787,0,.562,.043,.344,navy);
  // Little open-faced helmets, tinted cheek dots and two-tone jerseys.
  for(const [x,y,hat,shirt] of [[-.002,1.022,ivory,'#26bcc6'],[-.43,1.064,'#ffe170','#fc6769']]){
    const seated=group(car,x,y,0,1,-.72);
    orb(car,x-.176,.91,0,.084,.201,.236,navy);
    orb(car,x,.853,0,.157,.167,.215,shirt);
    orb(seated,-.023,.053,0,.201,.196,.207,hat,14);
    orb(seated,.058,.008,0,.161,.152,.174,'#ffbf94',14);
    orb(seated,.149,.126,0,.12,.03,.185,hat);
    for(const side of [-1,1]){
      orb(seated,-.021,.017,side*.18,.067,.077,.029,hat);
      orb(seated,.198,.023,side*.071,.02,.034,.018,navy,8);
      orb(seated,.172,-.026,side*.106,.018,.02,.034,'#ff746d',8);
    }
    rail(seated,[[.206,-.033,-.036],[.207,-.049,0],[.206,-.033,.036]],.009,navy,5,5);
  }
  for(const sign of [-1,1]){
    const p=sign*.138;
    bar(car,[.023,.88,p],[.22,.912,p],.049,'#26bcc6');
    orb(car,.218,.907,p,.052,.049,.055,'#ffbf94');
  }
  for(const [x,z] of [[.768,0],[-.734,.396],[-.734,-.396]]){
    const wheel=group(car,x,.252,z);
    const ring=(r,t,d,c,n=24,m=8)=>put(wheel,new T.TorusGeometry(r,t,m,n),c,0,0,d);
    const hub=(r,width,c)=>{cyl(wheel,0,0,0,r,width,c,r,20).rotation.x=Math.PI/2};
    ring(.188,.064,0,rubber,24,10);
    hub(.164,.119,'#435674');
    hub(.049,.17,gold);
    for(const side of [-1,1]){
      ring(.144,.015,side*.062,steel,20,5);
      for(let i=0;i<5;i++){
        const a=i*Math.PI*.4;
        bar(wheel,[.036*Math.cos(a),.036*Math.sin(a),.068*side],
          [.135*Math.cos(a+.26),.135*Math.sin(a+.26),.064*side],.013,ivory,5);
      }
      if(!z)bar(wheel,[-.131,.343,.093*side],[0,0,.093*side],.028,steel);
    }
    if(z)orb(wheel,-.012,.118,-Math.sign(z)*.109,.279,.18,.135,navy);
    const guard=z?navy:pink;
    const arch=(u,v)=>{
      const a=(z?2.35:2.93)-u*(z?2.04:2.63),r=.316-.023*v*v;
      return [x+r*Math.cos(a),.252+r*Math.sin(a),z+v*.104]
    };
    skin(arch,guard,15,6);
    for(const side of [-1,1])rail(car,Array.from({length:9},(_,i)=>arch(i/8,side)),.019,guard,14);
  }
}
