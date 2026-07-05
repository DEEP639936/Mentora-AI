/**
 * Mentora AI — Python Backend Connector
 * ─────────────────────────────────────────────────────────────────────────────
 * Connects the Next.js frontend to the Python FastAPI backend that provides:
 *   • RAG (Retrieval-Augmented Generation) — LangChain + ChromaDB
 *   • NLP (Natural Language Processing) — spaCy (NER, POS, dependency parsing)
 *   • Deep Learning — sentence-transformers (semantic embeddings)
 *
 * When the Python backend is running (port 8000), all API calls go through it
 * to leverage RAG, NLP, and DL features. When it's not available, the Next.js
 * API routes fall back to direct AI API calls.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || 'http://localhost:8000';

// ─── Health Check ──────────────────────────────────────────────────────────────

let _backendAvailable: boolean | null = null;
let _lastHealthCheck: number = 0;
const HEALTH_CHECK_INTERVAL = 10_000; // Re-check every 10 seconds (faster recovery)

/**
 * Check if the Python backend is available.
 * Caches the result for 30 seconds to avoid excessive health checks.
 */
export async function isPythonBackendAvailable(): Promise<boolean> {
  const now = Date.now();

  // Return cached result if fresh
  if (_backendAvailable !== null && (now - _lastHealthCheck) < HEALTH_CHECK_INTERVAL) {
    return _backendAvailable;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3s timeout

    const response = await fetch(`${PYTHON_BACKEND_URL}/health`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    _backendAvailable = response.ok;
    _lastHealthCheck = now;

    if (_backendAvailable) {
      console.log('[Python Backend] ✅ Available at', PYTHON_BACKEND_URL);
    }

    return _backendAvailable;
  } catch {
    _backendAvailable = false;
    _lastHealthCheck = now;
    console.log('[Python Backend] ⚠️ Not available — using Next.js direct AI fallback');
    return false;
  }
}

/**
 * Force-invalidate the health check cache.
 * Call this when a Python backend request fails to ensure the next
 * isPythonBackendAvailable() call re-checks instead of using stale cache.
 */
export function resetPythonBackendCache(): void {
  _backendAvailable = null;
  _lastHealthCheck = 0;
}

// ─── Generic Request Helper ────────────────────────────────────────────────────

async function pythonBackendRequest<T>(
  endpoint: string,
  body: Record<string, unknown>,
  timeoutMs: number = 15_000 // 15 second timeout default
): Promise<T> {
  const url = `${PYTHON_BACKEND_URL}${endpoint}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text();
      // Mark backend as unavailable on 5xx errors
      if (response.status >= 500) {
        _backendAvailable = false;
        _lastHealthCheck = Date.now();
      }
      throw new Error(`Python backend error (${response.status}): ${errorText}`);
    }

    return response.json() as Promise<T>;
  } catch (error: any) {
    // On timeout or connection refused, mark backend as unavailable immediately
    if (error.name === 'AbortError' || error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      _backendAvailable = false;
      _lastHealthCheck = Date.now();
      throw new Error(`Python backend unavailable: ${error.message || 'timeout'}`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

// ─── Chat (RAG-Enhanced) ──────────────────────────────────────────────────────

export interface PythonChatResponse {
  response: string;
  sources: Array<{
    index: number;
    source: string;
    relevance: number;
  }>;
  keywords_detected: string[];
}

export async function pythonChat(
  message: string,
  options: {
    useRag?: boolean;
    documentContext?: string;
  } = {}
): Promise<PythonChatResponse> {
  return pythonBackendRequest<PythonChatResponse>('/api/chat', {
    message,
    use_rag: options.useRag ?? false,
    document_context: options.documentContext,
  });
}

// ─── Summarize (NLP + RAG) ────────────────────────────────────────────────────

export interface PythonSummarizeResponse {
  summary: string;
  keywords: string[];
  analysis: {
    basic_stats: {
      character_count: number;
      word_count: number;
      sentence_count: number;
      paragraph_count: number;
      avg_words_per_sentence: number;
    };
    readability: {
      flesch_score: number;
      level: string;
      avg_syllables_per_word: number;
    };
    structure: {
      headings_detected: number;
      list_items_detected: number;
      code_blocks_detected: number;
      has_structure: boolean;
    };
    complexity: {
      unique_words: number;
      vocabulary_richness: number;
      complex_word_count: number;
      complex_word_ratio: number;
    };
  } | null;
}

export async function pythonSummarize(
  text: string,
  options: {
    style?: 'bullet_points' | 'paragraph' | 'study_notes' | 'cornell';
    useRag?: boolean;
  } = {}
): Promise<PythonSummarizeResponse> {
  return pythonBackendRequest<PythonSummarizeResponse>('/api/summarize', {
    text,
    style: options.style ?? 'bullet_points',
    use_rag: options.useRag ?? false,
  });
}

// ─── MCQ Quiz (NLP + DL) ─────────────────────────────────────────────────────

export interface PythonMCQResponse {
  questions: Array<{
    question: string;
    options: string[];
    correct: string;
    explanation: string;
    concept: string;
  }>;
  keywords_used: string[];
}

export async function pythonMCQ(
  text: string,
  options: {
    numQuestions?: number;
    difficulty?: 'easy' | 'medium' | 'hard';
  } = {}
): Promise<PythonMCQResponse> {
  return pythonBackendRequest<PythonMCQResponse>('/api/mcq', {
    text,
    num_questions: options.numQuestions ?? 5,
    difficulty: options.difficulty ?? 'medium',
  });
}

// ─── Flashcards (NLP + DL) ────────────────────────────────────────────────────

export interface PythonFlashcardsResponse {
  flashcards: Array<{
    front: string;
    back: string;
    difficulty: string;
    concept: string;
  }>;
  concepts_used: string[];
}

export async function pythonFlashcards(
  text: string,
  options: {
    numCards?: number;
    difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
  } = {}
): Promise<PythonFlashcardsResponse> {
  return pythonBackendRequest<PythonFlashcardsResponse>('/api/flashcards', {
    text,
    num_cards: options.numCards ?? 8,
    difficulty: options.difficulty ?? 'mixed',
  });
}

// ─── Mind Map (NLP + DL Clustering) ───────────────────────────────────────────

export interface PythonMindmapResponse {
  mindmap: {
    topic: string;
    children: Array<{
      topic: string;
      children?: Array<{ topic: string; children?: Array<{ topic: string }> }>;
    }>;
  };
  concepts_extracted: string[];
}

export async function pythonMindmap(
  text: string,
  options: {
    maxNodes?: number;
  } = {}
): Promise<PythonMindmapResponse> {
  return pythonBackendRequest<PythonMindmapResponse>('/api/mindmap', {
    text,
    max_nodes: options.maxNodes ?? 15,
  });
}

// ─── Code Explainer (NLP) ─────────────────────────────────────────────────────

export interface PythonCodeExplainResponse {
  explanation: string;
  language_detected: string;
  key_concepts: string[];
}

export async function pythonCodeExplain(
  code: string,
  options: {
    language?: string;
    detailLevel?: 'brief' | 'detailed' | 'step-by-step';
  } = {}
): Promise<PythonCodeExplainResponse> {
  return pythonBackendRequest<PythonCodeExplainResponse>('/api/code-explain', {
    code,
    language: options.language ?? 'auto',
    detail_level: options.detailLevel ?? 'detailed',
  });
}

// ─── Study Planner (NLP + DL) ─────────────────────────────────────────────────

export interface PythonStudyPlannerResponse {
  plan: Record<string, unknown>;
  concepts_identified: string[];
}

export async function pythonStudyPlanner(
  topics: string,
  options: {
    days?: number;
    hoursPerDay?: number;
    difficulty?: 'easy' | 'medium' | 'hard';
    learningStyle?: 'visual' | 'reading' | 'practice' | 'balanced';
  } = {}
): Promise<PythonStudyPlannerResponse> {
  return pythonBackendRequest<PythonStudyPlannerResponse>('/api/study-planner', {
    topics,
    days: options.days ?? 7,
    hours_per_day: options.hoursPerDay ?? 2.0,
    difficulty: options.difficulty ?? 'medium',
    learning_style: options.learningStyle ?? 'balanced',
  });
}

// ─── URL Fetch (NLP Keyword Extraction) ───────────────────────────────────────

export interface PythonURLFetchResponse {
  content: string;
  title: string;
  keywords: string[];
  analysis: Record<string, unknown> | null;
}

export async function pythonURLFetch(
  url: string,
  options: {
    extractKeywords?: boolean;
  } = {}
): Promise<PythonURLFetchResponse> {
  return pythonBackendRequest<PythonURLFetchResponse>('/api/fetch-url', {
    url,
    extract_keywords: options.extractKeywords ?? true,
  });
}

// ─── Document Upload (RAG Ingestion) ──────────────────────────────────────────

export interface PythonUploadResponse {
  status: string;
  filename: string;
  chunks_created: number;
  total_characters: number;
  message: string;
}

export async function pythonUpload(
  formData: FormData
): Promise<PythonUploadResponse> {
  const url = `${PYTHON_BACKEND_URL}/api/upload`;

  const response = await fetch(url, {
    method: 'POST',
    body: formData, // Send as multipart/form-data for file upload
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Python backend upload error (${response.status}): ${errorText}`);
  }

  return response.json() as Promise<PythonUploadResponse>;
}

// ─── Progress Stats ────────────────────────────────────────────────────────────

export interface PythonProgressResponse {
  documents_ingested: number;
  vector_store_stats: Record<string, unknown>;
  dl_models: Record<string, unknown>;
  features_used: Record<string, boolean>;
}

export async function pythonProgress(): Promise<PythonProgressResponse> {
  const url = `${PYTHON_BACKEND_URL}/api/progress`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Python backend progress error (${response.status})`);
  }

  return response.json() as Promise<PythonProgressResponse>;
}

// ─── Backend Info ──────────────────────────────────────────────────────────────

export function getPythonBackendUrl(): string {
  return PYTHON_BACKEND_URL;
}
