// The small renderer under the film: plates in perspective, paintings, light points, bloom and grade. Works in linear light.
export function makeGL(W,H){
const cv=document.getElementById('c');cv.width=W;cv.height=H;const gl=cv.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,alpha:false});
gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');const an=gl.getExtension('EXT_texture_filter_anisotropic');
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x)+s.split('\n').map((l,i)=>i+3+' '+l).join('\n'));gl.attachShader(p,x)}gl.bindAttribLocation(p,0,'a');gl.bindAttribLocation(p,1,'b');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};return{p,set(o){gl.useProgram(p);for(const k in o){if(o[k]==null)continue;const l=u[k]??=gl.getUniformLocation(p,k);if(!l)continue;const x=o[k];if(x?.tex){gl.activeTexture(gl.TEXTURE0+x.unit);gl.bindTexture(gl.TEXTURE_2D,x.tex);gl.uniform1i(l,x.unit)}else if(typeof x==='number')gl.uniform1f(l,x);else if(x.length===16)gl.uniformMatrix4fv(l,false,x);else if(Array.isArray(x[0]))gl['uniform'+x[0].length+'fv'](l,x.flat());else gl['uniform'+x.length+'fv'](l,x)}}}};
const NOISE=`float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec2 h2(vec2 p){return vec2(h(p),h(p+37.7));}
float fault(vec2 p){vec2 i=floor(p),f=fract(p),mg,mr;float md=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+h2(i+g)*.9-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}md=8.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(x,y),r=g+h2(i+g)*.9-f;if(dot(mr-r,mr-r)>1e-5)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return md;}
`;
const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
const GP=[];for(let j=0;j<18;j++)for(let i=0;i<14;i++)for(const[x,y]of[[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]])GP.push((i+x)/14,(j+y)/18);const GN=GP.length/2,grid=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,grid);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(GP),gl.STATIC_DRAW);
const drawQuad=()=>{gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.disableVertexAttribArray(1);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
const FS=`in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0,1);}`;
// The board: a 16:9 sheet lying in space. v runs 0-1 from its top left.
const plate=prog(`in vec2 a;out vec2 v0;out float z;uniform mat4 M;void main(){v0=a;vec4 q=M*vec4((a.x-.5)*1.77778,.5-a.y,0.,1.);z=q.w;gl_Position=q;}`,NOISE+`
in vec2 v0;in float z;out vec4 o;uniform sampler2D T,G;uniform float ground;uniform vec2 ts;uniform float focus,blur,t,expo,fog,alpha,sat;uniform vec4 spot;uniform float dark;uniform vec4 L[6];uniform vec3 C[6];uniform vec4 R[3],K[2];
void main(){vec2 v=v0;float wave=0.;for(int i=0;i<3;i++){if(R[i].w<=0.)continue;vec2 d=vec2(v0.x*1.77778,v0.y)-R[i].xy;float l=length(d)+1e-4,b=exp(-pow((l-R[i].z)/(.018+R[i].z*.10),2.))*R[i].w;wave+=b;v-=d/l*b*.016*vec2(.5625,1.);}
 float coc=blur*abs(1./focus-1./z)*focus;coc=min(coc,.022);vec3 c=vec3(0.);
 if(coc<.0006)c=lin(texture(T,v,-.4).rgb);else{float lod=max(0.,log2(coc*ts.x/5.));float w=0.;for(int i=0;i<24;i++){float r=sqrt((float(i)+.5)/24.),a=float(i)*2.39996;vec2 d=vec2(cos(a),sin(a)*1.7778)*r*coc;vec3 s=lin(textureLod(T,v+d,lod).rgb);float k=1.+3.*dot(s,vec3(.333));c+=s*k;w+=k;}c/=w;}
 vec2 p=vec2(v.x*1.77778,v.y);float lum=dot(c,vec3(.2126,.7152,.0722));float bare=1.-smoothstep(.016,.040,max(c.r,max(c.g,c.b)));vec3 gr=lin(textureLod(G,vec2(v.x*.96+.02,v.y*.9+.06),1.6+log2(1.+coc*900.)).rgb);c+=gr*ground*bare*vec3(.95,.85,1.05);lum=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(lum),c,sat);
 float sp=distance(p,spot.xy);float lit=1.-smoothstep(spot.z,spot.w,sp);c*=mix(1.,mix(dark,1.,lit),1.);
 float sm=fbm(p*2.2+vec2(t*.05,-t*.08))*fbm(p*4.1-vec2(t*.07,t*.04)+9.);
 for(int i=0;i<6;i++){float d=distance(p,L[i].xy)/max(L[i].z,.001);float g=exp(-d*d*2.2)*L[i].w;c+=c*C[i]*g*1.5/(1.+5.*lum);c+=C[i]*g*(.012+sm*.10*fog);}
 c+=vec3(.30,.36,.52)*sm*.035*fog*mix(dark,1.,lit);
 c+=(c*2.2+.02)*vec3(1.,.70,.34)*wave;for(int i=0;i<2;i++){if(K[i].w<=0.)continue;float l=distance(p,K[i].xy);vec2 dd=p-K[i].xy;vec2 jit=vec2(fbm(p*16.),fbm(p*16.+7.))-.5;float rr=log(l*9.+.35);vec2 pol=vec2(atan(dd.y,dd.x)*2.07,rr*2.1);float rg=min(fault(p*15.+jit*1.1+K[i].xy*31.)*1.0,abs(fract(atan(dd.y,dd.x)*1.4324+jit.x*1.5+K[i].x*9.)-.5)*l*3.2+.012);float near=exp(-l*l/(K[i].z*K[i].z))*smoothstep(.62,.40,fbm(p*9.+K[i].yx*13.)+l/K[i].z*.20-.10);c*=1.-near*.35*min(1.,K[i].w);c+=vec3(1.,.52,.15)*(smoothstep(.060*near+.003,.0,rg)*near*2.0+near*.03)*K[i].w;}
 vec2 e=smoothstep(vec2(0.),vec2(.05,.09),v)*smoothstep(vec2(0.),vec2(.05,.09),1.-v);c=mix(vec3(.0035,.0045,.008),c,e.x*e.y);
 o=vec4(c*expo,alpha);}`);
// A painting filling the frame: view = centre x,y and height shown (in painting heights).
const art=prog(FS,NOISE+`in vec2 v;out vec4 o;uniform sampler2D T;uniform vec2 sz;uniform vec3 view;uniform float ar,t,expo,sat,alpha,sway,wings,threads,blur,glow,fadeL,fire;uniform vec2 src;uniform vec4 cut;uniform float nb;uniform vec4 B[6],U[6];
vec3 tap(vec2 q,float l){q=abs(q);q=1.-abs(1.-q);return lin(textureLod(T,q,l).rgb);}
void main(){vec2 p=vec2((v.x-.5)*ar,.5-v.y)*view.z;float A=sz.x/sz.y;vec2 q=vec2(p.x/A,p.y)+view.xy;vec2 q0=q;float edge=1.,sky=0.;
 if(wings<.999){vec2 P=vec2(q.x*A,q.y);float k=wings;vec2 best=P;
  for(int s=0;s<2;s++){float sd=s==0?-1.:1.;vec2 S=s==0?vec2(.235*A,.315):vec2(.415*A,.315);vec2 d=P-S;float out_=d.x*sd;float w=smoothstep(-.01,.10,out_+.35*max(0.,-d.y))*step(0.,(P.x-.33*A)*sd);
   float below=smoothstep(.10,.34,d.y);w*=mix(1.,.55,below);float ph=(1.-k)*1.25*w*sd;float cs=cos(ph),sn=sin(ph);vec2 r=vec2(cs*d.x+sn*d.y,-sn*d.x+cs*d.y);float sc=mix(1.,mix(.62,1.,k),w);vec2 rr=r/sc;float ang=atan(rr.x*sd,-rr.y);float on=step(0.,(P.x-.33*A)*sd);sky=max(sky,on*smoothstep(.085,.14,distance(P,vec2(.335*A,.262)))*smoothstep(.36,.27,P.y)*min(1.,(1.-k)*mix(14.,3.,smoothstep(.03,.16,abs(P.x-.33*A))))*(1.-smoothstep(.25,1.0,ang)));sky=max(sky,on*smoothstep(.04,-.02,(S+rr).y)*step(.02,1.-k)*smoothstep(0.,.1,w));best=mix(best,S+rr,on);}sky=min(sky,1.);
  q=vec2(best.x/A,best.y);float far=distance(vec2(q0.x*A,q0.y),vec2(.33*A,.36));edge=1.-smoothstep(mix(.13,1.5,k*k),mix(.34,2.1,k*k),far);}
 float flare=0.;if(nb>.5){vec2 P=vec2(q.x*A,q.y),off=vec2(0.);for(int i=0;i<6;i++){float g=(B[i].y-P.y)/B[i].w;float m=exp(-pow(abs(P.x-B[i].x)/B[i].z,4.));float hh=g<0.?0.:g<1.?g*g*(3.-2.*g):1.-smoothstep(1.,1.9,g);off+=vec2(U[i].z*hh,U[i].y*hh)*(1.-U[i].x)*m;flare+=U[i].w*m*exp(-pow((g-.55)*1.25,2.));}q-=vec2(off.x/A,off.y);}
 vec2 w=vec2(fbm(q*vec2(5.,7.)+vec2(t*.5,-t*.35))-.5,fbm(q*vec2(6.,5.)+vec2(-t*.4,t*.45)+7.)-.5);q+=w*sway*smoothstep(0.,.25,distance(q,src));
 float l=log2(max(1.,sz.y*view.z/${H.toFixed(1)}))*.8+blur;float bl=fadeL>0.?smoothstep(.03,-.12,q.x)*7.:0.;if(bl>0.)q.x=abs(q.x);vec3 c=tap(q,l+bl);if(bl>.6){c=vec3(0.);for(int i=0;i<20;i++){float r=sqrt((float(i)+.5)/20.),a=float(i)*2.4;c+=tap(q+vec2(cos(a)/A,sin(a))*r*.026*bl,max(l,bl-1.5));}c/=20.;}if(blur>.5){c=vec3(0.);for(int i=0;i<20;i++){float r=sqrt((float(i)+.5)/20.),a=float(i)*2.4;c+=tap(q+vec2(cos(a)/A,sin(a))*r*exp2(blur)/sz.y*2.5,blur);}c/=20.;}
 if(sky>0.){vec3 bg=mix(tap(vec2(.33,.10),6.)*.8,tap(vec2(.93,.38),6.)*1.1,smoothstep(.0,.35,abs(q0.x-.33)));c=mix(c,bg*(.75+.5*fbm(q0*vec2(14.,3.))),sky);}float lum=dot(c,vec3(.2126,.7152,.0722));float gold=smoothstep(.10,.34,c.r)*smoothstep(1.25,2.4,c.r/max(c.b,.01))*smoothstep(.42,.75,c.g/max(c.r,.01))*step(c.b,c.g);
 if(threads>=0.){float d=distance(vec2(q.x*A,q.y),vec2(src.x*A,src.y));float on=1.-smoothstep(threads-.18,threads,d);float fr=exp(-pow((d-threads+.06)*9.,2.));float pulse=.75+.5*sin(d*26.-t*7.+fbm(q*9.)*5.);
  vec3 cold=mix(vec3(lum),c,.35)*vec3(.30,.36,.58);c=mix(cold*(1.-gold*.86)*.8,c*(1.+gold*pulse*1.9),on)+vec3(1.,.62,.2)*(gold*fr*2.2+fr*.05*lum*8.);}
 c+=(c*.8/(1.+3.*lum)+vec3(1.,.6,.2)*.022)*vec3(1.,.74,.40)*flare;
 float f=smoothstep(.12,.5,c.r)*smoothstep(1.6,3.2,c.r/max(c.b,.004));c*=1.+fire*f*(.55+.9*fbm(q*vec2(9.,6.)+vec2(0.,t*1.5)));
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,sat);c+=vec3(1.,.55,.18)*glow*exp(-pow(distance(vec2(q0.x*A,q0.y),vec2(src.x*A,src.y))*2.2,2.));
 vec2 m=smoothstep(vec2(0.),vec2(.10,.06),q0)*smoothstep(vec2(0.),vec2(.10,.06),1.-q0);if(fadeL>0.){edge*=(1.-smoothstep(0.,fadeL,-q0.x)*.96)*mix(.22,1.,smoothstep(-.05,.15,q0.x));edge*=smoothstep(0.,.10,1.-q0.y);}
 vec2 ov=max(-q0,q0-1.);edge*=fadeL>0.?step(max(q0.x-1.,ov.y),0.):1.-smoothstep(0.,.16,max(ov.x,ov.y));
 float al=alpha;c=c*expo*edge+vec3(.0035,.0045,.008)*(1.-edge);if(abs(cut.x)+abs(cut.y)>0.){float d=dot(vec2((v.x-.5)*abs(ar),v.y-.5),cut.xy)-cut.z;al*=smoothstep(-.0015,.0015,d);c+=vec3(1.,.72,.34)*cut.w*(exp(-abs(d)*190.)*5.+exp(-abs(d)*22.)*.35);}o=vec4(c,al);}`);
// A single card in the air. It can burn away (burn 0-1) or, run backwards, come together again. Corruption withers it: rot 0-1 spreads
// from `rat` on its face, draining it to ash, and curl lifts its edges like a dead leaf's.
const card=prog(`in vec2 a;out vec2 v;out vec3 w;out float z;uniform mat4 M,N;uniform float curl;out float bend;void main(){v=a;float u=2.*a.x-1.,y=1.-2.*a.y,tw=.75+.35*sin(y*2.1+.8);vec4 p=N*vec4((a.x-.5)*(1.-curl*.15*(.3+.7*y*y)),(.5-a.y)*(1.-curl*.09*(.3+.7*u*u)),curl*(.060*u*u*tw+.030*y*y+.022*u*y),1.);bend=curl*(u*.34*tw+y*.16);w=vec3(p.x+.88889,.5-p.y,p.z);vec4 q=M*p;z=q.w;gl_Position=q;}`,NOISE+`
in vec2 v;in vec3 w;in float z,bend;out vec4 o;uniform float rot;uniform vec2 rat;uniform vec3 rcol;uniform sampler2D T;uniform float gray,glow,burn,seed,focus,blur,expo,sat,hot,sheen,t,alpha;uniform vec3 bcol;uniform vec4 L[6];uniform vec3 C[6];
void main(){vec2 e=abs(v-.5)*vec2(.7143,1.);float d=length(max(e-vec2(.35715,.5)+.034,0.))-.034;if(rot>.3)d+=(fbm(v*vec2(8.,11.)+seed*3.1)*.075+fbm(v*37.+seed)*.016-.012)*smoothstep(.3,1.,rot);float al=smoothstep(.003,-.003,d);if(al<=0.)discard;
 float coc=blur*abs(1./focus-1./z)*focus;coc=min(coc,.022);vec3 c=vec3(0.);if(coc<.0006)c=lin(texture(T,v,-.4).rgb);else{float lod=max(0.,log2(coc*11500./5.));float s=0.;for(int i=0;i<24;i++){float r=sqrt((float(i)+.5)/24.),a=float(i)*2.39996;vec2 q=vec2(cos(a)*14.,sin(a)*10.)*r*coc;vec3 x=lin(textureLod(T,clamp(v+q,.004,.996),lod).rgb);float k=1.+3.*dot(x,vec3(.333));c+=x*k;s+=k;}c/=s;al=smoothstep(.003+coc*6.,-.003-coc*6.,d);}
 float lum=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(lum),c,sat);c=mix(c,vec3(lum)*vec3(.26,.30,.42),gray);
 vec3 em=vec3(0.);if(rot>0.){vec2 rp=v*vec2(.7143,1.);float nr=distance(rp,rat*vec2(.7143,1.))*.95+(fbm(rp*6.5+seed)-.5)*.62;float f=rot*1.85-.16-nr,dead=smoothstep(0.,.15,f);float fl=fault(rp*8.+seed+(fbm(rp*13.)-.5)*1.1),f2=fault(rp*19.+seed*2.+(fbm(rp*25.)-.5)*.9);float ahead=smoothstep(-.46,-.03,f);float vein=smoothstep(.10*ahead+.004,.0,fl)*ahead*(1.-dead);
  float g=dot(c,vec3(.2126,.7152,.0722));c=mix(c,vec3(g)*vec3(.74,.60,.36)+c*.10,ahead*.85);c*=1.-.72*smoothstep(-.20,.0,f)*(1.-dead);vec3 ash=mix(vec3(.30,.26,.22),vec3(.62,.54,.44),fbm(rp*10.+4.))*(.07+.80*g);ash*=.60+.75*fbm(rp*vec2(5.,28.)+seed);c=mix(c,ash,dead);c*=1.-.94*vein;c*=1.-dead*(.78*smoothstep(.05,.008,fl)+.45*smoothstep(.06,.01,f2));
  em=rcol*(exp(-f*f*1500.)*smoothstep(.35,.7,fbm(rp*21.+vec2(0.,t*1.2)))*.55+vein*.10*smoothstep(-.28,-.04,f))*smoothstep(0.,.05,rot)*smoothstep(1.02,.86,rot);}
 c*=clamp(1.-bend*1.1,.35,1.4);
 for(int i=0;i<6;i++){float r=distance(w.xy,L[i].xy)/max(L[i].z,.001);float g=exp(-r*r*2.2)*L[i].w;c+=c*C[i]*g*1.5/(1.+5.*lum);c+=C[i]*g*.008;}
 c=mix(c,c/(1.+.55*max(0.,lum-.35)),1.);c+=c*exp(-pow((v.x*.7+v.y*.5-sheen)*7.,2.))*.55;
 c+=em;c*=1.+glow*.35/(1.+4.*lum);c+=bcol*glow*(.010+.07*lum/(1.+2.*lum)+exp(d*42.)*.75);c+=vec3(1.,.82,.55)*hot*(.16+.35*lum);
 if(burn>0.){float nb=fbm(v*vec2(4.2,5.9)+seed)*.8+fbm(v*21.+seed)*.12+(1.-v.y)*.16;float ed=nb-mix(.16,.98,burn);if(ed<0.)discard;c=mix(c*.08,c,smoothstep(.0,.14,ed));c+=bcol*(exp(-ed*46.)*5.+exp(-ed*13.)*.5);}
 o=vec4(c*expo,al*alpha);}`);
// Her painted wings, as light, behind a card: the right one, mirrored. open 0-1 unfolds them.
const pinion=prog(`in vec2 a;out vec2 v;uniform mat4 M,N;void main(){v=(a-.5)*2.;gl_Position=M*N*vec4(a.x-.5,.5-a.y,0.,1.);}`,NOISE+`in vec2 v;out vec4 o;uniform sampler2D T,K;uniform float open,k,t;void main(){vec2 p=vec2(abs(v.x),v.y);float an=(1.-open)*1.15;vec2 d=p-vec2(.05,.30);d=vec2(cos(an)*d.x-sin(an)*d.y,sin(an)*d.x+cos(an)*d.y)/mix(.6,1.,open);vec2 q=vec2(.43,.335)+d*vec2(.60,.36);if(q.x<.405||q.x>.995||q.y<.005||q.y>.46)discard;float m=texture(K,q).g;vec3 c=lin(texture(T,q).rgb);float l=dot(c,vec3(.35,.5,.15));c=mix(c,vec3(1.,.72,.34)*(l*2.2+.04),.55);c*=.8+.5*fbm(q*vec2(16.,11.)+vec2(0.,t*2.5));o=vec4(c*smoothstep(.25,.8,m)*smoothstep(.0,.05,p.x)*k,0.);}`);
// The breath of corruption: dark smoke lying over a card.
const miasma=prog(`in vec2 a;out vec2 v;uniform mat4 M;uniform vec4 at;void main(){v=(a-.5)*2.;gl_Position=M*vec4(at.x-.88889+v.x*at.w,.5-at.y-v.y*at.w,at.z,1.);}`,NOISE+`in vec2 v;out vec4 o;uniform float k,t,seed;uniform vec3 col;void main(){float r=length(v);vec2 p=v*1.7+seed;vec2 w=vec2(fbm(p+vec2(t*.5,-t*.7)),fbm(p+vec2(-t*.6,t*.4)+9.))-.5;float s=fbm(p*1.5+w*2.4+vec2(0.,t*.9));float a=smoothstep(1.,.15,r+.35*(s-.5))*smoothstep(.30,.68,s);float rim=smoothstep(.22,.50,s)*smoothstep(.66,.46,s);o=vec4(vec3(.006,.003,.006)+col*rim*.11,a*k);}`);
// Holy light. halo: rays running out over the board from a Leyline. shaft: light standing up from its face.
const halo=prog(`in vec2 a;out vec2 v;uniform mat4 M;uniform vec4 at;void main(){v=(a-.5)*2.;gl_Position=M*vec4(at.x-.88889+v.x*at.w,.5-at.y-v.y*at.w,at.z,1.);}`,NOISE+`in vec2 v;out vec4 o;uniform float k,t,seed;void main(){float r=length(v)+1e-4;vec2 d=v/r;float n1=fbm(d*2.6+seed+vec2(t*.22,-t*.17)),n2=fbm(d*7.-seed+vec2(-t*.3,t*.24));float ray=pow(smoothstep(.28,.78,n1*.65+n2*.45),2.2);float f=smoothstep(1.,.25,r);vec3 c=vec3(1.,.66,.25)*(ray*exp(-r*2.3)*1.5+exp(-r*r*9.)*.30)+vec3(1.,.9,.7)*ray*exp(-r*5.)*.9;o=vec4(c*f*k,0.);}`);
const shaft=prog(`in vec2 a;out vec2 v;uniform mat4 M;uniform vec4 at;void main(){v=vec2(a.x*2.-1.,a.y);gl_Position=M*vec4(at.x-.88889+v.x*at.z*.5*(1.+.35*a.y),.5-at.y,a.y*at.w+.002,1.);}`,NOISE+`in vec2 v;out vec4 o;uniform float k,t,seed;void main(){float x=v.x,y=v.y;float s=fbm(vec2(x*3.4+seed,t*.55-y*.35)),q=fbm(vec2(x*11.-seed,t*.9-y*.8));float st=smoothstep(.30,.85,s*.75+q*.4);float side=smoothstep(1.,.45,abs(x));float b=side*(.16+1.5*st*st)*pow(1.-y,1.8)*smoothstep(0.,.03,y+.02);vec3 c=mix(vec3(1.,.60,.20),vec3(1.,.90,.68),st*(1.-y));o=vec4(c*b*k,0.);}`);
// The soft shadow a raised card leaves on the board.
const shade=prog(`in vec2 a;out vec2 v;uniform mat4 M;uniform vec4 at;uniform vec2 rot;uniform float k;void main(){v=(a-.5)*vec2(.34,.42)*k;vec2 p=vec2(v.x*rot.x-v.y*rot.y,v.x*rot.y+v.y*rot.x);gl_Position=M*vec4(at.x-.88889+p.x,.5-at.y+p.y,.0005,1.);}`,`in vec2 v;out vec4 o;uniform vec4 at;uniform float k;void main(){vec2 e=abs(v)-vec2(.0633,.0886)*k;float d=length(max(e,0.))+min(max(e.x,e.y),0.);o=vec4(.0015,.002,.004,at.w*smoothstep(at.z,-at.z,d));}`);
// Seris at rest, alive. Every motion here is a whole number of turns of th (0 to 2 pi), so the last frame leads into the first.
const idol=prog(FS,NOISE+`in vec2 v;out vec4 o;uniform sampler2D T,K;uniform vec2 sz;uniform vec3 view;uniform float ar,th,expo,fadeL,life,fire,beat;uniform sampler2D X,C,F,Y;uniform vec4 reg;uniform vec3 cview;uniform float em,open,front,burn,sink,ew,bgr,aura,cexp,clife,hush;
float np(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.y,per),b=mod(i.y+1.,per);return mix(mix(h(vec2(i.x,a)),h(vec2(i.x+1.,a)),f.x),mix(h(vec2(i.x,b)),h(vec2(i.x+1.,b)),f.x),f.y);}
float fp(vec2 p,float per){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*np(p,per);p=p*2.+vec2(17.,0.);per*=2.;a*=.5;}return s;}
vec2 fold(vec2 q){q=abs(q);return 1.-abs(1.-q);}
vec3 tap(vec2 q,float l){return lin(textureLod(T,fold(q),l).rgb);}
// The painting crops her left wing. Her right one, mirrored, carries it on.
vec2 twin(vec2 q){return vec2(.6897-q.x,q.y+.002);}float past(vec2 q){return smoothstep(.035,-.010,q.x)*smoothstep(.425,.405,q.y);}
vec3 mk(vec2 q){return em>0.&&q.x<0.?texture(K,twin(q)).rgb:texture(K,fold(q)).rgb;}
// Her armour, legs and arms: solid, so they only rise and fall with her, while the cloth, hair, wings and fire move round them.
float rigid(vec2 q){return texture(Y,fold(q)).r*step(0.,q.x);}
float cutAt(vec2 q,float l){float m=textureLod(X,vec2(max(q.x,.002),q.y),l).r;if(l>1.)m*=exp(min(q.x,0.)*17.);m=mix(m,textureLod(X,twin(q),l).r,past(q));return l>1.?m*exp(min(q.y,0.)*13.):m;}
void main(){float A=sz.x/sz.y,ph=th/6.2831853;vec2 p=vec2((v.x-.5)*ar,.5-v.y)*view.z;vec2 q=vec2(p.x/A,p.y)+view.xy,q0=q;vec3 k=mk(q);float fig=clamp(max(max(k.r,rigid(q)),max(k.g,k.b)),0.,1.);
 q+=life*mix(.35,1.,fig)*vec2(.0011*sin(2.*th+1.),.0048*sin(4.*th));k=mk(q);float hold=rigid(q),body=k.r,wing=k.g*(1.-body)*(1.-hold),cloth=k.b*(1.-.75*body)*(1.-hold);fig=clamp(max(k.r,max(k.g,k.b)),0.,1.);
 vec2 P=vec2(q.x*A,q.y);float sd=P.x<.335*A?-1.:1.;vec2 sh=vec2(sd<0.?.235*A:.415*A,.315),d=P-sh;float reach=smoothstep(.03,.45,length(d));
 float an=life*wing*sd*(.052*sin(4.*th-2.4*length(d)-.5)+.012*sin(8.*th-5.*length(d)))*reach+wing*sd*beat*reach*(.55+.75*length(d));vec2 off=vec2(cos(an)*d.x-sin(an)*d.y,sin(an)*d.x+cos(an)*d.y)-d;
 off+=life*wing*.0045*vec2(fp(P*9.+vec2(0.,ph*24.),24.)-.5,fp(P*9.+vec2(31.,ph*24.),24.)-.5)*2.;
 vec2 c0=P-vec2(.36*A,.40);float r=length(c0);vec2 pn=vec2(-c0.y,c0.x)/(r+.001);off+=pn*cloth*life*smoothstep(.06,.42,r)*(.0095*sin(r*27.-6.*th+3.*fbm(P*6.))+.0045*sin(r*53.-10.*th+5.*fbm(P*9.)));
 vec2 ci=vec2(cos(th),sin(th))*1.7;off+=life*.006*(1.-body*.85)*(1.-hold)*vec2(fbm(P*6.+ci)-.5,fbm(P*6.-ci+9.)-.5);
 vec2 qq=q+vec2(off.x/A,off.y);
 float beam=exp(-pow((q.x-.39)/.20,2.))*smoothstep(.40,.05,q.y);
 vec2 dir=vec2(.45/A,-.89)*.085;vec3 g1=texture(K,fold(qq+dir*.6)).rgb,g2=texture(K,fold(qq-dir*.6)).rgb,g3=texture(K,fold(qq)).rgb;float solid=max(max(g1.r,max(g1.g,g1.b)),max(max(g2.r,max(g2.g,g2.b)),max(g3.r,max(g3.g,g3.b))));solid=max(solid,hold);float still=max(g3.r,g3.b);vec2 drift=dir*(1.-smoothstep(.02,.30,solid))*(1.-beam)*smoothstep(1.05,.62,q.y)*life+vec2(d.x/A,d.y)/(length(d)+1e-4)*.011*wing*(1.-smoothstep(.02,.22,still))*life;
 float f1=fract(3.*ph),f2=fract(3.*ph+.5);float lod=log2(max(1.,sz.y*view.z/${H.toFixed(1)}))*.8;float bl=fadeL>0.?smoothstep(.03,-.12,qq.x)*7.:0.;
 vec3 c=mix(tap(qq-drift*(f1-.5),lod+bl),tap(qq-drift*(f2-.5),lod+bl),abs(2.*f1-1.));
 if(bl>.6){c=vec3(0.);for(int i=0;i<20;i++){float rr=sqrt((float(i)+.5)/20.),a=float(i)*2.4;c+=tap(qq+vec2(cos(a)/A,sin(a))*rr*.026*bl,max(lod,bl-1.5));}c/=20.;c*=mix(vec3(1.),vec3(1.,.80,.62),smoothstep(.6,4.,bl));}
 vec3 her=c;if(em>0.){vec2 tq=twin(qq);her=mix(mix(tap(qq-drift*(f1-.5),lod),tap(qq-drift*(f2-.5),lod),abs(2.*f1-1.)),lin(textureLod(T,tq,lod).rgb),past(qq));}
 float f=smoothstep(.12,.5,c.r)*smoothstep(1.6,3.2,c.r/max(c.b,.004));float lick=fp(P*vec2(8.,5.)+vec2(0.,ph*28.),28.);c*=1.+fire*f*(.20+1.5*lick)*(.45+wing+.5*cloth);f=smoothstep(.12,.5,her.r)*smoothstep(1.6,3.2,her.r/max(her.b,.004));her*=1.+fire*f*(.20+1.5*lick)*(.45+wing+.5*cloth);
 float ang=atan(P.x-.39*A,P.y+.10);c*=1.+life*beam*1.5*(fp(vec2(ang*11.+3.,ph*8.),8.)-.45);c*=1.+life*.10*sin(4.*th-1.2)*beam;
 float lum=dot(c,vec3(.2126,.7152,.0722));float sweep=fract(2.*ph+.2)*2.4-.7;float glint=body*life*exp(-pow((P.x*.9+P.y*.6-sweep)*8.,2.))*.9;c+=c*glint;her+=her*glint;her=mix(vec3(dot(her,vec3(.2126,.7152,.0722))),her,1.06);
 c=mix(vec3(lum),c,1.06);float edge=1.;
 if(fadeL>0.){edge*=(1.-smoothstep(0.,fadeL,-q0.x)*.96)*mix(.22,1.,smoothstep(-.05,.15,q0.x));edge*=smoothstep(0.,.10,1.-q0.y);}
 vec2 ov=max(-q0,q0-1.);edge*=fadeL>0.?step(max(q0.x-1.,ov.y),0.):1.-smoothstep(0.,.16,max(ov.x,ov.y));
 if(em<.0005){o=vec4(c*expo*edge+vec3(.0035,.0045,.008)*(1.-edge),1.);return;}
 // She leaves her card. Back to front: the sky of the painting, the card, the light behind her, and Seris herself.
 const vec3 gold=vec3(1.,.62,.20);vec4 a=vec4(0.);
 vec2 pc=vec2((v.x-.5)*ar,.5-v.y)*cview.z,qc=vec2(pc.x/A,pc.y)+cview.xy,cu=(qc-reg.yw)/reg.xz;
 vec2 ce=abs(cu-.5)*vec2(.7065,1.);float cd=length(max(ce-vec2(.35325,.5)+.034,0.))-.034,shape=smoothstep(.0015,-.0015,cd);
 vec3 fm=texture(F,cu).rgb;float frame=fm.r;
 vec2 Pc=vec2(qc.x*A,qc.y);float nz=fbm(cu*vec2(5.,7.)+3.)*.75+fbm(cu*24.)*.25;
 float far=distance(P,vec2(.37*A,.36))+.16*(fbm(P*5.)-.5)+.05*(fbm(P*22.)-.5),ft=front-far,shown=smoothstep(0.,.035,ft),lip=exp(-ft*ft*900.)*step(.001,front)*smoothstep(1.5,.9,front);
 // the sky
 float sky=smoothstep(0.,.35,bgr*1.75-far*.85-.10*fbm(P*3.));a=vec4((c*mix(vec3(1.,.66,.32),vec3(1.),smoothstep(.15,1.,sky))*expo*edge+vec3(.0035,.0045,.008)*(1.-edge))*sky,sky);
 // the card: its weapons turn to light, its picture sinks away, its frame burns off
 if(shape>0.&&burn<1.){vec3 k=lin(textureLod(C,cu,0.).rgb),bare=lin(texture(T,qc).rgb);float o1=nz*.75+.25*(1.-cu.y),oe=open*1.25-.12-o1;float turned=smoothstep(-.02,.06,oe)*fm.g*(1.-frame);k=mix(k,bare,turned);float hot=exp(-oe*oe*130.)*fm.g*(1.-frame)*step(.001,open)*step(open,.999);float arm=fm.g*(1.-frame)*smoothstep(.03,.22,length(lin(textureLod(C,cu,1.5).rgb)-lin(textureLod(T,qc,1.5).rgb)));k+=gold*hot*arm*1.5*(.25+dot(k,vec3(.5)));k+=k*gold*arm*sin(3.14159*open)*1.1;
  k*=1.+clife*gold*(.35+.5*(1.-frame));k*=mix(1.,hush,frame);
  float inside=(1.-frame)*(1.-sink);float bd=nz*.8+.35*cu.y*.6-burn*1.35+.12;float kept=frame*smoothstep(0.,.05,bd);vec3 fire_=gold*(exp(-abs(bd)*38.)*3.2+exp(-max(bd,0.)*9.)*.35)*frame*step(.001,burn)*step(-.02,bd);
  float ka=shape*(kept+inside);vec3 deep=gold*.045*(1.-frame)*sink*(1.-burn)*exp(-dot(cu-vec2(.4,.4),cu-vec2(.4,.4))*4.);a=vec4((k*cexp*inside+k*cexp*kept+fire_*kept+deep)*shape,0.)+vec4(a.rgb*(1.-ka),ka+a.a*(1.-ka));}
 // the light behind her
 float cut=cutAt(qq,0.)*step(q0.x,1.)*step(0.,q0.y);float halo=cutAt(q,5.2)*.6+cutAt(q,6.6)*.8;a.rgb+=gold*aura*halo*(.55+.6*fbm(P*4.+vec2(0.,-ph*40.)))*(1.-cut*shown)*smoothstep(-.30,.12,ft)*(1.-ew*smoothstep(.1,-.1,q0.x))*smoothstep(-.44,-.22,q.x)*smoothstep(1.16,.94,q.x);
 // Seris
 float onArt=shape*(1.-frame)*step(.0005,1.-sink)*(1.-shown);float lead=fadeL>0.?ew:0.,fa=cut*shown*mix(1.,smoothstep(-.19,-.02,qq.x),lead);vec3 fc=her*expo*mix(1.,mix(.10,1.,smoothstep(-.17,.10,q0.x))*smoothstep(0.,.10,1.-q0.y),lead);fc+=fc*gold*aura*.5+fc*gold*lip*5.+gold*lip*.35;
 a=vec4(fc*fa+a.rgb*(1.-fa),fa+a.a*(1.-fa));a.rgb+=gold*lip*.06*(1.-fa)*shape;
 o=a*em;}`);
// Glowing points: x,y,z (clip space after M), size, colour.
const pts=prog(`in vec4 a;in vec4 b;out vec4 c;uniform mat4 M;uniform float H,flat_;void main(){vec4 q=flat_>.5?vec4(a.x*2.-1.,1.-a.y*2.,0.,1.):M*vec4(a.xyz,1.);gl_Position=q;gl_PointSize=min(300.,a.w*H/q.w);c=vec4(max(b.rgb,0.),b.a);}`,`in vec4 c;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float g=mix(exp(-r*5.5)-.004,smoothstep(1.,.55,r)*.35,c.a);o=vec4(c.rgb*max(g,0.),0.);}`);
const pb=gl.createBuffer();
const points=(M,arr,flat=0)=>{if(!arr.length)return;pts.set({M,H,flat_:flat});gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,arr.length/8);gl.disable(gl.BLEND)};
const fbo=(w,h)=>{const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);return{f,tex,w,h}};
const to=b=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b?b.f:null);gl.viewport(0,0,b?b.w:W,b?b.h:H)};
const scene=fbo(W,H),acc=fbo(W,H),rays=fbo(W>>1,H>>1),mips=[];for(let i=1;i<=7;i++)mips.push(fbo(Math.max(2,W>>i),Math.max(2,H>>i)));
const down=prog(FS,`in vec2 v;out vec4 o;uniform sampler2D T;uniform vec2 px;uniform float first;vec3 s(vec2 d){return min(texture(T,v+d*px).rgb,vec3(9.));}void main(){vec3 c=s(vec2(0))*.25+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625;if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.45,1.5,l);}o=vec4(c,1);}`);
const up=prog(FS,`in vec2 v;out vec4 o;uniform sampler2D T;uniform vec2 px;uniform float k;vec3 s(vec2 d){return texture(T,v+d*px).rgb;}void main(){o=vec4((s(vec2(0))*4.+(s(vec2(1,0))+s(vec2(-1,0))+s(vec2(0,1))+s(vec2(0,-1)))*2.+s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)))/16.*k,1);}`);
const ray=prog(FS,`in vec2 v;out vec4 o;uniform sampler2D T;uniform vec2 at;void main(){vec3 c=vec3(0);float w=1.;vec2 d=(at-v)/40.;vec2 q=v;for(int i=0;i<40;i++){vec3 s=min(texture(T,q).rgb,vec3(6.));float l=dot(s,vec3(.33));c+=s*smoothstep(.35,1.4,l)*w;w*=.955;q+=d;}o=vec4(c/18.,1);}`);
const copy=prog(FS,`in vec2 v;out vec4 o;uniform sampler2D T;uniform float k;void main(){o=vec4(texture(T,v).rgb*k,1);}`);
const fin=prog(FS,NOISE+`in vec2 v;out vec4 o;uniform sampler2D T,B,R;uniform float t,bloom,rayk,expo,vig,flash,grain,ar,left,ca,zoom;uniform vec2 at;uniform vec3 tint,flashc;
void main(){vec2 d=v-.5;float r=dot(d*vec2(min(ar,1.6),1.),d*vec2(min(ar,1.6),1.));vec2 fr=d*r*.0035*ca;vec3 c=vec3(0.);if(zoom>.0005){for(int i=0;i<14;i++){vec2 q=v+(at-v)*zoom*(float(i)/13.);c+=vec3(texture(T,q+fr).r,texture(T,q).g,texture(T,q-fr).b);}c/=14.;}else c=vec3(texture(T,v+fr).r,texture(T,v).g,texture(T,v-fr).b);c+=texture(B,v).rgb*bloom+texture(R,v).rgb*rayk*vec3(1.,.8,.5);
 c*=expo*tint;c*=mix(1.,smoothstep(1.25,.10,r),vig*.72);c=c*(1.+flash*2.4)+flashc*flash*.28;c*=1.-left*(1.-smoothstep(.22,.66,v.x))*.86;
 c=c/(1.+max(vec3(0.),c-.55)*.62);c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.16);c+=(h(v*vec2(1913.,1079.)+fract(t*7.13)*91.)-.5)*grain;o=vec4(c,1);}`);
