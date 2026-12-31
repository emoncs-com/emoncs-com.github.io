// Simulation of Rewrova's fallback chain. No network calls.
(() => {
  "use strict";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));

  const run = document.getElementById("run");
  const answer = document.getElementById("answer");
  const checks = document.getElementById("checks");
  const hops = [...document.querySelectorAll(".hop")].map(el => ({
    el,
    name: el.querySelector(".hop-name").textContent,
    state: el.querySelector(".hop-state"),
    limited: el.querySelector("input"),
    resting: false // true once a 429 has been seen, so the next request skips it
  }));

  const show = (hop, cls, text) => {
    hop.el.className = "hop " + cls;
    hop.state.textContent = text;
  };

  hops.forEach(hop => hop.limited.addEventListener("change", () => {
    hop.resting = false;
    show(hop, "", "Ready");
  }));

  async function send() {
    run.disabled = true;
    hops.forEach(h => { h.limited.disabled = true; show(h, "", h.resting ? "Resting" : "Ready"); });
    answer.className = "waiting";
    answer.textContent = "Waiting for a model…";
    checks.textContent = "";

    let winner = null;
    for (const hop of hops) {
      if (hop.resting) { show(hop, "failed", "Skipped until reset"); await wait(150); continue; }
      show(hop, "trying", "Trying…");
      await wait(600);
      if (hop.limited.checked) {
        hop.resting = true;
        show(hop, "failed", "429, limit reached");
        await wait(250);
        continue;
      }
      show(hop, "ok", "Answered");
      winner = hop;
      break;
    }

    answer.className = "";
    if (winner) {
      answer.innerHTML = "Students <mark>may not always</mark> see when a rewrite alters what their work actually means.";
      checks.textContent = `Answered by ${winner.name}. “May”, “not” and “always” were kept, and no new cause was added.`;
    } else {
      answer.textContent = "Every AI model has reached its limit. Wait, then try again.";
      checks.textContent = "No guess and no half answer. Untick a model to bring it back.";
    }
    hops.forEach(h => { h.limited.disabled = false; });
    run.disabled = false;
    run.textContent = "Send again";
  }
  run.addEventListener("click", send);
})();
