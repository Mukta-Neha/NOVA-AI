import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bell,
  BookMarked,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Code2,
  FileSearch,
  FileUp,
  Flame,
  GraduationCap,
  Map as MapIcon,
  MessageSquare,
  Mic,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { dashboardApi, extractErrorMessage } from '../services/api';

const RANGE_OPTIONS = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 3 months' },
];

const QUICK_MODULES = [
  {
    title: 'AI Chat',
    description: 'Ask anything with context-aware multi-turn AI.',
    route: '/chat',
    icon: MessageSquare,
    accent: 'text-emerald-500 bg-emerald-500/12',
  },
  {
    title: 'Coding Assistant',
    description: 'Solve and understand code, debug, and optimize DSA.',
    route: '/tools/code',
    icon: Code2,
    accent: 'text-sky-500 bg-sky-500/12',
  },
  {
    title: 'Study Assistant',
    description: 'Learn difficult CS concepts with notes and examples.',
    route: '/tools/study',
    icon: BookOpen,
    accent: 'text-violet-500 bg-violet-500/12',
  },
  {
    title: 'Placement Assistant',
    description: 'Prepare for HR, Technical, and Coding interviews.',
    route: '/tools/interview',
    icon: Briefcase,
    accent: 'text-amber-500 bg-amber-500/12',
  },
  {
    title: 'Resume Analyzer',
    description: 'Get ATS feedback and bullet rewrites for your resume.',
    route: '/tools/resume',
    icon: FileSearch,
    accent: 'text-rose-500 bg-rose-500/12',
  },
  {
    title: 'Quiz Center',
    description: 'Test your knowledge with AI-generated CS quizzes.',
    route: '/quiz',
    icon: ClipboardCheck,
    accent: 'text-teal-500 bg-teal-500/12',
  },
  {
    title: 'Document Assistant',
    description: 'Upload PDFs or notes and ask grounded questions.',
    route: '/tools/documents',
    icon: FileUp,
    accent: 'text-indigo-500 bg-indigo-500/12',
  },
  {
    title: 'Learning Roadmap',
    description: 'Track and customize your placement learning goals.',
    route: '/roadmap',
    icon: MapIcon,
    accent: 'text-cyan-500 bg-cyan-500/12',
  },
];

const PIE_COLORS = ['#10a37f', '#0ea5e9', '#8b5cf6', '#f59e0b'];

const getGreetingPeriod = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
};

const getUserInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatRelativeTime = (ts) => {
  if (!ts) return '';
  const diffMs = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
};

const EmptyChartState = ({ message, ctaLabel, ctaRoute }) => (
  <div className="h-56 flex flex-col items-center justify-center text-center px-4">
    <TrendingUp size={24} className="text-zinc-400 dark:text-zinc-600 mb-2" />
    <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs">{message}</p>
    {ctaLabel && ctaRoute && (
      <Link
        to={ctaRoute}
        className="mt-2.5 text-xs font-medium text-brand-600 dark:text-emerald-400 hover:underline"
      >
        {ctaLabel} →
      </Link>
    )}
  </div>
);

const ActivityTypeIcon = ({ type }) => {
  if (type === 'dsa') return <Target size={15} className="text-sky-500" />;
  if (type === 'quiz') return <ClipboardCheck size={15} className="text-teal-500" />;
  if (type === 'interview') return <Mic size={15} className="text-amber-500" />;
  if (type === 'study') return <BookMarked size={15} className="text-violet-500" />;
  return <MessageSquare size={15} className="text-emerald-500" />;
};

