import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { extractErrorMessage, learningApi } from '../services/api';

const DSA_TOPICS = [
  'Arrays',
  'Strings',
  'Linked List',
  'Stack & Queue',
  'Trees & BST',
  'Graphs',
  'Recursion & Backtracking',
  'Dynamic Programming',
  'Sorting & Searching',
  'Hashing & Two Pointers',
];

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const LANGUAGES = ['Java', 'Python', 'C++', 'JavaScript', 'C'];

const DsaProgressPage = () => {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterTopic, setFilterTopic] = useState('All');

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('Arrays');
  const [difficulty, setDifficulty] = useState('Medium');
  const [status, setStatus] = useState('solved');
  const [language, setLanguage] = useState('Java');
  const [timeSpentMinutes, setTimeSpentMinutes] = useState(25);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchProblems = useCallback(async () => {
    try {
      setLoading(true);
      const res = await learningApi.getDsa();
      setProblems(res.data?.problems || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load DSA problems.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProblems();
  }, [fetchProblems]);

  const stats = useMemo(() => {
    const solved = problems.filter((p) => p.status === 'solved').length;
    const easy = problems.filter((p) => p.status === 'solved' && p.difficulty === 'Easy').length;
    const medium = problems.filter((p) => p.status === 'solved' && p.difficulty === 'Medium').length;
    const hard = problems.filter((p) => p.status === 'solved' && p.difficulty === 'Hard').length;
    return { total: problems.length, solved, easy, medium, hard };
  }, [problems]);

  const visibleProblems = useMemo(() => {
    if (filterTopic === 'All') return problems;
    return problems.filter((p) => p.topic === filterTopic);
  }, [problems, filterTopic]);

  const handleAddProblem = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await learningApi.createDsa({
        title: title.trim(),
        topic,
        difficulty,
        status,
        language,
        timeSpentMinutes: Number(timeSpentMinutes) || 25,
        notes: notes.trim(),
      });
      setProblems((prev) => [res.data.problem, ...prev]);
      setTitle('');
      setNotes('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to log DSA problem.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, nextStatus) => {
    try {
      const res = await learningApi.updateDsa(id, { status: nextStatus });
      setProblems((prev) => prev.map((p) => (p._id === id ? res.data.problem : p)));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update problem status.'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await learningApi.deleteDsa(id);
      setProblems((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete entry.'));
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
              <Target size={20} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                DSA Progress Tracker
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                Log solved problems, track difficulty balance, and feed real metrics to your dashboard.
              </p>
            </div>
          </div>

          <Link
            to="/tools/code"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 self-start sm:self-auto"
          >
            <Code2 size={14} />
            Solve with Coding Assistant
          </Link>
        </div>

        {/* Summary Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-4">
            <p className="text-xs text-zinc-500">Total Solved</p>
            <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {stats.solved} / {stats.total}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-4">
            <p className="text-xs text-emerald-600 dark:text-emerald-400">Easy Solved</p>
            <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.easy}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-4">
            <p className="text-xs text-amber-600 dark:text-amber-400">Medium Solved</p>
            <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.medium}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-4">
            <p className="text-xs text-rose-600 dark:text-rose-400">Hard Solved</p>
            <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">{stats.hard}</p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        {/* Log New Problem Form */}
        <form
          onSubmit={handleAddProblem}
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 space-y-4 shadow-sm"
        >
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Log DSA Problem
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Problem name (e.g., Two Sum, LRU Cache)"
              className="lg:col-span-2 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
            />
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
            >
              {DSA_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
            >
              <option value="solved">Solved</option>
              <option value="attempted">Attempted</option>
              <option value="needs_revision">Needs Revision</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={600}
                value={timeSpentMinutes}
                onChange={(e) => setTimeSpentMinutes(e.target.value)}
                title="Time spent (minutes)"
                className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
              />
            </div>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key approach / time & space complexity notes (optional)"
            className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
          />

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium"
          >
            <Plus size={15} />
            Add Problem
          </button>
        </form>

        {/* Filter & List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Practice Log ({visibleProblems.length})
            </h2>
            <select
              value={filterTopic}
              onChange={(e) => setFilterTopic(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#252525] text-xs"
            >
              <option value="All">All Topics</option>
              {DSA_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-16 rounded-xl bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
              ))}
            </div>
          ) : visibleProblems.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-8 text-center">
              <CheckCircle2 size={24} className="mx-auto text-zinc-400 mb-2" />
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No DSA problems logged yet. Add your first problem above!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleProblems.map((p) => (
                <div
                  key={p._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {p.title}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                        {p.topic}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                          p.difficulty === 'Easy'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : p.difficulty === 'Hard'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {p.difficulty}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {p.language} • {p.timeSpentMinutes}m
                      </span>
                    </div>
                    {p.notes && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                        {p.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={p.status}
                      onChange={(e) => handleStatusChange(p._id, e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs"
                    >
                      <option value="solved">Solved</option>
                      <option value="attempted">Attempted</option>
                      <option value="needs_revision">Needs Revision</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDelete(p._id)}
                      aria-label="Delete DSA problem"
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DsaProgressPage;
