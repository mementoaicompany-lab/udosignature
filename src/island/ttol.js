/* 똘똘씨. Face towards +Z. Static details are batched by joint, so the eyes,
   ears, fruit, mouth and tail can act independently even on a phone. */
export function makeTtol({T,group,put,ball,bar,box,cyl,torus,pack},parent) {
  const {sin,PI}=Math, step=T.MathUtils.smoothstep;
  const coat='#ffaa5d',cream='#ffe3b1', brown='#602f21',
        cocoa='#351d25',grape='#860c69',leaf='#52542a';
  const sphere=new T.SphereGeometry(1,20,14);
  const oval=(g,x,y,z,w,h,d,c)=>put(g,sphere,c,x,y,z,w,h,d);
  const body=group(parent), head=group(parent), eyes=group(head,0,.004,.39);
  const arc=(g,pts,r,c)=>put(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),16,r,7),c,0,0,0);

  // Pear body, cream bib and little plum shorts.
  oval(body,0,.745,0,.417,.439,.377,coat);
  oval(body,0,.736,.105,.348,.393,.307,cream);
  put(body,new T.SphereGeometry(1,28,14,0,PI*2,PI/2,PI/2),grape,0,.632,0,.424,.294,.41);
  oval(body,0,.638,0,.427,.071,.411,grape);
  torus(body,0,.636,0,.405,.025,'#641050',true);
  for(const side of [-1,1])oval(body,side*.176,.437,.012,.177,.122,.19,grape);
  // The peanut crossbody strap lies just above the belly.
  arc(body,[[-.28,.96,-.15],[-.258,1.07,.053],[-.169,1.018,.257],[.026,.837,.411],[.268,.675,.326],[.413,.642,.06],[.248,.779,-.301],[-.15,1.025,-.233],[-.28,.96,-.15]],.027,leaf);
  box(body,-.117,.972,.334,.074,.059,.028,'#ecac47',.009).rotation.z=-.79;
  const purse=group(body,.333,.602,.293,1,.71);
  box(purse,0,0,0,.241,.211,.106,leaf,.038);
  box(purse,0,.08,.046,.24,.042,.05,'#7e7032',.016);
  for(const i of [-1,1]){
    ball(purse,i*.022,-.013+i*.017,.054,.036,.035,.018,'#ffcb77');
    ball(purse,i*.09,.069,.064,.014,.014,.014,'#ffc265');
  }
  pack(body);
  body.scale.set(1.085,1,1.056);
  const tail=group(body,0,.55,-.365);
  arc(tail,[[0,0,0],[0,.029,-.103],[0,-.142,-.194]],.024,coat);
  ball(tail,0,-.17,-.191,.06,.094,.062,'#cc6c30');pack(tail);

  // A continuous pear-shaped head. Blend the cheeks into the chin in
  // vertex colours, so there is no seam across the nose when the calf turns.
  const face=group(head), ears=[], happy=group(head);
  const plush=new T.SphereGeometry(1,36,24), pos=plush.attributes.position;
  const apricot=new T.Color('#ffac60'), vanilla=new T.Color('#ffe1af');
  const peach=new T.Color('#ff846f'), tint=new T.Color(), colors=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const puff=1-.13*y+.079*Math.exp(-((y+.33)**2)*9);
    pos.setXYZ(i,x*puff,y*(1-.09*step(-y,.38,1)),z*(1-.16*y));
    const chin=step(-y+.25*z,-.01,.58);
    const flush=Math.exp(-((Math.abs(x)-.61)**2*41+(y+.22)**2*60))*step(z,.26,.56);
    tint.copy(apricot).lerp(vanilla,chin).lerp(peach,flush*.88).toArray(colors,i*3);
  }
  plush.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  plush.computeVertexNormals();
  put(head,plush,new T.MeshStandardMaterial({roughness:.85,vertexColors:true}),0,0,0,.507,.466,.43);
  for(const side of [-1,1]){
    const ear=group(head,side*.429,.111,-.039);
    oval(ear,side*.145,0,0,.221,.144,.102,coat);
    oval(ear,side*.165,-.014,.042,.175,.092,.071,'#ff907b');
    pack(ear);ears.push(ear);
    const horn=group(face,side*.295,.326,.031);
    horn.rotation.z=-side*.34;
    cyl(horn,0,.053,0,.076,.154,'#fff3db',.034);
    oval(horn,0,.124,0,.036,.044,.036,'#fff8e0');
    const ex=side*.203;
    const iris=group(eyes,ex,0,0,1,side*.357);
    oval(iris,0,0,0,.089,.101,.054,'#57281e');
    oval(iris,0,-.018,.021,.082,.081,.04,'#96532d');
    oval(iris,0,.009,.029,.074,.078,.04,'#301c26');
    oval(iris,-.024,.041,.067,.028,.029,.009,'#ffffff');
    oval(iris,.028,-.036,.062,.013,.013,.009,'#fff6d1');
    const brow=group(face,ex,.153,.343,1,side*.41);
    arc(brow,[[-.052,0,0],[0,.024,-.001],[.052,0,0]],.014,'#b45e32');
    const lid=group(happy,ex,.002,.393,1,side*.38);
    arc(lid,[[-.078,-.018,.006],[0,.038,.008],[.078,-.018,.006]],.021,cocoa);
    const cheek=group(face,side*.362,-.086,.337,1,side*.644);
    oval(cheek,0,0,0,.093,.049,.025,'#ff897a');
    for(const j of [-1,1])oval(cheek,j*.022,.008,.024,.008,.018,.006,'#ffd1ad').rotation.z=-.36;
  }
  // A plush muzzle and an upturned smile. Mouth origin doubles as the
  // contact point for the ice cream, noodles and cup.
  oval(face,0,-.144,.383,.234,.148,.103,'#ffe1b4');
  oval(face,0,-.104,.445,.159,.093,.084,'#ff9b89');
  for(const s of [-1,1])oval(face,s*.07,-.103,.52,.025,.033,.012,'#954a40').rotation.z=-.62*s;
  oval(face,-.028,-.059,.515,.026,.01,.006,'#ffceac');
  arc(face,[[-.103,-.184,.47],[-.061,-.208,.477],[0,-.215,.477],[.061,-.208,.477],[.103,-.184,.47]],.012,brown);
  for(let i=-1;i<=1;i++){
    const curl=oval(face,i*.068,.377-.018*i*i,.225,.061,.09,.051,'#ff9e48');
    curl.rotation.z=.49+i*.26;
    curl.rotation.x=-.75;
  }
  pack(face);pack(eyes);pack(happy);
  const mouth=group(head,0,-.219,.479);
  oval(mouth,0,0,0,.079,.053,.018,cocoa);
  oval(mouth,0,-.03,.015,.053,.031,.012,'#ff7380');pack(mouth);
  const fruit=group(head,0,.42,-.014);
  oval(fruit,0,.11,0,.193,.159,.18,'#ff7804');
  oval(fruit,0,.236,0,.082,.073,.077,'#ff8e06');
  bar(fruit,[0,.257,0],[-.01,.338,0],.015,'#69461a');
  oval(fruit,.113,.346,.004,.151,.045,.081,'#68bd2c').rotation.z=.32;
  oval(fruit,-.078,.174,.145,.026,.042,.012,'#ffe096').rotation.z=-.51;
  pack(fruit);

  function expression(t,ride,look,tilt,lean,bite,smile,stepPhase,turn) {
    const blink=step(Math.abs((t+.52)%3.62-1.81),.005,.092);
    // Ease the dark eyes into smiling arcs, even during a blink.
    const joy=step(smile,.39,.83);
    eyes.scale.y=.013+.987*blink*(1-joy);
    eyes.scale.z=.01+.99*(1-joy);
    eyes.visible=joy<.998;
    happy.visible=joy>.002;
    happy.scale.y=.018+.982*joy;
    happy.position.y=.017*(1-joy);
    mouth.scale.y=.01+.99*bite;
    mouth.scale.x=.46+.54*bite;
    mouth.position.z=.47+.018*bite;
    head.position.set(0,1.331+.018*sin(3*t)+stepPhase*.92,lean+.022);
    head.rotation.set(.03+lean*1.19,look,tilt+.058*sin(t*2.02)+.044*smile,'YXZ');
    ears.forEach((ear,i)=>{ear.rotation.z=(i?1:-1)*(-.32+.092*sin(t*3.27+i)+.28*smile+stepPhase*1.5)});
    fruit.rotation.z=.087*sin(t*3.1)-tilt*.39;
    fruit.position.y=.42+.008*sin(t*4.17)+stepPhase*.63;
    // Turn the shoulders with the gaze without letting go of the bars.
    body.rotation.y=ride*(PI/2+.30*(2*turn-1));
    body.scale.y=1+.012*sin(t*3.11)+stepPhase*.6;
    body.position.y=stepPhase*.49;
    tail.rotation.y=.87*sin(t*3.8);
  }
  return {head,mouth,expression};
}
