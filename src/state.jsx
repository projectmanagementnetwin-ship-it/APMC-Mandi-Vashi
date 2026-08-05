import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { roles } from './roles'

const AppContext = createContext(null)
const sessionKey = 'apmc-prototype-session'

export function AppProvider({ children }) {
  const [session, setSession] = useState(() => { try { return JSON.parse(localStorage.getItem(sessionKey)) } catch { return null } })
  const [theme, setTheme] = useState(() => localStorage.getItem('apmc-theme') || 'light')
  const [language, setLanguage] = useState(() => localStorage.getItem('apmc-language') || 'English')
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('apmc-theme', theme) }, [theme])
  const value = useMemo(() => ({
    session,
    role: roles.find((role) => role.id === session?.roleId),
    theme, language, setLanguage,
    toggleTheme: () => setTheme((value) => value === 'light' ? 'dark' : 'light'),
    login: (username, roleId) => { const next = { username: username.trim() || 'APMC User', roleId }; localStorage.setItem(sessionKey, JSON.stringify(next)); setSession(next); return roles.find((role) => role.id === roleId) },
    logout: () => { localStorage.removeItem(sessionKey); setSession(null) },
  }), [session, theme, language])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => useContext(AppContext)
