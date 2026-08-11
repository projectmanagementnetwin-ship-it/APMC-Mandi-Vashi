import { createContext, useContext, useMemo, useState } from 'react'
import { roles } from './roles'

const AppContext = createContext(null)
const sessionKey = 'apmc-prototype-session'

export function AppProvider({ children }) {
  const [session, setSession] = useState(() => { try { return JSON.parse(localStorage.getItem(sessionKey)) } catch { return null } })
  const [language, setLanguage] = useState(() => localStorage.getItem('apmc-language') || 'English')
  const value = useMemo(() => ({
    session,
    role: roles.find((role) => role.id === session?.roleId),
    language, setLanguage,
    login: (username, roleId) => { const next = { username: username.trim() || 'APMC User', roleId }; localStorage.setItem(sessionKey, JSON.stringify(next)); setSession(next); return roles.find((role) => role.id === roleId) },
    logout: () => { localStorage.removeItem(sessionKey); setSession(null) },
  }), [session, language])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => useContext(AppContext)