const T=(b,unit=0)=>({tex:b.tex,unit});
return{W,H,gl,plate,art,card,miasma,halo,shaft,pinion,shade,idol,points,drawQuad,
 tex(img){const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,12);return{tex,w:img.width,h:img.height}},
 free(x){gl.deleteTexture(x.tex)},
 sub(i,n,f){to(scene);gl.clearColor(.0035,.0045,.008,1);gl.clear(gl.COLOR_BUFFER_BIT);f();to(acc);if(!i){gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)}gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);copy.set({T:T(scene),k:1/n});drawQuad();gl.disable(gl.BLEND)},
 blendQuad(){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);drawQuad();gl.disable(gl.BLEND)},
 gridQuad(){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.bindBuffer(gl.ARRAY_BUFFER,grid);gl.enableVertexAttribArray(0);gl.disableVertexAttribArray(1);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,GN);gl.disable(gl.BLEND)},
 addQuad(){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);drawQuad();gl.disable(gl.BLEND)},
 finish(o){let s=acc;mips.forEach((m,i)=>{to(m);down.set({T:T(s),px:[1/s.w,1/s.h],first:i?0:1});drawQuad();s=m});for(let i=mips.length-2;i>=0;i--){to(mips[i]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);up.set({T:T(mips[i+1]),px:[1/mips[i+1].w,1/mips[i+1].h],k:.86});drawQuad();gl.disable(gl.BLEND)}
  to(rays);ray.set({T:T(mips[0]),at:o.ray??[.5,.5]});drawQuad();to(null);fin.set({T:T(acc),B:T(mips[0],1),R:T(rays,2),bloom:.2,rayk:0,expo:1,vig:1,flash:0,flashc:[1,.62,.24],tint:[1,1,1],grain:.011,ar:W/H,left:0,ca:1,zoom:0,at:[.5,.5],t:0,...o,ray:undefined});drawQuad()}}}
