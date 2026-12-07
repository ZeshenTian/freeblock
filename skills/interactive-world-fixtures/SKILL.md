---
name: interactive-world-fixtures
description: Add proximity-triggered fixtures with bilingual labels, light or audio feedback, and observable receipts to Three.js scenes.
---

# 添加可互动物件

1. 在场景中选定物件，面向物件站稳，记录脚下世界坐标和朝向。在清单中注册唯一的节点名与动作名，填写中英文标签。参考 [可运行示例](../../docs/INTERACTIONS.md)。
2. 用同一份清单生成选项、地面环与接近查询。多个动作共用一个点时，由当前状态或用户选择决定动作。
3. 在用户按键或点击后启动音频。灯效按帧时间更新。离开模式隐藏提示，退出场景时恢复材质并释放灯光、振荡器和监听器。
4. 让按键、按钮与演示走同一个动作入口。在真实场景逐项核对距离、语言、开关状态及回执，确认一次触发只产生一条记录。
