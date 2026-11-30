# App 原型套件

做手机 App 的高保真原型时，把这个目录整个复制到项目的任务目录里起步。纯 HTML/CSS/JS，不依赖任何库，离线可用。它来自一次完整的 App 重设计（25 个页面、4 个子 Agent 并行），框架部分经过真实浏览器验证。

## 有什么

| 文件 | 内容 |
| --- | --- |
| `js/core.js` | `App`：页面栈（iOS 推入、左缘拖动返回）、标签栏、可拖拽底部面板（多档吸附、按速度投射）、确认弹窗、顶部提示条（可撤销）、弹簧与补间、事件总线、按压反馈、40 个线宽 1.75 的图标 |
| `js/ui.js` | `UI`：分组列表与行、按钮（带进行中）、开关、分段控件（弹簧滑块）、输入框（字节计数）、空状态、里程表数字、按钮完成态 `checkMorph`、错误抖动 `shake` |
| `css/app.css` | 设计变量（墨色底、四级文字、一种强调色 `--accent`）、全部公共组件样式、减少动效、桌面演示控制栏 |
| `fonts/` | Instrument Serif（标题）、Geist（正文）、Geist Mono（数字）；均为 OFL 授权 |
| `index.html` | 入口与示例页面，演示每个组件 |

**颜色和字体只是起点。** 先按 [审美语法](../../references/aesthetic-grammars.md) 选方向，再改 `css/app.css` 的 `:root` 变量和 `@font-face`。不要原样交付示例配色。

## 怎样写页面

```js
App.def("detail", {
  title: (params) => params.name,   // 默认显示为大标题，滚动后收进导航栏
  large: true,                      // false：不显示大标题
  tabbar: true,                     // false：推入后隐藏标签栏（全屏流程）
  render(ctx) {
    ctx.right(App.h("button.nav-btn.text", { onclick: save }, "Save"));
    ctx.sub("data", () => ctx.rerender());   // 订阅事件；离开页面自动退订
    return App.h("div", UI.section("Info", UI.group(UI.row({ title: "Name", value: "Ada" }))));
  },
});
App.start({ tabs: [{ id: "home", label: "Today", icon: "timeline", root: "home" }] });
```

- `ctx`：`params`、`push(id, params)`、`pop()`、`rerender()`（保留滚动位置）、`title()`、`left()`、`right()`、`on()`、`sub()`、`every()`、`after()`、`cleanup()`。页面里的定时器和订阅都走 `ctx`，离开页面自动清理。
- 全局：`App.push / pop / replace / popToRoot / selectTab / setTabBadge`、`App.sheet({ title, render, detents: ["auto"] | [0.5, 0.92], dismissible })`、`App.alert({ title, message, actions })`、`App.toast(text, { icon, action })`、`App.spring(from, to, fn, { stiffness, damping, velocity })`、`App.tween(ms, fn)`、`App.emit / on`、`App.h(sel, attrs, ...kids)`、`App.icon(name)`。
- `App.h` 的 `style` 对象支持 CSS 自定义属性（`{ "--c": color }`）。

## 截图与调试

- `?tab=<标签id>` 选标签，`?go=<页面id>[,<页面id>]` 依次推入页面，`?p_<参数>=值` 作为 params 传入。例：`index.html?tab=home&go=detail&p_name=Ada`。
- 硬件、对方、服务器这类原型做不到的事件，用左侧演示控制栏触发：按钮 `data-demo="x"` 会发出 `demo:x` 事件，页面用 `ctx.sub("demo:x", ...)` 响应。
- 页面自己的状态（空、加载、错误）用 `?state=` 参数切换，便于截图取证。

方法、分工和常见坑见 [App 原型](../../references/app-prototype.md)。
