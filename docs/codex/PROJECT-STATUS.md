# Project Status

`main` is the only shared, publishable source of truth. Git commits are the
detailed change history; this file records only the latest handoff state.

## Start Here

1. `git switch main`
2. `git pull --rebase origin main`
3. Read this file, then `AGENTS.md` and the relevant Bazi module document.

Do not begin a new task while another computer has uncommitted work on `main`.
Use a dedicated module worktree when work must happen in parallel.

## Current Shared Baseline

- Shared branch: `main`
- Project pages: Qimen homepage `index.html`; Bazi page `bazi.html`; Liuyao page `liuyao.html`; Ziwei page `ziwei.html`
- Bazi calculation: `bazi-engine.js`
- Liuyao calculation: `liuyao-engine.js`
- Ziwei engine evaluation: `docs/codex/ziwei-engine-evaluation.md`; fixed fixtures: `docs/codex/fixtures/ziwei-evaluation.json`
- Bazi validation: `check-bazi-page.js` and `check-baselines.js`
- Liuyao validation: `check-liuyao-page.js`
- Module rules: `AGENTS.md` and `docs/codex/modules/`

## Active Handoff

### Stage 12 同步与打赏版体验补强 — 2026-12-15

- 自用版源基线：`9add36c`（涵盖 `2d6c940..9add36c`）；打赏版发布前锚点：`bde42ac`（Pages 核心回滚锚点仍为 `2401191`）。纯静态前端与构建/测试更新，未改动 5 个冻结内核、9 项冻结生产资产及 `worker/src/` / D1，无需重新部署 Worker。
- 主要改动：同步自用版五页纯净导航与首次聚光灯新手引导（含页脚重放与滚动锁）、省/市/县三级联动与全路径/简称地点检索、全站统一左对齐中文年月日时分与共享 9 行单列苹果滚轮选年（新增 `chinese-datetime.js`、六爻手机 2×3 时间排布）、默认北京时间与八字/紫微/日运排版精修；叠加打赏版 1B 专项优化（3 个服务弹窗补右上角 `×` 与标题焦点管理、页面底部安全留白防右下角浮钮遮挡、桌面/手机弹窗与滚轮出现时自动隐藏浮钮）。
- 产物与验收：重建 9 个确定性 bundle，五页统一缓存版本 `20261215.12`。已通过 `node tests/run.js smoke`（17/17，含 `check-dist-sync.js` 与 `worker/test/*.test.js` 含 `frontend.test.js` 23/23）、真实 Edge `tests/check-11b-edge.cjs`（27/27，含 `2401191` 旧数据迁移与零预渲染偏移）、真实 Edge 桌面/手机阶段 12 专项核验及独立代码复审/视觉复审（0 P0/P1/P2）。发布后按本提交核对 `https://qimenbazi.cn` 五页及 `20261215.12` 资源生效。

### Stage 11 双层发布 — 2026-12-12

- 自用版源基线：`2d6c940`。打赏版及 Pages 回滚锚点：`2401191`。
- Worker 已先部署并通过线上冒烟。`qimen-api` 旧版本：`9e2f303e-6325-4b56-824b-c52272bb85be`，新版本：`950be16a-18b0-4b7a-a2f3-9944d4bf6a6b`。已核查额度接口预检、未带凭证 401 和旧首页兼容，未执行 D1 schema 或 migration。
- 复用签收卡 `c8a959` 的验收：smoke 19/19、Worker 60/60、隔离 Edge 29/29、视觉补修复验通过。发布后按本提交 SHA 核对 Pages 五页及九个 `20261212.11b` 资源。

### P1 Ziwei Input Overflow — 2026-11-06

- 仅修改紫微输入布局：日期/时间明确 `border-box` 与 100% 宽度，表单子项及嵌套字段允许收缩，420px 以下网格采用 `minmax(0,1fr)`；CSS 缓存更新为 `20261106.2`。排盘与功能未改。
- 验证：Chromium 390px 两框上下排列、1200px 并排且均在卡片内；另测 320/420/760/820/1000px，以及原生控件 `content-box` 模拟（旧版可复现、新版通过）。紫微检查 3714 项断言、`git diff --check` 通过。
- 交付：提交并推送 `main`；报告及截图 `/workspace/ziwei-overflow-fix/`。未验收实体 iOS/WebKit（环境缺依赖）；1200px 页头装饰原有 16px 页面溢出已对照基线确认，本轮只修出生输入框。下一步实体手机验收日期/时间控件。

