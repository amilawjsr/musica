/**
 * MUSICA | Surreal scenes
 * Same contract as scenes.js: each body defines `vec3 scene(vec2 p, vec2 uv)`.
 * `W3` adds a small ray-marching kit; a scene using it supplies `map` and, for
 * places with water, `shade` (a hit surface) and `back` (everything behind).
 */

const W3 = `
float gM=0.;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float box(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+1.),f.x),f.y),f.z);}
float map(vec3 p);
float march(vec3 ro,vec3 rd,float t,float far,float k){
  for(int i=0;i<84;i++){float d=map(ro+rd*t);if(d<.0009*t+.0005)return t;t+=d*k;if(t>far)return -1.;}
  return t;}
vec3 nrm(vec3 p,float e){vec3 n=vec3(0);for(int i=0;i<4;i++){vec3 s=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);n+=s*map(p+s*e);}return normalize(n);}
float occ(vec3 p,vec3 n){float a=0.,s=1.;for(int i=1;i<4;i++){float h=float(i)*.11;a+=(h-map(p+n*h))*s;s*=.6;}return clamp(1.-1.6*a,0.,1.);}
float shad(vec3 p,vec3 l){float t=.05,r=1.;for(int i=0;i<18;i++){float h=map(p+l*t);r=min(r,9.*h/t);t+=clamp(h,.04,.5);if(r<.01||t>7.)break;}return clamp(r,0.,1.);}
/* the palette as weather: warm at the horizon, background colour overhead */
vec3 sky(float y){float h=clamp(y,0.,1.);
  vec3 a=mix(uPal[0],uPal[1],.4),b=mix(uPal[2],uBg,.2);
  vec3 c=mix(a,b,smoothstep(0.,.36,h));c=mix(c,uBg,smoothstep(.22,1.,h)*.85);
  return mix(c,mix(c,uBg,.35),uLight);}
vec3 lit(vec3 k,vec3 n,vec3 l,float s,float o){return k*(sky(n.y*.5+.35)*.62*o+(.3+.7*mix(uPal[1],vec3(1),.55))*1.05*max(dot(n,l),0.)*s+.05);}
/* a small cloaked figure, for scale */
float man(vec3 p){float y=clamp(p.y,0.,.4);return smin(length(p-vec3(0,y,0))-mix(.13,.05,y/.4),length(p-vec3(0,.5,0))-.065,.05);}
`;

const WATER = `
vec3 shade(vec3 ro,vec3 rd,float t);
vec3 back(vec3 ro,vec3 rd);
vec3 lake(vec3 ro,vec3 rd,float far,float rip){
  float tw=rd.y<-.0005?-ro.y/rd.y:1e5;
  float t=march(ro,rd,.05,min(far,tw),.85);
  if(t>0.)return shade(ro,rd,t);
  if(tw>=far*2.5)return back(ro,rd);
  vec3 q=ro+rd*tw;float f=exp(-tw*.05);
  vec2 g=vec2(noise(q.xz*vec2(2.2,5.)+uTime*.35),noise(q.xz*vec2(2.6,6.)-uTime*.3+40.))-.5;
  float r=length(q.xz-ro.xz-vec2(0,6));
  g+=.35*sin(r*7.-uTime*3.)*exp(-r*.35)*KICK;
  vec3 n=normalize(vec3(g.x*rip*f,1.,g.y*rip*f));
  vec3 e=reflect(rd,n);e.y=abs(e.y)+.002;
  float t2=march(q+vec3(0,.01,0),e,.05,far*.7,.95);
  vec3 c=t2>0.?shade(q,e,t2):back(q,e);
  return mix(c*mix(.86,.95,uLight),mix(uBg,uPal[2],.4),.12+.2*(1.-pow(1.-max(-rd.y,0.),4.)));
}`;

const G = {};

G.arches = `${W3}${WATER}
float gZ;
float arc(vec2 p,float h,float r){p.y-=h;return p.y>0.?length(p)-r:abs(p.x)-r;}
float map(vec3 p){
  float s=mix(1.9,4.4,P1),H=mix(.7,3.4,P2);
  vec3 q=p;float lane=clamp(floor(q.x/3.+.5),-3.,3.);q.x-=3.*lane;
  q.z=mod(q.z,s)-s*.5;
  float d=max(max(arc(q.xy,H,1.34),-arc(q.xy,H,.98)),abs(q.z)-mix(.12,.42,P1));
  gM=0.;
  float m=man(p-vec3(.0,.015*sin(uTime*5.),gZ+6.2));
  if(m<d){d=m;gM=1.;}
  return d;
}
vec3 back(vec3 ro,vec3 rd){
  vec3 c=sky(rd.y*1.15);
  float R=mix(.05,.34,P4)*(1.+.12*KICK),d=length(rd.xy-vec2(0,R*.75+.05));
  vec3 s=mix(uPal[1],uPal[3],smoothstep(-R,R,rd.y-R*.75))*1.25;
  c=mix(c,s,smoothstep(R+.006,R-.004,d));
  return glow(c,uPal[1],.16*exp(-max(d-R,0.)*7.)*(1.+BEAT));
}
vec3 shade(vec3 ro,vec3 rd,float t){
  vec3 q=ro+rd*t;map(q);float m=gM;vec3 n=nrm(q,.004),l=normalize(vec3(-.55,.6,-.35));
  vec3 k=m>.5?uBg*.25:mix(mix(uPal[0],uPal[2],.25),uPal[3],.25+.3*sin(floor(q.z/mix(1.9,4.4,P1))*1.9));
  vec3 c=lit(k,n,l,shad(q+n*.02,l),occ(q,n));
  c+=uPal[1]*.45*max(n.z,0.)*(.4+ENERGY)*(1.-m);
  return mix(back(ro,rd),c,exp(-max(t-3.,0.)*.055));
}
vec3 scene(vec2 p,vec2 uv){
  gZ=uFlow*.7;
  vec3 ro=vec3(.25*sin(uFlow*.12),1.05,gZ),rd=normalize(vec3(p*.72+vec2(0,.12),1.25));
  return lake(ro,rd,34.,.05+.35*P3);
}`;

G.moons = `${W3}
float dune(vec2 p){float a=noise(p*.22+uSeed)*2.;float b=abs(sin(p.x*.55+p.y*.34+2.4*noise(p*.3)));return (a+.75*(1.-b)*(1.-b))*mix(.1,1.25,P3)-.6;}
vec4 ball(int i){float f=float(i),n=floor(1.+P1*5.99);
  float a=f*2.4+uSeed;float z=5.+f*2.1;
  float R=mix(.45,1.5,P2)*(i==0?1.35:.35+.75*hash(f*3.7))*(1.+.1*spec(.04+f*.12));
  float x=i==0?0.:(1.1+.45*f)*(mod(f,2.)<.5?-1.:1.);
  return vec4(x,1.6+(i==0?.5+R*.4:2.6*hash(f*9.1)+.4)+.16*sin(uFlow*.5+a),z,f<n?R:-9.);}
float map(vec3 p){
  float d=(p.y-dune(p.xz))*.62;gM=0.;
  float m=man((p-vec3(-.35,dune(vec2(-.35,4.4)),4.4))/.8)*.8;
  if(m<d){d=m;gM=1.;}
  for(int i=0;i<6;i++){vec4 b=ball(i);if(b.w<0.)continue;float s=length(p-b.xyz)-b.w;if(s<d){d=s;gM=2.+float(i);}}
  return d;
}
vec3 env(vec3 d){vec3 c=sky(d.y*1.1);
  c=mix(c,mix(uPal[0],uPal[2],.4)*.55,smoothstep(.02,-.06,d.y));
  float s=dot(d,normalize(vec3(.5,.35,.6)));
  return glow(c,uPal[1],.9*smoothstep(.985,.99,s)+.14*pow(max(s,0.),12.));}
vec3 scene(vec2 p,vec2 uv){
  vec3 ro=vec3(.5*sin(uFlow*.1),1.15,-.6);ro.y=max(ro.y,max(dune(ro.xz),dune(ro.xz+vec2(0,1.6)))+.75);vec3 rd=normalize(vec3(p*.62+vec2(0,.24),1.3));
  float t=march(ro,rd,.05,30.,.9);
  if(t<0.)return env(rd);
  vec3 q=ro+rd*t;map(q);float m=gM;vec3 n=nrm(q,.004*max(t*.4,1.)),l=normalize(vec3(.62,.5,-.25));
  float sh=shad(q+n*.03,l);vec3 c;
  if(m>1.5){
    float b=sin(n.y*mix(9.,34.,hash(m*5.))+2.*fbm3(n.xy*3.+m)+uFlow*.2)*.5+.5;
    vec3 k=mix(pal(m*.29),pal(m*.29+.3),b);
    vec3 a=lit(k,n,l,max(sh,.25),1.),e=env(reflect(rd,n))*(.7+.6*pow(1.+dot(n,rd),3.));
    c=mix(a,e,P4);c+=uPal[3]*.5*pow(max(dot(reflect(rd,n),l),0.),50.);
  }else if(m>.5)c=uBg*.3;
  else{
    float r=sin(q.x*17.+q.z*9.+5.*noise(q.xz*1.4));n=normalize(n+vec3(.05*r*exp(-t*.18),0,0));
    c=lit(mix(uPal[0],uPal[1],.3+.25*noise(q.xz*.6)),n,l,sh,1.);
    float w=length(q.xz-vec2(0,5));c+=uPal[3]*.35*KICK*smoothstep(.25,0.,abs(w-uC.z*7.))*exp(-w*.3);
  }
  return mix(env(vec3(rd.x,max(rd.y,.0),rd.z)),c,exp(-max(t-3.,0.)*.055));
}`;

