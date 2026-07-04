'use client';

import { useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/app-store';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  FileText,
  Upload,
  Link,
  Copy,
  Save,
  Sparkles,
  CheckCircle,
  ArrowDownUp,
  Download,
  X,
  File,
  FileCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { exportToPDF } from '@/lib/export-pdf';
import { MarkdownRenderer } from '@/components/shared/markdown-renderer';
import type { SummaryResult, SummarizeDepth } from '@/types';
import { countWords } from '@/lib/utils';

// ── Supported file types ─────────────────────────────────────────────────────
const ACCEPTED_EXTENSIONS = ['.txt', '.pdf', '.md', '.docx', '.doc', '.csv', '.json', '.html', '.htm', '.rtf'];
const ACCEPTED_MIME_TYPES = [
  'text/plain',
  'text/markdown',
  'text/csv',
  'text/html',
  'application/json',
  'application/rtf',
  'text/rtf',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

interface UploadedFile {
  name: string;
  size: number;
  type: string;
  content: string; // extracted text
}

export function SummarizeFeature() {
  const { language } = useAppStore();
  const [tab, setTab] = useState('paste');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [depth, setDepth] = useState<SummarizeDepth>('detailed');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SummaryResult | null>(null);

  // File upload state
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── File validation ──────────────────────────────────────────────────────
  const validateFile = (file: File): string | null => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.includes(ext) && !ACCEPTED_MIME_TYPES.includes(file.type)) {
      return `Unsupported file type "${ext}". Supported: ${ACCEPTED_EXTENSIONS.join(', ')}`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is 10 MB.`;
    }
    return null;
  };

  // ── Read file content ────────────────────────────────────────────────────
  const readFileContent = async (file: File): Promise<string> => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';

    // PDF: send to server for extraction (pdf-parse is a Node.js library)
    if (ext === 'pdf') {
      return extractPdfOnServer(file);
    }

    // DOCX: send to server for extraction (mammoth is a Node.js library)
    if (ext === 'docx' || ext === 'doc') {
      return extractDocxOnServer(file);
    }

    // Text-based files: read directly in browser
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string || '');
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  };

  // ── Server-side PDF extraction ───────────────────────────────────────────
  const extractPdfOnServer = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const base64 = btoa(
      new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );

    const res = await fetch('/api/summarize', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'extract-file', fileType: 'pdf', fileData: base64, fileName: file.name }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to extract PDF text');
    }
    const data = await res.json();
    return data.text || '';
  };

  // ── Server-side DOCX extraction ──────────────────────────────────────────
  const extractDocxOnServer = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const base64 = btoa(
      new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );

    const res = await fetch('/api/summarize', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'extract-file', fileType: 'docx', fileData: base64, fileName: file.name }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to extract DOCX text');
    }
    const data = await res.json();
    return data.text || '';
  };

  // ── Handle file selection ────────────────────────────────────────────────
  const handleFileSelect = async (file: File) => {
    const validationError = validateFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setFileLoading(true);
    setUploadedFile(null);

    try {
      const content = await readFileContent(file);

      if (!content.trim()) {
        toast.error('Could not extract any text from this file. It may be empty or image-based.');
        return;
      }

      setUploadedFile({
        name: file.name,
        size: file.size,
        type: file.type || file.name.split('.').pop() || 'unknown',
        content,
      });
      toast.success(`"${file.name}" loaded — ${countWords(content)} words extracted`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to read file. Please try again.');
    } finally {
      setFileLoading(false);
    }
  };

  // ── Click to browse ──────────────────────────────────────────────────────
  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
    // Reset input so the same file can be selected again
    e.target.value = '';
  };

  // ── Drag & drop handlers ─────────────────────────────────────────────────
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  }, []);

  // ── Remove uploaded file ─────────────────────────────────────────────────
  const handleRemoveFile = () => {
    setUploadedFile(null);
  };

  // ── Summarize ────────────────────────────────────────────────────────────
  const handleSummarize = async () => {
    // Determine the text to summarize based on current tab
    let textToSummarize = '';

    if (tab === 'paste') {
      textToSummarize = text;
    } else if (tab === 'upload') {
      if (!uploadedFile) {
        toast.error('Please upload a file first');
        return;
      }
      textToSummarize = uploadedFile.content;
    } else if (tab === 'url') {
      textToSummarize = '';
    }

    if (tab === 'paste' && !text.trim()) {
      toast.error('Please enter text to summarize');
      return;
    }
    if (tab === 'url' && !url.trim()) {
      toast.error('Please enter a URL');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSummarize,
          url: tab === 'url' ? url : '',
          depth,
          language,
        }),
      });

      if (!res.ok) throw new Error('Failed to summarize');
      const data = await res.json();
      setResult(data);
    } catch {
      toast.error('Failed to generate summary. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(result.summary);
      toast.success('Summary copied!');
    }
  };

  const handleSave = () => {
    toast.success('Summary saved!');
  };

  const handleExportPDF = () => {
    if (!result) return;
    const htmlContent = result.summary.replace(/\n/g, '<br>');
    exportToPDF('Summary - Mentora AI', htmlContent, 'summary.pdf');
  };

  // Get the effective word count for display
  const effectiveWordCount = tab === 'paste'
    ? countWords(text)
    : tab === 'upload' && uploadedFile
    ? countWords(uploadedFile.content)
    : 0;

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileText className="size-6 text-summarize-violet" />
          Summarize
        </h1>
        <p className="text-muted-foreground">Get concise summaries with key takeaways from any content.</p>
      </div>

      {/* Input area */}
      <Card>
        <CardContent className="p-4 sm:p-6 space-y-4">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="paste" className="gap-1.5">
                <FileText className="size-3.5" /> Paste Text
              </TabsTrigger>
              <TabsTrigger value="upload" className="gap-1.5">
                <Upload className="size-3.5" /> Upload File
              </TabsTrigger>
              <TabsTrigger value="url" className="gap-1.5">
                <Link className="size-3.5" /> From URL
              </TabsTrigger>
            </TabsList>

            <TabsContent value="paste" className="space-y-2">
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste your text here..."
                className="min-h-[200px]"
              />
              <p className="text-xs text-muted-foreground text-right">{effectiveWordCount} words</p>
            </TabsContent>

            <TabsContent value="upload" className="space-y-3">
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept={ACCEPTED_EXTENSIONS.join(',')}
                onChange={handleInputChange}
              />

              {/* Drop zone — only show if no file uploaded yet */}
              {!uploadedFile && !fileLoading && (
                <div
                  onClick={handleBrowseClick}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`
                    border-2 border-dashed rounded-lg p-8 text-center transition-all cursor-pointer
                    ${isDragOver
                      ? 'border-primary bg-primary/5 scale-[1.01]'
                      : 'border-border hover:border-primary/50 hover:bg-muted/30'}
                  `}
                >
                  <Upload className={`size-10 mx-auto mb-3 transition-colors ${isDragOver ? 'text-primary' : 'text-muted-foreground'}`} />
                  <p className="text-sm font-medium">
                    {isDragOver ? 'Drop your file here!' : 'Drag & drop a file here'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">or click to browse</p>
                  <div className="flex flex-wrap justify-center gap-1.5 mt-3">
                    {['.txt', '.pdf', '.md', '.docx', '.csv', '.json'].map((ext) => (
                      <span key={ext} className="px-2 py-0.5 bg-muted rounded text-[10px] font-mono text-muted-foreground">
                        {ext}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Maximum file size: 10 MB</p>
                </div>
              )}

              {/* Loading state while reading file */}
              {fileLoading && (
                <div className="border-2 border-dashed border-primary/30 rounded-lg p-8 text-center bg-primary/5">
                  <div className="animate-pulse">
                    <File className="size-10 mx-auto text-primary mb-3" />
                    <p className="text-sm font-medium">Reading file...</p>
                    <p className="text-xs text-muted-foreground mt-1">Extracting text content</p>
                  </div>
                </div>
              )}

              {/* Uploaded file info */}
              {uploadedFile && !fileLoading && (
                <div className="border rounded-lg p-4 bg-muted/30">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <FileCheck className="size-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate" title={uploadedFile.name}>
                        {uploadedFile.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatFileSize(uploadedFile.size)} · {countWords(uploadedFile.content)} words extracted
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={handleRemoveFile}
                      title="Remove file"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>

                  {/* Preview of extracted content */}
                  <details className="mt-3">
                    <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
                      Preview extracted text
                    </summary>
                    <div className="mt-2 p-3 bg-background rounded border text-xs font-mono leading-relaxed max-h-[150px] overflow-y-auto whitespace-pre-wrap break-words">
                      {uploadedFile.content.slice(0, 2000)}
                      {uploadedFile.content.length > 2000 && (
                        <span className="text-muted-foreground">... ({uploadedFile.content.length - 2000} more characters)</span>
                      )}
                    </div>
                  </details>
                </div>
              )}

              {uploadedFile && !fileLoading && (
                <p className="text-xs text-muted-foreground text-right">{countWords(uploadedFile.content)} words</p>
              )}
            </TabsContent>

            <TabsContent value="url">
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/article"
                type="url"
              />
            </TabsContent>
          </Tabs>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-sm font-medium">Depth:</div>
            {(['brief', 'detailed', 'bullet-points'] as SummarizeDepth[]).map((d) => (
              <Button
                key={d}
                variant={depth === d ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDepth(d)}
                className="capitalize"
              >
                {d.replace('-', ' ')}
              </Button>
            ))}

            <div className="ml-auto">
              <Select value={language} onValueChange={useAppStore.getState().setLanguage}>
                <SelectTrigger className="w-[130px] h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="hi">हिंदी</SelectItem>
                  <SelectItem value="es">Español</SelectItem>
                  <SelectItem value="fr">Français</SelectItem>
                  <SelectItem value="de">Deutsch</SelectItem>
                  <SelectItem value="ja">日本語</SelectItem>
                  <SelectItem value="zh">中文</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button onClick={handleSummarize} disabled={loading || fileLoading} className="w-full gap-2">
            <Sparkles className="size-4" />
            {loading ? 'Summarizing...' : 'Summarize'}
          </Button>
        </CardContent>
      </Card>

      {/* Loading skeleton */}
      {loading && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardContent>
        </Card>
      )}

      {/* Result */}
      {result && !loading && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="size-5 text-summarize-violet" /> Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <MarkdownRenderer content={result.summary} />

              {/* Key Takeaways */}
              {result.keyTakeaways && result.keyTakeaways.length > 0 && (
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                  <h4 className="font-semibold text-sm mb-2 flex items-center gap-1.5">
                    <CheckCircle className="size-4 text-primary" /> Key Takeaways
                  </h4>
                  <ul className="space-y-1.5">
                    {result.keyTakeaways.map((takeaway, i) => (
                      <li key={i} className="text-sm text-muted-foreground flex gap-2">
                        <span className="text-primary font-bold shrink-0">•</span>
                        {takeaway}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Word reduction */}
              {result.originalWordCount > 0 && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ArrowDownUp className="size-4 text-summarize-violet" />
                  <span>
                    Reduced from <strong>{result.originalWordCount}</strong> to{' '}
                    <strong>{result.summaryWordCount}</strong> words (
                    {Math.round((1 - result.summaryWordCount / result.originalWordCount) * 100)}%
                    reduction)
                  </span>
                </div>
              )}

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5">
                  <Copy className="size-3.5" /> Copy
                </Button>
                <Button variant="outline" size="sm" onClick={handleSave} className="gap-1.5">
                  <Save className="size-3.5" /> Save
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportPDF} className="gap-1.5">
                  <Download className="size-3.5" /> Export PDF
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
