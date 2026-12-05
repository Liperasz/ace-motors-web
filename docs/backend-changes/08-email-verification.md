# 08 - Confirmação de e-mail no cadastro

**Situação:** Feita (API)

## Como está hoje
O frontend já tem as telas do fluxo: após `POST /auth/register` a pessoa vai para `/verificar-email`, digita o código de 6 dígitos e, depois da confirmação, entra pelo login. O login antes da confirmação leva para essa mesma tela.

## Por que o frontend precisa
Antes, o cadastro entrava sozinho, sem provar que o e-mail é da pessoa.

## Como ficou na API
O contrato completo está em `ace-motors/docs/11-frontend-integration.md` (seção "Cadastro e confirmação do e-mail") e em `ace-motors/docs/03-use-cases.md` (UC-01). Resumo do que o frontend usa:

| Chamada | Resposta | Uso no frontend |
|---|---|---|
| `POST /auth/register` | `201`; envia o código por e-mail | Leva para `/verificar-email?email=...` |
| `POST /auth/email-confirmation` `{email, code}` | `204`; `400` `email-confirmation.invalid-code` | Confirma e leva para `/entrar` |
| `POST /auth/email-confirmation/resend` `{email}` | sempre `204` | Mostra o aviso e inicia cooldown de 60 s |
| `POST /oauth/token` com senha certa e e-mail não confirmado | `403` | Leva para `/verificar-email` com o e-mail preenchido |

Pontos que o frontend trata por conta própria:
- Identifica a conta não confirmada pelo status `403` do login. O código `auth.email-not-confirmed` é só a chave de tradução no servidor e não vem no corpo da resposta; a mudança [09](09-error-code-in-token-403.md) propõe mandá-lo, e o frontend já o usa quando vier.
- O cooldown de reenvio (60 s) é um intervalo de interface; a API limita os envios por hora (5 por conta) sem informar prazo, então não há `Retry-After` nesse fluxo.
- Os erros de código (`400`) mostram o `userMessage` que a API devolve.