G.portal = `${W3}${WATER}
float frame(vec2 p,float r){
  float c=length(p)-r;
  float d=max(abs(p.x)-r*.62,abs(p.y)-r*1.12);
  float a=max(abs(p.x)*.866+p.y*.5,-p.y)-r*.62;
  return P1<.34?c:P1<.67?d:a;}
float map(vec3 p){
  float N=floor(1.+P2*5.99);
  float i=clamp(floor((p.z-6.)/2.4+.5),0.,N-1.);
  vec3 q=p-vec3(0,1.75,6.+i*2.4);
  q.xy=rot(i*.22*sin(uFlow*.25))*q.xy;
  float d=length(vec2(frame(q.xy,1.5-i*.06),q.z))-.055-.03*spec(.05+i*.12);
  gM=2.+i;
  float m=man((p-vec3(0,0,4.6))/.85)*.85;if(m<d){d=m;gM=1.;}
  float s=box(p-vec3(0,-.06,5.2),vec3(.55,.12,1.3))-.02;if(s<d){d=s;gM=0.;}
  return d;
}
vec3 far(vec3 rd){vec3 c=sky(rd.y*.9+.06);
  vec2 g=rd.xy/rd.z*34.;float h=hash(floor(g));
  return glow(c,uPal[3],step(.975,h)*smoothstep(.12,0.,length(fract(g)-.5))*smoothstep(.1,.5,rd.y)*(.5+HIGH));}
vec3 back(vec3 ro,vec3 rd){
  vec3 c=far(rd);
  float N=floor(1.+P2*5.99),z=6.+(N-1.)*2.4,t=(z-ro.z)/max(rd.z,.001);
  vec2 q=(ro+rd*t).xy-vec2(0,1.75);float r=1.5-(N-1.)*.06,d=frame(q,r);
  if(d<0.){
    float a=atan(q.y,q.x),l=length(q);
    float w=fbm(rot(l*2.6-uFlow*.35)*q*1.7+uFlow*.1);
    vec3 k=mix(uPal[3],uPal[0],smoothstep(.2,.75,w));k=mix(k,uPal[2],smoothstep(.55,.9,w+l*.2));
    k+=uPal[1]*pow(max(1.-l/r,0.),2.)*(.8+1.2*KICK);
    c=mix(c,k*(.85+.5*P4),smoothstep(0.,-.03,d));
  }
  return glow(c,uPal[0],mix(.08,.42,P4)*exp(-max(d,0.)*1.7)*(.7+.8*BEAT));
}
vec3 shade(vec3 ro,vec3 rd,float t){
  vec3 q=ro+rd*t;map(q);float m=gM;vec3 n=nrm(q,.003);
  if(m>1.5)return mix(pal((m-2.)*.17),uPal[3],.35)*(1.1+.9*spec(.05+(m-2.)*.12)+.4*BEAT)*mix(1.,.8,uLight);
  vec3 g=normalize(vec3(0,1.75,6)-q);
  vec3 k=m>.5?uBg*.2:mix(uBg,uPal[2],.45);
  return k*.5+k*uPal[0]*1.6*max(dot(n,g),0.)+uPal[1]*.5*pow(1.-abs(dot(n,rd)),4.)*max(g.z,0.);
}
vec3 scene(vec2 p,vec2 uv){
  vec3 ro=vec3(.5*sin(uFlow*.14),1.2,0),rd=normalize(vec3(p*.62+vec2(-.12*sin(uFlow*.14),.09),1.35));
  return lake(ro,rd,26.,.06+.5*P3);
}`;

G.island = `${W3}${WATER}
vec4 isle(int i){float f=float(i);
  if(i==0)return vec4(0,2.15+.08*sin(uFlow*.5),6.,1.);
  float s=mod(f,2.)<.5?1.:-1.;
  return vec4(s*(1.7+.6*f),1.5+1.7*hash(f*4.3)+.1*sin(uFlow*.6+f*2.),7.5+f*1.7,.55);}
float map(vec3 p){
  float d=1e3;gM=0.;float n=floor(1.+P2*4.99),L=mix(.7,2.3,P1);
  for(int i=0;i<5;i++){
    if(float(i)>=n)break;vec4 s=isle(i);vec3 q=(p-s.xyz)/s.w;
    float b=length(q-vec3(0,-.3,0))-L-1.6;if(b>.8){d=min(d,b*s.w);continue;}
    float a=noise3(q*2.3+float(i)*7.),y=clamp(-q.y/L,0.,1.);
    float R=1.12*pow(1.-y,.75);
    float r=max(length(q.xz)-R-.38*(a-.5)*(1.+y),max(q.y-.1*a,-q.y-L))*.6;
    r-=.05*noise3(q*7.);
    float T=mix(.0,.62,P3);
    float k=length(vec2(length(q.xz-.05*sin(q.y*4.)),max(abs(q.y-T*.6)-T*.6,0.)))-.05;
    float o=length(q-vec3(.05,T*1.55,0))-T*.82-.12*T*sin(9.*q.x+uFlow)*sin(9.*q.y)*sin(8.*q.z)*(1.+2.*MID);
    if(r<d/s.w){d=r*s.w;gM=1.;}
    if(P3>.05){if(k<d/s.w){d=k*s.w;gM=2.;}if(o*.8<d/s.w){d=o*.8*s.w;gM=3.;}}
  }
  return d;
}
vec3 back(vec3 ro,vec3 rd){
  vec3 c=sky(rd.y);
  float R=mix(.0,.5,P4)*(1.+.05*KICK),d=length(rd.xy-vec2(.18,.42));
  vec3 mn=mix(uPal[3],uPal[1],smoothstep(.35,.65,fbm3(rd.xy*7.)));
  c=mix(c,mn,smoothstep(R,R-.006,d)*(.55+.45*smoothstep(-.3,.5,rd.y))*step(.02,P4));
  float w=fbm(vec2(rd.x*2.4+uFlow*.02,rd.y*9.));
  return mix(c,mix(uPal[3],uPal[1],.3),.55*smoothstep(.5,.85,w)*smoothstep(.55,.02,rd.y));
}
vec3 shade(vec3 ro,vec3 rd,float t){
  vec3 q=ro+rd*t;map(q);float m=gM;vec3 n=nrm(q,.006),l=normalize(vec3(.55,.65,-.5));
  vec3 k=m<1.5?mix(mix(uPal[2],uPal[3],.3),mix(uPal[0],uPal[3],.25),smoothstep(.35,.8,n.y))*1.15:m<2.5?mix(uBg,uPal[2],.3)*.7:mix(uPal[1],uPal[0],noise3(q*5.));
  vec3 c=lit(k,n,l,shad(q+n*.03,l),occ(q,n));
  if(m>2.5)c+=uPal[1]*.25*(.3+HIGH);
  return mix(back(ro,rd),c,exp(-max(t-4.,0.)*.04));
}
vec3 scene(vec2 p,vec2 uv){
  vec3 ro=vec3(.8*sin(uFlow*.1),1.1,0),rd=normalize(vec3(p*.6+vec2(-.13*sin(uFlow*.1),.17),1.3));
  return lake(ro,rd,24.,.22);
}`;

G.clouds = `${W3}
float map(vec3 p){return 1.;}
float den(vec3 q){
  float b=noise3(q*.5)*.62+noise3(q*1.1+4.)*.3;b+=noise3(q*2.7-uFlow*.1)*.17+noise3(q*6.)*.06;
  return clamp((b-mix(.66,.42,P1)-max(q.y+.1,0.)*mix(1.1,.02,P2)+.5*P2*P2*(noise3(vec3(q.x*.35,1.,q.z*.35))-.5))*2.6,0.,1.);}
vec3 scene(vec2 p,vec2 uv){
  vec3 rd=normalize(vec3(p*.62+vec2(0,.1),1.3)),ro=vec3(uSeed,1.25,uFlow*.45);
  vec3 c=sky(rd.y*1.1+.03);
  vec2 g=p*30.;float h=hash(floor(g));
  c=glow(c,uPal[3],step(.965,h)*smoothstep(.14,0.,length(fract(g)-.5))*smoothstep(.0,.9,p.y)*(.6+HIGH));
  float R=mix(.12,.78,P3)*(1.+.05*KICK);vec2 m=p-vec2(.0,.42);float d=length(m);
  if(d<R){vec3 n=vec3(m/R,sqrt(1.-d*d/R/R));
    float s=fbm(rot(.4)*n.xy*vec2(1.6,5.)+vec2(uFlow*.05,0));
    vec3 k=mix(uPal[0],uPal[3],smoothstep(.3,.7,s));
    c=mix(c,k*(.18+1.05*smoothstep(-.35,.8,dot(n,normalize(vec3(-.6,.55,.5))))),smoothstep(R,R-.008,d));}
  c=glow(c,uPal[1],.22*exp(-abs(d-R)*5.)*(.6+BEAT));
  float a=0.;vec3 o=vec3(0);vec3 l=normalize(vec3(-.35,.75,.45));
  float t=.3+.35*hash(gl_FragCoord.xy);
  for(int i=0;i<46;i++){
    vec3 q=ro+rd*t;q.y+=.35;
    if(q.y<1.5+3.*P2&&q.y>-2.6&&t>1.6*P2){
      float e=den(q);
      if(e>.01){float s=clamp((e-den(q+l*.45))*1.3+.42,0.,1.);
        vec3 k=mix(mix(uPal[2],uBg,.35)*.75,mix(uPal[1],uPal[3],.55)*1.1,s);
        k+=uPal[0]*P4*(.8*KICK+.35*BASS)*smoothstep(.2,-1.,q.y);
        k=mix(sky(.03),k,exp(-t*.07));
        float w=e*.62*(1.-a);o+=k*w;a+=w;if(a>.97)break;}
    }
    t+=.13+t*.028;
  }
  return c*(1.-a)+o;
}`;

