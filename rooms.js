/* Shared by the hidden rooms: checks a word, unpicks a message, remembers words in this browser only. */
window.Rooms = (() => {
  const KEY = "bk-words";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const words = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const keep = (room, word) => { try { localStorage.setItem(KEY, JSON.stringify({ ...words(), [room]: word })); } catch {} };
  const clean = (s) => s.toUpperCase().replace(/[^A-Z]/g, "");
  const hash = (s) => {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return h;
  };
  // Each letter steps back by the matching letter of the word.
  const unpick = (text, key) => {
    let i = 0;
    return text.replace(/[a-z]/gi, (c) => {
      const base = c < "a" ? 65 : 97;
      const by = key.charCodeAt(i++ % key.length) - 65;
      return String.fromCharCode(((c.charCodeAt(0) - base - by + 26) % 26) + base);
    });
  };

  const lock = document.querySelector(".lock[data-word]");
  if (lock) {
    const form = lock.querySelector("form.say");
    const input = form.querySelector("input");
    const reply = lock.querySelector(".reply");
    const carving = lock.querySelector(".carving");
    const hint = lock.querySelector(".hint");
    const code = carving.textContent;
    const size = Number(lock.dataset.size);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const word = clean(input.value);
      if (!word) { reply.textContent = "Nothing was said."; return; }
      if (hash(word) !== Number(lock.dataset.word)) {
        reply.textContent = word.length !== size ? `The word has ${size} letters.` : "Nothing happens. Not that word.";
        input.select();
        return;
      }
      keep(lock.dataset.room, word);
      const plain = unpick(code, word);
      document.documentElement.classList.add("solved");
      lock.querySelector("h2").textContent = lock.dataset.after;
      lock.querySelector("h2").focus({ preventScroll: true });
      lock.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
      document.dispatchEvent(new Event("room:solved"));
      if (calm) { carving.textContent = plain; return; }
      let n = 0;
      const tick = setInterval(() => {
        n += 2;
        carving.textContent = plain.slice(0, n) + code.slice(n);
        if (n >= plain.length) clearInterval(tick);
      }, 28);
    });

    hint.addEventListener("click", () => {
      const next = lock.querySelector(".hints li[hidden]");
      if (next) next.hidden = false;
      if (!lock.querySelector(".hints li[hidden]")) hint.hidden = true;
      else hint.textContent = "Ask for another";
    });
  }

  // Sound is always off until asked for.
  let audio, on = false;
  const tone = (freq, seconds, volume = 0.08, type = "sine") => {
    if (!on) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.01);
    g.gain.setValueAtTime(volume, t + Math.max(0.02, seconds - 0.03));
    g.gain.linearRampToValueAtTime(0, t + seconds);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + seconds + 0.02);
  };
  const sound = document.querySelector(".sound");
  if (sound) sound.addEventListener("click", () => {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    on = !on;
    sound.textContent = on ? "Sound on" : "Sound off";
    sound.setAttribute("aria-pressed", on);
  });

  return { words, keep, clean, hash, calm, tone };
})();
