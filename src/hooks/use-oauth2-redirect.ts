import { useEffect } from 'react'
import pb from '@/lib/pocketbase/client'

/**
 * Fluxo OAuth2 "manual" do PocketBase (sem popup):
 *  1. startOAuth2() chama authWithOAuth2({ provider, createData }) SEM `code`.
 *     O SDK abre a página de autorização do provedor com window.location.replace
 *     e guarda o PKCE verifier no localStorage.
 *  2. O provedor redireciona de volta para ${redirectURL}?code=...&state=...
 *  3. completeOAuth2() troca o code por tokens via authWithOAuth2Code e o
 *     authStore do PocketBase é atualizado automaticamente (o AuthProvider escuta).
 *
 * Match por e-mail: o endpoint /api/collections/users/auth-with-oauth2 do
 * PocketBase procura um usuário existente da collection com o MESMO e-mail do
 * provedor e autentica NESSA conta (sem criar duplicado), gravando o vínculo
 * em _externalAuths. Se não existir, cria um usuário novo com createData.
 */
export function startOAuth2(provider: string, redirectURL: string) {
  void pb.collection('users').authWithOAuth2({
    provider,
    redirectURL,
    // Dados usados APENAS se nenhum usuário com esse e-mail existir:
    createData: { emailVisibility: true },
  })
}

/**
 * Completa o fluxo quando a URL de volta tem ?code=...&state=...
 * Retorna true quando existe um callback pendente na URL.
 */
export function hasOAuth2Callback(): boolean {
  const params = new URLSearchParams(window.location.search)
  return params.has('code') && params.has('state')
}

export async function completeOAuth2(provider: string, redirectURL: string): Promise<void> {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  const state = params.get('state')
  if (!code || !state) throw new Error('Código de autorização ausente na URL.')

  // Limpa a query string imediatamente para não reprocessar num refresh.
  window.history.replaceState({}, '', window.location.pathname + window.location.hash)

  // Assinatura posicional do SDK: (provider, code, codeVerifier, redirectURL, ...)
  // O `state` OAuth2/PKCE é validado pelo backend a partir do verifier salvo no localStorage.
  await pb.collection('users').authWithOAuth2Code(provider, code, state, redirectURL)
}

/** Hook fino para páginas: tenta completar o callback ao montar. */
export function useOAuth2Redirect(provider: string, redirectURL: string, onComplete?: () => void) {
  useEffect(() => {
    if (!hasOAuth2Callback()) return
    completeOAuth2(provider, redirectURL)
      .then(() => onComplete?.())
      .catch((err) => {
        console.error('Falha ao completar autenticação social:', err)
        window.location.replace('/login?social=erro')
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
