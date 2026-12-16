import { chrome, sl } from './lib.mjs';import { readFileSync } from 'node:fs';
const here=new URL('.',import.meta.url);export const read=f=>readFileSync(new URL(f,here),'utf8');
export async function rig(port=9480,w=1920,h=1080,dpr=2){const c=await chrome(port);
 await c.cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:dpr,mobile:false});
 await c.cmd('Page.addScriptToEvaluateOnNewDocument',{source:read('clock.js')});
 await c.cmd('Page.navigate',{url:'http://localhost:5173/'});await sl(6000);
 console.log(await c.ev(read('stage.js')));
 c.frame=async(q=94)=>Buffer.from((await c.cmd('Page.captureScreenshot',{format:'jpeg',quality:q,optimizeForSpeed:true})).result.data,'base64');
 c.step=ms=>c.ev(`await __step(${ms})`);
 c.run=async(ms,dt=40)=>{for(let i=0;i<ms/dt;i++)await c.step(dt)};
 return c}
