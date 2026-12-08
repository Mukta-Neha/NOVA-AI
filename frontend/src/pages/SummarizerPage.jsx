import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileText,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import MarkdownRenderer from '../components/MarkdownRenderer';
import TypingIndicator from '../components/TypingIndicator';
import { useSettings } from '../context/SettingsContext';
import { useChatStream } from '../hooks/useChatStream';

const SUMMARY_STYLES = [
  { id: 'short', label: 'Short Summary', desc: 'Concise 1-2 paragraphs + takeaways' },
  { id: 'detailed', label: 'Detailed Summary', desc: 'Comprehensive section breakdown' },
  { id: 'bullet_points', label: 'Bullet Points', desc: 'Structured scannable notes' },
  { id: 'exam_notes', label: 'Exam Prep Notes', desc: 'Definitions, points & exam Qs' },
  { id: 'simple', label: 'Simple Language', desc: 'Plain-English explanation' },
];

const SummarizerPage = () => {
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

  const [style, setStyle] = useState('short');
  const [text, setText] = useState('');
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);

  const wordCount = useMemo(() => {
    const trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [text]);

  const activeContent = streamingContent || result;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (text.trim().length < 20) {
      setError('Please paste at least 20 characters of text to summarize.');
      return;
    }

    setResult('');
    await runStream({
      endpoint: '/ai/summarize',
      body: {
        style,
        text: text.trim(),
        model: selectedModel || undefined,
      },
      onComplete: (finalContent) => setResult(finalContent),
    });
  };

  const handleCopy = async () => {
    if (!activeContent) return;
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleDownload = () => {
    if (!activeContent) return;
    const blob = new Blob([activeContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nova-summary-${style}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="h-10 w-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
            <FileText size={20} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              AI Text Summarizer
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              Distill long articles, documentation, or lecture transcripts into clear summaries and exam notes.
            </p>
          </div>
        </div>

        {/* Style Selector */}
        <div className="flex flex-wrap gap-2">
          {SUMMARY_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStyle(s.id)}
              title={s.desc}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                style === s.id
                  ? 'bg-brand-500 text-white border-brand-500 shadow-sm'
                  : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700/80 hover:border-zinc-300 dark:hover:border-zinc-600'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Source Text
              </label>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                {wordCount} words • {text.length.toLocaleString()} / 35,000 chars
              </span>
            </div>
            <textarea
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste your article, research paper excerpt, chapter, or notes here..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </div>

          <div className="flex items-center gap-3">
            {isGenerating ? (
              <button
                type="button"
                onClick={stopStream}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium"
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
                Summarize Text
              </button>
            )}
            {text.length > 0 && !isGenerating && (
              <button
                type="button"
                onClick={() => {
                  setText('');
                  setResult('');
                }}
                className="px-3 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                Clear text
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

        {(isWaitingFirstToken || activeContent) && (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Summary Output
              </span>
              {activeContent && !isGenerating && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownload}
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
                        <span>Copy</span>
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

export default SummarizerPage;
