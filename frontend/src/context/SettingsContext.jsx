import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { settingsApi } from '../services/api';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

const SettingsContext = createContext(null);

export const SettingsProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { setTheme } = useTheme();

  const [settings, setSettings] = useState(null);
  const [availableModels, setAvailableModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [apiConfigured, setApiConfigured] = useState(true);
  const [loadingSettings, setLoadingSettings] = useState(false);

  const refreshSettings = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingSettings(true);
    try {
      const res = await settingsApi.get();
      const s = res.data?.settings;
      const models = res.data?.availableModels || [];
      setSettings(s);
      setAvailableModels(models);
      setApiConfigured(res.data?.apiConfigured !== false);
      if (s?.defaultModel && models.includes(s.defaultModel)) {
        setSelectedModel(s.defaultModel);
      } else if (models.length > 0) {
        setSelectedModel(models[0]);
      }
      if (s?.theme === 'dark' || s?.theme === 'light') {
        setTheme(s.theme);
      }
    } catch {
      // Non-fatal on initial load
    } finally {
      setLoadingSettings(false);
    }
  }, [isAuthenticated, setTheme]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshSettings();
    } else {
      setSettings(null);
      setAvailableModels([]);
      setSelectedModel('');
    }
  }, [isAuthenticated, refreshSettings]);

  const updateSettings = async (payload) => {
    const res = await settingsApi.update(payload);
    const s = res.data?.settings;
    const models = res.data?.availableModels || availableModels;
    setSettings(s);
    setAvailableModels(models);
    setApiConfigured(res.data?.apiConfigured !== false);
    if (s?.defaultModel) {
      setSelectedModel(s.defaultModel);
    }
    if (s?.theme === 'dark' || s?.theme === 'light') {
      setTheme(s.theme);
    }
    return res.data;
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        availableModels,
        selectedModel,
        setSelectedModel,
        apiConfigured,
        loadingSettings,
        updateSettings,
        refreshSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return ctx;
};
