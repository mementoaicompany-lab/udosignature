/* 똘똘씨. Face towards +Z. Static details are batched by joint, so the eyes,
   ears, fruit, mouth and tail can act independently even on a phone. */
export function makeTtol({T,group,put,ball,bar,box,cyl,torus,pack},parent) {
  const {sin,PI}=Math, step=T.MathUtils.smoothstep;
  const coat='#ffaa5d',light='#ffca8a', cream='#ffe3b1', brown='#602f21',
        cocoa='#351d25',grape='#860c69',leaf='#52542a';
  const sphere=new T.SphereGeometry(1,28,18);
  const oval=(g,x,y,z,w,h,d,c)=>put(g,sphere,c,x,y,z,w,h,d);
  const body=group(parent), head=group(parent), eyes=group(head,0,.017,.34);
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
  const tail=group(body,0,.55,-.365);
  arc(tail,[[0,0,0],[0,.029,-.103],[0,-.142,-.194]],.024,coat);
  ball(tail,0,-.17,-.191,.06,.094,.062,'#cc6c30');pack(tail);

  // Broad cheeks, pink muzzle, ivory horn buds and apricot forelock.
  const face=group(head);
  oval(face,0,.013,0,.431,.403,.371,coat);
  oval(face,0,-.119,.023,.445,.271,.354,light);
  oval(face,0,-.151,.195,.347,.212,.217,cream);
  const ears=[], happy=group(head);
  for(const side of [-1,1]){
    const ear=group(head,side*.361,.091,-.019);
    ball(ear,side*.145,0,0,.214,.127,.092,coat,2);
    ball(ear,side*.162,-.014,.043,.172,.088,.061,'#fa947a',2);
    pack(ear);ears.push(ear);
    const horn=group(face,side*.232,.303,-.016);
    horn.rotation.z=-side*.286;
    cyl(horn,0,.056,0,.068,.149,'#fff1cc',.036);
    ball(horn,0,.125,0,.037,.043,.037,'#fff8da');
    ball(face,side*.299,-.116,.286,.081,.044,.022,'#ff8975',2).rotation.y=side*.654;
    const ex=side*.181;
    oval(eyes,ex,0,0,.062,.076,.047,cocoa);
    ball(eyes,ex,-.029,.036,.04,.028,.009,'#804026');
    ball(eyes,ex-.018,.029,.044,.02,.022,.008,'#ffffff');
    ball(eyes,ex+.021,-.018,.046,.009,.009,.006,'#ffe6bc');
    arc(face,[[ex-.053,.142,.307-side*-.022],[ex,.167,.304],[ex+.053,.145,.307-side*.022]],.012,'#ac5627');
    arc(happy,[[ex-.061,-.004,.35+side*.028],[ex,.042,.359],[ex+.061,-.004,.35-side*.028]],.016,cocoa);
  }
  oval(face,0,-.104,.39,.172,.096,.087,'#ff9982');
  for(const s of [-1,1])oval(face,s*.077,-.102,.466,.031,.037,.014,'#863d38').rotation.z=-.5*s;
  torus(face,.081,-.137,.478,.027,.007,'#ffcb41');
  for(let j=-1;j<=1;j++)ball(face,j*.068,.334,.173,.056,.089,.054,'#f89444').rotation.z=.57;
  arc(face,[[-.095,-.194,.401],[0,-.222,.408],[.095,-.194,.401]],.012,brown);
  pack(face);pack(eyes);pack(happy);
  const mouth=group(head,0,-.217,.409);
  ball(mouth,0,0,0,.068,.051,.019,cocoa);
  ball(mouth,0,-.031,.018,.047,.028,.019,'#ff6177');pack(mouth);
  const fruit=group(head,0,.373,-.02);
  oval(fruit,0,.094,0,.164,.143,.161,'#ff7b04');
  ball(fruit,0,.21,0,.071,.071,.07,'#ff8e06');
  bar(fruit,[0,.228,0],[-.012,.302,0],.014,'#69461a');
  ball(fruit,.102,.307,.004,.135,.04,.058,'#68b528',2).rotation.z=.27;
  ball(fruit,-.074,.16,.115,.025,.037,.011,'#ffdb77').rotation.z=-.51;
  pack(fruit);

  function expression(t,ride,look,tilt,lean,bite,smile,stepPhase) {
    const blink=step(Math.abs((t+.52)%3.62-1.81),.005,.092);
    eyes.visible=smile<.55;happy.visible=!eyes.visible;
    eyes.scale.y=.054+.946*blink*(1-.75*smile);
    mouth.scale.y=.01+.99*bite;
    mouth.position.z=.394+.025*bite;
    head.position.set(0,1.345+.018*sin(3*t)+stepPhase*.54,lean+.022);
    head.rotation.set(.03+lean*1.19,look,tilt,'YXZ');
    ears.forEach((ear,i)=>{ear.rotation.z=(i?1:-1)*(-.224+.086*sin(t*3.27+i)+.28*smile+stepPhase*1.5)});
    fruit.rotation.z=.087*sin(t*3.1)-tilt*.39;
    fruit.position.y=.373+.008*sin(t*4.17)+stepPhase*.63;
    body.rotation.y=ride*1.27;
    body.scale.y=1+.012*sin(t*3.11);
    tail.rotation.y=.87*sin(t*3.8);
  }
  return {head,expression};
}
