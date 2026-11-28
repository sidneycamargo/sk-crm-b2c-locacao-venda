import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { getDataProvider } from '@/lib/data'
import type {
  CashFlowCategory,
  CashFlowEntry,
  CashFlowType,
  NewCashFlowEntry,
} from '@/lib/data/types'

const CATEGORY_OPTIONS: { value: CashFlowCategory; label: string }[] = [
  { value: 'aluguel_recebido', label: 'Aluguel recebido' },
  { value: 'venda_imovel', label: 'Venda de imóvel' },
  { value: 'sinal_locacao', label: 'Sinal de locação' },
  { value: 'manutencao', label: 'Manutenção' },
  { value: 'comissao', label: 'Comissão' },
  { value: 'impostos', label: 'Impostos e taxas' },
  { value: 'despesas_administrativas', label: 'Despesas administrativas' },
  { value: 'outras', label: 'Outras' },
]

const TYPE_OPTIONS: { value: CashFlowType; label: string }[] = [
  { value: 'entrada', label: 'Entrada' },
  { value: 'saida', label: 'Saída' },
]

const STATUS_OPTIONS: { value: 'pago' | 'pendente'; label: string }[] = [
  { value: 'pago', label: 'Pago' },
  { value: 'pendente', label: 'Pendente' },
]

export const CASH_FLOW_CATEGORIES = CATEGORY_OPTIONS

function todayISO(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`
}

interface CashFlowEntryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  entry: CashFlowEntry | null
  tenantId: string
  onSaved: () => void
}

export function CashFlowEntryDialog({
  open,
  onOpenChange,
  entry,
  tenantId,
  onSaved,
}: CashFlowEntryDialogProps) {
  const [type, setType] = useState<CashFlowType>('entrada')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<CashFlowCategory>('aluguel_recebido')
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState<'pago' | 'pendente'>('pago')
  const [dueDate, setDueDate] = useState(todayISO())
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (!open) return
    if (entry) {
      setType(entry.type)
      setDescription(entry.description)
      setCategory(entry.category)
      setAmount(String(entry.amount))
      setStatus(entry.status)
      setDueDate(entry.due_date ? entry.due_date.slice(0, 10) : todayISO())
    } else {
      setType('entrada')
      setDescription('')
      setCategory('aluguel_recebido')
      setAmount('')
      setStatus('pago')
      setDueDate(todayISO())
    }
  }, [open, entry])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const numericAmount = Number(amount.replace(',', '.'))
    if (!description.trim()) {
      toast({ title: 'Informe a descrição', variant: 'destructive' })
      return
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast({ title: 'Informe um valor maior que zero', variant: 'destructive' })
      return
    }

    const payload: NewCashFlowEntry = {
      tenant: tenantId,
      type,
      description: description.trim(),
      category,
      amount: numericAmount,
      status,
      due_date: `${dueDate} 12:00:00.000Z`,
    }

    setSaving(true)
    try {
      const provider = getDataProvider()
      if (entry) {
        await provider.updateCashFlowEntry(entry.id, payload)
        toast({ title: 'Lançamento atualizado' })
      } else {
        await provider.createCashFlowEntry(payload)
        toast({ title: 'Lançamento criado' })
      }
      onOpenChange(false)
      onSaved()
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar lançamento',
        description: err?.message ?? 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{entry ? 'Editar lançamento' : 'Novo lançamento'}</DialogTitle>
          <DialogDescription>
            {entry
              ? 'Atualize os dados do lançamento financeiro.'
              : 'Registre uma entrada ou saída no fluxo de caixa.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cashflow-type">Tipo</Label>
              <Select value={type} onValueChange={(v) => setType(v as CashFlowType)}>
                <SelectTrigger id="cashflow-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cashflow-amount">Valor (R$)</Label>
              <Input
                id="cashflow-amount"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cashflow-description">Descrição</Label>
            <Input
              id="cashflow-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Aluguel recebido - Apto Centro"
              required
              maxLength={255}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cashflow-category">Categoria</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as CashFlowCategory)}>
                <SelectTrigger id="cashflow-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cashflow-status">Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as 'pago' | 'pendente')}>
                <SelectTrigger id="cashflow-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cashflow-due-date">Data</Label>
            <Input
              id="cashflow-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {entry ? 'Salvar alterações' : 'Criar lançamento'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default CashFlowEntryDialog