G.jelly = `
vec3 scene(vec2 p,vec2 uv){
  vec3 c=mix(uBg,mix(uBg,uPal[2],.55),smoothstep(-1.6,1.7,p.y));
  float A=uRes.y/min(uRes.x,uRes.y);
  c=glow(c,uPal[2],.22*pow(max(0.,sin(p.x*3.+p.y*.8+2.*noise(vec2(p.x*2.,uFlow*.1)))),4.)*smoothstep(-1.,1.8,p.y));
  float n=floor(1.+P1*6.99);
  for(int i=6;i>=0;i--){
    float f=float(i);if(f>=n)continue;
    float z=i==0?1.:.32+.4*hash(f*2.7);
    float t=uFlow*(.5+.2*hash(f))+f*1.9;
    float beat=pow(.5+.5*sin(t*1.7),2.)*.5+.5*KICK;
    vec2 o=i==0?vec2(.1*sin(t*.3),.28):vec2(1.3*sin(f*2.4+t*.07),A*(fract(hash(f*7.)+t*.018)*2.6-1.2));
    vec2 q=rot(.22*sin(t*.35+f))*(p-o)/(z*.86);
    float w=.62*(1.-.17*beat),hh=.52*(1.+.13*beat);
    vec3 k=i==0?uPal[0]:pal(f*.27);
    float lum=mix(.35,1.,z);
    /* tentacles */
    float y=-q.y;
    if(y>-.05){
      float L=mix(.7,2.4,P2);float fade=smoothstep(L,.0,y)*smoothstep(-.05,.04,y);
      for(int j=0;j<9;j++){float g=float(j)/8.*2.-1.;
        float x=g*w*.82*(1.-.35*smoothstep(0.,L,y))+(.05+.16*P3)*sin(y*(3.6+g)-t*1.8+g*2.+f)*smoothstep(0.,.8,y);
        float e=abs(q.x-x);float th=mix(.02,.006,smoothstep(0.,L,y));
        c=glow(c,mix(k,uPal[1],.5+.5*g),fade*lum*(.75*smoothstep(th*1.6,0.,e)+.0035/(e+.012))*(.55+.8*spec(.1+.08*float(j))));}
      for(int j=0;j<3;j++){float g=float(j)-1.;
        float x=g*.15+.12*sin(y*4.-t*1.5+g*3.)*smoothstep(0.,.5,y);
        float e=abs(q.x-x),th=.075*(1.+.6*sin(y*19.-t*3.+g))*smoothstep(L*.62,.0,y)+.0015;
        c=glow(c,mix(uPal[3],k,.4),.42*lum*smoothstep(th,th*.3,e)*step(0.,y));}
    }
    /* bell */
    float top=length(q/vec2(w,hh));float rim=.045*cos(q.x/w*22.)*smoothstep(.15,0.,abs(q.y));
    float in_=smoothstep(1.,.97,top)*smoothstep(-.03,.0,q.y+rim+.03);
    float edge=pow(clamp(top,0.,1.),5.);
    float rib=pow(abs(sin(asin(clamp(q.x/w/max(sqrt(max(1.-q.y*q.y/hh/hh,0.)),.05),-1.,1.))*7.)),9.);
    vec3 b=mix(k*.32,mix(k,uPal[3],.45),edge);b+=uPal[1]*rib*.28*(1.-edge);
    b+=uPal[3]*.75*smoothstep(.17,.0,length((q-vec2(-.24,.27))*vec2(1.,1.7)));
    float org=0.;for(int j=0;j<4;j++){vec2 u=q-vec2((float(j)-1.5)*.15,.16);org+=smoothstep(.075,.05,abs(length(u)-.03)+.02);}
    b+=uPal[1]*org*.55*(1.+BASS);
    c=mix(c,b,in_*(.5+.42*edge)*lum);
    c=glow(c,k,mix(.05,.34,P4)*lum*exp(-max(top-1.,0.)*2.6)*(1.-in_)*(.6+beat)*smoothstep(-1.2,.3,q.y));
  }
  vec2 g=p*9.+vec2(0,-uFlow*.4);float h=hash(floor(g));
  return glow(c,uPal[3],step(.8,h)*smoothstep(.07,0.,length(fract(g)-.5-.3*(hash2(floor(g))-.5)))*(.3+HIGH));
}`;

G.eye = `
vec3 scene(vec2 p,vec2 uv){
  float bl=smoothstep(.0,1.,abs(fract(uTime*.13+.4)-.5)*26.);
  float op=mix(.42,.98,P4)*mix(.06,1.,bl)*(1.+.08*KICK);
  float lid=length(vec2(p.x,(abs(p.y)+ (1.-op*op)/(2.*op)*1.0)))-(1.+op*op)/(2.*op);
  /* skin: contour lines radiating from the lid */
  float k=lid*mix(9.,24.,P3)-uFlow*.25+.5*noise(p*2.+3.);
  float ln=abs(fract(k)-.5)*2.;
  float s=spec(fract(floor(k)*.071)*.8);
  vec3 c=mix(mix(uBg,uPal[2],.18+.35*exp(-lid*1.6)),mix(uPal[2],uPal[0],exp(-lid*1.3)),smoothstep(.55,.95,ln)*(.25+.9*s)*exp(-lid*.55));
  c*=mix(.35,1.,smoothstep(0.,.18,lid));
  if(lid<.012){
    vec2 look=vec2(.16*sin(uFlow*.33)+.06*sin(uFlow*.9),.08*sin(uFlow*.41))*(1.-.5*KICK);
    vec2 q=p-look;float r=length(q),a=atan(q.y,q.x);
    vec3 w=mix(uPal[3],vec3(1),.35)*mix(.92,.42,smoothstep(.4,1.25,length(p)));
    float v=smoothstep(.045,.0,abs(noise(p*5.+7.)-.5)*smoothstep(.55,1.,r)*.6+.02*(1.-smoothstep(.5,1.1,r)));
    w=mix(w,uPal[0],v*.4);
    float R=.6,P=mix(.12,.36,P2)*(1.+.35*KICK);
    float x=clamp((r-P)/(R-P),0.,1.);
    float N=mix(10.,42.,P1);
    float fb=noise(vec2(a*N/PI*1.6+20.,r*4.-uFlow*.1))*.6+noise(vec2(abs(a)*N,r*9.))*.4;
    float sp=spec(abs(a)/PI*.8+.03);
    vec3 i=mix(uPal[1],uPal[0],smoothstep(.0,.55,x+.35*(fb-.5)));i=mix(i,uPal[2],smoothstep(.45,1.,x+.3*(fb-.5)));
    i*=.35+1.25*smoothstep(.25,.85,fb);
    i+=uPal[1]*1.1*smoothstep(.1,0.,abs(x-.12-.55*sp))*(.4+sp);
    i*=smoothstep(1.,.82,x)*.92+.08;
    vec3 u=uBg*.25;float t=uFlow*.3;vec2 g=rot(3.*exp(-r*5.)-t)*q/P;
    float ar=.5+.5*sin(2.*atan(g.y,g.x)+6.*length(g));
    u=glow(u,uPal[0],ar*exp(-length(g)*2.6)*1.3);u=glow(u,uPal[3],exp(-length(g)*7.)*(.8+KICK));
    u+=uPal[3]*step(.965,hash(floor(q*70.)))*.6;
    i=mix(i,u,smoothstep(P+.006,P-.006,r));
    vec3 e=mix(w,i,smoothstep(R+.008,R-.008,r));
    e*=mix(.3,1.,smoothstep(0.,-.22,lid+.16*smoothstep(-.5,.7,p.y)));
    vec2 z=q-vec2(-.2,.24);z*=rot(.25);
    e+=vec3(.85)*smoothstep(.012,0.,max(abs(z.x)-.075,abs(z.y)-.095))*(.8);
    e+=vec3(.35)*smoothstep(.05,.02,length(q-vec2(.2,-.22)));
    c=mix(c,e,smoothstep(.006,-.006,lid));
  }
  c=mix(c,uBg*.2,smoothstep(.022,.006,abs(lid-.006)));
  /* lashes */
  float la=atan(p.x,p.y+1.);float ls=abs(fract(la*13.)-.5);
  float le=.17+.14*spec(abs(la)*.6);
  c=mix(c,uBg*.2,step(0.,p.y)*step(0.,lid)*smoothstep(.13*(1.-lid/le),.04*(1.-lid/le),ls)*step(lid,le)*step(abs(p.x),.93));
  return c;
}`;

G.flower = `${W3}
float map(vec3 p){
  float d=length((p-vec3(0,.1,0))*vec3(1,1.2,1))-.17-.05*KICK;gM=9.;
  float N=floor(mix(4.,11.,P1)+.5);
  for(int i=0;i<4;i++){
    float f=float(i),n=N;vec3 q=p;q.xz=rot(f*PI/n+uFlow*.06*(1.-f*.2))*q.xz;
    float a=atan(q.x,q.z),s=TAU/n;a=mod(a+s*.5,s)-s*.5;float r=length(q.xz);
    q=vec3(sin(a)*r,q.y,cos(a)*r);
    float op=mix(1.25,.12,P2)-f*.0+(3.-f)*.17-.16*spec(.05+f*.1);
    q.yz=rot(-op)*q.yz;
    float L=.62+f*.2,x=clamp(q.z/L,0.,1.2);
    float w=mix(.15,.27,P3)*(1.+.25*f)*sqrt(max(sin(PI*min(pow(x,.8)*.96+.02,1.)),0.));
    q.y+=mix(-.28,.5,P3)*x*x*L*.8-.5*q.x*q.x/(w+.12);
    float e=length(vec2(max(abs(q.x)-w,0.),max(abs(q.z-L*.5)-L*.5,0.)));
    float k=length(vec2(e,q.y))-.018-.012*(1.-x);
    if(k<d){d=k;gM=f+clamp(x,0.,.99);}
  }
  return d*.55;
}
vec3 env(vec3 d){float a=d.y*.5+.5;vec3 c=mix(mix(uBg,uPal[2],.35),mix(uPal[0],uPal[3],.35),smoothstep(.25,.9,a));
  return c+uPal[3]*1.3*smoothstep(.8,.96,sin(d.x*3.+1.)*.5+.5)*smoothstep(.0,.6,d.y);}
vec3 scene(vec2 p,vec2 uv){
  vec3 bg=mix(uBg,mix(uBg,uPal[2],.5),smoothstep(1.9,.0,length(p-vec2(.1,.2))));
  float th=.95+.12*sin(uFlow*.2);vec3 ro=3.6*vec3(0,sin(th),-cos(th));
  vec3 f=normalize(-ro+vec3(0,.12,0)),r=vec3(1,0,0),u=cross(f,r);
  vec3 rd=normalize(p.x*r*.56+p.y*u*.56+1.5*f);
  float t=march(ro,rd,1.6,6.,1.);
  if(t<0.||t>5.9)return glow(bg,uPal[0],.16*exp(-dot(p,p)*1.4)*(.5+BEAT));
  vec3 q=ro+rd*t;map(q);float m=gM;vec3 n=nrm(q,.004);n*=sign(dot(n,-rd)+.0001);
  vec3 l=normalize(vec3(-.5,.8,-.4));float o=occ(q,n),fr=pow(1.-max(dot(n,-rd),0.),3.);
  float x=fract(m);vec3 k=m>8.?uPal[1]*1.2:mix(mix(uPal[1],uPal[0],smoothstep(0.,.45,x)),mix(uPal[3],uPal[2],floor(m)/3.),smoothstep(.45,1.,x));
  vec3 c=k*(.3+.85*max(dot(n,l),0.)*shad(q+n*.03,l)+.3*max(dot(-n,l),0.))*mix(.35,1.,o);
  c=mix(c,env(reflect(rd,n))*k*1.5,.55*P4)+uPal[3]*fr*.5+uPal[3]*P4*.8*pow(max(dot(reflect(rd,n),l),0.),40.);
  return c;
}`;

