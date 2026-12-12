// Declarative actions only. No executable handlers or external URLs.
export const stories = [
  {
    id: 'token',
    from: 'laundromat_drum',
    to: 'arcade_coin',
    delay: 4,
    action: 'rhythm',
    pending: { en: 'Something is rattling in the washer…', zh: '滚筒里有东西在响……' },
    found: { en: 'A token! Follow the gold ring to Retro Arcade.', zh: '滚筒里掉出一枚游戏币，跟着金圈去街机厅。' },
    lead: { en: 'To the arcade!', zh: '去街机厅，跟我来！' },
    use: { en: '[F] Use token · Tap F when the screens flash', zh: '[F] 投币开局 · 屏幕闪亮时按 F' },
    done: { en: 'Perfect timing! The arcade lights up.', zh: '节拍挑战成功！整排机台为你亮灯。' },
  },
];
