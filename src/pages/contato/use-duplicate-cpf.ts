import { useEffect, useRef, useState } from 'react'
import type { DataProviderContract } from '@/lib/data/types'
import { formatCpfCnpjInput, isCompleteDocument } from '@/lib/crm/cpf-cnpj'

/**
 * Detecção de CPF já cadastrado no tenant, enquanto o usuário digita.
 *
 * Fluxo pedido pelo usuário: quando o CPF completa 11 dígitos, consulta
 * (debounced) os contatos do tenant; se já existir, o formulário mostra um
 * banner com "Sim, buscar" (preenche o form com o contato existente) e "Não"
 * (devolve o foco ao campo CPF).
 */

export type DuplicateCpfState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'found'; contactId: string; name: string }
  | { status: 'notFound' }

interface DuplicateCpfResult {
  state: DuplicateCpfState
  /** Marca o CPF atual como "já respondido": não pergunta de novo até mudar. */
  dismiss: () => void
}

const CHECK_DEBOUNCE_MS = 600

/** Aplica a máscara de CPF ou CNPJ conforme a quantidade de dígitos. */
export function formatCpfCnpj(value: string): string {
  return formatCpfCnpjInput(value)
}

export function useDuplicateCpf(
  provider: DataProviderContract,
  tenantId: string | undefined,
  cpfCnpj: string,
  /** id do contato que está sendo editado (não checar contra ele mesmo) */
  editingContactId: string | null,
): DuplicateCpfResult {
  const [state, setState] = useState<DuplicateCpfState>({ status: 'idle' })
  const cancelled = useRef(false)
  const skipCpf = useRef<string | null>(null)

  useEffect(() => {
    cancelled.current = false
    const digits = cpfCnpj.replace(/\D/g, '')

    // só consulta com o documento completo (CPF 11 ou CNPJ 14 dígitos)
    if (!isCompleteDocument(digits) || !tenantId) {
      setState({ status: 'idle' })
      return
    }
    if (skipCpf.current === digits) {
      // usuário respondeu "Não" para este CPF: não reclama de novo
      setState({ status: 'notFound' })
      return
    }

    const timer = setTimeout(() => {
      provider
        .listContacts({
          page: 1,
          perPage: 1,
          filter: `tenant = "${tenantId}" && cpf_cnpj = "${digits}"`,
        })
        .then((res) => {
          if (cancelled.current) return
          const hit = res.items.find((c) => c.id !== editingContactId)
          setState(
            hit ? { status: 'found', contactId: hit.id, name: hit.name } : { status: 'notFound' },
          )
        })
        .catch(() => {
          if (!cancelled.current) setState({ status: 'notFound' })
        })
    }, CHECK_DEBOUNCE_MS)

    setState({ status: 'checking' })
    return () => {
      cancelled.current = true
      clearTimeout(timer)
    }
  }, [provider, tenantId, cpfCnpj, editingContactId])

  return {
    state,
    dismiss: () => {
      skipCpf.current = cpfCnpj.replace(/\D/g, '')
      setState({ status: 'notFound' })
    },
  }
}
