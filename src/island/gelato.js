import * as T from 'three';

// One continuous piped surface per flavour. The profile turns with each
// ring so the marbling and the pinched seams follow the same spiral.
const {sin,cos,PI,pow}=Math, turn=2*PI;
function pipe(g,put,flavour){
  const rows=68,sides=36,xyz=[],sets=flavour.map(()=>[]);
  for(let i=0;i<=rows;i++){
    const t=i/rows, tip=Math.max(0,(t-.78)/.22);
    const twist=turn*(3.49*t+.18*t*t-.28*tip*tip)+.36;
    const r=.846*pow(1-t,.666)*(.76+.24*sin(Math.min(1,t*5)*PI/2));
    const bend=.123*tip**3+.016*sin(twist)-.087*sin(PI*tip);
    for(let j=0;j<sides;j++){
      const phase=turn*j/sides, a=phase+twist;
      const crease=sin(phase*.5);
      const u=r*(.68+.358*pow(crease,.704)+.014*cos(phase*2.0));
      xyz.push(bend+u*cos(a),.79+t*1.656+.011*sin(twist)*crease*(1-t),u*sin(a));
      if(i===rows)continue;
      const k=i*sides+j,l=i*sides+(j+1)%sides;
      const band=j===0||j===35?0:j<17?1:j<20?2:3;
      sets[band].push(k,k+sides,l, l,k+sides,l+sides);
    }
  }
  // Lighting stays smooth over the colour breaks after the island is batched.
  const surface=new T.BufferGeometry();
  surface.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  surface.setIndex(sets.flat());
  surface.computeVertexNormals();
  sets.forEach((faces,n)=>{
    // Keep only this band's vertices. The world batcher copies all
    // attributes of every part, including any that aren't indexed.
    const part=new T.BufferGeometry(),local=new Map(),pos=[],norm=[];
    const normals=surface.attributes.normal.array;
    part.setIndex(faces.map(id=>{
      if(!local.has(id)){
        local.set(id,local.size);
        const k=id*3;
        pos.push(xyz[k],xyz[k+1],xyz[k+2]);
        norm.push(normals[k],normals[k+1],normals[k+2]);
      }
      return local.get(id);
    }));
    part.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    part.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    put(g,part,flavour[n],0,0,0);
  });
}

// The pressed diamond lattice is raised from the tapered biscuit, rather
// than printed, so it also catches low light in the sunset view.
function lattice(){
  const positions=[],indices=[];
  for(const hand of [-1,1])for(let n=0;n<12;n++){
    for(let row=0;row<=9;row++){
      const h=.03+.68*row/9;
      const angle=n*turn/12+hand*1.32*row/9;
      for(let j=-1;j<=1;j++){
        const a=angle+j*.065,r=.352+.381*h+(j===0?.028:-.006);
        positions.push(r*cos(a),h,r*sin(a));
        if(row<9&&j<1){
          const k=positions.length/3-1;
          indices.push(k,k+3,k+1,k+1,k+3,k+4);
        }
      }
    }
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  return shape;
}

export function createGelato({group,put,bar},parent){
  const lathe=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),32);
  const cone=lathe([[.32,0],[.353,.005],[.36,.024],[.635,.746],[.64,.802],[.001,.802]]);
  const edge=lathe([[.61,.62],[.659,.65],[.69,.69],[.697,.735],[.69,.79],[.648,.832],[.54,.84]]);
  const grid=lattice();
  const large=new T.SphereGeometry(1,20,12),small=new T.SphereGeometry(1,8,6);
  const peanut=['#e1ae76','#ffd293','#ffe5be','#fff6df'];
  const citrus=['#f47d1a','#ff9024','#ffbe48','#fff6e1'];
  function serve(x,z,s,flavour,tilt){
    const cup=group(parent,x,.006,z,s);
    cup.rotation.z=tilt;
    put(cup,cone,'#d48735',0,0,0);
    put(cup,grid,'#ffb55c',0,0,0);
    put(cup,edge,'#ffbd68',0,0,0);
    put(cup,large,flavour[3],0,.844,0,.727,.172,.727);
    pipe(cup,put,flavour);
    return cup;
  }
  const nut=serve(-.684,.03,1,peanut,.066);
  serve(.736,-.12,.876,citrus,-.066);

  // Toasted peanut pieces in the first turn of soft serve.
  for(let i=0;i<14;i++){
    const a=i*.204+.12+.064*sin(1.7*i);
    const crumb=put(nut,small,['#975027','#e09341','#ffbd71'][i%3],.682*cos(a),.876+.045*sin(i*4),.682*sin(a),.055+.018*sin(i*3.7),.056,.047);
    crumb.rotation.set(.6*i,-a,.7*sin(i));
  }
  // A little peanut wafer tucked into the left side of the vanilla cone.
  const dimple=new T.SphereGeometry(1,5,3);
  const biscuit=group(nut,-.744,1.176,.121);
  biscuit.rotation.z=.526;
  for(const y of [-.157,.157]){
    put(biscuit,small,'#b76026',0,y,0,.189,.235,.084);
    put(biscuit,small,'#ffb957',0,y,.028,.16,.207,.078);
    for(const x of [-.057,.057])for(const offset of [-.065,.065]){
      put(biscuit,dimple,'#bd6827',x,y+offset,.097,.03,.041,.016);
    }
  }
  const fruit=group(parent,1.714,.416,.235,1.21,-.06);
  fruit.rotation.z=-.14;
  put(fruit,large,'#ff8514',0,0,0,.402,.35,.393);
  put(fruit,small,'#ff9912',0,.301,0,.185,.144,.174);
  bar(fruit,[0,.384,0],[.05,.57,0],.032,'#6d8223');
  put(fruit,small,'#3b932d',.186,.531,.004,.24,.082,.106).rotation.z=.315;
  put(fruit,small,'#8fcc39',-.103,.478,.031,.145,.049,.073).rotation.z=-.14;
}
