// Local origin lies between the calf’s hooves. Each treat has one draw call.
export function createSweets({T, group, ball, cyl, put, torus, pack}, guest) {
  const ice=group(guest), coffee=group(guest);
  const {PI, sin, cos}=Math;
  const cream='#fff8e2', white='#fffdf9', caramel='#ecad5e', cocoa='#542f2d';
  // Dalkom Aje's flared paper cup and small circular portrait stamp.
  cyl(ice,0,-.021,0,.122,.212,cream,.155,32);
  torus(ice,0,.083,0,.153,.009,white,true);
  torus(ice,0,-.12,0,.12,.006,'#ffde99',true);
  const label=group(ice,0,-.014,.138);
  label.rotation.x=-.151;
  torus(label,0,0,0,.061,.006,cocoa);
  ball(label,0,.003,.002,.035,.041,.008,'#ffd296');
  for(const s of [-1,1]) {
    ball(label,.013*s,.001,.009,.004,.006,.003,cocoa,0);
    ball(label,.018*s,.031,.005,.022,.016,.009,cocoa);
    ball(label,.012*s,-.04,.005,.015,.009,.005,cocoa).rotation.z=.31*s;
  }
  ball(label,0,.035,.01,.017,.015,.006,cocoa);
  put(label,new T.TorusGeometry(.013,.003,4,9,PI),cocoa,0,-.008,.011).rotation.z=PI;
  // Two tapered ribbons wind up in opposite phases to form a curled peak.
  const shape=new T.BufferGeometry(), positions=[], indices=[];
  const n=44, sides=10;
  for(let i=0;i<=n;i++) {
    const u=i/n, a=u*PI*2.8, r=.076*(1-u*u), width=.055*(1-u**6)+.001;
    for(let j=0;j<sides;j++) {
      const b=j*PI*2/sides;
      const x=(r+width*cos(b))*cos(a), z=(r+width*cos(b))*sin(a);
      positions.push(x,.117+.222*u+.79*width*sin(b),z);
      if(i<n) {
        const k=i*sides+j, m=i*sides+(j+1)%sides;
        indices.push(k,m,k+sides,m,m+sides,k+sides);
      }
    }
  }
  shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  ball(ice,0,.15,0,.127,.094,.127,cream,2);
  ball(ice,0,.228,0,.08,.098,.08,cream);
  put(ice,shape,white,0,0,0);
  put(ice,shape,caramel,0,0,0).rotation.y=PI;
  ball(ice,-.006,.323,0,.022,.021,.021,cream);
  for(let i=0;i<18;i++) {
    const a=i*2.4, r=.131+.006*sin(i*1.6);
    ball(ice,r*cos(a),.111+.015*sin(i*2),r*sin(a),.018,.016,.024,
      ['#d78434','#ffcf74','#99441e'][i%3],0).rotation.y=-a;
  }
  // Peanut wafer, set away from the tasting edge.
  const wafer=group(ice,.127,.209,.055);
  wafer.rotation.z=-.48;
  wafer.rotation.y=.29;
  for(const s of [-1,1]) {
    ball(wafer,0,s*.043,0,.058,.067,.026,'#bc631d');
    ball(wafer,0,s*.043,.011,.052,.061,.023,'#ffbd62');
    for(const x of [-.021,.018]) ball(wafer,x,s*.05,.034,.009,.013,.005,'#bb651b',0);
  }
  // Coral mug with a curved handle, white lip, and a heart in the foam.
  const coral='#fa476c', glaze='#ff7995';
  cyl(coffee,0,.021,0,.153,.254,coral,.17,32);
  torus(coffee,0,-.106,0,.127,.026,coral,true);
  cyl(coffee,0,-.118,0,.127,.028,coral,.127,24);
  torus(coffee,0,.141,0,.165,.012,white,true);
  cyl(coffee,0,.148,0,.154,.003,'#8b441e',.154,32);
  torus(coffee,0,.148,0,.137,.005,caramel,true);
  const curve=new T.CatmullRomCurve3([[.15,.1],[.231,.11],[.27,.067],[.256,-.016],[.143,-.077]]
    .map(([x,y])=>new T.Vector3(x,y,0)));
  put(coffee,new T.TubeGeometry(curve,16,.023,8,false),glaze,0,0,0);
  const heart=new T.Shape();
  heart.moveTo(0,-.097);
  heart.bezierCurveTo(.036,-.059,.098,-.026,.098,.033);
  heart.bezierCurveTo(.098,.088,.03,.107,0,.048);
  heart.bezierCurveTo(-.03,.107,-.098,.088,-.098,.033);
  heart.bezierCurveTo(-.098,-.026,-.036,-.059,0,-.097);
  const foam=new T.ExtrudeGeometry(heart,{depth:.004,bevelEnabled:false,curveSegments:7});
  put(coffee,foam,cream,0,.15,0).rotation.x=-PI/2;
  // A little citrus motif on the mug.
  ball(coffee,0,-.003,.158,.058,.054,.012,'#ffca30');
  ball(coffee,.022,.056,.166,.036,.014,.009,'#91cb48').rotation.z=.51;
  ball(coffee,-.023,.013,.171,.012,.014,.004,cream);
  pack(ice);
  pack(coffee);
  return {ice,coffee};
}
