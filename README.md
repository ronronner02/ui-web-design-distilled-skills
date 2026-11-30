# web-experience-design

一套基于实测审美语法、反模板清单与真实浏览器验收的前端体验设计 Agent Skill，用于让 AI 在官网、产品页、工具界面与移动端 App 原型上产出有辨识度、可交互、不带「AI 味」的成品。

> **许可提示**：本项目采用非商业许可协议，**仅供个人学习、研究与非商业使用，禁止商用**。详见 [LICENSE](LICENSE)。

## 为什么需要这套 Skill

在缺乏审美锚点与反模板约束时，不同大模型在面对相同 UI 需求时往往会独立收敛到几乎雷同的默认模板（如米白底 + 墨绿主色 + 白色圆角阴影卡片 + 零真实画面 + 到处解释的文案结构）。

我们对 **30 个高审美参考站** 与 **3 个无约束前沿模型在同题下的产出** 做了同脚本量化对比（完整分析见 [`anti-ai-tells.md`](web-experience-design/references/anti-ai-tells.md)）：

| 实测指标 | 30 个顶级参考站（中位 / P25–P75） | 无约束下的 3 个模型产出 |
| --- | --- | --- |
| 前三屏图像 / 画面面积占比 | **54%**（31%–100%） | `0%`、`0%`、`0%` |
| 定制或品牌字体使用 | **20 / 30 站** | `0 / 3`（全系统默认字体） |
| 区块标题上方小标签（Eyebrow） | **28 / 30 站为 0 处** | `2`、`4`、`4` 处 |
| 全页字号档数 | **8 档**（7–10 档） | `11`、`12`、`15` 档 |
| 大元素圆角中位数 | **2px**（0–11px） | `8px`、`10px`、`20px` |
| 每屏 12–59 字解释句数量 | **约 2.5 句** | `3.4`、`4.8`、`5.3` 句 |

本仓库将这些可量化、可复检的审美规则与工程验收流程沉淀为统一的 Agent Skill。

## 核心方法：六道硬关卡

凡涉及新界面、整体改版或整页润色，[`SKILL.md`](web-experience-design/SKILL.md) 要求 Agent 必须依次通过以下六道关卡：

| 关卡 | 核心要求 | 对应参考 |
| --- | --- | --- |
| **1. 先选审美语法** | 动笔前先从 8 套实测语法选定主方向，打开真实参考页面记录可借鉴的版式与比例关系，不靠笼统形容词定调。 | [`aesthetic-grammars.md`](web-experience-design/references/aesthetic-grammars.md) |
| **2. 首屏主角是真实画面** | 首屏主角必须是产品界面、照片、实物或原生插画而非一段大字；说服型页面前三屏图像面积不低于 30%。 | [`media.md`](web-experience-design/references/media.md) |
| **3. 文字按预算写** | 每句文案须通过删除测试；去掉区块上方小标签，默认不写区块副标题，避免整页堆叠解释性文案。 | [`copy.md`](web-experience-design/references/copy.md) |
| **4. 对照模板味清单** | 写方向卡前与交付前各核对一次配色、字体、版式、组件与数字对齐反例，并处理自动检查报出的模板味提示。 | [`anti-ai-tells.md`](web-experience-design/references/anti-ai-tells.md) |
| **5. 让界面活起来** | 全站统一调校过的缓动曲线，可交互元素有明确反馈，具备至少一处常驻活元素与一处记忆点动作，不做全页统一滚动淡入。 | [`motion.md`](web-experience-design/references/motion.md) |
| **6. 真实浏览器走通** | 在目标视口截图并亲自检查画面，从真实入口把核心流程点到结果；未运行验证的部分必须明确标出。 | [`tools.md`](web-experience-design/references/tools.md) |

### 8 套实测审美语法

[`aesthetic-grammars.md`](web-experience-design/references/aesthetic-grammars.md) 整理了 8 套从真实产品实测提炼的方向语法（包含字体、字号比、主底色、圆角、图像占比与中文落地建议）：

