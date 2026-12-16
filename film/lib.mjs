import { spawn } from 'node:child_process';
import http from 'node:http';
import { mkdtempSync, rmSync, existsSync, statSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join, extname } from 'node:path';
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.pdf':'application/pdf','.jpg':'image/jpeg','.png':'image/png','.ico':'image/x-icon','.mp4':'video/mp4','.mjs':'text/javascript','.wav':'audio/wav','.json':'application/json'};
export const serve=(root,port)=>new Promise(r=>{const s=http.createServer((q,a)=>{let p=join(root,decodeURIComponent(new URL(q.url,'http://x').pathname)); if(existsSync(p)&&statSync(p).isDirectory())p=join(p,'index.html'); if(!existsSync(p)){a.writeHead(404).end();return} a.writeHead(200,{'content-type':MIME[extname(p)]??'application/octet-stream'}).end(readFileSync(p))}).listen(port,'127.0.0.1',()=>r(s))});
export const sl=ms=>new Promise(r=>setTimeout(r,ms));
export async function chrome(port=9444){
 const dir=mkdtempSync(join(tmpdir(),'lop-cmp-'));
 const ch=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--mute-audio','--remote-debugging-port='+port,'--user-data-dir='+dir,'--no-first-run','--disable-extensions','--enable-gpu','--use-angle=d3d11','--hide-scrollbars','--disable-lcd-text','--force-color-profile=srgb','about:blank'],{stdio:'ignore'});
 let t; for(let i=0;i<40&&!t;i++){await sl(250);try{t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page')}catch{}}
 const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r); let id=0; const P=new Map(); const log=[];
 ws.onmessage=m=>{const d=JSON.parse(m.data); if(d.id){P.get(d.id)(d);P.delete(d.id)} else if(d.method==='Runtime.exceptionThrown')log.push('EXC '+(d.params.exceptionDetails.exception?.description??d.params.exceptionDetails.text)); else if(d.method==='Log.entryAdded'&&d.params.entry.level==='error')log.push('LOG '+d.params.entry.text+' '+(d.params.entry.url??''))};
 const cmd=(method,params={})=>new Promise(r=>{const i=++id;P.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async e=>{const r=await cmd('Runtime.evaluate',{expression:`(async()=>{${e}})()`,awaitPromise:true,returnByValue:true,userGesture:true}); if(r.result?.exceptionDetails) throw Error(r.result.exceptionDetails.exception?.description??'err'); return r.result?.result?.value};
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Log.enable');await cmd('Network.enable');await cmd('Network.setCacheDisabled',{cacheDisabled:false});
 const size=(w,h,touch=false)=>cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:touch}).then(()=>cmd('Emulation.setTouchEmulationEnabled',{enabled:touch}));
 const reduce=on=>cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:on?'reduce':'no-preference'}]});
 const go=async url=>{await cmd('Page.navigate',{url:'about:blank'});await cmd('Page.navigate',{url}); for(let i=0;i<100;i++){await sl(100); if(await ev(`return location.href!=='about:blank'&&document.readyState==='complete'`).catch(()=>0))break} await ev('await document.fonts.ready');};
 const shot=async(full)=>{let p={format:'png'}; if(full){const h=await ev('return document.documentElement.scrollHeight');const w=await ev('return innerWidth');p.clip={x:0,y:0,width:w,height:h,scale:1};p.captureBeyondViewport=true} return Buffer.from((await cmd('Page.captureScreenshot',p)).result.data,'base64')};
 const key=async(k,code=k,vk=0,mod=0,text)=>{await cmd('Input.dispatchKeyEvent',{type:text?'keyDown':'rawKeyDown',key:k,code,windowsVirtualKeyCode:vk,modifiers:mod,text});await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:vk,modifiers:mod})};
 const click=async sel=>{const b=await ev(`const e=document.querySelector(${JSON.stringify(sel)});e.scrollIntoView({block:'center',behavior:'instant'});await new Promise(r=>setTimeout(r,80));const b=e.getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2}`);for(const type of['mouseMoved','mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,x:b.x,y:b.y,button:type==='mouseMoved'?'none':'left',clickCount:1})};
 const close=async()=>{await cmd('Browser.close').catch(()=>{});await sl(1200);ch.kill();try{rmSync(dir,{recursive:true,force:true})}catch{}};
 return{cmd,ev,size,reduce,go,shot,key,click,close,log};
}
