// One large picture of each card that leaves the board, as it lies there.
import { rig } from './rig.mjs';import { takes,begin,hide } from './shots.mjs';import { writeFileSync } from 'node:fs';
const c=await rig(+process.argv[2],1920,1080,2.5);await begin(c,takes.charge);await hide(c,[]);await c.run(400);
for(const id of ['a2','a4','b1','b4']){const b=await c.ev(`const b=document.querySelector('[data-card-id=${id}]').getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height}`);writeFileSync('cards/'+id+'.png',Buffer.from((await c.cmd('Page.captureScreenshot',{format:'png',clip:{...b,scale:2.4}})).result.data,'base64'));console.log(id,JSON.stringify(b))}
await c.close();process.exit(0)