1. **编辑杂志**（Kinfolk / It's Nice That）
2. **瑞士网格 / 设计工作室**（Pentagram / Vitsœ）
3. **精密工具**（Linear / Things 3 / Raycast）
4. **温暖消费 / 插画**（Headspace / Notion / Duolingo）
5. **安静奢侈**（Apple / Byredo / Frama）
6. **硬件 / 产品发布**（Nothing / DJI / OPPO）
7. **医疗与生活服务**（Modern Animal / One Medical / Oscar）
8. **内容平台与工具首页**（Airbnb / Stripe / 少数派）

## 内置资产与工具脚本

### 零依赖 App 原型套件（`assets/app-kit/`）

从真实移动端 App 重设计中抽离的通用原型骨架，纯静态 HTML / CSS / JS、零构建依赖，可直接复制到新项目起步（详见 [`assets/app-kit/README.md`](web-experience-design/assets/app-kit/README.md)）：

- 多 Tab 独立页面栈、原生感推入/返回与左缘右滑手势；
- 多档可拖拽底部面板（Sheet）、弹窗、提示条（Toast）与弹簧曲线；
- 支持 URL query 直达任意子页面，便于无头浏览器批量截图验收；
- 内置离线 OFL 字体包（Geist、Geist Mono、Instrument Serif）及完整授权文本。

### 自动化验证与制作脚本（`scripts/`）

| 脚本 | 作用 |
| --- | --- |
| [`shoot.mjs`](web-experience-design/scripts/shoot.mjs) | 启动隔离无头浏览器，输出目标视口截图、横向溢出检测、控制台报错报告及模板味自动 lint。 |
| [`subset_font.py`](web-experience-design/scripts/subset_font.py) | 按页面实际用字把中文字体裁成轻量离线 `.woff2` 子集，离线交付也能保持字体性格。 |
| [`spring-css.mjs`](web-experience-design/scripts/spring-css.mjs) | 将弹簧物理参数（刚度、阻尼、质量）编译为原生 CSS `linear()` 缓动函数。 |
| [`measure_reference.py`](web-experience-design/scripts/measure_reference.py) | 提取参考页面的字阶、圆角、图像占比、文字密度等实测视觉指标。 |
| [`curate-media.mjs`](web-experience-design/scripts/curate-media.mjs) / [`prep-image.mjs`](web-experience-design/scripts/prep-image.mjs) | 真实素材检索整理与规格预处理。 |
| [`build_explorer.py`](web-experience-design/scripts/build_explorer.py) | 当用户明确要求多方向对比时，生成可交互的多风格对比页。 |

## 按需加载路由

本技能采用渐进式披露设计：主入口 [`SKILL.md`](web-experience-design/SKILL.md) 保持精简，Agent 仅根据当前任务范围读取对应参考文档。

| 任务类型 | 必读参考 | 按需扩展 |
| --- | --- | --- |
| 官网 / 落地页 / 品牌发布页 | `design-direction`、`aesthetic-grammars`、`anti-ai-tells`、`copy`、`direction-persuasion`、`visual-language` | `media`、`motion`、`scroll-narrative`、`image-ideation` |
| 工具 / 后台 / 内容浏览页 | `design-direction`、`aesthetic-grammars`、`anti-ai-tells`、`copy`、`visual-language`、`states` | `layout-and-viewport`、`motion` |
| 移动端 App / 交互原型 | `app-patterns`、`app-prototype`、`states`、`aesthetic-grammars`、`anti-ai-tells`、`copy`、`visual-language` | `motion`、`media`、`assets/app-kit/` |
| 已有页面视觉优化 | `anti-ai-tells`、`visual-language`、`copy` | `aesthetic-grammars`、`layout-and-viewport` |
| 多方向探索 / 只读评审 | `task-explore` + `style-explorer` / `task-review` | `visual-review`、`ux-review` |

> `reviewer-manual.md` 与 `ux-reviewer.md` 仅供隔离的独立评审子 Agent 读取，主执行 Agent 不直接加载，以保持评审视角独立。

## 安装与同步

本仓库中的 [`web-experience-design/`](web-experience-design/) 是**唯一规范编辑源（Canonical Source）**。请勿直接在本地 Agent 安装目录内修改正文；更新后请从本仓库重新同步。

### 1. 克隆仓库

```bash
git clone https://github.com/ronronner02/ui-web-design-distilled-skills.git
cd ui-web-design-distilled-skills
```

### 2. 安装到 Agent Skill 目录

