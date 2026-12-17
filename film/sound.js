// The soundtrack: The War Cry for the battle and the charge, Silent Resolve for the Ascension and the rest (both C minor), Seris's own line,
// the game's sound effects, and a few made here: booms, rushes of air and splintering. It runs on past the picture, to the end of the music.
/** How loud the whole soundtrack is, 0-1. */
const LEVEL=.18;
import { film as T, INTRO } from './time.js';
/** Times below are the cut's, as in film.js; T() gives the film's. */
export async function mix(LAND,END){const sr=48000;const pre=new OfflineAudioContext(2,sr,sr);const cache={};const buf=async f=>cache[f]??=await pre.decodeAudioData(await(await fetch('audio/'+f)).arrayBuffer());
 const PEAK=T(16.5),REST=T(10.75),FROM=138-(PEAK-REST),song=await buf('silent-resolve.mp3');const LEN=PEAK+38.4;const o=new OfflineAudioContext(2,Math.ceil(LEN*sr),sr);
 const bus=o.createGain(),comp=o.createDynamicsCompressor();comp.threshold.value=-10;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.18;bus.connect(comp).connect(o.destination);
 let seed=3;const R=()=>(seed=(seed*16807)%2147483647)/2147483647*2-1;const ir=o.createBuffer(2,sr*2.6,sr),air=o.createBuffer(2,sr*4,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c),a=air.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=R()*Math.exp(-i/sr*2.6)*.5;for(let i=0;i<a.length;i++)a[i]=R()}
 const rev=o.createConvolver();rev.buffer=ir;const rg=o.createGain();rg.gain.value=.5;rev.connect(rg).connect(bus);const wetOf=(v,w)=>{if(!w)return;const x=o.createGain();x.gain.value=w;v.connect(x).connect(rev)};
 const clip=async(f,cue,g,{start=0,dur,rate=1,wet=0,fi=.004,fo=.05,lp}={})=>{const at=T(cue);const s=o.createBufferSource();s.buffer=await buf(f);s.playbackRate.value=rate;const v=o.createGain();const len=dur??(s.buffer.duration-start)/rate;v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(g,at+fi);v.gain.setValueAtTime(g,Math.max(at+fi,at+len-fo));v.gain.linearRampToValueAtTime(0,at+len);let n=s;if(lp){const q=o.createBiquadFilter();q.type='lowpass';q.frequency.value=lp;n=s.connect(q)}n.connect(v).connect(bus);wetOf(v,wet);s.start(at,start,len*rate)};
 const track=async(f,at,start,points,lp)=>{const s=o.createBufferSource();s.buffer=await buf(f);const v=o.createGain();points.forEach(([t,g],i)=>i?v.gain.linearRampToValueAtTime(g,t):v.gain.setValueAtTime(g,t));let n=s;if(lp){const q=o.createBiquadFilter();q.type='lowpass';lp.forEach(([t,h],i)=>i?q.frequency.exponentialRampToValueAtTime(h,t):q.frequency.setValueAtTime(h,t));n=s.connect(q)}n.connect(v).connect(bus);s.start(at,start);s.stop(LEN)};
 const tt=([t,g])=>[T(t),g];
 /** A low blow you feel more than hear. */
 const boom=(cue,g,len=1.2)=>{const at=T(cue);const s=o.createOscillator(),v=o.createGain();s.frequency.setValueAtTime(118,at);s.frequency.exponentialRampToValueAtTime(31,at+len*.55);v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(g,at+.006);v.gain.exponentialRampToValueAtTime(.001,at+len);s.connect(v).connect(bus);s.start(at);s.stop(at+len)};
 /** Air rushing past, its pitch sliding from f0 to f1, loudest `peak` of the way through. */
 const rush=(cue,long,g,f0,f1,peak=.8,wet=.15)=>{const at=T(cue),len=T(cue+long)-at;const s=o.createBufferSource(),q=o.createBiquadFilter(),v=o.createGain();s.buffer=air;s.loop=true;q.type='bandpass';q.Q.value=.9;q.frequency.setValueAtTime(f0,at);q.frequency.exponentialRampToValueAtTime(f1,at+len);v.gain.setValueAtTime(.0001,at);v.gain.exponentialRampToValueAtTime(g,at+len*peak);v.gain.exponentialRampToValueAtTime(.0001,at+len);s.connect(q).connect(v).connect(bus);wetOf(v,wet);s.start(at,at%2);s.stop(at+len)};
 /** Something splintering: a hiss, and chips falling after it. */
 const splinter=(at,g,n=26)=>{rush(at,.5,g*.5,5200,1500,.02,.25);for(let i=0;i<n;i++){const t=at+.01+(i/n)**1.7*.7;rush(t,.018+.02*Math.abs(R()),g*.55*(1-i/n),2200+Math.abs(R())*5200,1800,.1,.2)}};
 await track('the-war-cry.mp3',0,127.8-T(1.2),[[-INTRO,0],[-INTRO+1.6,.42],[-.6,.55],[.9,.8],[1.2,1.05],[8.0,1.05],[8.9,.60],[10.6,.34],[11.5,0]].map(tt),[[-INTRO,320],[-4.9,420],[-.7,1100],[.9,6000],[1.3,18000]].map(tt));
 // the opening: wind over the field, the volley going over, and a low blow as each of them appears
 rush(-INTRO,3.2,.16,260,420,.5,.3);rush(-7.1,2.3,.10,900,2600,.75,.5);for(let i=0;i<16;i++)rush(-6.9+i*.12+.04*R(),.22+.1*Math.abs(R()),.05+.04*Math.abs(R()),2600+Math.abs(R())*1800,900,.3,.4);
 boom(-4.75,.62,1.8);rush(-5.3,1.2,.20,180,90,.5,.5);await clip('corruption-ascend.mp3',-4.8,.26,{dur:2.2,wet:.4,fi:.4,fo:1.2,lp:1400});
 boom(-2.6,.5,1.8);await clip('focus-gain.mp3',-2.65,1.1,{rate:.62,wet:.6});await clip('focus-gain.mp3',-2.45,.9,{rate:.93,wet:.6});rush(-1.3,.72,.26,300,2600,.9,.3);
 await clip('lord-slam.mp3',-.55,1.0,{wet:.4});boom(-.55,.6,1.3);await clip('enter-play.mp3',-.22,.9,{start:.2,wet:.3});rush(.15,1.0,.22,260,1500,.75,.3);
 await track('silent-resolve.mp3',REST,FROM,[[0,0],[10.75,0],[11.1,.62],[11.4,.85],[11.9,.95],[15.2,1.0],[16.2,.80],[16.5,1.25],[16.85,.78],[19.1,.60],[19.7,.95],[21.4,.9],[22.4,.5],[23.8,.35],[26.7,.40],[28,.62],[28.9,.62],[29.4,1.10],[32.4,1.15]].map(tt).concat([[LEN-4,1.15],[LEN,.0]]),[[10.75,900],[11.5,5000],[12.2,18000]].map(tt));
 await track('the-war-cry.mp3',T(21.3),131-T(26.6)+T(21.3),[[0,0],[21.3,0],[22,.40],[23.3,.95],[26.65,1.10],[27.4,.45],[28.6,0]].map(tt),[[T(21.3),380],[T(22.6),1400],[T(26.6)-3.2,17000]]);
 for(const ms of LAND.armies)await clip('select-book.mp3',1.2+(ms-120)/1000,1.7,{start:.28,rate:.75,wet:.12});
 for(const ms of [200,550,950,1300,1650,1950,2250,2500])await clip('enter-play.mp3',1.2+(ms-120)/1000,.30,{start:.2});
 await clip('lord-slam.mp3',4.42,.7,{wet:.3});await clip('hover-swoosh.mp3',4.36,.8,{});
 await clip('enter-play.mp3',5.50,.6,{start:.2});await clip('lord-slam.mp3',6.04,1.1,{wet:.25});await clip('enter-play.mp3',6.72,.6,{start:.2});
 // Valthorian strikes back: the Skirmisher, then the Wraith
 await clip('enter-play.mp3',6.48,.8,{start:.2});rush(6.68,.42,.12,300,900,.6);rush(7.03,.29,.55,420,3400,.93);await clip('enter-play.mp3',6.90,.8,{start:.2});
 await clip('lord-slam.mp3',7.30,1.6,{wet:.35});boom(7.30,.8);splinter(7.31,.20);await clip('hover-swoosh.mp3',7.40,.6);rush(7.15,.50,.16,1200,3600,.5,.4);rush(7.63,.33,.72,300,4200,.94);
 await clip('lord-slam.mp3',7.94,2.1,{wet:.5});boom(7.94,1.05,1.6);splinter(7.95,.30,36);rush(8.0,1.1,.22,2400,180,.05,.6);
 // the rot creeps over them, crackling, and the dustrealm takes them
 await clip('corruption-ascend.mp3',7.75,.60,{dur:2.6,wet:.4,fi:.25,fo:1.0,lp:2200});rush(8.2,1.7,.13,420,1500,.6,.5);for(let i=0;i<54;i++){const t=7.75+(i/54)*2.0+.03*R();rush(t,.014+.02*Math.abs(R()),.05+.16*Math.abs(R())*Math.sin(Math.PI*(i+.5)/54),900+Math.abs(R())*3400,700,.1,.25)}
 rush(9.58,.86,.26,900,240,.65,.35);rush(9.86,.88,.26,1000,250,.65,.35);await clip('select-book.mp3',10.52,1.5,{start:.28,rate:.58,wet:.35});boom(10.52,.45,.8);await clip('select-book.mp3',10.80,1.7,{start:.28,rate:.52,wet:.4});boom(10.80,.6,.9);
 // the Leylines wake, one by one, and their light swells until it runs to her
 for(let i=0;i<5;i++)await clip('focus-gain.mp3',11.42+i*.15,1.3+.15*i,{rate:.75+i*.06,wet:.5});for(const[h,g0]of[[130.81,.20],[196,.18],[261.63,.18],[392,.13],[523.25,.10],[783.99,.06]])for(const d of[-1.5,1.5]){let g=g0;const s=o.createOscillator(),v=o.createGain();s.frequency.value=h+d*h/262;v.gain.setValueAtTime(.0001,T(11.35));g*=.6;v.gain.exponentialRampToValueAtTime(g*.4,T(11.9));v.gain.exponentialRampToValueAtTime(g,T(12.72));v.gain.setValueAtTime(g,T(12.80));v.gain.exponentialRampToValueAtTime(.0001,T(14.6));s.connect(v).connect(bus);wetOf(v,.9);s.start(T(11.35));s.stop(T(14.65))}rush(11.4,1.5,.22,1300,5600,.92,.6);
 await clip('concentrate-burst.mp3',12.76,1.9,{wet:.3});for(let i=0;i<5;i++)await clip('focus-gain.mp3',12.95+i*.2,1.7,{rate:1+i*.06,wet:.3});
 await clip('lord-ascend.wav',15.4,1.25,{wet:.25});await clip('lord-slam.mp3',16.5,2.0,{wet:.5});boom(16.5,.7);await clip('enter-play.mp3',16.95,1.0,{start:.1,rate:.5,wet:.5});
 await clip('seris-ascend.mp3',16.68,1.75,{dur:2.58,wet:.22,fo:.06});await clip('seris-ascend.mp3',19.38,2.7,{start:2.58,dur:1.0,wet:.45,fo:.3});
 // they rise
 boom(19.8,.55,1.4);await clip('chant-play.mp3',19.65,2.2,{start:.2,wet:.5});await clip('lord-ascend.wav',19.75,.50,{wet:.4,dur:2.2,fo:1});rush(19.6,1.2,.12,300,1900,.4,.5);
 rush(21.52,.85,.34,260,2600,.85,.3);await clip('concentrate-burst.mp3',22.28,1.5,{wet:.35});for(let i=0;i<4;i++)await clip('focus-gain.mp3',22.35+i*.11,1.2,{rate:1.1+i*.12,wet:.35});
 rush(22.65,.72,.24,400,1700,.7);rush(23,.78,.24,460,1900,.7);await clip('select-book.mp3',23.4,2.0,{start:.28,rate:.7,wet:.25});boom(23.4,.4,.7);await clip('select-book.mp3',23.8,2.2,{start:.28,rate:.66,wet:.25});boom(23.8,.5,.7);
 // the charge
 await clip('enter-play.mp3',24.16,.9,{start:.2});rush(24.35,.45,.12,300,900,.6);rush(24.72,.30,.55,420,3400,.93);
 await clip('lord-slam.mp3',25,1.9,{wet:.4});boom(25,.95);splinter(25.01,.26);await clip('hover-swoosh.mp3',25.12,.7,{});
 await clip('enter-play.mp3',25.64,.9,{start:.2});rush(25.85,.36,.36,180,760,.45,.4);rush(25.9,.5,.16,1200,3600,.5,.4);rush(26.28,.34,.75,300,4200,.94);
 await clip('lord-slam.mp3',26.6,2.6,{wet:.6});boom(26.6,1.25,1.8);splinter(26.61,.36,40);rush(26.65,1.2,.30,2600,160,.04,.6);
 // back to her card: the weapons turn to light, and she steps out of it
 rush(27.45,1.15,.22,260,900,.55,.3);await clip('hover-swoosh.mp3',28.3,.6,{wet:.2});
 for(let i=0;i<5;i++)await clip('focus-gain.mp3',28.62+i*.10,1.1,{rate:1.0+i*.12,wet:.45});rush(28.6,.75,.10,2600,6200,.6,.5);
 await clip('concentrate-burst.mp3',29.18,1.7,{wet:.45});boom(29.26,.75,1.6);await clip('lord-ascend.wav',29.2,.55,{wet:.45,dur:2.4,fo:1.1});
 rush(29.38,.62,.50,170,760,.40,.45);await clip('enter-play.mp3',29.4,1.0,{start:.1,rate:.5,wet:.5});rush(30.3,.75,.22,150,520,.45,.45);
 rush(29.6,1.3,.10,4200,1500,.2,.6);for(let i=0;i<30;i++){const t=29.65+(i/30)**1.2*1.2;rush(t,.02+.02*Math.abs(R()),.07*(1-i/30),2600+Math.abs(R())*4800,2000,.1,.4)}
 const b=await o.startRendering();let pk=0;for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)pk=Math.max(pk,Math.abs(d[i]))}for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=Math.tanh(d[i]/pk*1.9)*LEVEL}return b}
