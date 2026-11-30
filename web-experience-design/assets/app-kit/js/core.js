// App 原型框架：页面栈（推入、左缘拖动返回）、标签栏、底部面板、弹窗、提示条、弹簧、事件总线。
// 用法见 ../README.md。不依赖任何库，离线可用。
(() => {
  const $app = () => document.getElementById("app");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---------- h() ----------
  function h(sel, attrs, ...kids) {
    const [tag, ...rest] = sel.split(/(?=[.#])/);
    const el = document.createElement(tag || "div");
    for (const r of rest) r[0] === "." ? el.classList.add(r.slice(1)) : (el.id = r.slice(1));
    if (attrs != null && (typeof attrs !== "object" || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === "style" && typeof v === "object") { for (const [sk, sv] of Object.entries(v)) { if (sv == null) continue; sk.startsWith("--") ? el.style.setProperty(sk, sv) : (el.style[sk] = sv); } }
      else if (k === "class") el.className += " " + v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "html") el.innerHTML = v;
      else if (k === "dataset") Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  }

  // ---------- 弹簧 ----------
  function spring(from, to, onUpdate, { stiffness = 300, damping = 32, velocity = 0, precision = 0.001 } = {}) {
    let x = from, v = velocity, stopped = false, last = performance.now(), resolve;
    const done = new Promise((r) => (resolve = r));
    if (document.documentElement.classList.contains("reduce-motion")) { onUpdate(to, 0); resolve(); return { stop() {}, done }; }
    const tick = (now) => {
      if (stopped) return;
      let dt = Math.min(0.064, (now - last) / 1000); last = now;
      const steps = Math.max(1, Math.ceil(dt / 0.004)); dt /= steps;
      for (let i = 0; i < steps; i++) { const a = -stiffness * (x - to) - damping * v; v += a * dt; x += v * dt; }
      if (Math.abs(x - to) < precision && Math.abs(v) < precision * 10) { onUpdate(to, 0); resolve(); return; }
      onUpdate(x, v); requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return { stop() { stopped = true; resolve(); }, done };
  }
  function tween(ms, onUpdate, ease = (t) => 1 - Math.pow(1 - t, 4)) {
    return new Promise((ok) => {
      if (document.documentElement.classList.contains("reduce-motion")) { onUpdate(1, 1); return ok(); }
      const t0 = performance.now();
      const tick = (now) => { const p = Math.min(1, (now - t0) / ms); onUpdate(ease(p), p); p < 1 ? requestAnimationFrame(tick) : ok(); };
      requestAnimationFrame(tick);
    });
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- 事件总线与状态 ----------
  const bus = new Map();
  const on = (evt, fn) => { if (!bus.has(evt)) bus.set(evt, new Set()); bus.get(evt).add(fn); return () => bus.get(evt).delete(fn); };
  // 先复制一份：回调里 rerender 会退订再重新订阅，直接遍历原集合会无限循环
  const emit = (evt, data) => { [...(bus.get(evt) || [])].forEach((fn) => { try { fn(data); } catch (e) { console.error(evt, e); } }); };

  // ---------- 图标（线宽 1.75） ----------
  const P = {
    nearby: '<circle cx="12" cy="12" r="2.2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 16.2a6 6 0 0 0 0-8.4M5 5a10 10 0 0 0 0 14M19 19a10 10 0 0 0 0-14"/>',
    nearbyF: '<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 16.2a6 6 0 0 0 0-8.4M5 5a10 10 0 0 0 0 14M19 19a10 10 0 0 0 0-14" stroke-width="2"/>',
    cards: '<rect x="3.5" y="6" width="13" height="15" rx="2.5"/><path d="M8 3h10.5A2.5 2.5 0 0 1 21 5.5V18"/>',
    cardsF: '<rect x="3.5" y="6" width="13" height="15" rx="2.5" fill="currentColor"/><path d="M8 3h10.5A2.5 2.5 0 0 1 21 5.5V18" stroke-width="2"/>',
    timeline: '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><path d="M6 8v8M11 6h9M11 18h9M11 12h6"/><circle cx="6" cy="12" r="1"/>',
    timelineF: '<circle cx="6" cy="6" r="2.4" fill="currentColor"/><circle cx="6" cy="18" r="2.4" fill="currentColor"/><path d="M6 8v8M11 6h9M11 18h9M11 12h6" stroke-width="2.2"/><circle cx="6" cy="12" r="1.4" fill="currentColor"/>',
    play: '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    playF: '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z" fill="currentColor"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    settingsF: '<path fill="currentColor" d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/><circle cx="12" cy="12" r="3" fill="var(--bg)" stroke="none"/>',
    back: '<path d="M15 5l-7 7 7 7" stroke-width="2.2"/>',
    chev: '<path d="M9 5l7 7-7 7" stroke-width="2.2"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" stroke-width="2.2"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke-width="2"/>',
    more: '<circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="2.2"/>',
    bluetooth: '<path d="M7 7l10 10-5 4V3l5 4L7 17"/>',
    battery: '<rect x="2.5" y="7" width="17" height="10" rx="2.5"/><path d="M22 10.5v3"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    share: '<path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M8 11H6.5A2.5 2.5 0 0 0 4 13.5v5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-5a2.5 2.5 0 0 0-2.5-2.5H16"/>',
    download: '<path d="M12 3v12M7.5 10.5L12 15l4.5-4.5M4 19.5h16"/>',
    trash: '<path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13.5h9l1-13.5M10 10.5v6M14 10.5v6"/>',
    code: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM18 14h2.5M14 18v2.5"/>',
    copy: '<rect x="8" y="8" width="12.5" height="12.5" rx="2.5"/><path d="M16 8V5.5A2 2 0 0 0 14 3.5H5.5a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2H8"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    map: '<path d="M9 4.5l-5 2v13l5-2 6 2 5-2v-13l-5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    light: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    vibrate: '<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.5 8v8M19.5 8v8M2 10v4M22 10v4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1" stroke-width="2"/>',
    user: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
    shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/>',
    wrench: '<path d="M14.5 6.5a4 4 0 0 0 5.2 5.2l-8.6 8.6a2.4 2.4 0 0 1-3.4-3.4l8.6-8.6a4 4 0 0 1-1.8-1.8z"/><path d="M14.5 6.5l3-3 3 3-3 3"/>',
    server: '<rect x="3.5" y="4" width="17" height="7" rx="2"/><rect x="3.5" y="13" width="17" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01" stroke-width="2.4"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-9 8.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z"/>',
    wave: '<path d="M3 12h3l2-6 4 12 3-9 2 3h4"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5M14 10.5V5.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.6-2.2L3 16a1.6 1.6 0 0 1 2.4-2.1L8 16"/>',
    wechat: '<path d="M9.5 4C5.4 4 2 6.7 2 10c0 1.9 1.1 3.6 2.8 4.7L4.2 17l2.6-1.4c.8.2 1.7.4 2.7.4h.4a5.4 5.4 0 0 1-.2-1.5c0-3.3 3.1-6 7-6h.6C16.6 5.9 13.4 4 9.5 4z"/><path d="M22 14.5c0-2.5-2.5-4.5-5.5-4.5S11 12 11 14.5s2.5 4.5 5.5 4.5c.7 0 1.4-.1 2-.3l2 1.1-.5-1.8c1.2-.8 2-2 2-3.5z"/>',
    linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 7.6v.1M11.5 16v-5.5M11.5 13a2.5 2.5 0 0 1 5 0v3" stroke-width="1.9"/>',
    quote: '<path d="M5 18c2.5-1 4-3 4-6V7H4v5h4M15 18c2.5-1 4-3 4-6V7h-5v5h4"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  };
  function icon(name, cls) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.75"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
    if (cls) s.setAttribute("class", cls);
    s.innerHTML = P[name] || ""; return s;
  }

  // ---------- 页面定义与页面栈 ----------
  const defs = {};
  let TABS = []; // App.start({ tabs }) 传入：[{ id, label, icon, root }]
  const stacks = {}; const roots = {}; let currentTab = null; let tabbar; let animating = false;

  function def(id, spec) { defs[id] = spec; }

  function buildPage(id, params = {}) {
    const spec = defs[id];
    if (!spec) throw new Error("未定义页面 " + id);
    const page = h("div.page", { dataset: { page: id } });
    if (spec.tabbar === false) page.classList.add("no-tabbar");
    const scroll = h("div.page-scroll");
    const left = h("div.nav-left"), right = h("div.nav-right"), title = h("div.nav-title");
    const nav = h("div.navbar", left, title, right);
    const shade = h("div.page-shade");
    page.append(scroll, nav, shade);
    const cleanups = [];
    const ctx = {
      id, params, page, scroll, nav,
      get depth() { return stacks[currentTab]?.length || 0; },
      title(t) { title.textContent = t; ctx._title = t; },
      right(...nodes) { right.replaceChildren(...nodes.flat().filter(Boolean)); },
      left(...nodes) { left.replaceChildren(...nodes.flat().filter(Boolean)); },
      on(target, type, fn, opts) { target.addEventListener(type, fn, opts); cleanups.push(() => target.removeEventListener(type, fn, opts)); },
      sub(evt, fn) { cleanups.push(on(evt, fn)); },
      every(ms, fn) { const t = setInterval(fn, ms); cleanups.push(() => clearInterval(t)); return t; },
      after(ms, fn) { const t = setTimeout(fn, ms); cleanups.push(() => clearTimeout(t)); return t; },
      cleanup(fn) { cleanups.push(fn); },
      rerender() {
        const top = scroll.scrollTop;
        cleanups.splice(0).forEach((f) => { try { f(); } catch {} });
        render(); scroll.scrollTop = top;
      },
      destroy() { cleanups.splice(0).forEach((f) => { try { f(); } catch {} }); },
      push: (pid, p) => push(pid, p),
      pop: () => pop(),
    };
    function render() {
      const t = typeof spec.title === "function" ? spec.title(params) : spec.title;
      ctx.title(t || ""); ctx.right(); ctx.left();
      const content = spec.render(ctx);
      const kids = [];
      if (spec.large !== false && ctx._title && !spec.hideLarge) kids.push(h("h1.large-title", ctx._title, spec.subtitle ? h("small", typeof spec.subtitle === "function" ? spec.subtitle(params) : spec.subtitle) : null));
      kids.push(content);
      scroll.replaceChildren(...kids.filter(Boolean));
      // 返回按钮
      if (ctx._isPushed && !left.children.length) {
        const prev = stacks[currentTab][stacks[currentTab].length - 2];
        left.append(h("button.nav-btn.back", { type: "button", "aria-label": "Back", onclick: () => pop() }, icon("back"), h("span", { style: { fontSize: "16px" } }, prev?.ctx?._backLabel || prev?.ctx?._title || "Back")));
      }
      onScroll();
    }
    const onScroll = () => {
      const y = scroll.scrollTop;
      const large = spec.large !== false && !spec.hideLarge;
      const t = large ? clamp((y - 18) / 26, 0, 1) : 1;
      nav.style.setProperty("--nav-title", spec.navTitle === false ? 0 : t);
      nav.style.setProperty("--nav-bg", clamp(y / 12, 0, 1));
      const lt = scroll.querySelector(".large-title");
      if (lt) lt.style.opacity = 1 - clamp((y - 10) / 26, 0, 1);
    };
    scroll.addEventListener("scroll", onScroll, { passive: true });
    ctx._render = render;
    return { id, page, ctx, spec };
  }

  function topOf(tab = currentTab) { const s = stacks[tab]; return s[s.length - 1]; }

  function push(id, params = {}) {
    if (animating) return;
    const stack = stacks[currentTab];
    const prev = topOf();
    const next = buildPage(id, params);
    next.ctx._isPushed = true;
    roots[currentTab].append(next.page);
    stack.push(next);
    next.ctx._render();
    next.spec.onShow?.(next.ctx);
    syncTabbar();
    const W = $app().clientWidth;
    animating = true;
    next.page.style.transform = `translateX(${W}px)`;
    next.page.style.boxShadow = "-20px 0 40px rgba(0,0,0,.5)";
    const s = spring(0, 1, (p) => setProgress(prev, next, p, W), { stiffness: 320, damping: 36 });
    s.done.then(() => { animating = false; next.page.style.boxShadow = ""; prev.page.style.visibility = "hidden"; });
    return next.ctx;
  }
  // p=1：next 完全进入
  function setProgress(prev, next, p, W) {
    next.page.style.transform = `translateX(${(1 - p) * W}px)`;
    prev.page.style.transform = `translateX(${-p * W * 0.3}px)`;
    prev.page.querySelector(".page-shade").style.opacity = p * 0.35;
  }
  function pop(velocity = 0, fromP = 1) {
    const stack = stacks[currentTab];
    if (stack.length < 2 || (animating && fromP === 1)) return;
    const cur = stack[stack.length - 1], prev = stack[stack.length - 2];
    prev.page.style.visibility = "";
    animating = true;
    const W = $app().clientWidth;
    const s = spring(fromP, 0, (p) => setProgress(prev, cur, p, W), { stiffness: 320, damping: 36, velocity });
    s.done.then(() => {
      cur.ctx.destroy(); cur.spec.onLeave?.(cur.ctx); cur.page.remove(); stack.pop();
      prev.page.style.transform = ""; animating = false;
      prev.spec.onReturn?.(prev.ctx);
      syncTabbar();
    });
  }
  // 替换栈顶页面（不加深层级），例如加入活动后用指南页替换选择页
  function replace(id, params = {}) {
    const stack = stacks[currentTab];
    if (stack.length < 2) return push(id, params);
    const old = stack[stack.length - 1];
    const next = buildPage(id, params); next.ctx._isPushed = true;
    stack[stack.length - 1] = next; // 返回按钮要指向下层页面
    roots[currentTab].append(next.page); next.ctx._render(); next.spec.onShow?.(next.ctx); syncTabbar();
    next.page.style.opacity = 0;
    tween(260, (t) => { next.page.style.opacity = t; }).then(() => { old.ctx.destroy(); old.spec.onLeave?.(old.ctx); old.page.remove(); next.page.style.opacity = ""; });
    return next.ctx;
  }
  function popToRoot() { const stack = stacks[currentTab]; while (stack.length > 2) { const c = stack.splice(stack.length - 2, 1)[0]; c.ctx.destroy(); c.page.remove(); } pop(); }

  // 左缘拖动返回
  function installEdgeSwipe() {
    const app = $app();
    let drag = null;
    app.addEventListener("pointerdown", (e) => {
      if (animating || document.querySelector(".sheet-wrap, .alert-wrap")) return;
      const r = app.getBoundingClientRect();
      if (e.clientX - r.left > 22) return;
      const stack = stacks[currentTab]; if (stack.length < 2) return;
      drag = { x0: e.clientX, t0: performance.now(), last: e.clientX, lt: performance.now(), v: 0, cur: stack[stack.length - 1], prev: stack[stack.length - 2], W: r.width, id: e.pointerId };
      drag.prev.page.style.visibility = "";
      app.setPointerCapture(e.pointerId);
    });
    app.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = Math.max(0, e.clientX - drag.x0);
      const now = performance.now(); drag.v = (e.clientX - drag.last) / Math.max(1, now - drag.lt); drag.last = e.clientX; drag.lt = now;
      setProgress(drag.prev, drag.cur, 1 - dx / drag.W, drag.W);
      drag.cur.page.style.boxShadow = "-20px 0 40px rgba(0,0,0,.5)";
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = Math.max(0, e.clientX - drag.x0), p = 1 - dx / drag.W;
      const d = drag; drag = null;
      const vp = -d.v * 1000 / d.W; // 进度速度
      if (dx > d.W * 0.4 || d.v > 0.45) pop(vp, p);
      else { animating = true; spring(p, 1, (q) => setProgress(d.prev, d.cur, q, d.W), { stiffness: 380, damping: 38, velocity: vp }).done.then(() => { animating = false; d.prev.page.style.visibility = "hidden"; d.cur.page.style.boxShadow = ""; }); }
    };
    app.addEventListener("pointerup", end); app.addEventListener("pointercancel", end);
  }

  // ---------- 标签栏 ----------
  function buildTabbar() {
    tabbar = h("nav.tabbar", { role: "tablist", "aria-label": "Main" });
    for (const t of TABS) {
      const b = h("button.tab", { type: "button", role: "tab", "aria-selected": String(t.id === currentTab), "aria-label": t.label, dataset: { tab: t.id }, "data-press": "" },
        icon(t.icon, "off"), icon(P[t.icon + "F"] ? t.icon + "F" : t.icon, "on"), h("span", t.label));
      b.onclick = () => selectTab(t.id);
      tabbar.append(b);
    }
    return tabbar;
  }
  function selectTab(id) {
    if (id === currentTab) { // 再点一次：回到根或滚到顶
      if (stacks[id].length > 1) popToRoot(); else topOf().ctx.scroll.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    roots[currentTab].hidden = true; currentTab = id; roots[id].hidden = false;
    tabbar.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === id)));
    const svg = tabbar.querySelector(`[data-tab="${id}"] .on`);
    if (svg) spring(0.7, 1, (v) => (svg.style.transform = `scale(${v})`), { stiffness: 500, damping: 18 });
    topOf().spec.onShow?.(topOf().ctx);
    syncTabbar(); emit("tab", id);
  }
  function syncTabbar() { const t = topOf(); tabbar.classList.toggle("hide", t.spec.tabbar === false); }
  const pendingBadges = {};
  function setTabBadge(tab, n) {
    if (!tabbar) { pendingBadges[tab] = n; return; }
    const b = tabbar.querySelector(`[data-tab="${tab}"]`); if (!b) return; let d = b.querySelector(".badge-dot");
    if (!n) { d?.remove(); return; }
    if (!d) { d = h("span.badge-dot"); b.append(d); }
    d.textContent = n;
  }

  // ---------- 底部面板 ----------
  // detents：面板高度占可用高度的比例；"auto" 表示按内容高度
  function sheet({ title, render, detents = ["auto"], dark = false, dismissible = true, onClose, head = true, className } = {}) {
    const app = $app();
    const wrap = h("div.sheet-wrap"), scrim = h("div.sheet-scrim");
    const body = h("div.sheet-body"), grab = h("div.sheet-grab");
    const closeBtn = h("button.close-btn", { type: "button", "aria-label": "Close" }, icon("close"));
    const headEl = head ? h("div.sheet-head", h("h2", title || ""), dismissible ? closeBtn : null) : null;
    const el = h("div.sheet" + (dark ? ".dark" : "") + (className ? "." + className : ""), { role: "dialog", "aria-modal": "true", "aria-label": title || "Sheet" }, grab, headEl, body);
    wrap.append(scrim, el); app.append(wrap);
    const api = { el, body, wrap, close, setDetent, closed: false, setTitle: (t) => headEl && (headEl.querySelector("h2").textContent = t) };
    const content = render ? render(api) : null; if (content) body.append(content);
    const H = app.clientHeight;
    let maxH; const heights = () => {
      maxH = H - (parseFloat(getComputedStyle(app).getPropertyValue("--safe-top")) || 47) - 10;
      return detents.map((d) => d === "auto" ? Math.min(maxH, el.scrollHeight) : Math.round(maxH * d));
    };
    el.style.height = "auto";
    let hs = heights();
    el.style.height = Math.max(...hs) + "px";
    let y = H, idx = 0; // y：面板顶部相对底部的偏移（translateY）
    const full = Math.max(...hs);
    const place = (ty) => { y = ty; el.style.transform = `translateY(${ty}px)`; scrim.style.opacity = clamp(1 - ty / full, 0, 1) * 0.5; };
    let anim;
    function setDetent(i, velocity = 0) { idx = i; anim?.stop(); anim = spring(y, full - hs[i], place, { stiffness: 380, damping: 36, velocity }); }
    place(full); setDetent(0);
    // 拖动
    let drag = null;
    const start = (e) => {
      if (e.target.closest("button, input, textarea, a, [data-nodrag]")) return;
      drag = { y0: e.clientY, ty: y, last: e.clientY, t: performance.now(), v: 0, id: e.pointerId, fromBody: e.currentTarget === body };
      if (drag.fromBody && body.scrollTop > 0) { drag = null; return; }
      anim?.stop();
    };
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dy = e.clientY - drag.y0;
      if (drag.fromBody && !drag.active) { if (dy < 6) return; drag.active = true; body.setPointerCapture(e.pointerId); }
      if (!drag.fromBody && !drag.active) { drag.active = true; e.currentTarget.setPointerCapture?.(e.pointerId); }
      let ty = drag.ty + dy;
      const minY = full - Math.max(...hs);
      if (ty < minY) ty = minY - Math.sqrt(minY - ty) * 3; // 顶部橡皮筋
      if (!dismissible && ty > full - Math.min(...hs)) ty = full - Math.min(...hs) + Math.sqrt(ty - (full - Math.min(...hs))) * 3;
      const now = performance.now(); drag.v = (e.clientY - drag.last) / Math.max(1, now - drag.t); drag.last = e.clientY; drag.t = now;
      place(ty);
    };
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null; if (!d.active) return;
      const v = d.v * 1000;
      const proj = y + d.v * 180; // 按速度投射落点
      if (dismissible && (d.v > 0.8 || proj > full - Math.min(...hs) * 0.45)) { close(v); return; }
      let best = 0, bd = Infinity; hs.forEach((hh, i) => { const dd = Math.abs(full - hh - proj); if (dd < bd) { bd = dd; best = i; } });
      setDetent(best, v);
    };
    for (const t of [grab, headEl, body].filter(Boolean)) { t.addEventListener("pointerdown", start); t.addEventListener("pointermove", move); t.addEventListener("pointerup", end); t.addEventListener("pointercancel", end); }
    if (dismissible) { scrim.onclick = () => close(); closeBtn.onclick = () => close(); }
    const onKey = (e) => { if (e.key === "Escape" && dismissible) close(); };
    document.addEventListener("keydown", onKey);
    function close(velocity = 0) {
      if (api.closed) return; api.closed = true;
      document.removeEventListener("keydown", onKey);
      anim?.stop();
      spring(y, full + 20, place, { stiffness: 380, damping: 40, velocity }).done.then(() => { wrap.remove(); api.onDestroy?.(); onClose?.(); });
    }
    api.refit = () => { el.style.height = "auto"; hs = heights(); el.style.height = Math.max(...hs) + "px"; };
    setTimeout(() => el.querySelector("button, input")?.focus({ preventScroll: true }), 50);
    return api;
  }

  // ---------- 弹窗 ----------
  function alert({ title, message, actions = [{ label: "OK", style: "bold" }] }) {
    return new Promise((ok) => {
      const wrap = h("div.alert-wrap", { role: "alertdialog", "aria-modal": "true", "aria-label": title });
      const done = (i) => { wrap.classList.remove("in"); setTimeout(() => wrap.remove(), 250); ok(i); };
      const btns = actions.map((a, i) => h("button", { type: "button", class: a.style || "", onclick: () => { done(i); a.onClick?.(); } }, a.label));
      wrap.append(h("div.alert-scrim"), h("div.alert", h("div.alert-body", h("h3", title), message ? h("p", message) : null), h("div.alert-actions" + (actions.length === 2 ? ".two" : ""), btns)));
      $app().append(wrap);
      requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add("in")));
      setTimeout(() => btns[btns.length - 1].focus(), 60);
    });
  }

  // ---------- 提示条 ----------
  let toastBox;
  function toast(text, { icon: ic = "check", action, ms = 2600 } = {}) {
    if (!toastBox) { toastBox = h("div.toasts", { role: "status", "aria-live": "polite" }); $app().append(toastBox); }
    [...toastBox.children].forEach((c) => { c.style.transform = "translateY(-8px) scale(.94)"; c.style.opacity = "0"; setTimeout(() => c.remove(), 300); });
    const t = h("div.toast", ic ? h("span.t-ico", icon(ic)) : null, h("span", text), action ? h("button", { type: "button", onclick: () => { action.fn(); hide(); } }, action.label) : null);
    t.style.transform = "translateY(-70px)"; t.style.opacity = "0";
    toastBox.append(t);
    requestAnimationFrame(() => requestAnimationFrame(() => { t.style.transform = ""; t.style.opacity = "1"; }));
    const hide = () => { t.style.transform = "translateY(-70px)"; t.style.opacity = "0"; setTimeout(() => t.remove(), 400); };
    setTimeout(hide, ms);
  }

  // ---------- 按压反馈 ----------
  function installPress() {
    const sel = "[data-press], .btn, button.row, .nav-btn, .switch";
    let cur = null;
    document.addEventListener("pointerdown", (e) => { const t = e.target.closest(sel); if (!t) return; cur = t; t.classList.add("pressed"); });
    const up = () => { if (cur) { cur.classList.remove("pressed"); cur = null; } };
    document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
    document.addEventListener("pointerleave", up);
  }

  // ---------- 启动 ----------
  function start({ tabs, tab } = {}) {
    const app = $app();
    TABS = tabs || TABS;
    currentTab = tab || TABS[0].id;
    app.append(buildTabbar());
    for (const t of TABS) {
      const root = h("div.tabroot", { dataset: { tab: t.id } }); root.hidden = t.id !== currentTab;
      app.append(root); roots[t.id] = root;
      const pg = buildPage(t.root); root.append(pg.page); stacks[t.id] = [pg]; pg.ctx._render();
    }
    installEdgeSwipe(); installPress();
    syncTabbar();
    for (const [t, n] of Object.entries(pendingBadges)) setTabBadge(t, n);
    topOf().spec.onShow?.(topOf().ctx);
  }

  window.App = {
    h, icon, spring, tween, sleep, clamp, on, emit, def, push, pop, popToRoot, replace, sheet, alert, toast, start, selectTab, setTabBadge,
    get tab() { return currentTab; }, top: () => topOf(), stacks, defs,
    rerenderAll() { for (const t of TABS) stacks[t.id].forEach((p) => p.ctx.rerender()); },
  };
})();
