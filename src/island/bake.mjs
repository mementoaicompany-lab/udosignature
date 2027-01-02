import {build} from 'esbuild';
import {createWorkshop} from './workshop.js';
import {modelOnRoof} from './rooftops.js';
import {bakeOcclusion} from './shade.mjs';

// Reuse the exact drawing order used by the browser. Two 4-bit shadow
// samples per byte, so there are no runtime rays, fetches or light maps.
const kit=createWorkshop();
const lighting=[];
for(let i=0;i<4;i++){
 const mesh=modelOnRoof(kit,i),g=mesh.geometry;
 const values=bakeOcclusion(g);
 if(values.length!==g.attributes.position.count)throw Error('Unexpected vertex count');
 const data=Buffer.alloc(Math.ceil(values.length/2));
 for(let k=0;k<values.length;k++)data[k>>1]|=Math.round(values[k]/17)<<((k&1)*4);
 lighting.push(data.toString('base64'));
 console.log('Roof',i+1,g.index.count/3,'triangles',data.length,'shadow bytes')
}
await build({entryPoints:['world.js'],define:{ROOFTOP_SHADE:JSON.stringify(lighting)},bundle:true,minify:true,supported:{'template-literal':false},format:'iife',target:'es2020',outfile:'../../assets/ride/island.js'});
