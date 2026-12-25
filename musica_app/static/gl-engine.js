/**
 * MUSICA | WebGL2 scene renderer
 * scene pass -> optional trail feedback -> two-level bloom -> graded composite.
 */

import { COMMON, FRAG_MAIN, POINT_FRAG, POINT_VERT, sceneById } from './scenes.js';
import { hexToRgb, isLight } from './palettes.js';
import { BANDS } from './analysis.js';
import { HISTORY } from './audio.js';

const QUAD = `#version 300 es
out vec2 vUv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vUv=p*.5+.5;gl_Position=vec4(p,0,1);}`;

const TRAIL = `#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uCur,uPrev;uniform float uKeep,uLight;
void main(){vec3 c=texture(uCur,vUv).rgb,p=texture(uPrev,(vUv-.5)*.997+.5).rgb;
vec3 d=max(c,mix(c,p,uKeep));vec3 l=min(c,mix(c,p,uKeep));o=vec4(mix(d,l,uLight),1);}`;

const BLUR = `#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uDir;uniform float uCut;
vec3 s(vec2 u){vec3 c=texture(uTex,u).rgb;return uCut>0.?c*smoothstep(uCut*.55,uCut*1.5,max(c.r,max(c.g,c.b))):c;}
void main(){vec3 c=s(vUv)*.2270270;c+=(s(vUv+uDir*1.3846154)+s(vUv-uDir*1.3846154))*.3162162;c+=(s(vUv+uDir*3.2307692)+s(vUv-uDir*3.2307692))*.0702703;o=vec4(c,1);}`;

const COMPOSITE = `#version 300 es
precision highp float;in vec2 vUv;out vec4 o;
uniform sampler2D uTex,uB1,uB2;uniform vec4 uFx,uGrade;uniform vec2 uRes;uniform float uTime,uLight,uHue;
/* uFx: bloom chroma vignette grain | uGrade: exposure contrast saturation fade */
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lm(vec3 c){return dot(min(c,1.2),vec3(.3,.59,.11));}
/* edge smoothing: blur along the edge only where neighbours differ */
vec3 soft(vec2 u){
  vec2 e=1./uRes;vec3 m=texture(uTex,u).rgb;
  float a=lm(texture(uTex,u+e*vec2(-1,-1)).rgb),b=lm(texture(uTex,u+e*vec2(1,-1)).rgb),c=lm(texture(uTex,u+e*vec2(-1,1)).rgb),d=lm(texture(uTex,u+e).rgb),k=lm(m);
  float lo=min(k,min(min(a,b),min(c,d))),hi=max(k,max(max(a,b),max(c,d)));
  if(hi-lo<max(.05,hi*.12))return m;
  vec2 g=vec2(c+d-a-b,a+c-b-d);g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.008)),-6.,6.)*e;
  vec3 s=.5*(texture(uTex,u+g*(1./3.-.5)).rgb+texture(uTex,u+g*(2./3.-.5)).rgb);
  vec3 w=s*.5+.25*(texture(uTex,u-g*.5).rgb+texture(uTex,u+g*.5).rgb);
  float l=lm(w);return l<lo||l>hi?s:w;
}
void main(){
  vec2 d=vUv-.5;vec2 k=d*dot(d,d)*uFx.y*.16+d*uFx.y*.012;
  vec3 c=soft(vUv);
  if(uFx.y>.01){c.r=texture(uTex,vUv+k).r;c.b=texture(uTex,vUv-k).b;}
  vec3 b=texture(uB1,vUv).rgb*.55+texture(uB2,vUv).rgb*.85;
  c+=b*uFx.x*mix(1.,.12,uLight);
  c*=uGrade.x;
  if(uHue!=0.){float a=uHue;vec3 w=vec3(.57735);c=c*cos(a)+cross(w,c)*sin(a)+w*dot(w,c)*(1.-cos(a));}
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,uGrade.z);
  c=(c-.42)*uGrade.y+.42;
  float v=smoothstep(1.05,.25,length(d*vec2(min(1.,uRes.x/uRes.y)*.35+.65,min(1.,uRes.y/uRes.x)*.35+.65))*1.25);
  c*=mix(1.,v,uFx.z*mix(1.,.45,uLight));
  vec3 e=max(c-.78,0.);c=min(c,.78)+.22*(1.-exp(-e/.3));
  float g=h(gl_FragCoord.xy*(900./max(uRes.x,uRes.y))*1.7+fract(uTime*7.31)*917.)-.5;
  c+=g*uFx.w*.17*(1.-.5*l);
  c+=(h(gl_FragCoord.xy+3.7)-.5)/255.;
  o=vec4(clamp(c,0.,1.),1);
}`;

