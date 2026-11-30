import type { ComponentType } from 'react'
import {
  Calendar,
  CreditCard,
  FileText,
  FolderKanban,
  ListChecks,
  Filter,
  Mail,
  Megaphone,
  MessageCircle,
  Package,
  ShoppingCart,
  SlidersHorizontal,
  Video,
} from 'lucide-react'

/**
 * Modelo de navegação no padrão Bitrix24:
 *  - Sidebar esquerda = MENU PRINCIPAL fixo (grupos Colaboração / CRM +
 *    Configurações isolado no rodapé);
 *  - Topbar = menu DA SEÇÃO ativa da sidebar (muda conforme a seção; nenhum
 *    item da topbar se repete na sidebar e vice-versa).
 *
 * Itens sem tela própria navegam para /em-breve (página genérica "em breve"),
 * preservando as rotas existentes.
 */

export type IconType = ComponentType<{ className?: string }>

export interface SidebarItem {
  label: string
  to?: string
  icon: IconType
  /** Contador de não lidas (Messenger). */
  badge?: number
}

export interface SidebarGroup {
  id: 'collaboration' | 'crm' | 'inventory' | 'marketing' | 'sites'
  label: string
  items: SidebarItem[]
}

export interface TopbarItem {
  label: string
  to: string
  /** Sub-itens do dropdown; quando vazio o dropdown mostra "em breve". */
  children?: TopbarItem[]
}

export const COMING_SOON_ROUTE = '/em-breve'

export const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    id: 'collaboration',
    label: 'Colaboração',
    items: [
      { label: 'Messenger', to: '/chat', icon: MessageCircle },
      { label: 'Feed', icon: FileText },
      { label: 'Calendário', icon: Calendar },
      { label: 'Documentos', icon: FileText },
      { label: 'Drive', icon: FolderKanban },
      { label: 'E-mail', icon: Mail },
      { label: 'Projetos', icon: ListChecks },
      { label: 'Tarefas', to: '/tarefas', icon: CreditCard },
    ],
  },
  {
    id: 'crm',
    label: 'CRM',
    items: [
      { label: 'CRM', to: '/crm', icon: Filter },
      { label: 'Agendamento', icon: Calendar },
    ],
  },
  // Módulos de nível superior (fora do CRM): cada um é um grupo próprio na
  // sidebar e tem menu próprio na topbar quando ativo.
  {
    id: 'inventory',
    label: 'Inventário',
    items: [{ label: 'Gerenciamento do inventário', to: '/inventario', icon: Package }],
  },
  {
    id: 'marketing',
    label: 'Marketing',
    items: [{ label: 'Marketing', to: '/marketing', icon: Megaphone }],
  },
  {
    id: 'sites',
    label: 'Sites e Lojas',
    items: [{ label: 'Sites e lojas', to: '/sites-e-lojas', icon: ShoppingCart }],
  },
]

/** Item isolado no rodapé da sidebar. */
export const SIDEBAR_FOOTER: SidebarItem = {
  label: 'Configurações',
  to: '/configuracoes',
  icon: SlidersHorizontal,
}

/** Chaves válidas de seção da topbar. */
export type SectionId =
  | 'home'
  | 'collaboration'
  | 'crm'
  | 'inventory'
  | 'marketing'
  | 'sites'
  | 'settings'

/** Menu da topbar POR SEÇÃO da sidebar. Nenhum item destes menus existe na
 * sidebar (e os itens da sidebar não voltam a aparecer na topbar). */