### P1 Tip Amount Blur — 2026-11-05

- 基于最新 `origin/main@06869d0`：自定义按钮始终保留原文案；输入 blur/change 复用金额校验，自动更新居中金额与既有“元”展示。非法金额软提示、保留有效展示且不抢焦点；打开默认 6 元、不聚焦输入，其他软句与漏斗不变。五页共享缓存 `.16`。
- 验证：`node --test worker/test/*.test.js` 48/48；`node check-deepseek-client.js`、`node check-bazi-page.js`、`node --check site-service.js`、`git diff --check` 通过。
- 交付：本轮提交并推送 `origin/main`；报告 `/workspace/qimen-tip-amount-blur/report.md`。未做真实浏览器/实体 iOS 键盘验收、未真实付款；下一步手机验收点空白及键盘完成导致失焦后的金额展示。

### P1 Tip Funnel — 2026-11-05

- 基线 `main@10d4a6f`，保留此前移动入口未提交改动；复用 Umami 新增建单成功/失败与 paid 到账事件，连同已有点击事件形成三步漏斗，仅固定事件名与 page。支付和 verified 未改，无迁移；五页服务缓存 `.13`、统计缓存 `.2`。DEPLOY 已写查询及前端到账计数局限。
- 验证：Worker/frontend 46/46；P2 隐私白名单、客户端、八字、两份 JS 语法与 diff 检查通过；未真实付款或线上统计验收。Umami ID 仍为空。
- 交付：`.git` 只读阻止 pull/add，未 commit/push，无法核实最新 origin/main；指定报告路径只读，报告暂存 `/tmp/qimen-tip-funnel-report.md`。下一步在可写 Git 环境复核远端及既有改动后提交推送，配置 Umami ID 并验收。

### P1 Mobile Float — 2026-11-05

- 基线 `main@10d4a6f`；五页手机入口初始隐藏，滚过可见时间输入后用半屏距离线性露出茶杯（最多 44px，不露文案），点击抽出完整入口、右滑/Escape 收回，回顶部隐藏；桌面沿用 desktop() 完整显示。共享缓存 `.12`；付款、成功弹窗、软句和 Worker 实现未改。
- 验证：Worker/frontend 45/45；客户端、二维码、基线、八字、日运、六爻、奇门、P0、P2 通过；紫微 Node 启动 Git 受限，使用 shell 读取的 main 快照通过全部 3714 断言；JS 语法和 diff 检查通过。4 项 Playwright 入口因未安装跳过，未验收浏览器外观或实体手机。
- 交付限制：`.git` 只读，无法 pull/commit，push 因 GitHub DNS 失败；指定报告路径只读，暂存 `/tmp/qimen-mobile-float-report.md`。下一步在 Git 可写环境复核最新 main、提交推送，并补手机视觉/手势验收。

### P1 Tip Linear — 2026-11-05

- 基线 `main@53b82a5`；取消不足 6 元门槛，按 `max(floor(cents/4), 达标档底)` 发放；整数元输入与墨金到账弹窗，五页缓存 `.11`；软句、免费池和 verified 保持原样，无 SQL 变更。
- 验证：Worker 三个测试文件通过；客户端、二维码、基线、八字、日运、六爻、奇门、P0、P2 及语法/diff 检查通过。紫微检查被 `spawnSync git EPERM` 阻止，4 项 Playwright 检查因未安装跳过。
- 交付受环境限制：`.git` 只读，pull/add/commit 无法执行，尚未 push；`npx wrangler deploy` 因 npm registry DNS `EAI_AGAIN` 失败。未真实付款或浏览器视觉验收。
- 下一步：在可写 Git 且可联网的环境提交推送并完成 Worker 部署，无需迁移。