export function webglSupported() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ok = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch (_) {
    return false;
  }
}

export class GLEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.lost = false;
    this._init();
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this._init();
      this.lost = false;
    });
  }

  _init() {
    const gl = this.canvas.getContext('webgl2', {
      alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    this.float = Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.programs = new Map();
    this.targets = null;
    this.lastReady = null;
    this.hasPrev = false;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.disable(gl.DEPTH_TEST);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.specTex = this._dataTexture(BANDS, HISTORY);
    this.waveTex = this._dataTexture(256, 1);
    this.pTrail = this._link(QUAD, TRAIL);
    this.pBlur = this._link(QUAD, BLUR);
    this.pComp = this._link(QUAD, COMPOSITE);
  }

  _dataTexture(w, h) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, null);
    this._texParams();
    return t;
  }

  _texParams() {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  _link(vs, fs) {
    const gl = this.gl;
    const program = gl.createProgram();
    const shaders = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(program, sh);
      return sh;
    });
    gl.linkProgram(program);
    return { program, shaders, ready: false, uniforms: null };
  }

  /** Finish linking. With `wait` false this never blocks on the driver. */
  _ready(p, wait) {
    if (p.ready) return true;
    const gl = this.gl;
    if (!wait && this.parallel && !gl.getProgramParameter(p.program, this.parallel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) {
      const log = p.shaders.map((s) => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(p.program);
      if (this.gl.isContextLost()) return false;
      throw new Error(`Shader failed: ${log}`);
    }
    p.uniforms = {};
    const n = gl.getProgramParameter(p.program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const { name } = gl.getActiveUniform(p.program, i);
      p.uniforms[name.replace('[0]', '')] = gl.getUniformLocation(p.program, name);
    }
    p.ready = true;
    return true;
  }

  /** Compile a scene; returns true once it can be drawn. */
  prepare(sceneId, wait = false) {
    let p = this.programs.get(sceneId);
    if (!p) {
      const def = sceneById(sceneId);
      if (!def) return false;
      p = def.points
        ? this._link(`${COMMON}uniform int uCount;\n${def.source}${POINT_VERT}`, POINT_FRAG)
        : this._link(QUAD.replace('out vec2 vUv;', '').replace('vUv=p*.5+.5;', ''), `${COMMON}${def.source}${FRAG_MAIN}`);
      this.programs.set(sceneId, p);
    }
    return this._ready(p, wait);
  }

  _target(w, h) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (this.float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this._texParams();
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }

  setSize(w, h) {
    w = Math.max(2, Math.round(w));
    h = Math.max(2, Math.round(h));
    if (this.targets && this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    const gl = this.gl;
    if (this.targets) {
      for (const t of Object.values(this.targets)) {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fbo);
      }
    }
    const q = Math.min(1, 480 / Math.max(w, h));
    const bw = Math.max(2, Math.round(w * q));
    const bh = Math.max(2, Math.round(h * q));
    const sw = Math.max(2, bw >> 2);
    const sh = Math.max(2, bh >> 2);
    this.targets = {
      scene: this._target(w, h), prev: this._target(w, h), next: this._target(w, h),
      b1: this._target(bw, bh), b1b: this._target(bw, bh), b2: this._target(sw, sh), b2b: this._target(sw, sh),
    };
    this.hasPrev = false;
  }

  reset() { this.hasPrev = false; }

  _use(p) {
    this.gl.useProgram(p.program);
    return p.uniforms;
  }

  _bind(unit, tex, loc) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (loc) gl.uniform1i(loc, unit);
  }

  _pass(target, program, setup) {
    const gl = this.gl;
    this._ready(program, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
    gl.viewport(0, 0, target ? target.w : this.canvas.width, target ? target.h : this.canvas.height);
    setup(this._use(program));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /**
   * @param {object} f frame: { sceneId, values, palette, post, view, sym, sample, dt, time, flow, seed, wait }
   */
  render(f) {
    if (this.lost || !this.targets) return false;
    let id = f.sceneId;
    if (!this.prepare(id, f.wait)) {
      if (!this.lastReady) return false;
      id = this.lastReady;
    }
    this.lastReady = id;
    const gl = this.gl;
    const def = sceneById(id);
    const s = f.sample;
    const T = this.targets;
    const W = T.scene.w;
    const H = T.scene.h;
    const light = isLight(f.palette) ? 1 : 0;
    const bg = hexToRgb(f.palette.bg).map((v) => v / 255);

    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.specTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BANDS, HISTORY, gl.RED, gl.UNSIGNED_BYTE, s.hist);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.waveTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RED, gl.UNSIGNED_BYTE, s.waveBytes);

    // 1. Scene
    const u = this._use(this.programs.get(id));
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.scene.fbo);
    gl.viewport(0, 0, W, H);
    gl.uniform2f(u.uRes, W, H);
    gl.uniform1f(u.uTime, f.time);
    gl.uniform1f(u.uFlow, f.flow);
    gl.uniform1f(u.uSeed, (f.seed % 97) * 0.37);
    gl.uniform1f(u.uLight, light);
    gl.uniform1f(u.uGain, s.gain ?? 1);
    gl.uniform4f(u.uA, s.subBass, s.bass, s.mid, s.high);
    gl.uniform4f(u.uB, s.energy, s.beat, s.transient, s.centroid);
    gl.uniform4f(u.uC, s.pitch, s.spread, s.beatPhase, 0);
    gl.uniform4f(u.uP, ...f.values);
    gl.uniform4f(u.uView, f.view.zoom, f.view.rotate, f.view.x, f.view.y);
    gl.uniform3fv(u.uPal, f.palette.colors.flatMap((c) => hexToRgb(c).map((v) => v / 255)));
    gl.uniform3f(u.uBg, ...bg);
    this._bind(0, this.specTex, u.uSpec);
    this._bind(1, this.waveTex, u.uWave);
    if (def.points) {
      gl.clearColor(bg[0], bg[1], bg[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      if (light) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      else gl.blendFunc(gl.ONE, gl.ONE);
      const count = Math.round(def.points * (0.25 + f.values[0] * 1.5));
      gl.uniform1i(u.uCount, count);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.disable(gl.BLEND);
    } else {
      gl.uniform2f(u.uSym, f.sym, f.flow * 0.05);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // 2. Trails (defined per 1/60 s so preview and export match at any frame rate)
    let src = T.scene;
    const trail = f.post.trail;
    if (trail > 0.01) {
      const keep = this.hasPrev ? Math.pow(Math.min(0.97, 0.55 + trail * 0.42), Math.min(6, f.dt * 60)) : 0;
      this._pass(T.next, this.pTrail, (v) => {
        this._bind(0, T.scene.tex, v.uCur);
        this._bind(1, T.prev.tex, v.uPrev);
        gl.uniform1f(v.uKeep, keep);
        gl.uniform1f(v.uLight, light);
      });
      [T.prev, T.next] = [T.next, T.prev];
      src = T.prev;
      this.hasPrev = true;
    } else this.hasPrev = false;

    // 3. Bloom
    if (f.post.bloom > 0.01) {
      const blur = (to, from, dx, dy, cut) => this._pass(to, this.pBlur, (v) => {
        this._bind(0, from.tex, v.uTex);
        gl.uniform2f(v.uDir, dx, dy);
        gl.uniform1f(v.uCut, cut);
      });
      blur(T.b1b, src, 1.4 / T.b1.w, 0, light ? 0.9 : 0.5);
      blur(T.b1, T.b1b, 0, 1.4 / T.b1.h, 0);
      blur(T.b2b, T.b1, 1.2 / T.b2.w, 0, 0);
      blur(T.b2, T.b2b, 0, 1.2 / T.b2.h, 0);
    }

    // 4. Composite
    const p = f.post;
    this._pass(null, this.pComp, (v) => {
      this._bind(0, src.tex, v.uTex);
      this._bind(1, T.b1.tex, v.uB1);
      this._bind(2, T.b2.tex, v.uB2);
      gl.uniform4f(v.uFx, p.bloom > 0.01 ? p.bloom * 1.5 : 0, p.chroma, p.vignette, p.grain);
      gl.uniform4f(v.uGrade, p.exposure, p.contrast, p.saturation, 0);
      gl.uniform2f(v.uRes, W, H);
      gl.uniform1f(v.uTime, f.time);
      gl.uniform1f(v.uLight, light);
      gl.uniform1f(v.uHue, p.hue);
    });
    return true;
  }

  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.targets = null;
  }
}
