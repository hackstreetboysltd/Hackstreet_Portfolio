import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { quotesSettled } from '../lib/email'
import { progressSettled } from '../lib/quoteProgress'
import { useSession } from '../context/SessionContext'

export function useQuotes() {
  const { signedIn, loading: sessionLoading } = useSession()
  const [quotes, setQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  const reload = useCallback(async () => {
    setFailed(false)
    if (sessionLoading) {
      setLoading(true)
      return
    }
    if (!signedIn) {
      setQuotes([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      await Promise.all([quotesSettled(), progressSettled()])
      const data = await api('/api/me/quotes')
      setQuotes(data?.quotes ?? [])
    } catch {
      setQuotes([])
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [sessionLoading, signedIn])

  useEffect(() => {
    void reload()
  }, [reload])

  return { quotes, loading, failed, reload }
}
