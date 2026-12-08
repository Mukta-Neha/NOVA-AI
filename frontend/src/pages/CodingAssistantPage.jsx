import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  Download,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import MarkdownRenderer from '../components/MarkdownRenderer';
import TypingIndicator from '../components/TypingIndicator';
import { useSettings } from '../context/SettingsContext';
import { useChatStream } from '../hooks/useChatStream';

const LANGUAGES = [
  'Java',
  'Python',
  'C',
  'C++',
  'JavaScript',
  'HTML',
  'CSS',
  'SQL',
  'React',
  'Node.js',
];

const MODES = [
  { id: 'generate', label: 'Generate Code', desc: 'Write clean code from requirements' },
  { id: 'explain', label: 'Explain Line-by-Line', desc: 'Understand how code works' },
  { id: 'debug', label: 'Debug Errors', desc: 'Find and fix bugs cleanly' },
  { id: 'optimize', label: 'Optimize Solution', desc: 'Improve time & space complexity' },
  { id: 'dsa', label: 'DSA Approaches', desc: 'Brute-force → Better → Optimal' },
  { id: 'interview_questions', label: 'Coding Interview Qs', desc: 'Practice interview problems' },
  { id: 'convert', label: 'Convert Language', desc: 'Translate between languages' },
];

const CodingAssistantPage = () => {
  const { selectedModel } = useSettings();
  const {
    isGenerating,
    isWaitingFirstToken,
    streamingContent,
    error,
    setError,
    runStream,
    stopStream,
  } = useChatStream();

  const [mode, setMode] = useState('generate');
  const [language, setLanguage] = useState('JavaScript');
  const [targetLanguage, setTargetLanguage] = useState('Python');
  const [prompt, setPrompt] = useState('');
  const [code, setCode] = useState('');
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);

  const activeContent = streamingContent || result;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim() && !code.trim()) {
      setError('Please enter a prompt or paste your source code.');
      return;
    }

    setResult('');
    await runStream({
      endpoint: '/ai/code',
      body: {
        mode,
        language,
        targetLanguage,
        prompt: prompt.trim(),
        code: code.trim(),
        model: selectedModel || undefined,
      },
      onComplete: (finalContent) => {
        setResult(finalContent);
      },
    });
  };

  const handleCopy = async () => {
    if (!activeContent) return;
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadOutput = () => {
    if (!activeContent) return;
    const blob = new Blob([activeContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nova-coding-${mode}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Intro Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
              <Code2 size={20} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                AI Coding Assistant
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                Generate, debug, optimize, convert code, and master DSA complexity analysis.
              </p>
            </div>
          </div>
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 self-start sm:self-auto">
            Static analysis &amp; generation (no live code execution)
          </span>
        </div>

        {/* Mode Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                mode === m.id
                  ? 'bg-brand-500 text-white border-brand-500 shadow-sm'
                  : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700/80 hover:border-zinc-300 dark:hover:border-zinc-600'
              }`}
              title={m.desc}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                {mode === 'convert' ? 'Source Language' : 'Programming Language / Stack'}
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            {mode === 'convert' && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Target Language
                </label>
                <select
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Prompt / Problem Description
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                mode === 'dsa'
                  ? 'e.g., Given an array of integers, find the maximum subarray sum (Kadane’s Algorithm).'
                  : mode === 'interview_questions'
                  ? 'e.g., Linked Lists and Binary Trees medium-level placement questions.'
                  : 'Describe what you want to build, fix, or understand...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </div>

          {(mode === 'explain' ||
            mode === 'debug' ||
            mode === 'optimize' ||
            mode === 'convert' ||
            code.trim().length > 0) && (
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Source Code (Optional / Paste Code Here)
              </label>
              <textarea
                rows={7}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Paste your code snippet here..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#191919] font-mono text-xs sm:text-[13px] leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
            </div>
          )}

          {!(
            mode === 'explain' ||
            mode === 'debug' ||
            mode === 'optimize' ||
            mode === 'convert' ||
            code.trim().length > 0
          ) && (
            <button
              type="button"
              onClick={() => setCode(' ')}
              className="text-xs text-brand-600 dark:text-emerald-400 hover:underline"
            >
              + Paste existing code for context
            </button>
          )}

          <div className="flex items-center gap-3">
            {isGenerating ? (
              <button
                type="button"
                onClick={stopStream}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium hover:opacity-90 transition-opacity"
              >
                <Square size={14} fill="currentColor" />
                Stop Generation
              </button>
            ) : (
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium shadow-sm transition-colors"
              >
                <Sparkles size={16} />
                Run Coding Assistant
              </button>
            )}
          </div>
        </form>

        {error && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            <div className="flex items-start gap-2.5">
              <AlertCircle size={17} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <button type="button" onClick={() => setError('')}>
              <X size={15} />
            </button>
          </div>
        )}

        {/* Output Panel */}
        {(isWaitingFirstToken || activeContent) && (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Assistant Output
              </span>
              {activeContent && !isGenerating && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadOutput}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <Download size={13} />
                    Export MD
                  </button>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {copied ? (
                      <>
                        <Check size={13} className="text-emerald-500" />
                        <span className="text-emerald-500">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} />
                        <span>Copy all</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {isWaitingFirstToken ? (
              <TypingIndicator />
            ) : (
              <div>
                <MarkdownRenderer content={activeContent} />
                {isGenerating && (
                  <span className="inline-block w-2 h-4 ml-1 align-middle bg-brand-500 animate-pulse rounded-sm" />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CodingAssistantPage;
