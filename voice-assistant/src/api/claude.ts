import Anthropic from '@anthropic-ai/sdk';
import { config, SYSTEM_PROMPT } from '../config';

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: config.anthropicApiKey,
      // в react native нет браузера, но sdk на всякий случай может так решить
      dangerouslyAllowBrowser: true,
      timeout: 60_000,
    });
  }
  return client;
}

export type Turn = { role: 'user' | 'assistant'; content: string };

/**
 * история живёт только в памяти. храним последние N сообщений,
 * и первая обязательно от пользователя (так требует api).
 */
export function trimHistory(history: Turn[], limit = config.historyLimit): Turn[] {
  let trimmed = history.slice(-limit);
  while (trimmed.length && trimmed[0].role !== 'user') trimmed = trimmed.slice(1);
  return trimmed;
}

export async function askClaude(history: Turn[]): Promise<string> {
  const response = await getClient().beta.messages.create({
    model: config.claudeModel,
    max_tokens: config.claudeMaxTokens,
    system: SYSTEM_PROMPT,
    messages: history,
    // болтовня голосом: низкое усилие = быстрее ответ
    output_config: { effort: 'low' },
    // если основная модель откажется отвечать, api сам перезапустит запрос на запасной
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
  });

  if (response.stop_reason === 'refusal') {
    return 'слушай, на это я отвечать не буду. давай о чём-нибудь другом.';
  }

  // в истории храним только текст: блоки размышлений обратно не шлём
  const text = response.content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join(' ')
    .replace(/[*_#`>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return text || 'что-то я задумался и ничего не придумал. повтори, пожалуйста.';
}
