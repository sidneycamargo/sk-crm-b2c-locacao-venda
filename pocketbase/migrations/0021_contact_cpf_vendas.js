// Complemento do cadastro de contato: CPF/CNPJ e vendas (lista de compras
// do cliente). Idempotente: só adiciona os campos que ainda não existem.
migrate(
  (app) => {
    const contacts = app.findCollectionByNameOrId('contacts')
    let changed = false

    if (!contacts.fields.getByName('cpf_cnpj')) {
      contacts.fields.add(new TextField({ name: 'cpf_cnpj', max: 20 }))
      changed = true
    }
    if (!contacts.fields.getByName('vendas')) {
      contacts.fields.add(new JSONField({ name: 'vendas', maxSize: 2000000 }))
      changed = true
    }

    if (changed) app.save(contacts)
  },
  (app) => {
    const contacts = app.findCollectionByNameOrId('contacts')
    let changed = false
    for (const name of ['cpf_cnpj', 'vendas']) {
      if (contacts.fields.getByName(name)) {
        contacts.fields.removeByName(name)
        changed = true
      }
    }
    if (changed) app.save(contacts)
  },
)