按你使用的客户端，将 `web-experience-design/` 复制到对应的 skills 目录：

#### macOS / Linux

```bash
# Claude Code
mkdir -p ~/.claude/skills && rm -rf ~/.claude/skills/web-experience-design
cp -r ./web-experience-design ~/.claude/skills/web-experience-design

# Codex
mkdir -p ~/.codex/skills && rm -rf ~/.codex/skills/web-experience-design
cp -r ./web-experience-design ~/.codex/skills/web-experience-design

# Agents / OpenCode 等通用目录
mkdir -p ~/.agents/skills && rm -rf ~/.agents/skills/web-experience-design
cp -r ./web-experience-design ~/.agents/skills/web-experience-design
```

#### Windows (PowerShell)

```powershell
$src = ".\web-experience-design"
$targets = @(
  "$env:USERPROFILE\.claude\skills\web-experience-design",
  "$env:USERPROFILE\.codex\skills\web-experience-design",
  "$env:USERPROFILE\.agents\skills\web-experience-design"
)

foreach ($dst in $targets) {
  New-Item -ItemType Directory -Force -Path (Split-Path $dst) | Out-Null
  if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
  Copy-Item -Recurse -Force $src $dst
}
```

### 3. 基本验证

```bash
# 检查文档与代码基本格式
git diff --check

# 用内置截图脚本验证 App 原型套件（需 Node.js >= 18 及本机 Chrome/Edge）
node web-experience-design/scripts/shoot.mjs \
  web-experience-design/assets/app-kit/index.html \
  --size 390x844 --out /tmp/app-kit-check
```

## 仓库结构

```text
.
├── LICENSE                             # 非商业许可协议（不可商用）
├── README.md                           # 项目说明
├── references/
│   ├── conflict-audit.md               # 本机多 Skill 冲突审计与清理记录
│   └── resource-map.md                 # 参考素材与资源索引
└── web-experience-design/              # 唯一可安装的规范 Skill 目录
    ├── LICENSE
    ├── SKILL.md                        # 统一入口与六道硬关卡
    ├── references/                     # 24 份按需读取的设计与评审规范
    │   ├── aesthetic-grammars.md       # 8 套实测审美语法与偏好基准
    │   ├── anti-ai-tells.md            # 模板味清单与实测数据对照
    │   ├── app-patterns.md             # 移动端平台语法与动效手感
    │   ├── app-prototype.md            # 现有产品重设计与并行落地流程
    │   ├── copy.md                     # 文案克制与文字预算规则
    │   ├── design-direction.md         # 方向卡与结构先行流程
    │   ├── motion.md                   # 缓动曲线与动效清单
    │   ├── states.md                   # 表单、加载、空、错、破坏性状态清单
    │   ├── visual-language.md          # 排版、中文字体、色彩与可读性门槛
    │   ├── source-evidence.md          # 方法来源与证据时间戳
    │   └── ...
    ├── scripts/                        # 浏览器截图、模板味 lint、字体子集化、弹簧编译
    └── assets/
        ├── app-kit/                    # 零依赖 App 原型套件（含 OFL 字体授权）
        └── style-explorer.html         # 多方向风格对比器模板
```

## 参考文档

- 方法溯源与证据边界：[`web-experience-design/references/source-evidence.md`](web-experience-design/references/source-evidence.md)
- 多 Skill 冲突审计记录：[`references/conflict-audit.md`](references/conflict-audit.md)

## 许可协议（License）

本仓库采用 **Non-Commercial License（非商业许可协议）**，完整条款见根目录 [`LICENSE`](LICENSE)：

- **允许**：个人学习、研究、评估及非商业用途的使用、修改与分发（需保留版权声明与本许可协议）。
- **禁止（不可商用）**：未经版权方书面授权，禁止将本项目全部或部分用于任何商业用途、付费产品/课程、付费 Skill/Prompt 市场、商业 SaaS 或商业外包交付。
- **第三方组件**：内置字体（Geist、Geist Mono、Instrument Serif）遵循 SIL Open Font License 1.1，授权原文位于 [`web-experience-design/assets/app-kit/fonts/`](web-experience-design/assets/app-kit/fonts/)；第三方依赖保留其原始开源协议。
