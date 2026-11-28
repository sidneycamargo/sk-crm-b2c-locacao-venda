/**
 * GET /backend/v1/password-reset-url?token=...
 *
 * Redireciona o link do e-mail de "esqueci minha senha" para a página
 * /reset-password do app SPA. O PocketBase por padrão envia o usuário para
 * /_/#/auth/confirm/..., que não existe neste projeto.
 */
routerAdd('GET', '/backend/v1/password-reset-url', (e) => {
  const token = e.request.url.query().get('token') || ''
  if (token === '') {
    e.redirect(302, '/reset-password')
  } else {
    e.redirect(302, '/reset-password?token=' + token)
  }
})
