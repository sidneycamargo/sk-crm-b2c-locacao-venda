import { Link } from 'react-router-dom'
import { Plus, Search, Filter, MoreHorizontal, Mail, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'

const contacts = [
  {
    id: 1,
    name: 'Marcos Silva',
    email: 'marcos.silva@email.com',
    phone: '(11) 99999-1234',
    type: 'Cliente',
    source: 'Facebook',
  },
  {
    id: 2,
    name: 'Ana Paula Santos',
    email: 'ana.paula@email.com',
    phone: '(11) 98888-5678',
    type: 'Lead',
    source: 'WhatsApp',
  },
  {
    id: 3,
    name: 'Tech Solutions LTDA',
    email: 'contato@techsol.com',
    phone: '(11) 3333-0000',
    type: 'Cliente',
    source: 'Indicação',
  },
  {
    id: 4,
    name: 'Roberto Carlos',
    email: 'roberto@email.com',
    phone: '(21) 97777-4321',
    type: 'Lead',
    source: 'Instagram',
  },
  {
    id: 5,
    name: 'Logística SP',
    email: 'vendas@logsp.com.br',
    phone: '(11) 4444-1111',
    type: 'Parceiro',
    source: 'Site',
  },
]

export default function Contacts() {
  return (
    <div className="space-y-4 animate-fade-in bg-card p-4 sm:p-6 rounded-xl border shadow-sm min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contatos</h1>
          <p className="text-sm text-muted-foreground">
            Gerencie seus clientes, leads e parceiros.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon">
            <Filter className="h-4 w-4" />
          </Button>
          <Button asChild>
            <Link to="/contatos/novo">
              <Plus className="h-4 w-4 mr-2" /> Novo Contato
            </Link>
          </Button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar contatos..." className="pl-9" />
      </div>

      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Contato</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contacts.map((contact) => (
              <TableRow key={contact.id} className="hover:bg-muted/50 cursor-pointer">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage
                        src={`https://img.usecurling.com/ppl/thumbnail?seed=${contact.id}`}
                      />
                      <AvatarFallback>{contact.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium">{contact.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {contact.phone}
                    </span>
                    <span className="flex items-center gap-1">
                      <Mail className="h-3 w-3" /> {contact.email}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={contact.type === 'Cliente' ? 'default' : 'secondary'}
                    className="font-normal"
                  >
                    {contact.type}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">{contact.source}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
