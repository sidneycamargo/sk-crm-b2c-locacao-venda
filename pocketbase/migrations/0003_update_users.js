migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    users.fields.add(
      new RelationField({
        name: 'tenant',
        collectionId: app.findCollectionByNameOrId('tenants').id,
        maxSelect: 1,
        cascadeDelete: true,
      }),
    )
    users.fields.add(
      new RelationField({
        name: 'role',
        collectionId: app.findCollectionByNameOrId('roles').id,
        maxSelect: 1,
      }),
    )
    app.save(users)
  },
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    users.fields.removeByName('tenant')
    users.fields.removeByName('role')
    app.save(users)
  },
)
