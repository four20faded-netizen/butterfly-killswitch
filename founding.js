(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const make = (tag, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };

  let founders = [];
  try {
    founders = JSON.parse(document.getElementById("founders").textContent);
  } catch {
    founders = [];
  }

  /* ---------- Journey wheel ---------- */
  const R = 150;
  const angleOf = (i) => ((i * 30 - 90 + 15) * Math.PI) / 180;
  const pt = (a, r = R) => [Math.cos(a) * r, Math.sin(a) * r];
  const f = (n) => n.toFixed(2);

  const seatsG = document.querySelector(".journey__seats");
  const trail = document.querySelector(".journey__trail");
  const seatEls = [];

  if (seatsG) {
    founders.forEach((c, i) => {
      const a = angleOf(i);
      const [sx, sy] = pt(a, 52);
      const [ex, ey] = pt(a, R - 19);
      seatsG.appendChild(make("line", { class: "journey__spoke", x1: f(sx), y1: f(sy), x2: f(ex), y2: f(ey) }));

      const [x, y] = pt(a);
      const link = make("a", { href: `#${slugOf(i)}`, class: "journey__seat", "aria-label": `Seat ${c.roman}: ${c.name}, ${c.archetype}` });
      link.setAttribute("transform", `translate(${f(x)} ${f(y)})`);
      link.appendChild(make("circle", { r: 18 }));
      const t = make("text", { y: 3, "text-anchor": "middle" });
      t.textContent = c.roman;
      link.appendChild(t);

      // small archetype label outside the ring
      const [lx, ly] = pt(a, R + 34);
      const label = make("text", {
        class: "journey__label",
        x: f(lx - x),
        y: f(ly - y + 3),
        "text-anchor": Math.abs(lx) < 20 ? "middle" : lx > 0 ? "start" : "end",
      });
      label.textContent = c.archetype.replace(/^The /, "");
      link.appendChild(label);

      seatsG.appendChild(link);
      seatEls.push(link);
    });
  }

  function slugOf(i) {
    const el = document.querySelector(`.chapter[data-seat="${i}"]`);
    return el ? el.id : "prologue";
  }

  const arcTo = (i) => {
    if (!trail) return;
    if (i < 0) {
      trail.setAttribute("d", "");
      return;
    }
    const start = angleOf(0) - 0.26;
    const end = i >= 12 ? start + Math.PI * 2 - 0.001 : angleOf(i);
    const [x1, y1] = pt(start);
    const [x2, y2] = pt(end);
    const large = end - start > Math.PI ? 1 : 0;
    trail.setAttribute("d", `M${f(x1)} ${f(y1)} A${R} ${R} 0 ${large} 1 ${f(x2)} ${f(y2)}`);
  };

  /* ---------- Current chapter tracking ---------- */
  const chapters = [...document.querySelectorAll(".chapter")];
  const listLinks = [...document.querySelectorAll(".journey__list a")];
  const nowV = document.querySelector(".journey__now-v");
  const wheel = document.querySelector(".journey__wheel");

  const setCurrent = (seat) => {
    seatEls.forEach((el, i) => {
      el.classList.toggle("is-current", i === seat);
      el.classList.toggle("is-passed", i < seat);
    });
    listLinks.forEach((a) => {
      const on = Number(a.dataset.seat) === seat;
      a.classList.toggle("is-current", on);
      if (on) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
    if (wheel) wheel.dataset.seat = String(seat);
    arcTo(seat);
    if (nowV) {
      if (seat < 0) nowV.textContent = "Prologue · Anna Faye, the Chrysalis";
      else if (seat >= 12) nowV.textContent = "Epilogue · the thirteenth thread";
      else {
        const c = founders[seat];
        nowV.textContent = `Seat ${c.roman} · ${c.name} · ${c.stage}`;
      }
    }
  };

  if ("IntersectionObserver" in window && chapters.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setCurrent(Number(e.target.dataset.seat));
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    chapters.forEach((c) => io.observe(c));
  }
  setCurrent(-1);

  /* ---------- Reading progress ---------- */
  const bar = document.querySelector(".founding-progress span");
  const story = document.querySelector(".chapters");
  if (bar && story) {
    let ticking = false;
    const update = () => {
      const r = story.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.4 - r.top) / Math.max(1, total)));
      bar.style.transform = `scaleX(${p.toFixed(4)})`;
      ticking = false;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- Scroll reveal ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const rio = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            rio.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach((el) => rio.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- The thirteenth thread: a word from a founder ---------- */
  const threads = [...document.querySelectorAll(".thread")];
  const word = document.querySelector(".welcome__word");
  const quote = document.querySelector(".welcome__quote");
  const by = document.querySelector(".welcome__by");
  const KEY = "bk-founding-thread";

  const choose = (i, remember = true) => {
    const c = founders[i];
    if (!c || !word) return;
    threads.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    word.hidden = false;
    word.classList.remove("is-new");
    void word.offsetWidth; // restart the fade
    word.classList.add("is-new");
    quote.textContent = `“${c.word}”`;
    by.innerHTML = "";
    const name = document.createElement("b");
    name.textContent = c.name;
    by.append("— ", name, `, ${c.archetype.toLowerCase()} · seat ${c.roman}, ${c.stage.toLowerCase()}`);
    if (remember) {
      try { localStorage.setItem(KEY, String(i)); } catch { /* private mode */ }
    }
  };

  threads.forEach((b) => b.addEventListener("click", () => choose(Number(b.dataset.seat))));

  try {
    const saved = localStorage.getItem(KEY);
    if (saved !== null && founders[Number(saved)]) choose(Number(saved), false);
  } catch { /* private mode */ }
})();
