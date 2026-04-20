import { useState } from 'react'
import { Send, Paperclip, Smile, MoreVertical, Search, CheckCircle2 } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

const conversations = [
  {
    id: 1,
    name: 'Marcos Silva',
    platform: 'WhatsApp',
    msg: 'Gostaria de visitar o imóvel amanhã',
    time: '10:42',
    unread: 2,
    avatar: 1,
  },
  {
    id: 2,
    name: 'Ana Paula',
    platform: 'Instagram',
    msg: 'Qual o valor do condomínio?',
    time: '09:15',
    unread: 0,
    avatar: 2,
  },
  {
    id: 3,
    name: 'Roberto Carlos',
    platform: 'Facebook',
    msg: 'A proposta foi aceita?',
    time: 'Ontem',
    unread: 0,
    avatar: 3,
  },
]

export default function Chat() {
  const [activeId, setActiveId] = useState(1)

  return (
    <div className="flex h-[calc(100vh-6rem)] bg-card border shadow-sm rounded-xl overflow-hidden animate-fade-in">
      {/* Sidebar */}
      <div className="w-80 border-r flex flex-col bg-slate-50/30">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-lg mb-4">Chat Unificado</h2>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar conversas..." className="pl-9 bg-white" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => setActiveId(conv.id)}
              className={`p-4 border-b flex gap-3 cursor-pointer transition-colors ${activeId === conv.id ? 'bg-white border-l-4 border-l-primary' : 'hover:bg-slate-100 border-l-4 border-l-transparent'}`}
            >
              <Avatar>
                <AvatarImage src={`https://img.usecurling.com/ppl/thumbnail?seed=${conv.avatar}`} />
                <AvatarFallback>{conv.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 overflow-hidden">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-sm truncate">{conv.name}</span>
                  <span className="text-[10px] text-muted-foreground">{conv.time}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground truncate pr-2">{conv.msg}</span>
                  {conv.unread > 0 && (
                    <Badge className="h-5 w-5 rounded-full p-0 flex items-center justify-center shrink-0">
                      {conv.unread}
                    </Badge>
                  )}
                </div>
                <div className="text-[10px] font-medium text-primary mt-1">{conv.platform}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white">
        <div className="h-16 border-b flex items-center justify-between px-6 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={`https://img.usecurling.com/ppl/thumbnail?seed=${activeId}`} />
              <AvatarFallback>M</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold text-sm">Marcos Silva</h3>
              <p className="text-xs text-green-600 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 block"></span> Online via
                WhatsApp
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="text-xs">
              Vincular ao CRM
            </Button>
            <Button variant="ghost" size="icon">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto bg-slate-50/50 flex flex-col gap-4 custom-scrollbar">
          <div className="flex justify-center">
            <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-1 rounded-full">
              Hoje
            </span>
          </div>

          <div className="flex gap-3 max-w-[80%]">
            <Avatar className="h-8 w-8 mt-auto">
              <AvatarImage src={`https://img.usecurling.com/ppl/thumbnail?seed=${activeId}`} />
            </Avatar>
            <div className="bg-white border p-3 rounded-2xl rounded-bl-sm shadow-sm">
              <p className="text-sm">Olá, vi o anúncio do apartamento em Pinheiros.</p>
              <span className="text-[10px] text-muted-foreground mt-1 block text-right">10:40</span>
            </div>
          </div>

          <div className="flex gap-3 max-w-[80%]">
            <Avatar className="h-8 w-8 mt-auto">
              <AvatarImage src={`https://img.usecurling.com/ppl/thumbnail?seed=${activeId}`} />
            </Avatar>
            <div className="bg-white border p-3 rounded-2xl rounded-bl-sm shadow-sm">
              <p className="text-sm">
                Gostaria de visitar o imóvel amanhã na parte da tarde, é possível?
              </p>
              <span className="text-[10px] text-muted-foreground mt-1 block text-right">10:42</span>
            </div>
          </div>

          <div className="flex gap-3 max-w-[80%] ml-auto justify-end">
            <div className="bg-primary text-primary-foreground p-3 rounded-2xl rounded-br-sm shadow-sm">
              <p className="text-sm">Olá Marcos! Tudo bem? Claro, podemos agendar para as 14h.</p>
              <div className="flex justify-end items-center gap-1 mt-1">
                <span className="text-[10px] text-primary-foreground/70">10:45</span>
                <CheckCircle2 className="h-3 w-3 text-primary-foreground/70" />
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t bg-white">
          <div className="flex items-center gap-2 bg-slate-100 p-2 rounded-full border">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full text-slate-500 hover:text-slate-700 shrink-0"
            >
              <Paperclip className="h-5 w-5" />
            </Button>
            <Input
              className="border-none bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none px-0"
              placeholder="Digite sua mensagem..."
            />
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full text-slate-500 hover:text-slate-700 shrink-0"
            >
              <Smile className="h-5 w-5" />
            </Button>
            <Button size="icon" className="rounded-full shrink-0">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
