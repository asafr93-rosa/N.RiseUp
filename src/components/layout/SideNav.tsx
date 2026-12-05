import { NavLink } from 'react-router-dom'
import { Settings, LogOut, Sun, Moon } from 'lucide-react'
import { NAV_TABS } from './navTabs'
import { useAuthStore } from '../../store/useAuthStore'
import { useFinanceStore } from '../../store/useFinanceStore'

// Desktop-only navigation (lg and up). Mobile uses BottomNav + TopBar.
export default function SideNav() {
  const logout = useAuthStore((s) => s.logout)
  const userProfile = useFinanceStore((s) => s.userProfile)
  const theme = useFinanceStore((s) => s.theme)
  const updateTheme = useFinanceStore((s) => s.updateTheme)

  const itemCls = 'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors'

  return (
    <aside
      className="hidden lg:flex flex-col w-60 shrink-0 h-full px-3 py-5"
      style={{ background: 'var(--color-card)', borderRight: '1px solid var(--color-border)' }}
    >
      <div className="flex items-center gap-2.5 px-3 mb-8">
        <img src="/logo.svg" alt="" className="w-8 h-8 object-contain" />
        <span className="text-lg font-bold" style={{ color: 'var(--color-text-primary)', letterSpacing: '-0.03em' }}>
          N.RiseUp
        </span>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV_TABS.map(({ path, Icon, label }) => (
          <NavLink key={path} to={path} end={path === '/'} className={itemCls}
            style={({ isActive }) => ({
              background: isActive ? 'var(--color-accent-light)' : 'transparent',
              color: isActive ? 'var(--color-accent)' : 'var(--color-text-secondary)',
            })}
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-1">
        <NavLink to="/settings" className={itemCls}
          style={({ isActive }) => ({
            background: isActive ? 'var(--color-accent-light)' : 'transparent',
            color: isActive ? 'var(--color-accent)' : 'var(--color-text-secondary)',
          })}
        >
          <Settings size={18} />
          Settings
        </NavLink>
        <button
          onClick={() => updateTheme(theme === 'light' ? 'dark' : 'light')}
          className={itemCls}
          style={{ color: 'var(--color-text-secondary)' }}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          {theme === 'light' ? 'Dark mode' : 'Light mode'}
        </button>

        <div className="flex items-center gap-2.5 px-3 pt-4 mt-3" style={{ borderTop: '1px solid var(--color-border)' }}>
          {userProfile.avatar?.startsWith('data:') ? (
            <img src={userProfile.avatar} className="w-8 h-8 rounded-full object-cover shrink-0" alt="" />
          ) : (
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
              style={{ background: 'var(--color-accent-light)', color: 'var(--color-accent)' }}>
              {userProfile.displayName?.charAt(0).toUpperCase() || 'U'}
            </div>
          )}
          <span className="flex-1 min-w-0 truncate text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
            {userProfile.displayName}
          </span>
          <button onClick={logout} title="Sign out" aria-label="Sign out" className="p-2 rounded-lg"
            style={{ color: 'var(--color-text-secondary)' }}>
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}
