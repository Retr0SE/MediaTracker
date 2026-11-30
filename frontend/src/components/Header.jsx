import { useAuth } from '../contexts/AuthContext'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useToast } from '../contexts/ToastContext'
import { useState, useEffect } from 'react'
import { API_BASE_URL } from '../config'
import ConfirmModal from './ConfirmModal'
import { useTheme } from '@/hooks/useTheme'

export default function Header({ isSimple = false}){
    const { authFetch, logout, token } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()
    const { showToast } = useToast()

    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false)
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false)

    const [searchQuery, setSearchQuery] = useState('')
    const [searchResults, setSearchResults] = useState([])
    const [showDropdown, setShowDropdown] = useState(false)
    const [isSearching, setIsSearching] = useState(false)

    const { theme, toggleTheme } = useTheme()

    const handleLogoutConfirm = () => {
        setIsLogoutModalOpen(false)
        logout()
        showToast('Ви вийшли з системи.', 'info')
        navigate("/", {replace: true})   
    }

    const toggleMenu = () => setIsMenuOpen(!isMenuOpen)
    const closeMenu = () => {
        setIsMenuOpen(false)
        setShowDropdown(false)
    }
     
    const isActive = (path) => {
        return location.pathname.startsWith(path)
    }

    const getPosterUrl = (url) => {
        if (!url || url === 'N/A')return 'https://placehold.co/400x600?text=No+Poster'
        if(url.startsWith('file://') || url.includes(':\\')){
            return 'https://placehold.co/400x600?text=Path+Error'
        }
        if (url.startsWith('/')){
            return `${API_BASE_URL}${url}`
        }
        if(!url.startsWith('http')){
            if(url.startsWith('MV5')){
                return `https://m.media-amazon.com/images/M/${url}`
            }
            return 'https://placehold.co/400x600?text=Invalid+URL'
        }
        return url

    }
    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if(searchQuery.trim().length >= 3) {
                setIsSearching(true)
                try{
                    const response = await authFetch(`/api/catalog/search/?q=${searchQuery}`)
                    if(response.ok){
                        const data = await response.json()
                        setSearchResults(data)
                        setShowDropdown(true)
                    }
                } catch (error){
                    console.error("Помилка пошуку", error)
                } finally {
                    setIsSearching(false)
                }
            } else {
                setSearchResults([])
                setShowDropdown(false)
            }
        }, 250)
        return () => clearTimeout(delayDebounceFn)
    }, [searchQuery, authFetch])

    useEffect(() => {
        const handleClickOutside = (event) => {
            if(!event.target.closest('.header-search-wrapper')){
                setShowDropdown(false)
            }
        }
        document.addEventListener('click', handleClickOutside)
        return () => document.removeEventListener('click', handleClickOutside)
    }, [])
    useEffect(() => {
        if(isMobileSearchOpen || isMenuOpen){
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }
        return () => {
            document.body.style.overflow = ''
        }
    }, [isMobileSearchOpen, isMenuOpen])

    const handleSelectAndAdd = async (title, type, imdbID ) => {
        setShowDropdown(false)
        setSearchQuery('')
        closeMenu()

        try{
            const response = await authFetch('/api/add/', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ title, media_type: type === 'series' ? 'series' : 'movie', imdb_id: imdbID})
            })
            if (response.ok){
                showToast('Тайтл успішно додано до вашого списку!', 'success')
                if(location.pathname === '/my-list' || location.pathname === '/'){
                    window.dispatchEvent(new Event('mediaAdded'))
                }
            } else if(response.status === 200){
                showToast('Цей тайтл вже є у вашому списку.', 'error')
            } else {
                showToast('Сталася помилка при додаванні.', 'error')
            }
        } catch (error){
            showToast('Помилка з\'єднання з сервером', 'error')
        }
    }
