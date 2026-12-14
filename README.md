# Amigo secreto da família Costa 🎁

Portal do amigo secreto: mural público de dicas de presente, entrada com nome + PIN
(deixar a dica e, após o sorteio, ver quem tirou) e painel do organizador.

## Como funciona

```
public/index.html   → página pública (mural de dicas) + entrar com nome e PIN
public/admin.html   → painel do organizador (/admin), protegido por senha
api/public.js       → GET  evento + dicas (nunca devolve os pares)
api/login.js        → POST {nome, pin} → cria o PIN no 1º acesso ou confere; devolve o token da sessão
api/me.js           → GET  ?t=TOKEN → seu nome, sua dica e quem você tirou
                      POST {t, dica} → salva sua dica
api/admin.js        → POST {key, acao: status | sortear | dica | zerarpin}
lib/config.js       → ✏️ nomes, horários, restrições e dicas iniciais
lib/core.js         → sorteio, tokens, dicas
lib/db.js           → Upstash Redis via REST (sem dependências)
```

- O sorteio roda no servidor e respeita `restricoes` do `lib/config.js`.
- No 1º acesso a pessoa cria um PIN (guardado com scrypt). 8 erros seguidos bloqueiam por 15 min.
- O organizador pode zerar o PIN de alguém no painel. O painel **não** mostra os pares.

## Publicar

1. Suba esta pasta para um repositório no GitHub.
2. Na Vercel: **Add New → Project** → importe o repositório → **Deploy** (sem mudar nada).
3. No projeto: **Storage → Create Database → Upstash (Redis)** → conecte ao projeto.
   Isso cria `KV_REST_API_URL` e `KV_REST_API_TOKEN` sozinho.
4. **Settings → Environment Variables** → adicione `ADMIN_KEY` com uma senha sua.
5. **Deployments → ⋯ → Redeploy** (para as variáveis valerem).
6. Abra `https://SEU-SITE.vercel.app/admin`, entre com a senha, mande o convite no grupo e,
   quando quiser, toque em **Sortear agora**.

## Editar

Mude `lib/config.js` no próprio GitHub (ícone de lápis) e faça commit: a Vercel publica
sozinha. Para incluir alguém depois do sorteio, adicione o nome e **refaça o sorteio** no
painel (os PINs continuam valendo, só os pares mudam).
