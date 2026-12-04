/** OpenAI 兼容 LLM 客户端：无 key 时直接判定不可用，绝不虚标实时（Task 5） */

export interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface LlmMessage {
  role: "system" | "user";
  content: string;
}

const DEFAULT_TIMEOUT_MS = 60000;

export function readLlmConfig(): LlmConfig | null {
  const apiKey = process.env.LLM_API_KEY?.trim();
  if (!apiKey) return null;
  const baseUrl = (process.env.LLM_BASE_URL?.trim() || "https://api.deepseek.com")
    .replace(/\/+$/, "");
  const model = process.env.LLM_MODEL?.trim() || "deepseek-chat";
  return { baseUrl, apiKey, model };
}

export function isLlmConfigured(): boolean {
  return readLlmConfig() !== null;
}

/** 日志只打结构信息，禁止输出 key 或完整 prompt。 */
function log(level: "info" | "warn", message: string) {
  const line = `[过海关][llm] ${message}`;
  if (level === "warn") console.warn(line);
  else console.info(line);
}

export async function llmChat(
  messages: LlmMessage[],
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<string | null> {
  const config = readLlmConfig();
  if (!config) {
    log("info", "未配置 LLM_API_KEY，跳过实时分析");
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: 0.3,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorPayload = await response.json().catch(() => null) as {
        error?: { code?: unknown; type?: unknown };
      } | null;
      const code = typeof errorPayload?.error?.code === "string"
        ? errorPayload.error.code
        : "unknown";
      const type = typeof errorPayload?.error?.type === "string"
        ? errorPayload.error.type
        : "unknown";
      log(
        "warn",
        `上游返回 ${response.status} model=${config.model} endpoint=${config.baseUrl} code=${code} type=${type}，降级`,
      );
      return null;
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload.choices?.[0]?.message?.content?.trim();
    if (!content) {
      log("warn", "上游响应为空，降级");
      return null;
    }
    log("info", `实时分析完成，model=${config.model}`);
    return content;
  } catch (error) {
    const reason = error instanceof Error ? error.name : "unknown";
    log("warn", `调用失败（${reason}），降级`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
