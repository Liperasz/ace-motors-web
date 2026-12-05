# 09 - Código do erro no 403 do login

**Situação:** Proposta

## Como está hoje
Quando a senha confere mas o e-mail ainda não foi confirmado, o `POST /oauth/token` responde `403` com a lista de erros de sempre (`[{ userMessage, developerMessage }]`). O código `auth.email-not-confirmed` existe só como chave de tradução no servidor e não vem no corpo. Por isso o frontend trata qualquer `403` do login como "e-mail não confirmado" e leva a pessoa para `/verificar-email`.

## Por que o frontend precisa
Se a API passar a devolver `403` no login por outro motivo (conta suspensa, por exemplo), a pessoa cairia na tela de código sem ter o que confirmar. Com um código estável no corpo, o frontend separa os casos sem depender do texto da mensagem, que pode mudar.

## Sugestão para a API
Incluir o campo `code` em cada item da lista de erros, pelo menos no `403` do token:

```json
[
  {
    "code": "auth.email-not-confirmed",
    "userMessage": "Confirme o seu e-mail antes de entrar. Enviamos um código para ele.",
    "developerMessage": "..."
  }
]
```

O valor pode ser a mesma chave de tradução que o servidor já usa. Os outros erros podem ganhar o campo aos poucos; o frontend ignora quando ele não vem.

## O que o frontend já faz
- Se o `403` traz `code`, só `auth.email-not-confirmed` leva para `/verificar-email`; qualquer outro código mostra o `userMessage` no formulário de login.
- Se o `403` não traz `code` (a API de hoje), continua levando para `/verificar-email`, como antes. Assim nada quebra antes ou depois da mudança.
