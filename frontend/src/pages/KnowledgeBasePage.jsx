import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  FileText,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { extractErrorMessage, learningApi } from '../services/api';

const SUBJECTS = ['All', 'Java', 'DSA', 'DBMS', 'OS', 'CN', 'OOP', 'IoT', 'General CS'];

const KnowledgeBasePage = () => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [selectedNote, setSelectedNote] = useState(null);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Java');
  const [content, setContent] = useState('');

  const fetchNotes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await learningApi.getNotes({
        q: query.trim() || undefined,
        subject: subjectFilter !== 'All' ? subjectFilter : undefined,
      });
      setNotes(res.data?.notes || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load knowledge base notes.'));
    } finally {
      setLoading(false);
    }
  }, [query, subjectFilter]);

  useEffect(() => {
    const t = setTimeout(fetchNotes, 200);
    return () => clearTimeout(t);
  }, [fetchNotes]);

  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setError('');
    try {
      const res = await learningApi.createNote({
        title: title.trim(),
        subject,
        content: content.trim(),
        source: 'manual',
      });
      setNotes((prev) => [res.data.note, ...prev]);
      setSelectedNote(res.data.note);
      setTitle('');
      setContent('');
      setShowCreate(false);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save note.'));
    }
  };

  const handleDeleteNote = async (id) => {
    try {
      await learningApi.deleteNote(id);
      setNotes((prev) => prev.filter((n) => n._id !== id));
      if (selectedNote?._id === id) setSelectedNote(null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete note.'));
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-violet-500/15 text-violet-500 flex items-center justify-center">
              <BookMarked size={20} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Knowledge Base
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                Your personal Markdown study vault—organize CS notes, summaries, and revision sheets.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/tools/study"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <BookOpen size={14} />
              Study Assistant
            </Link>
            <Link
              to="/tools/summarize"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <FileText size={14} />
              Text Summarizer
            </Link>
            <button
              type="button"
              onClick={() => setShowCreate((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-medium"
            >
              <Plus size={14} />
              New Note
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={handleCreateNote}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 space-y-3 shadow-sm"
          >
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Add Study Note
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Note title (e.g., ACID Properties in DBMS)"
                className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
              />
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
              >
                {SUBJECTS.filter((s) => s !== 'All').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={6}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your Markdown notes here..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525] text-sm"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-medium"
              >
                Save to Vault
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-xl text-xs text-zinc-500"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes by title, subject, or content..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1b1b1b] text-sm"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1b1b1b] text-sm"
          >
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Notes Grid + Reader */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="space-y-2.5">
            {loading ? (
              [1, 2, 3].map((n) => (
                <div key={n} className="h-20 rounded-xl bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
              ))
            ) : notes.length === 0 ? (
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 text-center">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No notes found. Create a note or generate notes in Study Assistant!
                </p>
              </div>
            ) : (
              notes.map((n) => (
                <div
                  key={n._id}
                  onClick={() => setSelectedNote(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setSelectedNote(n);
                  }}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    selectedNote?._id === n._id
                      ? 'border-brand-500 bg-brand-500/8'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {n.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {n.subject} • {new Date(n.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteNote(n._id);
                      }}
                      className="p-1 text-zinc-400 hover:text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 min-h-[280px]">
            {selectedNote ? (
              <div>
                <div className="pb-3 mb-4 border-b border-zinc-200 dark:border-zinc-800">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                    {selectedNote.subject}
                  </span>
                  <h2 className="mt-2 text-lg font-bold text-zinc-900 dark:text-zinc-100">
                    {selectedNote.title}
                  </h2>
                </div>
                <MarkdownRenderer content={selectedNote.content} />
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-center py-12">
                <p className="text-sm text-zinc-400">
                  Select a note on the left to read it here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default KnowledgeBasePage;
