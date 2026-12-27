/* The white model of the Pangolin pouch. One WebGL context draws every view on the page and copies it into plain canvases.
   Pouch(url) resolves to { draw(canvas, view), project(view, point, node) }.
   view: lift 0..180 (how far the front is opened), tilt (leans the whole thing back), yaw, pitch, roll (degrees), size (height of the closed pouch as a share of the canvas height),
   x, y (position, share of the canvas), out 0..1 (card holder), tint {body, webbing, cord, net, mix}, ground 0..1 (shadow on the floor). */
window.Pouch = async url => {
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf), jl = dv.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = 28 + jl;
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) throw Error('no webgl2');
  const D = Math.PI / 180, SM = 2048;

  /* ---------- small matrices, column first ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const id = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const mv = (x, y, z) => { const m = id(); m[12] = x; m[13] = y; m[14] = z; return m; };
  const rx = a => { const m = id(), c = Math.cos(a * D), s = Math.sin(a * D); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
  const ry = a => { const m = id(), c = Math.cos(a * D), s = Math.sin(a * D); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
  const rz = a => { const m = id(), c = Math.cos(a * D), s = Math.sin(a * D); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
  const at = (m, p) => [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);

  /* ---------- shaders ---------- */
  const program = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }); gl.bindAttribLocation(p, 0, 'P'); gl.bindAttribLocation(p, 1, 'N'); gl.bindAttribLocation(p, 2, 'A'); gl.linkProgram(p); return new Proxy({ p }, { get: (o, k) => o[k] ??= gl.getUniformLocation(p, k) }); };
  // the fold is stored as a half circle; bend squeezes its angle so it always meets both halves
  const bendy = 'layout(location=0) in vec3 P;layout(location=1) in vec3 N;layout(location=2) in float A;uniform mat4 M,L,C;uniform float bend;vec3 turn(vec3 p,float d){float c=cos(d),s=sin(d);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}float delta(vec3 p){if(bend<0.)return 0.;float a=atan(p.z,p.y);return a*bend-a;}';
  const main = program(bendy + 'out vec3 n,w,l,o;out float a;void main(){vec3 p=P*4.;float d=delta(p);p=turn(p,d);vec4 q=M*vec4(p,1.);w=q.xyz;n=mat3(M)*turn(N,d);a=A;o=P*4.;vec4 s=L*q;l=s.xyz*.5+.5;gl_Position=C*q;}',
    `in vec3 n,w,l,o;in float a;out vec4 c;uniform vec3 eye,sun,tone;uniform highp sampler2DShadow S;
    void main(){vec3 N=normalize(n),V=normalize(eye-w);if(dot(N,V)<0.)N=-N;float d=max(dot(N,sun),0.),lit=0.;
    vec3 q=l;q.z-=.0012+.0022*(1.-d);for(int i=0;i<4;i++)for(int j=0;j<4;j++)lit+=texture(S,q+vec3((float(i)-1.5)*.0011,(float(j)-1.5)*.0011,0.));lit/=16.;
    if(l.x<0.||l.x>1.||l.y<0.||l.y>1.)lit=1.;
    float ao=mix(.32,1.,pow(a,1.25)),sky=.5+.5*N.y,rim=pow(1.-max(dot(N,V),0.),3.);
    vec3 H=normalize(sun+V);float sp=pow(max(dot(N,H),0.),22.)*.05*lit;
    vec3 k=vec3(1.,.985,.96)*d*lit*.55+mix(vec3(.41,.417,.432),vec3(.56,.57,.59),sky)*ao+rim*.06*ao;
    vec3 col=tone*k+sp;col=pow(clamp(col,0.,1.),vec3(1./1.12));c=vec4(col,1.);}`);
  const deep = program(bendy + 'void main(){vec3 p=P*4.;p=turn(p,delta(p));gl_Position=L*(M*vec4(p,1.));}', 'void main(){}');
  const floor = program('layout(location=0) in vec3 P;uniform mat4 C,L;uniform float y;out vec3 l,w;void main(){w=vec3(P.x*7.,y,P.z*7.);vec4 s=L*vec4(w,1.);l=s.xyz*.5+.5;gl_Position=C*vec4(w,1.);}',
    'in vec3 l,w;out vec4 c;uniform float k;uniform highp sampler2DShadow S;void main(){float s=0.;for(int i=0;i<8;i++)for(int j=0;j<8;j++)s+=1.-texture(S,vec3(l.xy+(vec2(i,j)-3.5)*.0032,l.z-.002));s/=64.;if(l.x<0.||l.x>1.||l.y<0.||l.y>1.)s=0.;c=vec4(.10,.12,.16,1.)*s*.30*k*smoothstep(4.2,1.,length(w.xz));}');

  /* ---------- the model ---------- */
  const CT = { 5120: [gl.BYTE, 1], 5121: [gl.UNSIGNED_BYTE, 1], 5122: [gl.SHORT, 2] }, solid = [];
  const slice = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView]; return [a, v, new Uint8Array(buf, bin + v.byteOffset, v.byteLength)]; };
  g.nodes.forEach(n => g.meshes[n.mesh].primitives.forEach(p => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [['POSITION', 3], ['NORMAL', 3], ['COLOR_0', 1]].forEach(([k, size], i) => { const [a, v, d] = slice(p.attributes[k]); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, CT[a.componentType][0], true, v.byteStride, 0); });
    const [a, , d] = slice(p.indices); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW);
    solid.push({ node: n.name, mat: g.materials[p.material].name, vao, count: a.count, type: a.componentType });
  }));
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const map = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
  [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]);
  gl.enable(gl.DEPTH_TEST);

  /* ---------- where everything is ---------- */
  const DIST = 15, WHITE = { body: [.93, .93, .925], webbing: [.95, .95, .945], cord: [.90, .90, .895], net: [.95, .95, .945] };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  function place(v, aspect) {
    const lift = v.lift || 0, half = lift / 2, spin = mul(rz(v.roll || 0), mul(rx(v.pitch || 0), ry(v.yaw || 0)));
    // keep the middle of whatever is showing in the middle: hanging down when closed, around the fold when flat
    const lean = rx(v.tilt || 0), c = Math.max(0, 1 - lift / 180), mid = at(lean, [0, -1.41 * (lift < 1 ? 1 : (1 + Math.cos(lift * D)) / 2), -1.41 * Math.sin(lift * D) / 2 * -1]);
    const root = mul(spin, mul(mv(-mid[0], -mid[1], -mid[2]), lean)), front = mul(root, rx(-lift));
    const slide = v.out || 0, M = { back: root, front, spine: mul(root, rx(-half)), holder: mul(root, mul(mv(slide * 1.75, slide * -.1, slide * .5), rz(slide * -7))) };
    const f = 1 / Math.tan(Math.atan(3.4 / (v.size || .6) / 2 / DIST)), P = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, -1.6, -1, 0, 0, -2.6 * 6, 0]); P[8] = -((v.x ?? .5) * 2 - 1); P[9] = ((v.y ?? .5) * 2 - 1);
    // near 6, far 26
    P[10] = -(26 + 6) / 20; P[14] = -2 * 26 * 6 / 20;
    const C = mul(P, mv(0, 0, -DIST)); let low = 9; if (v.ground) for (const [n, m] of [['f', front], ['b', root]]) for (const x of [-1, 1]) for (const z of [.29, .1]) low = Math.min(low, at(m, [x, -3.1, n === 'f' ? z : -z])[1]);
    return { M, C, half, low };
  }
  const sun = (() => { const s = [-.52, .62, .72], l = Math.hypot(...s); return s.map(x => x / l); })();
  const L = (() => { const z = sun, x = (() => { const a = [z[2], 0, -z[0]], l = Math.hypot(...a); return a.map(v => v / l); })(), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], s = 1 / 4.4, d = 1 / 9; return new Float32Array([x[0] * s, y[0] * s, -z[0] * d, 0, x[1] * s, y[1] * s, -z[1] * d, 0, x[2] * s, y[2] * s, -z[2] * d, 0, 0, 0, 0, 1]); })();

  function draw(canvas, v) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h) return;
    if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const { M, C, half, low } = place(v, w / h), T = v.tint, mix = T ? T.mix ?? 1 : 0;
    const each = u => solid.forEach(s => { gl.uniformMatrix4fv(u.M, false, M[s.node]); gl.uniform1f(u.bend, s.node === 'spine' ? 1 - half / 90 : -1); if (u === main) { const a = WHITE[s.mat], b = T ? hex(T[s.mat]) : a; gl.uniform3fv(u.tone, a.map((n, i) => n + (b[i] * .96 - n) * mix)); } gl.bindVertexArray(s.vao); gl.drawElements(gl.TRIANGLES, s.count, s.type, 0); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(deep.p); gl.uniformMatrix4fv(deep.L, false, L); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); each(deep); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, cv.height - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, map);
    gl.useProgram(main.p); gl.uniformMatrix4fv(main.L, false, L); gl.uniformMatrix4fv(main.C, false, C); gl.uniform3f(main.eye, 0, 0, DIST); gl.uniform3fv(main.sun, sun); each(main);
    if (v.ground) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(floor.p); gl.uniformMatrix4fv(floor.L, false, L); gl.uniformMatrix4fv(floor.C, false, C); gl.uniform1f(floor.y, low - .01); gl.uniform1f(floor.k, v.ground); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.disable(gl.BLEND); }
    const x = canvas.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(cv, 0, 0, w, h, 0, 0, w, h);
  }
  // where a point on the model lands on the canvas (0..1), and whether its side faces you
  function project(v, p, node, aspect, n = [0, 0, 1]) { const { M, C } = place(v, aspect), w = at(M[node], p), q = at(C, w), a = M[node], nz = a[2] * n[0] + a[6] * n[1] + a[10] * n[2]; return { x: q[0] / q[3] / 2 + .5, y: .5 - q[1] / q[3] / 2, facing: nz }; }
  return { draw, project };
};
