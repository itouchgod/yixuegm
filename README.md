# 易学天机

一个从 `openfate-mcp-main` 提炼出来的本地命理桌面 Web 应用，将原项目的 16 个 MCP 工具重组为三套可操作的中文排盘工作区。

## 已提取的功能

- 八字命理：四柱、十神、藏干、纳音、真太阳时、五行结构、地支关系、精确大运起运、十年大运下的流年，以及关系章规则。点击某一柱大运可查看对应十年的流年干支。
- 紫微斗数：十二宫、主辅星曜、四化、宫位三方四正、83 条公开格局规则。
- 西洋占星：十大星体、回归黄道、整宫制宫位、主要相位与 36 条格局规则。
- 命盘可保存到当前浏览器或导出为 JSON。出生资料发送到本站的 Node 排盘服务，本地开发时服务运行在本机，线上部署时服务运行在 Vercel。排盘引擎直接计算，无需第三方命理 API。

## 技术结构

- React 19 + Vite 7：界面与交互。
- Express 5：计算接口，可运行在本机或 Vercel Functions。
- `@openfate/bazi-engine`、`@openfate/ziwei-engine`、`@openfate/astrology-engine`：确定性排盘。
- 八字大运固定使用 `DAYUN_SECOND_V2`，换日规则使用 `ZI_HOUR_23`。

## 启动

```bash
npm install
npm run dev
```

打开 <http://127.0.0.1:5173/>。生产构建：

```bash
npm run build
```

## 部署到 Vercel

在 Vercel 导入 `itouchgod/yixuegm`，选择仓库根目录。项目内的 `vercel.json` 使用 Vite 构建页面，并将 `/api/*` 部署为 Node.js 函数。无需添加环境变量。部署后打开 `/api/health` 检查排盘服务。

## 设计

界面延续原仓库黑白命理档案的视觉语言，并转为“深色导航 + 纸本排盘 + 朱砂强调”的桌面工具。设计参考保存在 [`design/yixue-tianji-concept.png`](design/yixue-tianji-concept.png)。

## 注意

- `.env.local` 和 `.vercel` 只留在本机，已被 `.gitignore` 排除，不要把密钥提交到 GitHub。
- 流年干支目前按公历年份推算（年份减 4 后取六十甲子）。立春之前的几天，传统换岁仍属上一年，界面上的「立春换岁」与这一算法尚未完全对齐。

## 来源与边界

功能依据 `/Users/roger/Documents/openfate-mcp-main` 0.8.0 的工具契约与引擎版本提取。引擎由 OpenFate 提供并采用各自许可证；本应用的结构性摘要不应被视为确定的人生判断或专业建议。