G.butterfly = `
float wing(float a,float r,out float lobe){
  float up=.98*pow(max(sin(clamp((a+.12)*1.5,0.,PI)),0.),.42)*(1.+.12*cos(a*3.));
  float lo=.7*pow(max(sin(clamp((-a-.1)*1.9,0.,PI)),0.),.5)*(1.+.16*sin(a*7.));
  lobe=a>-.11?0.:1.;return r-max(up,lo);}
vec3 scene(vec2 p,vec2 uv){
  float R=length(p);
  vec3 c=mix(uBg,mix(uBg,uPal[2],.5),smoothstep(1.8,.1,R));
  float n=P2>.55?1.:floor(mix(9.,3.,P2/.55));
  for(int i=8;i>=0;i--){
    float f=float(i);if(f>=n)continue;
    float z=n<1.5?1.12:i==0?.66:.24+.24*hash(f*3.1);
    float t=uFlow*.5+f*4.7;
    vec2 o=n<1.5?vec2(0,.05*sin(t)):i==0?vec2(.06*sin(t*.4),.1):vec2(.78,1.18)*(.86+.1*f)*vec2(cos(f*2.4+.9+t*.05),sin(f*2.4+.9+t*.05));
    vec2 q=rot((i==0?.08:.9)*sin(f*3.+t*.2))*(p-o)/z;
    float fl=mix(1.,.38+.62*abs(cos(t*mix(1.,4.,P3)+KICK*.9)),clamp(P3*1.6,0.,1.));
    q.x=abs(q.x)/fl;float r=length(q),a=atan(q.y,q.x),lb;
    float d=wing(a,r,lb);
    if(d<.25){
      float e=r/max(r-d,.05);
      float v=abs(sin(a*mix(5.,13.,P1)+.6*sin(r*5.)));
      float cell=max(smoothstep(.13,.0,v),smoothstep(.02,.0,abs(e-.62-.05*sin(a*20.))));
      float sp=spec(clamp(abs(a)*.5+.06,0.,1.));
      vec3 k=mix(uPal[1],uPal[0],smoothstep(.1,.6,e));k=mix(k,lb>.5?uPal[3]:uPal[2],smoothstep(.5,.95,e));
      k*=.55+.75*smoothstep(.2,1.,noise(vec2(a*30.,r*7.)))+.8*sp*smoothstep(.3,0.,abs(e-sp));
      vec2 ey=q-(lb>.5?vec2(.36,-.33):vec2(.6,.42));float el=length(ey);
      k=mix(k,uPal[3],smoothstep(.13,.12,el));k=mix(k,uBg*.3,smoothstep(.1,.09,el));k=mix(k,uPal[1]*1.4,smoothstep(.05+.03*KICK,.03,el));
      vec3 ink=uBg*.22;
      k=mix(k,ink,cell*.88);
      float bd=smoothstep(.83,.9,e);k=mix(k,ink,bd);
      vec2 dt=vec2(fract(a*7.)-.5,(e-.93)*5.);k=mix(k,uPal[3],bd*smoothstep(.2,.14,length(dt)));
      k*=mix(.62,1.08,fl);
      c=mix(c,k,smoothstep(.006,-.006,d)*mix(.8,1.,step(f,.5)));
      c=glow(c,uPal[0],mix(0.,.3,P4)*exp(-max(d,0.)*9.)*smoothstep(-.004,.01,d)*(.5+BEAT));
    }
    q.x*=fl;float b=length(vec2(q.x,max(abs(q.y-.02)-.26,0.)))-.035*(1.+.4*smoothstep(.0,.2,q.y));
    c=mix(c,uBg*.2,smoothstep(.005,-.005,b));
    float an=abs(q.x-.04-.55*pow(max(q.y-.28,0.),1.4)*1.6);
    c=mix(c,uBg*.2,smoothstep(.011,.004,an)*step(.27,q.y)*step(q.y,.56));
  }
  vec2 g=p*8.-vec2(0,uFlow*.3);float h=hash(floor(g));
  return glow(c,uPal[1],step(.84,h)*smoothstep(.09,0.,length(fract(g)-.5))*(.2+HIGH)*P4);
}`;

G.mushroom = `
vec3 scene(vec2 p,vec2 uv){
  float A=uRes.y/min(uRes.x,uRes.y);
  vec3 c=mix(mix(uPal[2],uBg,.35),uBg,smoothstep(-.6,1.5,p.y));
  c=glow(c,uPal[1],.3*exp(-length(p-vec2(.2,.35))*1.5)*(.6+.6*ENERGY));
  for(int l=0;l<6;l++){
    float f=float(l),z=(f+1.)/6.;
    float s=mix(.28,1.05,z*z)*mix(.75,1.5,P2);
    float by=-A*mix(.18,.98,z)+.05;
    float w=s*mix(1.9,.85,P1),x=p.x+uFlow*.035*z+f*3.71+uSeed;
    float g=by+.06*noise(vec2(x*2.,f));
    vec3 fog=mix(mix(uPal[2],uPal[0],.25),uBg,.35);
    for(int j=-1;j<=1;j++){
      float id=floor(x/w)+float(j),h=hash(id*3.7+f*17.);
      vec2 q=vec2(x-(id+.5+.5*(h-.5))*w,p.y-g)/s;
      float H=mix(.55,1.45,hash(id*7.7+f))*(1.+.04*sin(uFlow+h*9.));
      float sp=spec(.04+h*.7);
      float bend=.13*sin(q.y*2.+h*9.+uFlow*.4)*q.y;q.x-=bend;
      float st=abs(q.x)-mix(.075,.05,clamp(q.y/H,0.,1.))-.03*smoothstep(.2,0.,q.y);
      vec3 k0=mix(uPal[3],uPal[0],.35);
      vec3 cs=mix(k0*.28,k0*.95,smoothstep(.09,-.09,q.x))*mix(.35,1.,smoothstep(0.,H,q.y));
      c=mix(c,mix(fog,cs,mix(.35,1.,z)),smoothstep(.012,-.012,st)*step(-.3,q.y)*step(q.y,H));
      vec2 u=q-vec2(0,H-.03);float W=.46+.12*h+.05*sp,T=.42+.12*KICK*h;
      float dome=length(u/vec2(W,T));float under=u.y+.055*(1.-u.x*u.x/W/W);
      vec3 kc=h<.5?uPal[0]:pal(h*2.);
      float cap=smoothstep(1.01,.985,dome)*smoothstep(-.01,.01,under);
      vec3 cc=mix(kc*1.05,kc*.32,smoothstep(-.2,1.1,dome+.55*u.x/W-.2));
      vec2 sv=vec2(u.x/W/max(sqrt(1.-min(u.y*u.y/T/T,.98)),.1),u.y/T)*vec2(2.6,2.4)+h*9.;
      cc=mix(cc,mix(uPal[3],vec3(1),.3),smoothstep(.27,.22,length(fract(sv)-.5-.3*(hash2(floor(sv))-.5)))*step(.35,hash(floor(sv)+3.)));
      cc+=uPal[3]*.35*pow(clamp(1.-length(u/vec2(W,T)-vec2(-.4,.5))*1.7,0.,1.),2.);
      float gl=smoothstep(1.,.96,length(vec2(u.x/W,(u.y+.02)/.085)))*step(under,.01);
      vec3 gc=mix(uPal[1],uPal[3],.3)*(.45+.55*abs(sin(u.x*48./W*.6)))*(.7+1.2*sp);
      c=mix(c,mix(fog,gc,mix(.4,1.,z)),gl);
      c=mix(c,mix(fog,cc,mix(.35,1.,z)),cap);
      c=glow(c,uPal[1],(1.-cap)*.24*exp(-length(u*vec2(1.,.75)+vec2(0,.25))*4.6)*(.35+1.6*sp)*z);
    }
    vec3 gr=mix(fog,uBg*.35,z);
    c=mix(c,gr,smoothstep(.01,-.02,p.y-g));
    c=mix(c,fog,mix(.05,.42,P4)*smoothstep(.55,-.2,p.y-g)*(1.-z));
  }
  for(int i=0;i<3;i++){float f=float(i);vec2 g=p*(4.+f*3.)+vec2(sin(uFlow*.2+f)*.6,-uFlow*(.25+.1*f));
    vec2 o=hash2(floor(g)+f*9.);
    c=glow(c,uPal[1],step(1.-P3*.8,hash(floor(g)+f))*(.012/(length(fract(g)-.2-.6*o)+.02)-.02)*(.7+1.6*HIGH));}
  return c;
}`;

