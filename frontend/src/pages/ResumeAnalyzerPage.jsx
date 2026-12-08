import { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileSearch,
  FileText,
  FileUp,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import MarkdownRenderer from '../components/MarkdownRenderer';
import TypingIndicator from '../components/TypingIndicator';
import { useSettings } from '../context/SettingsContext';
import { useChatStream } from '../hooks/useChatStream';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTS = ['.pdf', '.txt', '.md', '.markdown'];

const ResumeAnalyzerPage = () => {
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

  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [targetRole, setTargetRole] = useState('Software Engineer (Fresher / Entry-Level)');
  const [jobDescription, setJobDescription] = useState('');
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);
  const fileRef = useRef(null);

  const activeContent = streamingContent || result;

  const handleFilePick = (picked) => {
    setError('');
    if (!picked) return;
    const lower = picked.name.toLowerCase();
    if (!ALLOWED_EXTS.some((ext) => lower.endsWith(ext))) {
      setError('Unsupported resume format. Upload a PDF, TXT, or Markdown file.');
      return;
    }
    if (picked.size > MAX_FILE_SIZE) {
      setError('Resume file exceeds 5 MB limit.');
      return;
    }
    setFile(picked);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!file && resumeText.trim().length < 40) {
      setError('Please upload a PDF/TXT resume or paste at least 40 characters of resume text.');
      return;
    }

    setResult('');
    if (file) {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('targetRole', targetRole.trim());
      if (jobDescription.trim()) fd.append('jobDescription', jobDescription.trim());
      if (selectedModel) fd.append('model', selectedModel);

      await runStream({
        endpoint: '/ai/resume',
        body: fd,
        onComplete: (finalContent) => setResult(finalContent),
      });
    } else {
      await runStream({
        endpoint: '/ai/resume',
        body: {
          resumeText: resumeText.trim(),
          targetRole: targetRole.trim(),
          jobDescription: jobDescription.trim(),
          model: selectedModel || undefined,
        },
        onComplete: (finalContent) => setResult(finalContent),
      });
    }
  };

  const handleCopy = async () => {
    if (!activeContent) return;
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="h-10 w-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
            <FileSearch size={20} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              AI Resume Analyzer
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              Upload your PDF resume or paste text for ATS keyword checks and recruiter bullet improvements.
            </p>
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Target Job Role
              </label>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Upload Resume File (PDF / TXT / MD)
              </label>
              {!file ? (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 hover:border-brand-500 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-[#252525]"
                >
                  <FileUp size={16} className="text-brand-500" />
                  <span>Choose PDF or TXT file</span>
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#252525]">
                  <span className="flex items-center gap-2 text-xs font-medium truncate">
                    <FileText size={15} className="text-brand-500 shrink-0" />
                    <span className="truncate">{file.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      if (fileRef.current) fileRef.current.value = '';
                    }}
                    className="p-1 text-zinc-400 hover:text-red-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,.md,.markdown"
                onChange={(e) => handleFilePick(e.target.files?.[0])}
                className="hidden"
              />
            </div>
          </div>

          {!file && (
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Or Paste Resume Text
              </label>
              <textarea
                rows={6}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume education, projects, skills, and experience..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Optional Job Description (for keyword match)
            </label>
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the target job posting requirements..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm"
            />
          </div>

          <div>
            {isGenerating ? (
              <button
                type="button"
                onClick={stopStream}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium"
              >
                <Square size={14} fill="currentColor" />
                Stop Generation
              </button>
            ) : (
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium shadow-sm"
              >
                <Sparkles size={16} />
                Analyze Resume
              </button>
            )}
          </div>
        </form>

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

        {(isWaitingFirstToken || activeContent) && (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Resume Review
              </span>
              {activeContent && !isGenerating && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  {copied ? (
                    <>
                      <Check size={13} className="text-emerald-500" />
                      <span className="text-emerald-500">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}
            </div>
            {isWaitingFirstToken ? (
              <TypingIndicator />
            ) : (
              <div>
                <MarkdownRenderer content={activeContent} />
                {isGenerating && (
                  <span className="inline-block w-2 h-4 ml-1 align-middle bg-brand-500 animate-pulse rounded-sm" />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ResumeAnalyzerPage;
