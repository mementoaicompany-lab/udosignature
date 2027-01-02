import * as T from 'three';

// Two glazed onion cupolas. Lobes and ribs follow the same smooth ogive.
// Keeping the ornament and enamel separate gives the gold seams real relief.
export function createPavilion({put,group,cyl,geo},parent){
 const {PI,sin,cos}=Math, full=PI*2;
 const honey='#ffb22b', brass='#c17731', gilt='#ffd873', cream='#fff5d6', blue='#153f89';
 const pearl=geo('cabochon',()=>new T.SphereGeometry(1,10,7));
 function tower(x,z,scale,sky){
   const g=group(parent,x,0,z,scale,.13);
   const base=sky?'#4285cf':'#fff3cf', tile=sky?'#137de9':'#ffb113';
   const border=sky?'#193d8e':'#994f17';
   function band(y,r,h,color,top=r){cyl(g,0,y,0,r,h,color,top,32)}
   function bead(root,x,y,z,r,h,d,c){return put(root,pearl,c,x,y,z,r,h,d)}
   band(.052,.74,.104,brass,.72);
   band(.123,.73,.084,gilt);
   band(.375,.657,.437,base);
   band(.571,.702,.077,brass,.747);
   band(.615,.774,.062,gilt);
   band(.718,.74,.17,blue);
   band(.816,.762,.067,honey,.786);
   for(let j=0;j<12;j++){
     const a=full*j/12,arc=group(g,0,0,0,1,a);
     bead(arc,0,.361,.646,.122,.185,.04,gilt);
     bead(arc,0,.337,.661,.094,.157,.04,blue);
     bead(arc,-.024,.377,.69,.045,.094,.017,'#479aca');
     for(let k=0;k<2;k++){
       const v=(k-.5)*.26;
       const t=group(arc,0,.715,0,1,v);
       put(t,geo('jewel',()=>new T.OctahedronGeometry(1)),j%3===0?cream:k?honey:'#77dbff',0,0,.757,.087,.083,.046)
     }
   }
   const outline=new T.SplineCurve([[.63,.824],[.79,.925],[.955,1.17],[1.005,1.526],[.911,1.887],[.707,2.144],[.369,2.386],[.167,2.535],[.026,2.739]].map(p=>new T.Vector2(...p)));
   const meridian=outline.getPoints(23);
   const pos=[],ix=[],N=64;
   for(let j=0;j<meridian.length;j++){
     for(let i=0;i<N;i++){
       const a=full*i/N,r=meridian[j].x*(1+.033*(1-cos(8*a)));
       pos.push(r*sin(a),meridian[j].y,r*cos(a));
       if(j>0){
         const k=N*(j-1)+i,l=N*(j-1)+(i+1)%N;
         ix.push(k,l,k+N,k+N,l,l+N);
       }
     }
   }
   const enamel=new T.BufferGeometry();
   enamel.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   enamel.setIndex(ix);enamel.computeVertexNormals();
   put(g,enamel,tile,0,0,0);
   const seam=geo('seam',()=>new T.TubeGeometry(new T.CatmullRomCurve3(meridian.map(p=>new T.Vector3(0,p.y,p.x+.012))),21,.023,5,false));
   for(let j=0;j<8;j++){
     const a=j*PI/4;
     put(g,seam,sky?gilt:brass,0,0,0).rotation.y=a;
     const gem=group(g,0,1.364,0,1,a+PI/8);
     gem.rotation.x=-.123;
     const shape=geo('pendant',()=>new T.OctahedronGeometry(1));
     put(gem,shape,border,0,0,1.048,.151,.228,.064);
     put(gem,shape,gilt,0,0,1.075,.134,.2,.068);
     bead(gem,0,0,1.12,.055,.071,.04,cream);
   }
   band(2.627,.163,.191,gilt,.055);
   band(2.743,.067,.19,brass,.041);
   bead(g,0,2.806,0,.121,.126,.121,honey);
   band(2.981,.048,.226,gilt,.009)
 }
 tower(.553,-.27,1.02,true);
 tower(-1.133,.107,.688,false)
}
