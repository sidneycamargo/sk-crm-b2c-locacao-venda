// Permite que membros do mesmo tenant listem e vejam os nomes dos colegas
// (necessário para escolher o responsável de uma tarefa e exibir "Criado por").
// Continua restrito ao próprio tenant; sem tenant, só o próprio usuário.
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    const rule =
      "id = @request.auth.id || (@request.auth.id != '' && @request.auth.tenant != '' && tenant = @request.auth.tenant)"
    users.listRule = rule
    users.viewRule = rule
    app.save(users)
  },
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    users.listRule = 'id = @request.auth.id'
    users.viewRule = 'id = @request.auth.id'
    app.save(users)
  },
)
