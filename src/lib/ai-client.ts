// Mentora AI — Portable AI Client
// ─────────────────────────────────────────────────────────────────────────────
// Supports ANY OpenAI-compatible API:
//   • Nvidia DeepSeek (nvidia://)     → integrate.api.nvidia.com/v1
//   • Groq (groq://)                  → api.groq.com/openai/v1
//   • OpenAI (openai:// or default)   → api.openai.com/v1
//   • Together AI, Azure, any custom  → set OPENAI_BASE_URL directly
//
// MULTIPLE API KEYS: Separate with commas in OPENAI_API_KEY
//
// On space-z.ai platform: the dev.sh script reads /etc/.z-ai-config and
//   exports ZAI_BASE_URL, ZAI_API_KEY, ZAI_CHAT_ID, ZAI_USER_ID, ZAI_TOKEN
//   as environment variables. This client uses those to call the platform API.
// On Vercel/GitHub: uses OPENAI_API_KEY + OPENAI_BASE_URL
// ─────────────────────────────────────────────────────────────────────────────

// ─── Types ───────────────────────────────────────────────────────────────────

interface AIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string | Array<{ type: 'text' | 'image_url'; text?: string; image_url?: { url: string } }>;
}

interface AIRequestOptions {
  messages: AIMessage[];
  temperature?: number;
  maxTokens?: number;
  system?: string;
}

// ─── API Key Rotation ────────────────────────────────────────────────────────

class ApiKeyRotator {
  private keys: string[] = [];
  private currentIndex: number = 0;
  private failedKeys: Map<string, number> = new Map();

  constructor(rawKeys: string) {
    this.keys = rawKeys
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    if (this.keys.length > 1) {
      console.log(`[API Key Rotator] ${this.keys.length} API keys loaded — rotation enabled`);
    } else if (this.keys.length === 1) {
      console.log('[API Key Rotator] 1 API key loaded');
    }
  }

  get count(): number { return this.keys.length; }
  get hasKeys(): boolean { return this.keys.length > 0; }

  getCurrent(): string {
    const now = Date.now();
    for (const [key, retryAfter] of this.failedKeys) {
      if (now >= retryAfter) this.failedKeys.delete(key);
    }
    for (let i = 0; i < this.keys.length; i++) {
      const key = this.keys[this.currentIndex];
      if (!this.failedKeys.has(key)) return key;
      this.currentIndex = (this.currentIndex + 1) % this.keys.length;
    }
    return this.keys[this.currentIndex];
  }

  rotateAndRetry(retryAfterSeconds: number = 60): string {
    const currentKey = this.keys[this.currentIndex];
    this.failedKeys.set(currentKey, Date.now() + retryAfterSeconds * 1000);
    console.warn(`[API Key Rotator] Key #${this.currentIndex + 1} rate-limited, rotating...`);
    this.currentIndex = (this.currentIndex + 1) % this.keys.length;
    return this.getCurrent();
  }

  next(): void {
    if (this.keys.length > 1) {
      this.currentIndex = (this.currentIndex + 1) % this.keys.length;
    }
  }
}

// ─── z-ai Platform Config ────────────────────────────────────────────────────
// The dev.sh script reads /etc/.z-ai-config and exports env vars:
//   ZAI_BASE_URL, ZAI_API_KEY, ZAI_CHAT_ID, ZAI_USER_ID, ZAI_TOKEN

interface ZaiConfig {
  baseUrl: string;
  apiKey: string;
  chatId?: string;
  userId?: string;
  token?: string;
}

