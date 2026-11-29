import { useCallback, useState } from 'react'

const STORAGE_KEY = 'sidebar-collapsed'

function readInitial(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Estado do menu lateral recolhido (só ícones) no desktop.
 * A preferência fica no localStorage para sobreviver a recarregamentos.
 */
export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState<boolean>(readInitial)

  const toggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
      } catch {
        // Armazenamento indisponível (modo privado): mantém só em memória.
      }
      return next
    })
  }, [])

  return { collapsed, toggle }
}
