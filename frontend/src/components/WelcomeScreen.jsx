import { Link } from 'react-router-dom';
import {
  BookOpen,
  Briefcase,
  Code2,
  FileText,
  FileUp,
  GraduationCap,
  Sparkles,
  Terminal,
} from 'lucide-react';

const PROMPT_SUGGESTIONS = [
  {
    icon: Code2,
    label: 'Explain a programming concept.',
    prompt:
      'Explain how recursion and dynamic programming differ with a clear example in JavaScript or Python.',
  },
  {
    icon: Terminal,
    label: 'Help me solve a coding problem.',
    prompt:
      'Help me solve the Two Sum problem with brute-force, better, and optimal approaches plus time and space complexity.',
  },
  {
    icon: Briefcase,
    label: 'Prepare me for a technical interview.',
    prompt:
      'Ask me 5 important DBMS and OOP interview questions for a Software Engineer placement interview, with concise model answers.',
  },
  {
    icon: FileText,
    label: 'Summarize a long document.',
    prompt:
      'How can I structure a concise executive summary and bullet-point study notes from a long technical article?',
  },
  {
    icon: GraduationCap,
    label: 'Help me understand a difficult subject.',
    prompt:
      'Explain Operating System deadlocks, Coffman conditions, and prevention techniques in simple language with examples.',
  },
];

const TOOL_SHORTCUTS = [
  { to: '/tools/code', label: 'Coding Assistant', icon: Code2 },
  { to: '/tools/study', label: 'Study Assistant', icon: BookOpen },
  { to: '/tools/interview', label: 'Interview Prep', icon: Briefcase },
  { to: '/tools/summarize', label: 'Text Summarizer', icon: FileText },
  { to: '/tools/documents', label: 'Document Q&A', icon: FileUp },
];

const WelcomeScreen = ({ onSelectPrompt }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 py-8 text-center">
      <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-500 flex items-center justify-center text-white shadow-md mb-5">
        <Sparkles size={28} />
      </div>

      <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
        Hello! I&apos;m NOVA AI.
      </h1>
      <p className="mt-2 text-sm sm:text-base text-zinc-500 dark:text-zinc-400 max-w-lg mb-7">
        Your intelligent assistant. How can I help you today?
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full max-w-3xl text-left mb-7">
        {PROMPT_SUGGESTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectPrompt(item.prompt)}
              className="group p-4 rounded-2xl border border-zinc-200 dark:border-zinc-700/70 bg-white dark:bg-[#2a2a2a]/60 hover:bg-zinc-50 dark:hover:bg-[#2f2f2f] hover:border-zinc-300 dark:hover:border-zinc-600 transition-all shadow-sm text-left"
            >
              <div className="flex items-center gap-2.5 mb-1.5">
                <Icon size={16} className="text-brand-500 shrink-0" />
                <span className="text-sm font-medium text-zinc-800 dark:text-zinc-100">
                  {item.label}
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                {item.prompt}
              </p>
            </button>
          );
        })}
      </div>

      {/* Specialized Student & Job Seeker Tools */}
      <div className="flex flex-wrap items-center justify-center gap-2 max-w-2xl">
        {TOOL_SHORTCUTS.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.to}
              to={tool.to}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/70 text-zinc-700 dark:text-zinc-300 hover:border-brand-500/60 hover:text-brand-600 dark:hover:text-emerald-400 transition-colors"
            >
              <Icon size={13} />
              <span>{tool.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default WelcomeScreen;
