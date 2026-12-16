// The soundtrack: The War Cry for the battle and the charge, Silent Resolve for the Ascension and the rest (both C minor), Seris's own line,
// the game's sound effects, and a few made here: booms, rushes of air and splintering. It runs on past the picture, to the end of the music.
export async function mix(LAND,END){const sr=48000;const pre=new OfflineAudioContext(2,sr,sr);const cache={};const buf=async f=>cache[f]??=await pre.decodeAudioData(await(await fetch('audio/'+f)).arrayBuffer());
 const REST=8.35,FROM=134.25,song=await buf('silent-resolve.mp3');const LEN=Math.min(50.5,REST+song.duration-FROM);const o=new OfflineAudioContext(2,Math.ceil(LEN*sr),sr);
 const bus=o.createGain(),comp=o.createDynamicsCompressor();comp.threshold.value=-10;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.18;bus.connect(comp).connect(o.destination);
 let seed=3;const R=()=>(seed=(seed*16807)%2147483647)/2147483647*2-1;const ir=o.createBuffer(2,sr*2.6,sr),air=o.createBuffer(2,sr*4,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c),a=air.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=R()*Math.exp(-i/sr*2.6)*.5;for(let i=0;i<a.length;i++)a[i]=R()}
 const rev=o.createConvolver();rev.buffer=ir;const rg=o.createGain();rg.gain.value=.5;rev.connect(rg).connect(bus);const wetOf=(v,w)=>{if(!w)return;const x=o.createGain();x.gain.value=w;v.connect(x).connect(rev)};
 const clip=async(f,at,g,{start=0,dur,rate=1,wet=0,fi=.004,fo=.05,lp}={})=>{const s=o.createBufferSource();s.buffer=await buf(f);s.playbackRate.value=rate;const v=o.createGain();const len=dur??(s.buffer.duration-start)/rate;v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(g,at+fi);v.gain.setValueAtTime(g,Math.max(at+fi,at+len-fo));v.gain.linearRampToValueAtTime(0,at+len);let n=s;if(lp){const q=o.createBiquadFilter();q.type='lowpass';q.frequency.value=lp;n=s.connect(q)}n.connect(v).connect(bus);wetOf(v,wet);s.start(at,start,len*rate)};
 const track=async(f,at,start,points,lp)=>{const s=o.createBufferSource();s.buffer=await buf(f);const v=o.createGain();points.forEach(([t,g],i)=>i?v.gain.linearRampToValueAtTime(g,t):v.gain.setValueAtTime(g,t));let n=s;if(lp){const q=o.createBiquadFilter();q.type='lowpass';lp.forEach(([t,h],i)=>i?q.frequency.exponentialRampToValueAtTime(h,t):q.frequency.setValueAtTime(h,t));n=s.connect(q)}n.connect(v).connect(bus);s.start(at,start);s.stop(LEN)};
 /** A low blow you feel more than hear. */
 const boom=(at,g,len=1.2)=>{const s=o.createOscillator(),v=o.createGain();s.frequency.setValueAtTime(118,at);s.frequency.exponentialRampToValueAtTime(31,at+len*.55);v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(g,at+.006);v.gain.exponentialRampToValueAtTime(.001,at+len);s.connect(v).connect(bus);s.start(at);s.stop(at+len)};
 /** Air rushing past, its pitch sliding from f0 to f1, loudest `peak` of the way through. */
 const rush=(at,len,g,f0,f1,peak=.8,wet=.15)=>{const s=o.createBufferSource(),q=o.createBiquadFilter(),v=o.createGain();s.buffer=air;s.loop=true;q.type='bandpass';q.Q.value=.9;q.frequency.setValueAtTime(f0,at);q.frequency.exponentialRampToValueAtTime(f1,at+len);v.gain.setValueAtTime(.0001,at);v.gain.exponentialRampToValueAtTime(g,at+len*peak);v.gain.exponentialRampToValueAtTime(.0001,at+len);s.connect(q).connect(v).connect(bus);wetOf(v,wet);s.start(at,at%2);s.stop(at+len)};
 /** Something splintering: a hiss, and chips falling after it. */
 const splinter=(at,g,n=26)=>{rush(at,.5,g*.5,5200,1500,.02,.25);for(let i=0;i<n;i++){const t=at+.01+(i/n)**1.7*.7;rush(t,.018+.02*Math.abs(R()),g*.55*(1-i/n),2200+Math.abs(R())*5200,1800,.1,.2)}};
 await track('the-war-cry.mp3',0,126.58,[[0,0],[.9,.8],[1.2,1.05],[7.3,1.05],[7.75,.5],[9.0,0]]);
 await track('silent-resolve.mp3',REST,FROM,[[0,0],[REST,0],[9.3,.42],[10.8,.62],[11.7,.5],[12.1,1.15],[12.45,.72],[14.7,.60],[15.3,.95],[17.0,.9],[18.0,.5],[19.4,.35],[22.3,.40],[23.6,.62],[24.5,.62],[25.0,1.10],[28,1.15],[LEN-4,1.15],[LEN,.0]],[[REST,420],[9.9,900],[11.6,2600],[12.1,18000]]);
 await track('the-war-cry.mp3',16.9,125.7,[[0,0],[16.9,0],[17.6,.40],[18.9,.95],[22.25,1.10],[23.0,.45],[24.2,0]],[[16.9,380],[18.2,1400],[18.98,17000]]);
 for(const ms of LAND.armies)await clip('select-book.mp3',1.2+(ms-120)/1000,1.7,{start:.28,rate:.75,wet:.12});
 for(const ms of [200,550,950,1300,1650,1950,2250,2500])await clip('enter-play.mp3',1.2+(ms-120)/1000,.30,{start:.2});
 await clip('lord-slam.mp3',4.42,.7,{wet:.3});await clip('hover-swoosh.mp3',4.36,.8,{});
 await clip('enter-play.mp3',5.50,.6,{start:.2});await clip('lord-slam.mp3',6.04,1.1,{wet:.25});await clip('enter-play.mp3',6.72,.6,{start:.2});
 // two of hers fall
 await clip('lord-slam.mp3',7.25,1.3,{wet:.35});boom(7.25,.5);rush(7.35,1.0,.16,3200,700,.15,.5);splinter(7.45,.10,34);await clip('corruption-ascend.mp3',7.3,.35,{dur:1.5,wet:.4,fo:.7,lp:1800});
 await clip('concentrate-burst.mp3',8.36,1.9,{wet:.3});for(let i=0;i<5;i++)await clip('focus-gain.mp3',8.55+i*.2,1.7,{rate:1+i*.06,wet:.3});
 await clip('lord-ascend.wav',10.85,1.25,{wet:.25});await clip('lord-slam.mp3',12.1,2.0,{wet:.5});boom(12.1,.7);await clip('enter-play.mp3',12.55,1.0,{start:.1,rate:.5,wet:.5});
 await clip('seris-ascend.mp3',12.28,1.75,{dur:2.58,wet:.22,fo:.06});await clip('seris-ascend.mp3',14.98,2.7,{start:2.58,dur:1.0,wet:.45,fo:.3});
 // they rise
 boom(15.40,.55,1.4);await clip('chant-play.mp3',15.25,2.2,{start:.2,wet:.5});await clip('lord-ascend.wav',15.35,.50,{wet:.4,dur:2.2,fo:1});rush(15.2,1.2,.12,300,1900,.4,.5);
 rush(17.12,.85,.34,260,2600,.85,.3);await clip('concentrate-burst.mp3',17.88,1.5,{wet:.35});for(let i=0;i<4;i++)await clip('focus-gain.mp3',17.95+i*.11,1.2,{rate:1.1+i*.12,wet:.35});
 rush(18.25,.72,.24,400,1700,.7);rush(18.6,.78,.24,460,1900,.7);await clip('select-book.mp3',19.0,2.0,{start:.28,rate:.7,wet:.25});boom(19.0,.4,.7);await clip('select-book.mp3',19.4,2.2,{start:.28,rate:.66,wet:.25});boom(19.4,.5,.7);
 // the charge
 await clip('enter-play.mp3',19.76,.9,{start:.2});rush(19.95,.45,.12,300,900,.6);rush(20.32,.30,.55,420,3400,.93);
 await clip('lord-slam.mp3',20.60,1.9,{wet:.4});boom(20.60,.95);splinter(20.61,.26);await clip('hover-swoosh.mp3',20.72,.7,{});
 await clip('enter-play.mp3',21.24,.9,{start:.2});rush(21.45,.36,.36,180,760,.45,.4);rush(21.50,.5,.16,1200,3600,.5,.4);rush(21.88,.34,.75,300,4200,.94);
 await clip('lord-slam.mp3',22.20,2.6,{wet:.6});boom(22.20,1.25,1.8);splinter(22.21,.36,40);rush(22.25,1.2,.30,2600,160,.04,.6);
 // back to her card: the weapons turn to light, and she steps out of it
 rush(23.05,1.15,.22,260,900,.55,.3);await clip('hover-swoosh.mp3',23.9,.6,{wet:.2});
 for(let i=0;i<5;i++)await clip('focus-gain.mp3',24.22+i*.10,1.1,{rate:1.0+i*.12,wet:.45});rush(24.2,.75,.10,2600,6200,.6,.5);
 await clip('concentrate-burst.mp3',24.78,1.7,{wet:.45});boom(24.86,.75,1.6);await clip('lord-ascend.wav',24.80,.55,{wet:.45,dur:2.4,fo:1.1});
 rush(24.98,.62,.50,170,760,.40,.45);await clip('enter-play.mp3',25.0,1.0,{start:.1,rate:.5,wet:.5});rush(25.9,.75,.22,150,520,.45,.45);
 rush(25.2,1.3,.10,4200,1500,.2,.6);for(let i=0;i<30;i++){const t=25.25+(i/30)**1.2*1.2;rush(t,.02+.02*Math.abs(R()),.07*(1-i/30),2600+Math.abs(R())*4800,2000,.1,.4)}
 const b=await o.startRendering();let pk=0;for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)pk=Math.max(pk,Math.abs(d[i]))}for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=Math.tanh(d[i]/pk*1.9)*.9}return b}
