import * as Lucide from 'lucide-react'
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import clsx from 'clsx'
import { useMemo, useState, useEffect } from 'react'
import { useAppData } from '../data/AppDataContext'
import { useAuth } from '../data/AuthContext'
import { useTheme } from '../theme/ThemeContext'
import content from '../content/siteContent.json'
import PushNotificationToggle from './PushNotificationToggle'

const Plane = Lucide.Plane
const Bell = Lucide.Bell
const UserRound = Lucide.UserRound
const LayoutDashboard = Lucide.LayoutDashboard
const Moon = Lucide.Moon
const Sun = Lucide.Sun
const LogIn = Lucide.LogIn
const LogOut = Lucide.LogOut
const Menu = Lucide.Menu
const X = Lucide.X
const Home = Lucide.Home || Lucide.Plane
const Info = Lucide.Info || Lucide.BadgeInfo || Lucide.HelpCircle || Lucide.Plane
const BookOpen = Lucide.BookOpen
const Globe = Lucide.Globe
const ClipboardCheck = Lucide.ClipboardCheck || Lucide.CheckSquare
const ShieldCheck = Lucide.ShieldCheck || Lucide.Shield
const CalendarClock = Lucide.CalendarClock || Lucide.Calendar
const CreditCard = Lucide.CreditCard || Lucide.FileText

function NavItem({ to, icon: Icon, label, badge, onClick }) {
  const SafeIcon = Icon || Plane
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        clsx(
          'relative inline-flex items-center gap-2 px-3 py-2 md:py-1.5 rounded-xl md:rounded-full text-xs font-bold transition-all duration-300 w-full md:w-auto whitespace-nowrap',
          isActive
            ? 'bg-ocean-600 text-white shadow-lg shadow-ocean-600/30'
            : 'text-slate-600 dark:text-slate-300 hover:bg-ocean-50 hover:text-ocean-700 dark:hover:bg-white/5 dark:hover:text-white'
        )
      }
    >
      <SafeIcon size={20} strokeWidth={2.5} />
      <span>{label}</span>
      {badge ? (
        <span className="ml-auto md:ml-2 md:absolute md:-right-1 md:-top-1 grid min-w-[20px] h-5 place-items-center rounded-full bg-coral-500 px-1.5 text-[10px] font-bold text-white shadow-md">
          {badge}
        </span>
      ) : null}
    </NavLink>
  )
}