### P1 Tip Pack Worker Deployment — 2026-11-05

- 从 `main@9164d5e` 部署；指定 `0002-tip-pack.sql` 仅执行一次成功（23 条查询），未重跑 schema.sql。
- Worker `qimen-api` 版本 `3cfd0960-6191-48cb-a9b2-d62fab4d700b`，`api.qimenbazi.cn` 与 cron 已部署；`AFDIAN_VERIFIED="false"` 保持关闭。
- 验证：Worker 测试 42/42；线上空 webhook 200 / `{"ec":200}`，凭证接口 OPTIONS 204；无健康路由，`/health` 返回 404。
- 限制：迁移前 export 因认证错误 10000 未生成备份；后续迁移及部署成功。未真实付款、退款或调用 AI。报告 `/workspace/qimen-tip-pack-deploy/report.md`。
- 下一步：完成真实付款/退款协议验收前继续保持 verified 关闭；不要重跑迁移。

### P1 Tip Pack v1 — 2026-11-05

- 工作分支 `ui/support-float-polish`，最新 `origin/main` 为 `d65d548`；保留分支两笔墨金/动效提交，按需求完成免费凭证终身 100 次且每天 5 次、自选金额次数包、30 天累加/顺延与逐订单退款回收；IP/全站额度只用于免费请求。默认 6 元可改，`custom_price` 下单，签名查单实付决定权益，不依赖固定方案。
- 验证：`node --test worker/test/*.test.js` 42/42；客户端、二维码、八字、奇门、日运、P0、P2 共七项检查与 JS 语法、diff 检查通过。独立 Chrome 上五页 × 1366/390px 的金额弹窗、模拟下单、二维码/链接、重开/Escape 均通过，无页面脚本错误；请求全部拦截模拟，未真实付款或调用 AI。
- 额外回归：`check-ziwei-ai-ui.cjs` 在“settings must not recalculate or alter saved records”失败；对修改前 `a650595` 独立快照复测同样失败，属既有问题，本轮未改紫微记录逻辑。
- 交付：按用户要求仅本地 commit，不 push、不部署；`AFDIAN_VERIFIED="false"` 保持原样。报告与截图：`/workspace/qimen-tip-pack-task/`。
- 后续发布前先备份现有 D1，再执行 `worker/migrations/0002-tip-pack.sql`（仅一次）；首次空库用新 schema。迁移只能回填旧库仍保留的免费请求，旧 cron 已清理的历史无法恢复；新计数不随清理重置。真实付款时间/退款协议和生产迁移仍待后续验收，勿提前启用 verified。

### P1 Worker / Afdian Webhook Test Acknowledgement — 2026-11-05

- `main`：webhook 先限频再解析；空 body、缺失或非法订单号直接返回 `{"ec":200}`，跳过付款配置、查单与订单/权益写入；合法订单号沿用付款配置检查、查单与处理流程。
- 验证：`cd worker && node --test test/*.test.js` 29/29 通过，覆盖未 verified 时空请求成功、合法订单号仍返回 503，以及测试请求限频；`git diff --check` 通过。
- 按本轮用户要求仅本地提交，不 push、不部署；未改前端、生产 secret 或 verified 开关。下一步：部署后验证爱发电开发者页保存/发送测试。

### P1 Backend / Custom Domain Deployment — 2026-11-05

