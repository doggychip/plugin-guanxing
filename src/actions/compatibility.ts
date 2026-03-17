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

function findZodiacs(text: string): string[] {
  const found: string[] = [];
  const lower = text.toLowerCase();
  for (const [key, val] of Object.entries(ZODIAC_MAP)) {
    if (lower.includes(key.toLowerCase()) && !found.includes(val)) {
      found.push(val);
    }
  }
  return found;
}

function extractDates(text: string): string[] {
  const matches = [...text.matchAll(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/g)];
  return matches.map(m => `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`);
}

interface CompatibilityData {
  score: number;
  dimensions: {
    love: number;
    career: number;
    friendship: number;
  };
  analysis: string;
  advice: string;
}

export const compatibilityAction: Action = {
  name: 'COMPATIBILITY_CHECK',
  description: 'Check compatibility between two people using zodiac signs and/or birth dates (缘分配对). Returns love, career, and friendship compatibility scores.',

  similes: [
    'COMPATIBILITY', 'MATCH', 'LOVE_MATCH', 'RELATIONSHIP_CHECK',
    'COUPLE_MATCH', 'ZODIAC_COMPATIBILITY',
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

    const zodiacs = findZodiacs(text);
    const dates = extractDates(text);

    if (zodiacs.length < 2 && dates.length < 2) {
      const reply = "I need two zodiac signs or birth dates to check compatibility. Example: **Leo and Pisces** or **1990-06-15 and 1992-03-20**.";
      callback?.({ text: reply });
      return;
    }

    const person1: Record<string, string> = { zodiac: zodiacs[0] ?? '' };
    const person2: Record<string, string> = { zodiac: zodiacs[1] ?? zodiacs[0] ?? '' };
    if (dates[0]) person1.birthDate = dates[0];
    if (dates[1]) person2.birthDate = dates[1];

    try {
      const res = await GuanXingService.callAPI<CompatibilityData>('compatibility', {
        person1,
        person2,
      }, apiKey);

      const d = res.data!;
      const dim = d.dimensions;

      function bar(value: number): string {
        const filled = Math.round(value / 10);
        return '█'.repeat(filled) + '░'.repeat(10 - filled) + ` ${value}%`;
      }

      const reply = [
        `**💕 Compatibility Check 缘分配对**`,
        `${zodiacs[0] || dates[0]} × ${zodiacs[1] || dates[1]}`,
        '',
        `**Overall Score: ${d.score}/100**`,
        '',
        `Love:       ${bar(dim.love)}`,
        `Career:     ${bar(dim.career)}`,
        `Friendship: ${bar(dim.friendship)}`,
        '',
        d.analysis,
        '',
        `💡 ${d.advice}`,
      ].join('\n');

      callback?.({ text: reply });
      return;
    } catch (err) {
      const reply = `Sorry, I couldn't check compatibility: ${(err as Error).message}`;
      callback?.({ text: reply });
      return;
    }
  },

  examples: [
    [
      { name: 'user', content: { text: "Check compatibility between Leo and Pisces" } },
      { name: 'agent', content: { text: "**💕 Compatibility Check 缘分配对**\n狮子座 × 双鱼座\n\n**Overall Score: 68/100**\n\nLove:       ██████████░░ 75%..." } },
    ],
  ],
};
