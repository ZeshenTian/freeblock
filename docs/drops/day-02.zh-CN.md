[← 返回首页](../../README.zh-CN.md) · [English](day-02.md) · **简体中文** · [← 上一天：Day 1](day-01.zh-CN.md) · [下一天：Day 3 →](day-03.zh-CN.md)

---

# Day 2（`v0.1.5`）乐高街区槽位工作台与 `slot-loader.js`

对应分支：[`day2`](https://github.com/ZeshenTian/freeblock/tree/day2) · **100% 原创 MIT 协议 · 无需任何 API Key**

## Day 2 核心亮点

1. **零代码「乐高槽位工作台」（默认打开即玩）**
   - **全息空槽位视觉**：一键清空全部店铺，3 个发光青色全息线框槽位、角落支架与实时尺寸标牌（如 `8.0 × 7.0 × 3.4m`）清晰呈现。
   - **旋转落位 + 咔哒回弹动效**：点按热切换店铺时，旧模块旋转升空并安全释放显存，新模块从空中旋转落位带弹簧回弹与青色落地光波。
   - **跨槽位互换 + 2 个 0 KB 纯代码彩蛋**：3 家店铺支持跨槽位任意互换并自动等比缩放，还内置 **发光赛博魔方馆** 与 **霓虹自动贩卖机小站** 两个纯 Three.js 程序化反差彩蛋（零外部体积）。
   - **3D 魔方环绕组装展示模式**：一键进入环绕展示模式，实时观看模块化街区部件的立体拆解与组装效果。
   - **拖入自定义 `.glb` 自动贴合**：把电脑里任意 `.glb` 文件直接拖进画面或槽位卡片，即可自动计算包围盒、贴地居中（`minY = 0`）并严丝合缝缩放进槽位；支持角度/位置/缩放微调并一键导出 `street-slots.json`。
   - **无缝保留 Day 1 能力**：顶部胶囊随时切回 **资产检视（Day 1）**，也可一键开启 **自由漫游（`WASD`）** 直接推门走进刚拼好的店铺。

2. **5 行代码接入自己的 Three.js 项目（[`client/world/slot-loader.js`](../../client/world/slot-loader.js)）**
   零 DOM/UI 耦合，完整槽位坐标与原点规范见 [`docs/SLOTS.md`](../SLOTS.md)：

   ```js
   import { StreetSlotLoader } from './client/world/slot-loader.js';

   const slotLoader = new StreetSlotLoader();
   scene.add(await slotLoader.loadBaseStreet());
   await slotLoader.mountModule('slot_convenience_store', '/worlds/assets/mercer/mod_convenience_store.glb');
   ```

## 快速体验 Day 2

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端里显示的本地地址（默认 `localhost:4173`）。常用参数：`?mode=slots`（Day 2 默认工作台）、`?mode=inspector`（Day 1 资产检视）、`?backend=webgl2`、`?lang=zh`、`?hud=0`。
