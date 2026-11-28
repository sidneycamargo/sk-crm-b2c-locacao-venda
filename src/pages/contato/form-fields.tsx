import { type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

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
import { Trash2 } from 'lucide-react'

import { cn } from '@/lib/utils'

/**
 * Blocos de campo reutilizáveis do cadastro de contato.
 * Mantêm o mesmo padrão visual (rótulo uppercase, ícone à esquerda,
 * anel de foco com a cor de destaque do tema) e sinalizam erro
 * com borda destrutiva + texto abaixo do campo.
 */

const inputBase =
  'h-10 pl-9 border-input bg-background/70 text-foreground shadow-none transition-colors placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/30'

export function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="alert" className="text-xs font-medium text-destructive">
      {message}
    </p>
  )
}

export function FieldShell({
  label,
  htmlFor,
  required,
  icon: Icon,
  error,
  children,
  className,
}: {
  label: string
  htmlFor: string
  required?: boolean
  icon?: LucideIcon
  error?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label
        htmlFor={htmlFor}
        className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
      >
        {label}
        {required && (
          <span aria-hidden className="ml-0.5 text-destructive">
            *
          </span>
        )}
      </Label>
      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70"
          />
        )}
        {children}
      </div>
      <FieldError message={error} />
    </div>
  )
}

interface TextFieldProps {
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  error?: string
  required?: boolean
  icon?: LucideIcon
  placeholder?: string
  type?: string
  inputMode?: 'numeric' | 'decimal' | 'tel' | 'text' | 'email' | 'url'
  autoComplete?: string
  className?: string
  inputClassName?: string
  hint?: string
  /** ref direto ao <input> (usado para devolver o foco ao campo CPF) */
  inputRef?: React.Ref<HTMLInputElement>
}

export function TextField({
  label,
  name,
  value,
  onChange,
  onBlur,
  error,
  required,
  icon,
  placeholder,
  type = 'text',
  inputMode,
  autoComplete = 'off',
  className,
  inputClassName,
  hint,
  inputRef,
}: TextFieldProps) {
  const inputId = `contato-${name}`
  return (
    <FieldShell
      label={label}
      htmlFor={inputId}
      required={required}
      icon={icon}
      error={error}
      className={className}
    >
      <Input
        ref={inputRef}
        id={inputId}
        name={name}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        value={value}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint ? `${inputId}-hint` : undefined}
        onBlur={onBlur}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputBase, inputClassName)}
      />
      {hint && (
        <p id={`${inputId}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </FieldShell>
  )
}

export function SelectField({
  label,
  name,
  value,
  onChange,
  onBlur,
  options,
  error,
  required,
  icon,
  placeholder = 'Selecione',
  className,
  selectRef,
}: {
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  options: readonly string[]
  error?: string
  required?: boolean
  icon?: LucideIcon
  placeholder?: string
  className?: string
  selectRef?: React.Ref<HTMLButtonElement>
}) {
  const inputId = `contato-${name}`
  return (
    <FieldShell
      label={label}
      htmlFor={inputId}
      required={required}
      icon={icon}
      error={error}
      className={className}
    >
      <Select name={name} value={value} onValueChange={onChange}>
        <SelectTrigger
          ref={selectRef}
          id={inputId}
          aria-invalid={error ? true : undefined}
          onBlur={onBlur}
          className={cn(inputBase, 'w-full justify-between pr-3 [&>svg]:opacity-60')}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt} value={opt}>
              {opt}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldShell>
  )
}

/** Cartão de seção (Cliente, Endereço, Vendas…) com cabeçalho e conteúdo. */
export function FormSection({
  title,
  description,
  icon: Icon,
  action,
  children,
}: {
  title: string
  description?: string
  icon: LucideIcon
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border bg-card shadow-sm motion-reduce:animate-none animate-fade-in">
      <header className="flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon aria-hidden className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-foreground">{title}</h2>
            {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
          </div>
        </div>
        {action}
      </header>
      <div className="px-4 py-4 sm:px-5 sm:py-5">{children}</div>
    </section>
  )
}

/** Mensagem quando a lista dinâmica está vazia. */
export function EmptyHint({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-dashed bg-muted/20 px-4 py-6 text-sm text-muted-foreground">
      <Icon aria-hidden className="h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  )
}

/** Linha dinâmica (telefone, e-mail, venda) com botão de remover. */
export function EntryRow({
  children,
  onRemove,
  removeLabel,
  canRemove = true,
}: {
  children: ReactNode
  onRemove: () => void
  removeLabel: string
  canRemove?: boolean
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3 sm:flex-row sm:items-center">
      {children}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        aria-label={removeLabel}
        disabled={!canRemove}
        onClick={onRemove}
      >
        <Trash2 aria-hidden className="h-4 w-4" />
      </Button>
    </div>
  )
}
