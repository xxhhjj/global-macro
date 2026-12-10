# Macro Terminal · 美股日度宏观终端

复刻 [thetradingrange.com](https://www.thetradingrange.com/zh) 的静态站点：33 个宏观指标、46 只权重股、11 大 GICS 行业、象限筛选器、交易日历与自动简报，中英双语，每日由 GitHub Actions 抓数并重新构建发布到 GitHub Pages。

> 仅供研究与教育，不构成投资建议。

## 页面

| 路径 | 内容 |
| --- | --- |
| `/` | 首页：四大温度计、核心叙事、宏观象限、风险雷达、行业轮动、事件列表 |
| `/screener` | 增长/通胀四象限概率、风险分、建议仓位、预期波动表、方法说明 |
| `/stocks` | 46 只权重股热力图 / 表格 / 分组 / 排序 |
| `/stocks/[symbol]` | 个股详情：价格与成交量图、均线、RSI/ATR/波动率、52 周区间、枢轴位、同业 |
| `/stocks/sectors` · `/stocks/sectors/[slug]` | 11 行业相对强度地图与行业详情 |
| `/indicator/[id]` | 33 个指标详情：历史图表、定义、公式、来源、影响与 FAQ |
| `/calendar` | FOMC、期权到期、季末再平衡、权重股财报 |
| `/briefing` · `/briefing/[date]` | 每日宏观简报与归档 |
| `/nav` | 全部指标目录 + 官方数据源 |
| `/zh/...` | 以上全部页面的中文版本 |

另有 `sitemap.xml`、`robots.txt`、`llms.txt`、`feed.xml`（RSS）。

## 技术栈

- Next.js 16（App Router，`output: 'export'` 静态导出）+ React 19 + TypeScript
- Tailwind CSS 4（CSS-first，无外部字体，国内构建不被 Google Fonts 阻塞）
- 自绘 SVG 图表（折线 / 面积 / 成交量 / 仪表盘 / 象限图），无图表库
- 数据管线：Node 脚本抓取公开数据 → 写入 `data/*.json` → 构建时 `fs.readFileSync`

## 本地运行

```bash
npm install
npm run fetch-data     # 抓取最新数据（可选，仓库已带一份数据）
npm run dev            # http://localhost:3000
```

离线预览（不联网抓数）：

```bash
npm run fetch-data:offline
```

构建静态站点：

```bash
npm run build          # 输出到 out/
npm run preview        # 本地静态预览 out/（http://localhost:4173）
```

## 数据来源

- **行情**：CNBC quote/bars 接口（指数、ETF、个股、期货、汇率、加密）
- **利率与宏观**：FRED CSV、美国财政部收益率曲线 CSV
- **波动率与情绪**：CBOE（VIX/SKEW/put-call）、CNN Fear & Greed JSON
- **其他**：Atlanta Fed GDPNow、Nasdaq 财报日历、美联储 FOMC 日历、multpl、GitHub 成分股数据集

抓取失败时保留上一次有效值（标记 `stale`），不写入空洞。`tsmc-rev` 与 `citigroup-surprise` 在国内网络下可能无可用免费源，页面会优雅降级；`forward-pe` / `erp` 会以 46 只权重股计算代理值。

需要人工覆盖某个指标时，可创建 `data/manual.json`：

```json
{ "tsmc-rev": { "value": 32.5, "asOf": "2026-12-09" } }
```

## 部署到 GitHub Pages

本仓库已初始化为 git 仓库并包含首次提交，**未推送**。请自行执行：

```bash
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git branch -M main
git push -u origin main
```

然后在 GitHub 仓库：

1. **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
2. 进入 **Actions → Update data & deploy → Run workflow** 手动跑一次，或等待每个工作日 22:30 UTC 的定时任务。
3. 工作流会：`npm ci` → `npm run fetch-data` → 提交 `data/` 变更 → 构建（自动推导 `basePath` 与站点 URL）→ 发布 `out/` 到 Pages。

默认地址：

- 项目页：`https://<用户名>.github.io/<仓库名>/`
- 用户页（仓库名为 `<用户名>.github.io`）：`https://<用户名>.github.io/`

`basePath` 与 `NEXT_PUBLIC_SITE_URL` 由工作流按仓库名自动设置，无需手动改代码。若使用自定义域名，请在 `next.config.mjs` 所在环境覆盖这两个变量，并在仓库 Pages 设置中绑定域名。

## 品牌与配置

- 站名 / 描述 / 邮箱：`src/config/site.ts`
- 文案与导航（中英）：`src/i18n/dictionary.ts`
- 指标定义与状态阈值：`src/data/indicators.json`
- 个股与行业清单：`src/data/stocks.json`、`src/data/sectors.json`
- 外部资源目录：`src/data/nav-links.json`

## 目录结构

```
scripts/                 # 数据抓取（fetch-data.mjs + lib/）
data/                    # 运行数据（由 Actions 每日提交）
src/app/                 # (en) 与 zh 两套路由、sitemap/robots/llms/feed
src/components/          # 头部、行情跑马灯、图表、筛选器等
src/views/               # 各页面视图
src/lib/                 # 数据读取、格式化、类型、SEO
src/data/                # 静态定义（指标、行业、个股、文案内容）
.github/workflows/       # 每日抓数 + Pages 部署
```

## 免责声明

所有内容由公开市场数据自动生成，按“原样”提供，不附带任何担保。站内任何信息均不构成投资、法律或税务建议，也不构成买卖任何证券的要约或推荐。历史表现不代表未来收益。
