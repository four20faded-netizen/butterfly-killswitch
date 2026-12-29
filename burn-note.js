/* Burns a written note: the message is set down on a sheet of paper, a match catches one
   corner, and the fire eats across it. Resolves true when the note is gone, or false
   (having done nothing) if this browser can't draw it, so the caller can fall back. */
window.burnNote = (() => {
  const INK = "#2a1c2e";
  const FONT = '"Reenie Beanie", "Segoe Print", "Bradley Hand", cursive';
  let font;
  const loadFont = () => (font ||= new FontFace("Reenie Beanie", "url(assets/fonts/reenie-beanie.woff2)").load().then((f) => document.fonts.add(f)).catch(() => {}));
  document.querySelector("#note-body")?.addEventListener("focus", loadFont, { once: true });

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };

  /* ---------- The paper ---------- */
  function wrap(g, text, width) {
    const out = [];
    for (const para of text.split("\n")) {
      let line = "";
      for (let word of para.split(" ")) {
        while (g.measureText(word).width > width) { // one very long word
          let n = word.length;
          while (n > 1 && g.measureText(word.slice(0, n)).width > width) n--;
          if (line) { out.push(line); line = ""; }
          out.push(word.slice(0, n)); word = word.slice(n);
        }
        const next = line ? `${line} ${word}` : word;
        if (g.measureText(next).width > width) { out.push(line); line = word; } else line = next;
      }
      out.push(line);
    }
    return out;
  }

  function drawPaper({ text, author, mark }, W, maxH, res) {
    const cv = document.createElement("canvas"), g = cv.getContext("2d");
    const pad = Math.round(W * 0.085);
    let size = 31, lines, H;
    do {
      size -= 1;
      g.font = `${size}px ${FONT}`;
      lines = wrap(g, text, W - pad * 2);
      H = Math.round(pad * 2 + lines.length * size * 1.02 + size * 1.5);
    } while (H > maxH && size > 13);
    H = Math.max(H, Math.round(W * 0.56));
    cv.width = W * res; cv.height = H * res;
    g.scale(res, res);

    const bg = g.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, "#f1e8d5"); bg.addColorStop(1, "#ddcfb3");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H * 0.035; i++) { // fibres
      g.fillStyle = Math.random() < 0.5 ? "rgba(110,80,40,.09)" : "rgba(255,255,255,.16)";
      g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 0.8);
    }
    const fold = (x, y, w, h, across) => { // it was folded once each way
      const f = across ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0);
      f.addColorStop(0, "rgba(90,60,30,0)"); f.addColorStop(0.48, "rgba(90,60,30,.2)"); f.addColorStop(0.52, "rgba(255,255,255,.55)"); f.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = f; g.fillRect(x, y, w, h);
    };
    fold(0, H * 0.5 - 9, W, 18, true); fold(W * 0.5 - 9, 0, 18, H, false);

    g.fillStyle = INK; g.textBaseline = "alphabetic"; g.font = `${size}px ${FONT}`;
    lines.forEach((l, i) => g.fillText(l, pad, pad + size * 0.75 + i * size * 1.02));
    g.textAlign = "right"; g.font = `${size}px ${FONT}`;
    g.fillText(`${mark ? mark + " " : ""}${author || "anonymous moth"}`, W - pad, H - pad * 0.7);
    return { cv, H };
  }

  /* ---------- When each point of the paper burns ---------- */
  function burnField(W, H, ox, oy) {
    const gw = Math.ceil(W / 2), gh = Math.ceil(H / 2), data = new Float32Array(gw * gh);
    const seed = Math.random() * 999;
    const rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed) * 43758.5453; return s - Math.floor(s); };
    const noise = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j);
      return (rnd(i, j) * (1 - u) + rnd(i + 1, j) * u) * (1 - v) + (rnd(i, j + 1) * (1 - u) + rnd(i + 1, j + 1) * u) * v;
    };
    let lo = 1e9, hi = -1e9;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = i * 2, y = j * 2;
      const v = Math.hypot(x - ox, (y - oy) * 0.85) + noise(x / 90, y / 90) * 120 + noise(x / 34, y / 34) * 42 + noise(x / 12, y / 12) * 14 + noise(x / 4, y / 4) * 5;
      data[j * gw + i] = v; if (v < lo) lo = v; if (v > hi) hi = v;
    }
    for (let i = 0; i < data.length; i++) data[i] -= lo;
    return { data, gw, gh, max: hi - lo }; // in pixels of travel
  }

  const VERT = `#version 300 es
  in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
  const FRAG = `#version 300 es
  precision highp float;
  uniform sampler2D paper, field;
  uniform vec2 view, size, origin; // css pixels
  uniform float res, front, time, fire, tilt;
  out vec4 o;
  float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return n(p) * .55 + n(p * 2.1 + 7.) * .3 + n(p * 4.3 + 3.) * .15; }
  float inside(vec2 p) { vec2 q = min(p, size - p); return clamp(min(q.x, q.y) + .5, 0., 1.); }
  float dist(vec2 p) { return texture(field, clamp(p / size, .002, .998)).r - front; } // >0 not burnt yet
  void main() {
    vec2 s = vec2(gl_FragCoord.x, view.y * res - gl_FragCoord.y) / res;
    vec2 c = s - origin - size * .5;
    vec2 p = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * c + size * .5;

    // Heat makes the paper pucker and pull back near the edge.
    float d0 = dist(p), near = smoothstep(70., 0., d0) * step(0., d0) * fire;
    vec2 pq = p + (vec2(n(p * .045), n(p * .045 + 9.)) - .5) * 16. * near;
    float in0 = inside(pq), d = dist(pq);
    float grit = n(pq * .35), slow = n(pq * .07);

    vec3 col = texture(paper, pq / size).rgb;
    col *= 1. - .3 * near * (n(pq * .09 + 4.) - .35);
    float brown = smoothstep(62., 8., d + (slow - .5) * 34.) * fire;
    col = mix(col, col * vec3(.62, .38, .18), brown);
    float black = smoothstep(19., 5., d + (grit - .5) * 12. + (slow - .5) * 10.) * fire;
    col = mix(col, vec3(.045, .03, .028), black);
    float flick = .75 + .5 * n(vec2(time * 9., pq.x * .05 + pq.y * .05));
    col += vec3(1., .42, .1) * smoothstep(120., 10., d) * .16 * flick * fire * (1. - black);
    float rim = exp(-abs(d - 1.) / 1.7) * fire * smoothstep(.15, .6, n(pq * .11 - time * .8) + .2);
    col += vec3(1.6, .6, .12) * rim * flick;
    float a = in0 * smoothstep(-.8, .8, d);

    // Behind the fire a thin sheet of ash holds for a moment, veined with embers, then crumbles.
    float back = -d;
    float hold = in0 * step(0., back) * smoothstep(30., 4., back + grit * 26.) * fire;
    vec3 ash = vec3(.13, .115, .12) * (.6 + .7 * grit) + vec3(1.3, .34, .05) * pow(slow * grit * 1.9, 3.) * smoothstep(24., 0., back) * flick;
    vec3 rgb = col * a + ash * hold * .9 * (1. - a);
    float al = a + hold * .9 * (1. - a);

    // Flames rise from the burning edge.
    vec2 up = vec2(p.x * .03, p.y * .021 + time * 2.7);
    float turb = fbm(up), sway = n(vec2(p.x * .012, p.y * .012 + time * 1.5)) - .5;
    float f = 0.;
    float jit = h(gl_FragCoord.xy + fract(time));
    for (int i = 0; i < 22; i++) {
      float k = (float(i) + jit) / 22.;
      vec2 q = p + vec2(sway * 74. * k + (turb - .5) * 26. * k, k * 132.);
      float e = smoothstep(26., 0., abs(dist(q) - 1.)) * inside(q);
      f += e * (1. - k) * (1. - k * .4);
    }
    f = (1. - exp(-f * .62)) * fire;
    f *= mix(.6 + .28 * turb, smoothstep(-2., 34., d) * .55 + .3, a);
    float body = smoothstep(.16, .8, f * (.32 + turb * 1.5));
    vec3 hot = mix(vec3(.75, .1, .02), vec3(1., .42, .06), smoothstep(.05, .4, body));
    hot = mix(hot, vec3(1., .8, .32), smoothstep(.35, .75, body));
    hot = mix(hot, vec3(1., .96, .8), smoothstep(.86, 1.05, body));
    hot *= mix(vec3(1., .66, .3), vec3(1.), a); // redder against the dark than against the paper
    float fa = body * .92;
    rgb = rgb * (1. - fa * .75) + hot * fa;
    al = al * (1. - fa * .75) + fa * .75;
    o = vec4(min(rgb, 1.), clamp(al, 0., 1.));
  }`;

  function painter(cv, paper, field, W, H) {
    const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return null; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(gl.getAttribLocation(prog, "a"));
    gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
    const tex = (unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"], ["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
    };
    tex(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
    tex(1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, field.gw, field.gh, 0, gl.RED, gl.FLOAT, field.data);
    const u = (name) => gl.getUniformLocation(prog, name);
    gl.uniform1i(u("paper"), 0); gl.uniform1i(u("field"), 1); gl.uniform2f(u("size"), W, H);
    const at = Object.fromEntries(["view", "origin", "res", "front", "time", "fire", "tilt"].map((k) => [k, u(k)]));
    return {
      draw(v) {
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform2f(at.view, v.w, v.h); gl.uniform2f(at.origin, v.x, v.y);
        for (const k of ["res", "front", "time", "fire", "tilt"]) gl.uniform1f(at[k], v[k]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      end: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
    };
  }

  const MATCH = 1.25, CATCH = 1.75, BURN = 5.2; // seconds: match arrives, paper catches, fire crosses the sheet

  return async function burnNote(el, note) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    await Promise.race([loadFont(), new Promise((r) => setTimeout(r, 700))]);

    const box = el.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = innerHeight;
    const W = Math.round(clamp(box.width, 250, Math.min(440, vw - 36)));
    const res = Math.min(devicePixelRatio || 1, 1.75);
    const { cv: paper, H } = drawPaper(note, W, Math.max(220, vh - 190), 2);
    const ox = W * 0.86, oy = H + 6;
    const field = burnField(W, H, ox, oy);

    // The scene sits on the page itself, so it scrolls with everything else.
    const side = Math.min(90, Math.floor((vw - W) / 2)), top = 170, foot = 150;
    const w = W + side * 2, h = H + top + foot;
    const left = clamp(box.left + box.width / 2 - W / 2, side, vw - W - side);
    const y = clamp(box.top + box.height / 2 - H / 2, 90, Math.max(90, vh - H - 40));
    const make = () => {
      const c = document.createElement("canvas");
      c.className = "burn-scene"; c.setAttribute("aria-hidden", "true");
      c.width = Math.round(w * res); c.height = Math.round(h * res);
      Object.assign(c.style, { left: `${left - side + scrollX}px`, top: `${y - top + scrollY}px`, width: `${w}px`, height: `${h}px` });
      return c;
    };
    const sheet = make(), air = make(), g = air.getContext("2d");
    const paint = painter(sheet, paper, field, W, H);
    if (!paint) return false;
    document.body.append(sheet, air);
    el.classList.add("is-lifted");

    const bits = [];
    const spark = (x, y, ash) => bits.push({ ash, x, y, vx: (Math.random() - 0.5) * 50, vy: ash ? -20 - Math.random() * 50 : -50 - Math.random() * 110, age: 0, life: ash ? 1.8 + Math.random() * 1.6 : 0.6 + Math.random() * 1.2, r: ash ? 2 + Math.random() * 5 : 0.7 + Math.random() * 1.3, a: Math.random() * 6.3, s: (Math.random() - 0.5) * 6, p: Math.random() * 6.3 });

    const drawMatch = (t) => {
      const come = ease(t / MATCH), go = ease((t - CATCH - 0.25) / 0.7);
      if (go >= 1) return;
      const x = side + ox + 4 + (1 - come) * 60 + go * 46, yy = top + oy + 12 + (1 - come) * 110 + go * 120;
      g.save(); g.globalAlpha = Math.min(1, t * 4) * (1 - go);
      g.translate(x, yy); g.rotate(-0.35 + go * 0.5);
      g.fillStyle = "#c9a26a"; g.fillRect(-2, 6, 4, 74); g.fillStyle = "#1a1012"; g.fillRect(-2, 4, 4, 17);
      g.beginPath(); g.ellipse(0, 4, 3.6, 5, 0, 0, 7); g.fill();
      g.rotate(0.35 - go * 0.5); g.globalCompositeOperation = "lighter";
      const wob = Math.sin(t * 17) * 1.6 + Math.sin(t * 29), tall = 34 + Math.sin(t * 23) * 3;
      const halo = g.createRadialGradient(0, -10, 0, 0, -10, 70);
      halo.addColorStop(0, "rgba(255,150,50,.4)"); halo.addColorStop(1, "rgba(255,90,20,0)");
      g.fillStyle = halo; g.fillRect(-70, -80, 140, 140);
      for (const [k, c] of [[1, "rgba(255,110,25,.75)"], [0.7, "rgba(255,190,70,.85)"], [0.4, "rgba(255,245,210,.95)"]]) {
        g.fillStyle = c; g.beginPath(); g.moveTo(0, 7);
        g.bezierCurveTo(-11 * k, 3, -8 * k, -tall * 0.5 * k, wob, -tall * k);
        g.bezierCurveTo(8 * k, -tall * 0.5 * k, 11 * k, 3, 0, 7); g.fill();
      }
      g.restore();
    };

    return new Promise((resolve) => {
      const t0 = performance.now();
      let last = t0, gone = false;
      const frame = (now) => {
        const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
        const k = clamp((t - CATCH) / BURN), front = t < CATCH ? -30 : -30 + (0.35 * k * k + 0.65 * k) * (field.max + 75);
        const arrive = ease(t / 0.7);

        if (!gone) {
          sheet.style.opacity = arrive;
          paint.draw({ w, h, res, x: side, y: top + (1 - arrive) * 18, front, time: t, fire: ease((t - MATCH) / 0.6), tilt: -0.022 * arrive + Math.sin(t * 1.7) * 0.005 });
          // Sparks and flakes come off wherever the edge is burning right now.
          if (k > 0 && k < 1) for (let i = 0; i < dt * 26000; i++) {
            const q = Math.floor(Math.random() * field.data.length), d = field.data[q] - front;
            if (Math.abs(d) < 3 && Math.random() < 0.28) spark(side + (q % field.gw) * 2, top + Math.floor(q / field.gw) * 2, Math.random() < 0.4);
          }
        }

        g.setTransform(res, 0, 0, res, 0, 0); g.clearRect(0, 0, w, h);
        drawMatch(t);
        for (let i = bits.length - 1; i >= 0; i--) {
          const b = bits[i]; b.age += dt;
          const a = b.age / b.life;
          if (a >= 1) { bits.splice(i, 1); continue; }
          b.vy += (b.ash ? 34 : -20) * dt; b.x += (b.vx + Math.sin(b.age * 4 + b.p) * 26) * dt; b.y += b.vy * dt; b.a += b.s * dt;
          const fade = Math.min(1, (1 - a) * 2) * clamp(Math.min(b.x, w - b.x, b.y, h - b.y) / 24);
          if (b.ash) {
            g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(1, Math.abs(Math.cos(b.age * 3 + b.p)) * 0.8 + 0.2);
            g.globalAlpha = fade * 0.9; g.fillStyle = a < 0.25 ? "#6b2a14" : "#3a3336";
            g.beginPath(); g.moveTo(-b.r, -b.r * 0.4); g.lineTo(b.r * 0.3, -b.r * 0.8); g.lineTo(b.r, b.r * 0.3); g.lineTo(-b.r * 0.2, b.r * 0.7); g.fill(); g.restore();
          } else {
            g.globalCompositeOperation = "lighter"; g.globalAlpha = fade * 0.35; g.fillStyle = "#ff6a1e";
            g.beginPath(); g.arc(b.x, b.y, b.r * 3.2, 0, 7); g.fill();
            g.globalAlpha = fade; g.fillStyle = a < 0.5 ? "#ffe9b0" : "#ff9a48";
            g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.globalCompositeOperation = "source-over";
          }
        }
        g.globalAlpha = 1;

        if (k >= 1 && !gone) { gone = true; paint.end(); sheet.remove(); el.classList.remove("is-lifted"); resolve(true); }
        if (gone && !bits.length) { air.remove(); return; }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  };
})();
