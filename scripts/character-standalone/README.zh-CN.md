# Character Studio · 捏人工作台

[打开在线编辑器](https://zeshentian.github.io/character-studio/) · [English](README.md) · [FreeBlock 主仓](https://github.com/ZeshenTian/freeblock)

[![工作台实机画面](docs/media/character-editor.jpg)](https://zeshentian.github.io/character-studio/)

从四位预设角色里选一位，用 50 个滑杆调整五官、肤质与身材，换发型、搭衣服、染色。打开「角色卡」写下身份、性格和行动目标。编辑全程在浏览器内完成，无需账号或 API 密钥。

- 拖动画面旋转，滚轮或双指缩放，按住 Shift 拖动可上下移动。选择「体型 → 换训练服」检查轮廓，按住对比看修改前的比例和配色。
- 用相机保存高清 PNG。想继续编辑，请导出 V3 JSON 角色卡，之后用「导入角色卡」打开。草稿保存在当前浏览器，同一域名下的两个版本共享草稿。
- 导入上限 1 MiB。旧版玛尔塔服装会匹配到近似款式。重新导出只保留编辑器支持的资料和外观，聊天记录、世界书、系统提示等不会写回，请保留原文件。

## 本地开发

使用 Node.js 22.13 或更新版本和支持 WebGL 2 的浏览器。

```sh
npm ci
npm run dev
```

打开终端显示的本机地址。用 `npm test` 验证塑形和角色卡，用 `npm run build` 生成可部署到静态站点子目录的 `site/`。

在 [presets.js](src/character/presets.js) 里修改预设，在 [cards.js](src/character/cards.js) 里查看角色卡读写和 `freeblock/character-studio` 扩展。代码使用 [MIT 许可](LICENSE)，模型、字体与其他素材见[署名清单](ASSETS.md)。
