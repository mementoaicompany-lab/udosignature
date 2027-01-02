// 코코나라 파미 · one front wheel, two seats in line and a continuous cab shell.
// X points forward. The centre of the front fork lies in the XY plane.
export function createSouvenirCar(kit,parent) {
  const {T,group,put,box,bar,cyl,geo}=kit;
  const car=group(parent,.022,0,-.046,1.515,-.553);
  const pearl='#fffbee', pink='#ff81ae', rose='#dc4576', amber='#ffb20d';
  const trim='#192438', tyre='#202333', metal='#c1d5e3', edge='#60768c', glass='#245479';
  const {sin,cos,PI,abs}=Math;
  const sphere=(g,x,y,z,a,b,c,col,n=10)=>put(g,geo('fami-sphere'+n,()=>new T.SphereGeometry(1,n,n*.5)),col,x,y,z,a,b,c);
  const tube=(g,pts,r,col,n=12,s=6)=>put(g,new T.TubeGeometry(
    new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,s,false),col,0,0,0);
  function profile(z,width,color,draw,r=.012) {
    const shape=new T.Shape();draw(shape);shape.closePath();
    put(car,new T.ExtrudeGeometry(shape,{depth:width,curveSegments:5,bevelEnabled:r>0,
      bevelSize:r,bevelThickness:r,bevelSegments:2}),color,0,0,z-width*.5);
  }
  function surface(f,col,m=10,n=12,reverse=false){
    const pos=[],tri=[];
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++){
      pos.push(...f(j/m,2*i/n-1));
      if(!i||!j)continue;
      const a=j*(n+1)+i,b=a-n-1;
      tri.push(b-1,b,a,a,a-1,b-1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(reverse?tri.reverse():tri);
    g.computeVertexNormals();
    put(car,g,col,0,0,0);
  }
  // Each transverse section joins the perimeter rail exactly. The crown
  // deepens towards the windscreen. Glass, gaskets and paint share tangents.
  const spline=rows=>new T.CatmullRomCurve3(rows.map(p=>new T.Vector3(...p)));
  const side=spline([[-.78,.65],[-.862,1.017],[-.773,1.31],[-.625,1.464],
    [-.411,1.505],[-.171,1.501],[.049,1.436],[.263,1.294],[.455,1.077],[.594,.856]]);
  const crown=spline([[-.111,0],[-.109,.016],[-.087,.044],[-.035,.046],
    [0,.045],[.011,.045],[.022,.056],[.076,.05],[.121,.032],[.151,.014]]);
  const cab=(u,v,h=0)=>{
    const p=side.getPoint(u),d=crown.getPoint(u),t=1-v*v;
    return [p.x+d.x*(t+h),p.y+d.y*(t+h),.387*v];
  };
  const top=(from,to,color,m,n=14)=>surface((u,v)=>cab(from+(to-from)*u,v),color,m,n);
  top(0,.096,pink,3);
  top(.096,.265,glass,5);
  top(.265,.611,pearl,12);
  top(.611,.63,trim,2);
  top(.63,.982,glass,13);
  top(.982,1,trim,2);
  surface((u,v)=>cab(1-u,v,-.25),trim,18,8);
  // Soft sky gradient bands following the curved glass, plus a single wiper.
  surface((u,v)=>cab(.630+u*(.118+.041*v),.986*v,.042),'#5695b8',5,14);
  for(const [x,w,c] of [[.657,.044,'#a8dbee'],[.714,.01,'#d6f6ff']]){
    surface((u,v)=>cab(x+u*w+v*.039,v*.745,.072),c,2,12)
  }
  tube(car,[-.8,-.41,0,.36,.54].map(v=>cab(.949+.009*v,v,.13)),.012,trim,10);
  tube(car,[cab(.996,.53,.15),cab(.973,.26,.17),cab(.95,.02,.17)],.012,trim,6);
  // A low dark roof vent and rolled pearl edges around the side opening.
  const vent=group(car,-.173,1.544,0,1);
  vent.rotation.z=-.095;
  box(vent,0,0,0,.335,.042,.497,trim,.021);
  box(vent,0,.021,0,.272,.017,.425,'#3c5168',.008);
  const frame=[[-.78,.65],[-.862,1.017],[-.773,1.31],[-.625,1.464],
    [-.411,1.505],[-.171,1.501],[.049,1.436],[.263,1.294],[.455,1.077],[.594,.856],
    [.529,.683],[.345,.37],[.242,.258],[-.044,.246],[-.364,.27],[-.525,.333],
    [-.668,.502],[-.78,.65]];
  // Sill, rear apron and opening behind the front mudguard.
  profile(0,.647,trim,p=>p.moveTo(-.89,.564).lineTo(-.84,.281).lineTo(-.509,.176)
    .lineTo(.358,.176).lineTo(.54,.565).lineTo(.495,.77).lineTo(-.8,.815),.028);
  profile(0,.647,pink,p=>p.moveTo(-.897,.77).quadraticCurveTo(-.939,.469,-.694,.391)
    .lineTo(-.507,.287).lineTo(.28,.231).lineTo(.481,.633)
    .lineTo(.491,.748).lineTo(-.7,.783),.038);
  // A full-width fairing, rounded from the screen to the central wheel well.
  const hood=(u,v,offset=0)=>{
    const a=cab(1,v), round=1-v*v;
    return [a[0]+(.118+.006*round)*(1.95*u-1.1*u*u)+offset,
      a[1]-(.247+.034*round)*u,
      (.387-.022*u*u)*v];
  };
  const apron=(u,v)=>{
    const a=hood(1,v), cut=Math.max(0,1-(v/.62)**4);
    return [a[0]-(.312+.018*(1-v*v))*u-.098*cut*Math.min(u*3,1),
      a[1]-(a[1]-.202)*u,
      (.365+.013*u)*v];
  };
  surface((u,v)=>hood(u,v),pink,14,20);
  surface((u,v)=>apron(u,v*.485),trim,4,10);
  for(const s of [-1,1]){
    surface((u,v)=>apron(u,s*(.485+.515*(v+1)*.5)),pink,4,6,s<0);
    const Z=.39*s;
    const rail=frame.slice(0,-1).map(([x,y])=>new T.Vector3(x,y,Z));
    put(car,new T.TubeGeometry(new T.CatmullRomCurve3(rail,true),70,.052,10,true),pearl,0,0,0);
    // The same boundary samples close the cheek on either side of the fairing.
    for(const lower of [false,true]){
      surface((u,v)=>{
        const a=lower?apron(u,s):hood(u,s),t=((v+1)*.5)**1.65;
        const back=lower ? .455-.23*u : .573-.118*u;
        return [a[0]+(back-a[0])*t,a[1],a[2]*(1-t)+s*(.393*t+.023*sin(t*PI))];
      },pink,lower?4:14,6,s<0);
    }
    profile(s*.38,.041,pink,p=>p.moveTo(-.753,.873).lineTo(.527,.789).lineTo(.268,.322)
      .quadraticCurveTo(.238,.293,.138,.298).lineTo(-.387,.329)
      .quadraticCurveTo(-.56,.344,-.753,.873),.014);
    profile(s*.409,.009,amber,p=>p.moveTo(-.746,.874).lineTo(.534,.803)
      .lineTo(.449,.614).quadraticCurveTo(-.024,.689,-.624,.618),.012);
    tube(car,[[-.755,.899,.389*s],[-.285,.87,.406*s],[.526,.826,.395*s]],.017,trim,8);
    sphere(car,-.491,.757,s*.435,.093,.043,.014,trim);
    sphere(car,-.501,.777,s*.444,.06,.007,.006,edge,8);
    sphere(car,.281,.55,s*.425,.033,.033,.012,'#fd7920',8);
    profile(s*.419,.004,pearl,p=>p.moveTo(-.496,.574).lineTo(.123,.387)
      .quadraticCurveTo(.173,.361,.11,.36).lineTo(-.161,.401),0);
    profile(s*.423,.003,'#913857',p=>p.moveTo(-.503,.574).lineTo(-.133,.431)
      .lineTo(.028,.395).lineTo(-.198,.505),0);
    // Short stalk mirrors facing aft. The front shell is glossy black.
    bar(car,[.528,.804,.415*s],[.471,.872,.548*s],.025,trim);
    sphere(car,.498,.903,s*.555,.082,.063,.124,trim,14);
    sphere(car,.444,.903,s*.559,.041,.049,.095,'#819fb2');
    sphere(car,-.917,.693,s*.28,.053,.06,.084,'#eb354e');
  }
  // Single clear wing-shaped light assembly. Build each optical layer over
  // the same hood surface instead of using lights sticking out of the nose.
  function lens(scale,out,col){
    surface((u,v)=>{
      const f=abs(v),a=.292-.183*f;
      const b=f<.51 ? .966-.238*f : .515-.14*f;
      return hood(.45+((a+(b-a)*u)-.45)*scale,.937*v*scale,out);
    },col,5,24);
  }
  lens(1,.003,'#4d6075');
  lens(.936,.006,metal);
  lens(.81,.009,'#e0f4fb');
  for(const s of [-1,1]){
    // Two faceted reflectors behind a single, flush lens.
    for(const [r,d,tint] of [[1,.013,'#f8db9b'],[.76,.017,'#ffffef']])
      surface((u,v)=>hood(.55+.137*r*(u*2-1)*Math.sqrt(1-.98*v*v),s*(.21+r*v*.16),d),
        tint,3,8,s<0);
    for(let i=0;i<3;i++)sphere(car,...hood(.314-i*.024,s*(.55+i*.098),.009),.006,.009,.012,'#f3fcff',8);
  }
  sphere(car,...hood(.814,0,.009),.008,.023,.025,edge);
  sphere(car,...hood(.814,0,.014),.007,.014,.017,'#ffefaa');
  // Compact tandem seat, helmet liners, fringe, cheeks and gloved hands.
  box(car,-.177,.806,0,1.196,.061,.748,trim,.028);
  sphere(car,.407,.796,0,.111,.092,.315,trim);
  bar(car,[.267,.836,0],[.226,.942,0],.029,trim);
  bar(car,[.226,.942,-.229],[.226,.942,.229],.022,trim);
  for(const [x,y,hat,shirt,hair] of [[-.06,1.074,pearl,'#18adaf','#51291a'],[-.499,1.13,'#ffe083','#ff5b4f','#542a22']]){
    const g=group(car,x,y,0,1,-.77);
    sphere(car,x-.195,.944,0,.071,.23,.228,trim);
    sphere(car,x,.879,0,.148,.204,.22,shirt);
    sphere(g,-.03,.036,0,.193,.202,.201,hat,16);
    sphere(g,.027,.02,0,.172,.171,.178,hair,16);
    sphere(g,.071,-.014,0,.156,.152,.167,'#ffc398',16);
    for(const s of [-1,1]){
      sphere(g,-.027,-.007,s*.168,.067,.081,.038,hat);
      sphere(g,.205,.003,s*.069,.021,.034,.02,'#392334',10);
      sphere(g,.222,.017,s*.067,.007,.009,.007,pearl,8);
      sphere(g,.174,-.046,s*.114,.017,.017,.031,'#ff8074',10);
      sphere(g,.073,.056,s*.145,.076,.052,.032,hair);
    }
    sphere(g,.153,.086,-.05,.045,.042,.1,hair);
    sphere(g,.104,.13,0,.143,.026,.181,hat,16);
    tube(g,[[.217,-.052,-.035],[.221,-.068,0],[.217,-.052,.035]],.008,'#68282a',6,5);
  }
  for(const s of [-1,1]){
    bar(car,[-.055,.909,s*.159],[.198,.933,s*.168],.054,'#18adaf');
    sphere(car,.213,.939,s*.168,.05,.044,.046,'#ffc298');
  }
  // Wheel guards cup the full width of each tyre with a turned edge.
  for(const [x,z] of [[.788,0],[-.742,.406],[-.742,-.406]]){
    const wheel=group(car,x,.238,z);
    const ring=(r,t,d,c,n=24,m=7)=>put(wheel,new T.TorusGeometry(r,t,m,n),c,0,0,d);
    const hub=(r,width,c)=>{cyl(wheel,0,0,0,r,width,c,r,24).rotation.x=PI/2};
    ring(.168,.07,0,tyre,28,10);
    hub(.144,.123,'#364459');
    hub(.043,.172,metal);
    for(const s of [-1,1]){
      ring(.126,.013,s*.062,metal,24,5);
      for(let i=0;i<6;i++){
        const a=i*PI/3;
        bar(wheel,[.034*cos(a),.034*sin(a),.068*s],
          [.119*cos(a+.19),.119*sin(a+.19),.064*s],.011,metal,5);
      }
      sphere(wheel,0,0,.087*s,.024,.024,.009,trim,8);
      if(!z){
        bar(wheel,[-.141,.39,.094*s],[0,0,.094*s],.026,metal);
        bar(wheel,[-.083,.23,.094*s],[0,0,.094*s],.032,pink);
        bar(wheel,[-.057,.159,.121*s],[-.027,.072,.121*s],.013,'#ffad24');
      }
    }
    const guard=z?trim:pink;
    const arch=(u,v)=>{
      const a=(z?2.932:2.418)-u*(z?2.44:1.83),r=.303-.039*v*v;
      return [x+r*cos(a),.238+r*sin(a),z+v*.116]
    };
    surface(arch,guard,17,10);
    surface(arch,z?tyre:rose,12,6,true);
    for(const s of [-1,1])tube(car,Array.from({length:10},(_,i)=>arch(i/9,s)),.014,guard,15);
    for(const t of [0,1])tube(car,[-1,-.5,0,.5,1].map(v=>arch(t,v)),.013,guard,6);
  }
}
