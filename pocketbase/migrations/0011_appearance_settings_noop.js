/**
 * Migração 0011 — no-op de consolidação.
 *
 * A coleção appearance_settings já foi criada e aplicada no backend
 * (registro 0010_create_appearance_settings.js da sessão anterior). O arquivo
 * local original (0009_create_appearance_settings.js) foi removido por
 * conflito de numeração com 0009_seed_cash_flow_entries.js. Esta migração
 * existe apenas para manter a numeração local alinhada e é idempotente:
 * se a coleção não existir por qualquer motivo, ela a recria.
 */
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('appearance_settings')
      // já existe — nada a fazer
    } catch {
      const collection = new Collection({
        name: 'appearance_settings',
        type: 'base',
        listRule: "@request.auth.id != '' && user = @request.auth.id",
        viewRule: "@request.auth.id != '' && user = @request.auth.id",
        createRule: "@request.auth.id != '' && user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'theme',
            type: 'select',
            values: ['light', 'dark'],
            maxSelect: 1,
            required: true,
          },
          { name: 'accent', type: 'text', required: true },
          { name: 'kanban_stages', type: 'json' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_appearance_user ON appearance_settings (user)'],
      })
      app.save(collection)
    }
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('appearance_settings')
      app.delete(collection)
    } catch {
      // nada a reverter
    }
  },
)
