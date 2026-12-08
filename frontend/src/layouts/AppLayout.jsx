import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Cpu, Menu, PanelLeftOpen } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { conversationApi } from '../services/api';

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/chat': 'AI Chat',
  '/tools/code': 'AI Coding Assistant',
  '/tools/study': 'AI Study Assistant',
  '/tools/interview': 'Placement & Interview Assistant',
  '/tools/documents': 'Document Assistant',
  '/tools/summarize': 'AI Text Summarizer',
  '/tools/resume': 'AI Resume Analyzer',
  '/roadmap': 'Learning Roadmap',
  '/dsa': 'DSA Progress Tracker',
  '/mock-interview': 'Mock Interview Room',
  '/quiz': 'Quiz Center',
  '/knowledge': 'Knowledge Base',
  '/settings': 'Settings & Profile',
};

const AppLayout = () => {
  const { user, logout } = useAuth();
  const { availableModels, selectedModel, setSelectedModel } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const activeConversationId =
    location.pathname === '/chat' ? searchParams.get('c') : null;

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [headerActions, setHeaderActions] = useState(null);
  const [customHeaderTitle, setCustomHeaderTitle] = useState('');

  const fetchConversations = useCallback(async (query = '') => {
    try {
      setLoadingConversations(true);
      const res = await conversationApi.getAll(query);
      setConversations(res.data?.conversations || []);
    } catch {
      // Handled gracefully
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchConversations(searchQuery.trim());
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchConversations]);

  useEffect(() => {
    if (location.pathname !== '/chat') {
      setHeaderActions(null);
      setCustomHeaderTitle('');
    }
  }, [location.pathname]);

  const upsertConversationInList = useCallback((conv) => {
    if (!conv) return;
    setConversations((prev) => {
      const filtered = prev.filter((c) => c._id !== conv._id);
      return [conv, ...filtered];
    });
  }, []);

  const handleNewChat = useCallback(() => {
    navigate('/chat');
  }, [navigate]);

  const handleSelectConversation = useCallback(
    (id) => {
      navigate(`/chat?c=${id}`);
    },
    [navigate]
  );

  const handleRenameConversation = useCallback(async (id, newTitle) => {
    const res = await conversationApi.rename(id, newTitle);
    if (res.data?.conversation) {
      setConversations((prev) =>
        prev.map((c) => (c._id === id ? { ...c, title: res.data.conversation.title } : c))
      );
    }
  }, []);

  const handleDeleteConversation = useCallback(
    async (id) => {
      await conversationApi.remove(id);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (id === activeConversationId) {
        navigate('/chat', { replace: true });
      }
    },
    [activeConversationId, navigate]
  );

  const displayTitle =
    location.pathname === '/chat'
      ? customHeaderTitle || 'New Chat'
      : PAGE_TITLES[location.pathname] || 'NOVA AI';

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-[#212121] text-zinc-900 dark:text-zinc-100">
      <Sidebar
        isOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        onToggleDesktop={() => setSidebarOpen((prev) => !prev)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        loadingConversations={loadingConversations}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        user={user}
        onLogout={logout}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Top Bar */}
        <header className="h-14 shrink-0 flex items-center justify-between gap-2 px-3 sm:px-5 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-[#212121]/85 backdrop-blur-sm">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              aria-label="Toggle sidebar"
              className={`p-2 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors ${
                sidebarOpen ? 'lg:hidden' : 'inline-flex'
              }`}
            >
              <Menu size={19} className="lg:hidden" />
              <PanelLeftOpen size={19} className="hidden lg:block" />
            </button>

            <h2 className="text-sm font-medium text-zinc-800 dark:text-zinc-100 truncate max-w-[160px] sm:max-w-xs md:max-w-md">
              {displayTitle}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {availableModels.length > 0 && (
              <div
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/70 text-xs"
                title="Active AI Model (supported by backend)"
              >
                <Cpu size={13} className="text-brand-500 shrink-0" />
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  aria-label="Select AI Model"
                  className="bg-transparent text-zinc-700 dark:text-zinc-200 font-medium focus:outline-none max-w-[170px] truncate cursor-pointer"
                >
                  {availableModels.map((modelId) => (
                    <option
                      key={modelId}
                      value={modelId}
                      className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                    >
                      {modelId}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {headerActions}

            <ThemeToggle />
          </div>
        </header>

        {/* Active Route Content */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <Outlet
            context={{
              conversations,
              upsertConversationInList,
              setHeaderActions,
              setCustomHeaderTitle,
              handleNewChat,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default AppLayout;