G.coral = `${W3}
float lab(vec3 q){vec3 w=q+.35*sin(q.yzx*2.1+uFlow*.12);
  float n=noise3(w*1.9+uSeed)*2.+noise3(w*4.1)*.55;
  return .5+.5*sin(n*mix(7.,22.,P1)-uFlow*.35);}
float map(vec3 p){
  float r=length(p);if(r>1.75)return r-1.5;
  vec3 n=p/r;float R=mix(.75,1.12,P2)+.1*sin(n.x*2.2+uFlow*.4)*sin(n.y*2.6-uFlow*.3)+.05*KICK;
  float l=lab(n*1.35);gM=l;
  return (r-R-mix(.03,.22,P3)*smoothstep(.12,.8,l))*.42;
}
vec3 scene(vec2 p,vec2 uv){
  vec3 bg=mix(uBg,mix(uBg,uPal[2],.55),smoothstep(1.9,.1,length(p-vec2(-.2,.3))));
  vec3 ro=vec3(0,0,-4.1),rd=normalize(vec3(p*.6,1.7));
  float a=uFlow*.12;mat2 r=rot(a),s=rot(.35);
  ro.xz=r*ro.xz;rd.xz=r*rd.xz;ro.xy=s*ro.xy;rd.xy=s*rd.xy;
  float t=march(ro,rd,2.2,6.,1.);
  if(t<0.||t>5.8)return glow(bg,uPal[0],.22*exp(-max(length(p)-.95,0.)*4.)*(.4+BEAT));
  vec3 q=ro+rd*t;map(q);float l=smoothstep(.12,.8,gM);vec3 n=nrm(q,.006);
  vec3 L=normalize(vec3(-.5,.75,-.45));L.xz=r*L.xz;L.xy=s*L.xy;
  float v=dot(normalize(q),normalize(vec3(.3,1,.2)))*.5+.5;
  vec3 hi=mix(uPal[0],uPal[3],smoothstep(.3,.95,v)),lo=mix(uPal[2],uBg,.55);
  vec3 c=mix(lo,hi,l)*(.22+1.*max(dot(n,L),0.)+.25*max(-n.y,0.));
  c+=uPal[1]*(1.-l)*(.15+1.1*spec(v*.7)+.4*KICK)*.8;
  float fr=pow(1.-max(dot(n,-rd),0.),3.);
  c+=uPal[3]*fr*.4+uPal[3]*P4*.9*pow(max(dot(reflect(rd,n),L),0.),36.);
  return c;
}`;

G.blackhole = `
float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 scene(vec2 p,vec2 uv){
  float th=mix(.04,.62,P2)+.03*sin(uFlow*.2);
  vec3 ro=8.2*vec3(0,sin(th),-cos(th)),f=normalize(-ro),r=vec3(1,0,0),u=cross(f,r);
  p=rot(.3)*p;
  vec3 rd=normalize(p.x*r+p.y*u+1.62*f),q=ro,v=rd;
  vec3 c=vec3(0);float a=1.,R1=mix(2.5,4.6,P1);float hit=0.;
  float h2=dot(cross(q,v),cross(q,v));
  for(int i=0;i<90;i++){
    float d=length(q),st=clamp(d*.12,.05,.5);
    vec3 o=q;v+=-1.5*h2*q/pow(d,5.)*st;q+=v*st;
    if(d<1.){hit=1.;break;}
    if(o.y*q.y<0.){
      vec3 k=mix(o,q,o.y/(o.y-q.y));float R=length(k.xz);
      if(R>1.65&&R<R1){
        float x=(R-1.65)/(R1-1.65),an=atan(k.z,k.x)-uFlow*1.5/pow(R,1.3);
        float n=noise(vec2(R*mix(5.,15.,P3),an*2.+20.))*.55+noise(vec2(R*11.,an*5.+50.))*.45;
        float dop=1.+.62*dot(normalize(vec3(-k.z,0,k.x)),normalize(v))*-1.;
        float e=smoothstep(0.,.07,x)*pow(1.-x,1.35)*(.35+1.25*n)*(.75+.8*hist(.05+x*.6,x*.4)+.35*KICK);
        vec3 w=mix(mix(vec3(1),uPal[1],.45),uPal[0],smoothstep(0.,.3,x));w=mix(w,uPal[2],smoothstep(.35,.95,x));
        float al=clamp(e*1.35,0.,1.);
        c+=a*w*e*2.1*dop*dop;a*=1.-al*.8;
      }
    }
    if(d>13.)break;
  }
  if(hit<.5){
    vec3 d=normalize(v);vec3 g=floor(d*70.);float s=hash31(g);
    vec3 b=mix(uBg,uPal[2],.42*smoothstep(.35,.8,fbm(d.xy*2.3+uSeed)));
    b+=uPal[3]*step(.9955,s)*(.5+.5*sin(uTime*2.+s*900.))*.9;
    c+=a*b;
  }else c+=a*uBg*.12;
  float l=length(p);
  return c+uPal[0]*mix(.02,.3,P4)*exp(-abs(l-.62)*3.4)*(.5+BEAT);
}`;

G.ringed = `
float ring(float r,float k){return noise(vec2(r*k,3.))*.6+noise(vec2(r*k*2.7,8.))*.4;}
vec3 scene(vec2 p,vec2 uv){
  vec3 c=mix(uBg,mix(uBg,uPal[2],.5),smoothstep(.2,.9,fbm(p*.9+uSeed))*.8);
  for(int i=0;i<2;i++){vec2 g=p*(16.+20.*float(i));vec2 id=floor(g);float h=hash(id+uSeed);
    c=glow(c,uPal[3],step(.93,h)*smoothstep(.12,.0,length(fract(g)-.5-.5*(hash2(id)-.5)))*(.5+.5*sin(uTime+h*70.))*(.6+HIGH));}
  float R=mix(.4,.86,P1)*(1.+.03*KICK);
  p=rot(mix(-.7,.5,P3))*(p-vec2(0,.05));
  vec3 L=normalize(vec3(-.62,.42,.5));
  float r=length(p),inc=.27+.05*sin(uFlow*.15);
  vec2 e=vec2(p.x,p.y/inc);float rr=length(e)/R;
  float ro=1.42+mix(.25,1.3,P2);
  float rg=smoothstep(1.3,1.34,rr)*smoothstep(ro,ro-.04,rr)*(.35+.9*ring(rr,26.))*(1.-.85*smoothstep(.02,.0,abs(rr-1.72)));
  float an=atan(e.y,e.x);rg*=.75+.9*hist(clamp((rr-1.3)/(ro-1.3),0.,1.)*.7+.03,.0)*step(.05,P2);
  vec3 rc=mix(mix(uPal[1],uPal[3],.4),uPal[0],clamp((rr-1.3)/(ro-1.3),0.,1.))*(1.-.82*smoothstep(.0,.12,dot(normalize(e+.001),vec2(.82,-.0)) *step(abs(e.y),R*.9)*step(0.,p.x)*step(0.,p.y)));
  float fr=step(p.y,0.);
  c=mix(c,rc,clamp(rg,0.,1.)*(1.-fr));
  if(r<R*1.01){
    vec3 n=vec3(p/R,sqrt(max(1.-r*r/R/R,0.)));
    float lon=atan(n.x,n.z)+uFlow*.09;
    float y=n.y*mix(3.,11.,P4)+.5*fbm(vec2(lon*2.4,n.y*7.)+uFlow*.04)+.12*sin(lon*6.+n.y*16.);
    float b=noise(vec2(y*1.6,2.));
    vec3 k=mix(uPal[0],uPal[1],smoothstep(.25,.6,b));k=mix(k,uPal[2],smoothstep(.6,.85,b));k=mix(k,uPal[3],.55*smoothstep(.72,.9,noise(vec2(y*4.2,9.))));
    vec2 sp=vec2(lon-floor((lon+PI)/TAU)*TAU-.2,n.y+.32)*vec2(1.,2.3);float sd=length(sp);
    k=mix(k,mix(uPal[3],uPal[0],.5+.5*sin(sd*42.-uFlow)),smoothstep(.34,.2,sd));
    float d=dot(n,L);
    float s=smoothstep(-.18,.75,d);
    k*=.03+1.12*s;
    float sh=abs((n.y+.32*L.y)*3.4+.15);k*=mix(.45,1.,smoothstep(.0,.32,sh)*step(.03,P2)+step(P2,.03));
    k+=uPal[1]*pow(1.-n.z,3.)*.85*smoothstep(-.3,.5,d);
    c=mix(c,k,smoothstep(R,R-.008,r));
  }else c=glow(c,uPal[1],.35*exp(-(r-R)*8.)*smoothstep(-.4,.9,dot(p/r,L.xy))*(.7+.6*BEAT));
  c=mix(c,rc*1.05,clamp(rg,0.,1.)*fr);
  for(int i=0;i<3;i++){float f=float(i),a=uFlow*(.1+.05*f)+f*2.4;vec2 m=vec2(cos(a),sin(a)*.3)*R*(1.8+.5*f);
    if(sin(a)>0.&&length(m)<R)continue;float mr=.035+.022*f,d=length(p-m);
    vec3 n=vec3((p-m)/mr,.5);c=mix(c,pal(.3+f*.3)*(.12+smoothstep(-.4,.9,dot(n,L))),smoothstep(mr,mr-.006,d));}
  return c;
}`;

