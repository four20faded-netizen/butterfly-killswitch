(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const make = (tag, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };

  /* ---------- Hero sigil: tick marks around the ring ---------- */
  const ticks = document.querySelector(".moth__ticks");
  if (ticks) {
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      const r1 = 196;
      const r2 = major ? 208 : 202;
      ticks.appendChild(
        make("line", {
          x1: (Math.cos(a) * r1).toFixed(2),
          y1: (Math.sin(a) * r1).toFixed(2),
          x2: (Math.cos(a) * r2).toFixed(2),
          y2: (Math.sin(a) * r2).toFixed(2),
          class: major ? "major" : "",
        })
      );
    }
  }

  /* ---------- The twelve seats wheel ---------- */
  const wheel = document.querySelector(".council__wheel");
  if (wheel) {
    const seatsG = wheel.querySelector(".wheel__seats");
    const R = 150;
    const groups = ["witnesses", "keepers", "wings"];
    const numerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
    const angleOf = (i) => ((i * 30 - 90 + 15) * Math.PI) / 180;
    const pt = (a, r = R) => [Math.cos(a) * r, Math.sin(a) * r];

    groups.forEach((g, gi) => {
      // arc spanning the group's four seats, drawn slightly outside the orbit
      const start = angleOf(gi * 4) - 0.16;
      const end = angleOf(gi * 4 + 3) + 0.16;
      const [x1, y1] = pt(start, R + 26);
      const [x2, y2] = pt(end, R + 26);
      const arc = wheel.querySelector(`.wheel__arc[data-group="${g}"]`);
      arc.setAttribute(
        "d",
        `M${x1.toFixed(2)} ${y1.toFixed(2)} A${R + 26} ${R + 26} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
      );
    });

    numerals.forEach((n, i) => {
      const [x, y] = pt(angleOf(i));
      const group = groups[Math.floor(i / 4)];
      const seat = make("g", { class: "wheel__seat", "data-group": group, transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})` });
      seat.appendChild(make("circle", { r: 17 }));
      const t = make("text", { y: 3, "text-anchor": "middle" });
      t.textContent = n;
      seat.appendChild(t);
      // spoke to the centre
      const [sx, sy] = pt(angleOf(i), 50);
      const [ex, ey] = pt(angleOf(i), R - 18);
      seatsG.appendChild(
        make("line", {
          x1: sx.toFixed(2), y1: sy.toFixed(2), x2: ex.toFixed(2), y2: ey.toFixed(2),
          stroke: "rgba(220,215,232,0.08)",
        })
      );
      seatsG.appendChild(seat);
    });

    const orders = document.querySelectorAll(".order");
    const setActive = (g) => {
      wheel.dataset.active = g || "";
      orders.forEach((o) => o.classList.toggle("is-active", o.dataset.group === g));
    };
    orders.forEach((o) => {
      o.addEventListener("mouseenter", () => setActive(o.dataset.group));
      o.addEventListener("focus", () => setActive(o.dataset.group));
      o.addEventListener("mouseleave", () => setActive(""));
      o.addEventListener("blur", () => setActive(""));
    });
    wheel.querySelectorAll(".wheel__seat").forEach((s) => {
      s.addEventListener("mouseenter", () => setActive(s.dataset.group));
      s.addEventListener("mouseleave", () => setActive(""));
    });
  }

  /* ---------- Scroll reveal ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach((el, i) => {
      el.style.setProperty("--rd", `${(i % 3) * 0.08}s`);
      io.observe(el);
    });
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Current section in nav ---------- */
  const navLinks = [...document.querySelectorAll(".nav nav a")];
  if ("IntersectionObserver" in window && navLinks.length) {
    const sectionIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          navLinks.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === `#${e.target.id}`));
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ["top", "doctrine", "twelve", "roster", "board", "threshold"].forEach((id) => {
      const s = document.getElementById(id);
      if (s) sectionIO.observe(s);
    });
  }

  initUnease();
  initBoard();

  /* ---------- Unease: tears, flashes, a whisper that changes its mind ---------- */
  function initUnease() {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const whisper = document.querySelector(".whisper[data-swap]");
    if (whisper) {
      const lines = whisper.dataset.swap.split("|");
      let i = 0;
      setInterval(() => {
        whisper.classList.add("is-swapping");
        setTimeout(() => {
          i = (i + 1) % lines.length;
          whisper.textContent = lines[i];
          whisper.classList.remove("is-swapping");
        }, 650);
      }, 7000);
    }

    // The tab title notices when you look away.
    const title = document.title;
    document.addEventListener("visibilitychange", () => {
      document.title = document.hidden ? "come back." : title;
    });

    if (calm) return;
    const tear = document.querySelector(".tear");
    const sub = document.querySelector(".subliminal");
    const phrases = [
      "it is already inside the cocoon",
      "you were here before",
      "seat xii is warm",
      "do not look at the eyes",
      "we kept your old name",
    ];
    const retrigger = (el) => {
      el.classList.remove("is-on");
      void el.offsetWidth;
      el.classList.add("is-on");
    };
    const glitchOnce = () => {
      if (tear) {
        tear.style.top = `${10 + Math.random() * 80}%`;
        retrigger(tear);
      }
      if (Math.random() < 0.5) {
        document.body.classList.add("is-jolt");
        setTimeout(() => document.body.classList.remove("is-jolt"), 260);
      }
      if (sub && Math.random() < 0.35) {
        sub.textContent = phrases[Math.floor(Math.random() * phrases.length)];
        retrigger(sub);
      }
      setTimeout(glitchOnce, 5000 + Math.random() * 9000);
    };
    setTimeout(glitchOnce, 4000);
  }

  /* ---------- Burning (shared) ---------- */
  // Soft glow sprites, tinted once and reused for every flame, ember and puff of smoke.
  let fireSprites;
  function getSprites() {
    if (fireSprites) return fireSprites;
    const make = (r, g, b) => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d");
      const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
      grad.addColorStop(0.35, `rgba(${r},${g},${b},0.55)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      x.fillStyle = grad;
      x.fillRect(0, 0, 64, 64);
      return c;
    };
    fireSprites = {
      white: make(255, 246, 210),
      yellow: make(255, 198, 72),
      orange: make(255, 114, 30),
      red: make(190, 38, 14),
      smoke: make(34, 26, 30),
    };
    return fireSprites;
  }

  // Sets an element on fire: it catches at a spark, flames spread along its lower edge
  // and climb, and the paper crumbles into embers and ash that fall away.
  // Resolves once the element is fully consumed; falling embers keep going after that.
  function burn(el) {
    return new Promise((resolve) => {
      el.classList.add("is-burning");
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        el.style.opacity = "0";
        setTimeout(resolve, 350);
        return;
      }

      const S = getSprites();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cv = document.createElement("canvas");
      cv.className = "fire-layer";
      cv.setAttribute("aria-hidden", "true");
      const ctx = cv.getContext("2d");
      const fit = () => {
        cv.width = Math.round(innerWidth * dpr);
        cv.height = Math.round(innerHeight * dpr);
      };
      fit();
      window.addEventListener("resize", fit);
      document.body.appendChild(cv);

      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const scale = Math.max(0.6, Math.min(2.4, w / 260));
      const IGNITE = 0.95; // seconds of catching before the flame starts climbing
      const CONSUME = 2.7; // seconds for the burn front to eat the whole sheet
      const ix = w * (0.2 + Math.random() * 0.6); // where the spark lands, on the lower edge
      const slope = 0.3 + Math.random() * 0.25; // how sharply the flame climbs from the spark
      const ph = [0, 1, 2].map(() => Math.random() * Math.PI * 2);
      const N = Math.max(18, Math.round(w / 9));
      const reach = slope * Math.max(ix, w - ix);
      const travel = h - 12 + reach + 34;
      const noise = (x, t) =>
        Math.sin(x * 0.045 + t * 2.4 + ph[0]) * 7 +
        Math.sin(x * 0.12 - t * 3.8 + ph[1]) * 3.5 +
        Math.sin(x * 0.29 + t * 6.5 + ph[2]) * 1.6;

      const flames = [];
      const embers = [];
      const smoke = [];
      const t0 = performance.now();
      let last = t0;
      let consumed = false;
      let base = h + 18;
      let spread = 0;
      let heat = 0;
      let t = 0;

      const front = (x) => base + slope * Math.abs(x - ix) + noise(x, t);
      // An edge point is alight once the flame has spread to it and hasn't burnt past the top yet.
      const alight = (x, y) => y > -2 && (y < h || Math.abs(x - ix) < spread);

      let M = { a: 1, b: 0, c: 0, d: 1 };
      let cx = 0;
      let cy = 0;
      const map = (x, y) => {
        const dx = x - w / 2;
        const dy = y - h / 2;
        return [cx + M.a * dx + M.c * dy, cy + M.b * dx + M.d * dy];
      };

      const spawnFlame = (x, y) => {
        const [px, py] = map(x, y);
        flames.push({
          x: px + (Math.random() - 0.5) * 4,
          y: py,
          vx: (Math.random() - 0.5) * 18,
          vy: -(40 + Math.random() * 70),
          age: 0,
          life: 0.35 + Math.random() * 0.55,
          size: (7 + Math.random() * 12) * Math.min(1.4, 0.8 + scale * 0.25),
        });
      };

      const spawnEmber = (x, y, pop = 1) => {
        const [px, py] = map(x, y);
        const ash = Math.random() < 0.3;
        embers.push({
          ash,
          x: px,
          y: py,
          vx: (Math.random() - 0.5) * 46 * pop,
          vy: (-Math.random() * 60 + 8) * pop,
          g: ash ? 55 + Math.random() * 55 : 170 + Math.random() * 150,
          max: ash ? 70 + Math.random() * 30 : 230 + Math.random() * 120,
          age: 0,
          life: ash ? 2.2 + Math.random() * 1.4 : 1.4 + Math.random() * 1.6,
          size: ash ? 2 + Math.random() * 3.5 : 0.9 + Math.random() * 1.8,
          wob: 1.5 + Math.random() * 3,
          wph: Math.random() * 6.28,
          rot: Math.random() * 6.28,
          spin: (Math.random() - 0.5) * 8,
          shade: 40 + Math.floor(Math.random() * 50),
        });
      };

      const sprite = (img, x, y, size, alpha) => {
        if (alpha <= 0.01) return;
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
      };

      const frame = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        t = (now - t0) / 1000;

        // Advance the fire.
        if (!consumed) {
          if (t < IGNITE) {
            const k = t / IGNITE;
            heat = k;
            base = h + 18 - k * k * 30;
            spread = 6 + k * k * w * 0.55;
          } else {
            const u = Math.min(1, (t - IGNITE) / CONSUME);
            heat = 1;
            base = h - 12 - (0.55 * u + 0.45 * u * u) * travel;
            spread = w * 0.55 + u * w * 1.5;
            if (u >= 1) consumed = true;
          }

          const r = el.getBoundingClientRect();
          const tf = getComputedStyle(el).transform;
          M = tf && tf !== "none" ? new DOMMatrixReadOnly(tf) : { a: 1, b: 0, c: 0, d: 1 };
          cx = r.left + r.width / 2;
          cy = r.top + r.height / 2;

          // Sample the burn front across the sheet.
          const pts = [];
          for (let i = 0; i <= N; i++) {
            const x = (i / N) * w;
            pts.push([x, front(x)]);
          }

          // Hide everything below the front (with margin so the drop shadow survives where it's intact).
          const poly = pts.map(([x, y], i) => {
            const px = i === 0 ? -40 : i === N ? w + 40 : x;
            const py = y >= h ? h + 40 : Math.max(-1, y);
            return `${px.toFixed(1)}px ${py.toFixed(1)}px`;
          });
          el.style.clipPath = `polygon(-40px -40px, ${w + 40}px -40px, ${poly.reverse().join(", ")})`;
          el.style.filter = `sepia(${(0.12 + heat * 0.5).toFixed(2)}) saturate(${(1 + heat * 0.5).toFixed(2)}) brightness(${(1 + Math.sin(t * 29) * 0.05 * heat).toFixed(3)})`;

          // Flames lick up from every point of the edge that is alight.
          const flameRate = (t < IGNITE ? 60 + 220 * heat : 300) * scale;
          let tries = Math.ceil(flameRate * dt * 2.2);
          let made = 0;
          while (tries-- > 0 && made < flameRate * dt) {
            const x = Math.random() * w;
            const y = front(x);
            if (!alight(x, y)) continue;
            spawnFlame(x, Math.min(y, h));
            made++;
          }

          // Burnt paper breaks away from the front as falling embers and ash.
          if (t >= IGNITE) {
            let count = 110 * scale * dt + Math.random();
            while (count-- >= 1) {
              const x = Math.random() * w;
              const y = front(x);
              if (y < 0 || y > h) continue;
              spawnEmber(x, y + Math.random() * 5);
            }
          } else if (Math.random() < heat * 0.6) {
            spawnEmber(ix + (Math.random() - 0.5) * spread, h, 0.6);
          }

          // Smoke curls off the flames.
          if (Math.random() < 0.5 * heat && flames.length) {
            const f = flames[Math.floor(Math.random() * flames.length)];
            smoke.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 12, vy: -(24 + Math.random() * 26), age: 0, life: 1.6 + Math.random(), size: 18 + Math.random() * 16 });
          }

          // Scorch: a charred band just inside the surviving paper, and a glowing rim on the edge.
          const edge = new Path2D();
          let pen = false;
          for (const [x, y] of pts) {
            if (alight(x, y)) {
              const [px, py] = map(x, Math.min(y, h));
              pen ? edge.lineTo(px, py) : edge.moveTo(px, py);
              pen = true;
            } else pen = false;
          }
          const keep = new Path2D();
          [[0, 0], [w, 0], ...pts.slice().reverse().map(([x, y]) => [x, Math.max(0, Math.min(h, y))])].forEach(([x, y], i) => {
            const [px, py] = map(x, y);
            i ? keep.lineTo(px, py) : keep.moveTo(px, py);
          });
          keep.closePath();

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, cv.width, cv.height);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";

          ctx.save();
          ctx.clip(keep);
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = 1;
          [[54, "rgba(90,42,12,0.16)"], [30, "rgba(70,30,10,0.32)"], [15, "rgba(28,12,6,0.75)"], [7, "rgba(12,6,4,0.95)"]].forEach(([lw, c]) => {
            ctx.lineWidth = Math.max(0.5, lw * Math.min(heat * 1.4, 1));
            ctx.strokeStyle = c;
            ctx.stroke(edge);
          });
          ctx.restore();

          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = 1;
          ctx.shadowColor = "rgba(255,110,30,0.9)";
          ctx.shadowBlur = 12;
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = `rgba(255,${120 + Math.floor(Math.random() * 40)},40,${0.55 + 0.4 * heat})`;
          ctx.stroke(edge);
          ctx.shadowBlur = 0;
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = `rgba(255,236,170,${0.5 * heat})`;
          ctx.stroke(edge);

          // The fire throws a warm light around itself.
          const [gx, gy] = map(ix, Math.max(0, Math.min(h, front(ix))));
          sprite(S.orange, gx, gy, w * 1.5, 0.16 * heat * (0.85 + Math.random() * 0.3));

          if (consumed) {
            el.style.opacity = "0";
            window.removeEventListener("resize", fit);
            resolve();
          }
        } else {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, cv.width, cv.height);
        }

        // Smoke (drawn beneath the fire).
        ctx.globalCompositeOperation = "source-over";
        for (let i = smoke.length - 1; i >= 0; i--) {
          const s = smoke[i];
          s.age += dt;
          if (s.age >= s.life) { smoke.splice(i, 1); continue; }
          const a = s.age / s.life;
          s.x += (s.vx + Math.sin(s.age * 2 + s.size) * 10) * dt;
          s.y += s.vy * dt;
          sprite(S.smoke, s.x, s.y, s.size * (1 + a * 2.2), 0.28 * (1 - a) * Math.min(1, a * 6));
        }

        // Flames.
        ctx.globalCompositeOperation = "lighter";
        for (let i = flames.length - 1; i >= 0; i--) {
          const f = flames[i];
          f.age += dt;
          if (f.age >= f.life) { flames.splice(i, 1); continue; }
          const a = f.age / f.life;
          f.vy -= 70 * dt;
          f.vx += (Math.random() - 0.5) * 90 * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          const img = a < 0.15 ? S.white : a < 0.42 ? S.yellow : a < 0.72 ? S.orange : S.red;
          sprite(img, f.x, f.y, f.size * (1 - a * 0.55), (1 - a) * 0.85);
        }

        // Embers and ash, falling away under gravity with a little flutter.
        for (let i = embers.length - 1; i >= 0; i--) {
          const e = embers[i];
          e.age += dt;
          if (e.age >= e.life || e.y > innerHeight + 30) { embers.splice(i, 1); continue; }
          const a = e.age / e.life;
          e.vy = Math.min(e.max, e.vy + e.g * dt);
          e.vx *= 1 - 0.9 * dt;
          e.x += (e.vx + Math.sin(e.age * e.wob + e.wph) * (e.ash ? 34 : 12)) * dt;
          e.y += e.vy * dt;
          e.rot += e.spin * dt;
          if (e.ash) {
            const fade = Math.min(1, (1 - a) * 2.5);
            ctx.globalCompositeOperation = "source-over";
            ctx.save();
            ctx.translate(e.x, e.y);
            ctx.rotate(e.rot);
            ctx.scale(Math.cos(e.age * e.wob * 1.3 + e.wph), 1);
            ctx.globalAlpha = 0.85 * fade;
            ctx.fillStyle = `rgb(${e.shade},${e.shade - 6},${e.shade - 4})`;
            ctx.fillRect(-e.size / 2, -e.size / 3, e.size, e.size * 0.66);
            if (a < 0.35) {
              ctx.globalAlpha = (0.35 - a) * 2.4;
              ctx.fillStyle = "#ff7a2a";
              ctx.fillRect(-e.size / 2, e.size * 0.2, e.size, e.size * 0.18);
            }
            ctx.restore();
            ctx.globalCompositeOperation = "lighter";
          } else {
            const hot = 1 - a;
            const flick = 0.7 + Math.random() * 0.3;
            const img = hot > 0.65 ? S.yellow : hot > 0.3 ? S.orange : S.red;
            sprite(img, e.x, e.y, e.size * 7, hot * 0.8 * flick);
            ctx.globalAlpha = Math.min(1, hot * 1.3 * flick);
            ctx.fillStyle = hot > 0.5 ? "#fff1c4" : "#ff9a48";
            ctx.fillRect(e.x - e.size / 2, e.y - e.size / 2, e.size, e.size);
          }
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";

        if (consumed && !flames.length && !embers.length && !smoke.length) {
          cv.remove();
          return;
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  // Brings a burnt element back (used for the compose sheet, which is reused).
  function unburn(el) {
    el.classList.remove("is-burning");
    el.style.clipPath = "";
    el.style.filter = "";
    el.style.opacity = "";
    el.classList.add("is-reforming");
    el.addEventListener("animationend", () => el.classList.remove("is-reforming"), { once: true });
  }

  /* ---------- Confession board ---------- */
  function initBoard() {
    const form = document.querySelector(".note-form");
    if (!form) return;
    form.noValidate = true;
    const list = document.querySelector(".notes");
    const empty = document.querySelector(".notes__empty");
    const countEl = document.querySelector(".board__count");
    const body = form.querySelector("#note-body");
    const paper = form.querySelector(".paper");
    const errEl = form.querySelector("#note-error");
    const status = form.querySelector(".note-form__status");
    const charCount = form.querySelector("#note-count");
    const buttons = form.querySelectorAll("button[type=submit]");
    const KEYS = "bk-burn-keys";
    const keys = () => { try { return JSON.parse(localStorage.getItem(KEYS)) || {}; } catch { return {}; } };
    const saveKey = (id, k) => { const all = keys(); all[id] = k; localStorage.setItem(KEYS, JSON.stringify(all)); };
    const dropKey = (id) => { const all = keys(); delete all[id]; localStorage.setItem(KEYS, JSON.stringify(all)); };

    const fmt = (d) => new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" }).toLowerCase();
    const refreshCount = () => {
      const n = list.children.length;
      countEl.textContent = n ? `${n} ${n === 1 ? "offering" : "offerings"}` : "";
      empty.hidden = n > 0;
    };

    const render = (m, prepend = false) => {
      const li = document.createElement("li");
      li.className = "note";
      li.dataset.id = m.id;
      li.style.setProperty("--tilt", `${((m.id * 37) % 7) - 3}deg`);
      const p = document.createElement("p");
      p.className = "note__body";
      p.textContent = m.body;
      const meta = document.createElement("div");
      meta.className = "note__meta";
      const who = document.createElement("span");
      who.textContent = `${m.symbol ? m.symbol + " " : ""}${m.author || "anonymous moth"}`;
      const when = document.createElement("span");
      when.textContent = fmt(m.created_at);
      meta.append(who, when);
      li.append(p, meta);
      const key = keys()[m.id];
      if (key) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "note__burn";
        b.textContent = "🜂 burn it";
        b.setAttribute("aria-label", "Burn this message permanently");
        b.addEventListener("click", async () => {
          if (!confirm("Burn this message? It is gone for good.")) return;
          b.disabled = true;
          try {
            const res = await fetch(`/api/board?id=${m.id}`, { method: "DELETE", headers: { "x-burn-key": key } });
            if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "failed");
            dropKey(m.id);
            await burn(li);
            li.remove();
            refreshCount();
          } catch (e) {
            b.disabled = false;
            b.textContent = "it would not catch";
          }
        });
        li.append(b);
      }
      prepend ? list.prepend(li) : list.append(li);
    };

    const load = async () => {
      try {
        const res = await fetch("/api/board");
        if (!res.ok) throw new Error();
        const rows = await res.json();
        list.replaceChildren();
        rows.forEach((m) => render(m));
      } catch {
        empty.textContent = "The board could not be reached. Something is in the way.";
      }
      refreshCount();
    };

    body.addEventListener("input", () => {
      charCount.textContent = `${body.value.length} / 600`;
      if (body.value.trim()) errEl.textContent = "";
    });

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      status.textContent = "";
      const action = "burn"; // posting happens on the Netlify site
      if (!body.value.trim()) {
        errEl.textContent = action === "burn" ? "There is nothing here to burn." : "The board needs something to hold.";
        body.focus();
        return;
      }
      buttons.forEach((b) => (b.disabled = true));

      if (action === "burn") {
        // Never sent anywhere: it only exists until the flame reaches it.
        body.readOnly = true;
        const fd = new FormData(form);
        const note = { text: body.value.trim(), author: (fd.get("author") || "").trim(), mark: fd.get("symbol") || "" };
        if (!(window.burnNote && (await window.burnNote(paper, note)))) await burn(paper);
        body.value = "";
        body.readOnly = false;
        unburn(paper);
        charCount.textContent = "0 / 600";
        status.innerHTML = '<span class="ash-note">Ash. Nobody will ever read it.</span> <a class="ember" href="ash.html" aria-label="One ember is still lit"></a>';
        buttons.forEach((b) => (b.disabled = false));
        return;
      }

      try {
        const fd = new FormData(form);
        const res = await fetch("/api/board", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            author: fd.get("author"),
            symbol: fd.get("symbol"),
            body: fd.get("body"),
            website: fd.get("website"),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "The nail would not hold.");
        saveKey(data.id, data.burnKey);
        render(data, true);
        list.scrollTop = 0;
        refreshCount();
        form.reset();
        charCount.textContent = "0 / 600";
        status.innerHTML = '<span class="ash-note">Pinned. The others can see it now.</span>';
      } catch (e) {
        status.textContent = e.message || "The nail would not hold. Try again.";
      } finally {
        buttons.forEach((b) => (b.disabled = false));
      }
    });

    // GitHub Pages has no server, so pinned messages live on the Netlify site.
  }

  /* ---------- Two slow knocks ---------- */
  const moth = document.querySelector(".knock");
  if (moth) {
    const note = document.querySelector(".knock__note");
    let last = 0;
    moth.addEventListener("click", () => {
      const now = performance.now(), gap = now - last;
      moth.classList.remove("is-knocked"); void moth.offsetWidth; moth.classList.add("is-knocked");
      if (last && gap < 450) { last = now; note.textContent = "Too quick."; return; }
      if (last && gap < 3000) { note.textContent = "Come in."; setTimeout(() => window.location.assign("record.html"), 900); last = 0; return; }
      last = now; note.textContent = "Knock.";
    });
    window.addEventListener("pageshow", () => { note.textContent = ""; });
  }

  /* ---------- The hidden door ---------- */
  const keyhole = document.querySelector(".keyhole[data-door]");
  const doorOverlay = document.querySelector(".door-overlay");
  if (keyhole && doorOverlay) {
    let opening = false;
    keyhole.addEventListener("click", () => {
      if (opening) return;
      opening = true;
      const target = keyhole.dataset.door;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      doorOverlay.hidden = false;
      doorOverlay.classList.remove("is-through");
      if (calm) {
        setTimeout(() => window.location.assign(target), 600);
        return;
      }
      setTimeout(() => doorOverlay.classList.add("is-through"), 2100);
      setTimeout(() => window.location.assign(target), 2550);
    });
    // Coming back with the browser's back button can restore the page mid-animation.
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      opening = false;
      doorOverlay.hidden = true;
      doorOverlay.classList.remove("is-through");
    });
  }

  /* ---------- The hidden trap door ---------- */
  const hatch = document.querySelector(".hatch[data-trapdoor]");
  const trapOverlay = document.querySelector(".trap-overlay");
  if (hatch && trapOverlay) {
    let dropping = false;
    hatch.addEventListener("click", () => {
      if (dropping) return;
      dropping = true;
      const target = hatch.dataset.trapdoor;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      trapOverlay.hidden = false;
      trapOverlay.classList.remove("is-falling");
      if (calm) {
        setTimeout(() => window.location.assign(target), 600);
        return;
      }
      setTimeout(() => trapOverlay.classList.add("is-falling"), 2300);
      setTimeout(() => window.location.assign(target), 2650);
    });
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      dropping = false;
      trapOverlay.hidden = true;
      trapOverlay.classList.remove("is-falling");
    });
  }
})();