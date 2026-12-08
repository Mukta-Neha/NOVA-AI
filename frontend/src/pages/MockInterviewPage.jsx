import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Loader2,
  Mic,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import ChatInput from '../components/ChatInput';
import MessageBubble from '../components/MessageBubble';
import TypingIndicator from '../components/TypingIndicator';
import { useSettings } from '../context/SettingsContext';
import { useChatStream } from '../hooks/useChatStream';
import { extractErrorMessage, learningApi } from '../services/api';

const CATEGORIES = [
  'Technical Interview',
  'HR Interview',
  'Coding Interview',
  'Behavioral Interview',
  'Company Preparation',
];

const TOPICS = ['Java', 'DSA', 'DBMS', 'OS', 'CN', 'OOP', 'Project-based', 'HR', 'Aptitude'];

const MockInterviewPage = () => {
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
  const [role, setRole] = useState('Software Engineer (Fresher)');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [startedAt, setStartedAt] = useState(null);
  const [completing, setCompleting] = useState(false);
  const [completedSession, setCompletedSession] = useState(null);
  const [pastSessions, setPastSessions] = useState([]);

  const endRef = useRef(null);

  const loadHistory = useCallback(async () => {
    try {
      const res = await learningApi.getInterviews();
      setPastSessions(res.data?.sessions || []);
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: isGenerating ? 'auto' : 'smooth' });
  }, [messages, streamingContent, isWaitingFirstToken, isGenerating]);

  const handleStart = async () => {
    setError('');
    setCompletedSession(null);
    const startPrompt = `Begin a ${category} mock interview on ${topic} for a ${role} candidate. Ask your first question clearly.`;
    const initialHistory = [{ role: 'user', content: startPrompt }];
    setMessages(initialHistory);
    setStartedAt(Date.now());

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
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: finalContent, timestamp: new Date().toISOString() },
        ]);
      },
    });
  };

  const handleSendAnswer = async () => {
    const text = input.trim();
    if (!text || isGenerating) return;
    setInput('');

    const nextHistory = [
      ...messages,
      { role: 'user', content: text, timestamp: new Date().toISOString() },
    ];
    setMessages(nextHistory);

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
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: finalContent, timestamp: new Date().toISOString() },
        ]);
      },
    });
  };

  const handleCompleteAndScore = async () => {
    if (messages.length < 3) {
      setError('Answer at least one interviewer question before completing and scoring.');
      return;
    }

    setCompleting(true);
    setError('');
    const durationMinutes = Math.max(
      1,
      Math.round((Date.now() - (startedAt || Date.now())) / 60000)
    );

    try {
      const res = await learningApi.completeInterview({
        category,
        topic,
        role,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        durationMinutes,
        model: selectedModel || undefined,
      });
      setCompletedSession(res.data?.session);
      setMessages([]);
      loadHistory();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to score mock interview.'));
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                <Mic size={20} />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  Mock Interview Room
                </h1>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                  Simulate real placement interviews and save AI-evaluated scores to your dashboard.
                </p>
              </div>
            </div>

            {messages.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCompleteAndScore}
                  disabled={completing || isGenerating}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-medium"
                >
                  {completing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Scoring...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} />
                      Complete &amp; Get Score
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopStream();
                    setMessages([]);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-300"
                >
                  <RotateCcw size={13} />
                  Reset
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              <div className="flex items-start gap-2">
                <AlertCircle size={17} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              <button type="button" onClick={() => setError('')}>
                <X size={15} />
              </button>
            </div>
          )}

          {completedSession && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                <Award size={19} />
                <span>
                  Interview Completed — Score: {completedSession.score}/100
                </span>
              </div>
              <p className="text-sm text-zinc-700 dark:text-zinc-200">
                {completedSession.feedback}
              </p>
              {completedSession.weakAreas?.length > 0 && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Focus next on: {completedSession.weakAreas.join(', ')}
                </p>
              )}
            </div>
          )}

          {messages.length === 0 ? (
            <>
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 space-y-4 shadow-sm">
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Configure Mock Interview
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Topic</label>
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
                    >
                      {TOPICS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Target Role</label>
                    <input
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStart}
                  disabled={isGenerating}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium shadow-sm"
                >
                  <Sparkles size={16} />
                  Start Live Mock Interview
                </button>
              </div>

              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Completed Mock Sessions ({pastSessions.length})
                </h2>
                {pastSessions.length === 0 ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    No mock interviews completed yet. Start a session above and click &ldquo;Complete &amp; Get Score&rdquo; when finished.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {pastSessions.map((s) => (
                      <div
                        key={s._id}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {s.category} — {s.topic}
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {s.feedback}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-bold px-3 py-1 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 self-start sm:self-auto">
                          {s.score}/100
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-4 sm:p-5">
              {messages.slice(1).map((msg, idx) => (
                <MessageBubble key={idx} message={msg} />
              ))}
              {isWaitingFirstToken && <TypingIndicator />}
              {streamingContent && (
                <MessageBubble
                  message={{ role: 'assistant', content: streamingContent }}
                  isStreaming
                />
              )}
              <div ref={endRef} />
            </div>
          )}
        </div>
      </div>

      {messages.length > 0 && (
        <footer className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#212121]">
          <ChatInput
            value={input}
            onChange={setInput}
            onSend={handleSendAnswer}
            onStop={stopStream}
            isGenerating={isGenerating}
            placeholder="Answer the interviewer's question... (Enter to submit)"
          />
        </footer>
      )}
    </div>
  );
};

export default MockInterviewPage;
