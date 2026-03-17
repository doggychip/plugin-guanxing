import type { Action, IAgentRuntime, Memory, State, HandlerCallback } from '@elizaos/core';
import { GuanXingService } from '../services/guanxingService';

function extractSpaceType(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('office') || lower.includes('办公') || lower.includes('workplace')) return 'office';
  if (lower.includes('shop') || lower.includes('store') || lower.includes('商铺') || lower.includes('店')) return 'shop';
  return 'home';
}

function extractDirection(text: string): string | undefined {
  const directions = [
    'north', 'south', 'east', 'west',
    'northeast', 'northwest', 'southeast', 'southwest',
    '北', '南', '东', '西', '东北', '西北', '东南', '西南',
  ];
  const lower = text.toLowerCase();
  return directions.find(d => lower.includes(d));
}

interface FengshuiData {
  score: number;
  analysis: string;
  suggestions: string[];
  luckyItems: string[];
  avoidItems: string[];
}

export const fengshuiAction: Action = {
  name: 'FENGSHUI_ASSESSMENT',
  description: 'Assess Feng Shui (风水) for a home, office, or shop. Get score, analysis, improvement suggestions, and lucky/unlucky items.',

  similes: [
    'FENGSHUI', 'FENG_SHUI', 'GEOMANCY', 'SPACE_ENERGY',
    'FENGSHUI_TIPS', 'FENGSHUI_ANALYSIS',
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

    const spaceType = extractSpaceType(text);
    const direction = extractDirection(text);

    // Everything after removing command keywords serves as concerns
    const concerns = text
      .replace(/feng\s*shui|风水|assess(ment)?|check|analyze/gi, '')
      .replace(/(home|office|shop|house|apartment)/gi, '')
      .trim() || undefined;

    try {
      const res = await GuanXingService.callAPI<FengshuiData>('fengshui', {
        spaceType,
        ...(direction && { direction }),
        ...(concerns && { concerns }),
      }, apiKey);

      const d = res.data!;

      const reply = [
        `**🏡 Feng Shui Assessment 风水评估** — ${spaceType}`,
        '',
        `**Score:** ${d.score}/100`,
        '',
        d.analysis,
        '',
        `**Suggestions:**`,
        ...d.suggestions.map(s => `• ${s}`),
        '',
        `✅ **Lucky Items:** ${d.luckyItems.join(', ')}`,
        `❌ **Avoid:** ${d.avoidItems.join(', ')}`,
      ].join('\n');

      callback?.({ text: reply });
      return;
    } catch (err) {
      const reply = `Sorry, I couldn't complete the Feng Shui assessment: ${(err as Error).message}`;
      callback?.({ text: reply });
      return;
    }
  },

  examples: [
    [
      { name: 'user', content: { text: "Check the feng shui of my home office facing south" } },
      { name: 'agent', content: { text: "**🏡 Feng Shui Assessment 风水评估** — office\n\n**Score:** 72/100\n\nSouth-facing offices benefit from strong Fire energy..." } },
    ],
  ],
};
