// Campos de cadastro completo do contato (tela /contatos/novo).
// A coleção contacts só tinha name/email/phone/type/source; o formulário
// moderno envia também documento, dados pessoais, endereço e listas extras
// de telefone/e-mail. Migração idempotente: só adiciona o que falta.
migrate(
  (app) => {
    const contacts = app.findCollectionByNameOrId('contacts')
    let changed = false

    const addText = (name, max) => {
      if (!contacts.fields.getByName(name)) {
        contacts.fields.add(new TextField({ name, max }))
        changed = true
      }
    }

    // Documento e dados pessoais
    addText('document_type', 50)
    addText('document_number', 100)
    addText('sexo', 30)
    addText('data_nascimento', 10)
    addText('estado_civil', 50)
    addText('nacionalidade', 80)
    addText('profissao', 120)

    // Endereço
    addText('endereco', 255)
    addText('numero', 20)
    addText('complemento', 120)
    addText('bairro', 120)
    addText('cidade', 120)
    addText('estado', 2)
    addText('cep', 12)

    // Listas extras (JSON): [{value,label}] para telefones/e-mails adicionais
    if (!contacts.fields.getByName('extra_phones')) {
      contacts.fields.add(new JSONField({ name: 'extra_phones', maxSize: 2000000 }))
      changed = true
    }
    if (!contacts.fields.getByName('extra_emails')) {
      contacts.fields.add(new JSONField({ name: 'extra_emails', maxSize: 2000000 }))
      changed = true
    }

    if (changed) app.save(contacts)
  },
  (app) => {
    const contacts = app.findCollectionByNameOrId('contacts')
    const names = [
      'document_type',
      'document_number',
      'sexo',
      'data_nascimento',
      'estado_civil',
      'nacionalidade',
      'profissao',
      'endereco',
      'numero',
      'complemento',
      'bairro',
      'cidade',
      'estado',
      'cep',
      'extra_phones',
      'extra_emails',
    ]
    let changed = false
    for (const name of names) {
      if (contacts.fields.getByName(name)) {
        contacts.fields.removeByName(name)
        changed = true
      }
    }
    if (changed) app.save(contacts)
  },
)
