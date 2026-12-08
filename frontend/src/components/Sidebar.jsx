import { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  BookMarked,
  BookOpen,
  Briefcase,
  Check,
  ClipboardCheck,
  Code2,
  FileSearch,
  FileUp,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  MessageSquare,
  Mic,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import ThemeToggle from './ThemeToggle';

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/chat', label: 'AI Chat', icon: MessageSquare },
  { to: '/tools/code', label: 'Coding Assistant', icon: Code2 },
  { to: '/tools/study', label: 'Study Assistant', icon: BookOpen },
  { to: '/tools/interview', label: 'Placement Assistant', icon: Briefcase },
  { to: '/tools/documents', label: 'Document Assistant', icon: FileUp },
];

const CAREER_LEARNING_NAV = [
  { to: '/roadmap', label: 'Learning Roadmap', icon: MapIcon },
  { to: '/dsa', label: 'DSA Progress', icon: Target },
  { to: '/mock-interview', label: 'Mock Interview', icon: Mic },
  { to: '/tools/resume', label: 'Resume Analyzer', icon: FileSearch },
  { to: '/quiz', label: 'Quiz Center', icon: ClipboardCheck },
  { to: '/knowledge', label: 'Knowledge Base', icon: BookMarked },
];

const groupConversationsByDate = (conversations) => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  const startOfLast7Days = new Date(startOfToday);
  startOfLast7Days.setDate(startOfLast7Days.getDate() - 7);

  const groups = {
    Today: [],
    Yesterday: [],
    'Previous 7 Days': [],
    Older: [],
  };

  for (const conv of conversations) {
    const date = new Date(conv.lastMessageAt || conv.updatedAt || conv.createdAt);
    if (date >= startOfToday) {
      groups.Today.push(conv);
    } else if (date >= startOfYesterday) {
      groups.Yesterday.push(conv);
    } else if (date >= startOfLast7Days) {
      groups['Previous 7 Days'].push(conv);
    } else {
      groups.Older.push(conv);
    }
  }

  return Object.entries(groups).filter(([, items]) => items.length > 0);
};

const getUserInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const Sidebar = ({
  isOpen,
  onCloseMobile,
  onToggleDesktop,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  loadingConversations,
  searchQuery,
  onSearchChange,
  user,
  onLogout,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const groupedConversations = useMemo(
    () => groupConversationsByDate(conversations),
    [conversations]
  );

  const handleStartRename = (e, conv) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
    setEditingId(conv._id);
    setEditingTitle(conv.title || 'New Chat');
  };

  const handleSaveRename = async (e, id) => {
    e?.stopPropagation?.();
    const trimmed = editingTitle.trim();
    if (trimmed) {
      await onRenameConversation(id, trimmed);
    }
    setEditingId(null);
    setEditingTitle('');
  };

  const handleConfirmDelete = (e, id) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
    onDeleteConversation(id);
  };

  const renderNavLink = (item) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={onCloseMobile}
        className={({ isActive }) =>
          `flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
            isActive && !(item.to === '/chat' && activeConversationId)
              ? 'bg-brand-500/12 text-brand-600 dark:text-emerald-400 font-medium'
              : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70'
          }`
        }
      >
        <Icon size={15} className="shrink-0" />
        <span className="truncate">{item.label}</span>
      </NavLink>
    );
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 flex flex-col w-72 shrink-0 bg-zinc-50 dark:bg-[#171717] border-r border-zinc-200 dark:border-zinc-800 transition-all duration-200 ease-out ${
          isOpen
            ? 'translate-x-0 lg:w-72'
            : '-translate-x-full lg:translate-x-0 lg:w-0 lg:overflow-hidden lg:border-r-0'
        }`}
      >
        {/* Top brand & collapse */}
        <div className="flex items-center justify-between px-3.5 pt-3.5 pb-2 shrink-0">
          <BrandLogo />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleDesktop}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden lg:inline-flex p-2 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <PanelLeftClose size={18} />
            </button>
            <button
              type="button"
              onClick={onCloseMobile}
              title="Close sidebar"
              aria-label="Close sidebar"
              className="lg:hidden inline-flex p-2 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* New Chat Quick Action */}
        <div className="px-3 py-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#212121] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700/80 text-sm font-medium text-zinc-800 dark:text-zinc-100 shadow-sm transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Plus size={16} className="text-brand-500" />
              New Chat
            </span>
          </button>
        </div>

        {/* Top Search Bar */}
        <div className="px-3 pt-1 pb-2 shrink-0">
          <div className="relative">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search chats..."
              aria-label="Search conversations"
              className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-white dark:bg-[#212121] text-xs text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-brand-500/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Chat History + Navigation */}
        <div className="flex-1 overflow-y-auto px-2.5 py-1.5 space-y-4">
          {/* Recent Chat History */}
          <div>
            {loadingConversations ? (
              <div className="space-y-2 px-2 pt-1">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-7 rounded-lg bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse"
                  />
                ))}
              </div>
            ) : groupedConversations.length === 0 ? (
              <p className="px-3 py-3 text-center text-xs text-zinc-500 dark:text-zinc-400">
                {searchQuery ? 'No matching chats.' : 'No recent chats yet.'}
              </p>
            ) : (
              <div className="space-y-3">
                {groupedConversations.map(([groupLabel, items]) => (
                  <div key={groupLabel}>
                    <p className="px-2.5 mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                      {groupLabel}
                    </p>
                    <div className="space-y-0.5">
                      {items.map((conv) => {
                        const isActive = conv._id === activeConversationId;
                        const isConfirming = confirmDeleteId === conv._id;
                        const isEditing = editingId === conv._id;

                        return (
                          <div
                            key={conv._id}
                            onClick={() => {
                              if (!isEditing) {
                                onSelectConversation(conv._id);
                                onCloseMobile();
                              }
                            }}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (!isEditing && (e.key === 'Enter' || e.key === ' ')) {
                                e.preventDefault();
                                onSelectConversation(conv._id);
                                onCloseMobile();
                              }
                            }}
                            className={`group flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl text-[13px] cursor-pointer transition-colors ${
                              isActive
                                ? 'bg-zinc-200/85 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium'
                                : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60'
                            }`}
                          >
                            {isEditing ? (
                              <div
                                className="flex items-center gap-1 flex-1 min-w-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingTitle}
                                  onChange={(e) => setEditingTitle(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      handleSaveRename(e, conv._id);
                                    } else if (e.key === 'Escape') {
                                      setEditingId(null);
                                    }
                                  }}
                                  className="flex-1 min-w-0 px-2 py-0.5 rounded bg-white dark:bg-zinc-900 border border-brand-500 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => handleSaveRename(e, conv._id)}
                                  title="Save title"
                                  className="p-1 rounded text-emerald-500 hover:bg-emerald-500/10"
                                >
                                  <Check size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingId(null);
                                  }}
                                  title="Cancel rename"
                                  className="p-1 rounded text-zinc-400 hover:bg-zinc-300/40 dark:hover:bg-zinc-700"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <MessageSquare
                                    size={13}
                                    className={`shrink-0 ${
                                      isActive
                                        ? 'text-brand-500'
                                        : 'text-zinc-400 dark:text-zinc-500'
                                    }`}
                                  />
                                  <span className="truncate">
                                    {conv.title || 'New Chat'}
                                  </span>
                                </div>

                                {isConfirming ? (
                                  <div
                                    className="flex items-center gap-0.5 shrink-0"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      onClick={(e) => handleConfirmDelete(e, conv._id)}
                                      title="Confirm delete"
                                      className="p-1 rounded-md text-red-500 hover:bg-red-500/10"
                                    >
                                      <Check size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setConfirmDeleteId(null);
                                      }}
                                      title="Cancel"
                                      className="p-1 rounded-md text-zinc-400 hover:bg-zinc-300/40 dark:hover:bg-zinc-700"
                                    >
                                      <X size={13} />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => handleStartRename(e, conv)}
                                      title="Rename conversation"
                                      className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                                    >
                                      <Pencil size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setConfirmDeleteId(conv._id);
                                      }}
                                      title="Delete conversation"
                                      className="p-1 rounded-md text-zinc-400 hover:text-red-500 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Core Navigation */}
          <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80">
            <p className="px-2.5 mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              AI Workspace
            </p>
            <nav className="space-y-0.5">{PRIMARY_NAV.map(renderNavLink)}</nav>
          </div>

          {/* Learning & Career Modules */}
          <div>
            <p className="px-2.5 mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Learning &amp; Career
            </p>
            <nav className="space-y-0.5">{CAREER_LEARNING_NAV.map(renderNavLink)}</nav>
          </div>
        </div>

        {/* Bottom Settings, User Profile & Logout */}
        <div className="p-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#171717] shrink-0">
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl">
            <NavLink
              to="/settings"
              onClick={onCloseMobile}
              className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-85 transition-opacity"
              title="User Profile & Settings"
            >
              <div className="h-8 w-8 shrink-0 rounded-full bg-brand-500/15 text-brand-600 dark:text-emerald-400 border border-brand-500/30 flex items-center justify-center text-xs font-semibold">
                {getUserInitials(user?.name)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {user?.name || 'User'}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {user?.email || ''}
                </p>
              </div>
            </NavLink>

            <div className="flex items-center gap-0.5 shrink-0">
              <NavLink
                to="/settings"
                onClick={onCloseMobile}
                title="Settings"
                aria-label="Settings"
                className={({ isActive }) =>
                  `p-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'text-brand-500 bg-brand-500/10'
                      : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800'
                  }`
                }
              >
                <Settings size={16} />
              </NavLink>
              <ThemeToggle className="!p-1.5" />
              <button
                type="button"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
                className="p-1.5 rounded-lg text-zinc-500 hover:text-red-500 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:text-red-400 dark:hover:bg-zinc-800 transition-colors"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
