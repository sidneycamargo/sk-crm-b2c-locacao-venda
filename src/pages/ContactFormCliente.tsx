import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Calendar } from 'lucide-react'

export function ContactFormCliente() {
  return (
    <div className="space-y-4 py-4 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">
            CPF / CNPJ
          </Label>
          <Input className="h-9 focus-visible:ring-primary/50" />
        </div>
        <div className="md:col-span-5 space-y-1.5">
          <Label className="text-primary text-xs font-semibold uppercase">Nome *</Label>
          <Input className="h-9 focus-visible:ring-primary/50" />
        </div>
        <div className="md:col-span-3 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">Sexo</Label>
          <Select defaultValue="masculino">
            <SelectTrigger className="h-9 focus:ring-primary/50">
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="masculino">Masculino</SelectItem>
              <SelectItem value="feminino">Feminino</SelectItem>
              <SelectItem value="outro">Outro</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">Tipo</Label>
          <Select defaultValue="rg">
            <SelectTrigger className="h-9">
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rg">RG</SelectItem>
              <SelectItem value="cnh">CNH</SelectItem>
              <SelectItem value="passaporte">Passaporte</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="md:col-span-4 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">Documento</Label>
          <Input className="h-9" />
        </div>{' '}
        <div className="md:col-span-4 space-y-1.5 relative">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">
            Data Nascimento
          </Label>
          <div className="relative">
            <Input type="date" className="h-9 w-full pr-10" />
            <Calendar className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">
            Whatsapp / Celular
          </Label>
          <Input className="h-9" />
        </div>
        <div className="md:col-span-5 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">
            E-mail principal
          </Label>
          <Input type="email" className="h-9" />
        </div>
        <div className="md:col-span-3 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">
            Estado Civil
          </Label>
          <Select defaultValue="casado">
            <SelectTrigger className="h-9">
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="solteiro">Solteiro(a)</SelectItem>
              <SelectItem value="casado">Casado(a)</SelectItem>
              <SelectItem value="divorciado">Divorciado(a)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">
            Nacionalidade
          </Label>
          <Input defaultValue="Brasileiro(a)" className="h-9" />
        </div>
        <div className="md:col-span-8 space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">Profissão</Label>
          <Input className="h-9" />
        </div>
      </div>

      <div className="p-4 border rounded-md bg-slate-50/50 grid grid-cols-1 md:grid-cols-3 gap-4 items-end mt-6">
        <div className="space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">
            Posição Mkt
          </Label>
          <Select defaultValue="cliente">
            <SelectTrigger className="h-9 bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cliente">Cliente</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">
            Origem Lead
          </Label>
          <Select defaultValue="0">
            <SelectTrigger className="h-9 bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">0 - Não informou</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-muted-foreground text-xs font-semibold uppercase">
            Organização
          </Label>
          <Select defaultValue="particular">
            <SelectTrigger className="h-9 bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="particular">Particular</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
