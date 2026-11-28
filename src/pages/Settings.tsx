import { useSearchParams } from 'react-router-dom'
import { AppearanceSettingsPage } from '@/pages/appearance/AppearanceSettingsPage'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'

const TAB_VALUES = ['appearance', 'permissions', 'integrations', 'company'] as const
type TabValue = (typeof TAB_VALUES)[number]

export default function Settings() {
  // Aba inicial vinda da topbar (?aba=aparencia etc.).
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTab = TAB_VALUES.includes(searchParams.get('aba') as TabValue)
    ? (searchParams.get('aba') as TabValue)
    : 'appearance'

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <p className="text-muted-foreground">Gerencie o sistema, acessos e integrações.</p>
      </div>

      <Tabs
        value={initialTab}
        onValueChange={(v) => setSearchParams({ aba: v }, { replace: true })}
      >
        <TabsList className="mb-4">
          <TabsTrigger value="appearance">Aparência</TabsTrigger>
          <TabsTrigger value="permissions">Grupos e Permissões</TabsTrigger>
          <TabsTrigger value="integrations">LDAP / Login Social</TabsTrigger>
          <TabsTrigger value="company">Empresa</TabsTrigger>
        </TabsList>

        <TabsContent value="appearance">
          <AppearanceSettingsPage />
        </TabsContent>

        <TabsContent value="permissions">
          <Card>
            <CardHeader>
              <CardTitle>Matriz de Permissões</CardTitle>
              <CardDescription>
                Defina o que cada grupo de usuário pode fazer no CRM.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-md overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b">
                    <tr>
                      <th className="px-4 py-3 font-medium text-slate-600">Grupo de Acesso</th>
                      <th className="px-4 py-3 font-medium text-slate-600 text-center">
                        Visualizar
                      </th>
                      <th className="px-4 py-3 font-medium text-slate-600 text-center">Criar</th>
                      <th className="px-4 py-3 font-medium text-slate-600 text-center">Editar</th>
                      <th className="px-4 py-3 font-medium text-slate-600 text-center">Excluir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {['Vendedores', 'Gerentes', 'Marketing', 'Atendimento'].map((group) => (
                      <tr key={group} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 font-medium">{group}</td>
                        <td className="px-4 py-3 text-center">
                          <Checkbox defaultChecked={true} />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Checkbox defaultChecked={group !== 'Atendimento'} />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Checkbox defaultChecked={group === 'Gerentes'} />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Checkbox defaultChecked={group === 'Gerentes'} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex justify-end">
                <Button>Salvar Permissões</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations">
          <Card>
            <CardHeader>
              <CardTitle>Autenticação</CardTitle>
              <CardDescription>Configure os métodos de login para os usuários.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4 border-b pb-6">
                <h3 className="font-semibold">Login Social (SSO)</h3>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Google Workspace</Label>
                    <p className="text-sm text-muted-foreground">
                      Permitir login com contas do Google.
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Microsoft Entra ID</Label>
                    <p className="text-sm text-muted-foreground">
                      Permitir login com contas da Microsoft.
                    </p>
                  </div>
                  <Switch />
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <h3 className="font-semibold">Configuração LDAP / Active Directory</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Servidor Host</Label>
                    <Input placeholder="ldap://exemplo.com:389" />
                  </div>
                  <div className="space-y-2">
                    <Label>Base DN</Label>
                    <Input placeholder="dc=exemplo,dc=com" />
                  </div>
                </div>
                <Button variant="secondary">Testar Conexão</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="company">
          <Card>
            <CardHeader>
              <CardTitle>Dados da Empresa</CardTitle>
              <CardDescription>Gerencie as informações da multi-empresa (Tenant).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Nome da Empresa</Label>
                <Input defaultValue="Bitrix Corp" />
              </div>
              <div className="space-y-2">
                <Label>CNPJ</Label>
                <Input defaultValue="00.000.000/0001-00" />
              </div>
              <Button>Atualizar Dados</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
