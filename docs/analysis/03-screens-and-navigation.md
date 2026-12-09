# 3. Telas e navegação

## 3.1 Mapa do site

```mermaid
flowchart TD
    HOME["/ (vitrine)"] --> COL["/colecao"]
    COL --> PROD["/colecao/:id"]
    HOME --> PROD
    PROD -->|adicionar ao carrinho| CART["/carrinho"]
    CART --> CHK["/finalizar-compra"]
    CHK --> ORD["/pedidos/:id"]
    ORDS["/pedidos"] --> ORD

    LOGIN["/entrar"] --> VERIFY["/verificar-email"]
    REG["/cadastro"] --> VERIFY
    LOGIN --> FORGOT["/esqueci-a-senha"]
    FORGOT -.link do e-mail.-> RESET["/reset-password?token="]

    ACC["/conta"] --> ADDR["/conta/enderecos"]
    ACC --> PHONES["/conta/telefones"]
    ACC --> PAY["/conta/pagamentos"]
    ACC --> FAV["/conta/favoritos"]

    ADMIN["/admin"] --> DASH["/admin/painel"]
    ADMIN --> APROD["/admin/produtos"]
    ADMIN --> ACAT["/admin/categorias"]
    ADMIN --> ACLI["/admin/clientes"]
    ADMIN --> AORD["/admin/pedidos"]
    ADMIN --> ACOUP["/admin/cupons"]
    ADMIN --> AREV["/admin/avaliacoes"]
    ADMIN --> AADM["/admin/administradores"]
```

## 3.2 Rotas e acesso

Legenda de quem acessa: **todos** (sem login), **logado** (cliente ou administrador), **cliente**, **admin** (com a permissão indicada).

### Vitrine e autenticação

| Rota                     | Tela                                                                                      | Acesso                                          |
| ------------------------ | ----------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `/`                      | Página inicial em corredor, com o trilho de categorias                                    | todos                                           |
| `/colecao`               | Coleção com busca, filtros (tipo, tecnologia, preço) na URL e paginação                   | todos                                           |
| `/colecao/:id`           | Veículo: palco, ficha técnica, galeria, descrição, avaliações e barra de compra           | todos (produto inativo → página não encontrada) |
| `/entrar`                | Login; aceita `?redirect=` para voltar à página de origem                                 | todos                                           |
| `/cadastro`              | Criação de conta de cliente                                                               | todos                                           |
| `/verificar-email`       | Código de 6 dígitos enviado por e-mail, com reenvio                                       | todos                                           |
| `/esqueci-a-senha`       | Pedido do link de recuperação (sempre responde a mesma mensagem)                          | todos                                           |
| `/reset-password`        | Nova senha pelo link (`?token=`); o caminho é fixo porque o e-mail da API aponta para ele | todos                                           |
| `/nao-autorizado`        | Aviso de área reservada                                                                   | todos                                           |
| `/pagina-nao-encontrada` | Página de caminho inexistente; todo endereço desconhecido cai aqui                        | todos                                           |

### Compra e conta

| Rota                                                          | Tela                                                                    | Acesso  |
| ------------------------------------------------------------- | ----------------------------------------------------------------------- | ------- |
| `/carrinho`                                                   | Itens, quantidade, remoção, subtotal                                    | cliente |
| `/finalizar-compra`                                           | Checkout em 4 etapas: endereço, cupom, revisão, pagamento               | cliente |
| `/pedidos`                                                    | Lista dos pedidos                                                       | cliente |
| `/pedidos/:id`                                                | Detalhe, linha do tempo, pagamento, cancelamento, devolução e avaliação | cliente |
| `/conta`                                                      | Dados pessoais, e-mail, senha e desativação da conta                    | logado  |
| `/conta/enderecos`, `/telefones`, `/pagamentos`, `/favoritos` | Cadastros do cliente                                                    | cliente |

### Painel administrativo

