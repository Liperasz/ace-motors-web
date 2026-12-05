# 08 - Confirmação de e-mail no cadastro

**Situação:** Feita (API)

## Como está hoje

O frontend já tem as telas do fluxo: após `POST /auth/register` a pessoa vai para `/verificar-email`, digita o código de 6 dígitos e, depois da confirmação, entra pelo login. O login antes da confirmação leva para essa mesma tela.

## Por que o frontend precisa

Antes, o cadastro entrava sozinho, sem provar que o e-mail é da pessoa.

## Como ficou na API

O contrato completo está em `ace-motors/docs/11-frontend-integration.md` (seção "Cadastro e confirmação do e-mail") e em `ace-motors/docs/03-use-cases.md` (UC-01). Resumo do que o frontend usa:

| Chamada                                                     | Resposta                                                                                                       | Uso no frontend                                                                     |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `POST /auth/register`                                       | `201`; envia o código por e-mail                                                                               | Leva para `/verificar-email?email=...`                                              |
| `POST /auth/email-confirmation` `{email, code}`             | `204`; `400` `email-confirmation.invalid-code`; `429` `email-confirmation.too-many-attempts` com `Retry-After` | Confirma e leva para `/entrar`; no `429` trava o botão pelo `Retry-After`           |
| `POST /auth/email-confirmation/resend` `{email}`            | `204`; `429` `email-confirmation.too-many-resends` com `Retry-After`                                           | Mostra o aviso e inicia cooldown de 60 s; no `429` trava o botão pelo `Retry-After` |
| `POST /oauth/token` com senha certa e e-mail não confirmado | `403`                                                                                                          | Leva para `/verificar-email` com o e-mail preenchido                                |

Pontos que o frontend trata por conta própria:

- Identifica a conta não confirmada pelo status `403` do login. O código `auth.email-not-confirmed` é só a chave de tradução no servidor e não vem no corpo da resposta; a mudança [09](09-error-code-in-token-403.md) propõe mandá-lo, e o frontend já o usa quando vier.
- Depois de um reenvio que deu certo, o botão espera 60 s (intervalo de interface). Quando a API limita (`429`: códigos errados demais ou reenvios demais na hora a partir da mesma rede), o botão afetado mostra o `userMessage` e fica travado pelo tempo do `Retry-After`.
- Os erros de código (`400`) mostram o `userMessage` que a API devolve.
- A confirmação é idempotente: se a conta já está confirmada, a API responde `204` sem conferir o código, para que um duplo clique ou uma nova tentativa depois do sucesso não mostre "código inválido". Isso não dá acesso a nada, porque o login continua exigindo a senha. O frontend trata esse `204` como qualquer outro: mostra "E-mail confirmado" e leva para `/entrar`. Por isso o teste de ponta a ponta do código errado roda antes da confirmação certa.
