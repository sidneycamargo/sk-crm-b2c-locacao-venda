import { useId } from 'react'
import { Loader2 } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/hooks/use-auth'
import { usePermissions } from '@/hooks/use-permissions'
import { useModuleSettings, type ModuleKey } from '@/lib/crm/module-settings'
import { cn } from '@/lib/utils'

/**
 * Aba "Recursos" das Configurações (réplica do print do Bitrix24): caixa
 * "Sempre ligado" + cartões de módulos com interruptor. Apenas administrador
 * (can_manage_modules) altera; os outros perfis veem os cartões somente leitura.
 * Cada interruptor persiste por tenant na coleção `module_settings`.
 */

interface FeatureDef {
  key: ModuleKey
  title: string
  description: string
  requires: string
  offNote?: string
}

const FEATURES: FeatureDef[] = [
  {
    key: 'whatsapp_service',
    title: 'Atendimento no WhatsApp',
    description: 'Conversas de WhatsApp entram na caixa de atendimento, com histórico por contato.',
    requires: 'Exige: Servidor Evolution, conta Meta Business ou conta Zerlio',
  },
  {
    key: 'ai_service',
    title: 'IA de atendimento',
    description: 'A agente responde, consulta catálogo e base de conhecimento e marca reuniões.',
    requires:
      'Exige: O atendimento no WhatsApp; créditos da Lovable ou chave de IA própria · Depende de Atendimento no WhatsApp',
  },
  {
    key: 'zerlio_channels',
    title: 'Outros canais pelo Zerlio',
    description: 'Instagram, Messenger e Telegram na mesma caixa de atendimento.',
    requires: 'Exige: Conta Zerlio · Depende de Atendimento no WhatsApp',
    offNote: 'Desligado: Some a aba de canais do Zerlio.',
  },
  {
    key: 'email_module',
    title: 'E-mail',
    description: 'E-mails da empresa (Resend) e de cada vendedor (Gmail) no histórico do contato.',
    requires: 'Exige: Chave Resend com domínio verificado e/ou OAuth do Google',
  },
  {
    key: 'connected_calendar',
    title: 'Agenda conectada',
    description: 'Reuniões espelhadas no Google Calendar ou Outlook, com link de Meet ou Teams.',
    requires: 'Exige: Conta Nylas ou Cal.com',
    offNote: 'Desligado: Reunião fica só na agenda do CRM.',
  },
  {
    key: 'voice_calls',
    title: 'Voz e ligações',
    description: 'A agente atende e faz ligações, com transcrição no contato.',
    requires: 'Exige: Conta Twilio (número) e ElevenLabs; custo por minuto',
    offNote: 'Desligado: Some o menu Voz e a etapa Voz; o áudio no WhatsApp volta a texto.',
  },
]

const ALWAYS_ON = [
  'Contatos',
  'Empresas',
  'Negócios e funis',
  'Tarefas',
  'Agenda',
  'Produtos e serviços',
  'Equipe e papéis',
  'Dashboard e metas',
  'Importação por planilha',
  'Central de ajuda',
]

export function FeaturesSettings() {
  const { settings, toggle, loading } = useModuleSettings()
  const { canManageModules } = usePermissions()
  const { user } = useAuth()
  const tenantName = (user as { expand?: { tenant?: { name?: string } } } | null)?.expand?.tenant
    ?.name
  const canEdit = canManageModules
  const baseId = useId()

  const handleToggle = async (feature: FeatureDef) => {
    try {
      await toggle(feature.key)
    } catch {
      // O erro de permissão/salvamento deixa o interruptor como estava.
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Carregando recursos…
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div>
        <h2 className="text-xl font-bold text-foreground">Recursos</h2>
        <p className="text-sm text-muted-foreground">
          O que a empresa usa do CRM: ligue e desligue módulos sem apagar nada.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          É só ligar ou desligar: não é compra. O que estiver desligado some do menu, do assistente
          e do status da conta. Desligar não apaga configuração nem dado; ligar de volta mostra tudo
          como estava.
        </p>
      </div>

      <Card className="border-border/70 bg-muted/40">
        <CardContent className="p-4">
          <p className="text-sm font-semibold text-foreground">Sempre ligado</p>
          <p className="mt-1 text-sm text-muted-foreground">{ALWAYS_ON.join(' · ')}</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {FEATURES.map((feature) => {
          const on = settings[feature.key]
          const switchId = `${baseId}-${feature.key}`
          return (
            <Card key={feature.key} className="rounded-xl">
              <CardContent className="flex h-full flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-foreground">{feature.title}</p>
                    <Badge variant="outline" className="rounded-full text-muted-foreground">
                      custo de terceiros
                    </Badge>
                  </div>
                  <Switch
                    id={switchId}
                    checked={on}
                    disabled={!canEdit}
                    aria-label={`${on ? 'Desligar' : 'Ligar'} ${feature.title}`}
                    onCheckedChange={() => void handleToggle(feature)}
                  />
                </div>
                <p className="text-sm text-foreground/90">{feature.description}</p>
                <p className="text-sm text-muted-foreground">{feature.requires}</p>
                {feature.offNote && (
                  <p className="text-sm text-muted-foreground">{feature.offNote}</p>
                )}
                {!canEdit && (
                  <p className={cn('mt-auto text-xs text-muted-foreground/80')}>
                    Somente administrador pode alterar.
                  </p>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {tenantName && (
        <p className="text-xs text-muted-foreground">
          Preferências salvas para a empresa {tenantName}.
        </p>
      )}
    </div>
  )
}
