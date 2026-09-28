import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useBusiness } from '../context/BusinessContext';
import { useAuth } from '../context/AuthContext';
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
  X
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { businesses, currentBusiness, setCurrentBusinessId, addBusiness } = useBusiness();
  const { user, signOut } = useAuth();
  
  const [showBizDropdown, setShowBizDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAddBizModal, setShowAddBizModal] = useState(false);
  
  const [newBizName, setNewBizName] = useState('');
  const [newBizCategory, setNewBizCategory] = useState<'RESTAURANT' | 'SALON' | 'HOTEL' | 'RETAIL' | 'SERVICES'>('RESTAURANT');
  const [newBizGoogleUrl, setNewBizGoogleUrl] = useState('');

  const isCurrent = (path: string) => location.pathname === path;

  // Auto-close dropdowns and mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setShowBizDropdown(false);
    setShowUserDropdown(false);
  }, [location.pathname]);

  const handleCreateBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBizName.trim()) return;
    const slug = newBizName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    await addBusiness({
      ownerId: user?.id || 'owner_user_001',
      name: newBizName,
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

  const navLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'QR Studio', path: '/qr-studio', icon: QrCode },
    { name: 'Questions', path: '/questions', icon: HelpCircle },
    { name: 'Reviews', path: '/reviews', icon: MessageSquareText },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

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
                  Review<span className="text-indigo-600">Assistant</span>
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
                      <div className="border-t border-slate-100 mt-2 pt-2 px-2">
                        <button
                          onClick={() => {
                            setShowBizDropdown(false);
                            setShowAddBizModal(true);
                          }}
                          className="w-full flex items-center justify-center space-x-1.5 text-xs text-indigo-600 font-medium py-1.5 rounded-lg hover:bg-indigo-50"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add New Business</span>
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
                {navLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                        isCurrent(item.path)
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            )}

            {/* Right Header Actions */}
            <div className="flex items-center space-x-1.5 sm:space-x-3">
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
                        <div className="text-xs font-bold text-slate-900 truncate">{user.fullName || 'Business Owner'}</div>
                        <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                      </div>

                      <Link
                        to="/settings"
                        onClick={() => setShowUserDropdown(false)}
                        className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2"
                      >
                        <Settings className="w-3.5 h-3.5 text-slate-400" />
                        <span>Account Settings</span>
                      </Link>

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
          <div className="lg:hidden border-t border-slate-200 bg-white/98 backdrop-blur-md px-4 pt-3 pb-5 space-y-3 animate-in slide-in-from-top-2 shadow-lg">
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

            {/* Navigation links grid */}
            <div className="grid grid-cols-2 gap-1.5">
              {navLinks.map((item) => {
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
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>

            {/* Mobile Actions */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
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
          {navLinks.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = isCurrent(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition ${
                  active ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className={`p-1 rounded-lg ${active ? 'bg-indigo-50 text-indigo-600' : ''}`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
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
