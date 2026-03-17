import type { Action, IAgentRuntime, Memory, State, HandlerCallback } from '@elizaos/core';
import { GuanXingService } from '../services/guanxingService';

function extractSpread(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('celtic') || lower.includes('凯尔特')) return 'celtic_cross';
  if (lower.includes('three') || lower.includes('3') || lower.includes('三张') || lower.includes('past present future')) return 'three';
  return 'single';
}

interface TarotCard {
  name: string;
  reversed: boolean;
  meaning: string;
}

interface TarotData {
  cards: TarotCard[];
  spread: string;
  interpretation: string;
  advice: string;
}

export const tarotAction: Action = {
  name: 'TAROT_READING',
  description: 'Perform a tarot card reading (塔罗占卜). Supports single card, three-card (past/present/future), and Celtic Cross spreads.',

  similes: [
    'TAROT', 'TAROT_CARD', 'CARD_READING', 'DRAW_TAROT',
    'TAROT_SPREAD', 'PULL_A_CARD',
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

    const question = text
      .replace(/^(do\s+a\s+)?tarot\s+(reading|spread|card)/i, '')
      .replace(/^(塔罗|占卜)\s*/i, '')
      .trim() || 'General guidance';

    const spread = extractSpread(text);

    try {
      const res = await GuanXingService.callAPI<TarotData>('tarot', { question, spread }, apiKey);
      const d = res.data!;

      const cardLines = d.cards.map((c, i) => {
        const pos = d.cards.length > 1 ? `**Card ${i + 1}:** ` : '';
        const rev = c.reversed ? ' (Reversed)' : '';
        return `${pos}${c.name}${rev} — ${c.meaning}`;
      });

      const reply = [
        `**🃏 Tarot Reading — ${d.spread}**`,
        '',
        ...cardLines,
        '',
        `**Reading:** ${d.interpretation}`,
        '',
        `💡 ${d.advice}`,
      ].join('\n');

      callback?.({ text: reply });
      return;
    } catch (err) {
      const reply = `Sorry, I couldn't complete the tarot reading: ${(err as Error).message}`;
      callback?.({ text: reply });
      return;
    }
  },

  examples: [
    [
      { name: 'user', content: { text: "Do a three-card tarot reading about my career" } },
      { name: 'agent', content: { text: "**🃏 Tarot Reading — Past / Present / Future**\n\n**Card 1:** The Tower (Reversed) — Past upheaval is settling...\n**Card 2:** The Star — Current hope and inspiration...\n**Card 3:** The World — Completion and fulfillment ahead..." } },
    ],
  ],
};