G.infinity = `
vec3 scene(vec2 p,vec2 uv){
  vec3 c=mix(uBg*.6,mix(uBg,uPal[2],.4),smoothstep(1.4,.0,length(p)));
  float cell=mix(1.7,.75,P1),z=uFlow*.55;
  vec2 q0=p*.78;float fz=fract(z);
  for(int i=17;i>=0;i--){
    float t=float(i)+1.-fz;if(t<.35)continue;
    float id=floor(z)+float(i);
    float A=P3*(t*.16)+.02*sin(uFlow*.3);
    vec2 q=rot(A)*(q0*t)+mix(vec2(id*.37,.5*mod(id,2.)),vec2(hash(id*1.7),hash(id*2.9)),step(.05,P3))*cell;
    vec2 g=floor(q/cell);vec2 u=q-(g+.5)*cell;
    float h=hash(g+id*7.3);
    float s=spec(.03+.85*h);
    float R=cell*mix(.1,.42,P2)*(.65+.35*hash(h*91.))*(1.+.35*s*KICK);
    float d=length(u),fog=exp(-t*mix(.2,.12,ENERGY)),bl=mix(.004,.12*abs(t-4.)*.3+.004,P4)*(1.+t*.12);
    vec3 k=pal(h*2.+id*.11);
    vec3 n=vec3(u/R,sqrt(max(1.-d*d/R/R,0.)));
    vec3 b=k*(.35+.75*n.z)+mix(uPal[3],vec3(1),.4)*smoothstep(.42,.12,length(n.xy-vec2(-.35,.4)))*.85;
    b+=k*(1.6*s*s+.35*BEAT*step(.6,h));
    b=mix(b,uBg*.35,.6*smoothstep(.2,1.,-n.y)*(1.-uLight*.6));
    c=mix(c,mix(mix(uBg,uPal[2],.45),b,fog),smoothstep(R+bl,R-bl,d)*smoothstep(.35,.9,t)*min(1.,fog*3.));
    c=glow(c,k,fog*.22*exp(-max(d-R,0.)*6./cell)*step(R,d)*(.2+1.5*s)*smoothstep(.35,1.2,t));
    float w=abs(u.x)*step(0.,u.y);c=mix(c,mix(uPal[3],k,.4)*.6,step(0.,u.y-R)*smoothstep(.007+bl*.5,.0,w)*fog*.55*step(.4,t));
  }
  return c;
}`;

G.ribbon = `${W3}
float map(vec3 p){
  float a=atan(p.z,p.x),k=floor(1.+P1*5.99);
  float R=.95+.12*sin(a*3.+uFlow*.3)*P3;
  vec2 q=vec2(length(p.xz)-R,p.y-.28*P3*sin(a*2.+uFlow*.4));
  q=rot(a*k*.5+uFlow*.35)*q;
  float w=mix(.2,.6,P2)*(1.+.14*spec(.03+.35*abs(a)/PI));
  gM=q.x/w;
  vec2 b=abs(q)-vec2(w,.035);
  return (length(max(b,0.))+min(max(b.x,b.y),0.)-.03)*.5;
}
vec3 env(vec3 d){float a=d.y*.5+.5;
  vec3 c=mix(uBg*.5,mix(uPal[2],uPal[0],.35),smoothstep(.1,.95,a));
  c+=mix(uPal[3],vec3(1),.3)*1.5*smoothstep(.72,.95,sin(d.x*2.2+.6)*.5+.5)*smoothstep(.1,.7,d.y);
  return c+uPal[1]*smoothstep(.8,1.,dot(d,normalize(vec3(.7,-.2,-.6))));}
vec3 scene(vec2 p,vec2 uv){
  vec3 bg=mix(uBg,mix(uBg,uPal[2],.45),smoothstep(1.8,.0,length(p+vec2(.2,-.4))));
  vec3 ro=vec3(0,0,-4.1),rd=normalize(vec3(p*.62,1.7));
  mat2 A=rot(.75+.25*sin(uFlow*.13)),B=rot(uFlow*.1);
  ro.yz=A*ro.yz;rd.yz=A*rd.yz;ro.xz=B*ro.xz;rd.xz=B*rd.xz;
  float t=march(ro,rd,2.,6.6,1.);
  if(t<0.||t>6.4)return glow(bg,uPal[0],.12*exp(-abs(length(p)-.8)*3.)*(.3+BEAT));
  vec3 q=ro+rd*t;map(q);float x=gM;vec3 n=nrm(q,.004);
  vec3 L=normalize(vec3(-.4,.8,-.5));L.yz=A*L.yz;L.xz=B*L.xz;
  float a=atan(q.z,q.x);
  float s=smoothstep(-.12,.12,sin(x*mix(3.,17.,P4)+.4));
  vec3 k=mix(mix(uPal[0],uPal[1],.5+.5*sin(a*2.+uFlow*.2)),mix(uPal[2],uPal[3],.5+.5*sin(a+1.)),s*step(.08,P4)+(1.-step(.08,P4))*smoothstep(-1.,1.,x));
  float o=occ(q,n),fr=pow(1.-max(dot(n,-rd),0.),4.);
  vec3 r=reflect(rd,n);r.xz=r.xz*B;r.yz=r.yz*A;
  vec3 c=k*(.2+.95*max(dot(n,L),0.)*shad(q+n*.04,L))*mix(.35,1.,o);
  return c+env(r)*(.16+.8*fr)*mix(.4,1.,o)+k*.18*KICK;
}`;

G.cubes = `${W3}
float map(vec3 p){
  float n=floor(1.+P1*2.2),s=1.5/(2.*n+1.);
  float b=mix(0.,1.4,P2)*(.18+.5*KICK+.22*ENERGY+.1*sin(uFlow*.6));
  float S=s*(1.+b);
  vec3 c=clamp(floor(p/S+.5),-n,n);
  float h=hash3(c+20.);
  vec3 q=p-c*S;q-=normalize(c+.001)*s*b*.35*(h-.5);
  float a=(h-.5)*b*3.;q.xy=rot(a)*q.xy;q.yz=rot(a*1.3)*q.yz;
  float r=mix(.02,.48,P3)*s;gM=h;
  return (box(q,vec3(s*.485-r))-r)*mix(.85,.6,min(b,1.));
}
vec3 env(vec3 d){float a=d.y*.5+.5;
  vec3 c=mix(mix(uBg,uPal[2],.25),mix(uPal[0],uPal[3],.2),smoothstep(.2,1.,a));
  c+=vec3(1)*mix(uPal[3],vec3(1),.5)*1.4*smoothstep(.9,.93,max(sin(d.x*4.+.8)*.5+.5,0.))*step(.1,d.y);
  return c;}
vec3 scene(vec2 p,vec2 uv){
  vec3 bg=mix(uBg,mix(uBg,uPal[2],.5),smoothstep(1.7,.0,length(p-vec2(.1,.25))));
  vec3 ro=vec3(0,0,-5.),rd=normalize(vec3(p*.66,1.75));
  mat2 A=rot(.55+.15*sin(uFlow*.2)),B=rot(uFlow*.22+.7);
  ro.yz=A*ro.yz;rd.yz=A*rd.yz;ro.xz=B*ro.xz;rd.xz=B*rd.xz;
  float t=march(ro,rd,2.2,8.,1.);
  float sh=exp(-dot((p-vec2(0,-1.2))*vec2(1.1,5.),(p-vec2(0,-1.2))*vec2(1.1,5.)));
  if(t<0.||t>7.9)return mix(bg,uBg*.3,.5*sh);
  vec3 q=ro+rd*t;map(q);float h=gM;vec3 n=nrm(q,.003);
  vec3 L=normalize(vec3(-.5,.8,-.6));L.yz=A*L.yz;L.xz=B*L.xz;
  vec3 k=mix(pal(h*.9),uPal[0],.25);float o=occ(q,n),fr=pow(1.-max(dot(n,-rd),0.),3.);
  vec3 r=reflect(rd,n);r.xz=r.xz*B;r.yz=r.yz*A;
  vec3 c=k*(.18+.9*max(dot(n,L),0.)*shad(q+n*.03,L))*mix(.3,1.,o);
  c=mix(c,env(r)*mix(k,vec3(1),.35)*(.55+fr)*mix(.4,1.,o),P4*.85);
  c+=uPal[1]*fr*.25;
  c+=k*2.*spec(.03+h*.8)*spec(.03+h*.8)*step(.55,h)*(1.-P4*.5)+mix(uPal[1],uPal[3],.3)*.9*exp(-length(q)*3.4)*(P2*(.5+1.5*KICK));
  return c;
}`;

G.gyroid = `${W3}
float map(vec3 p){
  p.xy=rot(p.z*P3*.45)*p.xy;
  float s=mix(1.3,3.4,P1);vec3 q=p*s;
  float g=dot(sin(q),cos(q.yzx));
  float th=mix(.08,.75,P2)+.18*BASS;
  float d=(abs(g)-th)/s*.6;gM=g;
  return max(d,mix(.5,.36,P1)-length(p.xy));
}
vec3 scene(vec2 p,vec2 uv){
  float z=uFlow*.55;
  vec3 ro=vec3(.0,.0,z),rd=normalize(vec3(p*.95,1.));
  rd.xy=rot(.12*sin(uFlow*.2))*rd.xy;
  float t=march(ro,rd,.05,11.,.95);
  vec3 end=mix(uPal[1],uPal[3],.35)*(.8+.6*KICK);end=mix(end,mix(uBg,uPal[1],.35),uLight*.7);
  if(t<0.)return end;
  vec3 q=ro+rd*t,n;map(q);float g=gM;n=nrm(q,.004);
  vec3 L=normalize(vec3(.2,.6,-.5));float o=occ(q,n);
  float b=sin(q.z*2.6-uFlow*2.)*.5+.5;
  vec3 k=mix(uPal[0],uPal[2],smoothstep(-.6,.6,g+.4*sin(q.z*.7)));
  float s=hist(fract(atan(q.y,q.x)/PI*.5+.5)*.7+.03,clamp((q.z-z)/11.,0.,1.));
  vec3 c=k*(.18+.75*max(dot(n,L),0.)+.45*max(n.z,0.))*mix(.2,1.,o);
  c+=mix(uPal[1],uPal[3],.3)*mix(.2,1.5,P4)*s*s*pow(b,2.);
  c+=uPal[3]*.35*pow(1.-max(dot(n,-rd),0.),4.);
  return mix(end,c,exp(-t*t*.022));
}`;

