// 하우목동항. A moving enamel ferry and a fixed landing in island units.
// The boat faces +X to match the wake and the guide's projection.
import * as T from 'three';

const ivory='#fff7dc',white='#fffdf4',navy='#12325a',coral='#ef4027',
      amber='#ffa628',brass='#ffca61',dark='#162b44';
const {sin,cos,PI}=Math;

// 우도사랑 5호. The high cutaway bow is a pair of cheeks, with a real
// gap between them for a hinged car ramp. The stern stays nearly square.
function plating(rows){
 const points=[],idx=[],n=24;
 for(const [y,a,b,d] of rows){
   for(let corner=0;corner<4;corner++){
     const rx=corner===0||corner===3?b-.14:a+.14;
     const rz=corner<2?d-.14:.14-d;
     for(let j=0;j<6;j++){
       const t=PI*.5*(corner+j/5),i=points.length/3;
       points.push(rx+.14*cos(t),y,rz+.14*sin(t));
       if(i<n)continue;
       const k=(i+1)%n?i+1:i+1-n;
       idx.push(i-n,i,k,k,k-n,i-n)
     }
   }
 }
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute(points,3));
 shape.setIndex(idx);shape.computeVertexNormals();
 return shape
}

// Both outward faces share one transparent name decal. Winding and text
// direction reverse together as the ferry turns in front of the landing.
function nameplate(boat){
 const can=document.createElement('canvas');
 can.width=512;can.height=96;
 const ctx=can.getContext('2d');
 ctx.font='900 83px UdoRound, IslandText, system-ui, sans-serif';
 ctx.textBaseline='middle';ctx.textAlign='center';
 ctx.fillStyle='#112453';ctx.fillText('우도사랑 5호',256,46,490);
 const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const shape=new T.BufferGeometry();
 const pts=[],UV=[],idx=[];
 for(const s of [-1,1]){
   const i=pts.length/3;
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
     pts.push(.185+(u-.5)*1.52*s,.595+(v-.5)*.274,.613*s);
     UV.push(u,v)
   }
   idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 shape.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 shape.setAttribute('uv',new T.Float32BufferAttribute(UV,2));shape.setIndex(idx);
 boat.add(new T.Mesh(shape,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})))
}

