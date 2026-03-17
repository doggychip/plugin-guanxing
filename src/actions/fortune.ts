import type { Action, IAgentRuntime, Memory, State, HandlerCallback } from '@elizaos/core';
import { GuanXingService } from '../services/guanxingService';

const ZODIAC_MAP: Record<string, string> = {
  // English -> Chinese
  aries: '白羊座', taurus: '金牛座', gemini: '双子座', cancer: '巨蟹座',
  leo: '狮子座', virgo: '处女座', libra: '天秤座', scorpio: '天蝎座',
  sagittarius: '射手座', capricorn: '摩羯座', aquarius: '水瓶座', pisces: '双鱼座',
  // Chinese names pass through
  白羊座: '白羊座', 金牛座: '金牛座', 双子座: '双子座', 巨蟹座: '巨蟹座',
  狮子座: '狮子座', 处女座: '处女座', 天秤座: '天秤座', 天蝎座: '天蝎座',
  射手座: '射手座', 摩羯座: '摩羯座', 水瓶座: '水瓶座', 双鱼座: '双鱼座',
};

function extractZodiac(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [key, val] of Object.entries(ZODIAC_MAP)) {
    if (lower.includes(key.toLowerCase())) return val;
  }
  return null;
}

function stars(n: number): string {
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

interface FortuneData {
  overall: number;
  career: number;
  love: number;
  wealth: number;
  health: number;
  advice: string;
  luckyColor: string;
  luckyNumber: number;
  keywords: string[];
}

export const fortuneAction: Action = {
  name: 'DAILY_FORTUNE',
  description: 'Get today\'s fortune and luck forecast by zodiac sign (每日运势). Covers career, love, wealth, and health with lucky color/number.',

  similes: [
    'DAILY_LUCK', 'HOROSCOPE', 'TODAY_FORTUNE', 'LUCK_FORECAST',
    'FORTUNE_TODAY', 'DAILY_HOROSCOPE',
  ],

  validate: async (runtime: IAgentRuntime) => {
    return !!runtime.getSetting('GUANXING_API_KEY');
  },

  handler: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state?: State,
    _options?: Record<string, unknown>,
    callback?: HandlerCallback,
  ) => {
    const apiKey = String(runtime.getSetting('GUANXING_API_KEY'));
    const text = typeof message.content === 'string' ? message.content : message.content.text ?? '';

    const zodiac = extractZodiac(text);
    if (!zodiac) {
      const reply = "Which zodiac sign should I check? Please mention a sign like **Aries**, **Leo**, or **天秤座**.";
      callback?.({ text: reply });
      return;
    }

    try {
      const res = await GuanXingService.callAPI<FortuneData>('fortune', { zodiac }, apiKey);
      const d = res.data!;

      const reply = [
        `**${zodiac} — Today's Fortune 每日运势**`,
        '',
        `Overall: ${stars(d.overall)}`,
        `Career:  ${stars(d.career)}`,
        `Love:    ${stars(d.love)}`,
        `Wealth:  ${stars(d.wealth)}`,
        `Health:  ${stars(d.health)}`,
        '',
        `🎨 Lucky Color: ${d.luckyColor}`,
        `🔢 Lucky Number: ${d.luckyNumber}`,
        `🏷️ Keywords: ${d.keywords.join(', ')}`,
        '',
        `💡 ${d.advice}`,
      ].join('\n');

      callback?.({ text: reply });
      return;
    } catch (err) {
      const reply = `Sorry, I couldn't fetch the fortune: ${(err as Error).message}`;
      callback?.({ text: reply });
      return;
    }
  },

  examples: [
    [
      { name: 'user', content: { text: "What's my daily fortune? I'm a Leo." } },
      { name: 'agent', content: { text: "**狮子座 — Today's Fortune 每日运势**\n\nOverall: ★★★★☆\nCareer:  ★★★★★\n..." } },
    ],
  ],
};
