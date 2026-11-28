import { useCallback, useLayoutEffect, useState, type RefObject } from 'react'

interface UseOverflowCountOptions {
  /** Contêiner visível do menu (sua largura é o espaço disponível). */
  containerRef: RefObject<HTMLElement>
  /**
   * Contêiner oculto que renderiza TODOS os itens, na ordem: primeiro os
   * `itemCount` itens comuns, depois o item-host ("Mais"). Só é medido.
   */
  measureRef: RefObject<HTMLElement>
  /** Quantidade de itens comuns (sem o host). */
  itemCount: number
  /** Se o host fica sempre visível (mesmo quando nada transborda). */
  hostAlwaysVisible: boolean
  /** Espaçamento entre itens, em px (gap do flex). */
  gap: number
  /** Muda quando os rótulos mudam, para remedir. */
  key: string
}

/**
 * Quantos itens comuns cabem na largura do contêiner. Os demais transbordam
 * e devem ser exibidos dentro do host ("Mais"). Recalcula ao redimensionar.
 */
export function useOverflowCount({
  containerRef,
  measureRef,
  itemCount,
  hostAlwaysVisible,
  gap,
  key,
}: UseOverflowCountOptions): number {
  const [count, setCount] = useState(itemCount)

  const recalculate = useCallback(() => {
    const container = containerRef.current
    const measure = measureRef.current
    if (!container || !measure) return

    const widths = Array.from(measure.children, (el) => (el as HTMLElement).offsetWidth)
    const hostWidth = widths[itemCount] ?? 0
    const available = container.clientWidth

    let fit = 0
    for (let k = itemCount; k >= 0; k--) {
      const hostShown = hostAlwaysVisible || k < itemCount
      const shown = k + (hostShown ? 1 : 0)
      const used =
        widths.slice(0, k).reduce((sum, w) => sum + w, 0) +
        (hostShown ? hostWidth : 0) +
        gap * Math.max(0, shown - 1)
      if (used <= available) {
        fit = k
        break
      }
    }
    setCount(fit)
  }, [containerRef, measureRef, itemCount, hostAlwaysVisible, gap])

  useLayoutEffect(() => {
    recalculate()
  }, [recalculate, key])

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => recalculate())
    observer.observe(container)
    return () => observer.disconnect()
  }, [containerRef, recalculate])

  return Math.min(count, itemCount)
}
