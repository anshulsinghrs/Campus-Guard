import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import AuthModal from './components/AuthModal.jsx';
import PostDetail from './components/PostDetail.jsx';
import Toast from './components/Toast.jsx';
import HomePage from './pages/HomePage.jsx';
import MapPage from './pages/MapPage.jsx';
import ReportPage from './pages/ReportPage.jsx';
import EventsPage from './pages/EventsPage.jsx';
import NoticesPage from './pages/NoticesPage.jsx';
import LostFoundPage from './pages/LostFoundPage.jsx';
import InstagramPage from './pages/InstagramPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { usePosts } from './context/PostContext.jsx';
import { useUI } from './context/UIContext.jsx';
import { isDemoMode } from './services/api.js';

function Protected({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return <div className="page-loading">Loading…</div>;
  if (!user) return <Navigate to="/" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { authOpen } = useUI();
  const { selectedPost, setSelectedPost } = usePosts();

  return (
    <div className="app">
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/report" element={<ReportPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/notices" element={<NoticesPage />} />
          <Route path="/lost-found" element={<LostFoundPage />} />
          <Route path="/tsg" element={<InstagramPage />} />
          <Route
            path="/dashboard"
            element={
              <Protected>
                <DashboardPage />
              </Protected>
            }
          />
          <Route
            path="/profile"
            element={
              <Protected>
                <ProfilePage />
              </Protected>
            }
          />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route
            path="/admin"
            element={
              <Protected adminOnly>
                <AdminPage />
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {selectedPost && (
        <PostDetail
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
        />
      )}
      {authOpen && <AuthModal />}
      <Toast />
      {isDemoMode() && (
        <a
          className="demo-badge glass"
          href="https://github.com/anshulsinghrs/Campus-Guard"
          target="_blank"
          rel="noreferrer"
          title="This is a frontend-only live demo with illustrative sample data"
        >
          <span className="demo-dot" /> Live demo · sample data
        </a>
      )}
    </div>
  );
}
