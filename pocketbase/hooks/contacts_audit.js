/**
 * Log de auditoria + soft delete para contatos (e entidades do CRM em geral).
 *
 * Toda criação/alteração/exclusão grava em audit_log: quem fez (usuário,
 * nome, e-mail), o que fez (ação + resumo do registro) e quando (created).
 *
 * Exclusão é SEMPRE lógica: o hook de delete do contacts intercepta a chamada
 * e marca o registro (deleted=true + quem/quando), nunca removendo a linha.
 * A limpeza definitiva (purge físico) é restrita ao administrador via
 * /backend/v1/contacts/purge (regra: role com can_manage_modules=true), que
 * exige a senha do próprio administrador para executar.
 */

const AUDIT_ENTITIES = ['contacts', 'deals', 'tasks', 'cash_flow_entries']

function actorFrom(e) {
  const auth = e.auth
  if (!auth || !auth.id) {
    return { id: '', name: 'sistema', email: '' }
  }
  return {
    id: auth.id,
    name: auth.get('name') || auth.email() || auth.id,
    email: auth.email() || '',
  }
}

function audit(e, action, record, detail) {
  try {
    const actor = actorFrom(e)
    const collection = record.collection().name
    let tenantId = ''
    try {
      tenantId = record.getString('tenant') || ''
    } catch (_) {
      tenantId = ''
    }
    if (!tenantId && e.auth && e.auth.id) {
      try {
        tenantId = e.auth.getString('tenant') || ''
      } catch (_) {}
    }
    if (!tenantId) return // sem tenant não há isolamento — não grava

    const col = $app.findCollectionByNameOrId('audit_log')
    const log = new Record(col)
    log.set('tenant', tenantId)
    log.set('action', action)
    log.set('entity', collection)
    log.set('record_id', record.getString('id') || '')
    log.set('user_id', actor.id)
    log.set('user_name', actor.name)
    log.set('user_email', actor.email)
    log.set('detail', detail || {})
    $app.save(log)
  } catch (err) {
    // auditoria nunca deve derrubar a operação principal
    console.log('audit_log falhou: ' + err)
  }
}

/** Resumo legível do registro para o campo detail. */
function summary(record) {
  const keys = ['name', 'title', 'description', 'cpf_cnpj', 'email', 'phone', 'amount']
  const out = {}
  for (const k of keys) {
    try {
      const v = record.get(k)
      if (v !== undefined && v !== null && v !== '') out[k] = v
    } catch (_) {}
  }
  return out
}

for (const entity of AUDIT_ENTITIES) {
  onRecordCreateRequest((e) => {
    const actor = actorFrom(e)
    e.next()
    try {
      e.record.set('created_by', actor.id)
      e.record.set('created_by_name', actor.name)
      e.record.set('created_by_email', actor.email)
      e.record.set('updated_by', actor.id)
      e.record.set('updated_by_name', actor.name)
      $app.save(e.record)
    } catch (err) {
      console.log('trail create falhou: ' + err)
    }
    audit(e, 'create', e.record, summary(e.record))
  }, entity)

  onRecordUpdateRequest((e) => {
    const actor = actorFrom(e)
    e.next()
    try {
      e.record.set('updated_by', actor.id)
      e.record.set('updated_by_name', actor.name)
      e.record.set('updated_by_email', actor.email)
      $app.save(e.record)
    } catch (err) {
      console.log('trail update falhou: ' + err)
    }
    audit(e, 'update', e.record, summary(e.record))
  }, entity)

  onRecordDeleteRequest((e) => {
    const collection = e.record.collection().name
    const actor = actorFrom(e)

    if (collection === 'contacts') {
      // SOFT DELETE: o request de delete vira um update lógico — a linha
      // permanece no banco com quem/quando excluíram; nada é removido.
      e.record.set('deleted', true)
      e.record.set('deleted_at', new Date().toISOString())
      e.record.set('deleted_by', actor.id)
      e.record.set('deleted_by_name', actor.name)
      e.record.set('deleted_by_email', actor.email)
      e.record.set('updated_by', actor.id)
      e.record.set('updated_by_name', actor.name)
      $app.save(e.record)
      audit(e, 'delete', e.record, { ...summary(e.record), _soft: true })
      return e.json(200, { ok: true, softDeleted: e.record.id })
    }

    e.next()
    audit(e, 'delete', e.record, summary(e.record))
  }, entity)
}

/** Confirmação por senha + purge físico, restrito ao administrador do tenant. */
routerAdd('POST', '/backend/v1/contacts/purge', (e) => {
  const auth = e.auth
  if (!auth || !auth.id) {
    throw new UnauthorizedError('Faça login para limpar registros.')
  }
  const body = e.requestInfo().body || {}
  const password = body.password || ''
  const contactId = (body.contactId || '').trim()

  // 1) senha correta do próprio usuário autenticado
  if (!password || !auth.validatePassword(password)) {
    throw new BadRequestError('Senha incorreta', {
      password: new ValidationError('validation_invalid', 'Senha incorreta.'),
    })
  }

  // 2) papel de administrador dentro do tenant (via coleção roles)
  let isAdmin = false
  try {
    const roleId = auth.getString('role') || ''
    if (roleId) {
      const role = $app.findRecordById('roles', roleId)
      isAdmin = role.getBool('can_manage_modules')
    }
  } catch (_) {
    isAdmin = false
  }
  // fallback: o criador do tenant (dono da conta) também pode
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
  $app.delete(contact)
  try {
    const col = $app.findCollectionByNameOrId('audit_log')
    const log = new Record(col)
    log.set('tenant', contact.getString('tenant') || '')
    log.set('action', 'purge')
    log.set('entity', 'contacts')
    log.set('record_id', contactId)
    log.set('user_id', auth.id)
    log.set('user_name', auth.get('name') || auth.email())
    log.set('user_email', auth.email() || '')
    log.set('detail', { name: name, purged: true })
    $app.save(log)
  } catch (_) {}

  return e.json(200, { ok: true, purged: contactId })
})
