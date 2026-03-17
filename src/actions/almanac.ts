import type { Action, IAgentRuntime, Memory, State, HandlerCallback } from '@elizaos/core';
import { GuanXingService } from '../services/guanxingService';

function extractDate(text: string): string | undefined {
  const match = text.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) {
    const [, y, m, d] = match;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  if (/tomorrow|明天/i.test(text)) {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }
  if (/yesterday|昨天/i.test(text)) {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }
  // "today" or no date → let API default to today
  return undefined;
}

interface JiShiEntry {
  hour: string;
  luck: string;
}

interface AlmanacData {
  lunarDate: string;
  ganzhi: string;
  yi: string[];
  ji: string[];
  chongsha: string;
  jishi: JiShiEntry[];
  summary: string;
}

export const almanacAction: Action = {
  name: 'ALMANAC_LOOKUP',
  description: 'Look up the Chinese almanac / Huang Li (黄历) for a date. Shows lunar date, auspicious/inauspicious activities, hourly fortunes, and daily summary.',

  similes: [
    'ALMANAC', 'HUANGLI', 'CHINESE_CALENDAR', 'AUSPICIOUS_DATE',
    'LUCKY_DAY', 'TONG_SHING',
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
    const date = extractDate(text);

    try {
      const res = await GuanXingService.callAPI<AlmanacData>('almanac', {
        ...(date && { date }),
      }, apiKey);

      const d = res.data!;

      const reply = [
        `**📅 Chinese Almanac 黄历** — ${date ?? 'Today'}`,
        '',
        `**Lunar Date:** ${d.lunarDate}`,
        `**Gan-Zhi:** ${d.ganzhi}`,
        '',
        `✅ **Auspicious (宜):** ${d.yi.join(', ')}`,
        `❌ **Inauspicious (忌):** ${d.ji.join(', ')}`,
        '',
        `**Chong-Sha:** ${d.chongsha}`,
        '',
        d.summary,
      ].join('\n');

      callback?.({ text: reply });
      return;
    } catch (err) {
      const reply = `Sorry, I couldn't look up the almanac: ${(err as Error).message}`;
      callback?.({ text: reply });
      return;
    }
  },

  examples: [
    [
      { name: 'user', content: { text: "Check the Chinese almanac for today" } },
      { name: 'agent', content: { text: "**📅 Chinese Almanac 黄历** — Today\n\n**Lunar Date:** 二月十九\n**Gan-Zhi:** 乙巳年 己卯月 壬申日\n\n✅ **Auspicious (宜):** 开业, 搬家, 签约..." } },
    ],
  ],
};
