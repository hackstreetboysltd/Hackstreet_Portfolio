import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { hasOauthHandoffParams } from '../auth/googlePkce'
import { api } from '../lib/api'

const SessionContext = createContext(null)

export function SessionProvider({ children }) {
  const [user, setUserState] = useState(null)
  const [loading, setLoading] = useState(true)
  /** Bumps when auth is set from OAuth so a stale boot /me 401 cannot wipe it. */
  const authEpoch = useRef(0)

  const applyUser = useCallback((next) => {
    authEpoch.current += 1
    setUserState(next)
    setLoading(false)
  }, [])

  const refresh = useCallback(
    async (knownUser) => {
      if (knownUser) {
        applyUser(knownUser)
        return
      }
      const epoch = authEpoch.current
      try {
        const me = await api('/api/auth/me')
        if (epoch !== authEpoch.current) return
        setUserState(me)
      } catch {
        if (epoch !== authEpoch.current) return
        setUserState(null)
      } finally {
        if (epoch === authEpoch.current) setLoading(false)
      }
    },
    [applyUser],
  )

  useEffect(() => {
    if (hasOauthHandoffParams()) {
      setLoading(false)
      return
    }
    void refresh()
  }, [refresh])

  const logout = useCallback(async () => {
    await api('/api/auth/logout', { method: 'POST', body: '{}' })
    applyUser(null)
  }, [applyUser])

  const value = useMemo(
    () => ({ user, loading, refresh, logout, signedIn: Boolean(user) }),
    [user, loading, refresh, logout],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession requires SessionProvider')
  return ctx
}