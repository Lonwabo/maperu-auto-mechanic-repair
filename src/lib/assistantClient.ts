import { SERVICES, SITE } from '../data/site';
import {
  QUICK_PROMPTS,
  getKnowledgeReply,
  type AssistantAction,
  type AssistantReply,
} from './assistantKnowledge';

export type { AssistantAction, AssistantReply };
export { QUICK_PROMPTS };

interface RemoteAssistantResponse {
  reply?: string;
  text?: string;
}

/**
 * Queries the MAPERU Service Assistant.
 * Uses optional PUBLIC_AI_ASSISTANT_URL when configured, otherwise falls back
 * gracefully to the static local symptom-matching knowledge base strictly
 * grounded in src/data/site.ts.
 */
export async function askAssistant(message: string): Promise<AssistantReply> {
  const localReply = getKnowledgeReply(message);
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  const endpoint = env?.PUBLIC_AI_ASSISTANT_URL?.trim();

  if (!endpoint || !message.trim()) {
    return localReply;
  }

  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        message: message.trim(),
        businessName: SITE.businessName,
        location: SITE.location.display,
        phones: [SITE.phones.primary.display, SITE.phones.secondary.display],
        services: SERVICES.map((s) => s.name),
      }),
    });

    if (!response.ok) {
      return localReply;
    }

    const payload = (await response.json()) as RemoteAssistantResponse;
    const remoteText = (payload.reply ?? payload.text ?? '').trim();
    if (!remoteText) {
      return localReply;
    }

    return {
      ...localReply,
      text: remoteText,
      source: 'remote',
    };
  } catch {
    return localReply;
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}
