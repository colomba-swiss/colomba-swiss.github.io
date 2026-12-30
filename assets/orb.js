var u={aHi:"#BFE3A6",a:"#4E7F5A",aLo:"#162820",bHi:"#F0AC7C",b:"#D4622C",bLo:"#35140A",gold:"#FFCE96",light:"#FFF6E6"},Z=Object.keys(u),P={aHi:"--orb-a-hi",a:"--orb-a",aLo:"--orb-a-lo",bHi:"--orb-b-hi",b:"--orb-b",bLo:"--orb-b-lo",gold:"--orb-gold",light:"--orb-light"},D=40,ae=960,oe=420,J=[{max:ae,fine:2},{max:480,fine:1},{max:200,fine:1}],ne=600,ie=48,se=6,y=20,le=[4e3,3e4],W=[6e4,3e5,12e5],E=Math.PI*2,ce="attribute vec2 p;varying vec2 v;uniform float K;void main(){v=p*K;gl_Position=vec4(p,0.,1.);}",de=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform vec4 A,S;
uniform vec3 T,B,C[8];

const vec3 L=vec3(-.50,.66,.56);

mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 sway(float a,vec3 o,float w){return o+w*sin(a+o);}

float ember,leaf,reach,fine,micro,stir;   // which colour the core has, how far the body has changed, how much thread the size can carry
vec3 core,hot;                 // where the core is, the light it throws

// One layer of silk: a sphere of cloth inside the glass, folded by sines of its own neighbours. Between the folds it is
// almost clear, so the eye falls through to what lies behind. rgb is already multiplied by a.
vec4 silk(vec3 q,mat2 lay,vec3 o1,vec3 o2,float flow,float run,float near){
  vec3 u=q; u.xy=lay*u.xy; u.xy+=1.1*vec2(-u.y,u.x)*(dot(q.xy,q.xy)-.30);
  u+=.38*sin(u.yzx*1.9+o1);
  u+=.17*sin(u.zxy*4.1+o2);
  float ph=u.x*3.8+u.y*5.4+u.z*2.+flow;
  ph+=.55*sin(ph);                                  // steep on one side, long on the other, like cloth
  float w=.5+.5*sin(ph),crest=w*w*w; crest*=crest;
  float th=.5+.5*sin(ph*7.+4.*u.z+2.2*sin(u.y*4.+u.x*3.)+run); th*=th; th*=th*th;
  float thread=th*fine*w*(.62+.38*sin(u.z*5.-u.y*4.+u.x*2.))*(1.-.45*stir);
  // Up close: hair-fine filaments that run with the folds, and a weave across them. Only where the screen can show it.
  float hair=0.,weave=0.;
  if(micro>0.){
    float f1=.5+.5*sin(ph*23.+7.*u.z+1.9*sin(u.x*9.-u.y*7.)+run*.7); f1*=f1; f1*=f1; f1*=f1;
    float f2=.5+.5*sin(ph*41.-11.*u.y+2.4*sin(u.z*13.+u.x*5.)-run*.5); f2*=f2; f2*=f2; f2*=f2;
    hair=micro*(f1*.70+f2*.46)*(.25+.75*w)*(1.-.35*stir);
    weave=micro*(sin(u.x*64.+u.y*38.)*sin(u.y*61.-u.z*44.))*w*.10;
  }

  vec3 e=q-core; float far=dot(e,e);
  float who=smoothstep(-.17,.17,reach-.80*sqrt(far)+.30*(w-.5));
  // Thinking: the core runs out into the cloth, every other fold takes its colour.
  who=mix(who,smoothstep(-.70,1.05,sin(ph*1.25+2.*q.z+.8*sin(u.x*3.)+.5*run)),stir*.86);
  vec3 hi=mix(C[0],C[3],who),mid=mix(C[1],C[4]*.55,who),lo=mix(C[2],C[5],who);
  float lit=clamp(.34+.72*dot(q,L),0.,1.);
  vec3 col=lo*(.55+.5*lit)+mid*w*(.20+.95*lit)*.85;
  col*=1.+weave+hair*.34;
  col+=hi*(crest*.60+thread*.62+hair*.40)*lit*lit*near;
  col+=hot*exp(-far*5.2)*(.03+.50*w*w+.7*thread+.55*hair);   // the core lights the nearest folds from inside
  float a=.20+.72*w*sqrt(w);
  return vec4(col*a,a);
}

