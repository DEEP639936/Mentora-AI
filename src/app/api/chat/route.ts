import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/ai-client';
import { CHAT_SYSTEM_PROMPTS, getLanguageInstruction } from '@/lib/prompts';
import { handleCors, corsJson } from '@/lib/cors';
import { isPythonBackendAvailable, pythonChat, resetPythonBackendCache } from '@/lib/python-backend';

export async function POST(req: NextRequest) {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const body = await req.json();
    const { message, mode = 'default', language = 'en', history = [], image, documentContext } = body;

    if (!message && !image) {
      return corsJson({ error: 'Message or image is required' }, 400);
    }

    // ── Try Python backend (RAG + NLP + DL) first ──
    const pythonAvailable = await isPythonBackendAvailable();
    if (pythonAvailable && !image) {
      try {
        const result = await pythonChat(message, {
          useRag: !!documentContext,
          documentContext,
        });
        console.log('[Chat API] ✅ Used Python backend (RAG + NLP + DL)');
        return corsJson({ response: result.response });
      } catch (pythonError: any) {
        console.warn('[Chat API] Python backend failed, falling back to direct AI:', pythonError.message);
        resetPythonBackendCache(); // Invalidate cache so next request skips Python
      }
    }

    // ── Fallback: Direct AI API call ──
    const systemPrompt = image
      ? 'You are Mentora AI, an intelligent study assistant with vision capabilities. Analyze the provided image carefully and describe what you see. If it contains educational content (diagrams, equations, text, charts), explain them in detail. Help students understand the visual content thoroughly.'
      : (CHAT_SYSTEM_PROMPTS[mode] || CHAT_SYSTEM_PROMPTS.default);
    const langInstruction = getLanguageInstruction(language);

    // Build messages array
    const messages: Array<{ role: 'user' | 'assistant'; content: any }> = [
      ...history.map((m: { role: string; content: string }) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    ];

    // If image is provided, use vision message format
    if (image) {
      messages.push({
        role: 'user' as const,
        content: [
          { type: 'text', text: message || 'What do you see in this image? Explain it in detail for a student.' },
          { type: 'image_url', image_url: { url: image } },
        ],
      });
    } else {
      messages.push({
        role: 'user' as const,
        content: message,
      });
    }

    console.log('[Chat API] Processing request - mode:', mode, 'language:', language, 'hasImage:', !!image);

    const response = await chatCompletion({
      messages,
      system: `${systemPrompt}\n\n${langInstruction}`,
      temperature: mode === 'socratic' ? 0.8 : 0.7,
    });

    console.log('[Chat API] Response generated successfully, length:', response.length);

    return corsJson({ response });
  } catch (error: any) {
    console.error('[Chat API] Error:', error.message);

    const errorMessage = error.message || 'Failed to generate response';
    const statusCode = errorMessage.includes('not available') ? 503 : 500;

    return corsJson({ error: errorMessage }, statusCode);
  }
}

export async function OPTIONS(req: NextRequest) {
  return handleCors(req) || new NextResponse(null, { status: 204 });
}
