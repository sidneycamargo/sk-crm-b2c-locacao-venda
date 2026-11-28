import { useEffect, useState } from 'react'
import { Send, Paperclip, Smile, MoreVertical, Search, CheckCircle2 } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { getDataProvider } from '@/lib/data'
import { useRealtime } from '@/hooks/use-realtime'
import { useAuth } from '@/hooks/use-auth'

interface Message {
  id: string
  content: string
  platform: string
  direction: string
  created: string
  contact: string
}

interface Contact {
  id: string
  name: string
  phone: string
  platform: string
  lastMessage: string
  lastMessageTime: string
  unread: number
}

export default function Chat() {
  const { user } = useAuth()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [activeContactId, setActiveContactId] = useState<string | null>(null)
  const [inputText, setInputText] = useState('')

  const loadData = async () => {
    if (!user) return
    try {
      const provider = getDataProvider()
      const contactsRes = await provider.listContacts({ page: 1, perPage: 50, sort: '-updated' })
      const msgsRes = await provider.listMessages({ page: 1, perPage: 200, sort: 'created' })

      const mappedContacts = contactsRes.items.map((c) => {
        const contactMsgs = msgsRes.items.filter((m) => m.contact === c.id)
        const lastMsg = contactMsgs.length > 0 ? contactMsgs[contactMsgs.length - 1] : null
        const dateObj = lastMsg?.created ? new Date(lastMsg.created) : null

        return {
          id: c.id,
          name: c.name,
          phone: c.phone,
          platform: lastMsg?.platform || c.source || 'Unknown',
          lastMessage: lastMsg?.content || '',
          lastMessageTime: dateObj
            ? `${dateObj.getHours()}:${String(dateObj.getMinutes()).padStart(2, '0')}`
            : '',
          unread: 0,
        }
      })

      setContacts(mappedContacts)
      setMessages(msgsRes.items as unknown as Message[])

      if (mappedContacts.length > 0 && !activeContactId) {
        setActiveContactId(mappedContacts[0].id)
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [user])

  useRealtime('messages', () => {
    loadData()
  })
  useRealtime('contacts', () => {
    loadData()
  })

  const handleSend = async () => {
    if (!inputText.trim() || !activeContactId || !user?.tenant) return
    try {
      const contact = contacts.find((c) => c.id === activeContactId)
      let platform = 'whatsapp'
      if (contact?.platform?.toLowerCase() === 'facebook') platform = 'facebook'
      if (contact?.platform?.toLowerCase() === 'instagram') platform = 'instagram'

      await getDataProvider().createMessage({
        tenant: user.tenant,
        contact: activeContactId,
        content: inputText,
        platform,
        direction: 'outbound',
      } as any)
      setInputText('')
    } catch (e) {
      console.error(e)
    }
  }

  const activeContact = contacts.find((c) => c.id === activeContactId)
  const activeMessages = messages.filter((m) => m.contact === activeContactId)

  return (
    <div className="flex h-[calc(100vh-6rem)] bg-card border shadow-sm rounded-xl overflow-hidden animate-fade-in">
      <div className="w-80 border-r flex flex-col bg-slate-50/30">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-lg mb-4">Chat Unificado</h2>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar conversas..." className="pl-9 bg-white" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {contacts.map((conv) => (
            <div
              key={conv.id}
              onClick={() => setActiveContactId(conv.id)}
              className={`p-4 border-b flex gap-3 cursor-pointer transition-colors ${activeContactId === conv.id ? 'bg-white border-l-4 border-l-primary' : 'hover:bg-slate-100 border-l-4 border-l-transparent'}`}
            >
              <Avatar>
                <AvatarImage src={`https://img.usecurling.com/ppl/thumbnail?seed=${conv.id}`} />
                <AvatarFallback>{conv.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 overflow-hidden">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-sm truncate">{conv.name}</span>
                  <span className="text-[10px] text-muted-foreground">{conv.lastMessageTime}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground truncate pr-2">
                    {conv.lastMessage}
                  </span>
                  {conv.unread > 0 && (
                    <Badge className="h-5 w-5 rounded-full p-0 flex items-center justify-center shrink-0">
                      {conv.unread}
                    </Badge>
                  )}
                </div>
                <div className="text-[10px] font-medium text-primary mt-1 uppercase">
                  {conv.platform}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {activeContact ? (
        <div className="flex-1 flex flex-col bg-white">
          <div className="h-16 border-b flex items-center justify-between px-6 bg-slate-50/50">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarImage
                  src={`https://img.usecurling.com/ppl/thumbnail?seed=${activeContact.id}`}
                />
                <AvatarFallback>{activeContact.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold text-sm">{activeContact.name}</h3>
                <p className="text-xs text-green-600 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 block"></span> Online via{' '}
                  {activeContact.platform}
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
            {activeMessages.map((msg) => {
              const isOutbound = msg.direction === 'outbound'
              const time = new Date(msg.created)
              const timeStr = `${time.getHours()}:${String(time.getMinutes()).padStart(2, '0')}`

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-[80%] ${isOutbound ? 'ml-auto justify-end' : ''}`}
                >
                  {!isOutbound && (
                    <Avatar className="h-8 w-8 mt-auto">
                      <AvatarImage
                        src={`https://img.usecurling.com/ppl/thumbnail?seed=${activeContact.id}`}
                      />
                    </Avatar>
                  )}
                  <div
                    className={`${isOutbound ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-white border rounded-bl-sm'} p-3 rounded-2xl shadow-sm`}
                  >
                    <p className="text-sm">{msg.content}</p>
                    <div
                      className={`flex items-center gap-1 mt-1 ${isOutbound ? 'justify-end' : 'justify-end'}`}
                    >
                      <span
                        className={`text-[10px] ${isOutbound ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}
                      >
                        {timeStr}
                      </span>
                      {isOutbound && (
                        <CheckCircle2 className="h-3 w-3 text-primary-foreground/70" />
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="p-4 border-t bg-white">
            <div className="flex items-center gap-2 bg-slate-100 p-2 rounded-full border">
              <Button variant="ghost" size="icon" className="rounded-full text-slate-500 shrink-0">
                <Paperclip className="h-5 w-5" />
              </Button>
              <Input
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                className="border-none bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none px-0"
                placeholder="Digite sua mensagem..."
              />
              <Button variant="ghost" size="icon" className="rounded-full text-slate-500 shrink-0">
                <Smile className="h-5 w-5" />
              </Button>
              <Button onClick={handleSend} size="icon" className="rounded-full shrink-0">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-slate-50">
          <p className="text-muted-foreground">Selecione uma conversa</p>
        </div>
      )}
    </div>
  )
}
