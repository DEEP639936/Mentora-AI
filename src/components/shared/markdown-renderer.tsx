'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';

/**
 * Mentora AI Markdown Renderer
 * ─────────────────────────────────────────────────────────────────
 * Renders AI output in a polished, Claude AI–style format with:
 *  • Proper paragraph spacing and line-height
 *  • Styled headings with accent colors
 *  • Properly indented bullet & numbered lists
 *  • Beautiful code blocks with copy button
 *  • Highlighted key points / bold text
 *  • Blockquotes with left border accent
 *  • Tables with alternating row colors
 *  • Horizontal rules with gradient
 */

// ── Code Block with Copy Button ────────────────────────────────────────────

function CodeBlock({ children, className, ...props }: React.ComponentProps<'code'>) {
  const [copied, setCopied] = React.useState(false);
  const codeRef = React.useRef<HTMLElement>(null);
  const isInline = !className;

  const handleCopy = () => {
    const text = codeRef.current?.textContent || '';
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isInline) {
    return (
      <code
        ref={codeRef}
        className="px-1.5 py-0.5 rounded-md bg-primary/10 text-primary/90 text-[0.85em] font-mono"
        {...props}
      >
        {children}
      </code>
    );
  }

  const language = className?.replace('language-', '') || '';

  return (
    <div className="relative group my-4 rounded-xl overflow-hidden border border-border/40">
      {/* Language label + Copy button */}
      <div className="flex items-center justify-between px-4 py-2 bg-muted/60 border-b border-border/30">
        <span className="text-xs font-mono text-muted-foreground">
          {language || 'code'}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-md hover:bg-accent/50"
        >
          {copied ? (
            <>
              <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Copied
            </>
          ) : (
            <>
              <svg className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto bg-[#1a1a2e] dark:bg-[#0d0d1a] p-4">
        <code
          ref={codeRef}
          className={cn('text-sm font-mono leading-relaxed text-gray-200', className)}
          {...props}
        >
          {children}
        </code>
      </div>
    </div>
  );
}

// ── Main Markdown Renderer ─────────────────────────────────────────────────

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  return (
    <div className={cn('mentora-markdown', className)}>
      <ReactMarkdown
        components={{
          // ── Paragraphs ──
          p: ({ children }) => (
            <p className="mb-3 leading-7 text-[0.925rem]">{children}</p>
          ),

          // ── Headings ──
          h1: ({ children }) => (
            <h1 className="text-xl font-bold mt-6 mb-3 text-foreground leading-tight flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary shrink-0" />
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-lg font-bold mt-5 mb-2.5 text-foreground leading-tight flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary/80 shrink-0" />
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-base font-semibold mt-4 mb-2 text-foreground/90 leading-tight flex items-center gap-2">
              <span className="size-1 rounded-full bg-primary/60 shrink-0" />
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-sm font-semibold mt-3 mb-1.5 text-foreground/80 leading-tight">
              {children}
            </h4>
          ),

          // ── Lists ──
          ul: ({ children }) => (
            <ul className="my-2.5 space-y-1.5 ml-1">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2.5 space-y-1.5 ml-1 list-decimal">{children}</ol>
          ),
          li: ({ children, ordered }) => (
            <li className="leading-7 text-[0.925rem] pl-1">
              {!ordered && (
                <span className="inline-block size-1.5 rounded-full bg-primary/70 mr-2.5 align-middle shrink-0" />
              )}
              <span className="align-top">{children}</span>
            </li>
          ),

          // ── Code Blocks ──
          code: CodeBlock,
          pre: ({ children }) => <>{children}</>,

          // ── Blockquotes ──
          blockquote: ({ children }) => (
            <blockquote className="my-3 pl-4 border-l-[3px] border-primary/60 bg-primary/5 py-2 pr-3 rounded-r-lg">
              {children}
            </blockquote>
          ),

          // ── Bold / Strong ──
          strong: ({ children }) => (
            <strong className="font-bold text-foreground">{children}</strong>
          ),

          // ── Italic / Em ──
          em: ({ children }) => (
            <em className="italic text-foreground/80">{children}</em>
          ),

          // ── Links ──
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
            >
              {children}
            </a>
          ),

          // ── Horizontal Rules ──
          hr: () => (
            <hr className="my-5 border-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
          ),

          // ── Tables ──
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-lg border border-border/40">
              <table className="w-full text-sm">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-muted/50">{children}</thead>
          ),
          tbody: ({ children }) => (
            <tbody>{children}</tbody>
          ),
          tr: ({ children }) => (
            <tr className="border-b border-border/30 even:bg-muted/20">{children}</tr>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 text-left font-semibold text-[0.85rem]">{children}</th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 text-[0.85rem] leading-relaxed">{children}</td>
          ),

          // ── Images ──
          img: ({ src, alt }) => (
            <div className="my-3">
              <img
                src={src}
                alt={alt || ''}
                className="max-w-full rounded-lg border border-border/30"
              />
              {alt && (
                <p className="text-xs text-muted-foreground mt-1 text-center">{alt}</p>
              )}
            </div>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
