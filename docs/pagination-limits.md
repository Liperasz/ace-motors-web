# Limites de paginação

A API devolve as listas em páginas (`Page<T>`) e aceita no máximo `size=2000`.
Em vários lugares o front pede uma única página com 2000 itens e trata o resultado
como a lista completa. Isso fica correto enquanto o total não passar de 2000; depois
disso os itens excedentes somem da tela sem nenhum aviso.

Este documento lista cada um desses pontos, o que quebra quando o limite estoura e
qual seria a correção.

## Como corrigir

Há dois caminhos, escolhidos caso a caso:

- **Paginação real na tela:** usar o `<am-paginator>` (admin) ou o botão "Carregar
  mais" (loja), pedindo `page` e `size` à API. Serve para listas que o usuário lê.
- **Buscar todas as páginas:** repetir a chamada com `page=0, 1, 2…` até
  `page.last === true` e juntar o conteúdo. Serve para dados que o front precisa
  inteiros (filtros, mapas de ids, gráficos).

Quando a ordem importa, ela deve vir da API (`sort=...`) e não do cliente: ordenar no
cliente só funciona se a lista inteira já estiver na memória.

## Painel administrativo

| Tela / funcionalidade | Código | Chamada | O que quebra acima de 2000 |
| --- | --- | --- | --- |
| Histórico de status de um produto (diálogo na lista de produtos) | `src/app/admin/products/products.page.ts` (`HISTORY_SIZE`) | `GET /products/{id}/status-history` | Mudanças mais antigas ou mais novas ficam de fora; a ordenação do mais novo para o mais antigo é feita no cliente e só vale para o que chegou. |
| Histórico de status de um pedido | `src/app/admin/orders/order-detail.page.ts` (`LIST_SIZE`) | `GET /orders/{id}/status-history` | Mesmo problema do histórico de produto. |
| Pagamentos de um pedido | `src/app/admin/orders/order-admin.service.ts` (`payments`) | `GET /orders/{id}/payments` | Pagamentos excedentes não aparecem no detalhe do pedido. |
| Endereços de um cliente | `src/app/admin/clients/client-detail.page.ts` (`LIST_SIZE`) | `GET /clients/{id}/addresses` | Endereços excedentes não aparecem no detalhe do cliente. |
| Telefones de um cliente | `src/app/admin/clients/client-detail.page.ts` (`LIST_SIZE`) | `GET /clients/{id}/phones` | Telefones excedentes não aparecem no detalhe do cliente. |
| Lista de categorias | `src/app/admin/categories/category-admin.service.ts` (`list`) | `GET /categories?sort=group,displayOrder` | A tela de categorias não tem paginador; categorias além da 2000ª não aparecem e não podem ser editadas. |

## Loja e área do cliente

| Tela / funcionalidade | Código | Chamada | O que quebra acima de 2000 |
| --- | --- | --- | --- |
| Corredor da vitrine (home) | `src/app/catalog/product.service.ts` (`all`), usado em `src/app/showcase/home.page.ts` | `GET /products` | Produtos excedentes nunca entram no corredor. Além do limite, baixar 2000 produtos completos na home já é pesado bem antes disso. |
| Categorias do catálogo (filtros, formulário de produto, filtro do admin) | `src/app/catalog/category.service.ts` | `GET /categories` | Categorias excedentes somem dos filtros e do seletor de tipo do formulário de produto. |
| Favoritos | `src/app/account/favorite.service.ts` (`list`), usado em `src/app/account/favorites.page.ts` | `GET /me/favorites` | A página de favoritos fica incompleta e o coração aparece vazio em produtos que já são favoritos (o mapa de ids é montado a partir dessa lista). |
| Endereços do cliente | `src/app/account/address.service.ts` (`list`), usado em `addresses.page.ts` e `checkout.page.ts` | `GET /me/addresses` | Endereços excedentes não aparecem na conta nem no checkout. |
| Telefones do cliente | `src/app/account/phone.service.ts` (`list`) | `GET /me/phones` | Telefones excedentes não aparecem. |
| Formas de pagamento salvas | `src/app/account/payment-method.service.ts` (`list`), usado em `payment-methods.page.ts` e `payment-step.component.ts` | `GET /me/payment-methods` | Cartões excedentes não aparecem na conta nem na etapa de pagamento. |
| Pagamentos de um pedido do cliente | `src/app/orders/payment.service.ts` (`list`) | `GET /me/orders/{id}/payments` | Pagamentos excedentes não aparecem na etapa de pagamento. |

## Prioridade

Na prática, os casos com chance real de passar de 2000 são o **corredor da home**
(cresce com o catálogo) e os **históricos de status** de produto e pedido (crescem
com o tempo). Endereços, telefones, cartões, favoritos, pagamentos e categorias
dificilmente chegam perto do limite por usuário ou por pedido.

## Fora desta lista

Estas listas já são paginadas de verdade e não precisam de mudança: catálogo,
pedidos do cliente, avaliações de um produto e todas as listagens do admin com
`<am-paginator>` (produtos, clientes, pedidos, cupons, avaliações, administradores).
O histórico de status do pedido na área do cliente (`GET /me/orders/{id}/status-history`)
é devolvido pela API como lista simples, sem página.