function passengerBoat({group,put,geo,box,cyl,bar,pack},scene){
 const ferry=group(scene);
 const violet='#8b55d9',iris='#a276e5',ink='#152548',glass='#164377',teal='#009f9d';
 const skin=(color,...rows)=>put(ferry,plating(rows),color,0,0,0);
 const pane=(x,y,z,w,h,d)=>{
   const side=d<w;
   const paneShape=geo('porthole'+[w,h,d],()=>{
     // Bevel the outline in the window plane rather than the depth.
     const shape=new T.Shape();
     const a=(side?w:d)/2,b=h/2,r=.035;
     shape.moveTo(-a+r,-b);
     shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,r-b);
     shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);
     shape.lineTo(r-a,b);shape.quadraticCurveTo(-a,b,-a,b-r);
     shape.lineTo(-a,r-b);shape.quadraticCurveTo(-a,-b,r-a,-b);
     const thick=side?d:w;
     return new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false,curveSegments:3}).translate(0,0,-thick/2)
   });
   put(ferry,paneShape,glass,x,y,z).rotation.y=side?0:PI/2
 };
 const cuboid=(...args)=>box(ferry,...args);
 const line=(a,b,r,c)=>bar(ferry,a,b,r,c,7);
 const bead=(x,y,z,r,c)=>put(ferry,geo('ferry-bead',()=>new T.SphereGeometry(1,10,6)),c,x,y,z,r,r,r);
 skin(ink,[-.19,-1.276,1.111,.47],[-.032,-1.453,1.266,.543],[.122,-1.502,1.371,.597]);
 skin('#352364',[.059,-1.488,1.351,.588],[.115,-1.531,1.39,.617],[.144,-1.531,1.39,.617]);
 skin(violet,[.144,-1.531,1.39,.617],[.167,-1.514,1.405,.611],[.29,-1.519,1.454,.615],[.437,-1.521,1.497,.611]);
 skin(iris,[.418,-1.523,1.494,.613],[.442,-1.523,1.504,.613],[.457,-1.512,1.509,.609]);
 skin(white,[.456,-1.512,1.509,.609],[.503,-1.52,1.541,.609],[.557,-1.5,1.547,.594],
   [.578,-1.471,1.509,.565],[.578,-1.426,1.477,.516]);
 cuboid(.01,.524,0,2.979,.106,1.087,teal,.042);
 // Swept bulwarks, including the concave cutout ahead of the cabin.
 const rim=new T.Shape();
 rim.moveTo(-1.42,.475);rim.lineTo(1.4,.475);rim.lineTo(1.614,.858);
 rim.quadraticCurveTo(1.632,.921,1.569,.921);rim.lineTo(1.139,.921);
 rim.bezierCurveTo(1.029,.921,1.068,.775,.907,.775);
 rim.lineTo(.17,.775);rim.bezierCurveTo(-.064,.775,-.068,.848,-.101,.908);
 rim.lineTo(-.181,.894);rim.lineTo(-.181,.779);
 rim.lineTo(-1.455,.779);rim.lineTo(-1.455,.523);rim.closePath();
 const cheeks=new T.ExtrudeGeometry(rim,{depth:.049,bevelSize:.017,bevelThickness:.017,bevelSegments:2,curveSegments:5});
 for(const s of [-1,1]){
   put(ferry,cheeks,white,0,0,s*.565-.0245);
   // Port and starboard anchor pockets and rubber fenders.
   cuboid(1.261,.646,.613*s,.152,.163,.055,ink,.025).rotation.z=.739;
   line([1.251,.646,.629*s],[1.251,.646,.677*s],.045,'#414660');
   for(const x of [-1.268,-.856]){
     put(ferry,geo('ferry-fender',()=>new T.TorusGeometry(.086,.048,6,16)),ink,x,.492,.632*s);
     line([x,.602,.628*s],[x,.718,.608*s],.014,'#b5a698')
   }
   for(const z of [.112,.505])cuboid(.859,.578,s*z,1.219,.007,.022,'#fff5af');
 }
 // Two tiny cars on the green ramp deck, pointing into the bow gate.
 for(const s of [-1,1]){
   const z=s*.297,x=s<0 ? .526:.413,paint=s<0?'#f86836':'#ffba22';
   cuboid(x,.635,z,.59,.081,.286,'#166673',.034);
   cuboid(x,.691,z,.578,.138,.326,paint,.064);
   cuboid(x-.029,.773,z,.345,.172,.28,glass,.083);
   cuboid(x-.029,.846,z,.227,.051,.237,paint,.024);
   cuboid(x+.28,.688,z,.026,.048,.239,white);
   for(const d of [-1,1])for(const k of [-1,1])
     line([x+d*.173,.629,z+k*.136],[x+d*.173,.629,z+k*.168],.059,ink)
 }
 // Forward lifting gantry with radiused shoulders, mooring winches,
 // suspension lines and a partially raised, ribbed loading ramp.
 const ramp=group(ferry,1.425,.562,0);ramp.rotation.z=1.252;
 box(ramp,.245,0,0,.509,.064,.961,'#16455c',.027);
 box(ramp,.243,-.031,0,.461,.024,.936,iris,.011);
 for(let j=0;j<5;j++)box(ramp,.056+j*.09,.028,0,.061,.041,.919,'#31a88c');
 for(let j=-2;j<=2;j++)box(ramp,.246,-.039,j*.203,.418,.038,.035,'#7753c4',.016);
 box(ramp,.496,0,0,.067,.077,.961,amber,.03);
 const frame=new T.CatmullRomCurve3([
   [1.214,.866,-.533],[1.214,1.415,-.533],[1.214,1.558,-.482],[1.214,1.612,-.347],
   [1.214,1.612,.347],[1.214,1.558,.482],[1.214,1.415,.533],[1.214,.866,.533]
 ].map(v=>new T.Vector3(...v)));
 put(ferry,new T.TubeGeometry(frame,23,.043,8,false),white,0,0,0);
 cuboid(1.214,1.619,0,.129,.081,.769,white,.038);
 cuboid(1.214,1.715,0,.024,.026,.755,white);
 for(let j=-2;j<=2;j++)cuboid(1.214,1.671,j*.185,.024,.092,.021,white);
 for(const s of [-1,1]){
   line([1.213,1.526,s*.502],[1.592,1.014,s*.463],.011,ink);
   line([1.213,1.47,s*.535],[.977,.794,s*.551],.012,navy);
   cyl(ferry,1.095,.948,.54*s,.049,.102,teal);
   for(const x of [1.317,1.496])cyl(ferry,x,.962,.547*s,.013,.112,white,.013,6);
   line([1.22,1.009,.545*s],[1.524,1.009,.545*s],.015,white);
 }
 cyl(ferry,1.214,1.726,0,.023,.159,ink);
 bead(1.214,1.815,0,.043,brass);
 // Stacked passenger cabin, glass wheelhouse and a shorter aft sunshade.
 const decks=[
   {x:-.801,y:.929,w:1.414,d:1.169,count:5},
   {x:-.527,y:1.424,w:.798,d:1.037,count:3}
 ];
 for(const {x,y,w,d,count} of decks){
   const front=x+w/2;
   cuboid(x,y+.036,0,w,.418,d,white,.079);
   if(count===5){
     cuboid(x,y-.165,0,w+.159,.089,1.283,white,.044);
     cuboid(x,y-.113,0,w+.09,.029,1.24,'#9985cf')
   }
   for(const s of [-1,1]){
     for(let k=0;k<count;k++){
       const px=x+(k-(count-1)*.5)*(w-.092)/count;
       pane(px,y+.075,.5*d*s,.211,.201,.066);
       cuboid(px,y+.126,(d*.5+.038)*s,.148,.014,.012,'#91ccea')
     }
   }
   for(let k=-2;k<=2;k++){
     pane(front,y+.075,k*.181,.045,.187,.156);
     cuboid(front+.026,y+.128,k*.181,.014,.014,.109,'#c7f0ff')
   }
 }
 cuboid(-.793,.714,0,1.407,.338,1.025,ink,.068);
 cuboid(-.757,1.197,0,1.682,.106,1.273,white,.052);
 for(let i=-2;i<=2;i++){
   pane(-1.516,.996,.199*i,.037,.184,.157);
   cuboid(-1.538,1.037,.199*i,.014,.014,.117,'#91ccea')
 }
 cuboid(-1.511,1.406,0,.035,.027,1.219,white);
 cuboid(-1.511,1.313,0,.035,.027,1.219,white);
 for(const j of [-1,0,1])cuboid(-1.511,1.327,.304*j,.031,.17,.031,white);

 cuboid(-.707,1.218,0,1.561,.058,1.298,'#9b7bd8',.027);
 cuboid(-.518,1.633,0,.963,.116,1.173,iris,.056);
 cuboid(-.521,1.685,0,.821,.021,1.008,'#b392e9',.01);
 cuboid(-1.231,1.581,0,.536,.088,1.084,'#9464d7',.043);
 for(const s of [-1,1]){
   cyl(ferry,-1.41,1.367,s*.475,.023,.345,white);
   // A wraparound guard rail and striped life rings.
   for(const y of [1.313,1.406]){
     cuboid(-.796,y,.607*s,1.452,.026,.033,white)
   }
   for(let j=0;j<=4;j++)cuboid(-1.506+j*.355,1.313,.599*s,.035,.199,.035,white);
   for(const x of [-1.187,-.387]){
     put(ferry,geo('ferry-ring',()=>new T.TorusGeometry(.101,.031,6,20)),coral,x,1.338,.638*s);
     for(let k=0;k<4;k++){
       put(ferry,geo('ferry-tape',()=>new T.TorusGeometry(.101,.034,5,2,.37)),white,x,1.338,.638*s)
         .rotation.z=.59+k*PI*.5
     }
   }
   cyl(ferry,-.257,1.695,s*.443,.043,.066,navy);
   bead(-.257,1.742,s*.443,.043,s<0?coral:'#13db92')
 }
 for(const y of [1.313,1.406])cuboid(-.072,y,0,.035,.027,1.219,white);
 for(const i of [-1,0,1])cuboid(-.072,1.327,.304*i,.031,.17,.031,white);
 // Raked mast, radar and navigation lights keep a clear silhouette.
 cyl(ferry,-.567,1.732,0,.111,.115,white,.086);
 line([-.56,1.732,0],[-.68,2.17,0],.038,white);
 line([-.666,2.121,0],[-.681,2.324,0],.016,navy);
 line([-.676,2.163,0],[-.848,1.684,0],.009,'#4d5375');
 bead(-.681,2.332,0,.038,coral);
 line([-.618,1.928,-.207],[-.618,1.928,.207],.024,white);
 cuboid(-.593,2.081,0,.195,.059,.09,white,.024);
 cyl(ferry,-.54,2.115,0,.034,.055,amber);
 cyl(ferry,-.379,1.777,0,.043,.133,white);
 cuboid(-.379,1.861,0,.143,.101,.454,white,.049);
 for(const s of [-1,1])line([-.379,1.861,.212*s],[-.379,1.861,.233*s],.031,'#94aabf');
 // The ferry moves, so stationary shadows can't shade its windows.
 // Tint glazing from marine blue up to sky blue and soften the keel.
 const {position,color}=pack(ferry).geometry.attributes;
 const paneColor=new T.Color(glass);
 for(let i=0;i<position.count;i++){
   const y=position.getY(i),x=position.getX(i);
   if(y>.888&&Math.abs(color.getZ(i)-paneColor.b)<.00001&&Math.abs(color.getX(i)-paneColor.r)<.00001){
     const k=T.MathUtils.smoothstep(y-(y>1.28?1.499:1.004),-.046,.076);
     color.setXYZ(i,.008+.054*k,.027+.227*k,.078+.399*k)
   }else{
     const shade=y<.44 ? .51+.49*T.MathUtils.smoothstep(y,.08,.45)
       :x<-.09&&y<1.23 ? .87+.13*cos(14*(y-.991)):1;
     color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade)
   }
 }
 if(typeof document!=='undefined')nameplate(ferry);
 return ferry
}