return (
    <>
        <header className="app-header">
            {isMobileSearchOpen ? (
                <div className="mobile-search-active-container">
                    <button className="btn-close-mobile-search" onClick={() => setIsMobileSearchOpen(false)}>
                        <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none">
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
                            onFocus={() => { if(searchResults.length > 0) setShowDropdown(true) }}
                            autoFocus
                        />
                        {isSearching && <span className="header-search-icon" title="Пошук...">⏳</span>}
                        {!isSearching && searchQuery && (
                            <span
                                onClick={() => { setSearchQuery(''); setSearchResults([]); setShowDropdown(false); }}
                                className="search-clear-btn"
                                title="Очистити пошук"
                            >✖</span>
                        )}
                        {showDropdown && searchResults.length > 0 && (
                            <div className="search-dropdown glass-dropdown">
                                {searchResults.map(item => (
                                    <div key={item.imdbID} className="search-item" onClick={() => handleSelectAndAdd(item.Title, item.Type, item.imdbID)}>
                                        <img src={getPosterUrl(item.Poster)} alt="poster" className="search-item-poster" />
                                        <div>
                                            <strong className="search-item-title">{item.Title} ({item.Year})</strong>
                                            <span className="search-item-type">{item.Type === 'series' ? '📺 Серіал' : '🎬 Фільм'}</span>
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
                                    onFocus={() => { if(searchResults.length > 0) setShowDropdown(true) }}
                                />
                                {searchQuery && (
                                    <span 
                                        onClick={() => { setSearchQuery(''); setSearchResults([]); setShowDropdown(false); }}
                                        className="search-clear-btn"
                                        title="Очистити пошук"
                                    >✖</span>
                                )}
                                {showDropdown && searchResults.length > 0 && (
                                    <div className="search-dropdown glass-dropdown">
                                        {searchResults.map(item => (
                                            <div key={item.imdbID} className="search-item" onClick={() => handleSelectAndAdd(item.Title, item.Type, item.imdbID)}>
                                                <img src={getPosterUrl(item.Poster)} alt="poster" className="search-item-poster" />
                                                <div>
                                                    <strong className="search-item-title">{item.Title} ({item.Year})</strong>
                                                    <span className="search-item-type">{item.Type === 'series' ? '📺 Серіал' : '🎬 Фільм'}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="mobile-header-controls">
                                <button className="btn-mobile-search" onClick={() => setIsMobileSearchOpen(true)}>
                                    <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2.5" fill="none">
                                        <circle cx="11" cy="11" r="8"></circle>
                                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                                    </svg>
                                </button>
                                
                                <button className={`burger-btn ${isMenuOpen ? 'open' : ''}`} onClick={toggleMenu}>
                                    <span className="burger-line"></span>
                                    <span className="burger-line"></span>
                                    <span className="burger-line"></span>
                                </button>
                            </div>

                            <nav className={`header-nav ${isMenuOpen ? 'mobile-open' : ''}`}>
                                <Link to="/my-list" className={`btn-nav ${isActive('/my-list') || isActive('/catalog') ? 'active-link' : ''}`} onClick={closeMenu}>
                                    Мій список
                                </Link>
                                <Link to="/friends" className={`btn-nav ${isActive('/friends') || isActive('/user') ? 'active-link' : ''}`} onClick={closeMenu}>
                                    Друзі
                                </Link>
                                <Link to="/profile" className={`btn-nav profile-icon-link ${isActive('/profile') ? 'active-link' : ''}`} onClick={closeMenu} title="Мій профіль">
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                        <circle cx="12" cy="7" r="4"></circle>
                                    </svg>
                                    <span className="profile-text-mobile">Профіль</span>
                                </Link>
                                <Link to="/about" className={`btn-nav ${isActive('/about') ? 'active-link' : ''}`} onClick={closeMenu}>
                                    Про проєкт
                                </Link>
                                <button
                                    type="button"
                                    onClick={toggleTheme}
                                    className="btn-nav"
                                    aria-label="Перемкнути тему"
                                    title={theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
                                >
                                    {theme === 'dark' ? '☀️' : '🌙'}
                                </button>
                                <button onClick={() => { closeMenu(); setIsLogoutModalOpen(true); }} className="btn-nav btn-logout">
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
                        <Link to="/about" className={`btn-nav ${isActive('/about') ? 'active-link' : ''}`}>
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
                            title={theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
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