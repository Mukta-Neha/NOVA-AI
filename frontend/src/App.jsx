import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SettingsProvider } from './context/SettingsContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import DashboardPage from './pages/DashboardPage';
import ChatPage from './pages/ChatPage';
import CodingAssistantPage from './pages/CodingAssistantPage';
import StudyAssistantPage from './pages/StudyAssistantPage';
import InterviewPrepPage from './pages/InterviewPrepPage';
import SummarizerPage from './pages/SummarizerPage';
import DocumentQAPage from './pages/DocumentQAPage';
import ResumeAnalyzerPage from './pages/ResumeAnalyzerPage';
import RoadmapPage from './pages/RoadmapPage';
import DsaProgressPage from './pages/DsaProgressPage';
import MockInterviewPage from './pages/MockInterviewPage';
import QuizCenterPage from './pages/QuizCenterPage';
import KnowledgeBasePage from './pages/KnowledgeBasePage';
import SettingsPage from './pages/SettingsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const App = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SettingsProvider>
          <BrowserRouter>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <LoginPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <RegisterPage />
                  </PublicOnlyRoute>
                }
              />

              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<DashboardPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/tools/code" element={<CodingAssistantPage />} />
                <Route path="/tools/study" element={<StudyAssistantPage />} />
                <Route path="/tools/interview" element={<InterviewPrepPage />} />
                <Route path="/tools/summarize" element={<SummarizerPage />} />
                <Route path="/tools/documents" element={<DocumentQAPage />} />
                <Route path="/tools/resume" element={<ResumeAnalyzerPage />} />
                <Route path="/roadmap" element={<RoadmapPage />} />
                <Route path="/dsa" element={<DsaProgressPage />} />
                <Route path="/mock-interview" element={<MockInterviewPage />} />
                <Route path="/quiz" element={<QuizCenterPage />} />
                <Route path="/knowledge" element={<KnowledgeBasePage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SettingsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