G.stairs = `
float tile(vec2 c){vec2 q=mod(c,12.)-6.+.5;vec2 b=floor(c/12.);
  float r=max(abs(q.x),abs(q.y));float k=mod(b.x+b.y,2.)<.5?1.:-1.;
  return k*(5.5-r)*mix(.3,1.,P2);}
float hgt(vec2 c){float r=length(c-vec2(6.))*.035;
  return tile(c)+mix(0.,2.6,P3)*spec(clamp(abs(fract(c.x*.037+c.y*.021)-.5)*1.6+.02,0.,1.))+1.2*P3*sin(r*9.-uFlow*1.2);}
vec3 scene(vec2 p,vec2 uv){
  float S=mix(15.,7.,P1);
  vec3 f=normalize(vec3(1,-.95,1)),r=normalize(vec3(1,0,-1)),u=cross(f,r);
  vec2 dr=vec2(uFlow*.35);
  vec3 ro=vec3(6.+dr.x,0,6.+dr.y)-f*26.+(p.x*r+p.y*u)*S,rd=f;
  float ty=(8.5-ro.y)/rd.y;ro+=rd*max(ty,0.);
  vec2 c=floor(ro.xz),iv=1./rd.xz;vec2 td=(c+1.-ro.xz)*iv;
  float t=0.,y=ro.y,h=0.;int ax=-1;float hit=0.;vec3 q=ro;
  for(int i=0;i<64;i++){
    h=hgt(c);
    if(ro.y+rd.y*t<h&&i>0){hit=2.;q=ro+rd*t;break;}
    float te=min(td.x,td.y);
    if(ro.y+rd.y*te<h){t=(h-ro.y)/rd.y;q=ro+rd*t;hit=1.;break;}
    t=te;if(td.x<td.y){c.x+=1.;td.x+=iv.x;ax=0;}else{c.y+=1.;td.y+=iv.y;ax=1;}
  }
  float lv=clamp(h/11.+.5,0.,1.);
  vec3 top=mix(uPal[3],uPal[1],lv),l=mix(uPal[0],uPal[2],.15),d=mix(uPal[2],uBg,.45);
  vec3 k=hit<1.5?top:ax==0?l:d;
  if(hit>1.5){
    vec2 w=vec2(fract(ax==0?q.z:q.x)-.5,h-q.y);
    float dr=hash(c+17.);
    float dp=h-hgt(c-(ax==0?vec2(1,0):vec2(0,1)));
    k*=mix(1.,.72,clamp(w.y/6.,0.,1.));
    if(dr>.86&&dp>.9){float a=dp-w.y;float e=a>.45?length(vec2(w.x,a-.45))-.24:abs(w.x)-.24;
      k=mix(k,ax==0?mix(uPal[1],uPal[3],.4)*(.8+1.2*BEAT):uBg*.4,smoothstep(.03,-.0,e));}
  }else{
    vec2 g=fract(q.xz);
    float a=hgt(c+vec2(1,0))>h+.2?smoothstep(.45,1.,g.x):0.,b=hgt(c+vec2(0,1))>h+.2?smoothstep(.45,1.,g.y):0.;
    k*=1.-.3*max(a,b);
    float o=hash(c+91.);
    k=mix(k,mix(uPal[0],uPal[1],.5),step(.9,o)*KICK*.6);
  }
  float dep=clamp((3.-q.y)/9.,0.,1.);
  return mix(k,mix(uBg,uPal[2],.3),dep*mix(.35,.95,P4));
}`;

G.melt = `
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float drip(vec2 p,float f){
  float n=mix(3.2,9.,P1)*(1.+.12*f),o=f*5.3+uSeed,x=p.x*n*.5+o,i=floor(x);
  float A=uRes.y/min(uRes.x,uRes.y);
  float base=A*(.86-f*.42)+.06*sin(p.x*2.+f*2.+uFlow*.2);
  float d=base-p.y;
  for(int j=-1;j<=1;j++){
    float k=i+float(j),h=hash(k*1.7+f*31.),g=hash(k*4.1+f*13.);
    float c=(k+.5+.3*(g-.5)-o)*2./n;
    float w=(.5+.36*g)/n*mix(.7,1.15,P3);
    float L=mix(.12,1.5,P2)*h*h*(1.+.18*sin(uFlow*.45*(1.+h)+k))+.55*spec(fract(h*3.1)*.8+.02)*h;
    float y0=base-L-.06;
    float b=length(vec2(p.x-c,p.y-clamp(p.y,y0,base+.2)))-w*(1.+.28*smoothstep(y0+.22,y0,p.y));
    d=smn(d,b,.13);
    if(g>.62){float t=fract(uFlow*.12*(1.+g)+h);
      d=smn(d,length(p-vec2(c,y0-.04-t*t*2.4))-w*.75*(1.-.4*t),.06*(1.-t)+.004);}
  }
  return d;}
vec3 scene(vec2 p,vec2 uv){
  vec3 c=mix(mix(uBg,uPal[2],.3),uBg,uv.y);
  for(int i=4;i>=0;i--){
    float f=float(i)*.92-.35;
    float d=drip(p,f),e=.012;
    float s=drip(p+vec2(-.03,.05),f);
    c*=1.-.42*smoothstep(.1,-.06,s)*step(0.,d);
    if(d<.02){
      vec2 g=vec2(drip(p+vec2(e,0),f)-d,drip(p+vec2(0,e),f)-d)/e;
      float b=smoothstep(0.,-.085,d);
      vec3 n=normalize(vec3(g*(1.-b)*1.25,.45+b));
      vec3 L=normalize(vec3(-.55,.6,.6));
      vec3 k=i==4?mix(uPal[2],uBg,.45):i==3?uPal[2]:i==2?uPal[0]:i==1?uPal[1]:uPal[3];
      vec3 m=k*(.42+.68*max(dot(n,L),0.));
      float sp=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),mix(14.,70.,P4));
      m+=mix(k,vec3(1),.75)*sp*(.35+.8*P4);
      m+=k*.3*pow(1.-n.z,2.);
      c=mix(c,m,smoothstep(.006,-.006,d));
    }
  }
  return c;
}`;

G.stained = `
vec3 scene(vec2 p,vec2 uv){
  float n=floor(mix(3.,12.,P2)+.5),r=length(p),a=atan(p.y,p.x)+uFlow*.04,s=TAU/n;
  float sec=floor(a/s+.5);a=abs(mod(a+s*.5,s)-s*.5);
  vec2 q=vec2(cos(a),sin(a))*(r*(1.-.06*KICK));
  float K=mix(2.6,8.,P1);vec2 g=q*K+vec2(uSeed*3.,0.);
  vec2 i=floor(g),f=fract(g),mr,mg;float md=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec2 h=hash2(i+o);h=.5+.42*sin(uFlow*.25+TAU*h);vec2 v=o+h-f;float d=dot(v,v);if(d<md){md=d;mr=v;mg=o;}}
  float ed=9.;
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 o=mg+vec2(x,y);vec2 h=hash2(i+o);h=.5+.42*sin(uFlow*.25+TAU*h);vec2 v=o+h-f;if(dot(mr-v,mr-v)>.0001)ed=min(ed,dot(.5*(mr+v),normalize(v-mr)));}
  float h=hash(i+mg),sp=spec(.03+h*.85);
  float rg=min(abs(r-.42),min(abs(r-.98),abs(r-1.52)));
  ed=min(ed/K,rg);ed=min(ed,sin(a)*r+.004);
  float w=mix(.006,.03,P3);
  vec3 k=pal(h*1.7+floor(r*2.)*.23);
  float tex=.72+.5*fbm3(p*9.+h*20.);
  float L=exp(-r*mix(1.7,.55,P4))*1.25+.18;
  vec3 c=k*tex*(L*(.75+.45*BEAT)+1.35*sp*sp);
  c+=mix(k,vec3(1),.6)*.35*smoothstep(.05,.0,ed-w)*smoothstep(0.,.012,ed-w)*L;
  c+=mix(uPal[3],vec3(1),.4)*exp(-r*7.)*(.7+1.2*KICK);
  vec3 lead=uBg*.16+uPal[3]*.1*smoothstep(w,.0,ed)*smoothstep(0.,w*.6,ed);
  c=mix(lead,c,smoothstep(w-.003,w+.003,ed));
  float ray=pow(noise(vec2(atan(p.y,p.x)*5.,uFlow*.15)),3.);
  return glow(c,uPal[1],ray*.4*exp(-r*.8)*P4*(.6+ENERGY));
}`;

G.paper = `
float cut(vec2 p,float f,float n){
  float g=f/(n-1.),w=mix(.05,.42,P3);
  float N=(noise(p*mix(1.2,2.3,P3)+vec2(f*.83+uFlow*.06,f*1.9))-.5)*2.+.35*(noise(p*5.+f*3.)-.5)*P3;
  float a=atan(p.y,p.x);
  float R=mix(1.45,mix(.14,.5,P2),pow(g,.8))+N*w+.1*spec(.04+g*.7)*sin(a*3.+f);
  float H=mix(-1.4,mix(-.1,.8,P2),g)+N*w*1.4+.16*spec(.04+g*.7)*sin(p.x*2.+f);
  return P4>.6?p.y-H:R-length(p);}
vec3 scene(vec2 p,vec2 uv){
  float n=floor(mix(5.,13.,P1));
  vec3 bk=mix(uPal[1],uPal[3],.5);
  vec3 c=mix(bk,uPal[1],smoothstep(.0,.8,length(p)));
  float land=step(.6,P4);
  c=mix(c,mix(uPal[3],vec3(1),.35),smoothstep(.2+.02*KICK,.19,length(p-vec2(0,land*.55))));
  for(int i=13;i>=0;i--){
    float f=float(i);if(f>=n)continue;
    float g=f/(n-1.);
    float d=cut(p,f,n),s=cut(p+vec2(-.035,.06)*(1.+BASS*.5),f,n);
    vec3 k=g<.5?mix(mix(uBg,uPal[2],.35),uPal[2],g*2.):mix(uPal[2],uPal[0],g*2.-1.);
    k*=.93+.12*noise(p*vec2(140.,130.))+.05*noise(p*30.);
    float in_=smoothstep(.005,-.005,d);
    c*=1.-.5*smoothstep(.11,-.05,s)*(1.-in_);
    k+=mix(k,vec3(1),.5)*.3*smoothstep(.014,.0,abs(d+.008));
    c=mix(c,k,in_);
  }
  return c;
}`;

