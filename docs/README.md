# WARMGLOW 文档

| 文档 | 内容 |
|---|---|
| [requirements.md](requirements.md) | **需求说明**（权威版本）：背景目标、数据范围、页面功能、精选摘要、已知限制。每条需求有编号（G / D / U / P） |
| [picks-and-ranking.md](picks-and-ranking.md) | 精选与推荐排序的计算方法 |
| [data-update.md](data-update.md) | 数据更新与运维要求：防封原则、每日定时任务规则、质量闸门、处理惯例（O 编号） |
| [requirement-changes.md](requirement-changes.md) | 需求变更记录（按日期，对应需求编号） |

其他：
- 操作步骤与脚本命令：仓库 [README.md 第 5 节](../README.md#5-数据更新流程)（每日定时任务读取这一节，位置不要改）
- 每日车源数据更新记录：仓库 [README.md 第 7 节](../README.md#7-更新记录)

**维护约定**：需求有变化时，先改 `requirements.md`（或另外两份方法/运维文档），再改代码，并在 `requirement-changes.md` 追加一行。