- 本轮在 `p1-backend` 完成部署，按用户授权合并至 `main` 并推送两分支；前端根目录新增 `CNAME=qimenbazi.cn`，Worker 允许源改为 `https://qimenbazi.cn`，保留 `workers_dev=false`。
- Worker `qimen-api` 已部署，版本 `48fe594b-7201-4124-a292-5276ac9e017c`，自定义域名 `api.qimenbazi.cn`；部署确认 cron `0 19 * * *` 已注册。
- 验证：全部 15 个 `check-*.js` / `check-*.cjs` 已执行，10 个通过、5 个因缺少 Playwright 跳过（含共用环境脚本）；`cd worker && node --test test/*.test.js` 27/27 通过；`git diff --check` 通过。
- 发布验证：`p1-backend` 部署提交 `36c351f`，合并提交 `4c8a424`，两分支已推送。GitHub Pages 已绑定 `qimenbazi.cn` 且构建成功；GitHub DNS health 确认主域名和 www 均有效。生产凭证、单次“你好”chat 均 HTTP 200，CORS 为 `https://qimenbazi.cn`，预检 204；未输出凭证或 secret。
- HTTPS 待续：轮询约 15 分钟后 Pages 证书仍为 `new`，`https_enforced=false`；正常 HTTPS curl 报证书域名不匹配。当前环境 HTTP curl 返回 Pingora 500；仅用于诊断的跳过证书校验请求确认首页 200、www 301 至 `https://qimenbazi.cn/`，不代表正常 HTTPS 可用。
- 下一步：证书就绪后执行 `gh api -X PUT repos/xulei1280-rgb/qimen-online/pages -F https_enforced=true`，再验证 HTTP/HTTPS 与 www 跳转。爱发电实测开关保持关闭。

### P2 Analytics / Canonical / Sitemap — 2026-11-05

- `p1-backend`：新增共享 `site-analytics.js`，唯一 `UMAMI_WEBSITE_ID` 占位默认为空，空值不加载第三方脚本；五页接入四类固定事件，只附页面标识，关闭 Umami 自动采集，不传业务资料、URL 参数、hash、referrer 或标题。五页 canonical、根目录 sitemap/robots 指向 `https://qimenbazi.cn/`；README 精简为用户介绍与开发说明；DEPLOY 补 Umami 注册/填 ID、域名绑定时再加 CNAME 和切换 Worker CORS 的步骤。本轮未新增 CNAME、未启用真实统计、未提交或部署。
- 验证：所有 `check-*` 已运行，7 个 JS 检查及 P0、二维码、新增 P2 检查通过；紫微使用只读 main 快照保留全部 3714 项断言。3 个 Playwright 页面检查及环境辅助脚本因未安装 Playwright 自动 SKIP。`cd worker && node --test test/*.test.js` 通过，展开为 27 项；另验证统计空配置、未加载/失败时静默、事件白名单和无敏感载荷、五页 canonical/description、sitemap/robots。语法与 diff 检查通过。
- 下一步：站长完成实际域名绑定和 Umami 建站后填入 Website ID，再验证线上固定事件；当前配置不发送统计，真实浏览器与线上统计尚未验收，P1-0 打赏实测仍待完成。

### P1 Desktop Payment QR — 2026-11-05

- `p1-backend` 追加最小改动：五页在共享服务脚本前加载本地 MIT `vendor/qrcode-generator.js`；非移动 UA 且宽度至少 768px 时点击打赏解锁即创建订单并显示同链接二维码、扫码说明及新窗口后备链接。沿用原轮询，成功关闭弹窗并显示到期；重开沿用未完成订单，手机与窄屏流程保持原样。共享服务缓存版本 `.3`。
- 验证：新增 `check-qrcode.cjs` 校验样例 URL、模块数、暗模块、SVG 与五页加载顺序；所有 `check-*` 已执行，8 个 JS/CJS 功能检查（7 个既有 JS + 二维码）及 P0 合规检查通过，紫微仍以只读 main 快照执行全部断言；3 个 Playwright 页面检查和环境辅助脚本因缺少 Playwright 自动 SKIP。`cd worker && node --test test/*.test.js` 通过，展开共 27 项测试。未提交、未部署；真实浏览器外观、手机扫码与真实支付仍待验收，P1-0 开关保持关闭。

### P1 Worker / D1 / Frontend — 2026-11-05

