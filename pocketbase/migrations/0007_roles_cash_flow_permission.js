migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('roles')

    // Campos booleanos explícitos: evita o parser de regras do PocketBase
    // (que não suporta acessar chaves de JSON com dois pontos) e deixa a
    // permissão auditável na coleção. Idempotente (guard por nome).
    if (!col.fields.getByName('can_view_cash_flow')) {
      col.fields.add(new BoolField({ name: 'can_view_cash_flow' }))
    }
    if (!col.fields.getByName('can_manage_cash_flow')) {
      col.fields.add(new BoolField({ name: 'can_manage_cash_flow' }))
    }
    app.save(col)

    // Super Admin e Gestor: acesso completo. Vendedor e Instalador: sem acesso
    // (criados aqui se ainda não existirem). Idempotente.
    const upsertRole = (name, canView, canManage) => {
      let role
      try {
        role = app.findFirstRecordByData('roles', 'name', name)
      } catch (_) {
        role = null
      }
      const perms = role ? JSON.parse(role.getString('permissions') || '{}') || {} : {}
      if (
        role &&
        role.getBool('can_view_cash_flow') === canView &&
        role.getBool('can_manage_cash_flow') === canManage
      ) {
        return
      }
      if (role) {
        role.set('can_view_cash_flow', canView)
        role.set('can_manage_cash_flow', canManage)
        app.save(role)
      } else {
        try {
          const adminRole = app.findFirstRecordByData('roles', 'name', 'Super Admin')
          const record = new Record(col)
          record.set('name', name)
          record.set('tenant', adminRole.getString('tenant'))
          record.set('permissions', perms.can_manage !== undefined ? perms : { can_manage: false })
          record.set('can_view_cash_flow', canView)
          record.set('can_manage_cash_flow', canManage)
          app.save(record)
        } catch (_) {
          // sem tenant de referência: pula (instância recém-criada, seed 0006 roda depois)
        }
      }
    }

    upsertRole('Super Admin', true, true)
    upsertRole('Gestor', true, true)
    upsertRole('Vendedor', false, false)
    upsertRole('Instalador', false, false)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('roles')
    if (col.fields.getByName('can_view_cash_flow')) col.fields.removeByName('can_view_cash_flow')
    if (col.fields.getByName('can_manage_cash_flow'))
      col.fields.removeByName('can_manage_cash_flow')
    app.save(col)
  },
)
