///
// Redireciona o link do e-mail de "esqueci minha senha" para a página
// /reset-password do app (o PocketBase envia por padrão /_/#/auth/confirm/...).
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    users.resetPasswordTemplate.actionUrl = '{APP_URL}/backend/v1/password-reset-url?token={TOKEN}'
    app.save(users)
  },
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    users.resetPasswordTemplate.actionUrl = '{APP_URL}/_/#/auth/confirm/{TOKEN}'
    app.save(users)
  },
)
