// The film's pace. The shots in film.js and the sounds in sound.js keep the times they were cut to; this plays them back slower, so there's
// time to take them in. PACE says how many seconds of film each second of the cut lasts: [from, pace], easing from one to the next.
/** The opening, before the cut's own clock starts: its times run from -INTRO to 0, and it plays as it was cut. */
export const INTRO=7.6;
const END=34.4,PACE=[[0,1.125],[8.6,1.125],[8.9,1.5],[9.4,1.5],[9.7,1.125],[10.6,1.125],[10.85,1.7],[11.35,1.7],[11.36,1.125],[31.5,1.125],[34.4,1]];
const pace=t=>{for(let i=1;i<PACE.length;i++)if(t<PACE[i][0]){const[a,p]=PACE[i-1],[b,q]=PACE[i],k=(t-a)/(b-a);return p+(q-p)*k*k*(3-2*k)}return 1};
const D=.002,N=Math.round(END/D),SUM=new Float64Array(N+1);for(let i=0;i<N;i++)SUM[i+1]=SUM[i]+pace((i+.5)*D)*D;
/** When a moment of the cut comes, in the film. */
export const film=t=>INTRO+after(t);const after=t=>{if(t>=END)return SUM[N]+t-END;if(t<=0)return t;const i=Math.min(N-1,Math.floor(t/D));return SUM[i]+(SUM[i+1]-SUM[i])*(t/D-i)};
/** And back. */
export const cut=at=>{const t=at-INTRO;if(t>=SUM[N])return END+t-SUM[N];if(t<=0)return t;let a=0,b=N;while(b-a>1){const m=(a+b)>>1;if(SUM[m]<=t)a=m;else b=m}return(a+(t-SUM[a])/(SUM[b]-SUM[a]))*D};
