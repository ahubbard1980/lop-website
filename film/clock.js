// Runs the page on a hand-cranked clock: __step(ms) moves everything (timers, rAF, CSS and WAAPI animations) on together.
(()=>{
const real={now:performance.now.bind(performance),raf:window.requestAnimationFrame.bind(window),st:window.setTimeout.bind(window)};
let t=1000,seed=7,id=1;const epoch=Date.UTC(2026,11,15);
const timers=new Map(),rafs=new Map();let live=true;
Math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
performance.now=()=>t;const D=Date;Date.now=()=>epoch+Math.round(t);
window.setTimeout=(f,ms=0,...a)=>{const i=id++;timers.set(i,{at:t+Math.max(0,+ms||0),f,a});return i};
window.setInterval=(f,ms=0,...a)=>{const i=id++;timers.set(i,{at:t+Math.max(4,+ms||0),f,a,every:Math.max(4,+ms||0)});return i};
window.clearTimeout=window.clearInterval=i=>{timers.delete(i)};
window.requestAnimationFrame=f=>{const i=id++;rafs.set(i,f);return i};window.cancelAnimationFrame=i=>{rafs.delete(i)};
HTMLMediaElement.prototype.play=function(){(window.__sounds??=[]).push([Math.round(t),this.currentSrc||this.src,this.volume,this.currentTime]);return Promise.resolve()};
const seen=new WeakMap();
const anims=()=>{for(const a of document.getAnimations()){let s=seen.get(a);if(!s){s={last:t,cur:Number(a.currentTime)||0};if(a.playState==='finished')continue;seen.set(a,s);try{a.pause()}catch{}}
 else{if(a.playState==='running'){a.pause()}s.cur+=(t-s.last)*(a.playbackRate||1);s.last=t}
 const e=a.effect?.getComputedTiming?.();const end=e?Number(e.endTime):Infinity;
 if(s.cur>=end&&end!==Infinity){try{a.finish()}catch{a.currentTime=end}seen.delete(a)}else a.currentTime=s.cur}};
const tick=ms=>{const to=t+ms;for(let n=0;n<5000;n++){let nx=null,k=null;for(const[i,x]of timers)if(x.at<=to&&(!nx||x.at<nx.at)){nx=x;k=i}if(!nx)break;t=Math.max(t,nx.at);if(nx.every)nx.at+=nx.every;else timers.delete(k);try{typeof nx.f==='function'&&nx.f(...nx.a)}catch(e){console.error(e)}}t=to;
 const r=[...rafs.values()];rafs.clear();for(const f of r)try{f(t)}catch(e){console.error(e)}};
window.__t=()=>t;
window.__step=async ms=>{live=false;tick(ms);await new Promise(r=>real.raf(()=>real.raf(r)));anims();await new Promise(r=>real.raf(r))};
(async function idle(){while(live){tick(16);if(document.documentElement&&document.getAnimations)anims();await new Promise(r=>real.st(r,8))}})();
window.__freeze=()=>{live=false};
})();