// --- maths
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));export const lerp=(a,b,k)=>Array.isArray(a)?a.map((x,i)=>x+(b[i]-x)*k):a+(b-a)*k;
export const ss=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};export const eo=x=>1-(1-clamp(x))**3;export const eio=x=>{x=clamp(x);return x<.5?4*x**3:1-(2-2*x)**3/2};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)};
export const mul=(a,b)=>{const o=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
/** A camera looking at board point x,y (in board heights, from its top left) from `dist`, tipped back by `tilt`, swung by `yaw`, rolled. Degrees. */
export function camera({x,y,dist,tilt=0,yaw=0,roll=0,fov=32,shift=[0,0]},ar){const D=Math.PI/180,tx=x-.88889,ty=.5-y,T=tilt*D,Y=yaw*D;const at=[tx,ty,0],eye=[tx+dist*Math.sin(Y)*Math.cos(T),ty-dist*Math.sin(T),dist*Math.cos(Y)*Math.cos(T)];const f=norm(sub(at,eye)),r=norm(cross(f,[0,1,0])),u0=cross(r,f),c=Math.cos(roll*D),s=Math.sin(roll*D),rr=r.map((v,i)=>v*c+u0[i]*s),u=u0.map((v,i)=>v*c-r[i]*s);
 const V=[rr[0],u[0],-f[0],0,rr[1],u[1],-f[1],0,rr[2],u[2],-f[2],0,-dot(rr,eye),-dot(u,eye),dot(f,eye),1],g=1/Math.tan(fov*D/2),n=.02,F=40;const P=[g/ar,0,0,0,0,g,0,0,shift[0],shift[1],(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0];return mul(P,V)}
export const project=(M,x,y,z=0)=>{const p=[x-.88889,.5-y,z,1],o=[0,1,2,3].map(r=>M[r]*p[0]+M[4+r]*p[1]+M[8+r]*p[2]+M[12+r]);return[o[0]/o[3]*.5+.5,o[1]/o[3]*.5+.5,o[3]]};
export const rnd=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v)};

/** Where a card is: its centre on the board, height, pitch, roll and turn (degrees), and scale. */
export function pose({x,y,z=0,rx=0,ry=0,rz=0,k=1,w=.12667,h=.17735}){const D=Math.PI/180,[a,b,c]=[rx*D,ry*D,rz*D],m=(...v)=>v;const X=m(1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1),Y=m(Math.cos(b),0,-Math.sin(b),0,0,1,0,0,Math.sin(b),0,Math.cos(b),0,0,0,0,1),Z=m(Math.cos(c),Math.sin(c),0,0,-Math.sin(c),Math.cos(c),0,0,0,0,1,0,x-.88889,.5-y,z+.001,1),S=m(w*k,0,0,0,0,h*k,0,0,0,0,1,0,0,0,0,1);return mul(mul(mul(Z,X),Y),S)}
/** A value passing through [time, value] points, easing at each. */
export function keys(t,P,ease=x=>x*x*(3-2*x)){if(t<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(t<P[i][0])return lerp(P[i-1][1],P[i][1],(P[i][2]??ease)((t-P[i-1][0])/(P[i][0]-P[i-1][0])));return P.at(-1)[1]}