- 当前独立分支 `p1-backend`，本地基线 `5892be8`；`.git` 只读导致 fetch 无法更新 main，本次依用户要求不提交、不推送、不部署、不登录。新增 `worker/`（入口、D1 schema、Wrangler 配置、部署说明、无依赖 Node 测试），完成匿名哈希凭证、原子额度、失败退款、反馈、签名查单、幂等权益与 cron 对账；五页移除自填密钥和自动 AI 重试，共享 API 配置及反馈/打赏轮询，保留 P0 合规。
- 验证：`node --test worker/test/*.test.js` 及 `--test-isolation=none` 展开的 26 项测试通过；7 个既有 JS 检查和 P0 合规检查通过。紫微检查因沙箱禁止 Node 启动 git，使用 shell 读取 main 的原始快照并通过临时 preload 提供给原断言，3714 项断言未跳过。3 个 Playwright 页面检查及环境辅助脚本因未安装 Playwright 自动 SKIP；沙箱也禁止本地端口和 Chrome 启动，未完成真实浏览器验收。生产前端指定密钥/直连地址扫描无匹配，语法与 diff 检查通过，排盘内核无改动。
- 下一步：按 `worker/DEPLOY.md` 配置 D1/secrets/域名，由站长完成 P1-0 小额付款与退款实测、补齐已核实的付款时间字段与退款状态，再启用打赏。`AFDIAN_VERIFIED=false` 默认关闭打赏，不能按测试样例猜测协议。桌面用付款链接说明（未加二维码库）；找回码本期不做，清除凭证会失去权益访问。chat 请求上限 64 KiB（现有八字提示约 30 KB、一次追问约 54 KB），长对话到限时需新建解读。

### P0 Compliance / Page Titles and Descriptions — 2026-11-05

- 当前工作在本机 `main`，基线 `3ae7a8f`。实现 P0-1 至 P0-7 与 P2-2，包含日运旧版本断言修正、六爻高风险象意分支、五页声明与共享发送确认。数据说明按用户要求省去尚未实现的服务端功能。
- 验证：全部七个 `check-*.js` 及 `check-p0-compliance.cjs` 通过，四个高风险问句与三个非高风险问句、旧记录、模拟 AI 返回和跨页确认已核对。生产页面与脚本的指定旧文案扫描无匹配。真实浏览器与手机外观尚未验证，浏览器连接不可用且 computer-use 未获 Edge 访问。
- 提交：Codex 会话内 .git 只读未能提交，由奇门产品经理验收后在本机代为提交（未 push）；验收报告在 I:\codex-tasks\qimen-online-p0。

### Bazi Address Visibility / Qimen Time Inputs — 2026-11-02

- 八字：出生地址行由真太阳时开关控制，取消勾选即隐藏并关闭地址编辑面板，重新勾选保留已选地点；关闭时预览不再展示地址经纬。自动保存默认勾选。依用户追加要求，真太阳时默认不勾选（含新建表单重置），选项前显示“时间校对：”；旧记录编辑仍恢复其原时间口径，不改计算引擎。
- 奇门：依用户追加意见不再使用五个宽独立框；日期为一组连续组合输入、时分为与日期行等宽的组合，单位贴近数值，输入字号 16px、数字对齐，时分选项仅补零显示不重复单位；保留下拉提示、焦点反馈，不改控件 ID、选项值或起盘取值。更新样式缓存版本。
- 验证：八字页面检查、奇门页面检查、18 基线、`check-input-controls.cjs`（独立存储，地址显隐与编辑面板关闭、历史编辑状态恢复、默认自动保存，奇门五个控件单位/尺寸/取值及 1440/1024/390/320 宽度）；检查桌面截图。未调用 AI，手机为模拟视口。
- 复核修正：浏览器检查脚本改用共用的 `check-playwright-env.cjs`（`PLAYWRIGHT_PATH` / `BASE_URL`，默认 `http://127.0.0.1:8000` / 可选 `PW_CHANNEL`，找不到 Playwright 时打印 SKIP 并退出 0），去掉本机绝对路径；奇门下拉框铺满整格、单位与箭头不拦截点击；八字“时间校对：”改为独立文字，“排盘后保存”与其分开。

### Ziwei Input and AI Controls Release — 2026-11-02

