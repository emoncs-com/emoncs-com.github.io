(() => {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const gsap = window.gsap;
  const hasGSAP = typeof gsap !== "undefined";
  const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------------- Header ---------------- */
  const top = document.querySelector(".top");
  const onScroll = () => top.classList.toggle("scrolled", window.scrollY > 10);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------- Smooth scroll ---------------- */
  let lenis = null;
  if (!reduce && typeof window.Lenis !== "undefined") {
    lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
    if (hasGSAP && window.ScrollTrigger) {
      lenis.on("scroll", window.ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener("click", e => {
        const id = a.getAttribute("href");
        if (id === "#top") return; // handled by the logo below
        const el = id.length > 1 && document.querySelector(id);
        if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -70 }); history.replaceState(null, "", id); }
      });
    });
  }

  /* ---------------- Background token field ---------------- */
  const canvas = document.getElementById("field");
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, DPR = 1, dots = [];
  const mouse = { x: -9999, y: -9999 };

  function sizeField() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = canvas.width = innerWidth * DPR;
    H = canvas.height = innerHeight * DPR;
    const count = Math.round(Math.min(110, (innerWidth * innerHeight) / 14000));
    dots = Array.from({ length: count }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .25 * DPR, vy: (Math.random() - .5) * .25 * DPR,
      r: (Math.random() * 1.4 + .6) * DPR,
      hue: Math.random() < .12 ? "255,180,84" : "124,140,255"
    }));
  }
  function drawField() {
    ctx.clearRect(0, 0, W, H);
    const link = 120 * DPR, reach = 180 * DPR;
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      if (!reduce) {
        const mx = d.x - mouse.x, my = d.y - mouse.y, md = Math.hypot(mx, my);
        if (md < reach && md > 0) { d.x += (mx / md) * .6 * DPR; d.y += (my / md) * .6 * DPR; }
        d.x += d.vx; d.y += d.vy;
        if (d.x < 0 || d.x > W) d.vx *= -1;
        if (d.y < 0 || d.y > H) d.vy *= -1;
      }
      for (let j = i + 1; j < dots.length; j++) {
        const e = dots[j], dx = d.x - e.x, dy = d.y - e.y, dist = dx * dx + dy * dy;
        if (dist < link * link) {
          ctx.strokeStyle = `rgba(124,140,255,${(1 - Math.sqrt(dist) / link) * .16})`;
          ctx.lineWidth = DPR * .8;
          ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.stroke();
        }
      }
      ctx.fillStyle = `rgba(${d.hue},.7)`;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  let fieldOn = true;
  function loopField() { if (fieldOn) drawField(); requestAnimationFrame(loopField); }
  sizeField();
  addEventListener("resize", sizeField);
  document.addEventListener("visibilitychange", () => { fieldOn = !document.hidden; });
  if (reduce) drawField(); else requestAnimationFrame(loopField);

  /* ---------------- Cursor + magnetic ---------------- */
  if (finePointer && !reduce) {
    const cur = document.querySelector(".cursor");
    let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    addEventListener("pointermove", e => {
      tx = e.clientX; ty = e.clientY;
      mouse.x = e.clientX * DPR; mouse.y = e.clientY * DPR;
      cur.classList.add("on");
    });
    document.addEventListener("pointerleave", () => { cur.classList.remove("on"); mouse.x = mouse.y = -9999; });
    (function follow() {
      cx += (tx - cx) * .2; cy += (ty - cy) * .2;
      cur.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(follow);
    })();
    document.querySelectorAll("a, button, label, .hop").forEach(el => {
      el.addEventListener("pointerenter", () => cur.classList.add("hover"));
      el.addEventListener("pointerleave", () => cur.classList.remove("hover"));
    });

    document.querySelectorAll(".magnetic").forEach(el => {
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * .25;
        const y = (e.clientY - r.top - r.height / 2) * .35;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transition = "transform .5s cubic-bezier(.2,.8,.2,1)";
        el.style.transform = "";
        setTimeout(() => (el.style.transition = ""), 500);
      });
    });

    document.querySelectorAll(".sys").forEach(card => {
      card.addEventListener("pointermove", e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", px * 100 + "%");
        card.style.setProperty("--my", py * 100 + "%");
        card.style.transform = `rotateX(${(.5 - py) * 6}deg) rotateY(${(px - .5) * 8}deg)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }

  /* ---------------- Name decode ---------------- */
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*";
  function scramble(el, delay) {
    const text = el.dataset.text || el.textContent;
    el.dataset.text = text;
    el.textContent = "";
    const spans = [...text].map(ch => {
      const s = document.createElement("span");
      s.className = "glyph";
      s.textContent = ch;
      el.appendChild(s);
      return s;
    });
    if (reduce) return;
    spans.forEach((s, i) => {
      const final = s.textContent;
      s.classList.add("scrambling");
      const settleAt = performance.now() + delay + 300 + i * 90;
      (function tick(now) {
        if (now >= settleAt) { s.textContent = final; s.classList.remove("scrambling"); return; }
        if (Math.random() < .5) s.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
        requestAnimationFrame(tick);
      })(performance.now());
    });
  }
  document.querySelectorAll("[data-scramble]").forEach((el, i) => scramble(el, i * 280));

  /* ---------------- Logo: back to top ---------------- */
  document.querySelector(".mark").addEventListener("click", e => {
    e.preventDefault();
    history.replaceState(null, "", location.pathname + location.search);
    if (window.scrollY > 40) {
      if (lenis) lenis.scrollTo(0, { duration: 1.4 });
      else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    } else {
      // Already at the top: replay the name animation so the click visibly does something
      document.querySelectorAll("[data-scramble]").forEach((el, i) => {
        el.textContent = el.dataset.text;
        scramble(el, i * 200);
      });
    }
  });

  /* ---------------- Router console simulation ---------------- */
  const hops = [...document.querySelectorAll(".hop")];
  const out = document.getElementById("output-text");
  const checks = document.getElementById("checks");
  const runBtn = document.getElementById("run");
  const limit = document.getElementById("limit");
  const KEPT = new Set(["may", "not", "always"]);
  const ANSWER = "Students may not always see when a rewrite alters what their work actually means.";
  let running = false;

  function setHop(i, cls, label) {
    const h = hops[i];
    h.classList.remove("trying", "failed", "ok", "skipped");
    if (cls) h.classList.add(cls);
    h.querySelector(".hop-state").textContent = label;
  }
  function addCheck(text, info) {
    const c = document.createElement("span");
    c.className = "check" + (info ? " info" : "");
    c.textContent = text;
    checks.appendChild(c);
  }

  async function runRequest() {
    if (running) return;
    running = true;
    runBtn.disabled = true;
    runBtn.textContent = "Routing…";
    hops.forEach((_, i) => setHop(i, "", "idle"));
    out.innerHTML = '<span class="caret"></span>';
    checks.innerHTML = "";

    let winner = -1;
    for (let i = 0; i < hops.length; i++) {
      setHop(i, "trying", "sending…");
      await sleep(650);
      if (i === 0 && limit.checked) {
        setHop(i, "failed", "429 · skip until reset");
        await sleep(350);
        continue;
      }
      setHop(i, "ok", "200 · answered");
      winner = i;
      for (let j = i + 1; j < hops.length; j++) setHop(j, "skipped", "not needed");
      break;
    }

    const caret = out.querySelector(".caret");
    for (const word of ANSWER.split(" ")) {
      const t = document.createElement("span");
      const bare = word.toLowerCase().replace(/[^a-z]/g, "");
      t.className = "tok" + (KEPT.has(bare) ? " kept" : "");
      t.textContent = word + " ";
      out.insertBefore(t, caret);
      await sleep(70 + Math.random() * 60);
    }

    await sleep(200);
    ["may", "not", "always"].forEach(w => addCheck(`kept “${w}”`));
    await sleep(150);
    addCheck("no added cause");
    await sleep(150);
    const name = hops[winner].querySelector(".hop-name").textContent + " " + hops[winner].querySelector(".hop-model").textContent;
    addCheck(`answered by ${name}`, true);

    runBtn.disabled = false;
    runBtn.textContent = "Run again";
    running = false;
  }
  runBtn.addEventListener("click", runRequest);
  limit.addEventListener("change", () => { if (!running) runRequest(); });

  // Auto-run once when the console first comes into view
  const consoleEl = document.getElementById("console");
  new IntersectionObserver((entries, obs) => {
    if (entries[0].isIntersecting) { obs.disconnect(); setTimeout(runRequest, reduce ? 0 : 1400); }
  }, { threshold: .4 }).observe(consoleEl);

  /* ---------------- Count-up numbers ---------------- */
  const numObs = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      obs.unobserve(entry.target);
      const el = entry.target, end = +el.dataset.count, pre = el.dataset.prefix || "";
      if (reduce || end === 0) { el.textContent = pre + end; return; }
      const t0 = performance.now(), dur = 1400;
      (function step(now) {
        const p = Math.min(1, (now - t0) / dur), eased = 1 - Math.pow(1 - p, 4);
        el.textContent = pre + Math.round(end * eased);
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: .6 });
  document.querySelectorAll(".num-value").forEach(n => {
    n.textContent = (n.dataset.prefix || "") + "0";
    numObs.observe(n);
  });

  /* ---------------- Pipeline steps ---------------- */
  const steps = [...document.querySelectorAll(".step")];
  const stages = [...document.querySelectorAll(".pv-stage")];
  function activate(i) {
    steps.forEach((s, k) => s.classList.toggle("active", k === i));
    stages.forEach((s, k) => s.classList.toggle("show", k === i));
  }
  activate(0);
  const stepObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) activate(+e.target.dataset.step); });
  }, { rootMargin: "-45% 0px -45% 0px" });
  steps.forEach(s => stepObs.observe(s));

  /* ---------------- MRI slices light up in turn ---------------- */
  const slices = [...document.querySelectorAll(".mri-stack i")];
  let sliceTimer = null, sliceIdx = 0;
  new IntersectionObserver(entries => {
    const vis = entries[0].isIntersecting;
    if (vis && !sliceTimer && !reduce) {
      sliceTimer = setInterval(() => {
        slices.forEach(s => s.classList.remove("hot"));
        slices[sliceIdx % slices.length].classList.add("hot");
        sliceIdx++;
      }, 260);
    } else if (!vis && sliceTimer) { clearInterval(sliceTimer); sliceTimer = null; }
  }).observe(document.querySelector(".mri"));

  /* ---------------- GSAP: entrance + scroll motion ---------------- */
  if (!hasGSAP || reduce) return;

  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

  // Hero entrance — one orchestrated sequence
  gsap.timeline({ defaults: { ease: "expo.out", duration: 1.1 } })
    .from(".top", { y: -30, opacity: 0, duration: .8 })
    .from(".status", { y: 20, opacity: 0 }, "<.1")
    .from(".hero-role, .hero-lead", { y: 30, opacity: 0, stagger: .1 }, "<.5")
    .from(".hero-actions .btn", { y: 24, opacity: 0, stagger: .08 }, "<.2")
    .from(".console", { y: 60, opacity: 0, rotateX: 8, transformPerspective: 1200, duration: 1.4 }, "<-.4")
    .from(".chain", { y: 16, opacity: 0, duration: .7 }, "<.5");

  if (!window.ScrollTrigger) return;

  // Split headings into words that rise into place
  document.querySelectorAll("[data-split]").forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute("aria-label", h.textContent.trim());
    h.innerHTML = words.map(w => `<span class="split-word" aria-hidden="true"><span>${w}</span></span>`).join(" ");
    gsap.from(h.querySelectorAll(".split-word > span"), {
      yPercent: 115, rotate: 4, duration: 1.1, ease: "expo.out", stagger: .08,
      scrollTrigger: { trigger: h, start: "top 85%" }
    });
  });

  // Rewrova title drifts sideways while you scroll past it
  gsap.to(".case-title", {
    xPercent: -6, ease: "none",
    scrollTrigger: { trigger: ".rewrova", start: "top bottom", end: "top top", scrub: true }
  });

  gsap.from(".stack li", {
    y: 20, opacity: 0, stagger: .04, duration: .7, ease: "power3.out",
    scrollTrigger: { trigger: ".stack", start: "top 88%" }
  });

  // MRI stack: slices spread apart and turn as you scroll
  gsap.fromTo(".mri-stack",
    { rotateX: 70, rotateZ: -60, scale: .8 },
    { rotateX: 52, rotateZ: 20, scale: 1, ease: "none",
      scrollTrigger: { trigger: ".research", start: "top bottom", end: "bottom top", scrub: 1 } });
  slices.forEach((s, i) => {
    gsap.fromTo(s, { z: (i - 5.5) * 4 }, {
      z: (i - 5.5) * 14, ease: "none",
      scrollTrigger: { trigger: ".research", start: "top 80%", end: "center center", scrub: 1 }
    });
  });

  gsap.from(".facts > div", {
    x: 40, opacity: 0, stagger: .1, duration: .9, ease: "expo.out",
    scrollTrigger: { trigger: ".facts", start: "top 85%" }
  });

  gsap.from(".sys", {
    y: 80, opacity: 0, rotateX: -10, transformPerspective: 1200, stagger: .15, duration: 1.2, ease: "expo.out",
    clearProps: "transform",
    scrollTrigger: { trigger: ".systems-track", start: "top 85%" }
  });

  gsap.from(".now-item", {
    y: 40, opacity: 0, stagger: .12, duration: 1, ease: "expo.out",
    scrollTrigger: { trigger: ".now-grid", start: "top 85%" }
  });

  gsap.from(".contact-big", {
    scale: .7, opacity: 0, duration: 1.4, ease: "expo.out",
    scrollTrigger: { trigger: ".contact", start: "top 75%" }
  });
})();
