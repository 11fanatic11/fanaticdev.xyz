// New Year 2027 theme (temporary): countdown to midnight (visitor's local time) and fireworks.
(() => {
  const midnight = new Date(2027, 0, 1).getTime();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- fireworks ----------
  let finale = () => {};
  if (!reduceMotion) {
    const canvas = document.createElement("canvas");
    canvas.className = "ny-fireworks";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);
    const ctx = canvas.getContext("2d");
    const colors = ["#f5c451", "#ffe7a3", "#a78bfa", "#f472b6", "#67e8f9", "#ffffff"];
    let width = 0, height = 0;

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    window.addEventListener("resize", resize);
    resize();

    const rockets = [];
    let sparks = [];
    const launch = () => rockets.push({
      x: width * (0.08 + Math.random() * 0.84),
      y: height,
      target: height * (0.12 + Math.random() * 0.35),
      color: colors[Math.floor(Math.random() * colors.length)],
    });
    const burst = ({ x, y, color }) => {
      const n = 46;
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n;
        const speed = 1 + Math.random() * 3;
        sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color });
      }
    };

    let last = performance.now();
    let nextLaunch = 0;
    const frame = (now) => {
      const step = Math.min((now - last) / 16.7, 3); // 1 = one frame at 60fps
      last = now;

      // Fade the previous frame to leave short trails
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.22 * step, 1)})`;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";

      if (now >= nextLaunch) {
        launch();
        nextLaunch = now + 700 + Math.random() * 1100;
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y -= 9 * step;
        ctx.fillStyle = r.color;
        ctx.fillRect(r.x, r.y, 2, 6);
        if (r.y <= r.target) {
          burst(r);
          rockets.splice(i, 1);
        }
      }

      for (const s of sparks) {
        s.x += s.vx * step;
        s.y += s.vy * step;
        s.vy += 0.035 * step;
        s.life -= 0.014 * step;
        ctx.globalAlpha = Math.max(s.life, 0);
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x, s.y, 3, 3);
      }
      ctx.globalAlpha = 1;
      sparks = sparks.filter((s) => s.life > 0);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    finale = () => {
      for (let i = 0; i < 24; i++) setTimeout(launch, i * 220);
    };
  }

  // ---------- countdown banner (home page only) ----------
  const box = document.querySelector("[data-ny-countdown]");
  if (!box) return;

  // ---------- full screen ----------
  const banner = document.querySelector(".ny-banner");
  const button = banner.querySelector("[data-ny-full]");
  let wakeLock;
  let full = false;

  // Keep the screen from dimming while the countdown is full screen
  const stayAwake = async () => {
    try { wakeLock = await navigator.wakeLock?.request("screen"); } catch {}
  };
  const show = (on) => {
    if (on === full) return;
    full = on;
    banner.classList.toggle("is-full", on);
    document.documentElement.classList.toggle("ny-locked", on);
    button.textContent = on ? "Exit full screen" : "Full screen";
    // Only the full screen element is drawn, so the fireworks have to move inside it
    const canvas = document.querySelector(".ny-fireworks");
    if (canvas) (on ? banner : document.body).prepend(canvas);
    if (on) stayAwake();
    else wakeLock?.release().catch(() => {});
  };

  button.hidden = false;
  button.addEventListener("click", async () => {
    if (full) {
      if (document.fullscreenElement) await document.exitFullscreen();
      show(false);
      return;
    }
    show(true);
    // Where this is missing (iPhone) or refused, the .is-full overlay still fills the window
    try { await banner.requestFullscreen?.(); } catch {}
  });
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) show(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") show(false);
  });
  document.addEventListener("visibilitychange", () => {
    if (full && document.visibilityState === "visible") stayAwake();
  });

  const kicker = document.querySelector("[data-ny-kicker]");
  const sub = document.querySelector("[data-ny-sub]");
  const unit = (name) => box.querySelector(`[data-ny-${name}]`);
  let counting = false;
  let timer;

  const tick = () => {
    const left = Math.ceil((midnight - Date.now()) / 1000);
    if (left <= 0) {
      box.hidden = true;
      kicker.textContent = "Happy New Year";
      sub.textContent = "Thanks for playing, and see you on the servers.";
      clearInterval(timer);
      if (counting) finale(); // only if the page was open at midnight
      return;
    }
    counting = true;
    box.hidden = false;
    kicker.textContent = "Counting down to";
    sub.textContent = "Until midnight, your time.";
    const values = {
      days: Math.floor(left / 86400),
      hours: Math.floor(left / 3600) % 24,
      mins: Math.floor(left / 60) % 60,
      secs: left % 60,
    };
    for (const [name, value] of Object.entries(values)) unit(name).textContent = String(value).padStart(2, "0");
    unit("days").parentElement.hidden = values.days === 0;
  };
  timer = setInterval(tick, 1000);
  tick();
})();
