// чёрная "шаровая молния": жидкий глянцевый шар на webgl.
// внутри дымные разряды, края дрожат от громкости, вокруг - тёмная аура и искры.

const VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform vec2 uCenter;     // центр шара в пикселях (снизу-слева)
uniform float uRadius;    // радиус в пикселях
uniform float uTime;
uniform float uLevel;     // 0..1 громкость
uniform float uListen;    // 0..1 плавные веса состояний
uniform float uThink;
uniform float uSpeak;
uniform float uPress;     // 0..1 вдавливание пальцем
uniform float uTap;       // секунды с последнего касания
uniform vec2 uJitter;     // дрожь в пикселях

// --- simplex noise 3d (ashima arts, mit) ---
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}

void main(){
  float t = uTime;
  vec2 uv = (gl_FragCoord.xy - uCenter - uJitter) / uRadius;   // 1.0 = край шара
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  vec2 dir = vec2(cos(ang), sin(ang));

  float active = max(uListen, uSpeak);
  float energy = 0.12 + 0.55 * uLevel + 0.3 * uThink + 0.12 * active;

  // --- жидкий край: крупные медленные волны + мелкая дрожь от голоса ---
  float speed = 0.22 + 0.9 * energy;
  float wob =
      snoise(vec3(dir * 0.9, t * speed)) * (0.016 + 0.1 * energy * (0.4 + active))
    + snoise(vec3(dir * 2.2, t * (0.6 + 1.5 * energy) + 4.0)) * (0.012 + 0.11 * uLevel * active)
    + snoise(vec3(dir * 5.0, t * 3.0 + 9.0)) * (0.05 * uLevel * active);
  float breathe = 0.015 * sin(t * 1.3) + 0.05 * uLevel * active - 0.07 * uPress;
  float edge = 1.0 + wob + breathe;
  float d = r - edge;
  float px = 1.6 / uRadius;
  float inside = 1.0 - smoothstep(-px, px, d);

  // --- фон: почти чёрный, лёгкая виньетка и зерно ---
  vec2 sp = gl_FragCoord.xy / uRes;
  float bgMask = smoothstep(0.62, 0.12, length(sp - vec2(0.5, 0.55)));   // к краям ровно в чёрный - без шва с полосой браузера
  vec3 col = vec3(0.035, 0.035, 0.04) * bgMask;

  // --- тёмная аура и дымка вокруг ---
  float out_ = max(d, 0.0);
  float halo = exp(-out_ * (5.5 - 2.5 * energy)) * (0.045 + 0.24 * energy);
  float smoke = snoise(vec3(uv * 1.8, t * 0.25)) * 0.5 + 0.5;
  col += vec3(0.62, 0.63, 0.66) * halo * (0.6 + 0.6 * smoke);

  // --- искры-разряды снаружи, когда громко или думает ---
  float arcN = snoise(vec3(dir * 3.0 + uv * 1.5, t * 2.4));
  float arcs = pow(max(0.0, 1.0 - abs(arcN)), 26.0) * exp(-out_ * 9.0) * step(0.0, d);
  col += vec3(0.85, 0.87, 0.92) * arcs * (0.025 + 1.6 * uLevel * active + 0.5 * uThink);

  // --- волны от шара, пока слушает (как в телеге) ---
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float k = fract(t * 0.55 + fi / 3.0);
    float ringR = edge + 0.04 + k * 0.65;
    float ring = exp(-pow((r - ringR) * 38.0, 2.0)) * (1.0 - k) * (1.0 - k);
    col += vec3(0.7) * ring * uListen * (0.12 + 0.45 * uLevel);
  }
  // одна волна от касания
  if (uTap < 1.2) {
    float k = uTap / 1.2;
    float ring = exp(-pow((r - (edge + k * 0.9)) * 24.0, 2.0)) * (1.0 - k);
    col += vec3(0.8) * ring * 0.35;
  }
  // орбита-спиннер, пока думает
  float orbit = exp(-pow((r - (edge + 0.11)) * 70.0, 2.0))
              * pow(0.5 + 0.5 * sin(ang * 2.0 - t * 5.0), 6.0) * uThink;
  col += vec3(0.75) * orbit * 0.6;

  // --- сам шар ---
  if (inside > 0.0) {
    vec2 p = uv / edge;
    float pr = min(length(p), 1.0);
    float z = sqrt(max(0.0, 1.0 - pr * pr));
    vec3 n = normalize(vec3(p, z));

    // чёрное стекло с дымом внутри
    float swirl = t * (0.15 + 0.6 * energy);
    vec2 q = p * (1.0 + 0.35 * (1.0 - z));            // линза: края "затягивает"
    float c = cos(swirl + pr * 1.5), s = sin(swirl + pr * 1.5);
    q = mat2(c, -s, s, c) * q;
    float fog = snoise(vec3(q * 1.6, t * 0.2)) * 0.5 + 0.5;
    float flow = snoise(vec3(q * 2.4 + fog, t * (0.35 + energy)));
    // тонкие разряды молнии
    float veins = pow(max(0.0, 1.0 - abs(flow)), 42.0);
    float veins2 = pow(max(0.0, 1.0 - abs(snoise(vec3(q * 3.2, t * 1.6 + 3.0)))), 60.0);
    float core = exp(-pr * pr * 3.0);

    vec3 ball = vec3(0.0);
    ball += vec3(0.022, 0.022, 0.025) * fog * core;                       // дым
    ball += vec3(0.55, 0.57, 0.62) * veins * (0.02 + 0.7 * uLevel * active + 0.35 * uThink) * (0.3 + 0.7 * z);
    ball += vec3(0.85, 0.87, 0.92) * veins2 * (1.6 * uLevel * active + 0.3 * uThink) * z;

    // отражение "неба" - глянец жидкого металла
    float env = 0.012 + 0.12 * smoothstep(0.25, 1.0, n.y) * pow(1.0 - z, 1.5);
    ball += vec3(env);
    // френель - светлая кромка
    float fres = pow(1.0 - z, 4.0);
    ball += vec3(0.5, 0.51, 0.54) * fres * (0.55 + 0.7 * energy);
    // блики
    vec3 L = normalize(vec3(-0.45, 0.62, 0.65));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(n, H), 0.0), 260.0);
    float soft = pow(max(dot(n, H), 0.0), 14.0);
    // отражение "окна" - чёткое пятно у кромки, как на жидком стекле
    vec3 W = normalize(vec3(-0.55, 0.72, 0.42));
    float win = smoothstep(0.955, 0.975, dot(n, W)) * 0.32;
    ball += vec3(1.0) * spec * 0.9 + vec3(0.5) * soft * 0.035 + vec3(win);
    // отражённый свет снизу
    float bounce = pow(max(dot(n, normalize(vec3(0.25, -0.85, 0.45))), 0.0), 5.0);
    ball += vec3(0.25, 0.26, 0.28) * bounce * 0.5;

    col = mix(col, ball, inside);
  }

  col += (hash(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * 0.018 * max(bgMask, inside);   // зерно
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

export class Orb {
  constructor(canvas) {
    this.canvas = canvas;
    this.level = 0;
    this.state = { listen: 0, think: 0, speak: 0 };
    this.target = { listen: 0, think: 0, speak: 0 };
    this.press = 0;
    this.pressTarget = 0;
    this.tapAt = -10;
    this.t0 = performance.now();
    this.ok = this.init();
    if (this.ok) requestAnimationFrame(this.frame);
  }

  init() {
    const gl = this.canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    this.gl = gl;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    for (const n of ['uRes', 'uCenter', 'uRadius', 'uTime', 'uLevel', 'uListen', 'uThink', 'uSpeak', 'uPress', 'uTap', 'uJitter']) {
      this.u[n] = gl.getUniformLocation(prog, n);
    }
    return true;
  }

  /** где шар на экране, в css-пикселях: центр и радиус */
  /** когда внизу открыта карточка с текстом, шар плавно уезжает вверх и чуть сжимается */
  setCompact(v) { this.compactTarget = v ? 1 : 0; }

  geometry() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const c = this.compact ?? 0;
    const radius = Math.min(w * (0.34 - 0.06 * c), h * (0.2 - 0.045 * c), 190);
    return { x: w / 2, y: h * (0.42 - 0.1 * c), radius };
  }

  hit(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const g = this.geometry();
    const dx = clientX - rect.left - g.x;
    const dy = clientY - rect.top - g.y;
    return Math.hypot(dx, dy) < g.radius * 1.25;
  }

  setPhase(phase) {
    this.target.listen = phase === 'listening' ? 1 : 0;
    this.target.think = phase === 'thinking' ? 1 : 0;
    this.target.speak = phase === 'speaking' ? 1 : 0;
  }
  setLevel(v) { this.level = v; }
  setPressed(v) { this.pressTarget = v ? 1 : 0; }
  tap() { this.tapAt = (performance.now() - this.t0) / 1000; }

  frame = () => {
    const { gl, canvas } = this;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    for (const k of ['listen', 'think', 'speak']) {
      this.state[k] += (this.target[k] - this.state[k]) * 0.08;
    }
    this.press += (this.pressTarget - this.press) * 0.25;
    this.compact = (this.compact ?? 0) + ((this.compactTarget ?? 0) - (this.compact ?? 0)) * 0.08;
    this.onFrame?.();
    const time = (performance.now() - this.t0) / 1000;
    const g = this.geometry();
    // физическая "вибрация" шара, пока слушает
    const shake = (this.state.listen * (0.6 + this.level * 3.5) + this.state.speak * this.level * 1.2) * dpr;
    gl.uniform2f(this.u.uRes, w, h);
    gl.uniform2f(this.u.uCenter, g.x * dpr, h - g.y * dpr);
    gl.uniform1f(this.u.uRadius, g.radius * dpr);
    gl.uniform1f(this.u.uTime, time);
    gl.uniform1f(this.u.uLevel, this.level);
    gl.uniform1f(this.u.uListen, this.state.listen);
    gl.uniform1f(this.u.uThink, this.state.think);
    gl.uniform1f(this.u.uSpeak, this.state.speak);
    gl.uniform1f(this.u.uPress, this.press);
    gl.uniform1f(this.u.uTap, time - this.tapAt);
    gl.uniform2f(this.u.uJitter, (Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(this.frame);
  };
}
