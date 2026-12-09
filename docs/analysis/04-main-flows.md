# 4. Fluxos principais

Cada fluxo mostra o que acontece na tela e quais endpoints da API são chamados. As regras citadas (prazos, limites, status) são aplicadas pela API; o site só as mostra.

## 4.1 Abrir o site e restaurar a sessão

O access token fica só em memória, então um F5 o perde. Antes da primeira tela, o `provideAuthInitializer` tenta renovar a sessão pelo cookie do refresh token. Se não houver cookie válido, o site abre como visitante, sem erro.

```mermaid
sequenceDiagram
    participant N as Navegador
    participant W as Site (AuthService)
    participant A as API
    N->>W: abre qualquer página
    W->>A: POST /oauth/token (grant_type=refresh_token, cookie refreshToken)
    alt cookie válido
        A-->>W: 200 access_token + novo cookie
        W->>A: GET /me
        A-->>W: perfil (cliente ou administrador)
        W-->>N: tela com a sessão restaurada
    else sem cookie ou expirado
        A-->>W: 400/401
        W-->>N: tela de visitante
    end
```

## 4.2 Login, renovação e logout

1. **Login (`/entrar`):** `POST /oauth/token` com o Basic da aplicação `angular` e `grant_type=password`. O site guarda o access token num signal e chama `GET /me`. Depois volta para a página de `?redirect=` (ou a inicial).
2. **E-mail não confirmado:** a API responde 403 com o código `auth.email-not-confirmed`; o site leva a pessoa para `/verificar-email` com o e-mail preenchido.
3. **Renovação:** toda requisição à API leva `Authorization: Bearer`. Se a resposta for 401 (token de 15 minutos vencido), o `authInterceptor` renova uma única vez e repete a requisição. Várias requisições ao mesmo tempo dividem a mesma renovação. Se a renovação falhar, a sessão é limpa e a pessoa vai para o login. Um 403 nunca dispara renovação: falta permissão, não token.
4. **Logout:** `POST /oauth/revoke` (encerra a sessão no servidor e apaga o cookie) e limpeza da memória, mesmo se a chamada falhar.
5. **Troca de e-mail ou de senha:** a API encerra todas as sessões, então o site sai e pede um novo login com uma mensagem explicando o motivo.

```mermaid
sequenceDiagram
    participant W as Site
    participant I as authInterceptor
    participant A as API
    W->>I: GET /me/cart
    I->>A: GET /me/cart + Bearer (vencido)
    A-->>I: 401
    I->>A: POST /oauth/token (refresh_token, cookie)
    A-->>I: 200 novo access_token
    I->>A: GET /me/cart + Bearer (novo)
    A-->>I: 200
    I-->>W: carrinho
```

## 4.3 Cadastro com confirmação do e-mail

1. `/cadastro`: nome, e-mail, senha e confirmação. Os validadores do formulário repetem os limites da API (mínimo de 8 caracteres, máximo de 72 bytes).
2. `POST /auth/register` → a API envia um código de 6 dígitos para o e-mail.
3. `/verificar-email?email=...`: o e-mail fica na URL para a tela sobreviver a um F5. `POST /auth/email-confirmation` com o código.
4. "Reenviar código": `POST /auth/email-confirmation/resend`. Se a API limitar (429), o botão mostra uma contagem regressiva a partir do `Retry-After`.
5. Confirmado, a pessoa entra e volta para onde estava.

## 4.4 Recuperação de senha

1. `/esqueci-a-senha`: `POST /auth/password-recovery`. A resposta é sempre a mesma ("se o e-mail existir, enviamos um link"), para não revelar quem tem conta.
2. O link do e-mail abre `/reset-password?token=...`; a nova senha vai em `POST /auth/password-reset`.
3. Token inválido ou vencido: a tela mostra a mensagem da API e oferece pedir outro link.

## 4.5 Compra

```mermaid
flowchart TD
    P["/colecao/:id"] -->|Adicionar ao carrinho| L{Logado como cliente?}
    L -- não --> E["/entrar?redirect=/colecao/:id"]
    E --> P
    L -- sim --> C["POST /me/cart/items"]
    C --> CART["/carrinho<br/>GET /me/cart"]
    CART --> S1["1. Endereço<br/>GET/POST /me/addresses"]
    S1 --> S2["2. Cupom (opcional)<br/>GET /me/coupons/validate"]
    S2 --> S3["3. Revisão<br/>POST /me/orders com expectedTotal"]
    S3 -->|409 order.price-changed| S3
    S3 -->|201| S4["4. Pagamento"]
    S4 --> O["/pedidos/:id"]
```

