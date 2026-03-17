import type { Action, IAgentRuntime, Memory, State, HandlerCallback } from '@elizaos/core';
import { GuanXingService } from '../services/guanxingService';

/**
 * Extract a date string (YYYY-MM-DD) from text.
 * Matches patterns like: 1990-06-15, 1990/06/15, June 15 1990, 15 June 1990
 */
function extractDate(text: string): string | null {
  // ISO-style: 1990-06-15 or 1990/06/15
  const isoMatch = text.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // English month names
  const months: Record<string, string> = {
    january: '01', february: '02', march: '03', april: '04',
    may: '05', june: '06', july: '07', august: '08',
    september: '09', october: '10', november: '11', december: '12',
    jan: '01', feb: '02', mar: '03', apr: '04',
    jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
  };
  const monthPattern = Object.keys(months).join('|');

  // "June 15, 1990" or "June 15 1990"
  const mdyMatch = text.match(new RegExp(`(${monthPattern})\\s+(\\d{1,2}),?\\s+(\\d{4})`, 'i'));
  if (mdyMatch) {
    const m = months[mdyMatch[1].toLowerCase()];
    return `${mdyMatch[3]}-${m}-${mdyMatch[2].padStart(2, '0')}`;
  }

  // "15 June 1990"
  const dmyMatch = text.match(new RegExp(`(\\d{1,2})\\s+(${monthPattern}),?\\s+(\\d{4})`, 'i'));
  if (dmyMatch) {
    const m = months[dmyMatch[2].toLowerCase()];
    return `${dmyMatch[3]}-${m}-${dmyMatch[1].padStart(2, '0')}`;
  }

  return null;
}

/** Extract birth hour (0-23) from text. */
function extractHour(text: string): number | undefined {
  // "at 2pm", "at 14:00", "2 pm", "14时"
  const pmMatch = text.match(/(\d{1,2})\s*pm/i);
  if (pmMatch) {
    const h = parseInt(pmMatch[1], 10);
    return h === 12 ? 12 : h + 12;
  }
  const amMatch = text.match(/(\d{1,2})\s*am/i);
  if (amMatch) {
    const h = parseInt(amMatch[1], 10);
    return h === 12 ? 0 : h;
  }
  const timeMatch = text.match(/(\d{1,2}):(\d{2})/);
  if (timeMatch) return parseInt(timeMatch[1], 10);

  const cnMatch = text.match(/(\d{1,2})\s*[时点]/);
  if (cnMatch) return parseInt(cnMatch[1], 10);

  return undefined;
}

interface BaZiData {
  bazi: string;
  wuxing: Record<string, number>;
  dayMaster: string;
  analysis: string;
}

export const baziAction: Action = {
  name: 'BAZI_ANALYSIS',
  description: 'Analyze Chinese Four Pillars of Destiny (BaZi/八字) based on birth date and time. Returns heavenly stems, earthly branches, five elements balance, and life analysis.',

  similes: [
    'BAZI', 'FOUR_PILLARS', 'EIGHT_CHARACTERS', 'CHINESE_ASTROLOGY',
    'BIRTH_CHART', 'BAZI_READING', 'FOUR_PILLARS_OF_DESTINY',
  ],

  validate: async (runtime: IAgentRuntime, _message: Memory, _state?: State) => {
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

    const birthDate = extractDate(text);
    if (!birthDate) {
      const reply = "I need a birth date to perform BaZi analysis. Please provide a date like: **1990-06-15** or **June 15, 1990**.";
      callback?.({ text: reply });
      return;
    }

    const birthHour = extractHour(text);

    try {
      const res = await GuanXingService.callAPI<BaZiData>('bazi', {
        birthDate,
        ...(birthHour !== undefined && { birthHour }),
      }, apiKey);

      const d = res.data!;
      const wuxing = Object.entries(d.wuxing).map(([k, v]) => `${k}: ${v}`).join(' | ');

      const reply = [
        `**八字 BaZi Analysis** for ${birthDate}${birthHour !== undefined ? ` at ${birthHour}:00` : ''}`,
        '',
        `**Four Pillars:** ${d.bazi}`,
        `**Day Master (日主):** ${d.dayMaster}`,
        `**Five Elements (五行):** ${wuxing}`,
        '',
        d.analysis,
      ].join('\n');

      callback?.({ text: reply });
      return;
    } catch (err) {
      const reply = `Sorry, I couldn't complete the BaZi analysis: ${(err as Error).message}`;
      callback?.({ text: reply });
      return;
    }
  },

  examples: [
    [
      { name: 'user', content: { text: "Can you do a BaZi reading for someone born on 1990-06-15 at 2pm?" } },
      { name: 'agent', content: { text: "**八字 BaZi Analysis** for 1990-06-15 at 14:00\n\n**Four Pillars:** 庚午 壬午 丁巳 丁未\n**Day Master (日主):** 丁火\n**Five Elements (五行):** 金: 1 | 木: 0 | 水: 1 | 火: 4 | 土: 2\n\nYour chart shows strong Fire energy..." } },
    ],
    [
      { name: 'user', content: { text: "What are my eight characters? I was born March 3, 1985" } },
      { name: 'agent', content: { text: "**八字 BaZi Analysis** for 1985-03-03\n\n**Four Pillars:** 乙丑 戊寅 辛亥 ..." } },
    ],
  ],
};
