import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Map as MapIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { dashboardApi, extractErrorMessage } from '../services/api';

const STATUS_OPTIONS = [
  { id: 'pending', label: 'Pending' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
];

const RoadmapPage = () => {
  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Core CS');
  const [newHours, setNewHours] = useState(10);
  const [newDesc, setNewDesc] = useState('');

  const loadRoadmap = useCallback(async () => {
    try {
      setLoading(true);
      const res = await dashboardApi.getRoadmap();
      setStages(res.data?.roadmap?.stages || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load learning roadmap.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoadmap();
  }, [loadRoadmap]);

  const progressStats = useMemo(() => {
    const total = stages.length;
    const completed = stages.filter((s) => s.status === 'completed').length;
    const inProgress = stages.filter((s) => s.status === 'in_progress').length;
    const pct = total > 0 ? Math.round(((completed + inProgress * 0.5) / total) * 100) : 0;
    return { total, completed, inProgress, pct };
  }, [stages]);

  const persistStages = async (nextStages) => {
    setSaving(true);
    setError('');
    try {
      const res = await dashboardApi.updateRoadmap(nextStages);
      setStages(res.data?.roadmap?.stages || nextStages);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save roadmap changes.'));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (index, status) => {
    const next = stages.map((s, idx) => (idx === index ? { ...s, status } : s));
    persistStages(next);
  };

  const handleNotesBlur = (index, notes) => {
    const next = stages.map((s, idx) => (idx === index ? { ...s, notes } : s));
    persistStages(next);
  };

  const handleDeleteStage = (index) => {
    if (stages.length <= 1) {
      setError('Roadmap must keep at least one learning stage.');
      return;
    }
    const next = stages.filter((_, idx) => idx !== index);
    persistStages(next);
  };

  const handleAddStage = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const next = [
      ...stages,
      {
        title: newTitle.trim(),
        category: newCategory.trim() || 'Custom',
        description: newDesc.trim(),
        status: 'pending',
        targetHours: Number(newHours) || 10,
        notes: '',
      },
    ];
    setNewTitle('');
    setNewDesc('');
    persistStages(next);
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
              <MapIcon size={20} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                My Learning Roadmap
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                Customize milestones, add study notes, and track your placement readiness.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {saving && <Loader2 size={16} className="animate-spin text-brand-500" />}
            <div className="text-right">
              <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {progressStats.pct}% Complete
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {progressStats.completed} of {progressStats.total} stages done
              </p>
            </div>
          </div>
        </div>

        <div className="h-2.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-brand-500 transition-all duration-300"
            style={{ width: `${progressStats.pct}%` }}
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 rounded-2xl bg-zinc-100 dark:bg-zinc-800/70 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3.5">
            {stages.map((stage, idx) => (
              <div
                key={stage._id || idx}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-4 sm:p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 shrink-0">
                      {stage.status === 'completed' ? (
                        <CheckCircle2 size={20} className="text-emerald-500" />
                      ) : stage.status === 'in_progress' ? (
                        <Clock size={20} className="text-amber-500" />
                      ) : (
                        <Circle size={20} className="text-zinc-400" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
                          {stage.title}
                        </h3>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                          {stage.category}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          ~{stage.targetHours || 10} hrs
                        </span>
                      </div>
                      {stage.description && (
                        <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                          {stage.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-start">
                    <select
                      value={stage.status}
                      onChange={(e) => handleStatusChange(idx, e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-100"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteStage(idx)}
                      title="Remove stage"
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  defaultValue={stage.notes || ''}
                  onBlur={(e) => {
                    if (e.target.value !== (stage.notes || '')) {
                      handleNotesBlur(idx, e.target.value);
                    }
                  }}
                  placeholder="Add personal milestone notes (saves automatically on blur)..."
                  className="w-full px-3 py-1.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#232323] text-xs text-zinc-700 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:border-brand-500"
                />
              </div>
            ))}
          </div>
        )}

        {/* Add Custom Roadmap Stage */}
        <form
          onSubmit={handleAddStage}
          className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-[#1a1a1a] p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Add Custom Learning Stage
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Stage title (e.g., Spring Boot)"
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#262626] text-sm"
            />
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Category"
              className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#262626] text-sm"
            />
            <input
              type="number"
              min={1}
              max={200}
              value={newHours}
              onChange={(e) => setNewHours(e.target.value)}
              placeholder="Target hrs"
              className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#262626] text-sm"
            />
          </div>
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short description of topics to cover..."
            className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#262626] text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs sm:text-sm font-medium"
          >
            <Plus size={15} />
            Add Stage
          </button>
        </form>
      </div>
    </div>
  );
};

export default RoadmapPage;
