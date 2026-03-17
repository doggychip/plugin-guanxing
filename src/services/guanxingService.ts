import { Service, type IAgentRuntime } from '@elizaos/core';

const BASE_URL = 'https://heartai.zeabur.app';

export interface GuanXingResponse<T = Record<string, unknown>> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: {
    skill: string;
    version: string;
    tokensUsed: number;
    latencyMs: number;
    timestamp: string;
  };
}

export class GuanXingService extends Service {
  static serviceType = 'guanxing' as const;

  capabilityDescription = 'Chinese metaphysics API client (观星 GuanXing)';

  async stop(): Promise<void> {
    // No persistent connections to close
  }

  static async start(_runtime: IAgentRuntime): Promise<GuanXingService> {
    return new GuanXingService();
  }

  static async callAPI<T = Record<string, unknown>>(
    endpoint: string,
    body: Record<string, unknown>,
    apiKey: string,
  ): Promise<GuanXingResponse<T>> {
    const res = await fetch(`${BASE_URL}/api/v1/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    const json = (await res.json()) as GuanXingResponse<T>;

    if (!res.ok || !json.success) {
      throw new Error(json.error ?? `GuanXing API error: ${res.status}`);
    }

    return json;
  }
}
