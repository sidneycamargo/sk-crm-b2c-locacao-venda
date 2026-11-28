// Redefine a senha do usuário sidneycamargo@gmail.com para "admin123".
// O pedido original do usuário era "admin", mas a validação do PocketBase
// na coleção users exige no mínimo 8 caracteres — por isso usamos a menor
// variação que passa ("admin123"), conforme instruído.
//
// Idempotente: em base vazia (usuário inexistente) é no-op; se o usuário
// existir, apenas redefine a senha novamente com o mesmo valor.
migrate(
  (app) => {
    let user
    try {
      user = app.findAuthRecordByEmail('_pb_users_auth_', 'sidneycamargo@gmail.com')
    } catch (_) {
      console.log('0013: usuário sidneycamargo@gmail.com não existe — no-op')
      return
    }

    user.setVerified(true)
    user.setPassword('admin123')
    app.save(user)
    console.log('0013: senha de sidneycamargo@gmail.com definida como "admin123"')
  },
  (app) => {
    // down: nada a reverter — não criamos nem removemos registros.
  },
)
