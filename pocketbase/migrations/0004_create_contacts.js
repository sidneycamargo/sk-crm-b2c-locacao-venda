migrate(
  (app) => {
    const collection = new Collection({
      name: 'contacts',
      type: 'base',
      listRule: "@request.auth.id != '' && tenant = @request.auth.tenant",
      viewRule: "@request.auth.id != '' && tenant = @request.auth.tenant",
      createRule: "@request.auth.id != '' && tenant = @request.auth.tenant",
      updateRule: "@request.auth.id != '' && tenant = @request.auth.tenant",
      deleteRule: "@request.auth.id != '' && tenant = @request.auth.tenant",
      fields: [
        {
          name: 'tenant',
          type: 'relation',
          required: true,
          collectionId: app.findCollectionByNameOrId('tenants').id,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'name', type: 'text', required: true },
        { name: 'email', type: 'email' },
        { name: 'phone', type: 'text' },
        { name: 'type', type: 'text' },
        { name: 'source', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('contacts')
    app.delete(collection)
  },
)
