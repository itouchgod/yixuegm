# 易学天机

一个从 `openfate-mcp-main` 提炼出来的本地命理桌面 Web 应用，将原项目的 16 个 MCP 工具重组为三套可操作的中文排盘工作区。

## 已提取的功能

- 八字命理：四柱、十神、藏干、纳音、真太阳时、五行结构、地支关系、精确大运起运与关系章规则。
- 紫微斗数：十二宫、主辅星曜、四化、宫位三方四正、83 条公开格局规则。
- 西洋占星：十大星体、回归黄道、整宫制宫位、主要相位与 36 条格局规则。
- 本地保存与 JSON 导出；出生资料仅发送到本机 Node 服务，不连接外部命理 API。

## 技术结构

- React 19 + Vite 7：界面与交互。
- Express 5：本机计算接口。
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

## 设计

界面延续原仓库黑白命理档案的视觉语言，并转为“深色导航 + 纸本排盘 + 朱砂强调”的桌面工具。设计参考保存在 [`design/yixue-tianji-concept.png`](design/yixue-tianji-concept.png)。

## 来源与边界

功能依据 `/Users/roger/Documents/openfate-mcp-main` 0.8.0 的工具契约与引擎版本提取。引擎由 OpenFate 提供并采用各自许可证；本应用的结构性摘要不应被视为确定的人生判断或专业建议。
