---
name: soul-studio
description: 在 FreeBlock 中从人物经历制作可分享的市民角色卡，验证对话知识和街区行为。
---

1. 先写一件人物亲历的事、一种可听出来的口吻和一句能让对方接话的开场。以 docs/drops/day11.json 为起点，也可从工作台新建。不要把真人隐私或密钥写进卡。
2. 保留 CC V3 的 spec、spec_version 和 data。五个 gtaPersonality 字段 temper、bravery、curiosity、friendliness、orderliness 均为 0–100。用一对只差一项的卡验证人物动机。造型仅选 creator、student、guard、clerk。
3. 公开资料放 character_book.entries，每条含 keys、content 和 enabled。用关键词命中一次，再点新对话换一个无关问题，展开最终消息检查。私人事实只写本机私人记忆，发送时也会进入模型上下文。
4. 进入街区，在同一种子同一地点按 Q，观察手势和第一次实际互动。换卡前用改人设返回。别按名字或店名指定行为。
5. 用分享卡片导出，在空白浏览器导入并重做步骤 3 和 4。检查分享文件不含 ciw/memory、history 和私有扩展。私备只给本人。