G.bubbles = `
vec3 sk(vec2 d){vec3 c=mix(mix(uPal[2],uBg,.3),uBg,smoothstep(-1.,1.3,d.y));
  c=mix(c,uPal[0],.5*smoothstep(.45,.8,fbm3(d*.8+uFlow*.03+uSeed)));
  return mix(c,mix(uPal[1],uPal[3],.4),.6*smoothstep(.5,.85,fbm3(d*.9-uFlow*.02+30.)));}
vec3 scene(vec2 p,vec2 uv){
  float A=uRes.y/min(uRes.x,uRes.y),W=uRes.x/min(uRes.x,uRes.y);
  vec3 c=sk(p);
  float n=floor(mix(1.,18.,P1));
  for(int i=0;i<18;i++){
    float f=float(i);if(f>=n)break;
    float h=hash(f*3.3),g=hash(f*8.1+2.);
    bool big=i==int(n)-1;
    float R=mix(.13,.4,P2)*(big?2.:.35+1.1*h*h)*(1.+.12*spec(.04+h*.7));
    vec2 o=big?vec2(.1*sin(uFlow*.2),.08*sin(uFlow*.27)):vec2((g*2.-1.)*W*1.05+.12*sin(uFlow*.5+f),(fract(hash(f*5.5)+uFlow*mix(.005,.035,P4)*(1.4-h))*2.6-1.3)*A);
    vec2 q=(p-o)/R;q*=1.+.035*sin(atan(q.y,q.x)*3.+uFlow*1.6+f)*(.5+2.*KICK);
    float r=length(q);if(r>1.02)continue;
    float z=sqrt(max(1.-r*r,0.));vec3 N=vec3(q,z);
    vec3 b=sk(o+q*R*(.2-1.05*r*r));
    float th=q.y*1.1+2.2*fbm3(q*1.5+vec2(uFlow*.12,f))+uFlow*.07;
    vec3 ir=pal(th*mix(.5,1.6,P3)+pow(r,3.)*.7);
    float fr=pow(1.-z,2.2);
    b=mix(b,ir*1.2,clamp(.12+.35*P3+fr*.75,0.,.95));
    b+=vec3(1)*(.9*smoothstep(.2,.12,length((q-vec2(-.42,.5))*rot(.7)*vec2(1.,2.1)))+.3*smoothstep(.12,.05,length(q-vec2(.45,-.52))));
    b+=ir*.8*smoothstep(.9,1.,r);
    c=mix(c,b,smoothstep(1.,.985,r));
  }
  return c;
}`;

const def = (id, name, group, tags, energy, params, values, post) => ({ id, name, group, tags, energy, params, values, post, source: G[id] });

export const SURREAL = [
  def('arches', 'Endless Arches', 'Dream worlds', 'surreal dreamy calm epic elegant warm', [0.05, 0.75], ['Spacing', 'Height', 'Ripples', 'Sun'], [0.5, 0.45, 0.25, 0.5], { bloom: 0.22, grain: 0.1 }),
  def('moons', 'Floating Moons', 'Dream worlds', 'surreal dreamy epic space vintage warm', [0.1, 0.8], ['Moons', 'Size', 'Dunes', 'Chrome'], [0.55, 0.5, 0.45, 0.35], { bloom: 0.2, grain: 0.12 }),
  def('portal', 'Portal', 'Dream worlds', 'surreal mystic epic futuristic space dark', [0.2, 0.95], ['Shape', 'Gates', 'Ripples', 'Glow'], [0.1, 0.4, 0.3, 0.5], { bloom: 0.4, grain: 0.1 }),
  def('island', 'Floating Island', 'Dream worlds', 'surreal dreamy natural calm playful epic', [0.05, 0.7], ['Rock', 'Islands', 'Tree', 'Moon'], [0.45, 0.45, 0.7, 0.55], { bloom: 0.18, grain: 0.08 }),
  def('clouds', 'Cloud Sea', 'Dream worlds', 'surreal dreamy calm natural space epic', [0, 0.65], ['Cover', 'Billow', 'Planet', 'Thunder'], [0.55, 0.45, 0.5, 0.3], { bloom: 0.25, grain: 0.1 }),
  def('stairs', 'Impossible Stairs', 'Dream worlds', 'surreal graphic playful precise modern', [0.15, 0.85], ['Zoom', 'Steps', 'Movement', 'Mist'], [0.75, 0.7, 0.35, 0.75], { bloom: 0.06, grain: 0.06 }),
  def('mushroom', 'Glow Forest', 'Living', 'surreal playful natural dreamy psychedelic night', [0.05, 0.75], ['Crowd', 'Size', 'Spores', 'Mist'], [0.5, 0.45, 0.5, 0.5], { bloom: 0.4, grain: 0.08 }),
  def('jelly', 'Jellyfish', 'Living', 'surreal calm dreamy organic liquid night', [0, 0.65], ['Swarm', 'Tentacles', 'Drift', 'Glow'], [0.45, 0.55, 0.5, 0.5], { bloom: 0.45, grain: 0.08 }),
  def('eye', 'The Eye', 'Living', 'surreal mystic intense dark psychedelic bold', [0.25, 1], ['Fibres', 'Pupil', 'Lines', 'Open'], [0.5, 0.35, 0.4, 0.6], { bloom: 0.25, grain: 0.12 }),
  def('butterfly', 'Butterfly', 'Living', 'surreal elegant organic playful dreamy', [0.05, 0.75], ['Pattern', 'One or many', 'Flutter', 'Glow'], [0.45, 0.8, 0.3, 0.5], { bloom: 0.25, grain: 0.08 }),
  def('flower', 'Glass Flower', 'Living', 'surreal elegant organic calm warm romantic', [0, 0.7], ['Petals', 'Open', 'Curl', 'Glass'], [0.35, 0.55, 0.5, 0.5], { bloom: 0.25, grain: 0.06 }),
  def('coral', 'Coral Mind', 'Living', 'surreal organic psychedelic weird artful', [0.15, 0.9], ['Folds', 'Size', 'Depth', 'Gloss'], [0.4, 0.6, 0.5, 0.5], { bloom: 0.25, grain: 0.08 }),
  def('blackhole', 'Black Hole', 'Cosmic', 'surreal space epic dark intense mystic', [0.2, 1], ['Disc', 'Angle', 'Streaks', 'Halo'], [0.55, 0.2, 0.5, 0.4], { bloom: 0.45, grain: 0.1 }),
  def('ringed', 'Ringed Planet', 'Cosmic', 'surreal space epic dreamy vintage', [0, 0.7], ['Size', 'Rings', 'Tilt', 'Bands'], [0.5, 0.55, 0.35, 0.45], { bloom: 0.25, grain: 0.12 }),
  def('infinity', 'Infinity Room', 'Cosmic', 'surreal playful dreamy party neon', [0.15, 0.95], ['Density', 'Size', 'Twist', 'Focus'], [0.45, 0.5, 0.2, 0.3], { bloom: 0.35, grain: 0.05 }),
  def('ribbon', 'Endless Ribbon', 'Sculpture', 'surreal elegant modern minimal playful', [0.05, 0.8], ['Twists', 'Width', 'Bend', 'Stripes'], [0.35, 0.5, 0.4, 0.5], { bloom: 0.2, grain: 0.06 }),
  def('cubes', 'Breaking Cube', 'Sculpture', 'surreal futuristic bold graphic intense modern', [0.35, 1], ['Pieces', 'Burst', 'Roundness', 'Metal'], [0.5, 0.5, 0.3, 0.4], { bloom: 0.25, grain: 0.06 }),
  def('bubbles', 'Soap Bubbles', 'Sculpture', 'surreal playful calm dreamy liquid light', [0, 0.65], ['Bubbles', 'Size', 'Film', 'Drift'], [0.55, 0.5, 0.5, 0.4], { bloom: 0.2, grain: 0.05 }),
  def('melt', 'Melting Paint', 'Sculpture', 'surreal playful bold graphic liquid psychedelic', [0.2, 0.95], ['Drips', 'Length', 'Thickness', 'Gloss'], [0.4, 0.5, 0.5, 0.6], { bloom: 0.1, grain: 0.04 }),
  def('gyroid', 'Living Cavern', 'Sculpture', 'surreal organic futuristic club mystic', [0.3, 1], ['Scale', 'Walls', 'Twist', 'Pulse'], [0.6, 0.35, 0.3, 0.5], { bloom: 0.35, grain: 0.08 }),
  def('stained', 'Stained Glass', 'Sculpture', 'surreal mystic artful psychedelic vintage', [0.1, 0.9], ['Pieces', 'Symmetry', 'Lead', 'Light'], [0.4, 0.45, 0.35, 0.5], { bloom: 0.35, grain: 0.05 }),
  def('paper', 'Paper Depths', 'Sculpture', 'surreal minimal artful graphic calm light playful', [0, 0.7], ['Layers', 'Opening', 'Edges', 'Cave or hills'], [0.5, 0.45, 0.4, 0], { bloom: 0.05, grain: 0.08 }),
];