export const TOPBAR_MENUS: Record<SectionId, TopbarItem[]> = {
  // Seção Messenger: sub-abas do mensageiro (não existem na sidebar).
  collaboration: [
    {
      label: 'Mensagens',
      to: '/chat',
      children: [{ label: 'Todas as conversas', to: '/chat' }],
    },
    {
      label: 'Videoconferência',
      to: COMING_SOON_ROUTE,
      children: [{ label: 'Em breve', to: COMING_SOON_ROUTE }],
    },
    {
      label: 'Notificações',
      to: COMING_SOON_ROUTE,
      children: [{ label: 'Em breve', to: COMING_SOON_ROUTE }],
    },
  ],
  // Seção CRM: exatamente como no print enviado pelo usuário.
  crm: [
    {
      label: 'Negócios',
      to: '/crm',
      children: [
        { label: 'Abrir Negócios', to: '/crm' },
        // Abre o modal de gestão de pipelines sobre a tela de Negócios.
        { label: 'Pipelines e túneis de vendas', to: '/crm?pipelines=1' },
      ],
    },
    // Link direto (sem submenu): abre a consulta de contatos com um clique.
    { label: 'Clientes', to: '/contatos' },
    // Contratos: submenu do CRM apontando para o Relatório de contratos.
    {
      label: 'Contratos',
      to: '/contratos',
      children: [{ label: 'Relatório de contratos', to: '/contratos' }],
    },
    {
      label: 'Vendas',
      to: COMING_SOON_ROUTE,
      children: [{ label: 'Em breve', to: COMING_SOON_ROUTE }],
    },
    {
      label: 'Análises',
      to: COMING_SOON_ROUTE,
      children: [{ label: 'Em breve', to: COMING_SOON_ROUTE }],
    },
    {
      label: 'Automação Inteligente de Processos',
      to: COMING_SOON_ROUTE,
      children: [{ label: 'Em breve', to: COMING_SOON_ROUTE }],
    },
    // "Fluxo de Caixa" (com guarda admin/gestor) é inserido dinamicamente
    // pelo Topbar quando o usuário tem permissão.
    {
      label: 'Configurações',
      to: '/configuracoes',
      children: [
        { label: 'Aparência', to: '/configuracoes?aba=aparencia' },
        { label: 'Grupos e Permissões', to: '/configuracoes?aba=permissions' },
        { label: 'LDAP / Login Social', to: '/configuracoes?aba=integrations' },
        { label: 'Empresa', to: '/configuracoes?aba=company' },
      ],
    },
    {
      label: 'Mais',
      to: COMING_SOON_ROUTE,
      children: [
        { label: 'Fluxo de Caixa', to: '/fluxo-de-caixa' },
        { label: 'Tarefas', to: '/tarefas' },
        { label: 'Relatórios', to: COMING_SOON_ROUTE },
      ],
    },
  ],
  // Módulos promovidos a nível superior: menu próprio na topbar.
  inventory: [
    {
      label: 'Estoque',
      to: '/inventario',
      children: [{ label: 'Gerenciamento do inventário', to: '/inventario' }],
    },
  ],
  marketing: [
    {
      label: 'Campanhas',
      to: '/marketing',
      children: [{ label: 'Visão geral', to: '/marketing' }],
    },
  ],
  sites: [
    {
      label: 'Loja',
      to: '/sites-e-lojas',
      children: [{ label: 'Sites e lojas', to: '/sites-e-lojas' }],
    },
  ],
  // Página inicial (fora de qualquer seção).
  home: [
    { label: 'Início', to: '/', children: [{ label: 'Dashboard', to: '/' }] },
    {
      label: 'Configurações',
      to: '/configuracoes',
      children: [{ label: 'Aparência', to: '/configuracoes?aba=aparencia' }],
    },
    {
      label: 'Mais',
      to: COMING_SOON_ROUTE,
      children: [{ label: 'Fluxo de Caixa', to: '/fluxo-de-caixa' }],
    },
  ],
  // Seção Configurações: as abas da própria tela de configurações.
  settings: [
    { label: 'Aparência', to: '/configuracoes?aba=aparencia' },
    { label: 'Grupos e Permissões', to: '/configuracoes?aba=permissions' },
    { label: 'LDAP / Login Social', to: '/configuracoes?aba=integrations' },
    { label: 'Empresa', to: '/configuracoes?aba=company' },
  ],
}

/** Descobre a seção ativa (menu da topbar) a partir da rota atual. */
export function resolveActiveSection(pathname: string): SectionId {
  if (pathname === '/' || pathname.startsWith('/index')) return 'home'
  if (pathname.startsWith('/chat')) return 'collaboration'
  if (pathname.startsWith('/configuracoes')) return 'settings'
  if (
    pathname.startsWith('/crm') ||
    pathname.startsWith('/contatos') ||
    pathname.startsWith('/contratos') ||
    pathname.startsWith('/fluxo-de-caixa')
  ) {
    return 'crm'
  }
  if (pathname.startsWith('/inventario')) return 'inventory'
  if (pathname.startsWith('/marketing')) return 'marketing'
  if (pathname.startsWith('/sites-e-lojas')) return 'sites'
  return 'crm'
}
