// A tiny relief of Udo's sea, volcanic coast and lighthouse, made from the
// same solid shapes as the island itself. The tripod stays on the paving.
export function createExhibition({T,group,put,box,ball,bar,pack},parent){
  const {sin,PI}=Math;
  const stand=group(parent,3.65,0,.18,1,-.38);
  const maple='#bc693c', gold='#ffbd38', rim='#713937', ivory='#fff2cd';
  for(const s of [-1,1]){
    bar(stand,[.58*s,.045,.18],[.05*s,2.31,-.16],.064,maple);
    ball(stand,.58*s,.047,.18,.093,.05,.09,rim);
  }
  bar(stand,[0,.045,-.595],[0,2.245,-.16],.065,rim);
  box(stand,0,.78,.023,1.86,.12,.33,maple,.038);
  box(stand,0,.827,.152,1.87,.056,.102,gold,.017);
  box(stand,0,2.37,-.12,.37,.12,.23,maple,.042);
  const panel=group(stand,0,1.581,-.018);
  panel.rotation.x=-.124;
  box(panel,0,0,0,1.79,1.47,.15,rim,.051);
  box(panel,0,0,.072,1.754,1.434,.086,gold,.037);
  box(panel,0,0,.126,1.636,1.316,.032,ivory,.012);
  box(panel,0,0,.145,1.495,1.181,.03,'#167cc5');
  // Cut the shapes from individual layers, leaving a little cast relief.
  function layer(z,colour,trace){
    const shape=new T.Shape();
    trace(shape);
    shape.closePath();
    put(panel,new T.ExtrudeGeometry(shape,{depth:.01,bevelEnabled:false,curveSegments:12}),colour,0,0,z);
  }
  ball(panel,.355,.27,.172,.232,.232,.039,'#ffd436',2);
  // Dark northern headland and the low winding contours of the island.
  layer(.18,'#2e337e',p=>{
    p.moveTo(-.747,-.59);p.lineTo(-.747,.16);
    p.bezierCurveTo(-.38,.52,-.04,-.23,.36,.004);
    p.quadraticCurveTo(.596,.14,.747,.084);p.lineTo(.747,-.59)
  });
  layer(.20,'#64c846',p=>{
    p.moveTo(-.747,-.59);p.lineTo(-.747,.033);
    p.bezierCurveTo(-.20,.135,-.16,-.365,.37,-.11);
    p.quadraticCurveTo(.568,-.012,.747,-.031);p.lineTo(.747,-.59)
  });
  // A striped lighthouse on the dunes.
  box(panel,-.328,.139,.22,.187,.462,.055,ivory);
  for(const y of [.045,.246])box(panel,-.328,y,.255,.191,.078,.025,'#ff4936');
  box(panel,-.328,.338,.26,.11,.11,.02,'#18205a');
  layer(.27,'#ff5844',p=>{
    p.moveTo(-.515,.397);p.lineTo(-.328,.547);p.lineTo(-.141,.397)
  });
  layer(.275,'#f7bc39',p=>{
    p.moveTo(-.747,-.59);p.lineTo(-.747,-.202);
    p.bezierCurveTo(-.38,.068,-.02,-.08,.221,-.259);
    p.lineTo(.747,-.26);p.lineTo(.747,-.59)
  });
  for(let i=0;i<3;i++){
    const y=-.228-.108*i;
    layer(.29+.016*i,['#fff3ce','#10c2c1','#174994'][i],p=>{
      p.moveTo(-.747,-.59);p.lineTo(-.747,y);
      p.bezierCurveTo(-.27,y+.274,-.12,y-.223,.38,y+.019);
      p.quadraticCurveTo(.575,y+.136,.747,y+.077);
      p.lineTo(.747,-.59)
    });
  }
  pack(stand);
  const shadow=put(stand,new T.CircleGeometry(1,24),new T.MeshBasicMaterial({
    color:0x492531,transparent:true,opacity:.22,depthWrite:false
  }),0,.013,0,.8,.39,1);
  shadow.rotation.x=-PI/2;
  // Two small glints pick up the light in sequence as the visitor points.
  const sparkle=new T.Shape();
  for(let j=0;j<8;j++){
    const a=j*PI/4, radius=j%2?.32:1;
    sparkle[j?'lineTo':'moveTo'](radius*Math.cos(a),radius*1.25*sin(a))
  }
  const gem=new T.ExtrudeGeometry(sparkle,{depth:.038,bevelEnabled:false});
  const glints=[0,1].map(i=>put(stand,gem,new T.MeshBasicMaterial({color:i?'#fff7c5':'#ffffff'}),
     i?.62:.427,i?2.17:2.346,.26));
  return (weight,surprise)=>{
    stand.visible=weight>.002;
    if(!stand.visible)return;
    stand.scale.setScalar(weight);
    for(let i=0;i<2;i++){
      const glint=glints[i],v=T.MathUtils.clamp(surprise-i*.22,0,1);
      const shine=sin(v*PI)**2;
      glint.visible=shine>.001;
      glint.scale.setScalar((i?.107:.165)*shine);
      glint.rotation.z=(v-.5)*1.24;
    }
  }
}