void main(){
  float px=A.w/T.z;
  vec2 p=v/T.z;
  float r=length(p);
  float edge=clamp((1.-r)/px+.5,0.,1.);
  if(edge<=0.){gl_FragColor=vec4(0.);return;}
  p/=max(1.,r*1.0005);
  r=min(r,1.);
  float z=sqrt(max(0.,1.-dot(p,p)));
  vec3 n=vec3(p,z);
  float mixv=S.x,think=S.z,mute=S.w;
  float glow=T.y*S.y,open=T.x*S.y;                  // her voice, the owner's voice

  ember=1.-smoothstep(.22,.74,mixv); leaf=smoothstep(.44,1.,mixv); reach=mixv*1.82-.46;
  fine=1.-smoothstep(.014,.044,px); micro=1.-smoothstep(.0045,.013,px); stir=think;

  // Into the glass: the view bends at the surface, so the inside is squeezed and shifted towards the rim.
  vec3 d=refract(vec3(0.,0.,-1.),n,.70);
  float b=-dot(n,d);                                // half way through
  float m2=1.-b*b;                                  // squared distance of the ray from the middle

  // The core: a small ember that drifts on a tilted ellipse.
  core=vec3(.13+.10*cos(A.x),-.17+.06*sin(A.x),-.04+.16*sin(A.x));
  float power=(.50+.30*T.y+.20*glow+.50*open)*(1.-.85*mute)*(1.-.74*think);
  float size=(.74+.24*T.y+.40*glow+.10*open)*(1.+.45*think);
  vec3 body=C[4]*ember+mix(C[1]*1.9,C[0],.30)*leaf;
  hot=body*power*1.5*(1.-.45*T.x)*(1.-.4*think);

  vec3 a1=sway(A.y,vec3(.8,2.9,5.0),.34),a2=sway(A.y*2.,vec3(5.7,2.1,4.3),.30);
  vec3 b1=sway(A.z,vec3(2.2,.4,3.6),.34),b2=sway(A.z*2.,vec3(1.1,4.7,2.6),.30);
  mat2 la=turn(-.9+.16*sin(A.x)),lb=turn(-1.5+.2*sin(A.z));

  vec3 sum=vec3(0.); float tr=1.; vec4 s;
  float t1=sqrt(.7396-min(m2,.73)),t2=sqrt(max(.30-m2,0.)),in2=smoothstep(.0,.29,.30-m2);
  // In front: a wide cloth just under the glass, a second one close to the core.
  s=silk(n+d*(b-t1),la,a1,a2,-1.1+.55*sin(A.x),-3.*A.x,1.);
  float shell=1.-smoothstep(.80,.985,r); s*=.35+.65*shell;
  sum+=s.rgb; tr*=1.-s.a*.80;
  s=silk(n+d*(b-t2),lb,b1,b2,1.9+.6*sin(A.y),2.*A.x,.72)*in2;
  sum+=tr*s.rgb; tr*=1.-s.a*.62;

  // The core itself, seen along the bent ray: gold in the middle, brick around it, then dark.
  vec3 k=n+d*dot(core-n,d)-core;
  k+=.07*sin(k.yzx*6.+a1);
  float q2=dot(k,k)/(size*size);
  vec3 fire=mix(C[6],C[4],.34+.12*T.y)*exp(-q2*70.)*2.5*ember+C[0]*exp(-q2*60.)*leaf*1.1;
  vec3 deep=mix(body,body*body/(max(body.r,max(body.g,body.b))+.02),.42)*.9;   // the same colour, burnt down
  fire+=mix(body,deep,.5)*exp(-q2*17.)*1.5+deep*exp(-q2*6.5)*.42;
  fire*=power; fire/=1.+.27*max(fire.r,max(fire.g,fire.b));   // the ceiling keeps the hue: amber, never white
  sum+=(.35+.65*tr)*fire*1.25;
  tr*=1.-.75*exp(-q2*12.);

  // Dust in the glass: a few specks at two depths that catch the light of the core and drift with the cloth.
  if(micro>0.)for(int i=0;i<2;i++){
    vec3 m=n+d*(i==0?b*.55:b*1.05); m.xy=turn(.35*sin(A.x+float(i)*2.)+float(i))*m.xy; m*=i==0?9.:13.;
    vec3 id=floor(m),h=fract(sin(vec3(dot(id,vec3(127.1,311.7,74.7)),dot(id,vec3(269.5,183.3,246.1)),dot(id,vec3(113.5,271.9,124.6))))*43758.5453);
    float s1=length((fract(m)-.5-(h-.5)*.55))/(i==0?.075:.09);
    float on=step(.80,h.x)*(.55+.45*sin(A.x*3.+h.y*40.));
    sum+=micro*tr*on*exp(-s1*s1)*mix(C[7],body*1.6,.45)*1.25*exp(-dot(k,k)*4.5);
  }

  // Behind it: the far side of both cloths, darker and slower.
  s=silk(n+d*(b+t2),la,b1,a2,.6+.6*sin(A.z),A.x,.40)*in2;
  sum+=tr*s.rgb*.75; tr*=1.-s.a*.6;
  s=silk(n+d*(b+t1),lb,a1,b2,2.4+.6*sin(A.z+2.),-A.x,.30);
  sum+=tr*s.rgb*.60; tr*=1.-s.a*.6;
  float whoB=smoothstep(-.17,.17,reach-.80);
  vec3 lo=mix(C[2],C[5],whoB),hi=mix(C[0],C[3],whoB),mid=mix(C[1],C[4]*.55,whoB);
  sum+=tr*(lo*1.1+mid*.05);
  // Light of the core hanging in the glass.
  sum+=deep*power*exp(-dot(k,k)*3.2)*.040;

  // Glass. A dark band under the outline, a hair of light on it, a warm crescent below when the core burns.
  vec2 dir=normalize(vec3(p,.0001)).xy;
  float under=(r-.93)/.055;
  sum*=1.-.34*exp(-under*under);
  float low=smoothstep(.25,1.,dot(dir,normalize(vec2(.42,-.91))));
  float d1=(r-.865)/(r<.865?.10:.045);
  sum+=(deep*power*.34+hi*.035)*exp(-d1*d1)*low*low;
  float w3=max(.024,px*1.2),d3=(r-1.+w3*.8)/w3;
  sum+=mix(hi,C[7],.4)*exp(-d3*d3)*(.015+.13*smoothstep(-.1,1.,dot(dir,vec2(-.45,.89)))+.05*low);

  // Up close the rim is real glass: a second, hair-thin line inside the first and a trace of colour where it bends.
  float d4=(r-.962)/.0065;
  sum+=micro*mix(hi,C[7],.55)*exp(-d4*d4)*(.05+.20*smoothstep(.2,1.,dot(dir,vec2(-.45,.89)))+.10*low);
  sum+=micro*vec3(.055,.015,-.01)*smoothstep(.93,.985,r)*(1.-smoothstep(.985,1.,r))*low;

  // The window: a soft pane bent by the curve, bright at its top, and its weak echo opposite.
  float g1=dot(dir,vec2(-.55,.835)),g2=dot(dir,vec2(.60,-.80));
  float pane=smoothstep(.84,1.,g1)*smoothstep(.50,.90,r)*(1.-smoothstep(.87,.94,r));
  float echo=smoothstep(.90,.99,g2)*smoothstep(.70,.88,r)*(1.-smoothstep(.88,.92,r));
  sum+=mix(C[7],hi,.35)*(pane*pane*.24+echo*.05);

  sum*=.94+.16*T.x+.55*open+.16*glow+.10*think;
  float grey=dot(sum,vec3(.2126,.7152,.0722));
  sum=max(mix(sum,vec3(grey),mix(-.16,.40,mute)),0.)*(1.-.15*mute);

  // Soft shoulder, screen values, grain (an even lattice stepped by irrational numbers, fixed to the pixels).
  sum=sum*(1.+sum*.10)/(1.+sum*.38);
  vec3 o=min(pow(max(sum,0.),vec3(.4545)),1.);
  o=mix(o,o*o*(3.-2.*o),.30);
  vec2 cell=floor(gl_FragCoord.xy);
  float grain=fract(cell.x*.7548777+cell.y*.5698403+.37*sin(cell.x*2.3999632+cell.y*3.8832221));
  o+=(grain-.5)*(1.6/255.+.010*(1.-.75*micro));
  gl_FragColor=vec4(clamp(o,0.,1.)*edge,edge);
}
`,N=`
.horb{--orb-mix:0;--orb-lev:0;--orb-scale:1;--orb-spd:1;position:relative;display:inline-block;width:var(--orb-s);height:var(--orb-s);flex:none;border-radius:50%;vertical-align:middle;isolation:isolate;
--_ah:var(--orb-a-hi,${u.aHi});--_a:var(--orb-a,${u.a});--_al:var(--orb-a-lo,${u.aLo});--_bh:var(--orb-b-hi,${u.bHi});--_b:var(--orb-b,${u.b});--_bl:var(--orb-b-lo,${u.bLo});--_g:var(--orb-gold,${u.gold});--_w:var(--orb-light,${u.light});
--_tint:color-mix(in srgb,var(--_b) calc(var(--orb-mix)*100%),var(--_a));
box-shadow:0 0 calc(var(--orb-s)*.42) calc(var(--orb-s)*-.07) color-mix(in srgb,var(--_tint) var(--orb-glow,52%),transparent),0 calc(var(--orb-s)*.10) calc(var(--orb-s)*.22) calc(var(--orb-s)*-.07) var(--orb-shadow,rgba(4,10,7,.55))}
.horb[data-small]{box-shadow:0 0 0 1px color-mix(in srgb,var(--_w) 7%,transparent)}
.horb::before{content:"";position:absolute;inset:0;border-radius:50%;background:color-mix(in srgb,color-mix(in srgb,var(--_bl) 70%,var(--_b)) calc(var(--orb-mix)*100%),color-mix(in srgb,var(--_al) 62%,var(--_a)))}
.horb>canvas{position:absolute;display:block;opacity:0;transition:opacity .45s linear;pointer-events:none}
.horb[data-gl]>canvas{opacity:1}
.horb-b,.horb-b i{position:absolute;inset:0;border-radius:50%;pointer-events:none}
.horb-b{overflow:hidden;isolation:isolate;transform:scale(var(--orb-scale));background:var(--_al)}
.horb[data-hide]>.horb-b{visibility:hidden}
.horb-b{--_h:color-mix(in srgb,var(--_bh) calc(var(--orb-mix)*100%),var(--_ah));--_m:color-mix(in srgb,color-mix(in srgb,var(--_b) 72%,var(--_bl)) calc(var(--orb-mix)*100%),var(--_a));--_l:color-mix(in srgb,var(--_bl) calc(var(--orb-mix)*100%),var(--_al));--_c:color-mix(in srgb,color-mix(in srgb,var(--_a) 60%,var(--_ah)) calc(var(--orb-mix)*100%),color-mix(in srgb,var(--_b) 80%,var(--_g)));--_k:color-mix(in srgb,color-mix(in srgb,var(--_a) 82%,var(--_al)) calc(var(--orb-mix)*100%),color-mix(in srgb,var(--_b) 72%,var(--_bl)));--_y:color-mix(in srgb,var(--_ah) calc(var(--orb-mix)*100%),color-mix(in srgb,var(--_g) 80%,var(--_b)))}
.horb-b .ba{background:radial-gradient(34% 22% at 46% 21%,color-mix(in srgb,var(--_m) 62%,transparent),transparent 100%),radial-gradient(circle at 34% 40%,color-mix(in srgb,var(--_m) 26%,var(--_l)) 0,var(--_l) 62%)}
.horb-b svg{position:absolute;inset:0;filter:blur(calc(var(--orb-s)*.009));-webkit-mask-image:linear-gradient(90deg,#000 60%,rgba(0,0,0,.3) 100%);mask-image:linear-gradient(90deg,#000 60%,rgba(0,0,0,.3) 100%);width:100%;height:100%;fill:none;stroke-linecap:round;transform-origin:50% 45%;animation:horb-drape calc(9s/var(--orb-spd)) ease-in-out infinite alternate}
.horb-b .m{stroke:var(--_m)}.horb-b .h{stroke:color-mix(in srgb,var(--_h) 72%,var(--_m))}.horb-b .t{stroke:var(--_h)}
.horb-b .v{stroke:var(--_b);opacity:0;transition:opacity .4s}
.horb-b .co{inset:-30%;transform-origin:57% 58%;animation:horb-sway calc(12s/var(--orb-spd)) ease-in-out infinite alternate;background:radial-gradient(circle at 57.5% 58.8%,var(--_y) 0,color-mix(in srgb,var(--_y) 60%,var(--_c)) 2.5%,var(--_c) 5.5%,color-mix(in srgb,var(--_k) 88%,transparent) 10%,color-mix(in srgb,var(--_k) 46%,transparent) 16%,transparent 26%),radial-gradient(24% 11% at 60% 73.5%,color-mix(in srgb,var(--_k) 70%,transparent),transparent 100%);opacity:.88}
.horb-b .sh{background:radial-gradient(circle closest-side,transparent 76%,rgba(4,9,7,.42) 93%,rgba(4,9,7,.2) 100%),radial-gradient(40% 16% at 62% 90%,color-mix(in srgb,var(--_k) 38%,transparent),transparent 100%)}
.horb-b .cr{box-shadow:inset 0 0 0 max(.6px,calc(var(--orb-s)*.008)) color-mix(in srgb,color-mix(in srgb,var(--_w) 40%,var(--_h)) 20%,transparent)}
.horb-b .gl{background:radial-gradient(circle closest-side,transparent 52%,color-mix(in srgb,var(--_w) 46%,transparent) 87%,transparent 94%);-webkit-mask-image:conic-gradient(from 292deg,transparent 0,#000 9.5%,transparent 19%);mask-image:conic-gradient(from 292deg,transparent 0,#000 9.5%,transparent 19%)}
.horb[data-state=hoert] .horb-b{filter:brightness(calc(1.02 + .36*var(--orb-lev)))}
.horb[data-state=spricht] .co{opacity:1;scale:calc(1.34 + .42*var(--orb-lev));filter:brightness(calc(1.02 + .14*var(--orb-lev)))}
.horb[data-state=denkt] .v{opacity:1}
.horb[data-state=denkt] .co{opacity:.56}
.horb[data-state=stumm] .horb-b,.horb[data-state=fehler] .horb-b{filter:saturate(.6) brightness(.86)}
.horb[data-state=stumm] .co,.horb[data-state=fehler] .co{opacity:.26;animation-play-state:paused}
.horb[data-small] .cr{box-shadow:inset 0 0 0 max(.8px,calc(var(--orb-s)*.02)) color-mix(in srgb,var(--_h) 50%,transparent)}
.horb[data-small][data-state=hoert]::after{opacity:.75;transform:scale(1.2)}
.horb[data-small][data-state=denkt] .v{opacity:1;stroke-width:9}
.horb[data-size=xs] :is(svg,.gl,.co,.sh){display:none}
.horb[data-size=xs] .ba{background:radial-gradient(circle at 38% 32%,var(--_h),var(--_m) 52%,color-mix(in srgb,var(--_m) 55%,var(--_l)) 100%)}
.horb[data-size=xs][data-state=denkt] .ba{background:radial-gradient(circle at 38% 32%,var(--_c),var(--_k) 78%)}
.horb[data-size=xs][data-state=spricht] .ba{background:radial-gradient(circle at 42% 38%,var(--_y),var(--_c) 90%);filter:brightness(calc(1.05 + .25*var(--orb-lev)))}
.horb[data-size=xs][data-state=stumm] .ba,.horb[data-size=xs][data-state=fehler] .ba{filter:saturate(.12) brightness(.8)}
.horb[data-size=xs] *{animation:none}
.horb::after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 1px color-mix(in srgb,var(--_tint) 45%,var(--_ah));opacity:0;pointer-events:none}
.horb[data-state=hoert]:not([data-small])::after{animation:horb-ring 3.6s cubic-bezier(.2,.55,.35,1) infinite}
.horb[data-off] *,.horb[data-off]::after{animation-play-state:paused!important}
.horb[data-still] *,.horb[data-still]::after{animation:none!important}
.horb[data-still][data-state=hoert]:not([data-small])::after{opacity:.55;inset:-6%}
@keyframes horb-ring{0%{transform:scale(1);opacity:0}12%{opacity:.7}100%{transform:scale(1.26);opacity:0}}
@keyframes horb-sway{from{transform:rotate(-9deg) translate(2%,1%)}to{transform:rotate(13deg) translate(-3%,-1%)}}
@keyframes horb-drape{from{transform:rotate(-2deg)}to{transform:rotate(4deg) translateY(1.5%)}}
`,T="M4 42C10 51 17 54 25 52C35 48 35 36 46 31C58 27 76 28 94 46",U="M9 79C25 90 45 88 62 83C74 80 82 76 90 69",b=(e,o,t,r)=>`<path class="${e}" d="${o}" stroke-width="${t}" stroke-opacity="${r}"/>`,he='<svg viewBox="0 0 100 100">'+b("m",T,24,.22)+b("m",T,19,.4)+b("h",T,14.5,.4)+b("h",T,11,.5)+b("m",U,7,.2)+b("m",U,4,.4)+'<g class="v">'+["M2 40C8 54 16 63 30 61C46 58 44 43 58 37.5C72 33 84 42 98 56","M5 71C22 84 44 83 62 78C76 74 86 66 95 60"].map(e=>b("v0",e,8,.25)+b("v0",e,4.5,.75)).join("")+"</g>"+b("t","M3 44C9 53 17 57 25 56C36 53 37 40 47 34C58 29 74 28 95 47",1.3,.85)+b("t","M8 36C12 44 20 47 27 40C33 29 44 26 55 26C70 27 80 31 90 42",1,.6)+b("t","M5 51C14 61 26 64 34 60C44 54 44 42 56 35C68 31 80 35 93 46",.7,.45)+b("t","M10 80C25 90 45 88 62 83",.7,.4)+"</svg>",K=!1;function me(){if(!K){K=!0;try{let e=new CSSStyleSheet;e.replaceSync(N),document.adoptedStyleSheets=[...document.adoptedStyleSheets,e]}catch{let e=document.createElement("style");e.textContent=N,document.head.appendChild(e)}}}var _=null,j=new Map;function be(e,o){let t=e||o,r=j.get(t);if(!r){if(_??=Object.assign(document.createElement("canvas"),{width:1,height:1}).getContext("2d",{willReadFrequently:!0}),!_)return[.1,.2,.1];_.fillStyle=o,_.fillStyle=t,_.fillRect(0,0,1,1),r=Array.from(_.getImageData(0,0,1,1).data.slice(0,3),s=>Math.pow(s/255,2.2)),j.set(t,r)}return r}var g=null,M=!1;function X(e){let o=e.createProgram();if(!o)return null;for(let[r,s]of[[e.VERTEX_SHADER,ce],[e.FRAGMENT_SHADER,de]]){let a=e.createShader(r);if(!a)return null;e.shaderSource(a,s),e.compileShader(a),e.attachShader(o,a)}if(e.bindAttribLocation(o,0,"p"),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return null;e.useProgram(o),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.disable(e.BLEND);let t=r=>e.getUniformLocation(o,r);return{K:t("K"),A:t("A"),S:t("S"),T:t("T"),B:t("B"),C:t("C")}}function fe(e){if(g||M&&!e)return g;let o=document.createElement("canvas");o.width=o.height=2;let t=o.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"low-power",failIfMajorPerformanceCaveat:!e}),r=t&&!e&&t.getExtension("WEBGL_debug_renderer_info"),s=r&&/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(t.getParameter(r.UNMASKED_RENDERER_WEBGL))),a=t&&!s&&X(t);return!t||!a?(M=!0,null):(o.addEventListener("webglcontextlost",d=>{d.preventDefault(),g=null,M=!0,h.forEach(v)}),o.addEventListener("webglcontextrestored",()=>{let d=X(t);d&&(g={canvas:o,gl:t,u:d},M=!1,x=y,h.forEach(v))}),x=y,g={canvas:o,gl:t,u:a})}var h=new Set,Q=new WeakMap,A=e=>e>0?e<1?e:1:0,q=e=>e==="stumm"||e==="fehler",H=e=>[+(e==="hoert"),+(e==="denkt"),+(e==="spricht"),+q(e)],F=typeof matchMedia=="function"?matchMedia("(prefers-reduced-motion: reduce)"):null,z=!1,ue=0,V=0,I=0,O=0;function v(e){let o=!!F?.matches;e.root.toggleAttribute("data-still",o),e.root.toggleAttribute("data-small",e.size<=D),e.root.dataset.size=e.size<30?"xs":"s";let r=(e.mode==="shader"||e.mode==="auto"&&e.size>D&&!o&&!z)&&(e.seen||e.gl)&&!!fe(e.mode==="shader");r!==e.gl&&(e.gl=r,r&&!e.view&&(e.view=document.createElement("canvas"),e.ctx=e.view.getContext("2d"),e.root.appendChild(e.view)),r||(e.root.removeAttribute("data-gl"),e.root.removeAttribute("data-hide"))),r&&ee(e),$(e),o&&ve(e),e.dirty=!0,te(e),C()}function pe(e){let o=1;try{let r=window.frameElement;r&&r.offsetWidth&&(o=r.getBoundingClientRect().width/r.offsetWidth)}catch{}let t=e.currentCSSZoom||1;return Math.max(1,(window.devicePixelRatio||1)*o*t)}function ee(e){if(!e.view)return;let o=J[O],t=Math.round(Math.min(e.size*pe(e.root),o.max));e.ss=t<=oe?o.fine:1,e.pad=Math.ceil(t*.03)+2;let r=t+2*e.pad;r!==e.px&&(e.view.width=e.view.height=e.px=r);let s=e.size/t;e.view.style.cssText=`width:${r*s}px;height:${r*s}px;left:${-e.pad*s}px;top:${-e.pad*s}px`}function $(e){let o=getComputedStyle(e.root);Z.forEach((t,r)=>e.colors.set(be(o.getPropertyValue(P[t]).trim(),u[t]),r*3)),e.dirty=!0}function ve(e){e.mix=e.mixFrom=e.mixTo,e.mixT=1,e.w=H(e.state),e.level=0}function te(e){let o=1+.05*e.w[2]*e.level,t=`${e.mix.toFixed(3)} ${e.gl?0:e.level.toFixed(2)} ${e.gl?1:o.toFixed(4)}`;if(t===e.shown)return;e.shown=t;let[r,s,a]=t.split(" ");e.root.style.setProperty("--orb-mix",r),e.root.style.setProperty("--orb-lev",s),e.root.style.setProperty("--orb-scale",a)}function ge(e,o,t){let r=!1;if(e.mixT<1){e.mixT=Math.min(1,e.mixT+t/ne);let n=e.mixT;e.mix=e.mixFrom+(e.mixTo-e.mixFrom)*n*(.5+n*(1.5-n)),r=!0}let s=H(e.state),a=1-Math.exp(-t/170);for(let n=0;n<4;n++){let p=s[n]-e.w[n];Math.abs(p)<.004?e.w[n]=s[n]:(e.w[n]+=p*a,r=!0)}let d=e.state==="hoert"||e.state==="spricht",i=0;if(d)if(e.want===null){let n=o/1e3;i=e.state==="spricht"?A(.42+.3*Math.sin(n*7.1)*Math.sin(n*1.9+1)+.22*Math.sin(n*4.3)):0}else i=e.pushed&&o-e.pushed>250?0:A(e.want);e.level+=(i-e.level)*(1-Math.exp(-t/(i>e.level?55:190))),e.level<.002&&!i&&(e.level=0);let l=e.bandsIn;for(let n=0;n<3;n++){let p=i*.7;if(l&&l.length&&d){let L=Math.floor(l.length*n/3),G=Math.max(L+1,Math.floor(l.length*(n+1)/3));p=0;for(let R=L;R<G;R++)p+=A(l[R])/(G-L)}e.bands[n]+=(p-e.bands[n])*(1-Math.exp(-t/90))}let m=q(e.state)?0:e.state==="denkt"?3:e.state==="spricht"?1.6+1.4*e.level:1;e.spd+=(m-e.spd)*(1-Math.exp(-t/260)),q(e.state)&&e.spd<.01&&(e.spd=0);let c=t*e.spd/24e3*E;return e.angle[0]=(e.angle[0]+c)%E,e.angle[1]=(e.angle[1]+c*.71)%E,e.angle[2]=(e.angle[2]+c*.46)%E,r||d&&(i>0||e.level>0||e.want!==null)?60:e.gl&&e.spd>0?30:0}var w=0,k=0,S=0,x=y;function C(){if(!(w||document.hidden||F?.matches&&!xe())){for(let e of h)if(e.seen){k=0,w=requestAnimationFrame(re);return}}}var xe=()=>{for(let e of h)if(e.mode==="shader")return!0;return!1};function re(e){w=0;let o=k?Math.min(e-k,100):16;x>0?x--:k&&g&&(S=e-k>ie?S+1:0,S>=se&&we()),k=e;let t=0,r=[];for(let s of h){if(!s.seen)continue;let a=ge(s,e,o);te(s),t=Math.max(t,a),s.gl&&(s.dirty||a===60||a&&e-s.drawn>=1e3/30-5)&&r.push(s)}r.length&&ye(r,e),t&&!document.hidden&&(w=requestAnimationFrame(re))}function we(){if(S=0,O<J.length-1){O++,x=y,h.forEach(v),!I&&V<W.length&&(I=window.setTimeout(()=>{I=0,z||(O=0,S=0,x=y,h.forEach(v))},W[V++]));return}z=!0,h.forEach(v);let e=le[ue++];e&&setTimeout(()=>{z=!1,x=y,h.forEach(v)},e)}var f=e=>e.px*e.ss;function ye(e,o){if(!g)return;let{canvas:t,gl:r,u:s}=g,a=0;for(;a<e.length;){let d=0,i=0,l=a;for(;l<e.length&&(l===a||d+f(e[l])<=2200);)d+=f(e[l]),i=Math.max(i,f(e[l])),l++;(t.width<d||t.height<i)&&(t.width=Math.max(t.width,d),t.height=Math.max(t.height,i));for(let m=a,c=0;m<l;c+=f(e[m]),m++){let n=e[m],p=n.px/(n.px-2*n.pad);r.viewport(c,0,f(n),f(n)),r.uniform1f(s.K,p),r.uniform4f(s.A,n.angle[0],n.angle[1],n.angle[2],2*p/f(n)),r.uniform4f(s.S,n.mix,n.level,n.w[1],n.w[3]),r.uniform3f(s.T,n.w[0],n.w[2],1+.05*n.w[2]*n.level),r.uniform3f(s.B,n.bands[0],n.bands[1],n.bands[2]),r.uniform3fv(s.C,n.colors),r.drawArrays(r.TRIANGLES,0,3)}for(let m=0;a<l;m+=f(e[a]),a++){let c=e[a];c.ctx&&(c.ctx.globalCompositeOperation="copy",c.ctx.drawImage(t,m,t.height-f(c),f(c),f(c),0,0,c.px,c.px),c.drawn=o,c.dirty=!1,c.root.hasAttribute("data-gl")||(c.root.setAttribute("data-gl",""),setTimeout(()=>c.root.toggleAttribute("data-hide",c.gl),500)))}}}var B=null,Y=!1;function _e(){Y||(Y=!0,B=new IntersectionObserver(e=>{for(let o of e){let t=Q.get(o.target);t&&(t.seen=o.isIntersecting,t.root.toggleAttribute("data-off",!t.seen),t.seen&&v(t))}}),document.addEventListener("visibilitychange",()=>{document.hidden?(cancelAnimationFrame(w),w=0):(x=y,C())}),F?.addEventListener("change",()=>h.forEach(v)),window.addEventListener("resize",()=>h.forEach(e=>e.gl&&(ee(e),e.dirty=!0,C()))),new MutationObserver(()=>h.forEach(e=>{$(e),C()})).observe(document.documentElement,{attributes:!0,attributeFilter:["class","style","data-theme"]}))}function ke(e,o={}){me(),_e();let t=document.createElement("span");t.className="horb",t.setAttribute("aria-hidden","true");let r=document.createElement("span");r.className="horb-b";let s=i=>i.split(" ").map(l=>`<i class="${l}"></i>`).join("");r.innerHTML=s("ba co")+he+s("sh cr gl"),t.appendChild(r);let a={root:t,view:null,ctx:null,size:60,state:"ruhe",mode:"auto",colors:new Float32Array(24),mix:o.mix??0,mixFrom:0,mixTo:o.mix??0,mixT:1,want:null,level:0,bandsIn:null,bands:[0,0,0],pushed:0,w:H(o.state??"ruhe"),angle:[-.5,.8,.4],spd:1,px:0,pad:0,ss:1,gl:!1,seen:!1,drawn:0,dirty:!0,shown:""};h.add(a),Q.set(t,a);let d=i=>{if(i.size!==void 0&&(a.size=i.size,t.style.setProperty("--orb-s",`${i.size}px`)),i.state!==void 0&&(a.state=i.state,t.dataset.state=i.state),i.mix!==void 0&&A(i.mix)!==a.mixTo&&(a.mixFrom=a.mix,a.mixTo=A(i.mix),a.mixT=0),i.level!==void 0&&(a.want=i.level,a.pushed=0),i.bands!==void 0&&(a.bandsIn=i.bands&&Float32Array.from(i.bands)),i.renderer!==void 0&&(a.mode=i.renderer),i.colors!==void 0)for(let l of Z){let m=i.colors?.[l];m?t.style.setProperty(P[l],m):t.style.removeProperty(P[l])}i.size!==void 0||i.state!==void 0||i.renderer!==void 0||i.colors!==void 0||F?.matches?v(a):C()};return d({size:60,state:"ruhe",...o}),e.appendChild(t),$(a),B?.observe(t),{set:d,push(i){if(a.state==="hoert"||a.state==="spricht"){let l=i.speaking?"spricht":"hoert";l!==a.state&&d({state:l})}a.want=i.amp,a.pushed=performance.now(),(!a.bandsIn||a.bandsIn.length!==i.bands.length)&&(a.bandsIn=new Float32Array(i.bands.length)),a.bandsIn.set(i.bands),C()},destroy(){B?.unobserve(t),h.delete(a),t.remove(),h.size||(cancelAnimationFrame(w),w=0)},get renderer(){return a.gl?"shader":"css"}}}export{ke as createOrb};
