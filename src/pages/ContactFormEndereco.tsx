import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MapPin } from 'lucide-react'

export function ContactFormEndereco() {
  return (
    <div className="space-y-4 py-4 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4 space-y-1.5 relative">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">CEP</Label>
          <div className="flex items-center gap-2">
            <Input className="h-9" />
            <MapPin className="h-6 w-6 text-slate-400 shrink-0" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-8 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">Endereço</Label>
          <Input className="h-9" />
        </div>
        <div className="md:col-span-4 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">Número</Label>
          <Input className="h-9" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-6 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">
            Complemento
          </Label>
          <Input className="h-9" />
        </div>
        <div className="md:col-span-6 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">Bairro</Label>
          <Input className="h-9" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-6 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">Cidade</Label>
          <Input className="h-9" />
        </div>
        <div className="md:col-span-6 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">Estado</Label>
          <Input className="h-9" />
        </div>
      </div>
    </div>
  )
}
