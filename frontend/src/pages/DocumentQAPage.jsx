import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  FileText,
  FileUp,
  Trash2,
  X,
} from 'lucide-react';
import MessageBubble from '../components/MessageBubble';
import TypingIndicator from '../components/TypingIndicator';
import ChatInput from '../components/ChatInput';
import { useSettings } from '../context/SettingsContext';
import { useChatStream } from '../hooks/useChatStream';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.txt', '.md', '.markdown', '.csv', '.json', '.log'];

const formatBytes = (bytes) => {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const DocumentQAPage = () => {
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

  const [selectedFile, setSelectedFile] = useState(null);
  const [docMeta, setDocMeta] = useState(null);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');

  const fileInputRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: isGenerating ? 'auto' : 'smooth' });
  }, [messages, streamingContent, isWaitingFirstToken, isGenerating]);

  const validateAndSetFile = (file) => {
    setError('');
    if (!file) return;

    const lower = file.name.toLowerCase();
    const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!hasAllowedExt) {
      setError(
        'Unsupported file type. Upload a PDF, TXT, Markdown (.md), CSV, or JSON file (images are not supported).'
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('File is too large. Maximum allowed size is 5 MB.');
      return;
    }

    setSelectedFile(file);
    setDocMeta(null);
    setMessages([]);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    validateAndSetFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    validateAndSetFile(file);
  };

  const handleRemoveFile = () => {
    if (isGenerating) stopStream();
    setSelectedFile(null);
    setDocMeta(null);
    setMessages([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAskQuestion = async (overrideQuestion) => {
    const q = (typeof overrideQuestion === 'string' ? overrideQuestion : question).trim();
    if (!q || isGenerating) return;
    if (!selectedFile) {
      setError('Please upload a PDF or text document first.');
      return;
    }

    if (typeof overrideQuestion !== 'string') {
      setQuestion('');
    }

    const userMsg = {
      role: 'user',
      content: q,
      timestamp: new Date().toISOString(),
    };
    const prevHistory = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, userMsg]);

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('question', q);
    if (selectedModel) formData.append('model', selectedModel);
    if (prevHistory.length > 0) {
      formData.append('history', JSON.stringify(prevHistory));
    }

    await runStream({
      endpoint: '/ai/document-question',
      body: formData,
      onMeta: (meta) => {
        if (meta?.document) {
          setDocMeta(meta.document);
        }
      },
      onComplete: (finalContent, payload) => {
        if (payload?.document) {
          setDocMeta(payload.document);
        }
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: finalContent,
            timestamp: new Date().toISOString(),
          },
        ]);
      },
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
                <FileUp size={20} />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  Document Upload &amp; Q&amp;A
                </h1>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                  Upload PDF, TXT, Markdown, CSV, or JSON files (up to 5 MB) and ask grounded questions.
                </p>
              </div>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 self-start sm:self-auto">
              Text &amp; PDF extraction only
            </span>
          </div>

          {/* Upload Dropzone or Selected File Card */}
          {!selectedFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-brand-500 dark:hover:border-brand-500 bg-zinc-50/70 dark:bg-[#1a1a1a] p-10 text-center transition-colors"
            >
              <FileUp size={32} className="mx-auto mb-3 text-brand-500" />
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-100">
                Click to choose a file or drag and drop here
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Supported formats: .pdf, .txt, .md, .csv, .json (Max 5 MB)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.markdown,.csv,.json,.log"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-[#1b1b1b] p-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
                  <FileText size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {formatBytes(selectedFile.size)}
                    {docMeta
                      ? ` • ${docMeta.extractedLength.toLocaleString()} chars extracted${
                          docMeta.truncated ? ' (truncated to limit)' : ''
                        }`
                      : ' • Ready for questions'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {messages.length === 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      handleAskQuestion('Summarize the key points of this document.')
                    }
                    disabled={isGenerating}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-brand-500/15 text-brand-600 dark:text-emerald-400 hover:bg-brand-500/25 transition-colors"
                  >
                    Quick Summarize
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  title="Remove document"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-500 hover:text-red-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
            </div>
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

          {/* Q&A Messages */}
          {(messages.length > 0 || isWaitingFirstToken || streamingContent) && (
            <div className="space-y-6 pt-2">
              {messages.map((msg, idx) => (
                <MessageBubble key={idx} message={msg} />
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

          <div ref={endRef} />
        </div>
      </div>

      <footer className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#212121]">
        <ChatInput
          value={question}
          onChange={setQuestion}
          onSend={() => handleAskQuestion()}
          onStop={stopStream}
          isGenerating={isGenerating}
          disabled={!selectedFile}
          placeholder={
            selectedFile
              ? `Ask a question about ${selectedFile.name}...`
              : 'Upload a PDF or text file above to start asking questions...'
          }
        />
      </footer>
    </div>
  );
};

export default DocumentQAPage;
