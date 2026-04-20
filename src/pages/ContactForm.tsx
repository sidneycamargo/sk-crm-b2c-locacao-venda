import { useNavigate } from 'react-router-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { ContactFormCliente } from './ContactFormCliente'
import { ContactFormEndereco } from './ContactFormEndereco'
import { useToast } from '@/hooks/use-toast'

export default function ContactForm() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const currentDate = new Date().toLocaleDateString('pt-BR')

  const handleSave = () => {
    toast({
      title: 'Sucesso!',
      description: 'Contato registrado com sucesso no sistema.',
    })
    navigate('/contatos')
  }

  return (
    <div className="max-w-5xl mx-auto bg-white border rounded-sm shadow-sm overflow-hidden animate-fade-in">
      {/* Header exactly like screenshot */}
      <div className="bg-[#334155] text-white px-6 py-4 flex justify-between items-center">
        <h1 className="text-lg font-medium tracking-wide uppercase">NOVO REGISTRO DE CONTATOS</h1>
        <span className="text-sm font-medium">{currentDate}</span>
      </div>

      {/* Action Buttons */}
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

      {/* Tabs Area */}
      <div className="p-6">
        <Tabs defaultValue="cliente" className="w-full">
          <TabsList className="bg-transparent border-b rounded-none w-full justify-start h-auto p-0 space-x-1">
            <TabsTrigger
              value="cliente"
              className="rounded-t-md rounded-b-none border border-b-0 border-transparent data-[state=active]:border-slate-200 data-[state=active]:bg-white data-[state=active]:shadow-none py-2 px-6 font-semibold"
            >
              Cliente
            </TabsTrigger>
            <TabsTrigger
              value="endereco"
              className="rounded-t-md rounded-b-none border border-b-0 border-transparent data-[state=active]:border-slate-200 data-[state=active]:bg-white data-[state=active]:shadow-none py-2 px-6 font-semibold text-slate-600"
            >
              Endereço
            </TabsTrigger>
            <TabsTrigger
              value="vendas"
              className="rounded-t-md rounded-b-none py-2 px-6 font-semibold text-slate-600"
            >
              Vendas
            </TabsTrigger>
            <TabsTrigger
              value="telefones"
              className="rounded-t-md rounded-b-none py-2 px-6 font-semibold text-slate-600"
            >
              Outros Telefones
            </TabsTrigger>
            <TabsTrigger
              value="emails"
              className="rounded-t-md rounded-b-none py-2 px-6 font-semibold text-slate-600"
            >
              Outros E-Mails
            </TabsTrigger>
          </TabsList>

          <div className="border border-t-0 p-6 pt-2 min-h-[400px]">
            <TabsContent value="cliente" className="m-0 focus-visible:outline-none">
              <ContactFormCliente />
            </TabsContent>
            <TabsContent value="endereco" className="m-0 focus-visible:outline-none">
              <ContactFormEndereco />
            </TabsContent>
            <TabsContent value="vendas" className="m-0">
              <div className="py-8 text-center text-muted-foreground text-sm">
                Nenhum histórico de vendas.
              </div>
            </TabsContent>
            <TabsContent value="telefones" className="m-0">
              <div className="py-8 text-center text-muted-foreground text-sm">
                Nenhum telefone adicional registrado.
              </div>
            </TabsContent>
            <TabsContent value="emails" className="m-0">
              <div className="py-8 text-center text-muted-foreground text-sm">
                Nenhum e-mail adicional registrado.
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>

      {/* Footer */}
      <div className="px-6 pb-6 pt-2">
        <p className="text-[#a52a2a] text-sm font-semibold border-b pb-2">* Campos obrigatórios</p>
        <div className="h-6 bg-slate-50 border-t mt-1"></div>
      </div>
    </div>
  )
}
