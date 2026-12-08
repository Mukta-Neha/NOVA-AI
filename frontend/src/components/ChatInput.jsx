import { useEffect, useRef } from 'react';
import { ArrowUp, Square } from 'lucide-react';

const ChatInput = ({
  value,
  onChange,
  onSend,
  onStop,
  isGenerating = false,
  disabled = false,
  placeholder = 'Message NOVA AI... (Enter to send, Shift+Enter for new line)',
}) => {
  const textareaRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && !disabled && value.trim()) {
        onSend();
      }
    }
  };

  const canSend = !isGenerating && !disabled && value.trim().length > 0;

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 pb-4 pt-2">
      <div className="relative flex items-end gap-2 rounded-2xl border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#2f2f2f] px-3.5 py-2.5 shadow-sm focus-within:border-zinc-400 dark:focus-within:border-zinc-500 focus-within:ring-2 focus-within:ring-brand-500/15 transition-all">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={placeholder}
          aria-label="Message input"
          className="flex-1 resize-none bg-transparent text-[15px] leading-6 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none max-h-[180px] py-1"
        />

        {isGenerating ? (
          <button
            type="button"
            onClick={onStop}
            title="Stop generating"
            aria-label="Stop generating"
            className="shrink-0 h-9 w-9 rounded-xl flex items-center justify-center bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300 transition-colors"
          >
            <Square size={14} fill="currentColor" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSend}
            disabled={!canSend}
            title="Send message"
            aria-label="Send message"
            className={`shrink-0 h-9 w-9 rounded-xl flex items-center justify-center transition-all ${
              canSend
                ? 'bg-brand-500 hover:bg-brand-600 text-white shadow-sm'
                : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-400 dark:text-zinc-500 cursor-not-allowed'
            }`}
          >
            <ArrowUp size={18} strokeWidth={2.4} />
          </button>
        )}
      </div>

      <p className="mt-2 text-center text-[11px] text-zinc-400 dark:text-zinc-500">
        NOVA AI can make mistakes. Verify important information.
      </p>
    </div>
  );
};

export default ChatInput;
