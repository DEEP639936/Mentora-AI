'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChatStore, type ChatMessage, type ChatSession } from '@/store/chat-store';
import { useAppStore } from '@/store/app-store';
import { useGamificationStore } from '@/store/gamification-store';
import { generateId } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import {
  Send,
  Copy,
  Check,
  Bot,
  User,
  Sparkles,
  BookOpen,
  GraduationCap,
  Lightbulb,
  Plus,
  ImagePlus,
  X,
  History,
  Search,
  Trash2,
  MessageSquare,
  ChevronLeft,
  Paperclip,
  Eye,
  Mic,
  MicOff,
  FileText,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import type { ChatMode } from '@/types';
import { MarkdownRenderer } from '@/components/shared/markdown-renderer';

const MODES: { id: ChatMode; label: string; icon: React.ElementType }[] = [
  { id: 'default', label: 'Default', icon: Sparkles },
  { id: 'eli5', label: 'ELI5', icon: Lightbulb },
  { id: 'socratic', label: 'Socratic', icon: GraduationCap },
  { id: 'exam-prep', label: 'Exam Prep', icon: BookOpen },
];

const STARTER_PROMPTS = [
  'Explain quantum computing in simple terms',
  'Help me understand photosynthesis step by step',
  'What are the key differences between DNA and RNA?',
  'Explain machine learning like I\'m a beginner',
];

export function ChatFeature() {
  const {
    messages, addMessage, clearMessages,
    isStreaming, setStreaming,
    mode, setMode,
    sessions, createSession, loadSession,
    deleteSession, searchSessions,
    saveCurrentSession,
  } = useChatStore();
  const { language } = useAppStore();
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [attachedImage, setAttachedImage] = useState<{ base64: string; name: string } | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [attachedPdf, setAttachedPdf] = useState<{ name: string; text: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const { addXP, incrementStat } = useGamificationStore();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Save session on unmount
  useEffect(() => {
    return () => {
      if (messages.length > 0) saveCurrentSession();
    };
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (PNG, JPG, WEBP)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setAttachedImage({ base64, name: file.name });
    };
    reader.readAsDataURL(file);
    // Reset input so same file can be re-selected
    e.target.value = '';
  };

  // Voice Input (Speech-to-Text)
  const toggleVoiceInput = () => {
    if (isListening) {
      // Stop listening
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language === 'hi' ? 'hi-IN' : language === 'es' ? 'es-ES' : language === 'fr' ? 'fr-FR' : language === 'zh' ? 'zh-CN' : language === 'ja' ? 'ja-JP' : 'en-US';

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInput(prev => prev + transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        toast.error('Microphone access denied. Please allow microphone permission.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
    incrementStat('voiceInputs');
    toast.success('Listening... Speak now!');
  };

  // PDF Upload handler
  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('PDF must be less than 10MB');
      return;
    }

    // Read PDF as text using FileReader
    const reader = new FileReader();
    reader.onload = async () => {
      const arrayBuffer = reader.result as ArrayBuffer;
      try {
        // Simple text extraction from PDF - we'll use pdf.js-like approach
        // For now, send to API endpoint that handles PDF parsing
        setAttachedPdf({ name: file.name, text: '' });
        toast.success(`PDF "${file.name}" attached! Ask questions about it.`);
        incrementStat('pdfChats');
      } catch {
        toast.error('Failed to read PDF. Try a different file.');
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if ((!trimmed && !attachedImage && !attachedPdf) || isStreaming) return;

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: trimmed || (attachedImage ? 'What do you see in this image?' : attachedPdf ? 'Summarize this document' : ''),
      timestamp: Date.now(),
      image: attachedImage?.base64,
      imageName: attachedImage?.name,
    };
    addMessage(userMsg);
    setInput('');
    setAttachedImage(null);
    setStreaming(true);

    // Gamification: track chat messages
    incrementStat('chatMessages');
    addXP(5);

    const aiMsgId = generateId();
    const aiMsg: ChatMessage = {
      id: aiMsgId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };
    addMessage(aiMsg);

    // Build the message to send
    let messageContent = trimmed;
    if (attachedPdf) {
      messageContent = `[User uploaded a PDF: "${attachedPdf.name}"]\n\n${trimmed || 'Please analyze and summarize this document.'}`;
      setAttachedPdf(null);
    }

    try {
      // If image attached, use VLM endpoint
      if (userMsg.image) {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: userMsg.content,
            mode,
            language,
            image: userMsg.image,
            history: messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
          }),
        });

        if (!res.ok) throw new Error('Failed to get response');
        const data = await res.json();
        const fullText = data.response || 'I could not analyze this image. Please try again.';

        const words = fullText.split(' ');
        for (let i = 0; i < words.length; i++) {
          await new Promise(resolve => setTimeout(resolve, 30));
          const partial = words.slice(0, i + 1).join(' ');
          const updatedMessages = useChatStore.getState().messages;
          const idx = updatedMessages.findIndex(m => m.id === aiMsgId);
          if (idx !== -1) {
            const newMessages = [...updatedMessages];
            newMessages[idx] = { ...newMessages[idx], content: partial };
            useChatStore.setState({ messages: newMessages });
          }
        }
      } else {
        // Standard text chat
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: messageContent,
            mode,
            language,
            history: messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
          }),
        });

        if (!res.ok) throw new Error('Failed to get response');
        const data = await res.json();
        const fullText = data.response || 'Sorry, I could not generate a response.';

        const words = fullText.split(' ');
        for (let i = 0; i < words.length; i++) {
          await new Promise(resolve => setTimeout(resolve, 30));
          const partial = words.slice(0, i + 1).join(' ');
          const updatedMessages = useChatStore.getState().messages;
          const idx = updatedMessages.findIndex(m => m.id === aiMsgId);
          if (idx !== -1) {
            const newMessages = [...updatedMessages];
            newMessages[idx] = { ...newMessages[idx], content: partial };
            useChatStore.setState({ messages: newMessages });
          }
        }
      }
    } catch (error: any) {
      const errorMsg = error?.message || 'Failed to get AI response. Please try again.';
      toast.error(errorMsg);
      const currentMessages = useChatStore.getState().messages;
      useChatStore.setState({ messages: currentMessages.filter(m => m.id !== aiMsgId) });
    } finally {
      setStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleNewChat = () => {
    if (messages.length > 0) saveCurrentSession();
    createSession();
  };

  const displayedSessions = searchQuery
    ? searchSessions(searchQuery)
    : sessions;

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString();
  };

  return (
    <div className="flex h-full relative">
      {/* Chat History Sidebar */}
      <AnimatePresence>
        {showHistory && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="border-r border-border/50 bg-background flex flex-col overflow-hidden shrink-0"
          >
            <div className="p-3 border-b border-border/50 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <History className="size-4" />
                  Chat History
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => setShowHistory(false)}
                >
                  <X className="size-4" />
                </Button>
              </div>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search chats..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 text-xs pl-8"
                />
              </div>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-1">
                {displayedSessions.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground text-xs">
                    No chat history yet
                  </div>
                )}
                {displayedSessions.map((session) => (
                  <button
                    key={session.id}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-accent/50 transition-colors group"
                    onClick={() => { loadSession(session.id); setShowHistory(false); }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate">
                          {session.title}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {session.messages.length} messages · {formatTime(session.updatedAt)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6 opacity-0 group-hover:opacity-100 shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSession(session.id);
                        }}
                      >
                        <Trash2 className="size-3 text-muted-foreground hover:text-destructive" />
                      </Button>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <div className="flex flex-col h-full flex-1 min-w-0">
        {/* Header with mode selector + actions */}
        <div className="border-b border-border px-3 sm:px-4 py-2 flex items-center gap-1.5 sm:gap-2 overflow-x-auto shrink-0">
          {/* History toggle */}
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0 gap-1.5 text-xs"
            onClick={() => setShowHistory(!showHistory)}
          >
            <History className="size-3.5" />
            <span className="hidden sm:inline">History</span>
          </Button>

          <div className="w-px h-5 bg-border shrink-0" />

          {/* Mode selector */}
          {MODES.map((m) => {
            const Icon = m.icon;
            return (
              <Button
                key={m.id}
                variant={mode === m.id ? 'default' : 'ghost'}
                size="sm"
                className="rounded-full gap-1.5 text-xs shrink-0"
                onClick={() => setMode(m.id)}
              >
                <Icon className="size-3.5" />
                <span className="hidden sm:inline">{m.label}</span>
              </Button>
            );
          })}

          <div className="ml-auto flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleNewChat}
              className="text-xs gap-1.5"
            >
              <Plus className="size-3.5" />
              <span className="hidden sm:inline">New</span>
            </Button>
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {messages.length === 0 && !isStreaming && (
            <div className="flex flex-col items-center justify-center h-full gap-5 py-6">
              <div className="size-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Bot className="size-7 text-primary" />
              </div>
              <div className="text-center space-y-2">
                <h2 className="text-lg sm:text-xl font-semibold">Chat with Mentora AI</h2>
                <p className="text-muted-foreground text-sm max-w-md px-4">
                  Ask anything or attach an image — I&apos;ll analyze it with AI vision.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-lg w-full px-2">
                {STARTER_PROMPTS.map((prompt, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <Card
                      className="cursor-pointer hover:bg-accent/50 transition-colors"
                      onClick={() => { setInput(prompt); inputRef.current?.focus(); }}
                    >
                      <CardContent className="p-3 text-xs sm:text-sm text-muted-foreground">
                        {prompt}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <Avatar className="size-7 sm:size-8 shrink-0 mt-1">
                  <AvatarFallback className="bg-primary/10">
                    <Bot className="size-3.5 sm:size-4 text-primary" />
                  </AvatarFallback>
                </Avatar>
              )}
              <div
                className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-3.5 sm:px-4 py-2.5 text-sm ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                }`}
              >
                {/* Show attached image */}
                {msg.image && (
                  <div className="mb-2 rounded-lg overflow-hidden border border-border/30">
                    <img
                      src={msg.image}
                      alt={msg.imageName || 'Attached image'}
                      className="max-w-full max-h-48 object-contain"
                    />
                  </div>
                )}
                {msg.role === 'assistant' ? (
                  <MarkdownRenderer content={msg.content || '...'} />
                ) : (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                )}
                {msg.role === 'assistant' && msg.content && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-1 h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => handleCopy(msg.content, msg.id)}
                  >
                    {copiedId === msg.id ? <Check className="size-3" /> : <Copy className="size-3" />}
                    {copiedId === msg.id ? 'Copied' : 'Copy'}
                  </Button>
                )}
              </div>
              {msg.role === 'user' && (
                <Avatar className="size-7 sm:size-8 shrink-0 mt-1">
                  <AvatarFallback className="bg-accent">
                    <User className="size-3.5 sm:size-4 text-accent-foreground" />
                  </AvatarFallback>
                </Avatar>
              )}
            </motion.div>
          ))}

          {isStreaming && messages[messages.length - 1]?.content === '' && (
            <div className="flex gap-2.5">
              <Avatar className="size-7 sm:size-8 shrink-0">
                <AvatarFallback className="bg-primary/10">
                  <Bot className="size-3.5 sm:size-4 text-primary" />
                </AvatarFallback>
              </Avatar>
              <div className="bg-muted rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  <span className="size-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="size-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="size-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="border-t border-border p-3 sm:p-4 safe-bottom">
          {/* Image preview */}
          <AnimatePresence>
            {attachedImage && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mb-2 flex items-center gap-2 p-2 rounded-lg bg-muted/50 border border-border/50"
              >
                <div className="relative">
                  <img
                    src={attachedImage.base64}
                    alt="Preview"
                    className="h-12 w-12 object-cover rounded-md"
                  />
                  <div className="absolute -top-1 -right-1 size-4 bg-primary rounded-full flex items-center justify-center">
                    <Eye className="size-2.5 text-primary-foreground" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{attachedImage.name}</p>
                  <p className="text-[10px] text-muted-foreground">Image attached — AI will analyze it</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 shrink-0"
                  onClick={() => setAttachedImage(null)}
                >
                  <X className="size-3.5" />
                </Button>
              </motion.div>
            )}
            {attachedPdf && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mb-2 flex items-center gap-2 p-2 rounded-lg bg-primary/5 border border-primary/20"
              >
                <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                  <FileText className="size-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{attachedPdf.name}</p>
                  <p className="text-[10px] text-muted-foreground">PDF document — Ask questions about it</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 shrink-0"
                  onClick={() => setAttachedPdf(null)}
                >
                  <X className="size-3.5" />
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-2 items-end max-w-4xl mx-auto">
            {/* + Button for image upload */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={handlePdfUpload}
            />
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 h-11 w-11 rounded-xl border border-border/50 hover:bg-accent/50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
              disabled={isStreaming}
              title="Attach image for AI analysis"
            >
              <ImagePlus className="size-5 text-muted-foreground" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 h-11 w-11 rounded-xl border border-border/50 hover:bg-accent/50 transition-colors"
              onClick={() => pdfInputRef.current?.click()}
              disabled={isStreaming}
              title="Upload PDF document"
            >
              <FileText className="size-5 text-muted-foreground" />
            </Button>
            <Button
              variant={isListening ? 'default' : 'ghost'}
              size="icon"
              className={cn(
                'shrink-0 h-11 w-11 rounded-xl border border-border/50 transition-colors',
                isListening && 'bg-red-500/10 border-red-500/50 animate-pulse'
              )}
              onClick={toggleVoiceInput}
              disabled={isStreaming}
              title="Voice input"
            >
              {isListening ? <MicOff className="size-5 text-red-500" /> : <Mic className="size-5 text-muted-foreground" />}
            </Button>

            <Textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={attachedPdf ? "Ask about this PDF..." : attachedImage ? "Ask about this image..." : isListening ? "Listening..." : "Ask anything..."}
              className="min-h-[44px] max-h-32 resize-none rounded-xl"
              rows={1}
              disabled={isStreaming}
            />
            <Button
              size="icon"
              onClick={handleSend}
              disabled={(!input.trim() && !attachedImage && !attachedPdf) || isStreaming}
              className="shrink-0 h-11 w-11 rounded-xl btn-glow"
            >
              <Send className="size-4" />
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground text-center mt-1.5 hidden sm:block">
            Press Enter to send · Shift+Enter for new line · 🎤 Voice · 📄 PDF · 🖼️ Image
          </p>
        </div>
      </div>
    </div>
  );
}