| Rota                                                        | Tela                                                                  | Permissão exigida                                                |
| ----------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `/admin`                                                    | Leva à primeira seção que o administrador pode ver                    | qualquer admin                                                   |
| `/admin/painel`                                             | Gráficos de vendas por dia e por categoria, vendas por produto, PDF   | `ROLE_VIEW_REPORTS`                                              |
| `/admin/produtos`                                           | Lista com filtros, status e histórico                                 | qualquer admin                                                   |
| `/admin/produtos/novo`, `/admin/produtos/:id`               | Formulário com ficha técnica e galeria                                | `ROLE_REGISTER_PRODUCT`                                          |
| `/admin/categorias`                                         | Lista                                                                 | qualquer admin                                                   |
| `/admin/categorias/nova`, `/admin/categorias/:id`           | Formulário com grupo, ordem e modelo de ficha técnica                 | `ROLE_REGISTER_CATEGORY`                                         |
| `/admin/clientes`, `/admin/clientes/:id`                    | Busca e detalhe (endereços, telefones, histórico de status, bloqueio) | `ROLE_SEARCH_CLIENT`                                             |
| `/admin/pedidos`, `/admin/pedidos/:id`                      | Lista com filtros, detalhe, troca de status e confirmação de PIX      | `ROLE_SEARCH_ORDER`                                              |
| `/admin/cupons`                                             | Lista                                                                 | `ROLE_SEARCH_COUPON`                                             |
| `/admin/cupons/novo`, `/admin/cupons/:id`                   | Formulário                                                            | `ROLE_REGISTER_COUPON`                                           |
| `/admin/avaliacoes`                                         | Moderação por produto, com motivo obrigatório                         | qualquer admin (o botão de remover exige `ROLE_MODERATE_REVIEW`) |
| `/admin/administradores`                                    | Lista                                                                 | `ROLE_SEARCH_ADMINISTRATOR`                                      |
| `/admin/administradores/novo`, `/admin/administradores/:id` | Formulário                                                            | `ROLE_SUPER_ADMINISTRATOR` **e** `ROLE_REGISTER_ADMINISTRATOR`   |

Dentro de cada tela, os botões seguem a mesma regra: um administrador sem `ROLE_REMOVE_PRODUCT` não vê "Excluir" no formulário do produto, por exemplo.

## 3.3 Guardas de rota

As guardas ficam em `src/app/core/auth/auth.guards.ts` e `src/app/admin/shared/unsaved-changes.guard.ts`.

| Guarda                | Tipo            | Regra                                                                  | Sem acesso                                          |
| --------------------- | --------------- | ---------------------------------------------------------------------- | --------------------------------------------------- |
| `authGuard`           | `CanActivate`   | Há sessão                                                              | `/entrar?redirect=<rota>`                           |
| `clientGuard`         | `CanActivate`   | Sessão de cliente                                                      | sem sessão: login; administrador: `/nao-autorizado` |
| `adminGuard`          | `CanActivate`   | Sessão de administrador                                                | sem sessão: login; cliente: `/nao-autorizado`       |
| `permissionGuard`     | `CanActivate`   | O token tem **ao menos uma** das permissões de `data.roles`            | `/nao-autorizado`                                   |
| `allPermissionsGuard` | `CanActivate`   | O token tem **todas** as permissões de `data.roles` (lista vazia nega) | `/nao-autorizado`                                   |
| `unsavedChangesGuard` | `CanDeactivate` | Formulário sem alterações pendentes, ou a pessoa confirma o descarte   | continua na tela                                    |

As guardas só melhoram a experiência: quem garante o acesso é a API, que confere o token e a permissão em cada requisição. Burlar uma guarda no navegador só leva a respostas 401/403.

```mermaid
flowchart TD
    A[Navegação para rota protegida] --> B{Tem sessão?}
    B -- não --> L["/entrar?redirect=..."]
    B -- sim --> C{Perfil certo?<br/>cliente ou admin}
    C -- não --> N["/nao-autorizado"]
    C -- sim --> D{Rota exige permissão?}
    D -- não --> OK[Abre a tela]
    D -- sim --> E{Token tem a permissão?}
    E -- não --> N
    E -- sim --> OK
```

## 3.4 Elementos comuns

- **Cabeçalho:** marca, coleção e, conforme a sessão, carrinho (com a quantidade) e pedidos para o cliente, painel para o administrador e "Minha conta" para os dois. No celular vira um menu recolhido.
- **Aviso de conta desativada:** faixa abaixo do cabeçalho para o cliente que desativou a conta e ainda está no prazo, com o botão "Reativar".
- **Rodapé:** completo nas páginas da vitrine; enxuto nas demais.
- **Toasts e confirmação:** avisos curtos de sucesso e erro; diálogo de confirmação antes de ações que não se desfazem (excluir, cancelar, desativar).
- **Título da aba:** `<título da rota> | Ace Motors`.