export function beacon({group,geo,put,cyl,box,torus},pier,x,y,z,scale){
 const b=group(pier,x,y,z,scale);
 const lens=geo('beacon',()=>new T.SphereGeometry(1,16,9));
 cyl(b,0,.104,0,.662,.212,navy,.64,20);
 cyl(b,0,.244,0,.603,.159,white,.54,20);
 cyl(b,0,1.43,0,.534,2.27,white,.345,24);
 cyl(b,0,1.4,0,.47,.544,coral,.421,24);
 cyl(b,0,2.463,0,.375,.305,coral,.542,20);
 cyl(b,0,2.645,0,.631,.142,navy,.63,24);
 torus(b,0,2.722,0,.578,.054,ivory,true);
 for(let i=0;i<8;i++){
   const a=i*PI/4;
   cyl(b,.56*sin(a),2.88,.56*cos(a),.022,.326,navy,.022,6);
   cyl(b,.362*sin(a),3.025,.362*cos(a),.033,.622,navy,.033,6)
 }
 torus(b,0,3.03,0,.568,.033,coral,true);
 cyl(b,0,3.048,0,.339,.544,'#ffd451',.339,16);
 put(b,lens,'#fff7ae',0,3.03,0,.355,.201,.355);
 cyl(b,0,3.324,0,.564,.112,coral,.596,24);
 put(b,lens,coral,0,3.352,0,.577,.378,.577);
 cyl(b,0,3.766,0,.082,.164,navy);
 put(b,lens,brass,0,3.89,0,.101,.118,.101);
 box(b,0,.608,.494,.32,.579,.114,navy,.052);
 put(b,lens,navy,0,.879,.48,.158,.16,.057);
 for(let i=0;i<2;i++){
   const y=1.409+i*.621,z=.445-i*.052;
   torus(b,0,y,z,.117,.037,brass);
   put(b,lens,navy,0,y,z,.105,.105,.037)
 }
}

