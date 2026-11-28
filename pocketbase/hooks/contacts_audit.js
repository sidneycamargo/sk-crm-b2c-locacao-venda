/**
 * Log de auditoria + soft delete para contatos (e entidades do CRM).
 *
 * Coleção audit_log (migração 0022): tenant, action, entity, record_id,
 * record_label, user_id, user_name, details (json), created (autodate).
 *
 * Toda criação/alteração/exclusão grava em audit_log: quem fez (usuário),
 * o que fez (ação + resumo do registro) e quando (created do log).
 *
 * Exclusão é SEMPRE lógica: DELETE direto em contacts é recusado; a exclusão
 * lógica (deleted=true + quem/quando) passa pela rota
 * /backend/v1/contacts/delete, que valida a senha do próprio usuário logado
 * no backend. A limpeza definitiva (purge físico) é restrita a administrador
 * (role.can_manage_modules ou criador do tenant) e também exige senha:
 * /backend/v1/contacts/purge.
 *
 * IMPORTANTE (plataforma): callbacks rodam em pool de VMs separado — toda a
 * lógica fica INLINE dentro de cada callback (sem funções de topo).
 */

const AUDIT_ENTITIES = ['contacts', 'deals', 'tasks', 'cash_flow_entries']

for (const entity of AUDIT_ENTITIES) {
  onRecordCreateRequest((e) => {
    const auth = e.auth
    const actorId = auth && auth.id ? auth.id : ''
    const actorName = auth ? auth.get('name') || auth.email() || actorId : 'sistema'

    e.next()

    try {
      e.record.set('created_by', actorId)
      e.record.set('updated_by', actorId)
      $app.save(e.record)
    } catch (err) {
      console.log('trail create falhou: ' + err)
    }

    // auditoria: nunca derruba a operação principal
    try {
      let tenantId = ''
      try {
        tenantId = e.record.getString('tenant') || ''
      } catch (_) {}
      if (!tenantId && actorId) {
        try {
          tenantId = auth.getString('tenant') || ''
        } catch (_) {}
      }
      if (tenantId) {
        const summary = {}
        const keys = ['name', 'title', 'description', 'cpf_cnpj', 'email', 'phone', 'amount']
        for (const k of keys) {
          try {
            const v = e.record.get(k)
            if (v !== undefined && v !== null && v !== '') summary[k] = v
          } catch (_) {}
        }
        const col = $app.findCollectionByNameOrId('audit_log')
        const log = new Record(col)
        log.set('tenant', tenantId)
        log.set('action', 'create')
        log.set('entity', e.record.collection().name)
        log.set('record_id', e.record.getString('id') || '')
        try {
          log.set('record_label', e.record.getString('name') || '')
        } catch (_) {
          log.set('record_label', '')
        }
        log.set('user_id', actorId)
        log.set('user_name', actorName)
        log.set('details', summary)
        $app.save(log)
      }
    } catch (err) {
      console.log('audit_log create falhou: ' + err)
    }
  }, entity)

  onRecordUpdateRequest((e) => {
    const auth = e.auth
    const actorId = auth && auth.id ? auth.id : ''
    const actorName = auth ? auth.get('name') || auth.email() || actorId : 'sistema'

    e.next()

    try {
      e.record.set('updated_by', actorId)
      $app.save(e.record)
    } catch (err) {
      console.log('trail update falhou: ' + err)
    }

    try {
      let tenantId = ''
      try {
        tenantId = e.record.getString('tenant') || ''
      } catch (_) {}
      if (!tenantId && actorId) {
        try {
          tenantId = auth.getString('tenant') || ''
        } catch (_) {}
      }
      if (tenantId) {
        const summary = {}
        const keys = ['name', 'title', 'description', 'cpf_cnpj', 'email', 'phone', 'amount']
        for (const k of keys) {
          try {
            const v = e.record.get(k)
            if (v !== undefined && v !== null && v !== '') summary[k] = v
          } catch (_) {}
        }
        const col = $app.findCollectionByNameOrId('audit_log')
        const log = new Record(col)
        log.set('tenant', tenantId)
        log.set('action', 'update')
        log.set('entity', e.record.collection().name)
        log.set('record_id', e.record.getString('id') || '')
        try {
          log.set('record_label', e.record.getString('name') || '')
        } catch (_) {
          log.set('record_label', '')
        }
        log.set('user_id', actorId)
        log.set('user_name', actorName)
        log.set('details', summary)
        $app.save(log)
      }
    } catch (err) {
      console.log('audit_log update falhou: ' + err)
    }
  }, entity)

  onRecordDeleteRequest((e) => {
    const collection = e.record.collection().name

    if (collection === 'contacts') {
      // DELETE direto em contacts é recusado: a exclusão é SEMPRE lógica e
      // passa pela rota /backend/v1/contacts/delete (senha obrigatória).
      throw new BadRequestError(
        'Exclusão direta não permitida: use a exclusão lógica com confirmação de senha.',
      )
    }

    e.next()

    const auth = e.auth
    const actorId = auth && auth.id ? auth.id : ''
    const actorName = auth ? auth.get('name') || auth.email() || actorId : 'sistema'
    try {
      let tenantId = ''
      try {
        tenantId = e.record.getString('tenant') || ''
      } catch (_) {}
      if (!tenantId && actorId) {
        try {
          tenantId = auth.getString('tenant') || ''
        } catch (_) {}
      }
      if (tenantId) {
        const summary = {}
        const keys = ['name', 'title', 'description', 'cpf_cnpj', 'email', 'phone', 'amount']
        for (const k of keys) {
          try {
            const v = e.record.get(k)
            if (v !== undefined && v !== null && v !== '') summary[k] = v
          } catch (_) {}
        }
        const col = $app.findCollectionByNameOrId('audit_log')
        const log = new Record(col)
        log.set('tenant', tenantId)
        log.set('action', 'delete')
        log.set('entity', collection)
        log.set('record_id', e.record.getString('id') || '')
        try {
          log.set('record_label', e.record.getString('name') || '')
        } catch (_) {
          log.set('record_label', '')
        }
        log.set('user_id', actorId)
        log.set('user_name', actorName)
        log.set('details', summary)
        $app.save(log)
      }
    } catch (err) {
      console.log('audit_log delete falhou: ' + err)
    }
  }, entity)
}

