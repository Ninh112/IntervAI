import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import InterviewSetup from './components/InterviewSetup';
import InterviewRoom from './components/InterviewRoom';
import InterviewHistory from './components/InterviewHistory';
import QuestionBank from './components/QuestionBank';
import ResultView from './components/ResultView';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import ProfilePage from './components/ProfilePage';
import { AuthProvider, useAuth } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import './App.css';

const BACKEND_URL = import.meta.env?.VITE_API_URL || 'http://localhost:5000';

const resolveAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${BACKEND_URL}${path}`;
};

function AppShell() {
  const { isAuthenticated, user, booting } = useAuth();
  const avatarUrl = resolveAssetUrl(user?.avatarUrl || '');

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#0A0F1C] font-sans text-white antialiased">
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/60 bg-[#0A0F1C]/95 backdrop-blur-xl">
        <div className="flex w-full items-center justify-between gap-4 px-6 py-5 sm:px-8 lg:px-12 xl:px-16">
          <Link to="/" className="shrink-0 text-xl font-bold tracking-tight text-white">
            IntervAI
          </Link>
          <nav className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            {[
              { label: 'Dashboard', to: '/' },
              { label: 'Interview Room', to: '/interview' },
              { label: 'History', to: '/history' },
              { label: 'Question Bank', to: '/question-bank' },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 sm:px-5 sm:py-2.5 ${
                    isActive
                      ? 'bg-cyan-400 text-black shadow-[0_0_20px_rgba(34,211,238,0.25)]'
                      : 'bg-slate-800/50 text-white hover:bg-slate-800 hover:shadow-[0_0_12px_rgba(34,211,238,0.08)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            {!booting &&
              (isAuthenticated ? (
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition sm:px-4 ${
                      isActive
                        ? 'bg-cyan-400 text-black'
                        : 'bg-slate-800/50 text-white hover:bg-slate-800'
                    }`
                  }
                >
                  <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-slate-600 bg-slate-950 text-xs font-semibold">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={user?.name || 'Profile'} className="h-full w-full object-cover" />
                    ) : (
                      (user?.name || 'U').slice(0, 1).toUpperCase()
                    )}
                  </span>
                  <span className="hidden sm:inline">{user?.name || 'Profile'}</span>
                </NavLink>
              ) : (
                <>
                  <NavLink
                    to="/login"
                    className="rounded-full bg-slate-800/50 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 sm:px-5 sm:py-2.5"
                  >
                    Log in
                  </NavLink>
                  <NavLink
                    to="/register"
                    className="rounded-full bg-cyan-400 px-4 py-2 text-sm font-medium text-black transition hover:bg-cyan-300 sm:px-5 sm:py-2.5"
                  >
                    Register
                  </NavLink>
                </>
              ))}
          </nav>
        </div>
      </header>

      <main className="w-full flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10 xl:px-14">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview"
            element={
              <ProtectedRoute>
                <InterviewSetup />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview/:sessionId"
            element={
              <ProtectedRoute>
                <InterviewRoom />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <InterviewHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/question-bank"
            element={
              <ProtectedRoute>
                <QuestionBank />
              </ProtectedRoute>
            }
          />
          <Route
            path="/result/:sessionId"
            element={
              <ProtectedRoute>
                <ResultView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
