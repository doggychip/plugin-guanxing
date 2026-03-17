import type { Action, IAgentRuntime, Memory, State, HandlerCallback } from '@elizaos/core';
import { GuanXingService } from '../services/guanxingService';

/**
 * Extract surname + given name from text.
 * Handles: "score the name Zhang Wei", "张 伟", "surname Li given name Na"
 */
function extractName(text: string): { surname: string; givenName: string } | null {
  // "surname X given name Y" or "last name X first name Y"
  const explicit = text.match(/(?:surname|last\s*name|姓)\s*[:：]?\s*(\S+)\s+(?:given\s*name|first\s*name|名)\s*[:：]?\s*(\S+)/i);
  if (explicit) return { surname: explicit[1], givenName: explicit[2] };

  // Chinese name: 2-4 chars where first is surname. Look for a standalone Chinese name.
  const cnMatch = text.match(/([\u4e00-\u9fff]{2,4})/);
  if (cnMatch) {
    const name = cnMatch[1];
    return { surname: name[0], givenName: name.slice(1) };
  }

  // English name: "score Zhang Wei" → assume first token is surname
  const cleaned = text
    .replace(/score|name|rate|analyze|check|姓名|打分/gi, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(p => p.length > 0);
  if (parts.length >= 2) {
    return { surname: parts[0], givenName: parts.slice(1).join(' ') };
  }

  return null;
}

interface NameScoreData {
  totalScore: number;
  breakdown: {
    tianGe: number;
    renGe: number;
    diGe: number;
    waiGe: number;
    zongGe: number;
  };
  wuxingAnalysis: string;
  analysis: string;
}

export const nameScoreAction: Action = {
  name: 'NAME_SCORE',
  description: 'Score and analyze a Chinese name using numerology and five-element theory (姓名打分). Returns Tian/Ren/Di/Wai/Zong grid scores and five-element analysis.',

  similes: [
    'NAME_ANALYSIS', 'NAME_NUMEROLOGY', 'NAME_SCORE',
    'NAME_MEANING', 'SCORE_NAME', 'NAME_RATING',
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

    const name = extractName(text);
    if (!name) {
      const reply = "Please provide a name to score. Example: **张伟** or **surname: Zhang, given name: Wei**.";
      callback?.({ text: reply });
      return;
    }

    try {
      const res = await GuanXingService.callAPI<NameScoreData>('name-score', {
        surname: name.surname,
        givenName: name.givenName,
      }, apiKey);

      const d = res.data!;
      const b = d.breakdown;

      const reply = [
        `**📝 Name Score 姓名打分** — ${name.surname}${name.givenName}`,
        '',
        `**Total Score: ${d.totalScore}/100**`,
        '',
        `| Grid | Score |`,
        `|------|-------|`,
        `| 天格 Tian | ${b.tianGe} |`,
        `| 人格 Ren  | ${b.renGe} |`,
        `| 地格 Di   | ${b.diGe} |`,
        `| 外格 Wai  | ${b.waiGe} |`,
        `| 总格 Zong | ${b.zongGe} |`,
        '',
        `**Five Elements:** ${d.wuxingAnalysis}`,
        '',
        d.analysis,
      ].join('\n');

      callback?.({ text: reply });
      return;
    } catch (err) {
      const reply = `Sorry, I couldn't score the name: ${(err as Error).message}`;
      callback?.({ text: reply });
      return;
    }
  },

  examples: [
    [
      { name: 'user', content: { text: "Score the name 张伟" } },
      { name: 'agent', content: { text: "**📝 Name Score 姓名打分** — 张伟\n\n**Total Score: 85/100**\n\n| Grid | Score |\n|------|-------|\n| 天格 Tian | 12 |..." } },
    ],
  ],
};
