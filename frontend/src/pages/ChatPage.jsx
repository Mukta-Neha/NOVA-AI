import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Download,
  Eraser,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import WelcomeScreen from '../components/WelcomeScreen';
import MessageBubble from '../components/MessageBubble';
import TypingIndicator from '../components/TypingIndicator';
import ChatInput from '../components/ChatInput';
import { useSettings } from '../context/SettingsContext';
import {
  conversationApi,
  extractErrorMessage,
  streamChatRequest,
} from '../services/api';

const ChatPage = () => {
  const {
    conversations,
    upsertConversationInList,
    setHeaderActions,
    setCustomHeaderTitle,
  } = useOutletContext();

  const { selectedModel, settings } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeConversationId = searchParams.get('c');

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isWaitingFirstToken, setIsWaitingFirstToken] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [error, setError] = useState('');
  const [clearingChat, setClearingChat] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const skipNextFetchRef = useRef(false);

  const activeConversation = useMemo(
    () => conversations.find((c) => c._id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  // Scroll smoothly to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: isGenerating ? 'auto' : 'smooth',
    });
  }, [messages, streamingContent, isWaitingFirstToken, isGenerating]);

  // Load messages when activeConversationId changes
  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      setCustomHeaderTitle('New Chat');
      return;
    }

    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    let cancelled = false;

    const loadConversationMessages = async () => {
      setLoadingMessages(true);
      setError('');
      try {
        const res = await conversationApi.getById(activeConversationId);
        if (!cancelled) {
          setMessages(res.data?.messages || []);
          if (res.data?.conversation) {
            upsertConversationInList(res.data.conversation);
            setCustomHeaderTitle(res.data.conversation.title || 'New Chat');
          }
        }
      } catch (err) {
        if (!cancelled) {
          if (err.response?.status === 404 || err.response?.status === 400) {
            setSearchParams({}, { replace: true });
            setMessages([]);
          } else {
            setError(extractErrorMessage(err, 'Failed to load conversation messages.'));
          }
        }
      } finally {
        if (!cancelled) {
          setLoadingMessages(false);
        }
      }
    };

    loadConversationMessages();

    return () => {
      cancelled = true;
    };
  }, [activeConversationId, setSearchParams, upsertConversationInList, setCustomHeaderTitle]);

  useEffect(() => {
    setCustomHeaderTitle(activeConversation?.title || 'New Chat');
  }, [activeConversation?.title, setCustomHeaderTitle]);

  const handleStopGenerating = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const handleNewChat = useCallback(() => {
    if (isGenerating) {
      handleStopGenerating();
    }
    setError('');
    setStreamingContent('');
    setIsWaitingFirstToken(false);
    setMessages([]);
    setSearchParams({}, { replace: true });
  }, [isGenerating, handleStopGenerating, setSearchParams]);

  const handleClearConversation = useCallback(async () => {
    if (!activeConversationId || messages.length === 0 || isGenerating) return;
    setClearingChat(true);
    setError('');
    try {
      const res = await conversationApi.clearMessages(activeConversationId);
      setMessages([]);
      if (res.data?.conversation) {
        upsertConversationInList(res.data.conversation);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to clear conversation.'));
    } finally {
      setClearingChat(false);
    }
  }, [activeConversationId, messages.length, isGenerating, upsertConversationInList]);

  const handleExport = useCallback(
    (format) => {
      if (messages.length === 0) return;
      const title = activeConversation?.title || 'NOVA AI Conversation';
      let content = '';

      if (format === 'md') {
        content = `# ${title}\n\n`;
        content += messages
          .map((m) => {
            const label = m.role === 'user' ? '## You' : '## NOVA AI';
            const ts = m.timestamp || m.createdAt;
            const timeStr = ts ? ` *(${new Date(ts).toLocaleString()})*` : '';
            return `${label}${timeStr}\n\n${m.content}`;
          })
          .join('\n\n---\n\n');
      } else {
        content = `${title}\n${'='.repeat(title.length)}\n\n`;
        content += messages
          .map((m) => {
            const label = m.role === 'user' ? 'You' : 'NOVA AI';
            const ts = m.timestamp || m.createdAt;
            const timeStr = ts ? ` [${new Date(ts).toLocaleString()}]` : '';
            return `[${label}]${timeStr}\n${m.content}`;
          })
          .join('\n\n----------------------------------------\n\n');
      }

      const safeFilename = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'nova-ai-chat';

      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${safeFilename}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setExportOpen(false);
    },
    [messages, activeConversation?.title]
  );

  // Inject Chat-specific actions into top AppLayout bar
  useEffect(() => {
    setHeaderActions(
      <div className="flex items-center gap-1">
        {messages.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((prev) => !prev)}
              title="Export conversation"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Download size={14} />
              <span className="hidden md:inline">Export</span>
            </button>
            {exportOpen && (
              <div className="absolute right-0 mt-1.5 w-40 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg py-1 z-50">
                <button
                  type="button"
                  onClick={() => handleExport('md')}
                  className="w-full text-left px-3 py-1.5 text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Export Markdown (.md)
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('txt')}
                  className="w-full text-left px-3 py-1.5 text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Export Plain Text (.txt)
                </button>
              </div>
            )}
          </div>
        )}

        {activeConversationId && messages.length > 0 && (
          <button
            type="button"
            onClick={handleClearConversation}
            disabled={isGenerating || clearingChat}
            title="Clear conversation"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors"
          >
            <Eraser size={14} />
            <span className="hidden md:inline">Clear</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleNewChat}
          title="New Chat"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <Plus size={14} />
          <span className="hidden sm:inline">New Chat</span>
        </button>
      </div>
    );
  }, [
    setHeaderActions,
    activeConversationId,
    messages.length,
    isGenerating,
    clearingChat,
    exportOpen,
    handleExport,
    handleClearConversation,
    handleNewChat,
  ]);

  const handleDeleteMessage = async (messageId) => {
    if (!activeConversationId || isGenerating) return;
    setError('');
    try {
      await conversationApi.deleteMessage(activeConversationId, messageId);
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete message.'));
    }
  };

  const handleSendMessage = async (overrideText) => {
    const text = (typeof overrideText === 'string' ? overrideText : input).trim();
    if (!text || isGenerating) return;

    setError('');
    if (typeof overrideText !== 'string') {
      setInput('');
    }

    const tempUserId = `temp-user-${Date.now()}`;
    const optimisticUserMsg = {
      _id: tempUserId,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);
    setIsGenerating(true);
    setIsWaitingFirstToken(true);
    setStreamingContent('');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let metaReceived = false;
    let accumulatedContent = '';

    try {
      await streamChatRequest({
        endpoint: '/chat',
        body: {
          conversationId: activeConversationId || undefined,
          message: text,
          model: selectedModel || undefined,
          stream: settings?.streamResponses !== false,
        },
        signal: controller.signal,
        onMeta: ({ conversation, userMessage }) => {
          metaReceived = true;
          if (conversation) {
            upsertConversationInList(conversation);
            if (!activeConversationId) {
              skipNextFetchRef.current = true;
              setSearchParams({ c: conversation._id }, { replace: true });
            }
          }
          if (userMessage) {
            setMessages((prev) =>
              prev.map((m) => (m._id === tempUserId ? userMessage : m))
            );
          }
        },
        onDelta: ({ content }) => {
          if (content) {
            setIsWaitingFirstToken(false);
            accumulatedContent += content;
            setStreamingContent(accumulatedContent);
          }
        },
        onDone: ({ conversation, assistantMessage }) => {
          if (conversation) {
            upsertConversationInList(conversation);
          }
          if (assistantMessage) {
            setMessages((prev) => [...prev, assistantMessage]);
          }
          setStreamingContent('');
          setIsWaitingFirstToken(false);
        },
        onError: (streamErr) => {
          throw streamErr;
        },
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        const partial = accumulatedContent.trim();
        if (partial) {
          setMessages((prev) => [
            ...prev,
            {
              _id: `stopped-${Date.now()}`,
              role: 'assistant',
              content: partial,
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      } else {
        if (!metaReceived) {
          setMessages((prev) => prev.filter((m) => m._id !== tempUserId));
          if (typeof overrideText !== 'string') {
            setInput(text);
          }
        }
        setError(err.message || 'Failed to get AI response. Please try again.');
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
      setIsWaitingFirstToken(false);
      setStreamingContent('');
    }
  };

  const handleRegenerate = async () => {
    if (!activeConversationId || isGenerating || messages.length === 0) return;

    setError('');
    const previousMessages = [...messages];
    const lastMsg = messages[messages.length - 1];
    if (lastMsg?.role === 'assistant') {
      setMessages((prev) => prev.slice(0, -1));
    }

    setIsGenerating(true);
    setIsWaitingFirstToken(true);
    setStreamingContent('');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulatedContent = '';

    try {
      await streamChatRequest({
        endpoint: '/chat/regenerate',
        body: {
          conversationId: activeConversationId,
          model: selectedModel || undefined,
          stream: settings?.streamResponses !== false,
        },
        signal: controller.signal,
        onDelta: ({ content }) => {
          if (content) {
            setIsWaitingFirstToken(false);
            accumulatedContent += content;
            setStreamingContent(accumulatedContent);
          }
        },
        onDone: ({ conversation, assistantMessage }) => {
          if (conversation) {
            upsertConversationInList(conversation);
          }
          if (assistantMessage) {
            setMessages((prev) => [...prev, assistantMessage]);
          }
          setStreamingContent('');
          setIsWaitingFirstToken(false);
        },
        onError: (streamErr) => {
          throw streamErr;
        },
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        const partial = accumulatedContent.trim();
        if (partial) {
          setMessages((prev) => [
            ...prev,
            {
              _id: `stopped-${Date.now()}`,
              role: 'assistant',
              content: partial,
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      } else {
        if (!accumulatedContent) {
          setMessages(previousMessages);
        }
        setError(err.message || 'Failed to regenerate response.');
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
      setIsWaitingFirstToken(false);
      setStreamingContent('');
    }
  };

  let lastAssistantIndex = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'assistant') {
      lastAssistantIndex = i;
      break;
    }
  }

  const hasUserMessages = messages.some((m) => m.role === 'user');
  const lastMessageIsUser =
    messages.length > 0 && messages[messages.length - 1].role === 'user';

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-3 sm:px-5 py-6">
          {loadingMessages ? (
            <div className="space-y-6 py-4">
              <div className="flex justify-end">
                <div className="h-12 w-56 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse" />
              </div>
              <div className="flex items-start gap-3.5">
                <div className="h-8 w-8 rounded-full bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 w-3/4 rounded bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse" />
                  <div className="h-4 w-1/2 rounded bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse" />
                </div>
              </div>
            </div>
          ) : messages.length === 0 && !isGenerating ? (
            <WelcomeScreen onSelectPrompt={(prompt) => handleSendMessage(prompt)} />
          ) : (
            <div className="space-y-6">
              {messages.map((msg, idx) => (
                <MessageBubble
                  key={msg._id || idx}
                  message={msg}
                  isLastAssistant={idx === lastAssistantIndex}
                  canRegenerate={!isGenerating && Boolean(activeConversationId)}
                  onRegenerate={handleRegenerate}
                  onDelete={handleDeleteMessage}
                />
              ))}

              {isWaitingFirstToken && <TypingIndicator />}

              {streamingContent && (
                <MessageBubble
                  message={{ role: 'assistant', content: streamingContent }}
                  isStreaming
                />
              )}
            </div>
          )}

          {error && (
            <div className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              <div className="flex items-start gap-2.5">
                <AlertCircle size={17} className="shrink-0 mt-0.5" />
                <div>
                  <p>{error}</p>
                  {lastMessageIsUser &&
                    hasUserMessages &&
                    activeConversationId &&
                    !isGenerating && (
                      <button
                        type="button"
                        onClick={handleRegenerate}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-2 hover:opacity-80"
                      >
                        <RotateCcw size={13} />
                        Retry response
                      </button>
                    )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setError('')}
                aria-label="Dismiss error"
                className="p-1 rounded-md hover:bg-red-200/50 dark:hover:bg-red-900/50"
              >
                <X size={15} />
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </main>

      <footer className="shrink-0 bg-gradient-to-t from-white via-white to-transparent dark:from-[#212121] dark:via-[#212121] pt-1">
        <ChatInput
          value={input}
          onChange={setInput}
          onSend={() => handleSendMessage()}
          onStop={handleStopGenerating}
          isGenerating={isGenerating}
          disabled={loadingMessages}
        />
      </footer>
    </div>
  );
};

export default ChatPage;
