/**
 * MUSICA | GPU scene library
 *
 * Each scene is a fragment shader body (`vec3 scene(vec2 p, vec2 uv)`) or a point
 * cloud vertex body. Shared uniforms expose the song as named signals:
 *   KICK BASS MID HIGH ENERGY BEAT ATTACK BRIGHT PITCH DENSITY  0..~1
 *   spec(x)        spectrum now, x = 0 (30 Hz) .. 1 (16 kHz)
 *   hist(x, age)   spectrum `age` (0..1) through the last ~4 seconds
 *   wave(x)        oscilloscope
 * P1..P4 are the four user parameters, labelled per scene in `params`.
 */

import { SURREAL } from './scenes-surreal.js';

export const COMMON = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uRes;
uniform float uTime, uFlow, uSeed, uLight, uGain;
uniform vec4 uA, uB, uC, uP;
uniform vec4 uView;
uniform vec3 uPal[4];
uniform vec3 uBg;
uniform sampler2D uSpec, uWave;
#define KICK uA.x
#define BASS uA.y
#define MID uA.z
#define HIGH uA.w
#define ENERGY uB.x
#define BEAT uB.y
#define ATTACK uB.z
#define BRIGHT uB.w
#define PITCH uC.x
#define DENSITY uC.y
#define P1 uP.x
#define P2 uP.y
#define P3 uP.z
#define P4 uP.w
#define PI 3.14159265
#define TAU 6.2831853
float hash(float n){return fract(sin(n*127.1+uSeed)*43758.5453);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=rot(.6)*p*2.03+11.7;a*=.5;}return s;}
float fbm3(vec2 p){float a=.55,s=0.;for(int i=0;i<3;i++){s+=a*noise(p);p=rot(.6)*p*2.03+11.7;a*=.5;}return s;}
float spec(float x){return texture(uSpec,vec2(clamp(x,.006,.994),.5/128.)).r*uGain;}
float hist(float x,float age){return texture(uSpec,vec2(clamp(x,.006,.994),clamp(age,0.,1.)*127./128.+.5/128.)).r*uGain;}
float wave(float x){return texture(uWave,vec2(clamp(x,.004,.996),.5)).r*2.-1.;}
vec3 pal(float t){t=fract(t)*4.;int i=int(t);float f=smoothstep(0.,1.,fract(t));return mix(uPal[i],uPal[(i+1)%4],f);}
vec3 ramp(float t){t=clamp(t,0.,1.)*3.;if(t<1.)return mix(uBg,uPal[2],t);if(t<2.)return mix(uPal[2],uPal[0],t-1.);return mix(uPal[0],uPal[1],t-2.);}
/* light on dark backgrounds adds; on light backgrounds it tints */
vec3 glow(vec3 base,vec3 c,float a){return mix(base+c*max(a,0.),mix(base,c,clamp(a,0.,1.)),uLight);}
`;

export const FRAG_MAIN = `
uniform vec2 uSym;
out vec4 outColor;
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec2 p=(gl_FragCoord.xy*2.-uRes)/min(uRes.x,uRes.y);
  p=rot(uView.y)*p/uView.x+uView.zw;
  if(uSym.x>1.5){float n=uSym.x,a=atan(p.y,p.x)+uSym.y,s=TAU/n;a=abs(mod(a,s)-s*.5);p=length(p)*vec2(cos(a),sin(a));}
  else if(uSym.x>.5){p.x=abs(p.x);}
  outColor=vec4(max(scene(p,uv),0.),1.);
}`;

const S = {};

S.silk = `
vec3 field(vec2 q,float t){
  vec2 w=q;
  for(int i=1;i<6;i++){float f=float(i);w+=(.18+P3*.55+.12*BASS)*sin(w.yx*vec2(1.25,1.6)*(f*.6+.4)+t*vec2(1.1,-.8)+f*vec2(1.7,2.9)+uSeed)/f*1.6;}
  return vec3(sin(w.x*1.6+w.y*.9+t*.3)*.5+.5,w);
}
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.22;
  vec2 q=rot(.55)*p*mix(.45,1.5,P1);
  float e=.012;
  vec3 f=field(q,t);
  float dx=field(q+vec2(e,0),t).x-f.x,dy=field(q+vec2(0,e),t).x-f.x;
  vec3 n=normalize(vec3(-dx,-dy,e*2.2));
  vec3 l=normalize(vec3(-.5,.7,.75));
  float d=clamp(dot(n,l),0.,1.);
  float s=pow(clamp(dot(n,normalize(l+vec3(0,0,1))),0.,1.),mix(12.,70.,P4));
  float k=sin(f.y*.8-f.z*.5+t)*.5+.5;
  vec3 c=mix(uPal[2],uPal[0],smoothstep(.1,.75,k));
  c=mix(c,uPal[1],smoothstep(.55,1.,f.x*.6+k*.5));
  c=mix(uBg,c,.16+.95*d*mix(1.,smoothstep(0.,.6,f.x),.6));
  c+=uPal[3]*s*(.28+.5*HIGH)*(.4+P4)*mix(1.,.35,uLight);
  return c;
}`;

S.mercury = `
float map(vec3 p){
  float t=uFlow*.55;
  float d=length(p)-.62-.12*KICK;
  float k=mix(.18,.5,P3);
  for(int i=0;i<5;i++){
    float f=float(i),r=.36+.5*P2+.25*spec(.05+f*.13);
    vec3 c=r*vec3(sin(t*(.7+f*.13)+f*2.4),cos(t*(.9-f*.07)+f*1.7),sin(t*.6+f*3.1))*vec3(1,1.15,.6);
    float s=length(p-c)-(.2+.16*spec(.03+f*.09));
    float h=clamp(.5+.5*(s-d)/k,0.,1.);d=mix(s,d,h)-k*h*(1.-h);
  }
  return d+.025*P1*sin(9.*p.x+t*2.)*sin(8.*p.y-t)*sin(9.*p.z)*(1.+3.*BASS);
}
vec3 env(vec3 d){
  float a=d.y*.5+.5;
  vec3 c=mix(uBg*.7,uPal[2]*.55,smoothstep(.1,.9,a));
  c+=uPal[0]*1.1*smoothstep(.55,.95,sin(d.x*2.6+uFlow*.25)*.5+.5)*smoothstep(-.3,.6,d.y);
  c+=uPal[1]*1.2*smoothstep(.86,1.,dot(d,normalize(vec3(.6,.55,.5))));
  c+=uPal[3]*1.5*smoothstep(.93,.98,dot(d,normalize(vec3(-.7,.5,.3))));
  c+=uPal[0]*.6*smoothstep(.75,1.,dot(d,normalize(vec3(-.2,-.9,.4))));
  return c;
}
vec3 scene(vec2 p,vec2 uv){
  vec3 bg=mix(uBg,mix(uBg,uPal[2],.32),smoothstep(1.7,.1,length(p-vec2(0,.1))));
  vec3 ro=vec3(0,0,3.2),rd=normalize(vec3(p*.62,-1.75));
  float t=1.6,d=1.,m=9.;
  for(int i=0;i<56;i++){d=map(ro+rd*t);m=min(m,d);if(d<.003||t>5.)break;t+=d*.82;}
  if(d>=.02)return glow(bg,uPal[0],.32*exp(-m*7.)*(.5+BEAT));
  vec3 q=ro+rd*t;vec2 e=vec2(.006,0);
  vec3 n=normalize(vec3(map(q+e.xyy)-map(q-e.xyy),map(q+e.yxy)-map(q-e.yxy),map(q+e.yyx)-map(q-e.yyx)));
  float fr=pow(1.-clamp(dot(n,-rd),0.,1.),3.);
  vec3 c=env(reflect(rd,n))*(.75+.5*fr);
  c+=pal(fr*1.2+n.y*.3+uFlow*.05)*fr*.65*(.4+P4);
  return c;
}`;

S.aurora = `
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.16;
  vec3 c=mix(uBg,mix(uBg,uPal[2],.45),smoothstep(1.1,-.9,p.y));
  vec2 g=p*26.;vec2 id=floor(g);float h=hash(id);
  vec2 o=hash2(id+7.)-.5;
  c=glow(c,uPal[3],step(.93,h)*smoothstep(.09,.0,length(fract(g)-.5-o*.7))*(.4+.6*sin(uTime*2.+h*90.))*(.5+HIGH));
  for(int i=0;i<4;i++){
    float f=float(i),x=p.x*mix(.6,1.7,P1)+f*1.7;
    float bend=(noise(vec2(x*.8+t*(1.+f*.3),f*7.+t*.7))-.5)*2.;
    float base=-.35+f*.23+bend*(.38+P3*.5);
    float n=noise(vec2(x*5.+bend*3.,t*3.+f*9.))*.6+noise(vec2(x*17.+bend*6.,t*5.))*.4;
    float s=spec(fract(abs(p.x)*.35+f*.21));
    float y=p.y-base;
    float len=mix(.35,1.1,P2)*(.55+.8*s+.4*ENERGY);
    float a=smoothstep(0.,.045,y)*exp(-max(y,0.)/len*2.6)*(.35+.9*n)*(.4+.95*s+.35*BASS);
    c=glow(c,mix(uPal[int(mod(f,2.))],uPal[1+int(mod(f,2.))*2],smoothstep(0.,len,y))*mix(1.,.8,f/4.),a*.62);
  }
  float hill=-.92+.1*fbm3(vec2(p.x*1.6+uSeed,3.));
  c=mix(c,uBg*.45,smoothstep(.012,-.012,p.y-hill)*step(P4,.95));
  return c;
}`;

S.halo = `
vec3 scene(vec2 p,vec2 uv){
  float r=length(p),a=atan(p.x,p.y);
  float x=abs(a)/PI;
  vec3 c=mix(uBg,mix(uBg,uPal[2],.4),smoothstep(1.5,.2,r)*(.4+.6*ENERGY));
  float px=2.2/min(uRes.x,uRes.y);
  float R=mix(.34,.62,P2)+.045*KICK;
  float N=mix(6.,22.,P1);
  for(int i=0;i<22;i++){
    float f=float(i);if(f>=N)break;
    float g=f/N;
    float h=hist(pow(x,.85)*.82+.02,g*.42);
    float rr=R+g*mix(.25,.75,P3)+h*(.3-.12*g)+.012*sin(a*3.+uFlow+f*.4);
    float d=abs(r-rr);
    float w=px*(1.1+1.6*(1.-g));
    vec3 k=mix(uPal[1],mix(uPal[0],uPal[2],g),smoothstep(0.,.55,g));
    c=glow(c,k,smoothstep(w,0.,d)*(1.-g)*(.65+.6*h)+.0035/(d+.012)*(1.-g)*(.18+.5*BEAT));
  }
  float core=smoothstep(R*.97,R*.96,r);
  c=mix(c,uBg*mix(.35,1.,uLight),core*(1.-P4*.75));
  c=glow(c,uPal[0],core*smoothstep(R*.2,R,r)*.22*(.3+BASS));
  return c;
}`;

S.ridge = `
vec3 scene(vec2 p,vec2 uv){
  float A=uRes.y/min(uRes.x,uRes.y),W=uRes.x/min(uRes.x,uRes.y);
  float N=floor(mix(22.,58.,P1));
  float span=mix(1.3,1.7,P2)*min(A,1.25),px=2./min(uRes.x,uRes.y);
  vec3 c=uBg;
  float w=min(W*.82,1.15);
  float x=p.x/w;
  float env=pow(max(0.,1.-x*x),mix(3.2,1.1,P4));
  for(int i=0;i<58;i++){
    float f=float(i);if(f>=N)break;
    float g=f/(N-1.);
    float y0=-span*.5+g*span-.06;
    float s=hist(abs(x)*.62+.03+.05*sin(f*2.1),g*.75);
    float n=noise(vec2(x*11.+f*3.7,f+uFlow*.6));
    float h=(s*s*1.3+s*.25)*env*mix(.15,.62,P3)*(.55+n*.9)+n*.008*env;
    float d=p.y-(y0+h);
    if(d<px*1.4){
      float line=smoothstep(px*1.5,px*.35,abs(d))*step(abs(x),1.);
      vec3 k=mix(uPal[3],mix(uPal[0],uPal[1],g),smoothstep(0.,.35,h+.2*g));
      vec3 fill=mix(uBg,mix(uBg,uPal[2],.55),clamp(h*1.6,0.,1.)*exp(d*7.));
      if(abs(x)<1.)c=mix(fill,k,line*(.55+.6*s));
      break;
    }
  }
  return c;
}`;

S.terrain = `
float hgt(vec2 q){
  float a=clamp((q.y+.2)/9.,0.,1.);
  float x=abs(q.x)*.19;
  float s=hist(x*.9+.02,a*.95);
  return s*s*(.35+1.5*smoothstep(.15,2.2,abs(q.x)))*mix(.45,1.5,P3)+.09*noise(q*2.2+vec2(0,uFlow*2.))*(.3+P1);
}
vec3 scene(vec2 p,vec2 uv){
  vec3 ro=vec3(.35*sin(uFlow*.1),.95+P2*.6,-1.4),rd=normalize(vec3(p.x,p.y-.28-P2*.12,1.55));
  float hz=rd.y;
  vec3 sky=mix(mix(uBg,uPal[2],.75),uBg,smoothstep(-.02,.55,hz));
  vec2 sp=vec2(rd.x,rd.y-.13)/rd.z;float sr=length(sp);
  float R=.2+.025*KICK;
  float disc=smoothstep(R,R-.006,sr);
  float cut=P4>.5?smoothstep(.0,.004,abs(fract(sp.y*22.-uFlow*.25)-.5)-.5+clamp((sp.y+R)/R*.42,0.,.5)):1.;
  sky=mix(sky,mix(uPal[0],uPal[1],smoothstep(-R,R,sp.y)),disc*cut);
  sky=glow(sky,uPal[0],.055/(sr+.09)*(.35+.6*BASS));
  vec3 c=sky;
  if(hz<.25){
    float t=.4,d=0.;bool hit=false;
    for(int i=0;i<72;i++){vec3 q=ro+rd*t;d=q.y-hgt(q.xz);if(d<.004*t){hit=true;break;}if(t>10.)break;t+=d*.42+.012;}
    if(hit){
      vec3 q=ro+rd*t;float e=.03;
      vec3 n=normalize(vec3(hgt(q.xz-vec2(e,0))-hgt(q.xz+vec2(e,0)),2.*e,hgt(q.xz-vec2(0,e))-hgt(q.xz+vec2(0,e))));
      float h=q.y;
      vec3 k=mix(uBg,uPal[2],.35+.5*clamp(n.y,0.,1.)*h);
      k=mix(k,uPal[0],clamp(h*1.1,0.,1.)*.7);
      k+=uPal[1]*pow(clamp(dot(reflect(rd,n),normalize(vec3(0,.25,1))),0.,1.),9.)*.6*mix(1.,.3,uLight);
      vec2 g=abs(fract(q.xz*vec2(4.,4.)+vec2(0,uFlow*1.2))-.5)/fwidth(q.xz*4.+vec2(0,uFlow*1.2));
      float ln=1.-min(min(g.x,g.y),1.);
      k=glow(k,mix(uPal[0],uPal[3],clamp(h,0.,1.)),ln*(.2+.7*h)*smoothstep(8.,1.,t));
      c=mix(k,sky,smoothstep(2.5,9.5,t));
    }
  }
  return c;
}`;

S.tunnel = `
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.5;
  p+=.16*vec2(sin(t*.7),cos(t*.53));
  float sides=floor(mix(3.,9.,P4)+.5);
  float a=atan(p.y,p.x)+.15*t;
  float r=length(p);
  float s=TAU/sides,am=mod(a,s)-s*.5;
  float rr=P4>.92?r:r*cos(am)/cos(s*.5)*1.04;
  float z=mix(.35,.8,P2)/max(rr,.02);
  float age=clamp(z*.11,0.,1.);
  float x=abs(fract(a/TAU*2.+.5)*2.-1.);
  float h=hist(x*.75+.03,age);
  float tw=a+z*mix(0.,.45,P3);
  float ring=fract(z*mix(1.2,3.2,P1)+t*1.6);
  float w=fwidth(z*mix(1.2,3.2,P1));
  float line=smoothstep(.06+w,.0,abs(ring-.5)-.012);
  float rib=smoothstep(.055+fwidth(tw)*3.,.0,abs(fract(tw/TAU*sides*2.)-.5)-.01);
  float fade=smoothstep(.02,.5,rr)*exp(-z*.09);
  vec3 k=pal(z*.045+t*.05+x*.18);
  vec3 c=mix(uBg,mix(uBg,uPal[2],.6),fade*(.35+.5*h));
  c=glow(c,k,(line*(.3+1.6*h)+rib*(.12+.6*h))*fade);
  c=glow(c,k,h*h*fade*.7);
  c=glow(c,mix(uPal[1],uPal[3],.5),(.02+.05*KICK)/(r+.05)*.8);
  return c;
}`;

S.nebula = `
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.07;
  vec3 c=uBg;
  for(int L=0;L<3;L++){
    float f=float(L),z=fract(t*.55+f/3.);
    vec2 g=rot(f*1.3)*p*mix(17.,3.,z)+f*31.;vec2 id=floor(g);float h=hash(id);vec2 o=(hash2(id+3.)-.5)*.75;
    float d=length(fract(g)-.5-o);
    c=glow(c,mix(uPal[3],uPal[1],hash(id+9.)),step(.8,h)*(.0022/(d*d+.0012))*sin(z*PI)*(.35+.9*HIGH)*.35);
  }
  vec2 q=p*mix(.55,1.5,P2);
  q=rot(.35*length(p)*(P4*2.-.3)+t)*q;
  vec2 w=vec2(fbm(q+t+uSeed),fbm(q*1.2-t+5.2));
  vec2 v=vec2(fbm(q*1.1+w*(1.2+1.6*P3)+1.7+t*1.4),fbm(q+w*2.+8.3-t));
  float n=fbm(q*1.3+v*(1.4+BASS*.5));
  float dens=smoothstep(mix(.52,.28,P1),.95,n+.12*ENERGY);
  vec3 k=mix(uPal[2],uPal[0],smoothstep(.25,.7,v.x));
  k=mix(k,uPal[1],smoothstep(.45,.8,w.y+v.y*.3));
  c=mix(c,mix(uBg,k,.85),dens*.9);
  c=glow(c,k,pow(dens,2.2)*(.55+1.1*BASS)*.8);
  float r=length(p);
  c=glow(c,mix(uPal[1],uPal[3],.6),.03/(r*r+.05)*(.16+.75*KICK)*dens);
  return c;
}`;

S.ink = `
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.1;
  vec2 q=p*mix(.6,1.7,P2)+uSeed;
  vec2 a=vec2(fbm(q+vec2(0,t)),fbm(q+vec2(5.2,-t*.8)));
  vec2 b=vec2(fbm(q+3.4*a*(.5+P3)+vec2(1.7,9.2)+t*.5),fbm(q+3.4*a*(.5+P3)+vec2(8.3,2.8)-t*.4));
  float f=fbm(q+3.6*b*(.7+.35*BASS));
  float e=mix(.18,.02,P4);
  float th=mix(.68,.42,P1)-.08*ENERGY;
  float m1=smoothstep(th-e,th+e,f);
  float m2=smoothstep(th+.09-e,th+.09+e,f+b.x*.12);
  float m3=smoothstep(.55,.55+e*2.,a.y+.18*MID);
  vec3 c=mix(uBg,mix(uBg,uPal[1],mix(.35,.1,uLight)),smoothstep(.2,.8,b.y));
  c=mix(c,mix(uPal[1],uPal[2],b.x),m3*mix(.85,.45,uLight)*(1.-m1*.5));
  c=mix(c,uPal[0],m1);
  c=mix(c,mix(uPal[2],uBg,.15),m2*.85);
  float edge=smoothstep(.05,.0,abs(f-th));
  c=mix(c,uPal[3],edge*.35*(.3+HIGH));
  return c+(hash(gl_FragCoord.xy)-.5)*.03;
}`;

S.fluted = `
vec3 blobs(vec2 p,float t){
  vec3 c=uBg;
  float A=max(1.,uRes.y/uRes.x)*.75;
  for(int i=0;i<5;i++){
    float f=float(i);
    vec2 o=vec2(sin(t*(.5+f*.11)+f*2.1+uSeed),cos(t*(.4+f*.09)+f*1.3)*A)*(.55+.12*f);
    float s=spec(.04+f*.17);
    float r=(.55+.4*P2)*(.7+.75*s);
    float d=length(p-o)/r;
    c=mix(c,i==4?uPal[3]:uPal[i%3],smoothstep(1.25,.05,d)*(.55+.5*s));
  }
  return c;
}
vec3 scene(vec2 p,vec2 uv){
  float n=mix(5.,26.,P1);
  vec2 q=rot(P4*PI*.5)*p;
  float x=q.x*n*.5,k=fract(x)-.5;
  float bend=k*abs(k)*2.;
  q.x=(floor(x)+.5+bend*(1.+6.*P3)*(1.+.8*BASS))/(n*.5);
  q.y+=.04*sin(floor(x)*1.7+uFlow)*(MID+.2);
  vec2 back=rot(-P4*PI*.5)*q;
  vec3 c=blobs(back,uFlow*.55);
  vec3 c2=blobs(back+vec2(.03,0),uFlow*.55);
  c=vec3(c.r,mix(c.g,c2.g,.5),c2.b);
  float sh=smoothstep(.5,.32,abs(k));
  c*=mix(mix(.72,.9,uLight),1.,sh);
  c+=(uPal[3]*.16+.04)*smoothstep(.12,.0,abs(k+.27))*(.6+HIGH)*mix(1.,.4,uLight);
  return c;
}`;

S.mesh = `
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.28;
  vec2 q=p*mix(.65,1.5,P2);
  q+=(.18+.5*P3)*vec2(sin(q.y*2.1+t+uSeed),cos(q.x*1.9-t*.8));
  q+=.14*vec2(sin(q.y*4.3-t*1.2),cos(q.x*3.7+t))*(.6+BASS);
  float a=sin(q.x*1.3+t*.7)*.5+.5,b=sin(q.y*1.2-t*.5+q.x*.6)*.5+.5,d=sin(length(q-.4)*2.1-t)*.5+.5;
  vec3 c=mix(uPal[2],uPal[0],smoothstep(.1,.9,a));
  c=mix(c,uPal[1],smoothstep(.35,1.,b)*(.75+.3*MID));
  c=mix(c,uPal[3],smoothstep(.45,1.,a*b+.3*KICK)*.6);
  c=mix(c,uBg,smoothstep(.45,1.05,d)*mix(.2,1.,P4));
  float g=hash(gl_FragCoord.xy+fract(uTime)*61.);
  return c+(g-.5)*mix(.02,.16,P1);
}`;

S.fractal = `
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.3,r0=length(p);
  vec2 q=rot(t*.12)*p*mix(.55,1.2,P2);
  vec3 c=uBg;
  for(int i=0;i<5;i++){
    float f=float(i),s=spec(.04+f*.19);
    q=abs(rot(.35*P4+.12*sin(t*.3+f))*q);
    q=fract(q*mix(1.25,1.75,P3))-.5;
    float d=length(q)*exp(-r0*.75);
    d=abs(sin(d*(7.+2.*P3)+t+f*.4)/8.);
    float g=pow(.0065*mix(.6,1.7,P1)*(1.+1.4*s+.5*KICK)/(d+.0012),1.25);
    vec3 k=pal(r0*.22+f*.19-t*.12);
    c=glow(c,k,min(g,1.6)*(.3+.75*s)*exp(-f*.12));
  }
  return mix(c,uBg,smoothstep(1.1,2.6,r0)*.8);
}`;

S.pillars = `
float bh(vec2 id){
  float r=length(id+.5);
  float s=hist(clamp(hash(id*1.7+uSeed)*.5+r*.045,0.,.95),clamp(r*.035*(.3+P3*1.6),0.,1.));
  float n=noise(id*.35+uFlow*.25);
  return .12+(s*s*1.3+n*n*.55)*mix(1.2,3.6,P2);
}
vec3 scene(vec2 p,vec2 uv){
  float an=uFlow*.09+.7;
  vec3 ta=vec3(0,.3,0),ro=vec3(9.*cos(an),6.2,9.*sin(an));
  vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  float zoom=mix(4.6,2.1,P1);
  ro+=(r*p.x+u*p.y)*zoom;
  vec3 rd=f;
  float t=(ro.y-4.4)/-rd.y;t=max(t,0.);
  vec3 q=ro+rd*t;
  vec2 id=floor(q.xz),st=sign(rd.xz),dl=1./abs(rd.xz);
  vec2 sd=(st*(id-q.xz)+st*.5+.5)*dl;
  vec3 c=mix(uBg,uPal[2],.12),n=vec3(0,1,0);float tt=0.;bool hit=false;float h=0.;
  for(int i=0;i<44;i++){
    h=bh(id);
    float te=min(sd.x,sd.y);
    float y0=q.y+rd.y*tt,y1=q.y+rd.y*te;
    if(y0<h){hit=true;break;}
    if(y1<h){tt=(h-q.y)/rd.y;n=vec3(0,1,0);hit=true;break;}
    tt=te;
    if(sd.x<sd.y){sd.x+=dl.x;id.x+=st.x;n=vec3(-st.x,0,0);}else{sd.y+=dl.y;id.y+=st.y;n=vec3(0,0,-st.y);}
  }
  if(hit){
    vec3 w=q+rd*tt;vec2 fp=fract(w.xz)-.5;
    float hh=clamp((h-.12)/mix(1.2,3.6,P2),0.,1.);
    vec3 top=mix(mix(uBg,uPal[2],.3),mix(uPal[2],mix(uPal[0],uPal[1],smoothstep(.4,.9,hh)),smoothstep(.15,.5,hh)),smoothstep(.0,.25,hh));
    float lum=n.y>.5?1.:(abs(n.x)>.5?.42:.2);
    c=top*lum;
    if(n.y<.5)c=mix(uBg*.6,c,smoothstep(0.,1.3,w.y)*.85+.15);
    float e=n.y>.5?max(abs(fp.x),abs(fp.y)):max(abs(n.x)>.5?abs(fp.y):abs(fp.x),0.);
    c=mix(c,uBg*.5,smoothstep(.44,.49,e)*mix(.8,.3,P4));
    if(n.y>.5)c=glow(c,uPal[3],smoothstep(.55,1.,hh)*.7+.12*BEAT*hh);
    c=mix(c,uBg,smoothstep(6.,13.,length(w.xz)));
  }
  return c;
}`;

S.orb = `
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.7;
  float R=mix(.45,.72,P2)*(1.+.1*KICK);
  float a=atan(p.y,p.x);
  float wob=.022*(1.+3.*P3)*(sin(a*3.+t)*BASS+sin(a*5.-t*1.3)*MID*.7+sin(a*2.+t*.6)*.4);
  float r=length(p)/(R+wob);
  vec3 bg=mix(uBg,mix(uBg,uPal[2],.42),smoothstep(2.,.2,length(p)));
  bg=glow(bg,uPal[0],exp(-max(r-1.,0.)*4.2)*(.13+.42*ENERGY));
  if(r>1.02)return bg;
  float z=sqrt(max(0.,1.-r*r));
  vec3 n=vec3(p/(R+wob),z);
  vec2 q=n.xy*(1.+.45*(1.-z));
  vec3 c=mix(uBg,uPal[2],.35+.3*n.y);
  for(int i=0;i<4;i++){
    float f=float(i);
    float s=spec(.05+f*.2);
    float y=q.y+(.32+.35*s)*sin(q.x*(1.7+f*.55+P1*2.)+t*(1.+f*.23)+f*1.9)*(1.-r*r*.6)+(f-1.5)*.13;
    float w=.1+.18*s;
    c=mix(c,i==3?uPal[3]:uPal[i%2],smoothstep(w*2.4,.0,abs(y))*(.4+.65*s));
    c=glow(c,i==3?uPal[3]:uPal[i%2],.012/(abs(y)+.02)*(.3+s)*.75);
  }
  float fr=pow(1.-z,2.6);
  c=glow(c,mix(uPal[1],uPal[3],.5),fr*(.55+P4*.7));
  c+=vec3(1)*pow(clamp(dot(n,normalize(vec3(-.45,.6,.75))),0.,1.),46.)*.5;
  c+=uPal[3]*pow(clamp(dot(n,normalize(vec3(.5,-.7,.4))),0.,1.),9.)*.14;
  return mix(c,bg,smoothstep(.985,1.012,r));
}`;

S.halftone = `
vec3 scene(vec2 p,vec2 uv){
  float n=mix(12.,46.,P1);
  mat2 m=rot(P4*PI*.25);
  vec2 g=m*p*n*.5;
  vec2 id=floor(g),f=fract(g)-.5;
  vec2 c0=(id+.5)*m/(n*.5);
  float r=length(c0);
  float s=hist(clamp(r*.45,0.,.95)*.8+.02,clamp(r*.18,0.,1.));
  float w=sin(r*mix(3.,11.,P3)-uFlow*2.4)*.5+.5;
  float sz=.05+.46*clamp(s*1.05*(.45+.75*w)+.2*KICK*smoothstep(1.,0.,r),0.,1.)*mix(.7,1.25,P2);
  float d=length(f),aa=fwidth(g.x)*1.1;
  vec3 k=mix(mix(uPal[2],uPal[0],smoothstep(.08,.35,sz)),uPal[1],smoothstep(.32,.5,sz));
  return mix(uBg,k,smoothstep(sz+aa,sz-aa,d));
}`;

S.contour = `
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.09;
  vec2 q=p*mix(.7,2.,P2)+vec2(t*.6,uSeed);
  q*=.8;float h=mix(noise(q*1.3+3.*P3*vec2(noise(q*.9+t),noise(q*.9-t+4.))),fbm3(q+t),.45);
  h+=.13*KICK*exp(-dot(p,p)*1.6)+.09*spec(length(p)*.35)*ENERGY;
  float N=mix(9.,34.,P1);
  float v=h*N-uTime*.12;
  float w=fwidth(v);
  float l=smoothstep(1.35*w,.25*w,abs(fract(v)-.5));
  float major=step(.5,fract(floor(v)/4.+.01)*4.<1.?1.:0.);
  float s=spec(clamp((h-.2)*1.3,0.,1.));
  vec3 c=mix(uBg,mix(uBg,mix(uPal[2],uPal[0],h),.6),smoothstep(.3,.85,h)*P4*(.5+.6*ENERGY));
  vec3 k=mix(uPal[2],mix(uPal[0],uPal[1],smoothstep(.45,.8,h)),smoothstep(.2,.5,h));
  return mix(c,mix(k,uPal[3],s*.55),l*(.35+.3*major+.75*s));
}`;

S.beams = `
vec3 scene(vec2 p,vec2 uv){
  float A=uRes.y/min(uRes.x,uRes.y);
  float t=uFlow*.5;
  float haze=.5+.8*fbm3(p*vec2(1.2,1.7)+vec2(t*.3,-t*.16));
  vec3 c=mix(uBg,mix(uBg,uPal[2],.45),smoothstep(-A,A,-p.y)*.7);
  float n=floor(mix(4.,11.,P1));
  for(int i=0;i<11;i++){
    float f=float(i);if(f>=n)break;
    float g=n>1.?f/(n-1.)*2.-1.:0.;
    float s=spec(.03+abs(g)*.75);
    vec2 o=vec2(g*1.05,-A-.12);
    float an=g*.35*(P3*2.-.4)+.42*sin(t*(.7+.09*f)+f*1.1)*(.35+P3);
    vec2 d=p-o;
    vec2 dir=vec2(sin(an),cos(an));
    float al=dot(d,dir),pe=abs(dot(d,vec2(dir.y,-dir.x)));
    float w=.012+al*mix(.035,.15,P2);
    float b=smoothstep(w,0.,pe)*smoothstep(0.,.15,al)*exp(-al*.42);
    float core=exp(-pe*pe/(w*w*.09));
    c=glow(c,pal(f*.25),b*haze*(.12+1.25*s*s+.25*BEAT)*(.75+core));
    c=glow(c,uPal[3],.0045/(dot(d,d)+.008)*(s+.15));
  }
  float fl=smoothstep(-A+.22,-A-.05,p.y);
  c=glow(c,uPal[0],fl*fl*.35*(.4+KICK));
  return c;
}`;

S.hyperspace = `
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.55;
  p+=.05*vec2(sin(t*.4),cos(t*.33));
  float r=length(p),a=atan(p.y,p.x)/TAU+.5;
  vec3 c=mix(uBg,mix(uBg,uPal[2],.5),smoothstep(1.4,0.,r)*(.35+.6*ENERGY));
  float len=mix(.05,.42,P2)*(.6+1.1*BASS);
  for(int i=0;i<5;i++){
    float f=float(i);
    float n=floor(mix(40.,120.,P1)+f*17.);
    float x=a*n+f*.37,id=floor(x);
    float h=hash(id+f*91.7);
    float z=fract(h*17.3+t*(.25+.5*hash(id*1.3+f)));
    float rr=pow(z,mix(1.6,3.2,P3))*2.1;
    float l=len*z*z+.004;
    float d=r-rr;
    float seg=smoothstep(-l,0.,d)*smoothstep(.008+.004*z,0.,d);
    float across=abs(fract(x)-.5)*r*TAU/n;
    float w=.0012+.0052*z*h;
    float s=spec(h*.85);
    c=glow(c,mix(uPal[int(h*3.99)],uPal[3],.25),seg*smoothstep(w*1.8,0.,across)*z*(.5+1.5*s)*1.4);
  }
  c=glow(c,mix(uPal[0],uPal[1],.5),.018/(r+.03)*(.25+KICK)*mix(.4,1.4,P4));
  return c;
}`;

S.strings = `
vec3 scene(vec2 p,vec2 uv){
  float px=2./min(uRes.x,uRes.y),W=max(1.,uRes.x/uRes.y);
  float x=uv.x,env=pow(sin(PI*clamp(x,0.,1.)),mix(.35,1.6,P4));
  vec3 c=mix(uBg,mix(uBg,uPal[2],.35),smoothstep(.9,0.,abs(p.y))*(.35+.5*ENERGY));
  float N=mix(8.,34.,P1);
  float wv=wave(x);
  for(int i=0;i<34;i++){
    float f=float(i);if(f>=N)break;
    float g=f/N,k=g*2.-1.;
    float s=spec(.03+g*.75);
    float y=k*mix(.02,.55,P2)*(.4+.6*env)
      +env*(.2+.3*P3)*(.35+s)*sin(x*(5.+3.*P3)+uFlow*(.5+.25*g)+f*.21)*.8
      +env*wv*(.1+.3*s)*(1.-abs(k)*.5);
    float d=abs(p.y-y);
    vec3 col=mix(uPal[0],mix(uPal[1],uPal[2],smoothstep(.5,1.,g)),smoothstep(0.,.5,g));
    c=glow(c,col,smoothstep(px*1.5,px*.2,d)*(.3+.9*s)*(.25+.75*env)+.0011/(d+.006)*(s+.1)*env);
  }
  return c;
}`;

S.iridescent = `
vec3 scene(vec2 p,vec2 uv){
  float t=uFlow*.13;
  vec2 q=p*mix(.5,1.4,P2);
  vec2 w=vec2(fbm3(q*1.3+t+uSeed),fbm3(q*1.3-t+7.));
  float h=fbm(q*1.1+w*(1.+2.2*P3)+vec2(-t,t*.6));
  float e=.02;
  float hx=fbm(q*1.1+vec2(e,0)+w*(1.+2.2*P3)+vec2(-t,t*.6))-h,hy=fbm(q*1.1+vec2(0,e)+w*(1.+2.2*P3)+vec2(-t,t*.6))-h;
  vec3 n=normalize(vec3(-hx,-hy,e*.8));
  float th=h*mix(1.5,5.,P1)+n.x*.35+n.y*.25+.25*MID;
  vec3 film=pal(th);
  float sh=.35+.65*clamp(dot(n,normalize(vec3(.4,.6,.8))),0.,1.);
  vec3 c=mix(uBg,film,sh*(.72+.3*ENERGY));
  float s=pow(clamp(dot(n,normalize(vec3(-.35,.55,1.))),0.,1.),mix(20.,90.,P4));
  c+=mix(uPal[3],vec3(1),.4)*s*(.35+.55*HIGH);
  c=mix(c,uBg*.5,smoothstep(.62,.2,h)*.55*(1.-uLight));
  return c;
}`;

/** Point-cloud scenes: vertex body sets `vec3 q` (position) and `vec3 col`, `float sz`, `float al`. */
export const POINT_VERT = `
out vec4 vCol;
void main(){
  float id=float(gl_VertexID),N=float(uCount);
  vec3 q=vec3(0),col=uPal[0];float sz=1.,al=.6;
  place(id,N,q,col,sz,al);
  float ang=uView.y;
  q.xy=rot(ang)*q.xy;
  float d=3.4/(3.4+q.z);
  vec2 s=q.xy*d*uView.x+uView.zw;
  s*=min(uRes.x,uRes.y)/uRes;
  gl_Position=vec4(s,0,1);
  float ps=sz*d*min(uRes.x,uRes.y)/900.;
  gl_PointSize=clamp(ps,1.8,64.);
  vCol=vec4(col,al*clamp(d*d*.8,0.,1.3)*clamp(ps/1.8,.45,1.));
}`;

export const POINT_FRAG = `#version 300 es
precision highp float;
in vec4 vCol;out vec4 outColor;
void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,r);outColor=vec4(vCol.rgb,1.)*vCol.a*a*a;}`;

S.swarm = `
vec3 shape(int k,float a,float b){
  if(k==0){float y=1.-2.*b,r=sqrt(max(0.,1.-y*y));return vec3(cos(a)*r,y,sin(a)*r)*.95;}
  if(k==1){float v=b*TAU;return vec3((.72+.3*cos(v))*cos(a),.3*sin(v),(.72+.3*cos(v))*sin(a));}
  if(k==2){float y=b*2.-1.;return vec3(.55*cos(a+y*3.)*(1.-.3*y*y),y*1.15,.55*sin(a+y*3.));}
  float r=sqrt(b)*1.35;return vec3(cos(a)*r,.18*sin(r*6.-uFlow*1.5),sin(a)*r);
}
void place(float id,float N,out vec3 q,out vec3 col,out float sz,out float al){
  float b=(id+.5)/N,a=id*2.39996323;
  float m=P4*3.999+uFlow*.09;int k=int(mod(m,4.));float f=smoothstep(.62,1.,fract(m));
  q=mix(shape(k,a,b),shape((k+1)%4,a,b),f);
  float s=spec(fract(b*3.)*.8+.02);
  vec3 n=normalize(q+1e-4);
  float w=sin(q.x*4.+uFlow)*sin(q.y*4.-uFlow*.8)*sin(q.z*4.+uFlow*.6);
  q+=n*(s*s*(.12+.75*P3)+.1*KICK+w*.09*(1.+2.*BASS));
  q.xz=rot(uFlow*.22)*q.xz;q.yz=rot(.42)*q.yz;
  q*=mix(.7,1.15,P2);
  col=mix(mix(uPal[2],uPal[0],smoothstep(.0,.35,s)),uPal[1],smoothstep(.3,.8,s));
  col=mix(col,uPal[3],smoothstep(.75,1.1,s)*.7);
  sz=3.6+6.*s;al=.5+.8*s;
}`;

S.galaxy = `
void place(float id,float N,out vec3 q,out vec3 col,out float sz,out float al){
  float h=hash(id*.0137),g=hash(id*.0271+3.),e=hash(id*.0419+7.);
  float r=pow(h,1.45)*1.75+.03;
  float arms=floor(mix(2.,6.,P4)+.5);
  float s=hist(clamp(r*.42,0.,.95),clamp(r*.12,0.,1.));
  float a=floor(g*arms)/arms*TAU+r*mix(1.,4.4,P3)+(e-.5)*mix(1.5,.5,h)*(1.3-r*.4);
  a-=uFlow*.42/(.35+r);
  float y=(hash(id*.0733+11.)-.5)*.26*exp(-r*1.4)+(hash(id*.09)-.5)*.05+s*s*.26*(e-.5);
  q=vec3(cos(a)*r,y,sin(a)*r);
  q.yz=rot(-.95+.16*sin(uFlow*.1))*q.yz;
  q*=mix(.65,1.05,P2)*(1.+.07*KICK);
  col=mix(uPal[3],mix(uPal[1],mix(uPal[0],uPal[2],smoothstep(.55,1.5,r)),smoothstep(.12,.7,r)),smoothstep(.02,.35,r));
  sz=2.8+5.*pow(e,6.)*(1.+2.*HIGH)+4.*s;al=(.42+.8*s+.5*pow(e,8.))*mix(.3,1.,smoothstep(.02,.4,r));
}`;

const def = (id, name, group, tags, energy, params, values, post = {}, extra = {}) => ({
  id, name, group, tags, energy, params, values, post, source: S[id], ...extra,
});

/** Library metadata. `energy` is the arousal range a scene suits best (used by the generator). */
export const SCENES = [
  ...SURREAL,
  def('silk', 'Silk', 'Flow', 'calm elegant dreamy warm minimal', [0.1, 0.65], ['Fold size', '', 'Drape', 'Sheen'], [0.35, 0.5, 0.45, 0.45], { bloom: 0.25 }),
  def('mercury', 'Mercury', 'Flow', 'futuristic elegant dark intense metal', [0.35, 0.95], ['Ripple', 'Scatter', 'Viscosity', 'Iridescence'], [0.25, 0.4, 0.5, 0.5], { bloom: 0.35 }),
  def('ink', 'Ink', 'Flow', 'organic calm vintage light artful', [0.1, 0.6], ['Coverage', 'Scale', 'Swirl', 'Edge'], [0.5, 0.45, 0.5, 0.7], { bloom: 0.05 }),
  def('iridescent', 'Oil Film', 'Flow', 'psychedelic playful neon liquid', [0.3, 0.8], ['Bands', 'Scale', 'Swirl', 'Gloss'], [0.45, 0.45, 0.5, 0.5], { bloom: 0.25 }),
  def('mesh', 'Gradient', 'Flow', 'minimal calm light clean podcast', [0, 0.55], ['Grain', 'Scale', 'Warp', 'Depth'], [0.35, 0.5, 0.45, 0.45], { bloom: 0.05 }),
  def('fluted', 'Fluted Glass', 'Flow', 'minimal elegant modern light clean', [0.1, 0.7], ['Ribs', 'Glow size', 'Refraction', 'Angle'], [0.45, 0.5, 0.45, 0], { bloom: 0.15 }),
  def('aurora', 'Aurora', 'Atmosphere', 'calm dreamy natural space night', [0.05, 0.55], ['Curtains', 'Height', 'Sway', 'Horizon'], [0.45, 0.5, 0.45, 0.3], { bloom: 0.45 }),
  def('nebula', 'Nebula', 'Atmosphere', 'space dreamy epic dark', [0.15, 0.75], ['Density', 'Scale', 'Turbulence', 'Swirl'], [0.55, 0.45, 0.5, 0.35], { bloom: 0.45 }),
  def('beams', 'Stage Lights', 'Atmosphere', 'club intense dark party concert', [0.5, 1], ['Beams', 'Spread', 'Movement', ''], [0.5, 0.4, 0.55, 0.5], { bloom: 0.55 }),
  def('hyperspace', 'Hyperspace', 'Atmosphere', 'space futuristic fast intense', [0.5, 1], ['Stars', 'Streak', 'Depth', 'Core'], [0.55, 0.5, 0.5, 0.5], { bloom: 0.6 }),
  def('halo', 'Echo Halo', 'Spectrum', 'minimal elegant dark precise', [0.2, 0.9], ['Echoes', 'Radius', 'Spread', 'Hollow'], [0.6, 0.35, 0.5, 0.3], { bloom: 0.4 }),
  def('ridge', 'Ridgelines', 'Spectrum', 'minimal vintage mono precise artful', [0.15, 0.85], ['Lines', 'Height', 'Peaks', 'Focus'], [0.5, 0.6, 0.6, 0.45], { bloom: 0.15 }),
  def('strings', 'Strings', 'Spectrum', 'minimal elegant calm precise acoustic', [0.05, 0.7], ['Strings', 'Spread', 'Motion', 'Taper'], [0.55, 0.35, 0.5, 0.5], { bloom: 0.4 }),
  def('halftone', 'Halftone', 'Spectrum', 'playful graphic light vintage bold', [0.35, 1], ['Dots', 'Dot size', 'Ripples', 'Angle'], [0.45, 0.55, 0.4, 0.5], { bloom: 0.05 }),
  def('contour', 'Contours', 'Spectrum', 'minimal natural light precise calm', [0.05, 0.65], ['Lines', 'Scale', 'Warp', 'Fill'], [0.45, 0.45, 0.5, 0.35], { bloom: 0.15 }),
  def('orb', 'Voice Orb', 'Form', 'futuristic minimal clean podcast vocal', [0.1, 0.75], ['Strands', 'Size', 'Wobble', 'Rim'], [0.4, 0.45, 0.5, 0.5], { bloom: 0.4 }),
  def('swarm', 'Swarm', 'Form', 'futuristic dark intense precise', [0.35, 1], ['Particles', 'Size', 'Burst', 'Shape'], [0.5, 0.6, 0.5, 0], { bloom: 0.45, trail: 0.25 }, { points: 26000 }),
  def('galaxy', 'Galaxy', 'Form', 'space epic dreamy dark', [0.15, 0.8], ['Stars', 'Size', 'Twist', 'Arms'], [0.6, 0.6, 0.45, 0.25], { bloom: 0.5, trail: 0.2 }, { points: 34000 }),
  def('fractal', 'Fractal Bloom', 'Form', 'psychedelic intense neon mystic', [0.4, 1], ['Brightness', 'Scale', 'Fold', 'Offset'], [0.4, 0.45, 0.4, 0.4], { bloom: 0.45 }),
  def('terrain', 'Soundscape', 'World', 'vintage epic driving night', [0.35, 0.95], ['Texture', 'Camera', 'Peaks', 'Retro sun'], [0.35, 0.3, 0.5, 0.8], { bloom: 0.4 }),
  def('tunnel', 'Tunnel', 'World', 'club intense futuristic fast neon', [0.5, 1], ['Rings', 'Depth', 'Twist', 'Sides'], [0.4, 0.45, 0.35, 0.6], { bloom: 0.5 }),
  def('pillars', 'Pillars', 'World', 'graphic bold modern driving', [0.4, 1], ['Zoom', 'Height', 'Ripple', 'Seams'], [0.35, 0.45, 0.5, 0.3], { bloom: 0.2 }),
];

export const SCENE_GROUPS = ['Dream worlds', 'Living', 'Cosmic', 'Sculpture', 'Flow', 'Atmosphere', 'Spectrum', 'Form', 'World'];
export const sceneById = (id) => SCENES.find((s) => s.id === id) || null;
