import { useEffect, useState } from 'react'
import { getDataProvider } from '@/lib/data'

/**
 * Conta mensagens recebidas (inbound) dos contatos — usada como "não lidas"
 * do Messenger na sidebar e na topbar. Recalcula quando a coleção muda
 * (o callback de realtime é passado pelo chamador).
 */
export function useUnreadCount(reloadSignal?: () => void): number {
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    let active = true

    const load = async () => {
      try {
        const res = await getDataProvider().listMessages({
          page: 1,
          perPage: 200,
          sort: '-created',
        })
        if (!active) return
        const inbound = res.items.filter((m) => m.direction === 'inbound' && m.contact)
        setUnread(inbound.length)
      } catch {
        if (active) setUnread(0)
      }
    }

    void load()
    return () => {
      active = false
    }
    // reloadSignal muda a cada evento realtime: recarrega.
  }, [reloadSignal])

  return unread
}
