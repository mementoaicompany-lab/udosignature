// The Fami has a single front fork, two rear wheels and tandem seats.
// Build one shared set of rigid parts per diorama. Only the wheel axles spin.
const fleet = new WeakMap();
const axleHeight = .228;

export function createFami(kit,parent,x,y,z,s,a,animate=false){
  const {group,pack}=kit;
  if(!fleet.has(pack)) fleet.set(pack,model(kit));
  const {shell,tire}=fleet.get(pack);
  const root=group(parent,x,y,z,s,a);
  const body=shell.clone();
  root.add(body);
  const wheels=[[.78,0],[-.73,.409],[-.73,-.409]].map(([dx,dz])=>{
    const wheel=tire.clone();
    wheel.position.set(dx,axleHeight,dz);
    root.add(wheel);
    return wheel;
  });
  function drive(distance){
    if(!animate)return;
    for(const wheel of wheels)wheel.rotation.z=-distance/axleHeight;
    body.position.y=.006*Math.sin(distance*4.2);
    body.rotation.z=.007*Math.sin(distance*2.5);
  }
  return {root,drive};
}

function model({T,put,ball,box,cyl,bar,pack}){
  const shell=new T.Group(), tire=new T.Group();
  const pink='#ff76ad', rose='#ec438a', cream='#fff9e9', yellow='#ffbf16';
  const ink='#182943', rubber='#222c42', steel='#a8c4d4', ivory='#fff2d5';
  // Side profiles are drawn in the xy plane, then given real depth across the cabin.
  function panel(color,depth,z,draw,edge=.012){
    const shape=new T.Shape();
    draw(shape);
    shape.closePath();
    const skin=new T.ExtrudeGeometry(shape,{
      depth,curveSegments:4,bevelEnabled:edge>0,bevelSegments:1,
      bevelSize:edge,bevelThickness:edge
    });
    return put(shell,skin,color,0,0,z-depth/2);
  }
  function wheelDisc(radius,width,z,color){
    cyl(tire,0,0,z,radius,width,color,radius,16).rotation.x=Math.PI/2;
  }
  wheelDisc(axleHeight,.156,0,rubber);
  wheelDisc(.159,.164,0,cream);
  wheelDisc(.121,.171,0,'#536680');
  wheelDisc(.057,.194,0,yellow);
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const r=i*Math.PI*2/5;
      bar(tire,[.048*Math.cos(r),.048*Math.sin(r),side*.087],
        [.129*Math.cos(r),.129*Math.sin(r),side*.087],.015,cream,6);
    }
  }
  pack(tire);

  // Floor, bubble-shaped body, headlamp and pointed nose.
  box(shell,-.145,.206,0,1.28,.108,.655,ink,.05);
  panel(pink,.693,0,p=>p.moveTo(-.82,.74)
    .quadraticCurveTo(-.85,.51,-.63,.31).lineTo(-.42,.223)
    .lineTo(.43,.223).lineTo(.57,.45).quadraticCurveTo(.63,.545,.822,.555)
    .quadraticCurveTo(.919,.58,.84,.765).lineTo(.71,.835)
    .lineTo(-.72,.845),.028);
  box(shell,.872,.664,0,.083,.133,.565,rose,.04);
  box(shell,.899,.677,0,.061,.088,.504,'#fff9bc',.03);
  ball(shell,.918,.653,0,.042,.079,.112,'#fffce0');
  // The roof curls around the rear seat. The windshield is inset from its arch.
  panel(cream,.72,0,p=>p.moveTo(-.84,.789)
    .bezierCurveTo(-.857,1.24,-.632,1.426,-.214,1.426)
    .quadraticCurveTo(.098,1.431,.308,1.294).lineTo(.26,1.238)
    .quadraticCurveTo(.06,1.335,-.21,1.322)
    .quadraticCurveTo(-.708,1.33,-.703,.789),.017);
  panel('#4291be',.696,0,p=>p.moveTo(.23,1.30)
    .quadraticCurveTo(.591,1.117,.732,.793).lineTo(.643,.793)
    .quadraticCurveTo(.465,1.094,.194,1.249));
  panel(pink,.664,0,p=>p.moveTo(-.644,1.324)
    .quadraticCurveTo(-.376,1.53,.153,1.396).lineTo(.19,1.364)
    .quadraticCurveTo(-.26,1.468,-.644,1.296),.009);
  panel('#8ad6eb',.545,0,p=>p.moveTo(.36,1.227)
    .lineTo(.43,1.168).lineTo(.419,1.151).lineTo(.34,1.217),.004);
  box(shell,-.057,.814,0,1.242,.099,.582,ink,.044);

  // Two little helmeted travelers. Open sides keep their silhouettes readable.
  for(const [cx,cy,shirt,helmet] of [[.13,1.04,'#15c8c7',ivory],[-.338,1.07,'#ff6357','#ffde79']]){
    box(shell,cx-.176,.906,0,.10,.257,.43,ink,.049);
    ball(shell,cx,.883,0,.171,.167,.215,shirt);
    ball(shell,cx-.026,cy+.047,0,.192,.189,.212,helmet);
    ball(shell,cx+.03,cy,0,.164,.157,.19,'#ffbd8c');
    for(const side of [-1,1]){
      ball(shell,cx-.113,cy+.003,side*.163,.057,.059,.033,'#965b40',0);
      ball(shell,cx+.124,cy+.023,side*.146,.022,.032,.019,ink,0);
      ball(shell,cx+.079,cy-.031,side*.176,.037,.021,.014,'#ff736b',0);
    }
    ball(shell,cx+.124,cy+.116,0,.117,.027,.178,helmet);
  }
  for(const side of [-1,1]){
    // White door surround and a tapered, curved yellow stripe unique to the Fami.
    panel(cream,.037,side*.367,p=>p.moveTo(-.806,.87)
      .lineTo(.589,.772).lineTo(.408,.4)
      .quadraticCurveTo(.322,.2,.172,.2).lineTo(-.33,.224)
      .quadraticCurveTo(-.61,.246,-.806,.87));
    panel(pink,.025,side*.39,p=>p.moveTo(-.722,.825).lineTo(.514,.757)
      .lineTo(.326,.38).quadraticCurveTo(.275,.271,.156,.271)
      .lineTo(-.313,.289).quadraticCurveTo(-.536,.295,-.722,.825));
    panel(yellow,.021,side*.412,p=>p.moveTo(-.724,.864)
      .lineTo(.514,.761).quadraticCurveTo(.532,.61,.408,.613)
      .quadraticCurveTo(-.16,.699,-.61,.574).lineTo(-.724,.864));
    panel(cream,.057,side*.363,p=>p.moveTo(.195,1.355)
      .quadraticCurveTo(.522,1.178,.648,.858)
      .quadraticCurveTo(.69,.793,.558,.594).lineTo(.407,.39)
      .lineTo(.39,.442).lineTo(.53,.753)
      .quadraticCurveTo(.594,.927,.142,1.297),.015);
    ball(shell,-.51,.75,side*.437,.092,.044,.018,ink);
    ball(shell,.397,.701,side*.437,.039,.041,.02,'#ff812c');
    bar(shell,[.573,.784,side*.376],[.514,.87,side*.52],.022,ink);
    ball(shell,.492,.885,side*.522,.074,.078,.058,ink);
    ball(shell,.492,.893,side*.563,.044,.041,.015,'#89d5f0');
    ball(shell,-.822,.643,side*.265,.059,.065,.07,'#f72e56');
    // Dark rear fenders, pink front fender and the exposed silver fork.
    panel(ink,.186,side*.401,p=>p.moveTo(-.991,.284)
      .bezierCurveTo(-.957,.565,-.531,.612,-.452,.286)
      .lineTo(-.502,.28).bezierCurveTo(-.592,.519,-.871,.519,-.946,.279),.01);
    bar(shell,[.653,.569,side*.106],[.78,axleHeight,side*.106],.035,steel);
    ball(shell,.78,axleHeight,side*.108,.047,.047,.041,ink,0);
  }
  panel(pink,.234,0,p=>p.moveTo(.524,.327)
    .quadraticCurveTo(.726,.638,.986,.403)
    .lineTo(.916,.411).quadraticCurveTo(.7,.52,.559,.31));
  pack(shell);
  return {shell,tire};
}
