routerAdd('GET', '/backend/v1/webhook/whatsapp', (e) => {
  const mode = e.request.url.query().get('hub.mode')
  const token = e.request.url.query().get('hub.verify_token')
  const challenge = e.request.url.query().get('hub.challenge')
  const verifyToken = $secrets.get('WHATSAPP_VERIFY_TOKEN') || 'my_secret_token'

  if (mode === 'subscribe' && token === verifyToken) {
    return e.string(200, challenge)
  }
  return e.string(403, 'Forbidden')
})

routerAdd('POST', '/backend/v1/webhook/whatsapp', (e) => {
  const body = e.requestInfo().body

  if (body.object === 'whatsapp_business_account') {
    body.entry?.forEach((entry) => {
      entry.changes?.forEach((change) => {
        const value = change.value
        if (value && value.messages && value.messages.length > 0) {
          value.messages.forEach((msg) => {
            const phone = msg.from
            const text = msg.text?.body
            if (phone && text) {
              let contact
              try {
                contact = $app.findFirstRecordByData('contacts', 'phone', phone)
              } catch (_) {
                const tenant = $app.findFirstRecordByData('tenants', 'slug', 'default-tenant')
                const contactsCol = $app.findCollectionByNameOrId('contacts')
                contact = new Record(contactsCol)
                contact.set('tenant', tenant.id)
                contact.set('name', 'WhatsApp Lead (' + phone + ')')
                contact.set('phone', phone)
                contact.set('type', 'Lead')
                contact.set('source', 'WhatsApp')
                $app.save(contact)
              }

              const messagesCol = $app.findCollectionByNameOrId('messages')
              const message = new Record(messagesCol)
              message.set('tenant', contact.get('tenant'))
              message.set('contact', contact.id)
              message.set('content', text)
              message.set('platform', 'whatsapp')
              message.set('direction', 'inbound')
              $app.save(message)
            }
          })
        }
      })
    })
  }

  return e.string(200, 'EVENT_RECEIVED')
})
