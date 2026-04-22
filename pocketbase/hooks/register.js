routerAdd('POST', '/backend/v1/register', (e) => {
  const body = e.requestInfo().body || {}
  const companyName = (body.companyName || '').trim()
  const fullName = (body.fullName || '').trim()
  const email = (body.email || '').trim()
  const password = body.password || ''

  const errors = {}
  if (!companyName)
    errors['companyName'] = new ValidationError(
      'validation_required',
      'O nome da empresa é obrigatório.',
    )
  if (!fullName)
    errors['fullName'] = new ValidationError(
      'validation_required',
      'O nome completo é obrigatório.',
    )
  if (!email) errors['email'] = new ValidationError('validation_required', 'O email é obrigatório.')
  if (password.length < 8)
    errors['password'] = new ValidationError(
      'validation_length',
      'A senha deve ter pelo menos 8 caracteres.',
    )

  if (Object.keys(errors).length > 0) {
    throw new BadRequestError('Dados inválidos', errors)
  }

  let result

  $app.runInTransaction((txApp) => {
    try {
      txApp.findAuthRecordByEmail('users', email)
      throw new BadRequestError('Email already in use', {
        email: new ValidationError('validation_not_unique', 'Este email já está em uso.'),
      })
    } catch (err) {
      if (err instanceof BadRequestError) throw err
    }

    const tenantsCol = txApp.findCollectionByNameOrId('tenants')
    const tenant = new Record(tenantsCol)
    tenant.set('name', companyName)

    const baseSlug = companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
    let slug = baseSlug || 'tenant'
    let counter = 1
    while (true) {
      try {
        txApp.findFirstRecordByData('tenants', 'slug', slug)
        slug = baseSlug + '-' + counter
        counter++
      } catch (_) {
        break
      }
    }
    tenant.set('slug', slug)
    tenant.set('active', true)
    txApp.save(tenant)

    const rolesCol = txApp.findCollectionByNameOrId('roles')
    const role = new Record(rolesCol)
    role.set('name', 'Owner')
    role.set('tenant', tenant.id)
    txApp.save(role)

    const usersCol = txApp.findCollectionByNameOrId('users')
    const user = new Record(usersCol)
    user.set('name', fullName)
    user.setEmail(email)
    user.setPassword(password)
    user.set('tenant', tenant.id)
    user.set('role', role.id)
    txApp.save(user)

    result = { id: user.id, email: user.email }
  })

  return e.json(200, result)
})
