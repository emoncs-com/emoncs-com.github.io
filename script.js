(function () {
  const root = document.documentElement;
  root.classList.add("js");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.getElementById("year").textContent = new Date().getFullYear();

  // Header border once the page scrolls
  const top = document.querySelector(".top");
  const onScroll = () => top.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- System map ----------
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("map");
  const gLinks = svg.querySelector(".links");
  const gPackets = svg.querySelector(".packets");
  const gNodes = svg.querySelector(".nodes");
  const caption = document.getElementById("caption-text");
  const defaultCaption = caption.textContent;

  const W = 146, H = 54;
  const nodes = {
    admin:   { x: 260, y: 50,  label: "Admin",   sub: "sets everything up", role: true,
               info: "Admin creates subjects and sections, adds teachers and students, and assigns teachers to sections." },
    subject: { x: 96,  y: 172, label: "Subject", sub: "e.g. CSE101",
               info: "A subject such as CSE101 Programming Fundamentals. One subject can run in many sections." },
    section: { x: 424, y: 172, label: "Section", sub: "A, B, C …",
               info: "Each section of a subject gets its own teacher and its own list of students." },
    teacher: { x: 96,  y: 300, label: "Teacher", sub: "assigned per section", role: true,
               info: "Teachers only see the sections they are assigned to, and enter marks for those students." },
    student: { x: 424, y: 300, label: "Student", sub: "enrolled in sections", role: true,
               info: "Students log in to see their own sections, marks and results, never anyone else's." },
    marks:   { x: 96,  y: 416, label: "Marks",   sub: "mid, final, tests",
               info: "Marks are weighted: mid term 25%, class tests 10%, assignments 10%, attendance 5%, final 50%." },
    result:  { x: 424, y: 416, label: "Result",  sub: "grade + progress",
               info: "Weighted marks turn into a grade, shown on the student's dashboard." }
  };

  const links = [
    ["admin", "subject"], ["admin", "section"], ["subject", "section"],
    ["section", "teacher"], ["section", "student"],
    ["teacher", "marks"], ["marks", "result"], ["result", "student"]
  ];

  function edgePoint(n, toward) {
    // Point on the rectangle edge facing the other node
    const dx = toward.x - n.x, dy = toward.y - n.y;
    const sx = Math.abs(dx) / (W / 2), sy = Math.abs(dy) / (H / 2);
    const s = Math.max(sx, sy) || 1;
    return { x: n.x + dx / s, y: n.y + dy / s };
  }

  function pathFor(a, b) {
    const p = edgePoint(a, b), q = edgePoint(b, a);
    const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    // Gentle bend so lines don't look ruler-straight
    const nx = -(q.y - p.y), ny = q.x - p.x;
    const len = Math.hypot(nx, ny) || 1;
    const bend = 18;
    const cx = mx + (nx / len) * bend, cy = my + (ny / len) * bend;
    return `M${p.x.toFixed(1)},${p.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${q.x.toFixed(1)},${q.y.toFixed(1)}`;
  }

  const linkEls = links.map(([a, b], i) => {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("class", "link");
    path.setAttribute("d", pathFor(nodes[a], nodes[b]));
    path.dataset.a = a; path.dataset.b = b;
    gLinks.appendChild(path);
    const length = path.getTotalLength();

    const packet = document.createElementNS(NS, "circle");
    packet.setAttribute("class", "packet");
    packet.setAttribute("r", "4.5");
    packet.style.opacity = "0";
    gPackets.appendChild(packet);

    return { path, packet, length, a, b, offset: (i * 0.37) % 1, speed: 0.22 + (i % 3) * 0.04 };
  });

  const nodeEls = {};
  Object.entries(nodes).forEach(([id, n], i) => {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "node" + (n.role ? " role" : ""));
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", `${n.label}: ${n.info}`);
    g.dataset.id = id;

    const rect = document.createElementNS(NS, "rect");
    rect.setAttribute("x", n.x - W / 2);
    rect.setAttribute("y", n.y - H / 2);
    rect.setAttribute("width", W);
    rect.setAttribute("height", H);
    rect.setAttribute("rx", n.role ? 27 : 8);

    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", n.x);
    t.setAttribute("y", n.y - 2);
    t.setAttribute("text-anchor", "middle");
    t.textContent = n.label;

    const s = document.createElementNS(NS, "text");
    s.setAttribute("class", "sub");
    s.setAttribute("x", n.x);
    s.setAttribute("y", n.y + 15);
    s.setAttribute("text-anchor", "middle");
    s.textContent = n.sub;

    g.append(rect, t, s);
    gNodes.appendChild(g);
    nodeEls[id] = g;
    n.order = i;
  });

  // Selecting a node highlights its connections
  let active = null;
  function select(id) {
    active = active === id ? null : id;
    Object.entries(nodeEls).forEach(([nid, el]) => {
      el.classList.toggle("active", nid === active);
      el.setAttribute("aria-pressed", nid === active ? "true" : "false");
    });
    if (!active) {
      linkEls.forEach(l => { l.path.classList.remove("on", "off"); l.packet.classList.remove("off"); });
      Object.values(nodeEls).forEach(el => el.classList.remove("dim"));
      caption.textContent = defaultCaption;
      return;
    }
    const near = new Set([active]);
    linkEls.forEach(l => {
      const hit = l.a === active || l.b === active;
      l.path.classList.toggle("on", hit);
      l.path.classList.toggle("off", !hit);
      l.packet.classList.toggle("off", !hit);
      if (hit) { near.add(l.a); near.add(l.b); }
    });
    Object.entries(nodeEls).forEach(([nid, el]) => el.classList.toggle("dim", !near.has(nid)));
    caption.textContent = nodes[active].info;
  }

  gNodes.addEventListener("click", e => {
    const g = e.target.closest(".node");
    if (g) select(g.dataset.id);
  });
  gNodes.addEventListener("keydown", e => {
    const g = e.target.closest(".node");
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(g.dataset.id); }
  });
  svg.addEventListener("click", e => {
    if (!e.target.closest(".node") && active) select(active);
  });

  // ---------- Load sequence: lines draw in, then data starts moving ----------
  function placePackets(t) {
    linkEls.forEach(l => {
      const p = ((t * l.speed + l.offset) % 1) * l.length;
      const pt = l.path.getPointAtLength(p);
      l.packet.setAttribute("cx", pt.x);
      l.packet.setAttribute("cy", pt.y);
    });
  }

  if (reduceMotion) {
    placePackets(0);
    linkEls.forEach(l => (l.packet.style.opacity = "1"));
    root.classList.add("loaded");
    return; // static map, no moving packets
  }

  Object.values(nodeEls).forEach(el => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.5s ease";
  });
  linkEls.forEach(l => {
    l.path.style.strokeDasharray = l.length;
    l.path.style.strokeDashoffset = l.length;
  });

  requestAnimationFrame(() => {
    root.classList.add("loaded");

    Object.values(nodeEls).forEach(el => {
      el.style.transitionDelay = (0.25 + nodes[el.dataset.id].order * 0.09) + "s";
      el.style.opacity = "";
    });
    // After the entrance, clicks should respond immediately
    setTimeout(() => {
      Object.values(nodeEls).forEach(el => { el.style.transition = ""; el.style.transitionDelay = ""; });
    }, 1800);

    linkEls.forEach((l, i) => {
      l.path.style.transition = `stroke-dashoffset 0.9s cubic-bezier(.4,0,.2,1) ${0.7 + i * 0.08}s, stroke 0.3s, stroke-width 0.3s, opacity 0.3s`;
      l.path.style.strokeDashoffset = "0";
    });

    const start = performance.now() + 1700;
    let running = true;
    function frame(now) {
      if (!running) return;
      if (now >= start) {
        const t = (now - start) / 1000;
        placePackets(t);
        linkEls.forEach(l => {
          if (l.packet.style.opacity !== "1") l.packet.style.opacity = "1";
        });
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // Pause the loop when the map is off screen
    new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const was = running;
        running = entry.isIntersecting;
        if (running && !was) requestAnimationFrame(frame);
      });
    }).observe(svg);
  });
})();
