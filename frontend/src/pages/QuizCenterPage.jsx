import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { extractErrorMessage, learningApi } from '../services/api';

const SUBJECTS = ['Java', 'DBMS', 'OS', 'CN', 'DSA', 'OOP', 'IoT'];
const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

const QuizCenterPage = () => {
  const { selectedModel } = useSettings();

  const [subject, setSubject] = useState('Java');
  const [topic, setTopic] = useState('Collections & Multithreading');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [count, setCount] = useState(5);

  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [startedAt, setStartedAt] = useState(null);
  const [gradedAttempt, setGradedAttempt] = useState(null);
  const [history, setHistory] = useState([]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await learningApi.getQuizHistory();
      setHistory(res.data?.attempts || []);
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleGenerateQuiz = async (e) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError('Please enter a quiz topic.');
      return;
    }

    setGenerating(true);
    setError('');
    setGradedAttempt(null);

    try {
      const res = await learningApi.generateQuiz({
        subject,
        topic: topic.trim(),
        difficulty,
        count: Number(count),
        model: selectedModel || undefined,
      });
      const quiz = res.data?.quiz;
      setActiveQuiz(quiz);
      setAnswers(new Array(quiz.questions.length).fill(-1));
      setStartedAt(Date.now());
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate AI quiz.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setSubmitting(true);
    setError('');

    const durationMinutes = Math.max(
      1,
      Math.round((Date.now() - (startedAt || Date.now())) / 60000)
    );

    try {
      const res = await learningApi.submitQuiz({
        subject: activeQuiz.subject,
        topic: activeQuiz.topic,
        difficulty: activeQuiz.difficulty,
        questions: activeQuiz.questions,
        answers,
        durationMinutes,
      });
      setGradedAttempt(res.data?.attempt);
      setActiveQuiz(null);
      loadHistory();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to submit quiz.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="h-10 w-10 rounded-xl bg-teal-500/15 text-teal-500 flex items-center justify-center">
            <ClipboardCheck size={20} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              AI Quiz Center
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              Take interactive AI-generated CS quizzes—scores and weak topics sync directly to your Dashboard.
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        {/* Generator Form */}
        {!activeQuiz && (
          <form
            onSubmit={handleGenerateQuiz}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 space-y-4 shadow-sm"
          >
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Generate a New Quiz
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Questions</label>
                <select
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
                >
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Topic</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Normalization & Indexing"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-medium"
            >
              {generating ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Generating Quiz...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  Start AI Quiz
                </>
              )}
            </button>
          </form>
        )}

        {/* Active Quiz Runner */}
        {activeQuiz && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                {activeQuiz.subject}: {activeQuiz.topic} ({activeQuiz.difficulty})
              </h2>
              <button
                type="button"
                onClick={() => setActiveQuiz(null)}
                className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                Cancel Quiz
              </button>
            </div>

            {activeQuiz.questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 space-y-3"
              >
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {qIdx + 1}. {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[qIdx] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) =>
                            prev.map((a, idx) => (idx === qIdx ? optIdx : a))
                          )
                        }
                        className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition-colors ${
                          selected
                            ? 'border-brand-500 bg-brand-500/12 text-brand-600 dark:text-emerald-400 font-medium'
                            : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/70'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}. {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={handleSubmitQuiz}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Grading...
                </>
              ) : (
                'Submit & Grade Quiz'
              )}
            </button>
          </div>
        )}

        {/* Graded Attempt Review */}
        {gradedAttempt && (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Quiz Result: {gradedAttempt.correctAnswers}/{gradedAttempt.totalQuestions} ({gradedAttempt.accuracy}%)
                </h2>
                <p className="text-xs text-zinc-500">
                  {gradedAttempt.subject} • {gradedAttempt.topic} • Saved to your analytics
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradedAttempt(null)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-emerald-400"
              >
                <RotateCcw size={13} />
                Take Another Quiz
              </button>
            </div>

            <div className="space-y-3">
              {gradedAttempt.questions.map((q, idx) => {
                const correct = q.selectedIndex === q.correctIndex;
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#232323] space-y-1.5"
                  >
                    <div className="flex items-start gap-2">
                      {correct ? (
                        <CheckCircle2 size={17} className="text-emerald-500 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle size={17} className="text-red-500 shrink-0 mt-0.5" />
                      )}
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {idx + 1}. {q.question}
                      </p>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 pl-6">
                      Correct answer:{' '}
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {q.options[q.correctIndex]}
                      </span>
                      {!correct && q.selectedIndex >= 0 && (
                        <>
                          {' '}
                          • Your answer:{' '}
                          <span className="text-red-500">{q.options[q.selectedIndex]}</span>
                        </>
                      )}
                    </p>
                    {q.explanation && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 pl-6">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Past Quiz History */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Recent Quiz Attempts ({history.length})
          </h2>
          {history.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No completed quizzes yet. Generate your first quiz above!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {history.map((att) => (
                <div
                  key={att._id}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {att.subject}: {att.topic}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {att.correctAnswers}/{att.totalQuestions} correct • {att.difficulty}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-bold px-2.5 py-1 rounded-lg ${
                      att.accuracy >= 75
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {att.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizCenterPage;
