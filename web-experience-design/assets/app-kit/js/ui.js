// 公共组件：分组列表、按钮、开关、分段、输入、空状态、里程表数字、完成态、抖动。
(() => {
  const { h, icon, spring, clamp } = App;

  const section = (title, kids, { foot, action, id } = {}) =>
    h("section.section", id ? { id } : null,
      title || action ? h("div.section-head", h("h2", title || ""), action || null) : null,
      kids, foot ? h("div.section-foot", foot) : null);
  const group = (...rows) => h("div.group", rows);

  function row({ icon: ic, iconColor, iconBg, title, sub, value, num, chevron, onClick, destructive, right, left, label, cls } = {}) {
    const tag = onClick ? "button.row" : "div.row";
    const r = h(tag, { type: onClick ? "button" : null, onclick: onClick, "aria-label": label || null, class: [ic ? "has-icon" : "", destructive ? "destructive" : "", cls || ""].join(" ") },
      left || (ic ? h("span.row-icon", { style: { color: iconColor || null, background: iconBg || null } }, icon(ic)) : null),
      h("div.row-main", h("div.row-title", title), sub ? h("div.row-sub", sub) : null),
      value != null ? h("span.row-value" + (num ? ".num" : ""), value) : null,
      right || null,
      chevron ? icon("chev", "chev") : null);
    return r;
  }

  function btn(label, { kind = "", icon: ic, onClick, disabled, loading, sm, type = "button", aria } = {}) {
    const b = h("button.btn", { type, class: [kind, sm ? "sm" : ""].join(" "), disabled: disabled || loading || null, onclick: onClick, "aria-label": aria || null });
    const set = (l, ld) => b.replaceChildren(...[ld ? h("span.spin") : ic ? icon(ic) : null, h("span", l)].filter(Boolean));
    set(label, loading);
    b.setLoading = (ld, l = label) => { b.disabled = !!ld; set(l, ld); };
    return b;
  }

  function toggle(checked, onChange, label) {
    const s = h("button.switch", { type: "button", role: "switch", "aria-checked": String(!!checked), "aria-label": label });
    s.onclick = (e) => { e.stopPropagation(); const v = s.getAttribute("aria-checked") !== "true"; s.setAttribute("aria-checked", String(v)); onChange?.(v); };
    return s;
  }

  // 分段控件：选中块用弹簧滑动
  function seg(options, value, onChange, { label } = {}) {
    const wrap = h("div.seg", { role: "group", "aria-label": label || null });
    const thumb = h("div.seg-thumb"); wrap.append(thumb);
    let cur = options.findIndex((o) => o.value === value); if (cur < 0) cur = 0;
    const btns = options.map((o, i) => h("button", { type: "button", "aria-pressed": String(i === cur), onclick: () => select(i) }, o.label));
    wrap.append(...btns);
    let x = null;
    const placeThumb = (animate) => {
      const w = (wrap.clientWidth - 4) / options.length; thumb.style.width = w + "px";
      const to = w * cur;
      if (!animate || x == null) { x = to; thumb.style.transform = `translateX(${to}px)`; return; }
      spring(x, to, (v) => { x = v; thumb.style.transform = `translateX(${v}px)`; }, { stiffness: 500, damping: 36 });
    };
    function select(i) { if (i === cur) return; cur = i; btns.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i))); placeThumb(true); onChange?.(options[i].value); }
    requestAnimationFrame(() => placeThumb(false));
    new ResizeObserver(() => placeThumb(false)).observe(wrap);
    return wrap;
  }

  function field({ label, value = "", placeholder, max, multiline, onInput, mono, type = "text", hint, error, inputmode, name } = {}) {
    const input = h(multiline ? "textarea" : "input", { type: multiline ? null : type, placeholder, rows: multiline ? 2 : null, name: name || null, inputmode: inputmode || null, "aria-label": label, spellcheck: "false" });
    input.value = value;
    if (mono) input.style.fontFamily = "var(--mono)";
    const count = max ? h("span.count", `${new TextEncoder().encode(value).length}/${max}`) : null;
    const f = h("label.field", h("span.label", h("span", label), count), input, hint || error ? h("span.hint" + (error ? ".error" : ""), error || hint) : null);
    if (multiline) { const fit = () => { input.style.height = "auto"; input.style.height = input.scrollHeight + "px"; }; input.addEventListener("input", fit); requestAnimationFrame(fit); }
    input.addEventListener("input", () => {
      if (count) { const n = new TextEncoder().encode(input.value).length; count.textContent = `${n}/${max}`; f.classList.toggle("error", n > max); }
      onInput?.(input.value);
    });
    f.input = input; return f;
  }

  function empty({ art, title, text, action }) {
    return h("div.empty", art || null, h("h3", title), text ? h("p", text) : null, action || null);
  }

  // ---------- 里程表数字 ----------
  function odometer(text, cls = "") {
    const root = h("span.odo", { class: cls, "aria-label": text });
    root.set = (t) => {
      root.setAttribute("aria-label", t);
      const chars = [...t];
      while (root.children.length > chars.length) root.lastChild.remove();
      chars.forEach((ch, i) => {
        let c = root.children[i];
        const isDigit = /\d/.test(ch);
        if (!c || (c.dataset.digit === "1") !== isDigit) {
          const n = isDigit ? h("span.odo-col", { dataset: { digit: "1" } }, h("span.odo-strip", [..."0123456789"].map((d) => h("span", d)))) : h("span.odo-ch", ch);
          c ? c.replaceWith(n) : root.append(n); c = n;
        }
        if (isDigit) c.firstChild.style.transform = `translateY(${-Number(ch) * 10}%)`;
        else c.textContent = ch;
      });
    };
    root.set(text);
    return root;
  }

  // 按钮完成态：文字收起，形变成对勾，过一会儿恢复（保存、确认已读、加入等）
  async function checkMorph(button, { label = "Done", hold = 1400 } = {}) {
    const prev = [...button.childNodes];
    button.disabled = true; button.classList.add("morph");
    button.replaceChildren(icon("check"), h("span", label));
    await App.sleep(hold);
    if (!button.isConnected) return;
    button.classList.remove("morph"); button.replaceChildren(...prev); button.disabled = false;
  }

  // 横向抖动：输入错误、操作被拒
  function shake(el) { spring(1, 0, (v) => { el.style.transform = `translateX(${Math.sin((1 - v) * Math.PI * 6) * 10 * v}px)`; }, { stiffness: 170, damping: 12 }); }

  window.UI = { section, group, row, btn, toggle, seg, field, empty, odometer, checkMorph, shake };
})();
