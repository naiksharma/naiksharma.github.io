/* Head follows cursor: warps the flat avatar with a fake depth map (WebGL). */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Tweak these
  const STRENGTH = 1.0;   // 0.5 = subtle, 1.4 = strong
  const EASE = 0.08;      // lower = smoother and slower

  const VS = `attribute vec2 p; varying vec2 v;
    void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
  const FS = `precision highp float; varying vec2 v;
    uniform sampler2D t; uniform vec2 look;
    vec2 offset(vec2 u){
      float w = 1.0 - smoothstep(.56, .73, u.y);        // head moves, shoulders don't
      vec2 q = (u - vec2(.51,.37)) / vec2(.30,.35);
      float d = max(0.0, 1.0 - dot(q,q));               // nose moves more than ears
      vec2 move = look * vec2(.014,.010) * w + look * vec2(.030,.022) * d * w;
      float a = look.x * .035 * w;                      // slight tilt around the neck
      vec2 r = u - vec2(.51,.64);
      return move + vec2(-r.y, r.x) * a;
    }
    void main(){
      vec2 s = v;
      for (int i=0;i<4;i++) s = v - offset(s);
      gl_FragColor = texture2D(t, s);
    }`;

  function start(img) {
    const canvas = document.createElement('canvas');
    canvas.className = img.className;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;left:0;top:0';
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true });
    if (!gl) return;                                    // normal image stays

    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const uLook = gl.getUniformLocation(prog, 'look');

    img.after(canvas);
    img.style.visibility = 'hidden';                    // keeps the layout space

    let tx = 0, ty = 0, x = 0, y = 0;
    const clamp = n => Math.max(-1, Math.min(1, n));
    const aim = e => {
      const b = canvas.getBoundingClientRect();
      tx = clamp((e.clientX - (b.left + b.width * .51)) / (innerWidth * .4));
      ty = clamp((e.clientY - (b.top + b.height * .37)) / (innerHeight * .5));
    };
    const rest = () => { tx = ty = 0; };
    addEventListener('pointermove', aim, { passive: true });
    addEventListener('pointerdown', aim, { passive: true });
    document.documentElement.addEventListener('pointerleave', rest);
    addEventListener('pointerup', e => { if (e.pointerType === 'touch') rest(); });
    addEventListener('pointercancel', rest);

    (function frame() {
      requestAnimationFrame(frame);
      // follow the GSAP intro and parallax applied to the original image
      for (const k of ['transform', 'opacity', 'filter']) canvas.style[k] = img.style[k];
      const b = canvas.getBoundingClientRect();
      if (b.bottom < 0 || b.top > innerHeight) return;
      const size = Math.min(img.naturalWidth, Math.round(img.clientWidth * Math.min(devicePixelRatio, 2)));
      if (!size) return;
      if (canvas.width !== size) { canvas.width = canvas.height = size; gl.viewport(0, 0, size, size); }
      x += (tx - x) * EASE; y += (ty - y) * EASE;
      gl.uniform2f(uLook, x * STRENGTH, y * STRENGTH);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    })();
  }

  // React adds the image after page load, so wait for it
  (function wait() {
    const img = document.getElementById('av');
    if (!img) return requestAnimationFrame(wait);
    img.decode().then(() => start(img)).catch(() => {});
  })();
})();
