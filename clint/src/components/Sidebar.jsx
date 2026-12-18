import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  FileText,
  UserCog,
  Activity,
  Settings,
  X,
  Bell,
  Wallet,
  Package,
  FolderTree,
  BarChart3
} from 'lucide-react';

export const Sidebar = ({ user, mobileOpen, setMobileOpen, sidebarHidden, logoIcon, appName }) => {
  const location = useLocation();
  const [imgError, setImgError] = useState(false);
  const [internalLogo, setInternalLogo] = useState(logoIcon || '');
  const [internalAppName, setInternalAppName] = useState(appName || 'EVG CRM');

  useEffect(() => {
    if (logoIcon) {
      setInternalLogo(logoIcon);
    }
    if (appName) {
      setInternalAppName(appName);
    }
  }, [logoIcon, appName]);

  useEffect(() => {
    setImgError(false);
  }, [internalLogo]);

  useEffect(() => {
    axios
      .get('/api/v1/settings/branding')
      .then((res) => {
        if (res.data.success && res.data.data) {
          if (res.data.data.logo_icon) setInternalLogo(res.data.data.logo_icon);
          if (res.data.data.app_name) setInternalAppName(res.data.data.app_name);
        }
      })
      .catch(() => { });
  }, []);

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('blob:') || path.startsWith('data:') || path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5505';
    return `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const overviewLinks = [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard }
  ];
  const crmLinks = [];
  const mgmtLinks = [];
  const reportLinks = [];
  const adminLinks = [];

  if (user?.role === 'ADMIN' || user?.role === 'LEAD_MANAGER') {
    crmLinks.push({ label: 'Leads', to: '/leads', icon: Users });
    crmLinks.push({ label: 'Cases', to: '/cases', icon: Briefcase });
    crmLinks.push({ label: 'Documents', to: '/documents', icon: FileText });
    reportLinks.push({ label: 'Reports', to: '/reports', icon: BarChart3 });
  } else if (user?.role === 'COUNSELOR') {
    crmLinks.push({ label: 'My Leads', to: '/leads', icon: Users });
    crmLinks.push({ label: 'Cases', to: '/cases', icon: Briefcase });
    crmLinks.push({ label: 'Documents', to: '/documents', icon: FileText });
    crmLinks.push({ label: 'Notifications', to: '/notifications', icon: Bell });
  } else if (user?.role === 'CASE_MANAGER') {
    crmLinks.push({ label: 'My Cases', to: '/cases', icon: Briefcase });
    crmLinks.push({ label: 'Documents', to: '/documents', icon: FileText });
  }

  if (user?.role === 'ADMIN' || user?.role === 'LEAD_MANAGER' || user?.role === 'CASE_MANAGER' || user?.role === 'COUNSELOR') {
    mgmtLinks.push({ label: 'Payments Ledger', to: '/payments', icon: Wallet });
  }

  if (user?.role === 'ADMIN' || user?.role === 'LEAD_MANAGER') {
    mgmtLinks.push({ label: 'Products & Services', to: '/packages', icon: Package });
  }

  if (user?.role === 'ADMIN') {
    mgmtLinks.push({ label: 'Doc Categories', to: '/document-categories', icon: FolderTree });
    mgmtLinks.push({ label: 'Users Manager', to: '/users', icon: UserCog });
    adminLinks.push({ label: 'Notifications', to: '/notifications', icon: Bell });
    adminLinks.push({ label: 'Activity Logs', to: '/activity', icon: Activity });
    adminLinks.push({ label: 'Settings', to: '/settings', icon: Settings });
  }

  const renderSection = (title, items) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1.5 relative z-10">
        {!sidebarHidden && (
          <span className="px-4 text-[10px] font-bold text-slate-400/90 uppercase tracking-widest block mb-2 mt-4">{title}</span>
        )}
        {items.map(link => {
          const Icon = link.icon;
          const active = location.pathname === link.to;
          return (
            <Link
              key={link.to}
              to={link.to}
              title={sidebarHidden ? link.label : undefined}
              onClick={() => setMobileOpen(false)}
              className={`group relative flex items-center ${sidebarHidden ? 'lg:justify-center lg:px-2 px-4' : 'px-4'} py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ease-out ${active
                ? 'bg-gradient-to-r from-blue-600/95 via-blue-600/90 to-indigo-600/95 text-white shadow-[0_8px_22px_-4px_rgba(37,99,235,0.48)] ring-1 ring-white/40 backdrop-blur-md'
                : 'text-slate-600 hover:bg-white/75 hover:text-blue-700 hover:shadow-[0_6px_18px_-4px_rgba(59,130,246,0.22)] hover:ring-1 hover:ring-blue-200/70 hover:backdrop-blur-md'
                }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 transition-all duration-300 ease-out group-hover:scale-115 group-hover:-rotate-3 ${active
                  ? 'drop-shadow-[0_0_6px_rgba(255,255,255,0.65)]'
                  : 'text-slate-500 group-hover:text-blue-600 group-hover:drop-shadow-[0_0_8px_rgba(37,99,235,0.45)]'
                  } ${sidebarHidden ? 'mr-3 lg:mr-0' : 'mr-3'}`}
              />
              <span className={`transition-transform duration-300 ease-out group-hover:translate-x-0.5 ${sidebarHidden ? 'lg:hidden' : ''}`}>
                {link.label}
              </span>
            </Link>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-white/70 backdrop-blur-2xl text-slate-700 flex flex-col transform transition-all duration-300 ease-out lg:static lg:h-screen border-r border-white/60 shadow-[0_8px_32px_rgba(15,23,42,0.06)] overflow-hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} ${sidebarHidden ? 'lg:w-20 lg:translate-x-0' : 'lg:w-64 lg:translate-x-0'}`}>
        {/* Subtle Liquid Glow Orbs */}
        <div className="pointer-events-none absolute -top-16 -left-16 h-48 w-48 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-10 -right-16 h-48 w-48 rounded-full bg-indigo-400/20 blur-3xl" />

        <div className={`relative z-10 h-16 sm:h-20 flex items-center justify-between lg:justify-center ${sidebarHidden ? 'lg:px-3 px-5' : 'px-5 sm:px-6'} border-b border-white/60 bg-white/40 backdrop-blur-md shrink-0`}>
          <div className="flex items-center gap-3 min-w-0">
            {internalLogo && !imgError ? (
              <img
                src={getImageUrl(internalLogo)}
                alt={internalAppName || 'EVG CRM'}
                className={`${sidebarHidden ? 'lg:h-9 lg:w-9 lg:object-contain' : 'h-10 max-w-[150px] object-contain'}`}
                onError={() => setImgError(true)}
              />
            ) : (
              <>
                <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 flex-shrink-0">
                  <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2L2 22h20L12 2zm0 3l7.5 15h-15L12 5z" />
                  </svg>
                </div>
                <div className={`min-w-0 ${sidebarHidden ? 'lg:hidden' : ''}`}>
                  <span className="text-base font-bold text-slate-800 tracking-wide block truncate">{internalAppName || 'EVG CRM'}</span>
                  <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase block truncate">Lead to Success</span>
                </div>
              </>
            )}
          </div>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden text-slate-400 hover:text-slate-650">
            <X className="h-6 w-6" />
          </button>
        </div>
        <nav className={`relative z-10 flex-1 ${sidebarHidden ? 'lg:px-2.5 px-4' : 'px-4'} py-4 space-y-4 overflow-y-auto`}>
          {renderSection('Overview', overviewLinks)}
          {renderSection('CRM', crmLinks)}
          {renderSection('Management', mgmtLinks)}
          {renderSection('Reports', reportLinks)}
          {renderSection('Administration', adminLinks)}
        </nav>
        <div className={`relative z-10 border-t border-white/60 bg-white/40 backdrop-blur-md ${sidebarHidden ? 'lg:px-2 px-4 py-3' : 'px-4 py-3'} shrink-0`}>
          <a
            href="https://www.deytal.com/"
            target="_blank"
            rel="noopener noreferrer"
            title="Developed by Deytal Technologies Pvt. Ltd."
            className="group flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-blue-600 transition-colors duration-300"
          >
            <span className={sidebarHidden ? 'lg:hidden' : ''}>Developed by</span>
            <span className="font-bold text-slate-700 group-hover:text-blue-600 group-hover:underline transition-colors duration-300">
              Deytal Pvt. Ltd.
            </span>
          </a>
        </div>
      </aside>
    </>
  );
};
