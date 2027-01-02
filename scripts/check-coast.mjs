import assert from 'node:assert/strict';
import {course,sailingArea} from '../src/island/sprint.js';

// Boat positions are world coordinates. Check a hull envelope against
// the land surface, the pier and the dolphin's western entry point.
const paths=[];
for(const ratio of [1.06,1.24,1.37,1.51,1.58,1.66,1.7,1.78,1.82,1.91,1.99,2.15,2.47,3.1]) paths.push(sailingArea(ratio,false,0));
for(const limit of [10,13.92,14.2,14.8,15,16.2,17.1,18.4,19.72,20.3,21.8])paths.push(sailingArea(.52,true,limit));
let closest=Infinity,shore=Infinity,piers=Infinity,checks=0;
for(const path of paths){
  let turns=0,angle=null,prev=null;
  for(let n=-150;n<900;n++){
    const state=course({},n/120,path);
    const {x,z,u,v}=state;
    assert.ok(Math.abs(Math.hypot(u,v)-1)<1e-6 && Number.isFinite(x+z));
    assert.deepEqual(state,course({},n/120,path));
    if(prev)assert.ok(Math.hypot(prev.x-x,prev.z-z)<.15);
    const now=Math.atan2(v,u);
    if(angle!==null)turns+=Math.atan2(Math.sin(now-angle),Math.cos(now-angle));
    angle=now;prev=state;
    for(const length of [-1.43,-.72,0,.72,1.43])for (const side of [-.62,.62]){
      const X=x+(u*length-v*side)*path.scale;
      const Z=z+(v*length+u*side)*path.scale;
      const theta=Math.atan2(Z/9.35,X/16);
      const r=Math.hypot(X/16,Z/9.35)/(1+.046*Math.sin(theta*5+.1)+.027*Math.cos(theta*7)+.021*Math.sin(theta*12+2));
      shore=Math.min(shore,r);
      assert.ok(r>1.17 && X<0,'Boat must stay seaward of the west coast');
      const separation=Math.hypot(Math.max(0,Math.abs(X+8.42)-1.03),Math.max(0,Math.abs(Z-8.68)-2.45));
      piers=Math.min(piers,separation);assert.ok(separation>.2);
      if(Z>9.5)closest=Math.min(closest,Math.hypot(X+3.14,Z-14.04));
      checks++;
    }
  }
  assert.ok(Math.abs(turns+3*Math.PI)<1e-4)
}
assert.ok(closest>.6,'Allow room for the dolphin');
console.log({paths:paths.length,checks,minimumShoreRatio:shore,minimumPierClearance:piers,dolphinRingClearance:closest})
console.log('PASS: one loop, return, pose continuity, deterministic time, coast and landing clearance')
