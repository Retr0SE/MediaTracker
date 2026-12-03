import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { isCancel } from 'axios';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/contexts/ToastContext';
import { useTheme } from '@/hooks/useTheme';
import { API_BASE_URL } from '@/constants';
import api, { getApiErrorMessage } from '@/services/api';
import ConfirmModal from './ConfirmModal';
import NotificationBell from './NotificationBell';
import { useNotificationsStore } from '@/stores/notificationsStore';
import { usePresenceStore } from '@/stores/presenceStore';

export default function Header({ isSimple = false }) {
  const token = useAuthStore((state) => state.accessToken);
  const logout = useAuthStore((state) => state.logout);
  const queryClient = useQueryClient();

  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const { theme, toggleTheme } = useTheme();

  const handleLogoutConfirm = async () => {
    setIsLogoutModalOpen(false);
    await logout();
    useNotificationsStore.getState().clearAll();
    usePresenceStore.getState().reset();
    queryClient.clear();
    showToast('Ви вийшли з системи.', 'info');
    navigate('/', { replace: true });
  };

  const toggleMenu = () => setIsMenuOpen((prev) => !prev);
  const closeMenu = () => {
    setIsMenuOpen(false);
    setShowDropdown(false);
  };

  const isActive = (path) => location.pathname.startsWith(path);

  const getPosterUrl = (url) => {
    if (!url || url === 'N/A') return 'https://placehold.co/400x600?text=No+Poster';
    if (url.startsWith('file://') || url.includes(':\\')) {
      return 'https://placehold.co/400x600?text=Path+Error';
    }
    if (url.startsWith('/')) {
      return `${API_BASE_URL}${url}`;
    }
    if (!url.startsWith('http')) {
      if (url.startsWith('MV5')) {
        return `https://m.media-amazon.com/images/M/${url}`;
      }
      return 'https://placehold.co/400x600?text=Invalid+URL';
    }
    return url;
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    const controller = new AbortController();
    const delayDebounceFn = setTimeout(async () => {
      setIsSearching(true);
      try {
        const { data } = await api.get('/catalog/search/', {
          params: { q: trimmed },
          signal: controller.signal,
        });
        setSearchResults(data);
        setShowDropdown(true);
      } catch (error) {
        if (!isCancel(error)) {
          console.error('Помилка пошуку', error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(delayDebounceFn);
      controller.abort();
    };
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.header-search-wrapper')) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMobileSearchOpen || isMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileSearchOpen, isMenuOpen]);

  const handleSelectAndAdd = async (title, type, imdbID) => {
    setShowDropdown(false);
    setSearchQuery('');
    closeMenu();

    try {
      const response = await api.post('/add/', {
        title,
        media_type: type === 'series' ? 'series' : 'movie',
        imdb_id: imdbID,
      });

      if (response.status === 200) {
        showToast('Цей тайтл вже є у вашому списку.', 'info');
        return;
      }

      showToast('Тайтл успішно додано до вашого списку!', 'success');
      queryClient.invalidateQueries({ queryKey: ['my-list'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (location.pathname === '/my-list' || location.pathname === '/') {
        window.dispatchEvent(new Event('mediaAdded'));
      }
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Сталася помилка при додаванні.'), 'error');
    }
  };

  return (
    <>
      <header className="app-header">
        {isMobileSearchOpen ? (
          <div className="mobile-search-active-container">
            <button
              className="btn-close-mobile-search"
              onClick={() => setIsMobileSearchOpen(false)}
            >
              <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              >
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
            </button>
            <div className="header-search-wrapper mobile-active">
              <input
                type="text"
                className="search-input-glass header-search-input"
                placeholder="Знайти фільм..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => {
                  if (searchResults.length > 0) setShowDropdown(true);
                }}
                autoFocus
              />
              {isSearching && (
                <span className="header-search-icon" title="Пошук...">
                  ⏳
                </span>
              )}
              {!isSearching && searchQuery && (
                <span
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                    setShowDropdown(false);
                  }}
                  className="search-clear-btn"
                  title="Очистити пошук"
                >
                  ✖
                </span>
              )}
              {showDropdown && searchResults.length > 0 && (
                <div className="search-dropdown glass-dropdown">
                  {searchResults.map((item) => (
                    <div
                      key={item.imdbID}
                      className="search-item"
                      onClick={() => handleSelectAndAdd(item.Title, item.Type, item.imdbID)}
                    >
                      <img
                        src={getPosterUrl(item.Poster)}
                        alt="poster"
                        className="search-item-poster"
                      />
                      <div>
                        <strong className="search-item-title">
                          {item.Title} ({item.Year})
                        </strong>
                        <span className="search-item-type">
                          {item.Type === 'series' ? '📺 Серіал' : '🎬 Фільм'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            <Link to="/" className="header-logo" onClick={closeMenu}>
              <span className="header-logo-text">KINEMIO</span>
            </Link>

            {!isSimple && token && (
              <>
                <div className="header-search-wrapper desktop-only">
                  <input
                    type="text"
                    className="search-input-glass header-search-input"
                    placeholder="Знайти фільм..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => {
                      if (searchResults.length > 0) setShowDropdown(true);
                    }}
                  />
                  {isSearching && (
                    <span className="header-search-icon" title="Пошук...">
                      ⏳
                    </span>
                  )}
                  {!isSearching && searchQuery && (
                    <span
                      onClick={() => {
                        setSearchQuery('');
                        setSearchResults([]);
                        setShowDropdown(false);
                      }}
                      className="search-clear-btn"
                      title="Очистити пошук"
                    >
                      ✖
                    </span>
                  )}
                  {showDropdown && searchResults.length > 0 && (
                    <div className="search-dropdown glass-dropdown">
                      {searchResults.map((item) => (
                        <div
                          key={item.imdbID}
                          className="search-item"
                          onClick={() => handleSelectAndAdd(item.Title, item.Type, item.imdbID)}
                        >
                          <img
                            src={getPosterUrl(item.Poster)}
                            alt="poster"
                            className="search-item-poster"
                          />
                          <div>
                            <strong className="search-item-title">
                              {item.Title} ({item.Year})
                            </strong>
                            <span className="search-item-type">
                              {item.Type === 'series' ? '📺 Серіал' : '🎬 Фільм'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mobile-header-controls">
                  <button
                    className="btn-mobile-search"
                    onClick={() => setIsMobileSearchOpen(true)}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="20"
                      height="20"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      fill="none"
                    >
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                  </button>

                  <button
                    className={`burger-btn ${isMenuOpen ? 'open' : ''}`}
                    onClick={toggleMenu}
                  >
                    <span className="burger-line"></span>
                    <span className="burger-line"></span>
                    <span className="burger-line"></span>
                  </button>
                </div>

                <nav className={`header-nav ${isMenuOpen ? 'mobile-open' : ''}`}>
                    <Link
                        to="/dashboard"
                        className={`btn-nav ${isActive('/dashboard') ? 'active-link' : ''}`}
                        onClick={closeMenu}
                        >
                        Огляд
                    </Link>
                  <Link
                    to="/my-list"
                    className={`btn-nav ${
                      isActive('/my-list') || isActive('/catalog') ? 'active-link' : ''
                    }`}
                    onClick={closeMenu}
                  >
                    Мій список
                  </Link>
                  <Link
                    to="/friends"
                    className={`btn-nav ${
                      isActive('/friends') || isActive('/user') ? 'active-link' : ''
                    }`}
                    onClick={closeMenu}
                  >
                    Друзі
                  </Link>
                  <Link
                    to="/profile"
                    className={`btn-nav profile-icon-link ${
                      isActive('/profile') ? 'active-link' : ''
                    }`}
                    onClick={closeMenu}
                    title="Мій профіль"
                  >
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    <span className="profile-text-mobile">Профіль</span>
                  </Link>
                  <Link
                    to="/about"
                    className={`btn-nav ${isActive('/about') ? 'active-link' : ''}`}
                    onClick={closeMenu}
                  >
                    Про проєкт
                  </Link>
                  <NotificationBell/>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="btn-nav"
                    aria-label="Перемкнути тему"
                    title={
                      theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'
                    }
                  >
                    {theme === 'dark' ? '☀️' : '🌙'}
                  </button>
                  <button
                    onClick={() => {
                      closeMenu();
                      setIsLogoutModalOpen(true);
                    }}
                    className="btn-nav btn-logout"
                  >
                    Вихід
                  </button>
                </nav>
              </>
            )}
            {!isSimple && !token && (
              <nav className="header-nav">
                <Link to="/" className="btn-nav">
                  Головна
                </Link>
                <Link
                  to="/about"
                  className={`btn-nav ${isActive('/about') ? 'active-link' : ''}`}
                >
                  Про проєкт
                </Link>
                <Link to="/login" className="btn-nav">
                  Увійти
                </Link>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="btn-nav"
                  aria-label="Перемкнути тему"
                  title={
                    theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'
                  }
                >
                  {theme === 'dark' ? '☀️' : '🌙'}
                </button>
              </nav>
            )}
          </>
        )}
      </header>

      <ConfirmModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
        title="Вихід з системи"
        confirmText="Так, вийти"
        confirmType="danger"
      >
        Ви впевнені, що хочете вийти зі свого акаунта?
      </ConfirmModal>
    </>
  );
}