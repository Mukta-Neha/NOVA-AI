import { useState } from 'react';
import { Check, Copy, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';

const formatTime = (dateString) => {
  if (!dateString) return '';
  try {
    return new Date(dateString).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
};

const MessageBubble = ({
  message,
  isStreaming = false,
  isLastAssistant = false,
  canRegenerate = false,
  onRegenerate,
  onDelete,
}) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const timeValue = message.timestamp || message.createdAt;
  const isPersisted = message._id && !String(message._id).startsWith('temp-') && !String(message._id).startsWith('stopped-');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (isUser) {
    return (
      <div className="flex justify-end group">
        <div className="flex flex-col items-end max-w-[85%] sm:max-w-[75%]">
          <div className="rounded-2xl rounded-br-md px-4 py-3 bg-zinc-100 text-zinc-900 dark:bg-[#2f2f2f] dark:text-zinc-100 shadow-sm border border-zinc-200/70 dark:border-zinc-700/50 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
            {message.content}
          </div>
          <div className="flex items-center gap-2 mt-1 px-1">
            {timeValue && (
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                {formatTime(timeValue)}
              </span>
            )}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={handleCopy}
                title="Copy message"
                className="p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
              </button>
              {onDelete && isPersisted && (
                <button
                  type="button"
                  onClick={() => onDelete(message._id)}
                  title="Delete message"
                  className="p-1 rounded text-zinc-400 hover:text-red-500"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3.5 group">
      <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-500 flex items-center justify-center text-white shadow-sm mt-0.5">
        <Sparkles size={15} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="text-zinc-800 dark:text-zinc-100">
          <MarkdownRenderer content={message.content || ''} />
          {isStreaming && (
            <span className="inline-block w-2 h-4 ml-1 align-middle bg-brand-500 animate-pulse rounded-sm" />
          )}
        </div>

        {!isStreaming && message.content && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy response"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {copied ? (
                <>
                  <Check size={13} className="text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy</span>
                </>
              )}
            </button>

            {isLastAssistant && canRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                title="Regenerate response"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <RotateCcw size={13} />
                <span>Regenerate</span>
              </button>
            )}

            {onDelete && isPersisted && (
              <button
                type="button"
                onClick={() => onDelete(message._id)}
                title="Delete message"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-zinc-400 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all"
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
            )}

            {timeValue && (
              <span className="ml-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                {formatTime(timeValue)}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
