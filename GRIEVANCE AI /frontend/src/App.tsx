import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import NavBar from './components/NavBar';
import LoginPage from './pages/LoginPage';
import SubmitPage from './pages/SubmitPage';
import TrackPage from './pages/TrackPage';
import ProfilePage from './pages/ProfilePage';
import DashboardPage from './pages/DashboardPage';
import ReportsPage from './pages/ReportsPage';
import { Loader2 } from 'lucide-react';

const ProtectedRoute = ({ children, allowedRole }: { children: React.ReactNode, allowedRole: 'citizen' | 'municipal' }) => {
  const { user, role, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary w-8 h-8"/></div>;
  if (!user || role !== allowedRole) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function App() {
  const { user, role, loading } = useAuth();

  if (loading) return <div className="min-h-screen bg-slate-50 flex items-center justify-center"><Loader2 className="animate-spin text-primary w-8 h-8"/></div>;

  return (
    <BrowserRouter>
      {user && <NavBar />}
      <div className={`min-h-screen flex flex-col ${user ? 'pt-16' : ''}`}>
        <main className={`flex-1 w-full mx-auto ${user ? 'max-w-7xl p-4 sm:p-6 lg:p-8' : ''}`}>
          <Routes>
            <Route path="/" element={user ? <Navigate to={role === 'municipal' ? '/dashboard' : '/submit'} replace /> : <LoginPage />} />
            
            {/* Citizen Routes */}
            <Route path="/submit" element={<ProtectedRoute allowedRole="citizen"><SubmitPage /></ProtectedRoute>} />
            <Route path="/track" element={<ProtectedRoute allowedRole="citizen"><TrackPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute allowedRole="citizen"><ProfilePage /></ProtectedRoute>} />

            {/* Municipal Routes */}
            <Route path="/dashboard" element={<ProtectedRoute allowedRole="municipal"><DashboardPage /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute allowedRole="municipal"><ReportsPage /></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
