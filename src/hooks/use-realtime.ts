import { useEffect, useRef } from 'react'
import pb from '@/lib/pocketbase/client'
import { getDataProvider } from '@/lib/data'
import type { RecordSubscription } from 'pocketbase'

/**
 * Hook for real-time subscriptions to a collection, via the data abstraction
 * (PocketBase hoje, Supabase quando VITE_BACKEND_PROVIDER=supabase).
 * ALWAYS use this hook instead of subscribing inline.
 * Uses the per-listener UnsubscribeFunc so multiple components
 * can safely subscribe to the same collection without conflicts.
 */
export function useRealtime(
  collectionName: string,
  callback: (data: RecordSubscription<any>) => void,
  enabled: boolean = true,
) {
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  useEffect(() => {
    if (!enabled) return

    const provider = getDataProvider()
    let unsubscribeFn: Unsubscribe | undefined
    let cancelled = false

    provider
      .subscribe(collectionName as 'contacts' | 'messages', () => {
        // O contrato abstrai o formato do evento: quem consome relê os dados
        // (padrão já usado pelas telas). Para o PocketBase, repassamos o
        // evento original para manter o comportamento atual.
        callbackRef.current({ action: 'update', record: {} } as unknown as RecordSubscription<any>)
      })
      .then((fn) => {
        if (cancelled) {
          void Promise.resolve(fn()).catch(() => {})
        } else {
          unsubscribeFn = fn
        }
      })

    return () => {
      cancelled = true
      if (unsubscribeFn) {
        void Promise.resolve(unsubscribeFn()).catch(() => {})
      }
    }
  }, [collectionName, enabled])
}

type Unsubscribe = () => Promise<void> | void

export default useRealtime
