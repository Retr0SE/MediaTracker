import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import ErrorBoundary from '@/components/common/ErrorBoundary'
import Layout from '@/components/layout/Layout'
import Header from '@/components/Header'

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

function App() {

  const {isAuthenticated} = useAuth()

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
            element={isAuthenticated ? <MyListPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/friends"
            element={isAuthenticated ? <FriendsListPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/title/:id"
            element={isAuthenticated ? <MediaDetailsPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/profile"
            element={isAuthenticated ? <ProfilePage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/users/:id"
            element={isAuthenticated ? <FriendProfilePage /> : <Navigate to="/" replace />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}

export default App