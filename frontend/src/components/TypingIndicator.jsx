import { Sparkles } from 'lucide-react';

const TypingIndicator = () => {
  return (
    <div className="flex items-start gap-3.5 py-2">
      <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-sm">
        <Sparkles size={15} />
      </div>
      <div className="flex items-center gap-1.5 pt-2.5 px-1" aria-label="Mini ChatGPT is thinking">
        <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-pulse-dot-1" />
        <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-pulse-dot-2" />
        <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-pulse-dot-3" />
      </div>
    </div>
  );
};

export default TypingIndicator;
