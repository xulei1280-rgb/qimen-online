# 奇门八字

奇门、八字、六爻、紫微排盘与日运记录的传统文化学习工具。排盘免费，AI 解读每设备凭证共 100 次免费、每天最多 5 次，可自愿打赏获得 30 天次数包，仅供学习参考，不作为医疗、法律或投资决策依据。

- 在线使用：https://xulei1280-rgb.github.io/qimen-online/
- 支持作者（爱发电）：https://afdian.com/a/qimenbazi

## 开发说明

前端是纯静态 HTML/JS，无框架。Worker 使用 Cloudflare D1；测试需 Node 24，无需安装依赖。

在仓库根目录生成前端包并运行检查。

```sh
node scripts/build-dist.cjs
node tests/run.js smoke
node tests/run.js tip
```

可单独运行 `node tests/run.js <qimen|bazi|liuyao|ziwei|daily|shared|tip>`。
`node check-baselines.js` 和 `node check-bazi-shensha.cjs` 仍可直接运行。

为 `node tests/run.js smoke --browser` 配置本机 Edge 和 Playwright。
可通过 `PLAYWRIGHT_PATH` 指定已有 Playwright 路径，`QIMEN_LEGACY_DIR` 指向解包后的 `2401191`，`QIMEN_SCREENSHOT_DIR` 指向截图目录。浏览器使用本地 Worker 与合成数据验证。

部署、域名、API 配置与 Umami 启用步骤见 [worker/DEPLOY.md](worker/DEPLOY.md)。
