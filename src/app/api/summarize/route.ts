import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/ai-client';
import { SUMMARIZE_PROMPT, getLanguageInstruction } from '@/lib/prompts';
import { countWords } from '@/lib/utils';
import { handleCors, corsJson } from '@/lib/cors';
import { isPythonBackendAvailable, pythonSummarize, resetPythonBackendCache } from '@/lib/python-backend';

export async function OPTIONS(req: NextRequest) {
  return handleCors(req) || new NextResponse(null, { status: 204 });
}

// ── File Extraction Endpoint (PUT) ──────────────────────────────────────────
// Extracts text from PDF or DOCX files on the server side
// because pdf-parse and mammoth are Node.js-only libraries
export async function PUT(req: NextRequest) {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const body = await req.json();
    const { action, fileType, fileData, fileName } = body;

    if (action !== 'extract-file') {
      return corsJson({ error: 'Unknown action' }, 400);
    }

    if (!fileData || !fileType) {
      return corsJson({ error: 'fileData and fileType are required' }, 400);
    }

    // Decode base64 → Buffer
    const buffer = Buffer.from(fileData, 'base64');
    let extractedText = '';

    if (fileType === 'pdf') {
      const pdfParse = require('pdf-parse');
      const pdfResult = await pdfParse(buffer);
      extractedText = pdfResult.text || '';
    } else if (fileType === 'docx' || fileType === 'doc') {
      const mammoth = require('mammoth');
      const docxResult = await mammoth.extractRawText({ buffer });
      extractedText = docxResult.value || '';
    } else {
      return corsJson({ error: `Unsupported file type for server extraction: ${fileType}` }, 400);
    }

    if (!extractedText.trim()) {
      return corsJson({ error: 'No text could be extracted from this file. It may be image-based or empty.' }, 400);
    }

    console.log(`[Summarize API] Extracted ${extractedText.length} chars from ${fileName || fileType}`);

    return corsJson({
      text: extractedText,
      charCount: extractedText.length,
      wordCount: countWords(extractedText),
    });
  } catch (error: any) {
    console.error('File extraction error:', error.message);
    return corsJson({ error: `Failed to extract text: ${error.message}` }, 500);
  }
}

// ── Summarize Endpoint (POST) ───────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const body = await req.json();
    const { text = '', url = '', depth = 'detailed', language = 'en' } = body;

    if (!text.trim() && !url.trim()) {
      return corsJson({ error: 'Text or URL is required' }, 400);
    }

    // ── Try Python backend (NLP + RAG) first ──
    const pythonAvailable = await isPythonBackendAvailable();
    if (pythonAvailable && text.trim()) {
      try {
        // Map depth to Python backend style
        const styleMap: Record<string, 'bullet_points' | 'paragraph' | 'study_notes' | 'cornell'> = {
          'brief': 'paragraph',
          'bullet-points': 'bullet_points',
          'detailed': 'study_notes',
        };
        const result = await pythonSummarize(text, {
          style: styleMap[depth] || 'bullet_points',
          useRag: false,
        });
        console.log('[Summarize API] ✅ Used Python backend (NLP extractive + abstractive)');
        return corsJson({
          summary: result.summary,
          keyTakeaways: result.keywords?.slice(0, 5) || [],
          originalWordCount: result.analysis?.basic_stats?.word_count || countWords(text),
          summaryWordCount: countWords(result.summary),
          nlpAnalysis: result.analysis, // Extra NLP data from Python backend
        });
      } catch (pythonError: any) {
        console.warn('[Summarize API] Python backend failed, falling back to direct AI:', pythonError.message);
        resetPythonBackendCache();
      }
    }

    // ── Fallback: Direct AI API call ──
    const langInstruction = getLanguageInstruction(language);
    const depthInstruction = depth === 'brief'
      ? 'Create a brief summary (2-3 paragraphs).'
      : depth === 'bullet-points'
      ? 'Create a bullet-point summary with key points.'
      : 'Create a detailed summary with section headings.';

    const contentToSummarize = text.trim() || `Content fetched from: ${url}`;

    const response = await chatCompletion({
      messages: [{ role: 'user', content: `Please summarize the following content.\n\nDepth: ${depthInstruction}\n\nContent:\n${contentToSummarize}` }],
      system: `${SUMMARIZE_PROMPT}\n\n${langInstruction}`,
      temperature: 0.5,
    });

    const takeawaysMatch = response.match(/(?:key\s+takeaways?|main\s+points?)[^\n]*:?\n((?:[-•*]\s+.+\n?)+)/i);
    const keyTakeaways = takeawaysMatch
      ? takeawaysMatch[1].split('\n').filter((l: string) => l.trim()).map((l: string) => l.replace(/^[-•*]\s*/, '').trim())
      : [];

    const summary = response.replace(/(?:key\s+takeaways?|main\s+points?)[^\n]*:?\n((?:[-•*]\s+.+\n?)+)/i, '').trim();

    return corsJson({
      summary,
      keyTakeaways,
      originalWordCount: countWords(contentToSummarize),
      summaryWordCount: countWords(summary),
    });
  } catch (error: any) {
    console.error('Summarize API error:', error.message);
    return corsJson({ error: 'Failed to generate summary' }, 500);
  }
}
