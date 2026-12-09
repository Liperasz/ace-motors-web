# 6. Segurança

A segurança de verdade está na API: ela autentica, confere permissões em cada endpoint e aplica os limites. O papel do site é não enfraquecer isso: guardar as credenciais do jeito certo, não mostrar o que a pessoa não pode usar e tratar as recusas da API sem quebrar a tela.

## 6.1 Autenticação

| Item                | Como é                                                                                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Método              | OAuth 2, password flow, com token JWT. Login em `POST /oauth/token` com o Basic da aplicação `angular` e o formulário `grant_type=password&username=<e-mail>&password=<senha>`.      |
| Access token        | JWT HS256 de 15 minutos, guardado **só em memória** (signal no `AuthService`). Vai no cabeçalho `Authorization: Bearer` de toda requisição à API, nunca nas de `/oauth/`.            |
| Refresh token       | Cookie HttpOnly `refreshToken`, com `Path=/oauth`, criado pela API. O JavaScript não o lê; o site só manda `withCredentials: true` nas chamadas de `/oauth/token` e `/oauth/revoke`. |
| Renovação           | Ao abrir o site e quando uma requisição recebe 401. Uma renovação por vez, dividida entre as requisições que esperam. A API troca o refresh token a cada uso.                        |
| Logout              | `POST /oauth/revoke` encerra a sessão no servidor; a memória é limpa mesmo se a chamada falhar.                                                                                      |
| Formulário de login | Os valores são codificados com `encodeURIComponent` (`FormParameterCodec`): o codec padrão do Angular deixaria um `+` da senha virar espaço.                                         |

**Por que não `localStorage`:** qualquer script injetado na página leria o token ali. Em memória, ele some ao fechar a aba, e o cookie HttpOnly permite restaurar a sessão sem expor nada ao JavaScript.

## 6.2 Autorização na interface

- O `AuthService` decodifica a claim `authorities` do JWT (só lê; quem confere a assinatura é a API) e oferece `hasPermission(...roles)`.
- As guardas (capítulo 3.3) impedem abrir rotas fora do perfil ou sem permissão.
- Botões e seções do painel aparecem só com a permissão certa, pelos mesmos `ROLE_*` que a API exige.
- Isso é conforto, não proteção: um usuário que altere o código no navegador continua barrado pela API com 401/403.

## 6.3 Tratamento de erros

| Resposta                                                          | O que o site faz                                                                                                                                             |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lista de erros da API `[{ code, userMessage, developerMessage }]` | Mostra o `userMessage`; erros de campo (400) aparecem embaixo do campo. O `code` decide casos especiais (`auth.email-not-confirmed`, `order.price-changed`). |
| 401                                                               | Renova o token uma vez; se não der, volta ao login com `?redirect=`.                                                                                         |
| 403                                                               | "Você não tem permissão para fazer isso." Sem tentar renovar.                                                                                                |
| 404                                                               | Recurso inexistente ou de outra pessoa: página não encontrada ou aviso na tela.                                                                              |
| 409                                                               | Conflito (preço mudou, avaliação repetida, estoque): mensagem da API e, quando faz sentido, recarrega os dados.                                              |
| 429                                                               | Contagem regressiva no botão a partir do `Retry-After` (exposto pelo CORS da API).                                                                           |
| Status 0                                                          | "Sem conexão com a Ace Motors. Tente novamente em instantes."                                                                                                |
| Outros                                                            | Mensagem genérica, sem detalhe técnico.                                                                                                                      |

## 6.4 Outras proteções

- **XSS:** todo texto da API é interpolado pelo Angular, que escapa HTML. O site não usa `innerHTML` com dados da API nem `bypassSecurityTrust*`.
- **Dados sensíveis:** formas de pagamento chegam mascaradas; o número do cartão digitado vai direto para a API e não fica guardado. Nenhum dado de sessão vai para `localStorage` ou `sessionStorage`.
- **Senhas:** os validadores repetem as regras da API (mínimo 8 caracteres, máximo 72 bytes) para avisar antes do envio.
- **Upload:** o formulário só aceita WebP de até 5 MB; a API confere de novo pelos bytes do arquivo.
- **Segredos fora do git:** o `clientSecret` real nunca é versionado. No desenvolvimento fica só na máquina; na imagem Docker entra como argumento do build.

## 6.5 Limitação conhecida: o segredo da aplicação no navegador

O `clientSecret` da aplicação `angular` vai dentro do JavaScript entregue ao navegador, então qualquer pessoa pode lê-lo. Isso vale para todo site sem servidor próprio (é um "cliente público" no OAuth). O segredo identifica a aplicação, mas não dá acesso a nada sozinho: o login ainda exige e-mail e senha, e a API limita as tentativas por e-mail e por IP. A alternativa mais forte seria o fluxo Authorization Code com PKCE e um servidor de autorização, o que a API não tem hoje.
