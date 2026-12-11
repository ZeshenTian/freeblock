# World Studio 世界工作台

[English](README.md) · [在线试玩](https://zeshentian.github.io/world-studio/)

![World Studio 四城实机画面](docs/media/world-studio.jpg)

在浏览器里快速搭街区、挑选店面，再走进自己搭的店。纽约、涩谷、滨海和唐人街都有四档规模，可分别容纳 3、4、6、9 家店。一位市民会自己过街、进店和找座位。

## 本地启动

安装 Node.js 22.13 或更新版本，在项目目录运行：

```sh
npm ci
npm run dev
```

打开终端显示的地址，默认是 http://127.0.0.1:4173/ 。在右侧面板直接切换城市、规模、时间、天气和种子。用「房间」换店，用「编辑」改地块或放路灯，按 R 调整朝向后单击放置。每次操作都能在编辑抽屉里一键撤销和重做（或按 Ctrl/Cmd+Z）。

点「游玩」后点击街面，用 WASD 行走，在店门或座椅旁按 F 互动。靠近红车按 E 上下车，H 鸣笛，G 切换自由飞行。雷达上能看到店名、市民和车辆。打开声音开关，走进店里可以听到街声变闷。

## 保存、分享和构建

侧栏可导出蓝图 JSON。在浏览器控制台运行 `worldStudio.toShareUrl()` 获取分享链接。把旧链接的查询参数和井号片段接到独立版根地址也可打开。临时上传的 GLB 在当前会话有效；长期使用的模型放进 `public/worlds/assets/` 后登记进房间目录。

```sh
npm test
npm run build
npm run build:pages
```

把 `dist-pages/` 放上静态服务器即可运行。开发服务器额外提供回环 HTTP、SSE 和文件热同步。[蓝图和造城](docs/WORLD-GENERATOR.md) · [画布、指令和本地接口](docs/VIBE-WORLD-STUDIO.md) · [AI Skill](skills/world-studio/SKILL.md)

## 用 Blender 制作店铺

六个造店脚本使用 Blender 5.3、Python 3.10+、NumPy 和 Pillow，每家店有六张参考图。下面的命令会重新生成随仓提供的咖啡馆 GLB，适合在工作副本中运行。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install numpy pillow
SHOP_PYTHON="$PWD/.venv/bin/python" blender --background --python-exit-code 1 --python tools/shop-craft/build_corner_cafe.py
python3 tools/shop-craft/audit_glb.py public/worlds/assets/shops/mod_corner_cafe.glb
```

`SHOP_FONT` 和 `SHOP_CJK_FONT` 可指定本机字体。后台六机位对拍使用 `tools/shop-craft/capture-shop.mjs`，通过 `CHROME_BIN` 指定 Chrome 可执行文件。代码和九家店铺使用 MIT 许可，角色与动捕另附署名。[LICENSE](LICENSE) · [资产清单](ASSETS.md)