/** Confirmação por senha + soft delete (exclusão lógica) do contato. */
routerAdd('POST', '/backend/v1/contacts/delete', (e) => {
  const auth = e.auth
  if (!auth || !auth.id) {
    throw new UnauthorizedError('Faça login para excluir registros.')
  }
  const body = e.requestInfo().body || {}
  const password = body.password || ''
  const contactId = (body.contactId || '').trim()

  // 1) senha correta do próprio usuário autenticado (validada no backend)
  if (!password || !auth.validatePassword(password)) {
    throw new BadRequestError('Senha incorreta', {
      password: new ValidationError('validation_invalid', 'Senha incorreta.'),
    })
  }

  // 2) o contato precisa existir, ser do tenant do usuário e estar ativo
  let contact
  try {
    contact = $app.findRecordById('contacts', contactId)
  } catch (_) {
    throw new NotFoundError('Contato não encontrado.')
  }
  const tenantId = contact.getString('tenant') || ''
  if (!tenantId || tenantId !== (auth.getString('tenant') || '')) {
    throw new ForbiddenError('Registro de outro tenant.')
  }
  if (contact.getBool('deleted')) {
    throw new BadRequestError('Registro já excluído', {
      contactId: new ValidationError('validation_already_deleted', 'Este contato já foi excluído.'),
    })
  }

  contact.set('deleted', true)
  contact.set('deleted_at', new Date().toISOString())
  contact.set('deleted_by', auth.id)
  contact.set('updated_by', auth.id)
  $app.save(contact)

  try {
    const col = $app.findCollectionByNameOrId('audit_log')
    const log = new Record(col)
    log.set('tenant', tenantId)
    log.set('action', 'delete')
    log.set('entity', 'contacts')
    log.set('record_id', contactId)
    log.set('record_label', contact.getString('name') || '')
    log.set('user_id', auth.id)
    log.set('user_name', auth.get('name') || auth.email() || '')
    log.set('details', { soft: true })
    $app.save(log)
  } catch (err) {
    console.log('audit_log softdelete falhou: ' + err)
  }

  return e.json(200, { ok: true, softDeleted: contactId })
})

/** Limpeza definitiva (purge físico), restrita a administrador com senha. */
routerAdd('POST', '/backend/v1/contacts/purge', (e) => {
  const auth = e.auth
  if (!auth || !auth.id) {
    throw new UnauthorizedError('Faça login para limpar registros.')
  }
  const body = e.requestInfo().body || {}
  const password = body.password || ''
  const contactId = (body.contactId || '').trim()

  // 1) senha correta do próprio administrador autenticado
  if (!password || !auth.validatePassword(password)) {
    throw new BadRequestError('Senha incorreta', {
      password: new ValidationError('validation_invalid', 'Senha incorreta.'),
    })
  }

  // 2) papel de administrador dentro do tenant (role.can_manage_modules ou
  //    criador/dono do tenant)
  let isAdmin = false
  try {
    const roleId = auth.getString('role') || ''
    if (roleId) {
      const role = $app.findRecordById('roles', roleId)
      if (role.getBool('can_manage_modules')) isAdmin = true
    }
  } catch (_) {}
  if (!isAdmin) {
    try {
      const tenant = $app.findRecordById('tenants', auth.getString('tenant') || '')
      if (tenant.getString('owner') === auth.id) isAdmin = true
    } catch (_) {}
  }
  if (!isAdmin) {
    throw new ForbiddenError('Somente administradores podem limpar registros.')
  }

  // 3) purge: o contato precisa estar excluído logicamente antes
  let contact
  try {
    contact = $app.findRecordById('contacts', contactId)
  } catch (_) {
    throw new NotFoundError('Contato não encontrado.')
  }
  if (!contact.getBool('deleted')) {
    throw new BadRequestError('Registro ativo', {
      contactId: new ValidationError(
        'validation_not_deleted',
        'Este contato não está excluído (soft delete). Exclua-o primeiro.',
      ),
    })
  }

  const name = contact.getString('name') || contactId
  const purgeTenantId = contact.getString('tenant') || ''
  $app.delete(contact)

  try {
    const col = $app.findCollectionByNameOrId('audit_log')
    const log = new Record(col)
    log.set('tenant', purgeTenantId)
    log.set('action', 'purge')
    log.set('entity', 'contacts')
    log.set('record_id', contactId)
    log.set('record_label', name)
    log.set('user_id', auth.id)
    log.set('user_name', auth.get('name') || auth.email() || '')
    log.set('details', { name: name, purged: true })
    $app.save(log)
  } catch (_) {}

  return e.json(200, { ok: true, purged: contactId })
})
