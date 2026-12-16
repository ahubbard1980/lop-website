import { rig } from './rig.mjs';import { takes,begin,at } from './shots.mjs';import { writeFileSync,mkdirSync } from 'node:fs';
const ks=process.argv[2].split(','),c=await rig(+process.argv[3],1920,1080,2.5);
for(const k of ks){const t=takes[k];mkdirSync('plates/'+k,{recursive:true});await begin(c,t);await c.ev('window.__sounds=[];window.__t0=__t()');const dt=1000/67.5,n=Math.round(t.ms/dt);const s0=Date.now();
for(let f=0;f<n;f++){await at(c,t,(f-1)*dt,f*dt);await c.step(dt);writeFileSync(`plates/${k}/${String(f).padStart(4,'0')}.jpg`,await c.frame(93))}
writeFileSync('plates/'+k+'.json',JSON.stringify({frames:n,sounds:await c.ev('return __sounds.map(s=>[s[0]-__t0,s[1].split("/").pop()])')}));console.log(k,n,((Date.now()-s0)/1000).toFixed(0)+'s',c.log.slice(0,3))}
await c.close();process.exit(0)
