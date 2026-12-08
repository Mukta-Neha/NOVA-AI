import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Moon,
  Save,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { extractErrorMessage } from '../services/api';

const SettingsPage = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const {
    settings,
    availableModels,
    apiConfigured,
    loadingSettings,
    updateSettings,
  } = useSettings();

  const [formTheme, setFormTheme] = useState(theme);
  const [defaultModel, setDefaultModel] = useState('');
  const [systemInstructions, setSystemInstructions] = useState('');
  const [streamResponses, setStreamResponses] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (settings) {
      setFormTheme(settings.theme || theme);
      setDefaultModel(settings.defaultModel || availableModels[0] || '');
      setSystemInstructions(settings.systemInstructions || '');
      setStreamResponses(settings.streamResponses !== false);
    }
  }, [settings, availableModels, theme]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage('');
    setError('');

    try {
      await updateSettings({
        theme: formTheme,
        defaultModel,
        systemInstructions,
        streamResponses,
      });
      setStatusMessage('Settings saved successfully.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save settings.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="h-10 w-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
            <Settings size={20} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Settings &amp; Preferences
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              Customize your theme, default backend-supported AI model, and assistant instructions.
            </p>
          </div>
        </div>

        {/* Account Profile Card */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#1b1b1b] p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-11 w-11 rounded-full bg-brand-500/15 text-brand-500 flex items-center justify-center shrink-0">
              <User size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {user?.name}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {user?.email}
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-xs font-medium shrink-0 ${
              apiConfigured
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
            }`}
          >
            {apiConfigured ? 'AI API Connected' : 'AI API Key Needed'}
          </span>
        </div>

        {!apiConfigured && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
            <AlertCircle size={17} className="shrink-0 mt-0.5" />
            <span>
              Backend AI API key is not configured yet. Add <code className="font-mono">OPENAI_API_KEY</code> in <code className="font-mono">backend/.env</code> and restart the backend server.
            </span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            <AlertCircle size={17} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {statusMessage && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 size={17} className="shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}

        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1b1b1b] p-5 sm:p-6 space-y-5 shadow-sm"
        >
          <div>
            <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-2">
              Appearance Theme
            </label>
            <div className="grid grid-cols-2 gap-3 max-w-sm">
              <button
                type="button"
                onClick={() => setFormTheme('dark')}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors ${
                  formTheme === 'dark'
                    ? 'bg-brand-500 text-white border-brand-500'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <Moon size={16} />
                Dark
              </button>
              <button
                type="button"
                onClick={() => setFormTheme('light')}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors ${
                  formTheme === 'light'
                    ? 'bg-brand-500 text-white border-brand-500'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <Sun size={16} />
                Light
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="settings-model"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-1.5"
            >
              Default AI Model
            </label>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">
              Limited strictly to models supported by your active backend configuration.
            </p>
            <select
              id="settings-model"
              value={defaultModel}
              onChange={(e) => setDefaultModel(e.target.value)}
              disabled={loadingSettings || availableModels.length === 0}
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            >
              {availableModels.map((modelId) => (
                <option key={modelId} value={modelId}>
                  {modelId}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-instructions"
              className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-1.5"
            >
              Custom System Instructions (Optional)
            </label>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">
              Tell NOVA AI how you prefer responses (e.g., &ldquo;I am a B.Tech IT student preparing for Java &amp; SDE interviews; keep explanations concise with examples.&rdquo;).
            </p>
            <textarea
              id="settings-instructions"
              rows={4}
              maxLength={2000}
              value={systemInstructions}
              onChange={(e) => setSystemInstructions(e.target.value)}
              placeholder="Enter custom instructions for NOVA AI..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#2a2a2a] text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-1">
            <div>
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Stream AI Responses
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Display tokens live as they are generated (enables Stop Generation button).
              </p>
            </div>
            <input
              type="checkbox"
              checked={streamResponses}
              onChange={(e) => setStreamResponses(e.target.checked)}
              aria-label="Stream AI Responses"
              className="h-4 w-4 accent-brand-500 cursor-pointer"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-medium shadow-sm transition-colors"
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Save Settings
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SettingsPage;