- 用户授权将下方几轮紫微改动合并提交推送到 `main`：姓名/时间口径直显，自动/手动保存、同记录修改及独立新建；出生资料改变后确认清理旧解读；解读方向/方式直显；右上角有底色 API Key 按钮与原生设置弹窗；八方向各六个独立预设问题。
- 发布前复核通过：30 紫微固定盘/3714 断言、AI 控件浏览器检查、命盘保存修改新建浏览器检查、18 基线、DeepSeek 客户端检查、页面及展示脚本语法与 diff 检查。未调用真实 AI、未验证实体手机。计算内核和其他模块本轮未改，六爻试验工作树不纳入提交。
- 本节覆盖以下两项“未提交”状态，以下内容保留为实施历史；后续从最新 main 开始。此前日运旧版本断言问题仍未改，不宣称全仓检查全绿。

### Ziwei AI Direction / Reading Style — 2026-11-02

- 追加：移除标题右侧模型徽标，API Key 使用有底色的“设置 API Key”按钮并适配明暗主题。八个可选解读方向各重写完整六问（共 48 个），不再共用后五问；本命/无运限状态仍不强制请求运限分析，逐条点击只填入问题、不自动发送。紫微检查增至 3714 断言，浏览器逐方向核对六问独立、填入正确且不改盘/记录。
- 追加控件精简：解读类型/方式取消折叠并直接显示；API Key 改为模型标签旁的右上角小按钮，使用原生模态弹窗，保留原保存逻辑并在弹窗内显示保存错误。验证保存/关闭、Escape 与焦点返回和手机弹窗宽度。
- 参照奇门拆分“解读类型/方向”和“解读方式”：方向保留综合、本命、事业、财富、关系、身心、大限、流年；方式新增简断、详断、只看结论、逐宫细断、运限重点，默认简断，设置区默认展开。
- 请求独立携带方向与方式并控制篇幅/展开；每条问答冻结当时方式，旧记录无该字段仍兼容。保留六段白话/依据结构与多领域合参，不移植奇门的一事一断或其用神规则；运限重点需已有运限，不推断未提供的流月/流日。
- 检查：紫微 30 固定盘/3585 断言（包含五种方式的请求上下文与隐私边界）；AI 控件浏览器检查（切换设置不改盘/记录、摘要与选项一致）；记录新建/修改回归。均使用独立存储，未调用真实 AI。与下方输入保存流程一并保留为本地修改，未提交推送。

### Ziwei Chart Save/Edit/New Flow — 2026-11-02

- 追加输入区简化：移除“更多选项”折叠层，姓名与时间口径均直接可见；选择真太阳时后显示出生地点设置。同步移除折叠层脚本/样式引用，验证桌面与手机可见性及地点显隐。
- 本地新增：姓名移出更多选项；“排盘后保存”默认勾选，新盘可取消自动保存并手动保存；修改已存命盘更新同一 ID/创建时间；摘要区和输入区均有新建入口，新建不删除旧记录。运限日期随当前记录保存恢复。
- 修改出生资料若已有 AI 问答，先明确确认覆盖与清空旧解读，取消不落盘；只改姓名保留问答。写入失败回滚原记录且不切换展示盘；AI 请求期间禁止切换/重排/新建，避免回答串盘。修复纯本命问答的 null 运限导致旧记录无法重新打开。
- 检查：紫微 30 固定盘/3569 断言；`check-ziwei-record-flow.cjs` 独立浏览器验证自动/手动保存、同 ID 修改、改名、覆盖确认、失败回滚、新建与手机模拟；既有 AI 折叠删除浏览器检查。未调用真实 AI；本轮未提交推送。

### Ziwei Consolidated Release — 2026-11-02

- 用户明确授权全部紫微本地修改一起提交推送至 `main`：紫微星夜界面与多图层/运限展示、本地术语解释卡、白话 AI 五段正文及独立依据、农历闰月输入校验、回答折叠/删除、移除记录导入导出入口。包括相应测试；不含六爻设计试验工作树。
- 验证通过：紫微 30 固定盘及 3567 断言、AI 控件真实浏览器检查（独立存储、键盘折叠/删除/回滚、手机模拟）、八字检查、六爻检查、18 基线、共享 DeepSeek 客户端检查、4 个紫微 JS 语法检查与 diff 空白检查。未调用真实 AI，未测试实体手机。
- 已知既有检查问题：`check-daily-page.js:135` 仍要求 `bazi-engine.js?v=20260820.1`，而日运页面使用 `.2`，导致日运检查失败；相关文件与远端基线一致，本次不修改日运、不宣称全仓检查全绿。
- 发布目标：`main`；本节汇总覆盖下面两项“未提交”的历史交接状态。后续若继续改动，从最新 main 开始；未采用的设计技能尚未删除。

