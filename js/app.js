/* app.js - renders the site from cases.js. Plain JavaScript, no build step.
   Routes: #/ (cases), #/case/ID, #/method, #/about */
{
  const app = document.getElementById("app");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = { area: "All", node: null, shown: {} };

  const solved = CASES.filter((c) => c.status === "Solved").length;
  const areas = ["All", ...new Set([...CASES, ...QUEUED].map((c) => c.area))];
  const casesOn = (id) => CASES.filter((c) => c.node === id);

  /* ---------- small building blocks ---------- */
  function term(cmd, out, none) {
    const c = cmd ? `<div class="cmd">${esc(cmd)}</div>` : "";
    const o = out ? `<pre>${esc(out)}</pre>` : none ? `<div class="none">${esc(none)}</div>` : "";
    return c || o ? `<div class="term">${c}${o}</div>` : "";
  }
  function quiz(q, key) {
    const opts = q.options.map((o, i) => `<button type="button" data-quiz="${key}" data-i="${i}">${esc(o.t)}</button>`).join("");
    return `<div class="quiz" id="quiz-${key}"><p>${esc(q.q)}</p><div class="opts">${opts}</div><p class="why muted" hidden></p></div>`;
  }

  /* ---------- the network map ---------- */
  function drawMap() {
    const box = document.getElementById("map");
    if (!box) return;
    const W = box.clientWidth, H = box.clientHeight, P = 34;
    const X = (f) => P + f * (W - 2 * P), Y = (f) => 26 + f * (H - 70);
    const at = Object.fromEntries(NODES.map((n) => [n.id, n]));
    const zones = ZONES.map((z) => `<rect x="${X(z.x0)}" y="${Y(z.y0) - 28}" width="${X(z.x1) - X(z.x0)}" height="${Y(z.y1) - Y(z.y0) + 70}" rx="12" fill="none" stroke="#ffffff40" stroke-dasharray="6 6"/>
      <text x="${X(z.x0) + 14}" y="${Y(z.y0) - 8}" fill="#b8c6e6" font-size="13">${esc(z.label)}</text>`).join("");
    const links = LINKS.map(([a, b]) => `<line x1="${X(at[a].x)}" y1="${Y(at[a].y)}" x2="${X(at[b].x)}" y2="${Y(at[b].y)}" stroke="#7f93c4" stroke-width="2"/>`).join("");
    const nodes = NODES.map((n) => {
      const x = X(n.x), y = Y(n.y), count = casesOn(n.id).length, on = state.node === n.id;
      const icon = {
        cloud: `<ellipse cx="0" cy="0" rx="44" ry="20" fill="#16306d" class="ring" stroke="#7f93c4"/>`,
        router: `<ellipse cx="0" cy="0" rx="24" ry="14" fill="#2f6db5" class="ring" stroke="#7f93c4"/><path d="M-11,0 h22 M-11,0 l5,-3 M-11,0 l5,3 M11,0 l-5,-3 M11,0 l-5,3" stroke="#fff" stroke-width="1.8" fill="none"/>`,
        firewall: `<rect x="-24" y="-15" width="48" height="30" rx="3" fill="#c9473f" class="ring" stroke="#7f93c4"/><path d="M-24,-5 h48 M-24,5 h48 M-8,-15 v10 M8,-15 v10 M0,-5 v10 M-16,-5 v10 M16,-5 v10 M-8,5 v10 M8,5 v10" stroke="#f3d3cf" stroke-width="1.1"/>`,
        switch: `<rect x="-42" y="-12" width="84" height="24" rx="4" fill="#2f6db5" class="ring" stroke="#7f93c4"/><path d="M-20,0 h14 M6,0 h14 M-20,0 l4,-3 M-20,0 l4,3 M20,0 l-4,-3 M20,0 l-4,3" stroke="#fff" stroke-width="1.6" fill="none"/>`,
        server: `<rect x="-14" y="-22" width="28" height="44" rx="3" fill="#3c4d6b" class="ring" stroke="#7f93c4"/><rect x="-9" y="-16" width="18" height="4" fill="#9fb3d6"/><rect x="-9" y="-9" width="18" height="4" fill="#9fb3d6"/><circle cx="6" cy="14" r="2.4" fill="#5fd35f"/>`,
        pc: `<rect x="-20" y="-18" width="40" height="27" rx="3" fill="#3c4d6b" class="ring" stroke="#7f93c4"/><rect x="-15" y="-13" width="30" height="17" fill="#a9cdf0"/><rect x="-11" y="12" width="22" height="4" rx="2" fill="#3c4d6b"/>`
      }[n.kind];
      // NAT boxes and the switch sit close above each other, so their labels go to the left side;
      // every other device gets its label underneath.
      const side = n.kind === "firewall" || n.kind === "switch";
      const lx = side ? (n.kind === "switch" ? -48 : -32) : 0;
      const ly = side ? (n.kind === "switch" ? -4 : 8) : n.kind === "server" ? 40 : 34;
      const anchor = side ? "end" : "middle";
      const label = n.kind === "cloud" ? "" : `<text x="${lx}" y="${ly}" text-anchor="${anchor}" fill="#fff" font-size="12.5" font-weight="600">${esc(n.label)}</text>
        <text x="${lx}" y="${ly + 15}" text-anchor="${anchor}" fill="#b8c6e6" font-size="12">${esc(n.sub || "")}</text>`;
      const cloudText = n.kind === "cloud" ? `<text y="5" text-anchor="middle" fill="#fff" font-size="14" font-weight="600">${esc(n.label)}</text>` : "";
      const badge = count ? `<g transform="translate(${n.kind === "switch" ? 46 : 24},-20)"><circle r="12" fill="#ff3d7f"/><text y="4.5" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">${count}</text></g>` : "";
      const tip = count ? `${n.label}: ${count} case${count > 1 ? "s" : ""}` : n.label;
      return `<g class="node${on ? " on" : ""}" transform="translate(${x},${y})" tabindex="${count ? 0 : -1}" role="button" aria-label="${esc(tip)}" data-node="${n.id}" opacity="${count || n.kind !== "server" && n.kind !== "pc" ? 1 : 0.55}">
        <title>${esc(tip)}</title>${icon}${cloudText}${label}${badge}</g>`;
    }).join("");
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-label="Lab network map">${zones}${links}${nodes}</svg>`;
  }
  const mapObserver = new ResizeObserver(drawMap);

  /* ---------- home: the case queue ---------- */
  function home() {
    const diag = CASES.filter((c) => c.status === "Diagnosed").length;
    app.innerHTML = `
      <section class="hero band"><div class="wrap">
        <div class="hero-head">
          <div><h1>Operations Technician Casebook</h1>
            <p>Faults I caused on purpose in my own lab, then diagnosed and fixed like real tickets. Open a case to work through it step by step, with the real commands and output.</p></div>
          <div class="figures">
            <div class="figure hot"><b>${solved}</b><span>cases solved</span></div>
            <div class="figure"><b>${diag}</b><span>diagnosed, fix planned</span></div>
            <div class="figure"><b>${QUEUED.length}</b><span>in the queue</span></div>
          </div>
        </div>
        <div class="map-stage">
          <div class="map-scroll"><div class="map" id="map"></div></div>
          <div class="device-panel" id="panel" role="dialog" aria-modal="false" aria-labelledby="panel-title" hidden></div>
        </div>
        <p class="map-hint">Click a device with a number to see what went wrong there and how I fixed it.<span class="swipe"> Swipe sideways to see the whole map.</span></p>
      </div></section>
      <section class="band"><div class="wrap">
        <div class="queue-head"><h2>Case queue</h2>
          <div class="chips" role="group" aria-label="Filter by area">${areas.map((a) => `<button type="button" class="chip" data-area="${esc(a)}" aria-pressed="${state.area === a}">${esc(a)}</button>`).join("")}</div>
        </div>
        <div class="tickets" id="tickets"></div>
      </div></section>`;
    renderTickets();
    mapObserver.observe(document.getElementById("map"));
    drawMap();
    // On a phone the map is wider than the screen: start the scroll in the middle so the internet and router show.
    const scroller = document.querySelector(".map-scroll");
    scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
  }
  function renderTickets() {
    const match = (c) => (state.area === "All" || c.area === state.area) && (!state.node || c.node === state.node);
    const done = CASES.filter(match).map((c) => `
      <a class="ticket" href="#/case/${esc(c.id)}">
        <span class="id">${esc(c.id)}</span>
        <span><span class="t">${esc(c.title)}</span><br><span class="q">${esc(c.ticket)}</span></span>
        <span class="meta">${esc(c.area)} · ${esc(c.level)}</span>
        <span class="status s-${esc(c.status)}">${esc(c.status)}</span>
      </a>`).join("");
    const queued = state.node ? "" : QUEUED.filter(match).map((c) => `
      <div class="ticket queued">
        <span class="id">${esc(c.id)}</span>
        <span><span class="t">${esc(c.title)}</span><br><span class="q">${esc(c.ticket)}</span></span>
        <span class="meta">${esc(c.area)} · ${esc(c.level)}</span>
        <span class="status s-Queued">Not run yet</span>
      </div>`).join("");
    const nodeNote = state.node ? `<p class="muted">Showing cases on ${esc(NODES.find((n) => n.id === state.node).label)}. <button type="button" class="chip" data-clear>Show all devices</button></p>` : "";
    document.getElementById("tickets").innerHTML = nodeNote + (done + queued || `<p class="empty">No cases match this filter yet.</p>`);
  }

  /* ---------- evidence to conclusion: why the fix is the right one ---------- */
  function reasoning(r) {
    const rows = r.evidence.map((e, i) => `
      <li style="--i:${i}"><code>${esc(e.seen)}</code><span class="arrow" aria-hidden="true">→</span><span>${esc(e.means)}</span></li>`).join("");
    return `
      <section class="reasoning">
        <h2>How I reached the fix</h2>
        <p class="note">What each result showed, and what it ruled out.</p>
        <ol class="evidence">${rows}</ol>
        <div class="verdict">
          <div><h3>Conclusion</h3><p>${esc(r.conclusion)}</p></div>
          ${r.tool ? `<div><h3>Why this tool</h3><p>${esc(r.tool)}</p></div>` : ""}
        </div>
      </section>`;
  }

  /* ---------- one case, worked step by step ---------- */
  function casePage(id) {
    const c = CASES.find((x) => x.id === id);
    if (!c) { app.innerHTML = `<section class="band"><div class="wrap"><h2>Case not found</h2><p><a href="#/">Back to the queue</a></p></div></section>`; return; }
    const shown = state.shown[id] ?? 1;
    const total = c.steps.length, all = shown >= total;
    const steps = c.steps.slice(0, shown).map((s, i) => `
      <div class="step"><span class="n">${i + 1}</span><div>
        <h3>${esc(s.title)}</h3>
        ${term(s.cmd, s.out, s.cmd && !s.out ? "Output not saved for this step." : "")}
        ${s.note ? `<p class="note">${esc(s.note)}</p>` : ""}
        ${s.quiz ? quiz(s.quiz, `${id}-${i}`) : ""}
      </div></div>`).join("");
    const box = (title, b) => b ? `<div class="box"><h3>${title}</h3>${b.note && !b.cmd ? `<p>${esc(b.note)}</p>` : ""}${term(b.cmd, b.out)}${b.cmd && b.note ? `<p class="note">${esc(b.note)}</p>` : ""}</div>` : "";
    const next = CASES[(CASES.indexOf(c) + 1) % CASES.length];
    app.innerHTML = `
      <section class="case-head band"><div class="wrap">
        <a class="back" href="#/">← Case queue</a>
        <div class="case-grid">
          <div><h1>${esc(c.title)}</h1><p class="ticket-text">“${esc(c.ticket)}”</p>
            <div class="tags">${c.skills.map((s) => `<span class="tag">${esc(s)}</span>`).join("")}</div></div>
          <div class="slip"><dl>
            <dt>Case</dt><dd>${esc(c.id)}</dd>
            <dt>Status</dt><dd>${esc(c.status)}</dd>
            <dt>Area</dt><dd>${esc(c.area)} · ${esc(c.level)}</dd>
            <dt>Host</dt><dd>${esc(NODES.find((n) => n.id === c.node).label)}</dd>
            <dt>Date</dt><dd>${esc(c.date)}</dd>
            ${c.time ? `<dt>Time to fix</dt><dd>${esc(c.time)}</dd>` : ""}
          </dl></div>
        </div>
      </div></section>
      <section class="band"><div class="wrap">
        <div class="progress" aria-label="Step ${shown} of ${total}">${c.steps.map((_, i) => `<i class="${i < shown ? "done" : ""}"></i>`).join("")}</div>
        ${c.broke ? `<div class="box broke"><h3>What the break script did</h3>${term(c.broke.cmd)}<p class="note">${esc(c.broke.note)}</p></div>` : ""}
        ${steps}
        <div class="controls">${all ? "" : `<button type="button" class="btn" data-step="next">Next step (${shown + 1} of ${total})</button><button type="button" class="btn ghost" data-step="all">Show all steps</button>`}</div>
        ${all && c.reasoning ? reasoning(c.reasoning) : ""}
        ${all ? `<div class="outcome">
          <div class="box"><h3>Root cause</h3><p>${esc(c.cause)}</p></div>
          ${box("Fix", c.fix)}${box("Verification", c.verify)}
          ${c.repeat ? `<div class="box"><h3>Repeat run, ${esc(c.repeat.date)}</h3>${c.repeat.time ? `<p class="note" style="margin-top:0">Time: ${esc(c.repeat.time)}</p>` : ""}${term(c.repeat.cmd, c.repeat.out)}<p class="note">${esc(c.repeat.note)}</p></div>` : ""}
          ${c.lesson ? `<div class="box"><h3>Why it matters</h3><p>${esc(c.lesson)}</p></div>` : ""}
          ${c.learned ? `<div class="box"><h3>What I learned</h3><p>${esc(c.learned)}</p></div>` : ""}
          ${c.after ? `<div class="box"><h3>Follow-on case</h3><p><a href="#/case/${esc(c.after)}">${esc(c.after)}: ${esc(CASES.find((x) => x.id === c.after).title)}</a></p></div>` : ""}
        </div>
        <div class="controls" style="margin:24px 0 0"><a class="btn ghost" href="${REPO + esc(c.runbook)}" target="_blank" rel="noopener">Full write-up on GitHub</a><a class="btn" href="#/case/${esc(next.id)}">Next case: ${esc(next.title)}</a></div>` : ""}
      </div></section>`;
  }

  /* ---------- method and about ---------- */
  const STOPS = [
    ["Event", "Something breaks. A script injects the fault and prints the ticket."],
    ["Detect", "Confirm what the user sees: curl, ping, a check script, a log search."],
    ["Diagnose", "One layer at a time: status, logs, network, config. Write down every command."],
    ["Fix", "The smallest change that restores the service, tested before it goes live."],
    ["Verify", "Check it like closing a ticket: status, the user's view, the check script."],
    ["Document", "Runbook, journal entry and the restore script back to a known good state."]
  ];
  function method() {
    app.innerHTML = `
      <section class="band"><div class="wrap">
        <h1>How I work a case</h1>
        <p class="note" style="font-size:17px">The same loop a 24/7 operations shift uses, in one person's lab.</p>
        <div class="route">${STOPS.map(([t, d]) => `<div class="stop"><h3>${t}</h3><p>${d}</p></div>`).join("")}</div>
        <div class="cols">
          <div class="prose"><h2>Network faults, layer by layer</h2>
            <p>Each step only makes sense if the one before it worked: IP configuration, then the gateway, then the target by IP, then DNS, then the path, then the service port. A working ping does not prove the service works, and a failed ping does not prove the host is down.</p></div>
          ${term("ipconfig /all\nping <gateway>\nping <server-ip>\nnslookup <name>\ntracert <server-ip>\nTest-NetConnection <host> -Port 443")}
        </div>
        <div class="cols">
          <div class="prose"><h2>Safe fault injection</h2>
            <p>Every break script refuses to run unless the hostname is a lab machine, asks me to type yes, and has a matching restore script. Typing y instead of yes aborts with nothing changed.</p></div>
          ${term("sudo ./break.sh", "This will STOP and DISABLE nginx on ops-lnx01.\nType 'yes' to continue: y\nAborted. Nothing was changed.")}
        </div>
      </div></section>`;
  }
  function about() {
    app.innerHTML = `
      <section class="band"><div class="wrap cols" style="margin-top:0">
        <div class="prose"><h1>About this casebook</h1>
          <p style="margin-top:16px">I am training for a role as an operations technician: the first person on shift who handles events, incidents and changes on Windows and Linux servers. To practise, I built a lab with Windows Server, Ubuntu servers, Ansible, Splunk and Kubernetes, and wrote scripts that break it in realistic ways.</p>
          <p>This site shows those cases as tickets. It is a one-person lab, not a company's support process, so there are no second or third line teams here. What it does show is the method, the real commands and the real output.</p>
          <p>Cases marked Diagnosed have a known root cause and a planned fix. Cases marked Not run yet exist as scripts in the lab and will move up the queue as I work through them.</p></div>
        <div class="box"><h3>The lab</h3>
          <p class="note">VMware Workstation on a Windows PC for the main lab (DC01, SPLUNK01, WS01, OPS-LNX01, OPS-LNX02), and Multipass on my Mac as a fast second lab.</p>
          <div class="controls" style="margin:16px 0 0"><a class="btn" href="https://github.com/ulaskorhan/operations-technician-simulation" target="_blank" rel="noopener">Lab repository on GitHub</a></div></div>
      </div></section>`;
  }

  /* ---------- device panel: what went wrong on one device, and how it was fixed ---------- */
  const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Where the device sits inside the map stage, so the panel can grow out of it.
  function nodeOrigin(id) {
    const g = document.querySelector(`#map [data-node="${id}"]`), stage = document.querySelector(".map-stage");
    if (!g) return ["50%", "50%"];
    const a = g.getBoundingClientRect(), b = stage.getBoundingClientRect();
    return [`${a.left + a.width / 2 - b.left}px`, `${a.top + a.height / 2 - b.top}px`];
  }

  function panelCard(c, i) {
    const fix = c.fix?.cmd ? `<div class="mini-term">${esc(c.fix.cmd)}</div>` : `<p>${esc(c.fix?.note || "")}</p>`;
    return `
      <article class="dcard" style="--i:${i}">
        <header><span class="id">${esc(c.id)}</span><span class="status s-${esc(c.status)}">${esc(c.status)}</span></header>
        <h3>${esc(c.title)}</h3>
        <dl>
          <dt>Problem</dt><dd>“${esc(c.ticket)}”</dd>
          <dt>Root cause</dt><dd>${esc(c.cause)}</dd>
          ${c.fix ? `<dt>${c.status === "Solved" ? "Fix" : "Next step"}</dt><dd>${fix}</dd>` : ""}
          ${c.time ? `<dt>Time to fix</dt><dd>${esc(c.time)}</dd>` : ""}
        </dl>
        <a class="btn" href="#/case/${esc(c.id)}">Work through it step by step</a>
      </article>`;
  }

  function openPanel(id) {
    const panel = document.getElementById("panel");
    const n = NODES.find((x) => x.id === id), list = casesOn(id);
    const others = NODES.filter((x) => casesOn(x.id).length);
    state.node = id;
    panel.innerHTML = `
      <div class="panel-head">
        <div><p class="eyebrow">${esc(n.sub || "")}</p>
          <h2 id="panel-title">${esc(n.label)} <span>${list.length} case${list.length > 1 ? "s" : ""}</span></h2></div>
        <div class="panel-tools">
          ${others.map((x) => `<button type="button" class="chip" data-node="${x.id}" aria-pressed="${x.id === id}">${esc(x.label)}</button>`).join("")}
          ${list.length > 1 ? `<button type="button" class="close" data-scroll="-1" aria-label="Previous case">‹</button><button type="button" class="close" data-scroll="1" aria-label="Next case">›</button>` : ""}
          <button type="button" class="close" data-clear aria-label="Close and show the whole map">×</button>
        </div>
      </div>
      <div class="dcards">${list.map(panelCard).join("")}</div>`;
    // The panel opens as a circle that grows from the clicked device (CSS reads --ox and --oy).
    const [ox, oy] = nodeOrigin(id);
    panel.style.setProperty("--ox", ox);
    panel.style.setProperty("--oy", oy);
    const wasOpen = panel.classList.contains("open");
    panel.hidden = false;
    if (!wasOpen) { panel.getBoundingClientRect(); panel.classList.add("open"); }
    else panel.querySelector(".dcards").classList.add("swap");
    drawMap();
    renderTickets();
    panel.querySelector("[data-clear]").focus({ preventScroll: true });
  }

  function closePanel() {
    const panel = document.getElementById("panel"), id = state.node;
    state.node = null;
    drawMap();
    renderTickets();
    if (!panel || panel.hidden) return;
    const [ox, oy] = nodeOrigin(id);
    panel.style.setProperty("--ox", ox);
    panel.style.setProperty("--oy", oy);
    panel.classList.remove("open");
    // Hide it once the shrinking animation is done (straight away if motion is reduced).
    const done = () => { if (!panel.classList.contains("open")) panel.hidden = true; };
    setTimeout(done, reduceMotion() ? 0 : 560); // 560 ms = the 520 ms clip-path transition plus a little
    document.querySelector(`#map [data-node="${id}"]`)?.focus({ preventScroll: true });
  }

  /* ---------- routing and clicks ---------- */
  // Pages in menu order. Moving right slides the new page in from the right, moving left from the left.
  const ORDER = { "": 0, case: 1, method: 2, about: 3 };
  let lastPage = null;

  function route() {
    const [page, id] = location.hash.replace(/^#\/?/, "").split("/");
    const from = lastPage;
    lastPage = page;
    document.documentElement.dataset.dir = (ORDER[page] ?? 0) >= (ORDER[from] ?? 0) ? "forward" : "back";
    const render = () => show(page, id);
    if (from === null || reduceMotion() || document.hidden) render();
    // The browser still runs render if it has to skip the animation; .ready.catch hides that harmless error.
    else if (document.startViewTransition) document.startViewTransition(render).ready.catch(() => {});
    else { render(); app.classList.remove("enter"); app.getBoundingClientRect(); app.classList.add("enter"); }
  }

  function show(page, id) {
    mapObserver.disconnect();
    state.node = null;
    document.querySelectorAll(".top nav a").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === `#/${page === "case" ? "" : page}`));
    document.querySelectorAll(".top nav a[aria-current]").forEach((a) => a.setAttribute("aria-current", "page"));
    if (page === "case") casePage(id);
    else if (page === "method") method();
    else if (page === "about") about();
    else home();
    if (page !== "case" || !state.keepScroll) window.scrollTo(0, 0);
    state.keepScroll = false;
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-area],[data-node],[data-clear],[data-scroll],[data-step],[data-quiz]");
    if (!t) return;
    if (t.dataset.area) { state.area = t.dataset.area; document.querySelectorAll("[data-area]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.area === state.area)); renderTickets(); }
    else if (t.dataset.node) {
      const id = t.dataset.node;
      if (!casesOn(id).length) return;
      if (state.node === id && t.closest("#map")) closePanel(); else openPanel(id);
    }
    else if (t.hasAttribute("data-clear")) closePanel();
    else if (t.dataset.scroll) {
      // Arrow buttons move the card row by one card width.
      const row = document.querySelector(".dcards"), card = row.querySelector(".dcard");
      row.scrollBy({ left: +t.dataset.scroll * (card.offsetWidth + 14), behavior: reduceMotion() ? "auto" : "smooth" });
    }
    else if (t.dataset.step) {
      const id = location.hash.split("/")[2], c = CASES.find((x) => x.id === id);
      state.shown[id] = t.dataset.step === "all" ? c.steps.length : (state.shown[id] ?? 1) + 1;
      const y = window.scrollY; casePage(id); window.scrollTo(0, y);
    }
    else if (t.dataset.quiz) {
      const [cid, i] = [t.dataset.quiz.split("-").slice(0, 2).join("-"), +t.dataset.quiz.split("-")[2]];
      const q = CASES.find((x) => x.id === cid).steps[i].quiz, o = q.options[+t.dataset.i];
      const wrap = document.getElementById(`quiz-${t.dataset.quiz}`);
      wrap.querySelectorAll("button").forEach((b) => b.classList.remove("right", "wrong"));
      t.classList.add(o.ok ? "right" : "wrong");
      const why = wrap.querySelector(".why"); why.hidden = false; why.textContent = (o.ok ? "Correct. " : "Not quite. ") + o.why;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.node) { closePanel(); return; }
    const n = e.target.closest?.("[data-node]");
    if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); n.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
  });
  window.addEventListener("hashchange", route);
  route();
}