const DashboardPage = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [range, setRange] = useState('7d');
  const [overview, setOverview] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [recSource, setRecSource] = useState('onboarding');
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingRecs, setLoadingRecs] = useState(true);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  // Daily goals inline controls
  const [newTaskText, setNewTaskText] = useState('');
  const [editingTargets, setEditingTargets] = useState(false);
  const [dsaTargetInput, setDsaTargetInput] = useState(2);
  const [studyTargetInput, setStudyTargetInput] = useState(60);
  const [savingGoal, setSavingGoal] = useState(false);

  const fetchOverview = useCallback(async (selectedRange) => {
    try {
      setLoadingOverview(true);
      setError('');
      const res = await dashboardApi.getOverview(selectedRange);
      setOverview(res.data);
      if (res.data?.dailyGoal) {
        setDsaTargetInput(res.data.dailyGoal.dsaTarget);
        setStudyTargetInput(res.data.dailyGoal.studyMinutesTarget);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const fetchRecommendations = useCallback(async () => {
    try {
      setLoadingRecs(true);
      const res = await dashboardApi.getRecommendations();
      setRecommendations(res.data?.recommendations || []);
      setRecSource(res.data?.source || 'onboarding');
    } catch {
      // Non-fatal
    } finally {
      setLoadingRecs(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview(range);
  }, [range, fetchOverview]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  const currentDateText = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, []);

  const filteredModules = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return QUICK_MODULES;
    return QUICK_MODULES.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
    );
  }, [searchTerm]);

  const filteredActivity = useMemo(() => {
    const list = overview?.recentActivity || [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
    );
  }, [overview?.recentActivity, searchTerm]);

  const handleToggleRoadmapStage = async (stageIndex) => {
    if (!overview?.roadmap?.stages) return;
    const order = ['pending', 'in_progress', 'completed'];
    const updatedStages = overview.roadmap.stages.map((s, idx) => {
      if (idx !== stageIndex) return s;
      const nextStatus = order[(order.indexOf(s.status) + 1) % order.length];
      return { ...s, status: nextStatus };
    });

    try {
      const res = await dashboardApi.updateRoadmap(updatedStages);
      if (res.data?.roadmap) {
        fetchOverview(range);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to update roadmap stage.'));
    }
  };

  const handleSaveDailyTargets = async (e) => {
    e.preventDefault();
    setSavingGoal(true);
    try {
      const res = await dashboardApi.updateGoals({
        dateKey: overview?.dailyGoal?.dateKey,
        dsaTarget: Number(dsaTargetInput),
        studyMinutesTarget: Number(studyTargetInput),
      });
      setOverview((prev) =>
        prev ? { ...prev, dailyGoal: res.data.dailyGoal } : prev
      );
      setEditingTargets(false);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update daily targets.'));
    } finally {
      setSavingGoal(false);
    }
  };

  const handleAddDailyTask = async (e) => {
    e.preventDefault();
    const title = newTaskText.trim();
    if (!title || !overview?.dailyGoal) return;
    setNewTaskText('');

    const nextTasks = [
      ...(overview.dailyGoal.tasks || []),
      { title, completed: false },
    ];

    try {
      const res = await dashboardApi.updateGoals({
        dateKey: overview.dailyGoal.dateKey,
        tasks: nextTasks,
      });
      setOverview((prev) =>
        prev ? { ...prev, dailyGoal: res.data.dailyGoal } : prev
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add task.'));
    }
  };

  const handleToggleTask = async (taskIndex) => {
    if (!overview?.dailyGoal) return;
    const nextTasks = overview.dailyGoal.tasks.map((t, idx) =>
      idx === taskIndex ? { ...t, completed: !t.completed } : t
    );

    try {
      const res = await dashboardApi.updateGoals({
        dateKey: overview.dailyGoal.dateKey,
        tasks: nextTasks,
      });
      setOverview((prev) =>
        prev ? { ...prev, dailyGoal: res.data.dailyGoal } : prev
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update task.'));
    }
  };

  const handleDeleteTask = async (taskIndex) => {
    if (!overview?.dailyGoal) return;
    const nextTasks = overview.dailyGoal.tasks.filter((_, idx) => idx !== taskIndex);

    try {
      const res = await dashboardApi.updateGoals({
        dateKey: overview.dailyGoal.dateKey,
        tasks: nextTasks,
      });
      setOverview((prev) =>
        prev ? { ...prev, dailyGoal: res.data.dailyGoal } : prev
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete task.'));
    }
  };

  const handleLogStudyMinutes = async (delta) => {
    if (!overview?.dailyGoal) return;
    const nextMinutes = Math.max(
      0,
      (overview.dailyGoal.studyMinutesCompleted || 0) + delta
    );
    try {
      const res = await dashboardApi.updateGoals({
        dateKey: overview.dailyGoal.dateKey,
        studyMinutesCompleted: nextMinutes,
      });
      setOverview((prev) =>
        prev ? { ...prev, dailyGoal: res.data.dailyGoal } : prev
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to log study time.'));
    }
  };

  const chartAxisColor = theme === 'dark' ? '#a1a1aa' : '#52525b';
  const chartGridColor = theme === 'dark' ? '#2e2e32' : '#e4e4e7';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#18181b' : '#ffffff',
    border: `1px solid ${theme === 'dark' ? '#3f3f46' : '#e4e4e7'}`,
    borderRadius: '12px',
    fontSize: '12px',
    color: theme === 'dark' ? '#f4f4f5' : '#18181b',
  };

  const stats = overview?.stats;
  const analytics = overview?.analytics;
  const notifications = overview?.notifications || [];
  const dailyGoal = overview?.dailyGoal;

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-50/50 dark:bg-[#1b1b1b]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-7">
        {/* 1. DASHBOARD HEADER */}
        <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-emerald-400 mb-1.5">
                <Calendar size={13} />
                <span>{currentDateText}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                Good {getGreetingPeriod()}, {user?.name || 'Learner'}!
              </h1>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Welcome back to NOVA AI. Let&apos;s continue your learning journey.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search Bar */}
              <div className="relative flex-1 sm:flex-initial min-w-[210px]">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search modules & activity..."
                  aria-label="Search dashboard"
                  className="w-full sm:w-56 pl-9 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#2a2a2a] text-xs sm:text-sm text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                />
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifications"
                  className="relative p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#2a2a2a] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Bell size={17} />
                  {notifications.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brand-500" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl p-3 z-30">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-200 dark:border-zinc-800">
                      <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                        Learning Alerts
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {notifications.length} active
                      </span>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-zinc-500 py-3 text-center">
                        All caught up! Keep up your momentum.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate(n.link);
                            }}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                          >
                            <p className="text-xs font-medium text-zinc-800 dark:text-zinc-100">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                              {n.detail}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <ThemeToggle className="border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#2a2a2a] !p-2.5 !rounded-xl" />

              {/* Profile Avatar */}
              <Link
                to="/settings"
                title={`${user?.name || 'User'} — Open Profile & Settings`}
                className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500 to-sky-500 text-white font-semibold text-xs flex items-center justify-center shadow-sm hover:opacity-90 transition-opacity"
              >
                {getUserInitials(user?.name)}
              </Link>
            </div>
          </div>
        </section>

        {error && (
          <div className="flex items-center gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            <AlertCircle size={17} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 2. OVERVIEW STATISTICS (4 REAL DB CARDS) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {loadingOverview ? (
            [1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-32 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#212121] animate-pulse"
              />
            ))
          ) : (
            <>
              {/* Card 1: Learning Progress */}
              <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Learning Progress
                  </span>
                  <div className="h-8 w-8 rounded-lg bg-emerald-500/12 text-emerald-500 flex items-center justify-center">
                    <GraduationCap size={16} />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                    {stats?.learningProgress?.percentage ?? 0}%
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {stats?.learningProgress?.completedStages ?? 0}/
                    {stats?.learningProgress?.totalStages ?? 0} stages
                  </span>
                </div>
                <div className="mt-3 h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${stats?.learningProgress?.percentage ?? 0}%` }}
                  />
                </div>
              </div>

              {/* Card 2: DSA Practice */}
              <Link
                to="/dsa"
                className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 shadow-sm hover:border-sky-500/50 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    DSA Practice
                  </span>
                  <div className="h-8 w-8 rounded-lg bg-sky-500/12 text-sky-500 flex items-center justify-center">
                    <Target size={16} />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                    {stats?.dsaPractice?.solved ?? 0}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    solved
                  </span>
                </div>
                <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {stats?.dsaPractice?.attempted ?? 0} total problems attempted
                </p>
              </Link>

              {/* Card 3: Quiz Performance */}
              <Link
                to="/quiz"
                className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 shadow-sm hover:border-teal-500/50 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Quiz Performance
                  </span>
                  <div className="h-8 w-8 rounded-lg bg-teal-500/12 text-teal-500 flex items-center justify-center">
                    <ClipboardCheck size={16} />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                    {stats?.quizPerformance?.totalQuizzes
                      ? `${stats.quizPerformance.averageAccuracy}%`
                      : '—'}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    avg accuracy
                  </span>
                </div>
                <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {stats?.quizPerformance?.totalQuizzes ?? 0} quizzes completed
                </p>
              </Link>

              {/* Card 4: Interview Preparation */}
              <Link
                to="/mock-interview"
                className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 shadow-sm hover:border-amber-500/50 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Interview Preparation
                  </span>
                  <div className="h-8 w-8 rounded-lg bg-amber-500/12 text-amber-500 flex items-center justify-center">
                    <Mic size={16} />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                    {stats?.interviewPreparation?.totalInterviews ?? 0}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    mock interviews
                  </span>
                </div>
                <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {stats?.interviewPreparation?.averageScore !== null &&
                  stats?.interviewPreparation?.averageScore !== undefined
                    ? `Average score: ${stats.interviewPreparation.averageScore}/100`
                    : 'No completed sessions yet'}
                </p>
              </Link>
            </>
          )}
        </section>

        {/* 3. QUICK ACCESS MODULES (8 CARDS) */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Quick Access Modules
            </h2>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {filteredModules.length} tools
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.route}
                  className="group rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-4 shadow-sm hover:shadow-md hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center mb-3 ${mod.accent}`}
                    >
                      <Icon size={18} />
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {mod.title}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      {mod.description}
                    </p>
                  </div>

                  <Link
                    to={mod.route}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-emerald-400 group-hover:gap-2 transition-all"
                  >
                    <span>Open module</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. RECOMMENDED FOR YOU + TOPICS YOU NEED TO IMPROVE */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Recommended for You */}
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles size={17} className="text-brand-500" />
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Recommended for You
                </h2>
              </div>
              <button
                type="button"
                onClick={fetchRecommendations}
                disabled={loadingRecs}
                title="Refresh personalized recommendations"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50"
              >
                <RefreshCw size={13} className={loadingRecs ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
            </div>

            {loadingRecs ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-16 rounded-xl bg-zinc-100 dark:bg-zinc-800/70 animate-pulse"
                  />
                ))}
              </div>
            ) : recommendations.length === 0 ? (
              <p className="text-sm text-zinc-500 py-8 text-center">
                Start practicing to unlock personalized AI recommendations.
              </p>
            ) : (
              <div className="space-y-3">
                {recommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#272727]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {rec.title}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {rec.reason}
                      </p>
                    </div>
                    <Link
                      to={rec.route}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-medium transition-colors self-start sm:self-auto"
                    >
                      <span>{rec.actionLabel}</span>
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                ))}
              </div>
            )}

            <p className="mt-auto pt-3 text-[11px] text-zinc-400 dark:text-zinc-500">
              {recSource === 'ai'
                ? 'Generated by NOVA AI using your recorded quiz, DSA, roadmap & interview metrics.'
                : 'Based on your current MongoDB learning & practice records.'}
            </p>
          </div>

          {/* Weak Topics Identification */}
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle size={17} className="text-amber-500" />
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Topics You Need to Improve
                </h2>
              </div>
              <Link
                to="/quiz"
                className="text-xs font-medium text-brand-600 dark:text-emerald-400 hover:underline"
              >
                Take Quiz →
              </Link>
            </div>

            {loadingOverview ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-16 rounded-xl bg-zinc-100 dark:bg-zinc-800/70 animate-pulse"
                  />
                ))}
              </div>
            ) : (overview?.weakTopics || []).length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4">
                <CheckCircle2 size={26} className="text-emerald-500 mb-2" />
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  No weak topics detected yet
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-sm">
                  Topics scoring below 75% in quizzes or marked incomplete in DSA Practice will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {overview.weakTopics.map((w, idx) => (
                  <div
                    key={`${w.subject}-${w.topic}-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#272727]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200">
                          {w.subject}
                        </span>
                        <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {w.topic}
                        </span>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                            w.performanceLevel === 'Needs Attention'
                              ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {w.performanceLevel} ({w.scoreText})
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                        {w.suggestedActivity}
                      </p>
                    </div>
                    <Link
                      to={w.actionRoute}
                      className="shrink-0 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-600 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 self-start sm:self-auto"
                    >
                      Practice
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5. LEARNING ANALYTICS (RECHARTS + RANGE FILTERS) */}
        <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Learning Analytics
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Real-time charts generated from your MongoDB study, DSA, quiz, and interview logs.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#2a2a2a] p-1 self-start sm:self-auto">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    range === opt.id
                      ? 'bg-brand-500 text-white shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Weekly Learning Activity */}
            <div className="rounded-xl border border-zinc-200/70 dark:border-zinc-800 p-4">
              <h3 className="text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-3">
                Learning Activity (Study Minutes)
              </h3>
              {!analytics?.hasActivity ? (
                <EmptyChartState
                  message="No study or practice activity recorded in this time window yet."
                  ctaLabel="Log today's progress"
                  ctaRoute="/dsa"
                />
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.weeklyActivity}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                      <XAxis dataKey="label" tick={{ fill: chartAxisColor, fontSize: 11 }} />
                      <YAxis tick={{ fill: chartAxisColor, fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area
                        type="monotone"
                        dataKey="studyMinutes"
                        name="Study Minutes"
                        stroke="#10a37f"
                        fill="#10a37f"
                        fillOpacity={0.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* DSA Practice Progress */}
            <div className="rounded-xl border border-zinc-200/70 dark:border-zinc-800 p-4">
              <h3 className="text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-3">
                DSA Practice Progress
              </h3>
              {!(analytics?.dsaProgress || []).some((d) => d.attempted > 0) ? (
                <EmptyChartState
                  message="No DSA problems logged in this period yet."
                  ctaLabel="Log a DSA problem"
                  ctaRoute="/dsa"
                />
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.dsaProgress}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                      <XAxis dataKey="label" tick={{ fill: chartAxisColor, fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fill: chartAxisColor, fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="attempted" name="Attempted" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="solved" name="Solved" fill="#10a37f" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Quiz Performance */}
            <div className="rounded-xl border border-zinc-200/70 dark:border-zinc-800 p-4">
              <h3 className="text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-3">
                Quiz Performance Trend (%)
              </h3>
              {(analytics?.quizPerformance || []).length === 0 ? (
                <EmptyChartState
                  message="Complete quizzes in Quiz Center to track your accuracy trend."
                  ctaLabel="Start a quiz"
                  ctaRoute="/quiz"
                />
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics.quizPerformance}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                      <XAxis dataKey="label" tick={{ fill: chartAxisColor, fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: chartAxisColor, fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line
                        type="monotone"
                        dataKey="accuracy"
                        name="Accuracy %"
                        stroke="#14b8a6"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Subject-wise Performance + Time Distribution */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-zinc-200/70 dark:border-zinc-800 p-4">
                <h3 className="text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-3">
                  Subject Performance
                </h3>
                {(analytics?.subjectPerformance || []).length === 0 ? (
                  <EmptyChartState
                    message="Take quizzes or solve DSA problems to compare subjects."
                  />
                ) : (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.subjectPerformance}>
                        <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                        <XAxis dataKey="subject" tick={{ fill: chartAxisColor, fontSize: 11 }} />
                        <YAxis domain={[0, 100]} tick={{ fill: chartAxisColor, fontSize: 11 }} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="score" name="Score %" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-zinc-200/70 dark:border-zinc-800 p-4">
                <h3 className="text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-3">
                  Time Distribution
                </h3>
                {(analytics?.timeDistribution || []).length === 0 ? (
                  <EmptyChartState message="No study time logged yet." />
                ) : (
                  <div className="h-56 flex flex-col">
                    <div className="flex-1 min-h-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={analytics.timeDistribution}
                            dataKey="minutes"
                            nameKey="name"
                            innerRadius={38}
                            outerRadius={64}
                            paddingAngle={3}
                          >
                            {analytics.timeDistribution.map((entry, idx) => (
                              <Cell
                                key={entry.name}
                                fill={PIE_COLORS[idx % PIE_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={tooltipStyle} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center text-[11px] text-zinc-500 dark:text-zinc-400">
                      {analytics.timeDistribution.map((entry, idx) => (
                        <span key={entry.name} className="inline-flex items-center gap-1">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                          />
                          {entry.name} ({entry.minutes}m)
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 6. MY LEARNING JOURNEY (ROADMAP) + DAILY GOALS + RECENT ACTIVITY */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Learning Roadmap Preview */}
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MapIcon size={17} className="text-brand-500" />
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  My Learning Journey
                </h2>
              </div>
              <Link
                to="/roadmap"
                className="text-xs font-medium text-brand-600 dark:text-emerald-400 hover:underline"
              >
                Customize →
              </Link>
            </div>

            <div className="space-y-2.5 flex-1">
              {(overview?.roadmap?.stages || []).map((stage, idx) => (
                <button
                  key={stage._id || idx}
                  type="button"
                  onClick={() => handleToggleRoadmapStage(idx)}
                  title="Click to cycle status: Pending → In Progress → Completed"
                  className="w-full flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-zinc-200/70 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[#272727] text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {stage.status === 'completed' ? (
                      <CheckCircle2 size={17} className="text-emerald-500 shrink-0" />
                    ) : stage.status === 'in_progress' ? (
                      <Clock size={17} className="text-amber-500 shrink-0" />
                    ) : (
                      <Circle size={17} className="text-zinc-400 shrink-0" />
                    )}
                    <span
                      className={`text-xs sm:text-sm truncate ${
                        stage.status === 'completed'
                          ? 'line-through text-zinc-400 dark:text-zinc-500'
                          : 'text-zinc-800 dark:text-zinc-100 font-medium'
                      }`}
                    >
                      {stage.title}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-medium px-2 py-0.5 rounded-full capitalize ${
                      stage.status === 'completed'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : stage.status === 'in_progress'
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {stage.status.replace('_', ' ')}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Daily Goals */}
          <div
            id="daily-goals"
            className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 shadow-sm flex flex-col"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Flame size={17} className="text-orange-500" />
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Daily Goals
                </h2>
              </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-brand-500/15 text-brand-600 dark:text-emerald-400">
                {dailyGoal?.completionPercentage ?? 0}% done
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden mb-4">
              <div
                className="h-full rounded-full bg-brand-500 transition-all duration-300"
                style={{ width: `${dailyGoal?.completionPercentage ?? 0}%` }}
              />
            </div>

            {/* Targets Summary / Editor */}
            {editingTargets ? (
              <form
                onSubmit={handleSaveDailyTargets}
                className="mb-4 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#272727] space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-zinc-500 mb-1">
                      DSA Target
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={dsaTargetInput}
                      onChange={(e) => setDsaTargetInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-500 mb-1">
                      Study Mins Target
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={720}
                      value={studyTargetInput}
                      onChange={(e) => setStudyTargetInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 text-xs"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingGoal}
                    className="px-3 py-1 rounded-lg bg-brand-500 text-white text-xs font-medium"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTargets(false)}
                    className="px-3 py-1 rounded-lg text-xs text-zinc-500"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="mb-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#272727] border border-zinc-200/70 dark:border-zinc-800">
                  <p className="text-zinc-500 dark:text-zinc-400">DSA Target</p>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {dailyGoal?.dsaCompleted ?? 0} / {dailyGoal?.dsaTarget ?? 2}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#272727] border border-zinc-200/70 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <p className="text-zinc-500 dark:text-zinc-400">Study Time</p>
                    <button
                      type="button"
                      onClick={() => handleLogStudyMinutes(15)}
                      title="Log +15 minutes"
                      className="text-[10px] font-medium text-brand-600 dark:text-emerald-400 hover:underline"
                    >
                      +15m
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {dailyGoal?.studyMinutesCompleted ?? 0} / {dailyGoal?.studyMinutesTarget ?? 60}m
                  </p>
                </div>
              </div>
            )}

            {/* Add Daily Task */}
            <form onSubmit={handleAddDailyTask} className="flex gap-2 mb-3">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="Add today's study task..."
                className="flex-1 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#2a2a2a] text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Add daily goal task"
                className="p-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white"
              >
                <Plus size={14} />
              </button>
            </form>

            {/* Task Checklist */}
            <div className="space-y-1.5 flex-1 overflow-y-auto max-h-44">
              {(dailyGoal?.tasks || []).length === 0 ? (
                <p className="text-xs text-zinc-400 text-center py-4">
                  Add tasks for today to track your daily streak.
                </p>
              ) : (
                dailyGoal.tasks.map((task, idx) => (
                  <div
                    key={task._id || idx}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-[#272727] group"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleTask(idx)}
                      className="flex items-center gap-2 min-w-0 text-left flex-1"
                    >
                      <span
                        className={`h-4 w-4 rounded flex items-center justify-center border shrink-0 ${
                          task.completed
                            ? 'bg-brand-500 border-brand-500 text-white'
                            : 'border-zinc-300 dark:border-zinc-600'
                        }`}
                      >
                        {task.completed && <Check size={11} />}
                      </span>
                      <span
                        className={`text-xs truncate ${
                          task.completed
                            ? 'line-through text-zinc-400'
                            : 'text-zinc-700 dark:text-zinc-200'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(idx)}
                      aria-label="Delete task"
                      className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-500 p-1"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {!editingTargets && (
              <button
                type="button"
                onClick={() => setEditingTargets(true)}
                className="mt-3 text-[11px] font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 self-start"
              >
                Edit daily targets
              </button>
            )}
          </div>

          {/* Recent Activity */}
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#212121] p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Recent Activity
              </h2>
              <span className="text-xs text-zinc-400">Latest</span>
            </div>

            {loadingOverview ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800/70 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredActivity.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4">
                <Clock size={24} className="text-zinc-400 dark:text-zinc-600 mb-2" />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No recent activity yet. Start a chat, solve a DSA problem, or take a quiz!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 flex-1">
                {filteredActivity.map((item) => (
                  <Link
                    key={item.id}
                    to={item.link}
                    className="flex items-start justify-between gap-3 p-2.5 rounded-xl hover:bg-zinc-50 dark:hover:bg-[#272727] transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="mt-0.5 shrink-0 h-7 w-7 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                        <ActivityTypeIcon type={item.type} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-zinc-800 dark:text-zinc-100 truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default DashboardPage;