function loadZaiConfig(): ZaiConfig | null {
  // ── Priority 1: Read from config file directly ──
  // This is the most reliable method in production (Next.js may not pass
  // env vars from .env to API routes at runtime in all configurations)
  try {
    if (typeof require !== 'undefined') {
      const fsModule = require('fs');
      const configPath = '/etc/.z-ai-config';
      if (fsModule.existsSync(configPath)) {
        const raw = fsModule.readFileSync(configPath, 'utf-8');
        const cfg = JSON.parse(raw);
        if (cfg.baseUrl && cfg.apiKey) {
          return {
            baseUrl: cfg.baseUrl,
            apiKey: cfg.apiKey,
            chatId: cfg.chatId || undefined,
            userId: cfg.userId || undefined,
            token: cfg.token || undefined,
          };
        }
      }
    }
  } catch { /* config file not available */ }

  // ── Priority 2: Read from environment variables ──
  const baseUrl = process.env.ZAI_BASE_URL || '';
  const apiKey = process.env.ZAI_API_KEY || '';

  if (baseUrl && apiKey) {
    return {
      baseUrl,
      apiKey,
      chatId: process.env.ZAI_CHAT_ID || undefined,
      userId: process.env.ZAI_USER_ID || undefined,
      token: process.env.ZAI_TOKEN || undefined,
    };
  }

  return null;
}

// ─── Backend Detection ───────────────────────────────────────────────────────

type AIBackend = 'openai-compatible' | 'zai-platform';

let keyRotator: ApiKeyRotator = new ApiKeyRotator('');
let _backend: AIBackend | null = null;

function getBackend(): AIBackend {
  if (_backend) return _backend;
  _backend = detectBackend();
  return _backend;
}

function detectBackend(): AIBackend {
  const rawKey = process.env.OPENAI_API_KEY || '';

  // First, try the z-ai platform config (most reliable on space-z.ai)
  const zaiCfg = loadZaiConfig();
  if (zaiCfg) {
    console.log(`[AI Client] Using z-ai platform backend → ${zaiCfg.baseUrl} (hasToken: ${!!zaiCfg.token})`);
    return 'zai-platform';
  }

  if (rawKey.trim() !== '') {
    keyRotator = new ApiKeyRotator(rawKey);
    const model = process.env.OPENAI_MODEL || 'deepseek-ai/deepseek-v4-pro';
    const baseUrl = resolveBaseUrl();
    console.log(`[AI Client] Using OpenAI-compatible backend → ${baseUrl} | Model: ${model} | Keys: ${keyRotator.count}`);
    return 'openai-compatible';
  }

  // No config available at all
  console.log('[AI Client] No API key or z-ai config found. Set OPENAI_API_KEY environment variable.');
  keyRotator = new ApiKeyRotator('missing');
  return 'openai-compatible';
}

// ─── Base URL Resolution (OpenAI-compatible only) ────────────────────────────

function resolveBaseUrl(): string {
  const raw = (process.env.OPENAI_BASE_URL || '').trim();

  if (!raw || raw === 'nvidia://') return 'https://integrate.api.nvidia.com/v1';
  if (raw === 'groq://') return 'https://api.groq.com/openai/v1';
  if (raw === 'openai://') return 'https://api.openai.com/v1';
  if (raw.startsWith('nvidia://')) return raw.replace('nvidia://', 'https://integrate.api.nvidia.com/v1');
  if (raw.startsWith('groq://')) return raw.replace('groq://', 'https://api.groq.com/openai/v1');

  return raw || 'https://integrate.api.nvidia.com/v1';
}

// ─── OpenAI-Compatible Backend ───────────────────────────────────────────────

