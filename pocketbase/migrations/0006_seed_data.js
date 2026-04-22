migrate(
  (app) => {
    const tenants = app.findCollectionByNameOrId('tenants')
    let tenantRecord
    try {
      tenantRecord = app.findFirstRecordByData('tenants', 'slug', 'default-tenant')
    } catch (_) {
      tenantRecord = new Record(tenants)
      tenantRecord.set('name', 'Bitrix Corp')
      tenantRecord.set('slug', 'default-tenant')
      tenantRecord.set('active', true)
      app.save(tenantRecord)
    }

    const roles = app.findCollectionByNameOrId('roles')
    let adminRole
    try {
      adminRole = app.findFirstRecordByData('roles', 'name', 'Super Admin')
    } catch (_) {
      adminRole = new Record(roles)
      adminRole.set('name', 'Super Admin')
      adminRole.set('tenant', tenantRecord.id)
      adminRole.set('permissions', { can_manage: true })
      app.save(adminRole)
    }

    let agentRole
    try {
      agentRole = app.findFirstRecordByData('roles', 'name', 'Agent')
    } catch (_) {
      agentRole = new Record(roles)
      agentRole.set('name', 'Agent')
      agentRole.set('tenant', tenantRecord.id)
      agentRole.set('permissions', { can_manage: false })
      app.save(agentRole)
    }

    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    try {
      app.findAuthRecordByEmail('_pb_users_auth_', 'sidneycamargo@gmail.com')
    } catch (_) {
      const userRecord = new Record(users)
      userRecord.setEmail('sidneycamargo@gmail.com')
      userRecord.setPassword('Skip@Pass')
      userRecord.setVerified(true)
      userRecord.set('name', 'Admin')
      userRecord.set('tenant', tenantRecord.id)
      userRecord.set('role', adminRole.id)
      app.save(userRecord)
    }

    const contacts = app.findCollectionByNameOrId('contacts')
    let c1
    try {
      c1 = app.findFirstRecordByData('contacts', 'email', 'marcos.silva@email.com')
    } catch (_) {
      c1 = new Record(contacts)
      c1.set('tenant', tenantRecord.id)
      c1.set('name', 'Marcos Silva')
      c1.set('email', 'marcos.silva@email.com')
      c1.set('phone', '5511999991234')
      c1.set('type', 'Cliente')
      c1.set('source', 'WhatsApp')
      app.save(c1)
    }

    let c2
    try {
      c2 = app.findFirstRecordByData('contacts', 'email', 'ana.paula@email.com')
    } catch (_) {
      c2 = new Record(contacts)
      c2.set('tenant', tenantRecord.id)
      c2.set('name', 'Ana Paula Santos')
      c2.set('email', 'ana.paula@email.com')
      c2.set('phone', '5511988885678')
      c2.set('type', 'Lead')
      c2.set('source', 'Instagram')
      app.save(c2)
    }

    const messages = app.findCollectionByNameOrId('messages')
    try {
      app.findFirstRecordByData('messages', 'content', 'Gostaria de visitar o imóvel amanhã')
    } catch (_) {
      const m1 = new Record(messages)
      m1.set('tenant', tenantRecord.id)
      m1.set('contact', c1.id)
      m1.set('content', 'Gostaria de visitar o imóvel amanhã')
      m1.set('platform', 'whatsapp')
      m1.set('direction', 'inbound')
      app.save(m1)

      const m2 = new Record(messages)
      m2.set('tenant', tenantRecord.id)
      m2.set('contact', c1.id)
      m2.set('content', 'Olá Marcos! Tudo bem? Claro, podemos agendar para as 14h.')
      m2.set('platform', 'whatsapp')
      m2.set('direction', 'outbound')
      app.save(m2)
    }
  },
  (app) => {
    // down omitted
  },
)
