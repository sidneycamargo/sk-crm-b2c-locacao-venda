import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'
import { TitleBar } from '@/components/TitleBar'
import { Contract, deleteContractWithPassword } from '@/lib/crm/contracts-service'

/**
 * Confirmação de exclusão de contrato: exige a senha do usuário logado, que é
 * validada no backend (hook /backend/v1/contracts/delete) antes da exclusão
 * lógica — mesmo padrão da exclusão de contatos.
 */

interface ContractDeleteDialogProps {
  contract: Contract | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}

export function ContractDeleteDialog({
  contract,
  open,
  onOpenChange,
  onDeleted,
}: ContractDeleteDialogProps) {
  const { toast } = useToast()
  const [password, setPassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setPassword('')
      setError(null)
    }
  }, [open])

  if (!open || !contract) return null

  const label = contract.numero && contract.ano ? `${contract.numero}/${contract.ano}` : 'contrato'

  const handleDelete = async () => {
    if (!password) {
      setError('Informe sua senha para confirmar.')
      return
    }
    setDeleting(true)
    setError(null)
    try {
      await deleteContractWithPassword(contract.id, password)
      toast({ title: 'Contrato excluído', description: `${label} removido da lista.` })
      onDeleted()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível excluir.'
      setError(msg)
      toast({ variant: 'destructive', title: 'Erro ao excluir', description: msg })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Excluir contrato"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deleting) onOpenChange(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !deleting) onOpenChange(false)
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-lg border bg-background shadow-lg">
        <TitleBar title="Excluir contrato" onClose={() => onOpenChange(false)} />
        <div className="space-y-4 px-4 py-4 sm:px-6">
          <p className="text-sm">
            Confirme a senha do usuário logado para excluir o contrato <strong>{label}</strong>.
            Esta ação remove o registro da listagem (exclusão lógica).
          </p>
          <div className="space-y-1.5">
            <label htmlFor="contract-delete-password" className="text-sm font-medium">
              Senha
            </label>
            <Input
              id="contract-delete-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleDelete()
              }}
              disabled={deleting}
              autoFocus
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Excluir
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
