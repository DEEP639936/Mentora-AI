import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/ai-client';
import { MINDMAP_PROMPT, getLanguageInstruction } from '@/lib/prompts';
import { handleCors, corsJson } from '@/lib/cors';
import { isPythonBackendAvailable, pythonMindmap, resetPythonBackendCache } from '@/lib/python-backend';

export async function OPTIONS(req: NextRequest) {
  return handleCors(req) || new NextResponse(null, { status: 204 });
}

export async function POST(req: NextRequest) {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const body = await req.json();
    const { topic, sourceText = '', language = 'en' } = body;

    if (!topic || typeof topic !== 'string') {
      return corsJson({ error: 'Topic is required' }, 400);
    }

    // ── Try Python backend (NLP concept extraction + DL clustering) first ──
    const pythonAvailable = await isPythonBackendAvailable();
    if (pythonAvailable && sourceText.trim()) {
      try {
        const result = await pythonMindmap(sourceText, {
          maxNodes: 15,
        });
        console.log('[MindMap API] ✅ Used Python backend (NLP concepts + DL clustering)');
        // Transform Python backend format to frontend format
        const mindMapData = {
          root: result.mindmap.topic,
          children: (result.mindmap.children || []).map((child) => ({
            label: child.topic,
            children: (child.children || []).map((sub) => ({
              label: sub.topic,
              children: (sub.children || []).map((leaf) => ({
                label: leaf.topic,
                children: [],
              })),
            })),
          })),
        };
        return corsJson(mindMapData);
      } catch (pythonError: any) {
        console.warn('[MindMap API] Python backend failed, falling back to direct AI:', pythonError.message);
        resetPythonBackendCache();
      }
    }

    // ── Fallback: Direct AI API call ──
    const langInstruction = getLanguageInstruction(language);
    const sourceInstruction = sourceText.trim()
      ? `\n\nBase the mind map on this source material:\n${sourceText}`
      : '';

    const response = await chatCompletion({
      messages: [{ role: 'user', content: `Create a mind map for the topic: ${topic}${sourceInstruction}` }],
      system: `${MINDMAP_PROMPT}\n\n${langInstruction}`,
      temperature: 0.6,
      maxTokens: 4096,
    });

    let mindMapData;
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        mindMapData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found');
      }
    } catch {
      mindMapData = {
        root: topic,
        children: [
          { label: 'Overview', children: [{ label: 'Definition', children: [] }, { label: 'Key Concepts', children: [] }] },
          { label: 'Applications', children: [{ label: 'Real-world uses', children: [] }] },
          { label: 'Related Topics', children: [] },
        ],
      };
    }

    return corsJson(mindMapData);
  } catch (error: any) {
    console.error('MindMap API error:', error.message);
    return corsJson({ error: 'Failed to generate mind map' }, 500);
  }
}
