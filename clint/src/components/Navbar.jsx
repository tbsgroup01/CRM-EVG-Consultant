import React, { useState, useEffect, useRef } from 'react';
import { Menu, Search, Bell, PanelLeftClose, PanelLeftOpen, LogOut, ChevronDown, MonitorDown } from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export const Navbar = ({
  user,
  logout,
  searchVal,
  handleSearch,
  searchResults,
  setSearchVal,
  setSearchResults,
  unreadCount,
  notifOpen,
  setNotifOpen,
  notifications,
  markNotifRead,
  setNotifications,
  setMobileOpen,
  sidebarHidden,
  setSidebarHidden,
  faviconIcon
}) => {
  const navigate = useNavigate();
  const notifRef = useRef(null);
  const searchRef = useRef(null);
  const profileRef = useRef(null);
  const [avatarError, setAvatarError] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const avatarSrc = faviconIcon || user?.profile_image;

  useEffect(() => {
    setAvatarError(false);
  }, [avatarSrc]);

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('blob:') || path.startsWith('data:') || path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5505';
    return `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };

    if (notifOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [notifOpen, setNotifOpen]);

  useEffect(() => {
    const handleClickOutsideSearch = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchResults([]);
      }
    };

    if (searchResults.length > 0) {
      document.addEventListener('mousedown', handleClickOutsideSearch);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutsideSearch);
    };
  }, [searchResults, setSearchResults]);

  useEffect(() => {
    const handleClickOutsideProfile = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    if (profileOpen) {
      document.addEventListener('mousedown', handleClickOutsideProfile);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutsideProfile);
    };
  }, [profileOpen]);

  return (
    <header className="relative h-16 sm:h-20 bg-white/65 backdrop-blur-2xl border-b border-white/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] flex items-center justify-between px-3 sm:px-6 z-20 shrink-0 gap-2">
      <div className="flex items-center flex-1 min-w-0">
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="group lg:hidden p-2 -ml-1 text-slate-500 hover:text-blue-600 hover:bg-white/80 hover:shadow-[0_4px_12px_rgba(59,130,246,0.18)] rounded-xl mr-2 shrink-0 transition-all duration-300 cursor-pointer"
        >
          <Menu className="h-5 w-5 sm:h-6 sm:w-6 transition-transform duration-300 group-hover:scale-110" />
        </button>
        <button
          onClick={() => setSidebarHidden((prev) => !prev)}
          aria-label={sidebarHidden ? 'Show sidebar' : 'Hide sidebar'}
          title={sidebarHidden ? 'Show sidebar' : 'Hide sidebar'}
          className="group hidden lg:inline-flex p-2 -ml-1 text-slate-500 hover:text-blue-600 hover:bg-white/80 hover:shadow-[0_4px_14px_rgba(59,130,246,0.18)] hover:ring-1 hover:ring-blue-200/70 rounded-xl mr-3 shrink-0 transition-all duration-300 cursor-pointer"
        >
          {sidebarHidden ? (
            <PanelLeftOpen className="h-5 w-5 transition-transform duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_6px_rgba(37,99,235,0.4)]" />
          ) : (
            <PanelLeftClose className="h-5 w-5 transition-transform duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_6px_rgba(37,99,235,0.4)]" />
          )}
        </button>
        <div ref={searchRef} className="relative w-full max-w-xs sm:max-w-sm md:max-w-md group">
          <Search className="absolute left-3 top-2.5 sm:top-3 h-4 w-4 text-slate-400 group-focus-within:text-blue-600 transition-colors duration-300" />
          <input
            type="text"
            value={searchVal}
            onChange={handleSearch}
            placeholder="Search leads, cases, documents..."
            className="w-full pl-9 pr-3 sm:pr-16 py-2 sm:py-2.5 border border-white/70 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300 bg-white/60 focus:bg-white/90 backdrop-blur-md shadow-inner transition-all duration-300"
          />
          <div className="hidden sm:block absolute right-3 top-3 text-[10px] font-bold text-slate-400 border border-slate-200/80 rounded px-1.5 py-0.5 bg-white/80 leading-none">
            Ctrl + K
          </div>
          {searchResults.length > 0 && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-md border border-gray-200 shadow-lg z-50 max-h-80 overflow-y-auto">
              {searchResults.map((r, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setSearchVal('');
                    setSearchResults([]);
                    navigate(r.quickAction);
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 flex items-center justify-between text-sm"
                >
                  <div>
                    <span className="font-semibold text-gray-900">{r.name}</span>
                    <span className="text-xs text-gray-400 ml-2">[{r.category}]</span>
                  </div>
                  <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded uppercase font-semibold">{r.status}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <a
          href="https://crm.evgconsultant.com/Download-software/EVG-CRM.exe"
          download="EVG-CRM.exe"
          title="Download Windows Desktop App (.exe)"
          className="group inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/70 hover:bg-white/95 border border-white/80 hover:border-blue-200/80 text-slate-600 hover:text-blue-600 shadow-sm hover:shadow-[0_4px_14px_rgba(59,130,246,0.16)] text-xs font-semibold transition-all duration-300"
        >
          <MonitorDown className="h-4 w-4 text-blue-600 transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-0.5" />
          <span className="hidden sm:inline">Desktop App</span>
        </a>

        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="group p-2 text-slate-500 hover:text-blue-600 relative rounded-xl hover:bg-white/80 hover:shadow-[0_4px_14px_rgba(59,130,246,0.18)] hover:ring-1 hover:ring-blue-200/70 transition-all duration-300 cursor-pointer"
          >
            <Bell className="h-5 w-5 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:drop-shadow-[0_0_6px_rgba(37,99,235,0.4)]" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 h-4 w-4 bg-red-600 rounded-full flex items-center justify-center text-[10px] text-white font-bold leading-none">
                {unreadCount}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute -right-10 sm:right-0 mt-2 w-[calc(100vw-1.5rem)] max-w-xs sm:w-80 bg-white rounded-xl border border-gray-200 shadow-lg z-50 py-2 max-h-96 overflow-y-auto">
              <div className="px-4 py-2 border-b border-gray-100 flex justify-between items-center">
                <span className="font-semibold text-sm text-gray-900">Notifications</span>
                <button
                  onClick={() => {
                    axios.patch('/api/v1/notifications/read-all').then(() => {
                      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
                    });
                  }}
                  className="text-xs text-blue-600 hover:underline"
                >
                  Mark all read
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="text-center text-xs text-gray-500 py-4">No notifications.</p>
              ) : (
                notifications.map(n => (
                  <div
                    key={n.id}
                    onClick={() => {
                      markNotifRead(n.id);
                      if (n.entity_type === 'Lead') navigate(`/leads/${n.entity_id}`);
                      if (n.entity_type === 'Case') navigate(`/cases/${n.entity_id}`);
                      setNotifOpen(false);
                    }}
                    className={`px-4 py-3 hover:bg-gray-50 border-b border-gray-100 cursor-pointer text-xs ${!n.is_read ? 'bg-slate-50 font-medium' : ''}`}
                  >
                    <p className="text-gray-900 mb-0.5">{n.title}</p>
                    <p className="text-gray-500">{n.message}</p>
                  </div>
                ))
              )}
              <div className="px-4 py-2 border-t border-gray-100 text-center">
                <button
                  onClick={() => {
                    navigate('/notifications');
                    setNotifOpen(false);
                  }}
                  className="text-xs text-blue-600 hover:underline font-semibold"
                >
                  View All Notifications
                </button>
              </div>
            </div>
          )}
        </div>


        <div ref={profileRef} className="relative border-l pl-2 sm:pl-4 border-white/60">
          <button
            onClick={() => setProfileOpen((prev) => !prev)}
            className="group flex items-center gap-2.5 px-2 sm:px-3 py-1.5 rounded-2xl bg-white/60 hover:bg-white/90 border border-white/80 hover:border-blue-200/80 shadow-sm hover:shadow-[0_4px_14px_rgba(59,130,246,0.16)] transition-all duration-300 cursor-pointer"
          >
            {avatarSrc && !avatarError ? (
              <div className="h-9 w-9 rounded-full overflow-hidden bg-white ring-2 ring-blue-100 group-hover:ring-blue-300 transition-all duration-300 flex items-center justify-center shrink-0 shadow-inner">
                <img
                  src={getImageUrl(avatarSrc)}
                  alt={user?.name || 'User Profile'}
                  className="h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-110"
                  onError={() => setAvatarError(true)}
                />
              </div>
            ) : (
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center ring-2 ring-blue-100 shrink-0 shadow-sm">
                {user?.name?.charAt(0) || 'A'}
              </div>
            )}
            <div className="hidden md:block text-left">
              <p className="text-xs font-bold text-slate-900 leading-tight">{user?.name}</p>
              <p className="text-[10px] text-slate-500 font-semibold mt-0.5 capitalize">{user?.role === 'ADMIN' ? 'Administrator' : user?.role}</p>
            </div>
            <ChevronDown className={`hidden md:block h-4 w-4 text-slate-400 group-hover:text-blue-600 transition-transform duration-300 ${profileOpen ? 'rotate-180' : ''}`} />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-gray-200 shadow-lg z-50 py-2">
              <div className="px-4 py-2.5 border-b border-gray-100">
                <p className="text-xs font-bold text-slate-900 truncate">{user?.name}</p>
                <p className="text-[11px] text-slate-400 font-medium truncate capitalize">
                  {user?.role === 'ADMIN' ? 'Administrator' : user?.role}
                </p>
              </div>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                }}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