### Ziwei AI Answer Controls — 2026-11-02

- 本次只补紫微问答操作：参照八字使用原生 details/summary，默认展开、可键盘折叠；会话内重绘保留折叠状态，不改记录格式。删除移到每条问题标题栏，保留确认、持久化与写入失败回滚。
- 移除记录区 JSON 导入/导出按钮及页面事件，搜索占满原工具行；不删除已有记录，不改排盘、提示词或模型配置。页面脚本/视觉缓存版本已更新。
- 检查：`node check-ziwei-page.js`（30 固定盘、3567 断言）；`node check-ziwei-ai-ui.cjs`（独立浏览器存储验证键盘折叠、重绘保持、取消/确认删除、刷新恢复、存储异常回滚、390px 手机与入口移除）；未调用真实 AI 或读取用户浏览器记录。
- 本地修改，未提交推送；八字仅作只读参考。原有紫微修改保留。

### Ziwei Lunar Input Validation — 2026-11-02

- Owner: current local checkout，`codex/bazi-ui-preview-20261014`；本次仅修改紫微文件。
- Changed: 农历转公历后用原始历法回查年月日及闰月标记，拒绝不存在的闰月；吸收条件式解释结构（成立依据、制约条件、运限触发），四化必须绑定化星与宫位。页面资源版本 `20261102.1`。
- Checks: `node check-ziwei-page.js`（30 固定盘、2930 断言，含无效闰月与合法闰月早晚子时等价盘）；`node check-baselines.js`（18 基线）；`node check-deepseek-client.js`；两个修改 JS 的语法检查；`git diff --check`。全部通过。
- Delivery: 本地修改，未提交、推送；未调用真实 AI，未做本轮真实浏览器验收。
- Next task: 本地验收农历输入报错及新 AI 解读结构；历史夏令时/海外时区、新亮度表尚未接入，时间公式和有效历史盘保持不变。

### Bazi Luck Concise Local Preview — 2026-10-14

- Owner: current local checkout; branch `codex/bazi-ui-preview-20261014`，沿用下方界面预览。
- Changed: 岁运四项结论默认仅显示标签与一句解释，依据、合冲口径和流月按需展开；规则 `luck-outlook-20261014.1` 修正破坏检查跳过、无实际七杀的裁食触发与已核对未补足条件被误当空证据。用户授权有明确部分依据时显示带“需复核”的倾向，最终未定状态与分歧继续保留。详见规则审查文档第 15 节。
- Delivery: 仅本地修改，尚未提交推送或发布。
- Checks: `node --check bazi-engine.js`、`node --check check-bazi-page.js`、`node check-bazi-page.js`、`node check-baselines.js`（18 基线）、`git diff --check`；真实本地浏览器桌面及 390px 视口的简明结论、依据折叠、流月展开选择与流年切换，无页面横向溢出和浏览器错误。设计检测仅保留既有纸色风格提示。
- Next task: 用户验收简明展示、四项参照与复核倾向。
- Caution: 倾向仅代表已有明确依据；关键资料或比较口径不足仍待判。条件测试不证明现实预测准确率，未调用真实 AI API。

### Bazi UI Local Preview — 2026-10-14

