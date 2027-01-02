// Offline vertex ambient occlusion for the packed, roof-local geometry.
// Use the same directions at every vertex so split UV seams sample identically.
export function bakeOcclusion(geometry, {radius=.72, floor=0, samples=256, bias=.004}={}) {
  const {position, normal}=geometry.attributes;
  const p=position.array, n=normal.array, index=geometry.index.array;
  const result=new Uint8Array(position.count);
  if (!index.length) return result;

  // Flatten a median-split tree in preorder. Each node stores the index
  // immediately *after* its subtree, so a failed slab test skips it in O(1).
  const faces=Array.from({length:index.length/3},(_,i)=>i*3);
  const centers=new Float64Array(index.length);
  for (let i=0; i<index.length; i+=3) {
    for (let a=0; a<3; a++) centers[i+a]=(p[index[i]*3+a]+p[index[i+1]*3+a]+p[index[i+2]*3+a])/3;
  }
  const tree=[];
  const tris=new Float64Array(faces.length*9);
  function build(start,end) {
    const lo=[Infinity,Infinity,Infinity], hi=[-Infinity,-Infinity,-Infinity];
    for (let i=start; i<end; i++) {
      for (let v=0; v<3; v++) {
        const vertex=index[faces[i]+v]*3;
        for (let a=0; a<3; a++) {
          lo[a]=Math.min(lo[a],p[vertex+a]);
          hi[a]=Math.max(hi[a],p[vertex+a]);
        }
      }
    }
    const node={x0:lo[0],y0:lo[1],z0:lo[2],x1:hi[0],y1:hi[1],z1:hi[2],start:0,end:0,skip:0};
    tree.push(node);
    if (end-start>6) {
      const span=hi.map((x,a)=>x-lo[a]);
      const axis=span.indexOf(Math.max(...span));
      const sorted=faces.slice(start,end).sort((a,b)=>centers[a+axis]-centers[b+axis]);
      for(let i=start;i<end;i++) faces[i]=sorted[i-start];
      const mid=(start+end)>>>1;
      build(start,mid);
      build(mid,end);
    } else {
      node.start=start*9;
      node.end=end*9;
      // One corner and two edge vectors for a two-sided ray intersection.
      for (let i=start; i<end; i++) {
        const f=faces[i], a=index[f]*3, b=index[f+1]*3, c=index[f+2]*3;
        for (let k=0; k<3; k++) {
          const j=i*9+k;
          tris[j]=p[a+k];
          tris[j+3]=p[b+k]-tris[j];
          tris[j+6]=p[c+k]-tris[j];
        }
      }
    }
    node.skip=tree.length;
  }
  build(0,faces.length);

  function trace(x,y,z,dx,dy,dz) {
    const ix=1/dx, iy=1/dy, iz=1/dz;
    let nearest=dy<0 ? Math.min(radius,Math.max(0,(floor-y)*iy)) : radius;
    for (let i=0; i<tree.length;) {
      const node=tree[i++];
      const x0=(node.x0-x)*ix, x1=(node.x1-x)*ix;
      const y0=(node.y0-y)*iy, y1=(node.y1-y)*iy;
      const z0=(node.z0-z)*iz, z1=(node.z1-z)*iz;
      const enter=Math.max(0,Math.min(x0,x1),Math.min(y0,y1),Math.min(z0,z1));
      const exit=Math.min(nearest,Math.max(x0,x1),Math.max(y0,y1),Math.max(z0,z1));
      if (enter>exit) { i=node.skip; continue; }
      for (let j=node.start; j<node.end; j+=9) {
        const ax=tris[j+3], ay=tris[j+4], az=tris[j+5];
        const bx=tris[j+6], by=tris[j+7], bz=tris[j+8];
        const hx=dy*bz-dz*by, hy=dz*bx-dx*bz, hz=dx*by-dy*bx;
        const det=ax*hx+ay*hy+az*hz;
        if (Math.abs(det)<1e-12) continue;
        const sx=x-tris[j], sy=y-tris[j+1], sz=z-tris[j+2];
        const u=(sx*hx+sy*hy+sz*hz)/det;
        if (u<0||u>1) continue;
        const qx=sy*az-sz*ay, qy=sz*ax-sx*az, qz=sx*ay-sy*ax;
        const v=(dx*qx+dy*qy+dz*qz)/det;
        if (v<0||u+v>1) continue;
        const distance=(bx*qx+by*qy+bz*qz)/det;
        if (distance>bias*.25 && distance<nearest) nearest=distance;
      }
    }
    const t=1-nearest/radius;
    return t*t*(3-2*t);
  }

  // Equal-area Fibonacci sphere, integrated over the vertex's visible
  // hemisphere with cosine weights. Values are obscurance, not brightness.
  const rays=new Float64Array(3*samples);
  for(let i=0;i<samples;i++) {
    const y=1-(i+.5)*2/samples, r=Math.sqrt(1-y*y);
    const a=(i+.5)*Math.PI*(3-Math.sqrt(5));
    rays[3*i]=r*Math.cos(a);
    rays[3*i+1]=y;
    rays[3*i+2]=r*Math.sin(a);
  }
  for(let i=0; i<position.count; i++) {
    const k=3*i, nx=n[k], ny=n[k+1], nz=n[k+2];
    const x=p[k]+nx*bias, y=p[k+1]+ny*bias, z=p[k+2]+nz*bias;
    let sum=0, weight=0;
    for(let j=0; j<rays.length; j+=3) {
      const dx=rays[j], dy=rays[j+1], dz=rays[j+2];
      const cos=nx*dx+ny*dy+nz*dz;
      if (cos<=0) continue;
      sum+=cos*trace(x,y,z,dx,dy,dz);
      weight+=cos;
    }
    result[i]=weight ? Math.round(255*sum/weight) : 0;
  }
  return result;
}
