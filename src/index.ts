import type { Plugin } from '@elizaos/core';
import { baziAction } from './actions/bazi';
import { fortuneAction } from './actions/fortune';
import { qiuqianAction } from './actions/qiuqian';
import { tarotAction } from './actions/tarot';
import { dreamAction } from './actions/dream';
import { almanacAction } from './actions/almanac';
import { fengshuiAction } from './actions/fengshui';
import { nameScoreAction } from './actions/nameScore';
import { compatibilityAction } from './actions/compatibility';
import { zodiacAction } from './actions/zodiac';
import { GuanXingService } from './services/guanxingService';

export const guanxingPlugin: Plugin = {
  name: '@guanxing/plugin-elizaos',
  description:
    'Chinese metaphysics AI tools — BaZi (八字), Tarot, I-Ching (求签), Feng Shui, fortune telling, dream interpretation, and more. Powered by 观星 GuanXing.',

  actions: [
    baziAction,
    fortuneAction,
    qiuqianAction,
    tarotAction,
    dreamAction,
    almanacAction,
    fengshuiAction,
    nameScoreAction,
    compatibilityAction,
    zodiacAction,
  ],

  services: [GuanXingService],

  init: async (_config: Record<string, string>, runtime) => {
    const apiKey = runtime.getSetting('GUANXING_API_KEY');
    if (!apiKey) {
      console.warn(
        '[guanxing] No GUANXING_API_KEY set. Get one at https://heartai.zeabur.app',
      );
    }
  },
};

// Re-export for convenience
export { GuanXingService } from './services/guanxingService';
export { baziAction } from './actions/bazi';
export { fortuneAction } from './actions/fortune';
export { qiuqianAction } from './actions/qiuqian';
export { tarotAction } from './actions/tarot';
export { dreamAction } from './actions/dream';
export { almanacAction } from './actions/almanac';
export { fengshuiAction } from './actions/fengshui';
export { nameScoreAction } from './actions/nameScore';
export { compatibilityAction } from './actions/compatibility';
export { zodiacAction } from './actions/zodiac';

export default guanxingPlugin;
