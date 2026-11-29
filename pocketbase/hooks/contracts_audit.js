// Auditoria + exclusão lógica para contratos (mesmo padrão de contatos):
//  - DELETE direto em contracts é recusado;
//  - exclusão lógica (deleted=true + quem/quando) pela rota
//    /backend/v1/contracts/delete, que valida a senha do usuário logado;
//  - toda criação/alteração/exclusão grava em audit_log.
//
// IMPORTANTE (plataforma): callbacks rodam em pool de VMs separado — toda a
// lógica fica INLINE dentro de cada callback (sem funções de topo).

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
    console.log('contracts trail create falhou: ' + err)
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
      const keys = ['numero', 'ano', 'situacao', 'observacao', 'total', 'valor_diaria']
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
      log.set('entity', 'contracts')
      log.set('record_id', e.record.getString('id') || '')
      try {
        log.set('record_label', e.record.getString('numero') + '/' + e.record.getString('ano'))
      } catch (_) {
        log.set('record_label', '')
      }
      log.set('user_id', actorId)
      log.set('user_name', actorName)
      log.set('details', summary)
      $app.save(log)
    }
  } catch (err) {
    console.log('contracts audit_log create falhou: ' + err)
  }
}, 'contracts')

onRecordUpdateRequest((e) => {
  const auth = e.auth
  const actorId = auth && auth.id ? auth.id : ''
  const actorName = auth ? auth.get('name') || auth.email() || actorId : 'sistema'

  e.next()

  try {
    e.record.set('updated_by', actorId)
    $app.save(e.record)
  } catch (err) {
    console.log('contracts trail update falhou: ' + err)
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
      const keys = ['numero', 'ano', 'situacao', 'observacao', 'total', 'valor_diaria']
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
      log.set('entity', 'contracts')
      log.set('record_id', e.record.getString('id') || '')
      try {
        log.set('record_label', e.record.getString('numero') + '/' + e.record.getString('ano'))
      } catch (_) {
        log.set('record_label', '')
      }
      log.set('user_id', actorId)
      log.set('user_name', actorName)
      log.set('details', summary)
      $app.save(log)
    }
  } catch (err) {
    console.log('contracts audit_log update falhou: ' + err)
  }
}, 'contracts')

onRecordDeleteRequest((e) => {
  // DELETE direto em contracts é recusado: a exclusão é SEMPRE lógica e passa
  // pela rota /backend/v1/contracts/delete (senha obrigatória).
  throw new BadRequestError(
    'Exclusão direta não permitida: use a exclusão lógica com confirmação de senha.',
  )
}, 'contracts')

/** Confirmação por senha + soft delete (exclusão lógica) do contrato. */
routerAdd('POST', '/backend/v1/contracts/delete', (e) => {
  const auth = e.auth
  if (!auth || !auth.id) {
    throw new UnauthorizedError('Faça login para excluir registros.')
  }
  const body = e.requestInfo().body || {}
  const password = body.password || ''
  const contractId = (body.contractId || '').trim()

  // 1) senha correta do próprio usuário autenticado (validada no backend)
  if (!password || !auth.validatePassword(password)) {
    throw new BadRequestError('Senha incorreta', {
      password: new ValidationError('validation_invalid', 'Senha incorreta.'),
    })
  }

  // 2) o contrato precisa existir, ser do tenant do usuário e estar ativo
  let contract
  try {
    contract = $app.findRecordById('contracts', contractId)
  } catch (_) {
    throw new NotFoundError('Contrato não encontrado.')
  }
  const tenantId = contract.getString('tenant') || ''
  if (!tenantId || tenantId !== (auth.getString('tenant') || '')) {
    throw new ForbiddenError('Registro de outro tenant.')
  }
  if (contract.getBool('deleted')) {
    throw new BadRequestError('Registro já excluído', {
      contractId: new ValidationError(
        'validation_already_deleted',
        'Este contrato já foi excluído.',
      ),
    })
  }

  contract.set('deleted', true)
  contract.set('deleted_at', new Date().toISOString())
  contract.set('deleted_by', auth.id)
  contract.set('updated_by', auth.id)
  $app.save(contract)

  try {
    const col = $app.findCollectionByNameOrId('audit_log')
    const log = new Record(col)
    log.set('tenant', tenantId)
    log.set('action', 'delete')
    log.set('entity', 'contracts')
    log.set('record_id', contractId)
    log.set('record_label', contract.getString('numero') + '/' + contract.getString('ano'))
    log.set('user_id', auth.id)
    log.set('user_name', auth.get('name') || auth.email() || '')
    log.set('details', { soft: true })
    $app.save(log)
  } catch (err) {
    console.log('contracts audit_log softdelete falhou: ' + err)
  }

  return e.json(200, { ok: true, softDeleted: contractId })
})
