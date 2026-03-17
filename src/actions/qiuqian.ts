import type { Action, IAgentRuntime, Memory, State, HandlerCallback } from '@elizaos/core';
import { GuanXingService } from '../services/guanxingService';

function extractType(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('guandi') || lower.includes('关帝') || lower.includes('关公')) return 'guandi';
  return 'guanyin';
}

interface QiuqianData {
  qianNumber: number;
  qianTitle: string;
  qianType: string;
  poem: string;
  interpretation: string;
}

export const qiuqianAction: Action = {
  name: 'QIUQIAN',
  description: 'Draw a divine fortune stick (求签) from Guanyin or Guandi temple. Ask a question and receive a numbered lot with poem and interpretation.',

  similes: [
    'FORTUNE_STICK', 'DIVINE_LOT', 'TEMPLE_FORTUNE', 'DRAW_LOT',
    'KAUCIM', 'CHI_CHI_STICKS', 'ORACLE_STICKS',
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

    // The user's message IS the question; strip leading command words
    const question = text
      .replace(/^(draw|pull|get)\s+(a\s+)?(fortune\s+stick|lot|qiuqian|签)/i, '')
      .replace(/^(求签|抽签|问签)\s*/i, '')
      .trim() || 'General guidance for my path ahead';

    const type = extractType(text);

    try {
      const res = await GuanXingService.callAPI<QiuqianData>('qiuqian', { question, type }, apiKey);
      const d = res.data!;

      const reply = [
        `**🏮 Fortune Stick #${d.qianNumber} — ${d.qianTitle}**`,
        `Grade: **${d.qianType}**`,
        '',
        `> ${d.poem.replace(/\n/g, '\n> ')}`,
        '',
        `**Interpretation:** ${d.interpretation}`,
      ].join('\n');

      callback?.({ text: reply });
      return;
    } catch (err) {
      const reply = `Sorry, I couldn't draw a fortune stick: ${(err as Error).message}`;
      callback?.({ text: reply });
      return;
    }
  },

  examples: [
    [
      { name: 'user', content: { text: "Draw a fortune stick — should I change jobs this year?" } },
      { name: 'agent', content: { text: "**🏮 Fortune Stick #42 — 旧燕衔泥**\nGrade: **中上**\n\n> 旧燕重来返故巢...\n\n**Interpretation:** This lot suggests returning to familiar ground..." } },
    ],
  ],
};
