import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/layout/Layout';
import Header from '@/components/Header';

import LandingPage from '@/pages/LandingPage';
import AboutPage from '@/pages/AboutPage';
import MyListPage from '@/pages/MyListPage';
import FriendsListPage from '@/pages/FriendsListPage';
import MediaDetailsPage from '@/pages/MediaDetailsPage';
import ProfilePage from '@/pages/ProfilePage';
import FriendProfilePage from '@/pages/FriendProfilePage';
import NotFoundPage from '@/pages/NotFoundPage';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import DashboardPage from '@/pages/DashboardPage';
import MediaCreatePage from './pages/MediaCreatePage';
import MediaEditPage from './pages/MediaEditPage';

function App() {
  const isAuthenticated = useAuthStore((state) => Boolean(state.accessToken));

  return (
    <ErrorBoundary>
      <Routes>
        <Route
          path="/login"
          element={
            !isAuthenticated ? (
              <>
                <Header isSimple />
                <LoginPage />
              </>
            ) : (
              <Navigate to="/my-list" replace />
            )
          }
        />
        <Route
          path="/register"
          element={
            !isAuthenticated ? (
              <>
                <Header isSimple />
                <RegisterPage />
              </>
            ) : (
              <Navigate to="/my-list" replace />
            )
          }
        />
        <Route
          path="/"
          element={!isAuthenticated ? <LandingPage /> : <Navigate to="/my-list" replace />}
        />

        <Route element={<Layout />}>
          <Route path="/about" element={<AboutPage />} />
          <Route
            path="/my-list"
            element={
              <ProtectedRoute>
                <MyListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-list/create"
            element={
              <ProtectedRoute>
                <MediaCreatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-list/:id/edit"
            element={
              <ProtectedRoute>
                <MediaEditPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/friends"
            element={
              <ProtectedRoute>
                <FriendsListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/title/:id"
            element={
              <ProtectedRoute>
                <MediaDetailsPage />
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
          <Route
            path="/users/:id"
            element={
              <ProtectedRoute>
                <FriendProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}

export default App;