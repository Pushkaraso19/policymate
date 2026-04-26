import React, { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { LayoutDashboard, FileText, Bookmark, GitCompare, Sparkles, User, LogOut, X, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import BrandLogo from '@/components/BrandLogo';
import '@/styles/landing-page.css';
import '@/styles/dashboard-layout.css';

const DashboardLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('pm-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('pm-sidebar-collapsed', String(isSidebarCollapsed));
    } catch {
      // Ignore storage issues in private mode.
    }
  }, [isSidebarCollapsed]);

  useEffect(() => {
    setIsAccountMenuOpen(false);
  }, [location.pathname]);

  const menuGroups = [
    {
      title: 'Main',
      items: [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
        { icon: Sparkles, label: 'AI Recommendations', path: '/ai-recommendations' },
      ],
    },
    {
      title: 'Policies',
      items: [
        { icon: FileText, label: 'Policies', path: '/policies' },
        { icon: Bookmark, label: 'Saved', path: '/saved' },
        { icon: GitCompare, label: 'Compare', path: '/compare' },
      ],
    },
  ];

  const initials = (user?.full_name || 'PM')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleAccountAction = (action) => {
    setIsAccountMenuOpen(false);
    if (action === 'profile') {
      navigate('/profile');
      return;
    }
    if (action === 'logout') {
      handleLogout();
    }
  };

  return (
    <div className="pm-root pm-auth-shell min-h-screen flex content-wrapper">
      {/* Sidebar - Desktop */}
      <aside
        className={`hidden md:flex pm-auth-sidebar flex-col ${
          isSidebarCollapsed ? 'pm-auth-sidebar-collapsed' : 'pm-auth-sidebar-expanded'
        }`}
      >
        <div className="pm-auth-sidebar-head">
          <Link to="/dashboard" className="pm-auth-sidebar-brand-link" title="Policy Mate">
            <BrandLogo className="h-8 w-8" />
            {!isSidebarCollapsed && <span className="text-2xl font-semibold tracking-tight pm-auth-brand pm-auth-brand-text">Policy Mate</span>}
          </Link>
          <button
            className="pm-auth-collapse-btn"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            data-testid="sidebar-collapse-btn"
            aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isSidebarCollapsed ? (
              <>
                <span className="pm-auth-collapse-logo">
                  <BrandLogo className="h-4 w-4" />
                </span>
                <ChevronRight className="h-4 w-4 pm-auth-collapse-chevron" />
              </>
            ) : (
              <ChevronLeft className="h-4 w-4 pm-auth-collapse-back" />
            )}
          </button>
        </div>

        <nav className={`p-4 space-y-2 flex-1 ${isSidebarCollapsed ? 'overflow-visible' : 'overflow-y-scroll'}`}>
            {menuGroups.map((group) => (
              <div key={group.title} className="pm-auth-nav-group">
                {!isSidebarCollapsed && <p className="pm-auth-nav-group-label">{group.title}</p>}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center rounded-xl transition-colors pm-auth-nav-item ${
                        isSidebarCollapsed ? 'pm-auth-nav-item-collapsed' : 'space-x-3 px-4 py-3'
                      } ${
                        isActive
                          ? 'bg-primary text-primary-foreground pm-auth-nav-item-active'
                          : 'hover:bg-secondary text-foreground'
                      }`}
                      data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                      data-label={item.label}
                      title={item.label}
                    >
                      <Icon className="h-5 w-5" />
                      {!isSidebarCollapsed && <span className="font-medium">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            ))}
        </nav>

        <div className="pm-auth-sidebar-bottom">
          <button
            className={`pm-auth-account-btn ${isSidebarCollapsed ? 'pm-auth-account-btn-collapsed' : ''}`}
            onClick={() => setIsAccountMenuOpen((prev) => !prev)}
            data-testid="sidebar-account-btn"
            data-label="Account"
            title="Account menu"
            aria-expanded={isAccountMenuOpen}
          >
            <div className={`pm-auth-user-avatar ${isSidebarCollapsed ? 'is-collapsed' : ''}`}>{initials}</div>
            {!isSidebarCollapsed && (
              <div className="pm-auth-user-meta">
                <p className="pm-auth-user-name">{user?.full_name || 'Policy Mate User'}</p>
                <p className="pm-auth-user-email">{user?.email || 'user@policymate.app'}</p>
              </div>
            )}
            {!isSidebarCollapsed && <ChevronDown className={`h-4 w-4 pm-auth-account-chevron ${isAccountMenuOpen ? 'is-open' : ''}`} />}
          </button>

          {isAccountMenuOpen && (
            <div className="pm-auth-account-menu" data-testid="sidebar-account-menu">
              <button className="pm-auth-account-menu-item" onClick={() => handleAccountAction('profile')}>
                <User className="h-4 w-4" />
                <span>Profile</span>
              </button>
              <button className="pm-auth-account-menu-item" onClick={() => handleAccountAction('logout')}>
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-background/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}>
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-card border-r border-border shadow-lg pm-auth-sidebar" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-border flex items-center justify-between">
              <Link to="/dashboard" className="pm-auth-sidebar-brand-link" onClick={() => setMobileMenuOpen(false)}>
                <BrandLogo className="h-8 w-8" />
                <span className="text-2xl font-semibold tracking-tight pm-auth-brand pm-auth-brand-text">Policy Mate</span>
              </Link>
              <button onClick={() => setMobileMenuOpen(false)}>
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-4 h-full flex flex-col">
              <nav className="space-y-2 flex-1 overflow-y-auto">
                {menuGroups.map((group) => (
                  <div key={group.title} className="pm-auth-nav-group">
                    <p className="pm-auth-nav-group-label">{group.title}</p>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = location.pathname === item.path;
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors pm-auth-nav-item ${
                            isActive
                              ? 'bg-primary text-primary-foreground pm-auth-nav-item-active'
                              : 'hover:bg-secondary text-foreground'
                          }`}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <Icon className="h-5 w-5" />
                          <span className="font-medium">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </nav>

              <div className="pm-auth-sidebar-bottom">
                <button
                  className="pm-auth-account-btn"
                  onClick={() => {
                    setIsAccountMenuOpen((prev) => !prev);
                  }}
                  data-testid="mobile-sidebar-account-btn"
                >
                  <div className="pm-auth-user-avatar">{initials}</div>
                  <div className="pm-auth-user-meta">
                    <p className="pm-auth-user-name">{user?.full_name || 'Policy Mate User'}</p>
                    <p className="pm-auth-user-email">{user?.email || 'user@policymate.app'}</p>
                  </div>
                  <ChevronDown className={`h-4 w-4 pm-auth-account-chevron ${isAccountMenuOpen ? 'is-open' : ''}`} />
                </button>
                {isAccountMenuOpen && (
                  <div className="pm-auth-account-menu" data-testid="mobile-sidebar-account-menu">
                    <button className="pm-auth-account-menu-item" onClick={() => handleAccountAction('profile')}>
                      <User className="h-4 w-4" />
                      <span>Profile</span>
                    </button>
                    <button className="pm-auth-account-menu-item" onClick={() => handleAccountAction('logout')}>
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-auto pm-auth-main">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-8 pm-auth-content">
          {children}
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;