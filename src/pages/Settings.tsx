import { useMemo } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { AppearanceSettingsPage } from '@/pages/appearance/AppearanceSettingsPage'
import { FeaturesSettings } from '@/components/settings/FeaturesSettings'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'

/**
 * Tela "Configurações" (réplica do print do Bitrix24/Lovable CRM): coluna de
 * navegação à esquerda com grupos (CONTA, CONEXÕES, CAPTAÇÃO, INTELIGÊNCIA,
 * AUTOMAÇÃO, COMEÇAR) e o conteúdo à direita. A aba "Recursos" reproduz a
 * imagem (interruptores de módulos persistidos por tenant); "Aparência" segue
 * com tema claro/escuro e cores das fases do kanban; as demais abas ficam como
 * placeholders com título e descrição curta.
 */

interface SettingsTab {
  id: string
  label: string
  title: string
  description: string
}

interface SettingsNavGroup {
  label: string
  tabs: SettingsTab[]
}

const NAV_GROUPS: SettingsNavGroup[] = [
  {
    label: 'Conta',
    tabs: [
      {
        id: 'geral',
        label: 'Geral',
        title: 'Geral',
        description: 'Dados da empresa, idioma, fuso horário e informações básicas do CRM.',
      },
      {
        id: 'recursos',
        label: 'Recursos',
        title: 'Recursos',
        description: 'O que a empresa usa do CRM: ligue e desligue módulos sem apagar nada.',
      },
      {
        id: 'campos-personalizados',
        label: 'Campos personalizados',
        title: 'Campos personalizados',
        description: 'Crie campos extras para contatos, negócios e empresas do seu funil.',
      },
      {
        id: 'usuarios',
        label: 'Usuários',
        title: 'Usuários',
        description: 'Convide pessoas, defina papéis e gerencie o acesso à equipe.',
      },
      {
        id: 'notificacoes',
        label: 'Notificações',
        title: 'Notificações',
        description: 'Escolha como e quando a equipe é avisada sobre o que acontece no CRM.',
      },
    ],
  },
  {
    label: 'Conexões',
    tabs: [
      {
        id: 'integracoes',
        label: 'Integrações',
        title: 'Integrações',
        description: 'Conecte o CRM a serviços de terceiros, como WhatsApp, pagamentos e mais.',
      },
      {
        id: 'e-mail',
        label: 'E-mail',
        title: 'E-mail',
        description: 'Contas de e-mail da empresa e dos vendedores, remetentes e sincronização.',
      },
      {
        id: 'api',
        label: 'API',
        title: 'API',
        description: 'Chaves e webhooks para integrar o CRM com outros sistemas.',
      },
    ],
  },
  {
    label: 'Captação',
    tabs: [
      {
        id: 'formularios',
        label: 'Formulários',
        title: 'Formulários',
        description: 'Formulários do site e landing pages que criam contatos no CRM.',
      },
      {
        id: 'importacao',
        label: 'Importação',
        title: 'Importação',
        description: 'Importe contatos e negócios de planilhas e de outros CRMs.',
      },
    ],
  },
  {
    label: 'Inteligência',
    tabs: [
      {
        id: 'ia',
        label: 'IA',
        title: 'IA',
        description: 'Agente de atendimento, base de conhecimento e tom das respostas.',
      },
      {
        id: 'agenda',
        label: 'Agenda',
        title: 'Agenda',
        description: 'Agenda da equipe, tipos de reunião e regras de disponibilidade.',
      },
      {
        id: 'respostas-rapidas',
        label: 'Respostas rápidas',
        title: 'Respostas rápidas',
        description: 'Modelos de mensagens prontas para agilizar o atendimento.',
      },
    ],
  },
  {
    label: 'Automação',
    tabs: [
      {
        id: 'automacoes',
        label: 'Automações',
        title: 'Automações',
        description: 'Gatilhos e ações que executam tarefas repetitivas no lugar da equipe.',
      },
      {
        id: 'biblioteca-de-modelos',
        label: 'Biblioteca de modelos',
        title: 'Biblioteca de modelos',
        description: 'Modelos de mensagens, e-mails e documentos usados em toda a operação.',
      },
    ],
  },
  {
    label: 'Começar',
    tabs: [
      {
        id: 'primeiros-passos',
        label: 'Primeiros passos',
        title: 'Primeiros passos',
        description: 'Checklist para configurar o CRM e colocar a operação para rodar.',
      },
    ],
  },
  // Abas que já existiam nesta tela.
  {
    label: 'Sistema',
    tabs: [
      {
        id: 'aparencia',
        label: 'Aparência',
        title: 'Aparência',
        description: 'Tema claro/escuro, cor de destaque e cores das fases do kanban.',
      },
      {
        id: 'permissions',
        label: 'Grupos e Permissões',
        title: 'Grupos e Permissões',
        description: 'Matriz do que cada grupo de acesso pode fazer no CRM.',
      },
      {
        id: 'integrations',
        label: 'LDAP / Login Social',
        title: 'LDAP / Login Social',
        description: 'Métodos de autenticação: Google, Microsoft e LDAP/Active Directory.',
      },
      {
        id: 'company',
        label: 'Empresa',
        title: 'Empresa',
        description: 'Dados cadastrais da multi-empresa (Tenant).',
      },
    ],
  },
]

