# Day 9 (`v0.3.9`) · World Studio v2 与 9 间可走入 MIT 精品真店上线

2026-12-10，分支 `feat/six-walkin-shops` 已合入 `day9` 与 `main` 并推送 GitHub（触发 GitHub Pages 自动部署）。

| 模块 | 已交付效果 | 实测验收 |
| --- | --- | --- |
| 6 间全新可走入 MIT 真店（共 9 间） | 新增 Blender 建模管线 `tools/shop-craft/` 与 6 间 `<2.7 MB` Meshopt+WebP PBR 真店：`Corner Cafe`、`Ramen Shop`、`Retro Arcade`、`24h Laundromat`、`Barber Shop`、`Antique Shop`，连同 3 间原版 Mercer 店铺组成 9 店矩阵；支持 4 城主题自动配对与 `[F]` 专属声光互动。 | 6 间真店全部通过 `audit_glb.py` 与真实 Apple M4 Metal 浏览器实拍验收，零穿模/零堵门，中英 `README` 与 `ASSETS.md` 同步开源。 |
| 纽约 vs 涩谷强拉差 | 纽约采用暖红砖褐石、浅米石檐口、黑色外挂防火梯、屋顶木水塔、深绿铆接高架桥、黄色出租车；涩谷采用冷银铝板与蓝青玻璃幕墙、109 圆筒角楼与转角双翼巨屏、3–5 层错落彩色竖排霓虹刀旗、对角全向斑马线。 | 同规模、同时间、同天气同机位实拍一眼可辨。 |
| 4 档规模与 2×2 零滚动侧栏 | 切城市仅换皮肤并保留规模/时间/天气/种子/店铺；`1×·3`、`Cross·4`、`2×2·6`、`3×3·9` 精确承载 `3 / 4 / 6 / 9` 间可走入店铺；侧栏 2×2 按钮在 720p 视口零滚动完整展示。 | `3×3` 全镇绘制调用估算 `112–124`，历史 v1/v2 `#bp=` 分享链接无损兼容。 |
| 时间×天气正交 & 2D/3D 点选 | 时间（白天/黄昏/夜晚）× 天气（晴/阴雾/雨/雪）12 种正交组合；2D 街区位图 + 建造态 3D 店面边框/悬浮牌双向联动，支持点击/拖放 `≤4MB .glb` 替换店面。 | 37 项单测全绿，`npm run build && npm run build:pages` 打包通过，旧 `?mode=play` 全模式零回归。 |

本地启动与一键验收命令：

```sh
npm run build && npm run build:pages && node --test scripts/test-town-*.mjs > artifacts/last.log 2>&1; tail -n 30 artifacts/last.log
```

[Day 9 双语发布页](drops/day-09.zh-CN.md) · [资产与许可清单](../ASSETS.md) · [手工接入指南](WORLD-GENERATOR.md)