async function openaiCompatibleChatCompletion({ messages, temperature = 0.7, maxTokens = 4096, system }: AIRequestOptions): Promise<string> {
  const model = process.env.OPENAI_MODEL || 'deepseek-ai/deepseek-v4-pro';
  const baseUrl = resolveBaseUrl();

  const apiMessages: Array<{ role: string; content: string | Array<{ type: 'text' | 'image_url'; text?: string; image_url?: { url: string } }> }> = [];
  if (system) apiMessages.push({ role: 'system', content: system });
  for (const msg of messages) apiMessages.push({ role: msg.role, content: msg.content });

  const maxAttempts = keyRotator.count + 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const apiKey = keyRotator.getCurrent();
    console.log(`[AI Client → ${baseUrl}] Model: ${model} | Key #${(keyRotator as any).currentIndex + 1}/${keyRotator.count} | Attempt: ${attempt}`);

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages: apiMessages, temperature, max_tokens: maxTokens }),
      });

      if (response.status === 429) {
        const retryAfter = parseInt(response.headers.get('retry-after') || '60');
        console.warn(`[AI Client] Rate limited (429). Retry-After: ${retryAfter}s`);
        if (keyRotator.count > 1) { keyRotator.rotateAndRetry(retryAfter); continue; }
        await new Promise(resolve => setTimeout(resolve, Math.min(retryAfter * 1000, 10000)));
        continue;
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[AI Client] API error ${response.status}:`, errorText.substring(0, 300));
        throw new Error(`API error (${response.status}): ${errorText.substring(0, 200)}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error('Empty response from AI API');

      keyRotator.next();
      console.log(`[AI Client] Response received, length: ${content.length}`);
      return content;
    } catch (error: any) {
      if (error.message && !error.message.includes('429') && !error.message.includes('rate')) throw error;
      if (attempt < maxAttempts) { keyRotator.rotateAndRetry(60); continue; }
      throw error;
    }
  }

  throw new Error('All API keys exhausted (rate limited). Please wait and try again.');
}

// ─── z-ai Platform Backend ──────────────────────────────────────────────────
// Calls the z-ai platform's OpenAI-compatible API directly with proper auth headers

async function zaiPlatformChatCompletion({ messages, temperature = 0.7, maxTokens = 4096, system }: AIRequestOptions): Promise<string> {
  const cfg = loadZaiConfig();
  if (!cfg) throw new Error('z-ai platform config not available');

  const url = `${cfg.baseUrl}/chat/completions`;

  // Build the same headers that the z-ai SDK uses
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${cfg.apiKey}`,
    'X-Z-AI-From': 'Z',
  };
  if (cfg.chatId) headers['X-Chat-Id'] = cfg.chatId;
  if (cfg.userId) headers['X-User-Id'] = cfg.userId;
  if (cfg.token) headers['X-Token'] = cfg.token;

  // Build messages array — flatten multimodal content to plain text
  const apiMessages: Array<{ role: string; content: string }> = [];
  if (system) apiMessages.push({ role: 'system', content: system });
  for (const msg of messages) {
    const content = typeof msg.content === 'string'
      ? msg.content
      : msg.content.map(c => c.text || '').join(' ');
    apiMessages.push({ role: msg.role, content });
  }

  console.log(`[AI Client → z-ai Platform] ${url} | Messages: ${apiMessages.length} | HasToken: ${!!cfg.token} | TokenLen: ${cfg.token?.length || 0}`);

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      messages: apiMessages,
      temperature,
      max_tokens: maxTokens,
      thinking: { type: 'disabled' },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[AI Client → z-ai Platform] API error ${response.status}:`, errorText.substring(0, 300));
    throw new Error(`z-ai Platform API error (${response.status}): ${errorText.substring(0, 200)}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty response from z-ai Platform API');

  console.log(`[AI Client → z-ai Platform] Response received, length: ${content.length}`);
  return content;
}

// ─── Unified Export ──────────────────────────────────────────────────────────

export async function chatCompletion(options: AIRequestOptions): Promise<string> {
  const backend = getBackend();
  if (backend === 'zai-platform') {
    return zaiPlatformChatCompletion(options);
  }
  return openaiCompatibleChatCompletion(options);
}

export function getAIBackend(): { name: string; isAvailable: boolean; keyCount?: number } {
  const backend = getBackend();
  if (backend === 'zai-platform') {
    const cfg = loadZaiConfig();
    return { name: `z-ai Platform (${cfg?.baseUrl || 'unknown'})`, isAvailable: true };
  }
  const baseUrl = resolveBaseUrl();
  const model = process.env.OPENAI_MODEL || 'deepseek-ai/deepseek-v4-pro';
  return { name: `OpenAI-compatible (${baseUrl}, model: ${model})`, isAvailable: true, keyCount: keyRotator.count };
}
