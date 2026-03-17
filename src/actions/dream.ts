import type { Action, IAgentRuntime, Memory, State, HandlerCallback } from '@elizaos/core';
import { GuanXingService } from '../services/guanxingService';

function extractMood(text: string): string | undefined {
  const moods = ['scared', 'happy', 'sad', 'confused', 'anxious', 'peaceful', 'excited',
    '害怕', '开心', '难过', '困惑', '焦虑', '平静'];
  const lower = text.toLowerCase();
  return moods.find(m => lower.includes(m));
}

interface DreamData {
  symbols: string[];
  interpretation: string;
  psychAnalysis: string;
  advice: string;
}

export const dreamAction: Action = {
  name: 'DREAM_INTERPRET',
  description: 'Interpret a dream using Chinese dream analysis (周公解梦) combined with modern psychology. Describe your dream and receive symbol analysis, interpretation, and advice.',

  similes: [
    'DREAM_ANALYSIS', 'DREAM_MEANING', 'INTERPRET_DREAM',
    'DREAM_DICTIONARY', 'DREAM_READING',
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

    const dream = text
      .replace(/^(interpret|analyze|what does)\s+(my\s+)?dream\s*(mean|about)?:?\s*/i, '')
      .replace(/^(解梦|梦见)\s*/i, '')
      .trim();

    if (dream.length < 5) {
      const reply = "Please describe your dream in more detail so I can interpret it.";
      callback?.({ text: reply });
      return;
    }

    const mood = extractMood(text);

    try {
      const res = await GuanXingService.callAPI<DreamData>('dream', {
        dream,
        ...(mood && { mood }),
      }, apiKey);

      const d = res.data!;

      const reply = [
        `**🌙 Dream Interpretation 周公解梦**`,
        '',
        `**Symbols:** ${d.symbols.join(', ')}`,
        '',
        `**Interpretation:** ${d.interpretation}`,
        '',
        `**Psychological Insight:** ${d.psychAnalysis}`,
        '',
        `💡 ${d.advice}`,
      ].join('\n');

      callback?.({ text: reply });
      return;
    } catch (err) {
      const reply = `Sorry, I couldn't interpret the dream: ${(err as Error).message}`;
      callback?.({ text: reply });
      return;
    }
  },

  examples: [
    [
      { name: 'user', content: { text: "Interpret my dream: I was flying over a vast ocean and saw a golden dragon" } },
      { name: 'agent', content: { text: "**🌙 Dream Interpretation 周公解梦**\n\n**Symbols:** flying, ocean, golden dragon\n\n**Interpretation:** Flying over water represents emotional freedom..." } },
    ],
  ],
};