- **Carrinho:** quantidade de 1 a 99; o preço mostrado é o atual do produto.
- **Cupom:** a simulação é limitada por cliente; em 429 o botão espera o `Retry-After`.
- **Revisão:** o pedido é criado com o `expectedTotal`, o total que a pessoa viu. Se um preço mudou nesse meio tempo, a API devolve 409 e nada é gravado; o site mostra o total novo e pede a confirmação de novo.
- **Total zero** (cupom cobre tudo): o pedido já nasce pago e a etapa de pagamento é pulada.

## 4.6 Pagamento

O `PaymentStepComponent` é usado no checkout e também no detalhe do pedido, para pagar depois, dentro do prazo.

| Forma                               | Chamada                                    | Resultado na tela                                                                                                                          |
| ----------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| PIX                                 | `POST /me/orders/{id}/payments` (`PIX`)    | Código "copia e cola" fictício; fica pendente até um administrador confirmar. O cliente pode cancelar (`POST /me/payments/{id}/cancel`).   |
| Cartão digitado (crédito ou débito) | mesmo endpoint, com os dados do cartão     | Aprovado leva o pedido a pago; recusado mostra o motivo e permite tentar de novo. O formulário já confere o número pelo algoritmo de Luhn. |
| Forma salva                         | mesmo endpoint, com `savedPaymentMethodId` | Só aparecem as formas salvas do tipo escolhido.                                                                                            |

O prazo de 1 hora desde a criação do pedido aparece com contagem regressiva. Vencido, a etapa some e a API cancela o pedido.

## 4.7 Pós-venda

- **Linha do tempo:** `GET /me/orders/{id}/status-history` desenha os passos do pedido (criado, pago, a caminho, entregue) e os desvios (cancelado, devolução pedida, devolvido).
- **Cancelar:** só aparece com o pedido aguardando pagamento (`POST /me/orders/{id}/cancel`), depois de uma confirmação.
- **Devolução:** até 7 dias depois da entrega, com motivo obrigatório (`POST /me/orders/{id}/return`).
- **Avaliar:** item entregue e ainda não avaliado, pelo pedido ou pela página do veículo (`GET /me/order-items/reviewable?productId=`). Nota de 1 a 5 e comentário; depois é possível editar ou apagar.

## 4.8 Conta do cliente

- Perfil: troca de nome (sem senha) e de e-mail (com a senha atual), troca de senha. Os dois últimos encerram a sessão.
- Endereços e telefones: listagem, criação, edição e exclusão. Um endereço usado em pedido é só desativado pela API.
- Formas de pagamento salvas: só os dados mascarados; o apelido é o único campo editável.
- Favoritos: `POST`/`DELETE /me/favorites`; o coração na página do veículo reflete o estado.
- Desativar a conta (`DELETE /me`): confirmação em diálogo; a pessoa continua podendo entrar pelo prazo da API e reativar pela faixa de aviso (`POST /me/reactivate`).

## 4.9 Administração

```mermaid
flowchart LR
    A["/admin"] --> R{Permissões do token}
    R --> D["Painel<br/>relatórios e PDF"]
    R --> P["Produtos<br/>ficha técnica e galeria"]
    R --> O["Pedidos<br/>status e PIX"]
    R --> C["Clientes<br/>bloqueio"]
    R --> X["Cupons, categorias,<br/>avaliações, administradores"]
```

- **Painel:** período escolhido pelo administrador; gráfico de linha das vendas por dia e de rosca por categoria (Chart.js), tabela por produto e download do PDF (`GET /reports/sales/pdf`, recebido como blob).
- **Produtos:** formulário com o editor de ficha técnica (lista de rótulo e valor, sugerida pelo modelo da categoria), upload de imagens WebP de até 5 MB, reordenação e remoção; troca de status com observação e histórico.
- **Pedidos:** filtros, detalhe com pagamentos e histórico, troca de status pelas transições que a API permite e confirmação do recebimento de um PIX.
- **Clientes:** busca, detalhe com endereços, telefones e histórico; bloqueio e desbloqueio com observação.
- **Avaliações:** escolha do produto e remoção com motivo obrigatório.
- **Administradores:** só o super administrador cria, edita, desativa e reativa.
- Formulários com alterações não salvas pedem confirmação antes de sair da tela.
