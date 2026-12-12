# Day 10 · 第一章收官 · v0.4.0

第一章以可游玩的 3D 城镇编辑器 World Studio 收官。在右侧面板自由切换纽约、涩谷、滨海、唐人街四城主题（统一纯英文建筑招牌与地标）、规模、时间、天气与种子；打开「编辑」可直接点地块改广场，按 R 旋转路灯、长椅或警戒区后落位，所有手工改动随天气/时间切换保留并支持整步撤销重做。本地开发服务器还支持通过 HTTP、SSE 与文件保存实时热同步改城。

切到 3×3，九间可走入真店会在街景出现后逐间流式加载。跟随自主市民穿门进店，看他在柜台停留或找座位坐下。左下雷达标出九店简称、车辆和市民位置；开启声音跨过门槛可听到街声低通变闷；按 H 鸣笛或走进警戒区，观察市民的实时反应。

![四城实景](../media/day10-four-cities.jpg)

![九间真店内景](../media/day10-nine-shops.jpg)

本地运行 `npm run dev` 打开 `/?mode=studio&lang=zh`，或直接在线体验独立版 [World Studio](https://zeshentian.github.io/world-studio/?lang=zh)。[编辑指南](../VIBE-WORLD-STUDIO.md) · [English](day-10.md)
