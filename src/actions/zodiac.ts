import type { Action, IAgentRuntime, Memory, State, HandlerCallback } from '@elizaos/core';
import { GuanXingService } from '../services/guanxingService';

const ZODIAC_MAP: Record<string, string> = {
  aries: '白羊座', taurus: '金牛座', gemini: '双子座', cancer: '巨蟹座',
  leo: '狮子座', virgo: '处女座', libra: '天秤座', scorpio: '天蝎座',
  sagittarius: '射手座', capricorn: '摩羯座', aquarius: '水瓶座', pisces: '双鱼座',
  白羊座: '白羊座', 金牛座: '金牛座', 双子座: '双子座', 巨蟹座: '巨蟹座',
  狮子座: '狮子座', 处女座: '处女座', 天秤座: '天秤座', 天蝎座: '天蝎座',
  射手座: '射手座', 摩羯座: '摩羯座', 水瓶座: '水瓶座', 双鱼座: '双鱼座',
};

const ASPECTS = ['personality', 'love', 'career', 'compatibility'];

function extractZodiac(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [key, val] of Object.entries(ZODIAC_MAP)) {
    if (lower.includes(key.toLowerCase())) return val;
  }
  return null;
}

function extractAspect(text: string): string | undefined {
  const lower = text.toLowerCase();
  return ASPECTS.find(a => lower.includes(a));
}

interface ZodiacData {
  analysis: string;
  traits: string[];
  element: string;
  rulingPlanet: string;
  compatibility: string[];
}

export const zodiacAction: Action = {
  name: 'ZODIAC_READING',
  description: 'Get a detailed zodiac sign reading (星座解读). Covers personality, love, career, and compatibility aspects with traits, element, and ruling planet.',

  similes: [
    'ZODIAC', 'STAR_SIGN', 'ZODIAC_READING', 'ZODIAC_ANALYSIS',
    'ASTROLOGY', 'SIGN_READING',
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
      const reply = "Which zodiac sign should I analyze? Please mention a sign like **Aries**, **Scorpio**, or **天蝎座**.";
      callback?.({ text: reply });
      return;
    }

    const aspect = extractAspect(text);

    try {
      const res = await GuanXingService.callAPI<ZodiacData>('zodiac', {
        zodiac,
        ...(aspect && { aspect }),
      }, apiKey);

      const d = res.data!;

      const reply = [
        `**⭐ ${zodiac} Zodiac Reading 星座解读**${aspect ? ` — ${aspect}` : ''}`,
        '',
        `**Element:** ${d.element}`,
        `**Ruling Planet:** ${d.rulingPlanet}`,
        `**Key Traits:** ${d.traits.join(', ')}`,
        `**Best Match:** ${d.compatibility.join(', ')}`,
        '',
        d.analysis,
      ].join('\n');

      callback?.({ text: reply });
      return;
    } catch (err) {
      const reply = `Sorry, I couldn't complete the zodiac reading: ${(err as Error).message}`;
      callback?.({ text: reply });
      return;
    }
  },

  examples: [
    [
      { name: 'user', content: { text: "Tell me about Scorpio's personality" } },
      { name: 'agent', content: { text: "**⭐ 天蝎座 Zodiac Reading 星座解读** — personality\n\n**Element:** Water\n**Ruling Planet:** Pluto\n**Key Traits:** Passionate, Determined, Mysterious..." } },
    ],
  ],
};
