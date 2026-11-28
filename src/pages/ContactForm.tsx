import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import { getDataProvider } from '@/lib/data'

export default function ContactForm() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user } = useAuth()
  const currentDate = new Date().toLocaleDateString('pt-BR')

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    type: 'Lead',
    source: 'Manual',
  })

  const handleSave = async () => {
    if (!user?.tenant) {
      toast({ title: 'Erro', description: 'Usuário sem tenant vinculado.', variant: 'destructive' })
      return
    }
    if (!formData.name) {
      toast({
        title: 'Atenção',
        description: 'O campo nome é obrigatório.',
        variant: 'destructive',
      })
      return
    }

    try {
      await getDataProvider().createContact({
        ...formData,
        tenant: user.tenant,
      } as any)
      toast({ title: 'Sucesso!', description: 'Contato registrado com sucesso no sistema.' })
      navigate('/contatos')
    } catch (e: any) {
      toast({ title: 'Erro ao salvar', description: e.message, variant: 'destructive' })
    }
  }

  return (
    <div className="max-w-5xl mx-auto bg-white border rounded-sm shadow-sm overflow-hidden animate-fade-in">
      <div className="bg-[#334155] text-white px-6 py-4 flex justify-between items-center">
        <h1 className="text-lg font-medium tracking-wide uppercase">NOVO REGISTRO DE CONTATOS</h1>
        <span className="text-sm font-medium">{currentDate}</span>
      </div>

      <div className="border-b px-6 py-3 flex justify-center gap-3 bg-slate-50/50">
        <Button
          onClick={handleSave}
          variant="outline"
          className="border-slate-300 font-normal hover:bg-slate-100"
        >
          Incluir
        </Button>
        <Button
          onClick={() => navigate('/contatos')}
          variant="outline"
          className="border-slate-300 font-normal hover:bg-slate-100"
        >
          Cancelar
        </Button>
      </div>

      <div className="p-6">
        <Tabs defaultValue="cliente" className="w-full">
          <TabsList className="bg-transparent border-b rounded-none w-full justify-start h-auto p-0 space-x-1">
            <TabsTrigger
              value="cliente"
              className="rounded-t-md rounded-b-none border border-b-0 border-transparent data-[state=active]:border-slate-200 data-[state=active]:bg-white py-2 px-6 font-semibold"
            >
              Cliente
            </TabsTrigger>
          </TabsList>

          <div className="border border-t-0 p-6 min-h-[400px]">
            <TabsContent
              value="cliente"
              className="m-0 mt-4 focus-visible:outline-none grid gap-6 max-w-2xl"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2">
                  <Label>
                    Nome Completo <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Nome do contato"
                  />
                </div>
                <div className="space-y-2">
                  <Label>E-mail</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@exemplo.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Telefone / WhatsApp</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="(00) 00000-0000"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(v) => setFormData({ ...formData, type: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Lead">Lead</SelectItem>
                      <SelectItem value="Cliente">Cliente</SelectItem>
                      <SelectItem value="Parceiro">Parceiro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Origem</Label>
                  <Select
                    value={formData.source}
                    onValueChange={(v) => setFormData({ ...formData, source: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Manual">Manual</SelectItem>
                      <SelectItem value="Indicação">Indicação</SelectItem>
                      <SelectItem value="Site">Site</SelectItem>
                      <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>

      <div className="px-6 pb-6 pt-2">
        <p className="text-[#a52a2a] text-sm font-semibold border-b pb-2">* Campos obrigatórios</p>
        <div className="h-6 bg-slate-50 border-t mt-1"></div>
      </div>
    </div>
  )
}
