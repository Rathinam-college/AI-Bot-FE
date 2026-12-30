import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, Check, Copy, Database, Sparkles, User as UserIcon } from "lucide-react";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ChatMessage } from "@/types/api";
import { formatMessageTimestamp } from "./constants";

interface MessageBubbleProps {
  message: ChatMessage;
  userName?: string;
}

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const raw = String(children ?? "").replace(/\n$/, "");
  const isBlock = Boolean(className) || raw.includes("\n");
  const language = className?.replace("language-", "") || "";

  if (!isBlock) {
    return (
      <code className="font-mono text-[12px] px-1.5 py-0.5 rounded-md bg-slate-100 text-indigo-700 dark:bg-slate-800 dark:text-indigo-300 border border-slate-200/60 dark:border-slate-700/60">
        {children}
      </code>
    );
  }

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700/80 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-slate-800">
        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
          {language || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-100 transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="!m-0 !p-3 !rounded-none !border-0 overflow-x-auto text-xs leading-relaxed">
        <code className="!bg-transparent !text-slate-100 !p-0 font-mono">{raw}</code>
      </pre>
    </div>
  );
}

export function MessageBubble({ message, userName = "You" }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";
  const timestamp = formatMessageTimestamp(message.created_at);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard failure
    }
  };

  if (isUser) {
    return (
      <div className="flex items-end justify-end gap-2.5 group">
        <div className="flex flex-col items-end max-w-[85%] sm:max-w-[75%]">
          <div className="flex items-center gap-2 mb-1 px-1">
            {timestamp && (
              <span className="text-[10px] text-slate-400 dark:text-slate-500">{timestamp}</span>
            )}
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
              {userName}
            </span>
          </div>
          <div className="relative rounded-2xl rounded-br-md bg-gradient-to-br from-indigo-600 to-indigo-700 dark:from-indigo-500 dark:to-indigo-600 text-white px-4 py-2.5 shadow-sm shadow-indigo-500/20">
            <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
              {message.content}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyMessage}
            className="mt-1 px-1.5 py-0.5 rounded-md inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            title="Copy message"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
        <div className="h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0 mb-5 border border-indigo-200/70 dark:border-indigo-500/30">
          <UserIcon className="h-4 w-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 group">
      <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm shadow-indigo-500/20">
        <Bot className="h-4.5 w-4.5" />
      </div>

      <div className="flex-1 min-w-0 max-w-[92%] sm:max-w-[85%]">
        {/* Header Metadata */}
        <div className="flex flex-wrap items-center gap-2 mb-1.5 px-0.5">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Campus AI Assistant
          </span>
          {message.model && (
            <Badge variant="primary" size="sm" className="gap-1 py-0 px-2 text-[10px]">
              <Sparkles className="h-2.5 w-2.5" />
              {message.model}
            </Badge>
          )}
          {typeof message.grounded_count === "number" && message.grounded_count > 0 && (
            <Badge variant="success" size="sm" className="gap-1 py-0 px-2 text-[10px]">
              <Database className="h-2.5 w-2.5" />
              {message.grounded_count.toLocaleString()} grounded
            </Badge>
          )}
          {timestamp && (
            <span className="text-[10px] text-slate-400 dark:text-slate-500">{timestamp}</span>
          )}
        </div>

        {/* Bubble Body */}
        <div
          className={cn(
            "rounded-2xl rounded-tl-md border border-slate-200/90 dark:border-slate-800/90",
            "bg-white dark:bg-[#0f1623] px-4 py-3.5 shadow-sm"
          )}
        >
          <div className="prose-chat text-slate-800 dark:text-slate-200">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ className, children, ...props }) {
                  const isInline = !className && !String(children).includes("\n");
                  if (isInline) {
                    return (
                      <code
                        className="font-mono text-[12px] px-1.5 py-0.5 rounded-md bg-slate-100 text-indigo-700 dark:bg-slate-800 dark:text-indigo-300 border border-slate-200/60 dark:border-slate-700/60"
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  }
                  return <CodeBlock className={className}>{children}</CodeBlock>;
                },
                pre({ children }) {
                  return <>{children}</>;
                },
                table({ children }) {
                  return (
                    <div className="my-3 w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700/80">
                      <table className="!my-0 !border-0 w-full border-collapse text-xs">
                        {children}
                      </table>
                    </div>
                  );
                },
                a({ href, children }) {
                  return (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2 hover:text-indigo-500"
                    >
                      {children}
                    </a>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        </div>

        {/* Action Bar */}
        <div className="mt-1.5 px-1 flex items-center gap-2 opacity-80 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={handleCopyMessage}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
            title="Copy full response"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="flex items-start gap-3">
      <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm shadow-indigo-500/20">
        <Bot className="h-4.5 w-4.5" />
      </div>
      <div className="rounded-2xl rounded-tl-md border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#0f1623] px-4 py-3 shadow-sm flex items-center gap-2.5">
        <div className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.3s]" />
          <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
          <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" />
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Analyzing campus records…
        </span>
      </div>
    </div>
  );
}
