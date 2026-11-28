import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { TopbarItem } from '@/lib/navigation'

/** Visual do item de menu da topbar (pill quando ativo). */
export function triggerClass(active: boolean) {
  return `flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors motion-reduce:transition-none outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring ${
    active
      ? 'bg-white/95 text-[#1B0F44] shadow-sm hover:bg-white'
      : 'text-sidebar-foreground/90 hover:bg-sidebar-accent hover:text-sidebar-foreground'
  }`
}

/** Item que não coube na barra: vira link direto, ou submenu com seus sub-itens. */
function OverflowEntry({ item }: { item: TopbarItem }) {
  if (!item.children || item.children.length === 0) {
    return (
      <DropdownMenuItem asChild>
        <Link to={item.to}>{item.label}</Link>
      </DropdownMenuItem>
    )
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>{item.label}</DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-56">
        {item.children.map((child) => (
          <DropdownMenuItem key={child.label + child.to} asChild>
            <Link to={child.to}>{child.label}</Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

/**
 * Item "Mais" da topbar. Mostra, primeiro, os itens da seção que não couberam
 * na barra (overflow), separados dos sub-itens próprios do "Mais".
 */
export function TopbarMoreDropdown({
  host,
  overflow,
  active,
}: {
  host: TopbarItem
  overflow: TopbarItem[]
  active: boolean
}) {
  const hostChildren = host.children ?? []
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-haspopup="menu" className={triggerClass(active)}>
          {host.label}
          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {overflow.map((item) => (
          <OverflowEntry key={item.label + item.to} item={item} />
        ))}
        {overflow.length > 0 && hostChildren.length > 0 && <DropdownMenuSeparator />}
        {hostChildren.map((child) => (
          <DropdownMenuItem key={child.label + child.to} asChild>
            <Link to={child.to}>{child.label}</Link>
          </DropdownMenuItem>
        ))}
        {overflow.length === 0 && hostChildren.length === 0 && (
          <DropdownMenuItem disabled>Sem sub-itens</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
