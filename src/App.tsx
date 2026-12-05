import { useState, useEffect, useRef } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { startSync } from './lib/syncService'
import { useFinanceStore } from './store/useFinanceStore'
import { useAuthStore } from './store/useAuthStore'
import BottomNav from './components/layout/BottomNav'
import TopBar from './components/layout/TopBar'
import SideNav from './components/layout/SideNav'
import Home from './pages/Home'
import Accounts from './pages/Accounts'
import Assets from './pages/Assets'
import Investments from './pages/Investments'
import Advisor from './pages/Advisor'
import SplashScreen from './pages/SplashScreen'
import LoginScreen from './pages/LoginScreen'
import LockScreen from './pages/LockScreen'
import Settings from './pages/Settings'
import { useLock } from './hooks/useLock'

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  const activeUser = useAuthStore((s) => s.activeUser)
  const theme = useFinanceStore((s) => s.theme)
  const lockSettings = useFinanceStore((s) => s.lockSettings)
  const { isUnlocked, unlock } = useLock()
  const syncUnsubRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // Pull from Supabase on login and on returning to the app; push on every store change
  useEffect(() => {
    if (!activeUser) {
      syncUnsubRef.current?.()
      syncUnsubRef.current = null
      return
    }

    syncUnsubRef.current?.()
    syncUnsubRef.current = startSync(activeUser)

    return () => {
      syncUnsubRef.current?.()
      syncUnsubRef.current = null
    }
  }, [activeUser])

  if (showSplash) {
    return <SplashScreen onDone={() => setShowSplash(false)} />
  }

  if (!activeUser) {
    return <LoginScreen />
  }

  if (lockSettings.enabled && !isUnlocked) {
    return <LockScreen onUnlock={unlock} />
  }

  return (
    <BrowserRouter>
      <div
        className="flex h-full"
        style={{ background: 'var(--color-surface)', color: 'var(--color-text-primary)' }}
      >
        <SideNav />
        <div className="flex flex-col flex-1 min-w-0 h-full">
        <TopBar />
        <main className="flex-1 overflow-y-auto">
          <div className="w-full h-full lg:max-w-[1280px] lg:mx-auto lg:px-4">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/assets" element={<Assets />} />
            <Route path="/investments" element={<Investments />} />
            <Route path="/advisor" element={<Advisor />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </div>
        </main>
        <BottomNav />
        </div>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: 'var(--color-card)',
              color: 'var(--color-text-primary)',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              fontSize: '14px',
            },
          }}
        />
      </div>
    </BrowserRouter>
  )
}
