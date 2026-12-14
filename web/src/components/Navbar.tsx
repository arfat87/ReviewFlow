import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useBusiness } from '../context/BusinessContext';
import { useAuth } from '../context/AuthContext';
import { generateGloballyUniqueSlug, isProduction } from '../lib/supabase';
import type { UserRole } from '../types';
import { 
  QrCode, 
  LayoutDashboard, 
  HelpCircle, 
  BarChart3, 
  Settings, 
  ExternalLink, 
  Plus, 
  ChevronDown, 
  Sparkles, 
  Building2, 
  MessageSquareText, 
  LogOut,
  Menu,
  X,
  Send,
  ShieldAlert,
  ShieldCheck,
  Users,
  Globe,
  Code2,
  CreditCard,
  TrendingUp,
  Share2,
  LifeBuoy
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { businesses, currentBusiness, setCurrentBusinessId, addBusiness, privateFeedbacks } = useBusiness();
  const { user, isCompanyStaff, switchDevRole, signOut } = useAuth();
  
  const [showBizDropdown, setShowBizDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showMoreDropdown, setShowMoreDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAddBizModal, setShowAddBizModal] = useState(false);
  
  const [newBizName, setNewBizName] = useState('');
  const [newBizCategory, setNewBizCategory] = useState<'RESTAURANT' | 'SALON' | 'HOTEL' | 'RETAIL' | 'SERVICES'>('RESTAURANT');
  const [newBizGoogleUrl, setNewBizGoogleUrl] = useState('');

  const isCurrent = (path: string) => location.pathname === path;
  const pendingFeedbackCount = (privateFeedbacks || []).filter(f => f.status === 'UNRESOLVED').length;

  // Auto-close dropdowns and mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setShowBizDropdown(false);
    setShowUserDropdown(false);
    setShowMoreDropdown(false);
  }, [location.pathname]);

  const handleCreateBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBizName.trim()) return;
    const slug = await generateGloballyUniqueSlug(
      newBizName,
      businesses.map(b => b.slug)
    );
    await addBusiness({
      ownerId: user?.id || 'owner_user_001',
      name: newBizName.trim(),
      slug,
      category: newBizCategory,
      googleReviewUrl: newBizGoogleUrl || 'https://search.google.com/local/writereview',
    });
    setShowAddBizModal(false);
    setNewBizName('');
    setNewBizGoogleUrl('');
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const primaryNavLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Social Auto-Post', path: '/social-autopost', icon: Share2 },
    { name: 'QR Studio', path: '/qr-studio', icon: QrCode },
    { name: 'Live Reviews', path: '/live-reviews', icon: MessageSquareText },
    { 
      name: 'Shield Inbox', 
      path: '/inbox', 
      icon: ShieldAlert, 
      badge: pendingFeedbackCount > 0 ? pendingFeedbackCount : null 
    },
  ];

  const secondaryNavLinks = [
    { name: 'SEO & Keywords', path: '/seo-keywords', icon: TrendingUp, desc: 'Google Maps search insights & ranking' },
    { name: 'Invites (WA/SMS)', path: '/invites', icon: Send, desc: 'Omnichannel customer review invites' },
    { name: 'Staff Leaderboard', path: '/staff', icon: Users, desc: 'Employee attribution & tracking' },
    { name: 'Review Platforms', path: '/destinations', icon: Globe, desc: 'TripAdvisor, Yelp, Facebook, etc.' },
    { name: 'Embed Widgets', path: '/widgets', icon: Code2, desc: 'Social proof badges & iframes' },
    { name: 'Question Flow', path: '/questions', icon: HelpCircle, desc: 'AI customer prompt flow' },
    { name: 'Analytics', path: '/analytics', icon: BarChart3, desc: 'Conversion metrics & ratings' },
    { name: 'Plans & Billing', path: '/billing', icon: CreditCard, desc: 'Usage quotas & Stripe tiers' },
    { name: 'Support & Help', path: '/support', icon: LifeBuoy, desc: 'Open tickets & chat with support team' },
    { name: 'Settings', path: '/settings', icon: Settings, desc: 'Brand profile & configurations' },
  ];

  const isMoreActive = secondaryNavLinks.some(item => isCurrent(item.path));

  return (
    <>
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-2">
            
            {/* Logo & Brand */}
            <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
              <Link to="/" className="flex items-center space-x-2 text-indigo-600 font-bold shrink-0">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-100">
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <span className="text-slate-900 font-extrabold text-base sm:text-xl tracking-tight hidden xs:inline">
                  Review<span className="text-indigo-600">Flow</span>
                </span>
              </Link>

              {/* Business Selector Pill */}
              {currentBusiness && user && (
                <div className="relative">
                  <button
                    onClick={() => setShowBizDropdown(!showBizDropdown)}
                    className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-slate-700 transition"
                  >
                    <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 shrink-0" />
                    <span className="max-w-[75px] xs:max-w-[110px] sm:max-w-[150px] truncate">{currentBusiness.name}</span>
                    <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4 text-slate-400 shrink-0" />
                  </button>

                  {showBizDropdown && (
                    <div className="absolute left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in">
                      <div className="px-3 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Switch Business
                      </div>
                      {businesses.map((biz) => (
                        <button
                          key={biz.id}
                          onClick={() => {
                            setCurrentBusinessId(biz.id);
                            setShowBizDropdown(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:bg-indigo-50 ${
                            biz.id === currentBusiness.id ? 'bg-indigo-50/70 font-semibold text-indigo-700' : 'text-slate-700'
                          }`}
                        >
                          <span className="truncate">{biz.name}</span>
                          <span className="text-xs text-slate-400 font-normal ml-2 shrink-0">{biz.category}</span>
                        </button>
                      ))}
                      <div className="border-t border-slate-100 mt-2 pt-2 px-2 space-y-1">
                        <Link
                          to="/onboarding"
                          onClick={() => setShowBizDropdown(false)}
                          className="w-full flex items-center space-x-2 text-xs font-semibold text-indigo-700 py-1.5 px-2 rounded-lg hover:bg-indigo-50 transition"
                        >
                          <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                          </svg>
                          <span>+ Connect Google Location</span>
                        </Link>
                        <button
                          onClick={() => {
                            setShowBizDropdown(false);
                            setShowAddBizModal(true);
                          }}
                          className="w-full flex items-center space-x-1.5 text-xs text-slate-600 font-medium py-1.5 px-2 rounded-lg hover:bg-slate-100 transition"
                        >
                          <Plus className="w-3.5 h-3.5 text-slate-400" />
                          <span>Add Manually</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Desktop Navigation Links for Authenticated Owners */}
            {user && (
              <nav className="hidden lg:flex items-center space-x-1">
                {primaryNavLinks.map((item) => {
                  const Icon = item.icon;
                  const active = isCurrent(item.path);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`relative flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                        active
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span>{item.name}</span>
                      {item.badge && (
                        <span className="px-1.5 py-0.5 bg-rose-500 text-white text-[10px] font-bold rounded-full leading-none animate-pulse">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}

                {/* More Tools Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowMoreDropdown(!showMoreDropdown)}
                    className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      isMoreActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <span>More</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {showMoreDropdown && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in">
                      <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        SaaS Growth Tools
                      </div>
                      {secondaryNavLinks.map((item) => {
                        const Icon = item.icon;
                        const active = isCurrent(item.path);
                        return (
                          <Link
                            key={item.path}
                            to={item.path}
                            onClick={() => setShowMoreDropdown(false)}
                            className={`w-full text-left px-3 py-2 flex items-start space-x-2.5 hover:bg-indigo-50/70 transition ${
                              active ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700'
                            }`}
                          >
                            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                            <div>
                              <div className="text-xs font-semibold leading-tight">{item.name}</div>
                              <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{item.desc}</div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </nav>
            )}

            {/* Right Header Actions */}
            <div className="flex items-center space-x-1.5 sm:space-x-2.5">
              {user && isCompanyStaff && (
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg shadow-xs transition border border-slate-700"
                  title="Open Company Super-Admin Control Panel"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Admin Panel</span>
                </Link>
              )}

              {currentBusiness && (
                <Link
                  to={`/review/${currentBusiness.slug}`}
                  className="flex items-center space-x-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-semibold px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg shadow-xs transition"
                  title="View Customer Review Flow"
                >
                  <span className="hidden sm:inline">Customer View</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}

              {user ? (
                <div className="relative">
                  <button
                    onClick={() => setShowUserDropdown(!showUserDropdown)}
                    className="flex items-center space-x-1.5 p-1 sm:p-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                  >
                    <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                      {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="text-xs font-semibold text-slate-700 max-w-[85px] truncate hidden md:inline">
                      {user.fullName || user.email}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {showUserDropdown && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in">
                      <div className="px-3 py-2 border-b border-slate-100">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-bold text-slate-900 truncate">{user.fullName || 'Business Owner'}</div>
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 shrink-0">
                            {user.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                      </div>

                      {isCompanyStaff && (
                        <Link
                          to="/admin"
                          onClick={() => setShowUserDropdown(false)}
                          className="w-full text-left px-3 py-2 text-xs font-bold text-indigo-700 bg-indigo-50/50 hover:bg-indigo-50 flex items-center space-x-2"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Company Admin Console</span>
                        </Link>
                      )}

                      <Link
                        to="/support"
                        onClick={() => setShowUserDropdown(false)}
                        className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2"
                      >
                        <LifeBuoy className="w-3.5 h-3.5 text-slate-400" />
                        <span>Support & Helpdesk</span>
                      </Link>

                      <Link
                        to="/billing"
                        onClick={() => setShowUserDropdown(false)}
                        className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                        <span>Plans & Billing</span>
                      </Link>

                      <Link
                        to="/settings"
                        onClick={() => setShowUserDropdown(false)}
                        className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2"
                      >
                        <Settings className="w-3.5 h-3.5 text-slate-400" />
                        <span>Account Settings</span>
                      </Link>

                      {!isProduction && (
                        <div className="px-3 py-2 border-t border-slate-100 mt-1 space-y-1.5">
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Dev Role Switcher
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {(['CUSTOMER', 'SUPPORT_AGENT', 'SUPER_ADMIN'] as UserRole[]).map(r => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => switchDevRole(r)}
                                className={`text-[9px] font-bold py-1 px-1 rounded-md border transition ${
                                  user.role === r
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {r === 'SUPER_ADMIN' ? 'Admin' : r === 'SUPPORT_AGENT' ? 'Support' : 'Owner'}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center space-x-2 border-t border-slate-100 mt-1"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-500" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition"
                >
                  Sign In
                </Link>
              )}

              {/* Mobile Hamburger Button for Tablet & Phone (< lg) */}
              {user && (
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition focus:outline-none"
                  aria-label="Toggle Navigation Menu"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5 text-slate-800" /> : <Menu className="w-5 h-5" />}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Slide-Down Menu Overlay (< lg) */}
        {mobileMenuOpen && user && (
          <div className="lg:hidden border-t border-slate-200 bg-white/98 backdrop-blur-md px-4 pt-3 pb-5 space-y-3 animate-in slide-in-from-top-2 shadow-lg max-h-[85vh] overflow-y-auto">
            {/* Business switch in mobile menu */}
            {currentBusiness && (
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 flex items-center justify-between">
                <div className="flex items-center space-x-2 truncate">
                  <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="text-xs font-bold text-slate-800 truncate">{currentBusiness.name}</span>
                </div>
                <button
                  onClick={() => setShowAddBizModal(true)}
                  className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 shrink-0 ml-2"
                >
                  + Add New
                </button>
              </div>
            )}

            {/* Core navigation links */}
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">Core Modules</div>
            <div className="grid grid-cols-2 gap-1.5">
              {primaryNavLinks.map((item) => {
                const Icon = item.icon;
                const active = isCurrent(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center space-x-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-700 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-500'}`} />
                    <span className="truncate">{item.name}</span>
                    {item.badge && (
                      <span className="ml-auto px-1.5 py-0.5 bg-rose-500 text-white text-[10px] font-bold rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Growth & Configuration Tools */}
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1 pt-2">Growth & Settings</div>
            <div className="grid grid-cols-2 gap-1.5">
              {secondaryNavLinks.map((item) => {
                const Icon = item.icon;
                const active = isCurrent(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-medium transition ${
                      active
                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                        : 'text-slate-600 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })}
            </div>

            {/* Mobile Actions */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              {isCompanyStaff && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1.5 rounded-lg flex items-center space-x-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Panel</span>
                </Link>
              )}
              {currentBusiness && (
                <Link
                  to={`/review/${currentBusiness.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center space-x-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Customer Flow</span>
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center space-x-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (< lg) */}
      {user && currentBusiness && (
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-lg px-2 py-1.5 flex items-center justify-around safe-bottom"
          aria-label="Mobile Navigation"
        >
          {[
            { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
            { name: 'Social', path: '/social-autopost', icon: Share2 },
            { name: 'QR Studio', path: '/qr-studio', icon: QrCode },
            { name: 'Reviews', path: '/live-reviews', icon: MessageSquareText },
            { 
              name: 'Inbox', 
              path: '/inbox', 
              icon: ShieldAlert, 
              badge: pendingFeedbackCount > 0 
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = isCurrent(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition ${
                  active ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className={`p-1 rounded-lg relative ${active ? 'bg-indigo-50 text-indigo-600' : ''}`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  {item.badge && (
                    <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-rose-500 rounded-full animate-ping" />
                  )}
                </div>
                <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[60px]">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Add Business Modal */}
      {showAddBizModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Create Business Profile</h3>
            <p className="text-xs text-slate-500 mb-4">
              Add your establishment to generate custom QR codes and assistant questionnaires.
            </p>
            <form onSubmit={handleCreateBusiness} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Limra Bakery & Sweets"
                  value={newBizName}
                  onChange={(e) => setNewBizName(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={newBizCategory}
                  onChange={(e) => setNewBizCategory(e.target.value as any)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="RESTAURANT">Restaurant / Cafe / Food</option>
                  <option value="SALON">Salon / Spa / Grooming</option>
                  <option value="HOTEL">Hotel / Resort / Lodging</option>
                  <option value="RETAIL">Retail / Boutique Shop</option>
                  <option value="SERVICES">Professional Services / Healthcare</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Google Review Link</label>
                <input
                  type="url"
                  placeholder="https://g.page/r/.../review"
                  value={newBizGoogleUrl}
                  onChange={(e) => setNewBizGoogleUrl(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <span className="text-[11px] text-slate-400">Can be updated anytime from settings.</span>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddBizModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-xs"
                >
                  Create Business
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
