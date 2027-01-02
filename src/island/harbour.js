// 하우목동항. A moving enamel ferry and a fixed landing in island units.
// The boat faces +X to match the wake and the guide's projection.
import * as T from 'three';

const ivory='#fff7dc',white='#fffdf4',navy='#12325a',blue='#14589e',coral='#ef4027',
      amber='#ffa628',brass='#ffca61',dark='#162b44',sea='#23517c';
const {sin,cos,PI}=Math;

// Cross sections of the hull. The stern is broad, the bow tapers and
// sweeps upwards. Rounded gunwales are parallel to the hull at every rib.
function hull(rows){
 const n=40,p=[],idx=[];
 for(const [y,w,d,sheer] of rows){
   for(let j=0;j<n;j++){
     const a=2*PI*j/n,u=cos(a),v=sin(a);
     const x=Math.sign(u)*Math.abs(u)**.76;
     const z=Math.sign(v)*Math.abs(v)**.65*(1-.35*Math.max(0,x)**3);
     p.push(x*w,y+sheer*(.18*x*x+.82*Math.max(0,x)**4),d*z);
     if(p.length<=3*n)continue;
     const i=p.length/3-1,k=j===n-1?i-n+1:i+1;
     idx.push(i-n,i,k,k,k-n,i-n)
   }
 }
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(p,3));
 mesh.setIndex(idx);
 mesh.computeVertexNormals();
 return mesh
}

function passengerBoat({group,put,geo,box,cyl,torus,bar,pack},scene){
 const ferry=group(scene,0,0,0,.87);
 const sphere=geo('port-round',()=>new T.SphereGeometry(1,10,7));
 const oval=(...a)=>put(ferry,sphere,a.pop(),...a);
 const skin=(c,...rows)=>put(ferry,hull(rows),c,0,0,0);
 skin(navy,[-.17,1.01,.39,0],[-.04,1.32,.54,0],[.11,1.442,.589,.017]);
 skin(blue,[.101,1.44,.587,.016],[.26,1.51,.64,.036],[.56,1.592,.676,.088]);
 skin(amber,[.48,1.585,.673,.08],[.545,1.6,.68,.088]);
 skin(white,[.538,1.586,.673,.088],[.565,1.62,.701,.092],[.61,1.641,.725,.105],
      [.668,1.635,.72,.11],[.698,1.6,.675,.11],[.706,1.537,.638,.114]);
 skin('#eaaa69',[.704,1.544,.644,.115],[.702,1.38,.586,.052],[.702,0,0,0]);
 // Two decks with a recessed window band and a soft, overhanging cap.
 box(ferry,-.182,.82,0,2.208,.322,1.163,ivory,.125);
 box(ferry,-.19,1.086,0,2.143,.38,1.115,navy,.112);
 box(ferry,-.193,1.294,0,2.245,.154,1.217,white,.074);
 box(ferry,-.19,1.377,0,2.293,.118,1.252,blue,.058);
 box(ferry,-.258,1.437,0,2.046,.045,1.029,'#3473b3',.021);
 for(const side of [-1,1]){
   for(let j=0;j<5;j++){
     const x=-.981+j*.399;
     box(ferry,x,1.082,side*.538,.306,.266,.073,'#438dbf',.035);
     box(ferry,x,1.158,side*.572,.279,.081,.014,'#77cbec',.006);
     box(ferry,x+.114,1.1,side*.582,.033,.18,.01,'#ccefff').rotation.z=-.25;
     if(j<4)box(ferry,x+.202,1.091,side*.56,.064,.357,.066,white,.021)
   }
   box(ferry,.87,1.09,side*.249,.054,.265,.355,'#529bc5',.024);
   box(ferry,.899,1.168,side*.249,.01,.06,.32,'#a6e4ff');
   // Side-mounted ring and short bow rail with polished posts.
   torus(ferry,-.945,.752,side*.709,.19,.065,coral);
   for(let j=0;j<4;j++){
     const a=(j+.5)*PI/2;
     put(ferry,geo('rescue-stripe',()=>new T.TorusGeometry(.19,.069,7,3,.38)),
       white,-.945,.752,side*.709).rotation.z=a-.19
   }
   const posts=[[.86,.73,side*.528],[1.24,.751,side*.412],[1.515,.79,0]];
   for(let j=0;j<3;j++){
     const [x,y,z]=posts[j];
     if(j!==2||side>0)cyl(ferry,x,y+.102,z,.025,.258,white);
     if(j)bar(ferry,[x,y+.233,z],posts[j-1].map((a,d)=>d===1?a+.233:a),.032,brass)
   }
   // A small smiling face on both sides stays visible during the pivot.
   for(const [x,z] of [[.196,.655],[.655,.61]]){
     oval(x,.316,z*side,.072,.09,.047,'#0c2343');
     oval(x-.02,.354,(z+.042)*side,.024,.026,.013,white)
   }
   oval(.021,.247,side*.64,.096,.047,.022,'#ff8794');
   oval(.821,.247,side*.574,.085,.042,.026,'#ff8794').rotation.y=side*.27;
   const smile=put(ferry,geo('boat-smile',()=>new T.TorusGeometry(.079,.021,5,10,.84*PI)),
     '#101c36',.425,.293,side*.648);
   smile.rotation.order='YXZ';smile.rotation.y=side*.087;smile.rotation.z=1.08*PI;
 }
 // Capped funnel, forward bridge and mast with a swept pennant.
 cyl(ferry,-.764,1.48,0,.334,.104,navy,.289,20);
 cyl(ferry,-.764,1.752,0,.267,.515,coral,.236,20);
 cyl(ferry,-.764,1.807,0,.254,.1,white,.245,20);
 cyl(ferry,-.764,2.027,0,.269,.148,navy,.274,20);
 torus(ferry,-.764,2.101,0,.212,.052,navy,true);
 cyl(ferry,-.764,2.101,0,.179,.011,'#111e2d',.179,20);
 box(ferry,.357,1.594,0,.773,.326,.834,white,.113);
 box(ferry,.397,1.666,0,.678,.205,.864,sea,.075);
 box(ferry,.378,1.777,0,.86,.105,.972,coral,.052);
 for(const s of [-1,1]){
   box(ferry,.459,1.681,.436*s,.284,.084,.011,'#7ac7ed');
   oval(.393,1.848,.332*s,.068,.073,.068,s===1?coral:'#25af8d')
 }
 cyl(ferry,.211,2.106,0,.025,.615,navy);
 oval(.211,2.406,0,.057,.057,.057,brass);
 const flag=new T.Shape();
 flag.moveTo(.204,2.357);flag.bezierCurveTo(-.01,2.405,-.254,2.267,-.411,2.333);
 flag.lineTo(-.33,2.172);flag.lineTo(-.437,2.048);
 flag.bezierCurveTo(-.199,2.01,.006,2.137,.204,2.075);flag.closePath();
 put(ferry,new T.ExtrudeGeometry(flag,{depth:.026,curveSegments:6,bevelEnabled:false}),coral,0,0,-.013);
 pack(ferry);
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
 // The static rig is batched by the main scene. Only the moving ferry
 // requires its own draw call.
 return passengerBoat(kit,scene)
}
