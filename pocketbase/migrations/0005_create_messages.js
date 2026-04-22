migrate(
  (app) => {
    const collection = new Collection({
      name: 'messages',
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
        {
          name: 'contact',
          type: 'relation',
          collectionId: app.findCollectionByNameOrId('contacts').id,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'content', type: 'text', required: true },
        {
          name: 'platform',
          type: 'select',
          values: ['whatsapp', 'facebook', 'instagram'],
          required: true,
        },
        { name: 'direction', type: 'select', values: ['inbound', 'outbound'], required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('messages')
    app.delete(collection)
  },
)
