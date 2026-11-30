#!/usr/bin/env node
// 把弹簧参数（刚度 / 阻尼，质量 1）换算成 CSS 的 linear() 缓动和时长。
// 用法：node spring-css.mjs <刚度> <阻尼> [采样点数，默认 24]
const [k, c, nArg] = process.argv.slice(2).map(Number);
if (!k || !c) {
  console.log("用法：node spring-css.mjs <刚度> <阻尼> [采样点数]\n例如：node spring-css.mjs 300 22");
  process.exit(1);
}
const n = nArg || 24, dt = 1 / 2000;
// 半隐式欧拉积分，位移从 0 走到 1
let x = 0, v = 0, t = 0, settled = 0, peak = 0;
const trace = [];
while (t < 5) {
  const a = -k * (x - 1) - c * v;
  v += a * dt; x += v * dt; t += dt;
  trace.push([t, x]); peak = Math.max(peak, x);
  if (Math.abs(x - 1) > 0.005 || Math.abs(v) > 0.05) settled = t;
}
const dur = Math.max(settled, 0.05);
const pts = [];
for (let i = 0; i <= n; i++) {
  const target = (dur * i) / n;
  const p = trace.find(([tt]) => tt >= target) || trace[trace.length - 1];
  pts.push(i === n ? 1 : +p[1].toFixed(4));
}
console.log(`时长：${Math.round(dur * 1000)}ms　过冲：${((peak - 1) * 100).toFixed(1)}%`);
console.log(`transition-timing-function: linear(${pts.join(", ")});`);
console.log(`transition-duration: ${Math.round(dur * 1000)}ms;`);
