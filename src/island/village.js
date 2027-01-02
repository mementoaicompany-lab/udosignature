import * as T from 'three';

// One atlas for the island meadow. It uses the static reef fields for
// variation and packs contact darkening into a single, mipmapped draw.
export function meadow(mesh,stops,currents){
 const canvas=document.createElement('canvas');
 const W=canvas.width=768,H=canvas.height=512;
 const ctx=canvas.getContext('2d'),map=ctx.createImageData(W,H);
 const pixels=map.data,field=currents.image.data;
 let seed=887;
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=4*(x+y*W);
   const f=field[((x%256)+(y%256)*256)*4+2];
   const g=field[((x*3%256)+(y*3%256)*256)*4+3];
   const light=(f-128)*.27+(g-128)*.123+(next()-.5)*19;
   pixels[i]=140+light; pixels[i+1]=203+.65*light; pixels[i+2]=78+.15*light;
   pixels[i+3]=255
 }
 ctx.putImageData(map,0,0);
 for(let j=0;j<13500;j++){
   ctx.fillStyle=j%2?'rgba(244,248,156,.36)':'rgba(37,116,79,.23)';
   const x=next()*W,y=next()*H;
   ctx.fillRect(x,y,1+next()*2,1)
 }
 // Baked soft shade at the foot of each building.
 ctx.scale(W/36,H/24);
 for(const [x,z] of stops){
   const shadow=ctx.createRadialGradient(0,0,.45,0,0,1);
   shadow.addColorStop(0,'rgba(8,50,24,.58)');
   shadow.addColorStop(1,'rgba(39,79,24,0)');
   ctx.save();
   ctx.translate(x+18.04,z+12.24);
   ctx.scale(3.7,2.29);
   ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);
   ctx.restore();
 }
 const verts=mesh.geometry.getAttribute('position'),uv=[];
 for(let j=0;j<verts.count;j++)uv.push(.5+verts.getX(j)/36,.5-verts.getZ(j)/24);
 mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace; texture.anisotropy=4;
 mesh.material=new T.MeshStandardMaterial({map:texture,roughness:1,side:T.DoubleSide});
 return texture
}

// The curled edge and a piping stripe share a cross-section. They are
// instanced along all four canopies and clear the 16:9 shop windows.
function canopy(hem){
 const rows=hem?[[1.752,2.625,1],[1.75,2.602,1]]:[
   [1.12,2.92,0],[1.36,2.914,0],[1.53,2.874,0],[1.68,2.818,0],
   [1.73,2.772,0],[1.74,2.728,0],[1.744,2.607,1],[1.74,2.57,1],[1.722,2.56,1]
 ];
 const pos=[],indices=[],n=10;
 for(const [z,y,drop] of rows){
   for(let i=0;i<=n;i++){
     const u=i/n,curve=Math.sqrt(1-(2*u-1)**2);
     const j=pos.length/3;
     pos.push(.371*(u-.5),y+.071*drop-.067*drop*curve,z+.012*curve);
     if(i>0&&j>n)indices.push(j-n-2,j-1,j-n-1,j-n-1,j-1,j);
   }
 }
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 shape.setIndex(indices); shape.computeVertexNormals();
 return shape
}
export function trimShop({put,box,geo,cyl,torus},g,i,color){
 const cream='#fff8e4',gold='#ffbf4e',wood=['#712847','#954322','#823026','#183671'][i];
 const shade=geo('valance',()=>canopy(false)),hem=geo('piping',()=>canopy(true));
 for(let j=-6;j<=6;j++){
   put(g,shade,j%2?cream:color,j*.37,0,0);
   put(g,hem,j%2?gold:cream,j*.37,0,0)
 }
 box(g,0,.236,1.26,4.18,.11,.31,wood,.034);
 box(g,0,.312,1.421,4.16,.063,.18,'#ecab55',.026);
 box(g,0,.37,1.396,4.22,.074,.306,'#ffe2a0',.032);
 // Corner lamps, raised sign pins, and a pair of Jeju citrus planters.
 const bead=geo('round',()=>new T.SphereGeometry(1,10,7));
 function round(x,y,z,r,h,d,c){
   return put(g,bead,c,x,y,z,r,h,d)
 }
 for(const side of [-1,1]){
   const x=side*2.17;
   round(side*1.477,3.182,1.118,.036,.036,.018,cream);
   box(g,x,1.48,1.244,.102,2.07,.038,wood,.015);
   box(g,x,2.157,1.361,.063,.055,.23,wood,.019);
   cyl(g,x,2.16,1.506,.031,.172,wood);
   cyl(g,x,2.067,1.506,.119,.076,wood,.046);
   round(x,1.961,1.506,.084,.128,.084,'#fff5b0');
   cyl(g,x,1.859,1.506,.057,.04,gold,.083);
   round(x,1.825,1.506,.027,.046,.027,wood);
   cyl(g,x,.36,1.46,.165,.45,'#dc7149',.235);
   cyl(g,x,.503,1.46,.234,.064,'#ffb275',.244);
   torus(g,x,.567,1.46,.219,.032,cream,true);
   cyl(g,x,.577,1.46,.2,.03,'#6e4021');
   cyl(g,x,.706,1.46,.049,.236,wood,.037);
   round(x,.935,1.46,.239,.274,.234,'#31965b');
   for(let k=0;k<7;k++){
     const a=k*2.4+side*(.76+i),dx=.143*Math.cos(a),dz=.143*Math.sin(a);
     const y=.784+.058*k;
     round(x+dx,y,1.46+dz,.144,.15,.123,['#52ba52','#65b445','#008654'][k%3]);
     if(dz>-.04){
       round(x+dx*1.69,y,1.46+dz*1.67,.065,.066,.065,k%2?gold:'#ff8c16');
       round(x+dx*1.69+.025,y+.065,1.46+dz*1.67,.049,.021,.039,'#6fb038').rotation.z=.49
     }
   }
 }
}

export function jetty({box,cyl,torus},fixed,x,z){
 for(const side of [-1,1]){
   box(fixed,x+.63*side,.411,z,.106,.38,4.49,'#8d5340');
   for(let j=0;j<5;j++){
     const u=x+.85*side,v=z-1.6+j*.925;
     cyl(fixed,u,.492,v,.097,1.308,'#23435d');
     cyl(fixed,u,1.134,v,.106,.064,'#ffe2a5');
     cyl(fixed,u,.982,v,.102,.092,'#da8b4a');
   }
 }
 for(let j=0;j<17;j++){
   const c=['#f0b77e','#ffd098','#e9a86f'][j%3];
   box(fixed,x,.705,z+(j-8)*.265,1.82,.166,.257,c,.02)
 }
 box(fixed,x,.475,z+2.192,1.668,.302,.11,'#9d6549',.025);
 for(const side of [-1,1])torus(fixed,x+side*.52,.402,z+2.25,.181,.063,'#27364a');
}