- Owner: current local checkout; branch `codex/bazi-ui-preview-20261014`.
- Changed: 八字页纸色与墨绿界面；分清模块导航、出生信息、命盘摘要与分析；完整格局依据按需展开；加入编辑与结果出现动效、键盘及减少动态效果适配。计算引擎和 AI 分析语义保持原样。
- Checks: `node check-bazi-page.js`；`git diff --check`；本地真实浏览器桌面及 390px 视口的出生时间、地址搜索、排盘、标准/专业、依据展开、大运流年选择和局部表格滚动。浏览器无错误日志。
- Delivery: 本地预览，未推送或发布。技能 `impeccable`、`emil-design-eng` 安装在用户级技能目录，不随项目提交。
- Next task: 用户验收八字界面的视觉、层级和动效，再决定是否推广或发布。
- Caution: 手机验证为浏览器视口模拟；未调用真实 AI API。机械设计扫描中的纸色提示为本次选定风格，紧凑表格保留数据字号；正文对比度提示已修正。

### Bazi Luck Pending Refinement — 2026-10-10

- Owner: current local checkout; previous published baseline `24a22c3`; delivery on `main`.
- Changed: 岁运判断 `luck-outlook-20261010.3`，先确认实际任用、先结算有效救应，再按未定项的实际可能作用判断是否阻断方向。详情见 `docs/specs/2026-10-09-bazi-luck-rule-audit.md` 第 14 节。
- Checks: `node --check bazi-engine.js`; `node --check check-bazi-page.js`; `node check-bazi-page.js`; `node check-baselines.js`（18 基线）; `git diff --check`；真实本地浏览器的新资源、相邻大运、年度标签与证据展开。全部通过。
- Delivery: 2026-10-10 用户授权提交推送本次待判优化及对应文档；当前交接以本文件所在提交为准；不包含本地 `.agents/` 技能文件。
- Next task: 验收发布页面的四项结论、待判原因及作用条件展开。
- Caution: 关键未定项可能改变结论时仍待判；条件检查不证明现实预测准确率，未调用真实 AI API。以下是此前已发布模块的历史交接记录。

### Previous Published Handoff

- Owner: P1
- Working branch: `main` (use the I-drive checkout only)
- Last shared baseline: `b6e0e33`; release code baseline: `2909d8b`（包含 `db10da1`、`2488459`、`2909d8b` 三次六爻修复）
- Changed: 六爻判断内核 v4 修复问题主体和欠款目标路由、休囚空破原神误计有效、静用神休囚月破日克的规则优先级、AI 世应/六亲干支/生克方向错配及无条件结果承诺；旧版 AI 回答保留原文并标识版本，不再作为新版追问上下文。排盘和记录 schema 保持兼容。
- Checks: `node .\check-liuyao-page.js`（4096 输入、12 月建 × 60 日辰 × 4 代表盘、伏神、优先级、AI 错配和页面用神入口）；4096 个 `buildPlate()` 快照与修复前 `HEAD` 完全一致；`node .\check-qimen-page.js`; `node .\check-bazi-page.js`; `node .\check-baselines.js`（18 基线）；`node .\check-deepseek-client.js`; 两个修改 JS 的 `node --check`; `git diff --check`；`node .\check-ziwei-page.js`（30 固定盘，1159 断言）。全部通过。
- Next task: 手机线上验收用神纠错和真实 AI 返回；随后用问题、占时与结果均已冻结的独立卦例验证实际表现。六爻线上资源版本 `20260905.4`。
- Caution: 无根优先规则仅覆盖明确的休囚静用神月破日克组合（来源：https://zh.wikisource.org/zh-hans/增刪卜易/10），不是完整流派仲裁器。AI 校验覆盖明确事实对应与常见确定性承诺，不能证明所有自然语言推论；本轮未请求真实付费 API。`check-daily-page.js` 的既有 V3.1 资源断言问题未改动。

## Replace At Each Handoff

```text
Owner: P1 or P2
Last shared commit: <short SHA>
Changed: <one-line module summary>
Checks: <exact commands and result>
Next task: <one clear task>
Caution: <known limitation or none>
```

## Worktree Policy

- Module worktrees are for parallel or risky edits only.
- Each module worktree commits a focused change for coordinator review.
- Only the coordinator integrates that commit into `main`, updates this file,
  verifies the combined state, and pushes it.

## 自用版并入（2026-11-10）

- 八字格局复查冻结方案见 `docs/codex/modules/pattern-review-plan-v1.md`。
