import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Check,
  Copy,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import MarkdownRenderer from '../components/MarkdownRenderer';
import MessageBubble from '../components/MessageBubble';
import TypingIndicator from '../components/TypingIndicator';
import ChatInput from '../components/ChatInput';
import { useSettings } from '../context/SettingsContext';
import { useChatStream } from '../hooks/useChatStream';

const CATEGORIES = [
  'HR Interview',
  'Technical Interview',
  'Coding Interview',
  'Behavioral Interview',
  'Company Preparation',
];

const TOPICS = [
  'HR',
  'Technical',
  'Java',
  'DSA',
  'DBMS',
  'OS',
  'CN',
  'OOP',
  'Project-based',
  'Aptitude',
];

const INTERVIEW_MODES = [
  { id: 'questions', label: 'Practice Questions' },
  { id: 'answers', label: 'Model Answers' },
  { id: 'mock_chat', label: 'Interactive Mock Interview' },
  { id: 'feedback', label: 'Evaluate My Answer' },
];

const InterviewPrepPage = () => {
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

  const [category, setCategory] = useState('Technical Interview');
  const [topic, setTopic] = useState('Java');
  const [mode, setMode] = useState('questions');
  const [prompt, setPrompt] = useState('');
  const [userAnswer, setUserAnswer] = useState('');
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);

  // Interactive mock interview chat state
  const [mockMessages, setMockMessages] = useState([]);
  const [mockInput, setMockInput] = useState('');
  const mockEndRef = useRef(null);

  useEffect(() => {
    mockEndRef.current?.scrollIntoView({ behavior: isGenerating ? 'auto' : 'smooth' });
  }, [mockMessages, streamingContent, isWaitingFirstToken, isGenerating]);

  const activeContent = streamingContent || result;

  const handleRunStandard = async (e) => {
    e.preventDefault();
    if (!prompt.trim() && !userAnswer.trim()) {
      setError('Please enter a topic, question, or your answer.');
      return;
    }

    setResult('');
    await runStream({
      endpoint: '/ai/interview',
      body: {
        category,
        topic,
        mode,
        prompt: prompt.trim(),
        userAnswer: userAnswer.trim(),
        model: selectedModel || undefined,
      },
      onComplete: (finalContent) => setResult(finalContent),
    });
  };

  const handleStartMockInterview = async () => {
    const startMsg =
      prompt.trim() ||
      `Start a ${category} mock interview focusing on ${topic} for a B.Tech IT Software Engineer fresher role. Ask me your first question.`;
    const initialHistory = [{ role: 'user', content: startMsg }];
    setMockMessages(initialHistory);

    await runStream({
      endpoint: '/ai/interview',
      body: {
        category,
        topic,
        mode: 'mock_chat',
        history: initialHistory,
        model: selectedModel || undefined,
      },
      onComplete: (finalContent) => {
        setMockMessages((prev) => [
          ...prev,
          { role: 'assistant', content: finalContent, timestamp: new Date().toISOString() },
        ]);
      },
    });
  };

  const handleSendMockReply = async () => {
    const text = mockInput.trim();
    if (!text || isGenerating) return;
    setMockInput('');

    const nextHistory = [
      ...mockMessages,
      { role: 'user', content: text, timestamp: new Date().toISOString() },
    ];
    setMockMessages(nextHistory);

    await runStream({
      endpoint: '/ai/interview',
      body: {
        category,
        topic,
        mode: 'mock_chat',
        history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        model: selectedModel || undefined,
      },
      onComplete: (finalContent) => {
        setMockMessages((prev) => [
          ...prev,
          { role: 'assistant', content: finalContent, timestamp: new Date().toISOString() },
        ]);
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
      // Ignore
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Header */}
          <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div className="h-10 w-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
              <Briefcase size={20} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                AI Interview Preparation
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                Practice HR, Technical, Coding, Behavioral &amp; Company interviews with live mock sessions and feedback.
              </p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex flex-wrap gap-2">
            {INTERVIEW_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  setError('');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  mode === m.id
                    ? 'bg-brand-500 text-white border-brand-500 shadow-sm'
                    : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700/80'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Category & Focus Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Interview Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Topic / Subject Area
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mode === 'mock_chat' ? (
            <div className="space-y-4">
              {mockMessages.length === 0 ? (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#1a1a1a] p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                      Optional Target Role / Company / Project Context
                    </label>
                    <input
                      type="text"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="e.g., Full-Stack MERN Developer role at a product-based company"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleStartMockInterview}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium shadow-sm transition-colors"
                  >
                    <Sparkles size={16} />
                    Start Mock Interview
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Live Mock Session: {category} ({topic})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        stopStream();
                        setMockMessages([]);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-brand-500"
                    >
                      <RotateCcw size={13} />
                      Restart Session
                    </button>
                  </div>

                  <div className="space-y-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-4 sm:p-5">
                    {mockMessages.map((msg, idx) => (
                      <MessageBubble key={idx} message={msg} />
                    ))}
                    {isWaitingFirstToken && <TypingIndicator />}
                    {streamingContent && (
                      <MessageBubble
                        message={{ role: 'assistant', content: streamingContent }}
                        isStreaming
                      />
                    )}
                    <div ref={mockEndRef} />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleRunStandard} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  {mode === 'feedback'
                    ? 'Interview Question Asked'
                    : 'Target Company / Role / Specific Question'}
                </label>
                <textarea
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={
                    mode === 'questions'
                      ? 'e.g., Freshers SDE placement round covering OOP, Collections, and Multithreading'
                      : mode === 'answers'
                      ? 'e.g., Explain polymorphism in Java with real-world and code examples.'
                      : 'e.g., Tell me about a challenging bug you solved in your project.'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                />
              </div>

              {mode === 'feedback' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Your Answer (for AI Evaluation &amp; Improved Sample)
                  </label>
                  <textarea
                    rows={5}
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    placeholder="Write or paste your answer here..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                  />
                </div>
              )}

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
                    {mode === 'feedback' ? 'Evaluate My Answer' : 'Generate'}
                  </button>
                )}
              </div>
            </form>
          )}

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

          {mode !== 'mock_chat' && (isWaitingFirstToken || activeContent) && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 shadow-sm">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-200 dark:border-zinc-800">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {category} • {topic}
                </span>
                {activeContent && !isGenerating && (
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

      {mode === 'mock_chat' && mockMessages.length > 0 && (
        <footer className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#212121]">
          <ChatInput
            value={mockInput}
            onChange={setMockInput}
            onSend={handleSendMockReply}
            onStop={stopStream}
            isGenerating={isGenerating}
            placeholder="Type your interview answer... (Enter to submit)"
          />
        </footer>
      )}
    </div>
  );
};

export default InterviewPrepPage;
