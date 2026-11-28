#!/usr/bin/env bash
# Roda os testes em PostgreSQL e MySQL descartáveis (containers removidos ao final).
# Uso: npm test            -> os dois bancos
#      npm test -- pg      -> só PostgreSQL
#      npm test -- mysql   -> só MySQL
set -euo pipefail
cd "$(dirname "$0")/.."

targets=("${@:-pg}")
[ $# -eq 0 ] && targets=(pg mysql)

containers=()
cleanup() {
  [ ${#containers[@]} -gt 0 ] && docker rm -f -v "${containers[@]}" >/dev/null 2>&1 || true
}
trap cleanup EXIT

wait_for() {
  for _ in $(seq 1 90); do
    "$@" >/dev/null 2>&1 && return 0
    sleep 1
  done
  echo "O banco não ficou pronto a tempo." >&2
  return 1
}

status=0
for target in "${targets[@]}"; do
  name="crm-test-$target-$$"
  case "$target" in
    pg)
      containers+=("$name")
      docker run -d --name "$name" -p 127.0.0.1::5432 \
        -e POSTGRES_USER=crm -e POSTGRES_PASSWORD=crm -e POSTGRES_DB=crm postgres:16-alpine >/dev/null
      # -h 127.0.0.1: só responde depois do restart de inicialização
      wait_for docker exec "$name" pg_isready -h 127.0.0.1 -U crm -d crm
      port=5432
      ;;
    mysql)
      containers+=("$name")
      docker run -d --name "$name" -p 127.0.0.1::3306 \
        -e MYSQL_ROOT_PASSWORD=root -e MYSQL_USER=crm -e MYSQL_PASSWORD=crm -e MYSQL_DATABASE=crm \
        mysql:8.4 >/dev/null
      wait_for docker exec "$name" mysql -h 127.0.0.1 -ucrm -pcrm crm -e 'select 1'
      port=3306
      ;;
    *)
      echo "Alvo desconhecido: $target (use pg ou mysql)" >&2
      exit 2
      ;;
  esac
  host_port="$(docker port "$name" "$port/tcp" | head -n1 | sed 's/.*://')"

  echo "=== $target ==="
  # ciclo migrate -> rollback -> migrate valida o `down` das migrações
  env_db=(CRM_TEST_DB=disposable DB_CLIENT="$target" DB_HOST=127.0.0.1 DB_PORT="$host_port"
    DB_USER=crm DB_PASSWORD=crm DB_NAME=crm DATABASE_URL= NODE_ENV=test TZ=America/Sao_Paulo)
  # PostgreSQL testa as variáveis DB_*; MySQL testa o caminho DATABASE_URL
  [ "$target" = mysql ] && env_db+=(DATABASE_URL="mysql://crm:crm@127.0.0.1:$host_port/crm" DB_PORT=1)
  env "${env_db[@]}" npm run --silent migrate
  env "${env_db[@]}" npm run --silent rollback
  env "${env_db[@]}" npm run --silent seed
  env "${env_db[@]}" node --import tsx --test --test-reporter=spec test/smoke.test.ts || status=1
done
exit $status