const ALL_TABS = NAV_GROUPS.flatMap((g) => g.tabs)

export default function Settings() {
  // Aba inicial vinda da topbar (?aba=aparencia etc.) ou deep-link da própria
  // página (?secao=recursos). F5 reabre a mesma aba.
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const paramAba = searchParams.get('aba') ?? searchParams.get('secao') ?? 'recursos'
  const activeTab = ALL_TABS.some((t) => t.id === paramAba) ? paramAba : 'recursos'

  const activeGroup = useMemo(
    () => NAV_GROUPS.find((g) => g.tabs.some((t) => t.id === activeTab)) ?? NAV_GROUPS[0],
    [activeTab],
  )

  const selectTab = (id: string) => {
    setSearchParams({ aba: id }, { replace: false })
  }

  const activeDef = ALL_TABS.find((t) => t.id === activeTab)!

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <div className="animate-fade-in">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Configurações</h1>
        <p className="text-muted-foreground">
          Empresa, equipe, canais, IA e integrações do seu CRM.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Seções de configuração" className="lg:sticky lg:top-16 self-start">
          <ul role="list" className="space-y-4">
            {NAV_GROUPS.map((group) => (
              <li key={group.label}>
                <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/80">
                  {group.label}
                </p>
                <ul role="list">
                  {group.tabs.map((tab) => {
                    const active = tab.id === activeTab
                    return (
                      <li key={tab.id}>
                        <Link
                          to={`${location.pathname}?aba=${tab.id}`}
                          onClick={(e) => {
                            e.preventDefault()
                            selectTab(tab.id)
                          }}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'block rounded-md border px-3 py-1.5 text-sm transition-colors motion-reduce:transition-none',
                            active
                              ? 'border-primary bg-background font-semibold text-foreground shadow-sm'
                              : 'border-transparent text-foreground/80 hover:bg-accent hover:text-foreground',
                          )}
                        >
                          {tab.label}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          {activeTab === 'aparencia' && <AppearanceSettingsPage />}
          {activeTab === 'recursos' && <FeaturesSettings />}
          {activeTab === 'permissions' && <PermissionsCard />}
          {activeTab === 'integrations' && <IntegrationsCard />}
          {activeTab === 'company' && <CompanyCard />}
          {!['aparencia', 'recursos', 'permissions', 'integrations', 'company'].includes(
            activeTab,
          ) && <PlaceholderCard title={activeDef.title} description={activeDef.description} />}
        </div>
      </div>
    </div>
  )
}

function PlaceholderCard({ title, description }: { title: string; description: string }) {
  return (
    <Card className="animate-fade-in">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">Em breve.</p>
      </CardContent>
    </Card>
  )
}

function PermissionsCard() {
  return (
    <Card className="animate-fade-in">
      <CardHeader>
        <CardTitle>Matriz de Permissões</CardTitle>
        <CardDescription>Defina o que cada grupo de usuário pode fazer no CRM.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="border rounded-md overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b dark:bg-slate-900/50">
              <tr>
                <th className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">
                  Grupo de Acesso
                </th>
                <th className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300 text-center">
                  Visualizar
                </th>
                <th className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300 text-center">
                  Criar
                </th>
                <th className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300 text-center">
                  Editar
                </th>
                <th className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300 text-center">
                  Excluir
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {['Vendedores', 'Gerentes', 'Marketing', 'Atendimento'].map((group) => (
                <tr key={group} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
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
  )
}

function IntegrationsCard() {
  return (
    <Card className="animate-fade-in">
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
              <p className="text-sm text-muted-foreground">Permitir login com contas do Google.</p>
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
              <Label htmlFor="ldap-host">Servidor Host</Label>
              <Input id="ldap-host" placeholder="ldap://exemplo.com:389" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ldap-base-dn">Base DN</Label>
              <Input id="ldap-base-dn" placeholder="dc=exemplo,dc=com" />
            </div>
          </div>
          <Button variant="secondary">Testar Conexão</Button>
        </div>
      </CardContent>
    </Card>
  )
}

function CompanyCard() {
  return (
    <Card className="animate-fade-in">
      <CardHeader>
        <CardTitle>Dados da Empresa</CardTitle>
        <CardDescription>Gerencie as informações da multi-empresa (Tenant).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="company-name">Nome da Empresa</Label>
          <Input id="company-name" defaultValue="Bitrix Corp" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="company-cnpj">CNPJ</Label>
          <Input id="company-cnpj" defaultValue="00.000.000/0001-00" />
        </div>
        <Button>Atualizar Dados</Button>
      </CardContent>
    </Card>
  )
}