export function buildHarbour(kit,fixed,scene,sign){
 const {group,geo,put,box,cyl,torus,bar}=kit;
 const pier=group(fixed,-8.42,0,8.68);
 box(pier,0,.5,0,1.855,.342,4.525,'#804b36',.089);
 for(let j=0;j<17;j++){
   const timber=['#edaf6e','#ffc882','#efa463','#ffd398'][j%4];
   box(pier,0,.713,(j-8)*.264,1.903,.149,.255,timber,.028)
 }
 box(pier,0,.558,2.22,1.823,.243,.162,'#ac613c',.052);
 // Wood caps, rope lashings and tire fenders at the waterline.
 for(const s of [-1,1]){
   const x=s*.912;
   for(let j=0;j<5;j++){
     const z=-1.719+j*.959;
     cyl(pier,x,.441,z,.108,1.29,'#1c405a',.101);
     cyl(pier,x,.996,z,.113,.129,'#d07138');
     cyl(pier,x,1.087,z,.132,.079,'#ffe8bb',.121);
     if(j<3){
       bar(pier,[x,1.035,z],[x,.93,z+.48],.031,ivory);
       bar(pier,[x,.93,z+.48],[x,1.035,z+.96],.031,ivory)
     }
   }
   bar(pier,[x,.5,2.105],[x,.491,2.36],.078,navy);
   torus(pier,x*.569,.404,2.34,.194,.074,dark);
   box(pier,x*.569,.635,2.357,.077,.184,.072,amber,.025);
   cyl(pier,x*.771,.856,.795,.087,.176,navy);
   cyl(pier,x*.771,.955,.795,.119,.06,brass);
 }
 beacon(kit,pier,-.598,.786,1.567,.566);
 const board=group(pier,.368,1.396,2.111,1,.074);
 for(const s of [-1,1]){
   cyl(board,.595*s,-.339,0,.047,.599,navy);
   cyl(board,.595*s,-.541,0,.067,.111,amber)
 }
 box(board,0,0,0,1.823,.53,.149,white,.074);
 sign(board,0,0,.078,1.712,.422,'하우목동항','#164883');
 // The fixed landing is batched by the main scene. The boat has one
 // rigid coloured mesh and one shared decal for both sides.
 return passengerBoat(kit,scene)
}
