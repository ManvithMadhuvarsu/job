import { useEffect, useRef } from 'react'
import { useStore } from '../store/store'
import type { WsMessage } from '../types'

const WS_URL = `ws://${window.location.hostname}:8001/ws`

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { setWsConnected, setLastEvent, setAgents, prependJob } = useStore()

  const connect = () => {
    try {
      const ws = new WebSocket(WS_URL)
      wsRef.current = ws

      ws.onopen = () => {
        setWsConnected(true)
        setLastEvent('Connected')
        // Keepalive ping every 25s
        const ping = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) ws.send('ping')
        }, 25_000)
        ws.addEventListener('close', () => clearInterval(ping))
      }

      ws.onmessage = (e) => {
        try {
          const msg: WsMessage = JSON.parse(e.data)
          if (msg.type === 'pong') return
          setLastEvent(msg.type)

          if (msg.type === 'agent:status') {
            const p = msg.payload as { agents: Record<string, any> }
            setAgents(p.agents)
          } else if (msg.type === 'job:new') {
            prependJob(msg.payload as any)
          }
        } catch {}
      }

      ws.onclose = () => {
        setWsConnected(false)
        reconnectRef.current = setTimeout(connect, 3000)
      }

      ws.onerror = () => ws.close()
    } catch {}
  }

  useEffect(() => {
    connect()
    return () => {
      if (reconnectRef.current) clearTimeout(reconnectRef.current)
      wsRef.current?.close()
    }
  }, [])
}
