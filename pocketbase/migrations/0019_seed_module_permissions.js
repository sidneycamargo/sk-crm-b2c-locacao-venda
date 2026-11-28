// Semeia can_manage_modules = true nas roles administrativas existentes
// (Super Admin e Gestor), seguindo o mesmo critério da 0007 (cash flow).
// Idempotente: em base vazia é no-op.
migrate(
  (app) => {
    const roles = app.findCollectionByNameOrId('roles')
    if (!roles.fields.getByName('can_manage_modules')) return

    const adminNames = ['Super Admin', 'Gestor', 'Administrador', 'administrador']
    const records = app.findRecordsByFilter(roles.id, '', '', 0, 0)
    for (const record of records) {
      const name = record.getString('name')
      if (adminNames.includes(name) && !record.getBool('can_manage_modules')) {
        record.set('can_manage_modules', true)
        app.save(record)
      }
    }
  },
  (app) => {
    // down: reverte o seed (as roles voltam a false).
    try {
      const roles = app.findCollectionByNameOrId('roles')
      if (!roles.fields.getByName('can_manage_modules')) return
      const records = app.findRecordsByFilter(roles.id, '', '', 0, 0)
      for (const record of records) {
        if (record.getBool('can_manage_modules')) {
          record.set('can_manage_modules', false)
          app.save(record)
        }
      }
    } catch (_) {}
  },
)
