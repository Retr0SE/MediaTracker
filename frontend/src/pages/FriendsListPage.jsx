import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { isCancel } from 'axios';
import { useToast } from '@/contexts/ToastContext';
import { API_BASE_URL } from '@/constants';
import api, { getApiErrorMessage } from '@/services/api';
import OnlineStatusBadge from '@/components/OnlineStatusBadge';

const FriendsListPage = () => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const [myFriends, setMyFriends] = useState([]);
  const [isLoadingFriends, setIsLoadingFriends] = useState(true);

  const { showToast } = useToast();

  const getAvatarUrl = (avatarPath) => {
    if (!avatarPath) return 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
    if (avatarPath.startsWith('http')) return avatarPath;
    const path = avatarPath.startsWith('/') ? avatarPath : `/${avatarPath}`;
    return `${API_BASE_URL}${path}`;
  };

  useEffect(() => {
    let isCancelled = false;

    const fetchFriends = async () => {
      try {
        const { data } = await api.get('/users/friends/');
        if (!isCancelled) {
          setMyFriends(data.results || data || []);
        }
      } catch (error) {
        if (!isCancelled) {
          console.error('Помилка завантаження друзів:', error);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingFriends(false);
        }
      }
    };

    fetchFriends();
    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const delayDebounceFn = setTimeout(async () => {
      setIsSearching(true);
      try {
        const { data } = await api.get('/users/search/', {
          params: { q: trimmed },
          signal: controller.signal,
        });
        setSearchResults(data.results || data || []);
      } catch (error) {
        if (!isCancel(error)) {
          console.error('Search error:', error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 500);

    return () => {
      clearTimeout(delayDebounceFn);
      controller.abort();
    };
  }, [query]);

  const handleToggleFollow = async (userId) => {
    try {
      const { data } = await api.post(`/users/follow/${userId}/`);

      if (data.status === 'followed') {
        showToast('Ви підписалися!', 'success');
        setSearchResults((prev) =>
          prev.map((user) => (user.id === userId ? { ...user, is_following: true } : user))
        );

        const userToAdd = searchResults.find((u) => u.id === userId);
        if (userToAdd) {
          setMyFriends((prev) =>
            prev.some((friend) => friend.id === userId)
              ? prev
              : [{ ...userToAdd, is_following: true }, ...prev]
          );
        }
      } else if (data.status === 'unfollowed') {
        showToast('Ви відписалися', 'info');
        setSearchResults((prev) =>
          prev.map((user) => (user.id === userId ? { ...user, is_following: false } : user))
        );
        setMyFriends((prev) => prev.filter((friend) => friend.id !== userId));
      }
    } catch (error) {
      showToast(getApiErrorMessage(error, "Помилка з'єднання"), 'error');
    }
  };

  const isSearchingMode = query.trim().length >= 3;
  const displayUsers = isSearchingMode ? searchResults : myFriends;

  return (
    <div className="home-wrapper">
      <div
        className="app-container"
        style={{ position: 'relative', zIndex: 1, paddingTop: '30px', paddingBottom: '50px' }}
      >
        <div
          style={{
            position: 'relative',
            marginBottom: '40px',
            maxWidth: '600px',
            margin: '0 auto 40px auto',
          }}
        >
          <input
            type="text"
            className="search-input-glass"
            placeholder="Знайти користувачів за нікнеймом..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingRight: '45px', width: '100%' }}
          />
          {query && (
            <span
              className="search-clear-btn"
              onClick={() => {
                setQuery('');
                setSearchResults([]);
              }}
              title="Очистити"
            >
              ✖
            </span>
          )}
        </div>

        <div className="filters-sort-row" style={{ marginBottom: '24px', justifyContent: 'center' }}>
          <h2 className="community-title" style={{ margin: 0, textAlign: 'center' }}>
            {isSearchingMode
              ? isSearching
                ? 'Шукаємо...'
                : 'Результати пошуку'
              : 'Мої підписки'}
          </h2>
        </div>

        <div className="friends-list-container">
          {isLoadingFriends && !isSearchingMode ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="skeleton-card"
                style={{ height: '80px', borderRadius: '16px' }}
              ></div>
            ))
          ) : displayUsers.length === 0 ? (
            <div className="empty-state-glass">
              <p>
                {isSearchingMode ? 'Користувачів не знайдено.' : 'Ви ще нікого не відстежуєте.'}
              </p>
            </div>
          ) : (
            displayUsers.map((user) => (
              <div key={user.id} className="glass-card friend-row-card">
                <div className="friend-avatar-wrapper">
                  <Link to={`/users/${user.id}`}>
                    <img
                      src={getAvatarUrl(user.avatar)}
                      alt={user.username}
                      className="friend-avatar-img"
                    />
                  </Link>
                </div>

                <div className="friend-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <Link to={`/users/${user.id}`} style={{ textDecoration: 'none' }}>
                      <h3 className="friend-username">{user.username}</h3>
                    </Link>
                    <OnlineStatusBadge userId={user.id} />
                  </div>
                  <p className="friend-status">
                    {user.is_following ? 'Відстежується' : 'Новий користувач'}
                  </p>
                </div>

                <div className="friend-actions">
                  <button
                    onClick={() => handleToggleFollow(user.id)}
                    className={`btn-follow-compact ${user.is_following ? 'is-following' : 'not-following'}`}
                  >
                    {user.is_following ? 'Відписатися' : 'Підписатися'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default FriendsListPage;