export default function Navbar() {
  const { unreadCount: unread, passenger } = useAppData()
  const { isAuthenticated, logout, user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const brandName = content.brandName
  const navigate = useNavigate()
  const location = useLocation()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  // Close menu when route changes
  useEffect(() => {
    setIsMenuOpen(false)
  }, [location.pathname])

  // Prevent scroll when menu is open
  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isMenuOpen])

  const initials = useMemo(() => {
    const name = passenger?.name || user?.email || 'Guest User'
    const parts = name.split(/[\s@]/).filter(Boolean)
    return (parts[0]?.[0] || 'G').toUpperCase() + (parts[1]?.[0] || 'U').toUpperCase()
  }, [passenger?.name, user?.email])

  const menuItems = [
    { to: '/', icon: Home, label: 'Home' },
    ...(isAuthenticated ? [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      ...(user?.role === 'staff' || user?.role === 'agent' || user?.role === 'admin' ? [
        { to: '/staff-schedules', icon: CalendarClock, label: 'Schedules' },
        { to: '/staff-duties', icon: ClipboardCheck, label: 'My Duties' },
        { to: '/travel-card', icon: CreditCard, label: 'Travel Cards' },
      ] : []),
      ...(user?.role === 'admin' ? [
        { to: '/super-admin', icon: ShieldCheck, label: 'Super Admin' }
      ] : []),
      { to: '/notifications', icon: Bell, label: 'Alerts', badge: unread },
      { to: '/profile', icon: UserRound, label: 'Profile' },
    ] : []),
    { to: '/blog', icon: BookOpen, label: 'Insights' },
    { to: '/time-converter', icon: Globe, label: 'World Time' },
    { to: '/about', icon: Info, label: 'Support' },
  ]

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-sand-200/60 bg-white/95 backdrop-blur-xl dark:border-slate-800/60 dark:bg-slate-950/95 shadow-soft">
        <div className="w-full flex items-center justify-between px-3.5 sm:px-6 lg:px-8 py-3 sm:py-4 max-w-7xl mx-auto">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group cursor-pointer z-50 relative">
            <div className="h-10 w-10 sm:h-12 sm:w-12 md:h-14 md:w-14 transition-transform duration-300 group-hover:scale-105 active:scale-95">
              <img
                src="/D-NARAI_Logo 01.svg"
                alt="Dnarai Enterprise"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="hidden lg:block leading-tight">
              <div className="text-sm font-black tracking-tight text-slate-900 dark:text-white font-display uppercase">{brandName}</div>
              <div className="text-[9px] uppercase tracking-widest font-bold text-dnarai-navy-500 dark:text-dnarai-gold-400">Travel Portal</div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1 bg-white/80 dark:bg-slate-900/80 p-1.5 rounded-full border border-sand-200/80 dark:border-slate-700/50 shadow-soft backdrop-blur-md">
            {menuItems.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 z-50 relative">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/50 bg-white/50 text-slate-700 hover:bg-slate-100 dark:border-slate-800/50 dark:bg-slate-900/50 dark:text-slate-300 dark:hover:bg-slate-800 transition-all active:scale-95"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Desktop User Menu / Auth Button */}
            <div className="hidden md:flex items-center">
              {!isAuthenticated ? (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 bg-ocean-600 hover:bg-ocean-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-lg shadow-ocean-600/20 transition-all active:scale-95 ml-1"
                >
                  <LogIn size={18} />
                  <span>Login</span>
                </Link>
              ) : (
                <div className="flex items-center gap-2 pl-3 border-l border-slate-200 dark:border-slate-800 ml-1">
                  <PushNotificationToggle />
                  <div className="hidden xl:block text-right">
                    <div className="text-xs font-bold text-slate-900 dark:text-white font-display">{passenger?.name?.split(' ')[0] || user?.email?.split('@')[0]}</div>
                    <div className="text-[9px] font-bold text-ocean-600 dark:text-ocean-400 uppercase tracking-tighter">
                      {user?.role || 'Traveler'}
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/profile')}
                    className="relative group cursor-pointer outline-none"
                    title="Profile"
                  >
                    <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-[10px] font-bold text-slate-700 dark:text-slate-300 ring-2 ring-white dark:ring-slate-900 shadow-md group-hover:ring-ocean-500 transition-all">
                      {initials}
                    </div>
                  </button>
                  <button
                    onClick={logout}
                    className="h-9 w-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all active:scale-95"
                    title="Logout"
                  >
                    <LogOut size={18} />
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white transition-transform active:scale-90"
              aria-label="Toggle menu"
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay Backdrop */}
      <div 
        className={clsx(
          'fixed inset-0 z-30 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 md:hidden',
          isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={() => setIsMenuOpen(false)}
      />

      {/* Mobile Menu Drawer */}
      <div
        className={clsx(
          'fixed top-0 right-0 bottom-0 z-30 w-[88vw] max-w-sm bg-white dark:bg-slate-950 shadow-2xl transition-transform duration-500 ease-in-out md:hidden flex flex-col border-l border-slate-200 dark:border-slate-800',
          isMenuOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        <div className="flex-1 flex flex-col pt-20 sm:pt-24 px-5 sm:px-8 pb-8 sm:pb-10 overflow-y-auto pb-safe">
          {/* Mobile Navigation List */}
          <nav className="flex flex-col gap-6">
            <div className="space-y-1">
              <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500 mb-4 sm:mb-6 px-2">Navigation</h3>
              <div className="grid gap-2">
                {menuItems.map((item) => (
                  <NavItem key={item.to} {...item} onClick={() => setIsMenuOpen(false)} />
                ))}
              </div>
            </div>

            {!isAuthenticated ? (
              <div className="mt-6 sm:mt-8 pt-6 sm:pt-8 border-t border-slate-200/60 dark:border-slate-800/60">
                <Link
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="group flex w-full items-center justify-center gap-3 bg-ocean-600 text-white px-5 sm:px-6 py-3.5 sm:py-4 rounded-[1.25rem] font-black uppercase tracking-widest text-xs sm:text-sm shadow-xl shadow-ocean-600/20 active:scale-95 transition-all hover:bg-ocean-700"
                >
                  <LogIn size={18} />
                  <span>Sign In</span>
                </Link>
                <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-3 sm:mt-4">Access your travel portal</p>
              </div>
            ) : (
              <div className="mt-6 sm:mt-8 pt-6 sm:pt-8 border-t border-slate-200/60 dark:border-slate-800/60">
                <div className="p-4 sm:p-6 rounded-2xl sm:rounded-[2rem] bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
                  <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
                    <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-gradient-to-br from-ocean-500 to-indigo-600 flex items-center justify-center text-white font-black text-xl sm:text-2xl shadow-lg ring-4 ring-white dark:ring-slate-800 shrink-0">
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-black text-slate-900 dark:text-white truncate text-xl tracking-tight leading-tight font-display">
                        {passenger?.name || user?.email?.split('@')[0]}
                      </div>
                      <div className="text-[10px] font-black text-ocean-600 dark:text-ocean-400 uppercase tracking-[0.2em] mt-1">
                        {user?.role || 'Verified Traveler'}
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white py-4 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm transition-all mb-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-ocean-50 dark:bg-ocean-900/30 flex items-center justify-center text-ocean-600">
                          <Bell size={20} />
                        </div>
                        <div>
                          <p className="text-xs font-bold">Push Notifications</p>
                          <p className="text-[10px] text-slate-400">Travel updates & alerts</p>
                        </div>
                      </div>
                      <PushNotificationToggle />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => {
                        navigate('/profile')
                        setIsMenuOpen(false)
                      }}
                      className="flex items-center justify-center gap-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white py-3 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 shadow-sm transition-all active:scale-95"
                    >
                      <UserRound size={16} />
                      Profile
                    </button>
                    <button
                      onClick={() => {
                        logout()
                        setIsMenuOpen(false)
                      }}
                      className="flex items-center justify-center gap-2 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 py-3 rounded-xl text-xs font-bold border border-red-100 dark:border-red-900/30 transition-all active:scale-95"
                    >
                      <LogOut size={16} />
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            )}
          </nav>

          <div className="mt-auto pt-10 flex flex-col items-center gap-4">
            <div className="flex gap-4">
              {/* Dark mode toggle here if desired, but already in header */}
            </div>
            <div className="text-center space-y-1">
              <div className="text-[10px] text-slate-400 font-black uppercase tracking-[0.4em]">Dnarai Enterprise</div>
              <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest opacity-50">v1.2.0 • Secure Cloud Build</div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
