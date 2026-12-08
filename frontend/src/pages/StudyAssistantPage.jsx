import { useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  Check,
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
import { extractErrorMessage, learningApi } from '../services/api';

const SUBJECTS = ['Java', 'DBMS', 'OS', 'CN', 'DSA', 'IoT', 'General CS'];
const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];
const STUDY_MODES = [
  { id: 'explain', label: 'Simple Explanation' },
  { id: 'short_notes', label: 'Short Notes' },
  { id: 'detailed_notes', label: 'Detailed Notes' },
  { id: 'summarize_chapter', label: 'Chapter Summary' },
  { id: 'examples', label: 'Explain with Examples' },
  { id: 'mcq', label: 'MCQs + Answers' },
  { id: 'quiz', label: 'Practice Quiz' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'revision_notes', label: 'Revision Sheet' },
];

const StudyAssistantPage = () => {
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

  const [subject, setSubject] = useState('DBMS');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [mode, setMode] = useState('explain');
  const [topic, setTopic] = useState('');
  const [content, setContent] = useState('');
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedToVault, setSavedToVault] = useState(false);

  const activeContent = streamingContent || result;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!topic.trim() && !content.trim()) {
      setError('Please enter a topic or paste chapter notes.');
      return;
    }
    setResult('');
    setSavedToVault(false);
    await runStream({
      endpoint: '/ai/study',
      body: {
        subject,
        difficulty,
        mode,
        topic: topic.trim(),
        content: content.trim(),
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

  const handleDownloadNotes = () => {
    if (!activeContent) return;
    const blob = new Blob([activeContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nova-study-${subject.toLowerCase()}-${mode}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveToVault = async () => {
    if (!activeContent || savedToVault) return;
    try {
      await learningApi.createNote({
        title: topic.trim() || `${subject} Study Notes`,
        subject,
        content: activeContent,
        source: 'study',
        timeSpentMinutes: 15,
      });
      setSavedToVault(true);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save note to Knowledge Base.'));
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="h-10 w-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
            <BookOpen size={20} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              AI Study Assistant
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              Master Java, DBMS, OS, CN, DSA, and IoT with notes, MCQs, flashcards, and quizzes.
            </p>
          </div>
        </div>

        {/* Mode Pills */}
        <div className="flex flex-wrap gap-2">
          {STUDY_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                mode === m.id
                  ? 'bg-brand-500 text-white border-brand-500 shadow-sm'
                  : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700/80 hover:border-zinc-300 dark:hover:border-zinc-600'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    className={`py-2.5 rounded-xl text-xs font-medium border transition-colors ${
                      difficulty === level
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-transparent'
                        : 'bg-white dark:bg-[#2a2a2a] text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Topic / Chapter Name
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Database Normalization (1NF, 2NF, 3NF, BCNF) or Virtual Memory & Paging"
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Optional Chapter Text / Syllabus Reference
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste textbook paragraphs or lecture notes to focus on..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </div>

          <div>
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
                Generate Study Material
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
                {subject} • {difficulty}
              </span>
              {activeContent && !isGenerating && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveToVault}
                    disabled={savedToVault}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:text-emerald-500"
                  >
                    <BookMarked size={13} />
                    {savedToVault ? 'Saved to Vault' : 'Save Note'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadNotes}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <Download size={13} />
                    Download MD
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

export default StudyAssistantPage;
