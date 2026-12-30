import { useEffect, useRef } from 'react'
import { getToken } from './api'

type Handler = (data: any) => void

interface RealtimeMessage {
  type: string
  data: any
  time: string
}

/**
 * Subscribes to server-sent events. "staff" uses the JWT query token and
 * receives cashier/barista/admin events; "public" receives menu stock updates.
 */
export function useRealtime(channel: 'staff' | 'public', handlers: Record<string, Handler>) {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  useEffect(() => {
    let stopped = false
    let source: EventSource | null = null
    let retry: number | undefined

    const connect = () => {
      if (stopped) return
      const url =
        channel === 'staff'
          ? `/api/events?token=${encodeURIComponent(getToken())}`
          : '/api/public/events'
      try {
        source = new EventSource(url)
      } catch {
        retry = window.setTimeout(connect, 3000)
        return
      }
      source.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as RealtimeMessage
          if (msg && msg.type) handlersRef.current[msg.type]?.(msg.data)
        } catch {
          // ignore malformed events
        }
      }
      source.onerror = () => {
        source?.close()
        source = null
        if (!stopped) retry = window.setTimeout(connect, 3000)
      }
    }

    connect()
    return () => {
      stopped = true
      if (retry) clearTimeout(retry)
      source?.close()
    }
  }, [channel])
}
