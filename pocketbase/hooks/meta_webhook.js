routerAdd('GET', '/backend/v1/webhook/meta', (e) => {
  const mode = e.request.url.query().get('hub.mode')
  const token = e.request.url.query().get('hub.verify_token')
  const challenge = e.request.url.query().get('hub.challenge')
  const verifyToken = $secrets.get('META_VERIFY_TOKEN') || 'my_secret_token'

  if (mode === 'subscribe' && token === verifyToken) {
    return e.string(200, challenge)
  }
  return e.string(403, 'Forbidden')
})

routerAdd('POST', '/backend/v1/webhook/meta', (e) => {
  const body = e.requestInfo().body

  if (body.object === 'page' || body.object === 'instagram') {
    body.entry?.forEach((entry) => {
      entry.messaging?.forEach((msgEvent) => {
        const senderId = msgEvent.sender?.id
        const text = msgEvent.message?.text
        if (senderId && text) {
          let contact
          try {
            contact = $app.findFirstRecordByData('contacts', 'phone', senderId)
          } catch (_) {
            const tenant = $app.findFirstRecordByData('tenants', 'slug', 'default-tenant')
            const contactsCol = $app.findCollectionByNameOrId('contacts')
            contact = new Record(contactsCol)
            contact.set('tenant', tenant.id)
            contact.set('name', 'Meta Lead (' + senderId + ')')
            contact.set('phone', senderId)
            contact.set('type', 'Lead')
            const source = body.object === 'instagram' ? 'Instagram' : 'Facebook'
            contact.set('source', source)
            $app.save(contact)
          }

          const messagesCol = $app.findCollectionByNameOrId('messages')
          const message = new Record(messagesCol)
          message.set('tenant', contact.get('tenant'))
          message.set('contact', contact.id)
          message.set('content', text)
          const platform = body.object === 'instagram' ? 'instagram' : 'facebook'
          message.set('platform', platform)
          message.set('direction', 'inbound')
          $app.save(message)
        }
      })
    })
  }

  return e.string(200, 'EVENT_RECEIVED')
})
