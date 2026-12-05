# Paginação das listas

A API devolve as listas em páginas (`Page<T>`) e aceita no máximo `size=2000`. Antes, vários
pontos do front pediam uma única página de 2000 itens e a tratavam como a lista completa: acima
disso os itens excedentes sumiam sem aviso. Este documento registra como cada um desses pontos
passou a funcionar.

## Como as listas são carregadas

Há dois caminhos, escolhidos caso a caso:

- **Paginação real na tela:** `<am-paginator>` (admin) ou o botão "Carregar mais" (loja, conta e
  painéis de detalhe do admin), pedindo `page` e `size` à API. Serve para listas que o usuário lê.
- **Buscar todas as páginas:** `fetchAllPages` (`src/app/core/api/fetch-all-pages.ts`) pede
  `page=0, 1, 2…` enquanto `page.number + 1 < page.totalPages` e junta o conteúdo. Serve para
  dados que o front precisa inteiros (filtros, seletores, mapas de ids).

A ordem vem da API (`sort=...`), nunca de ordenar no cliente uma lista parcial. A API garante
ordem total em toda lista paginada: sem `sort` ordena por `id` (pedidos, históricos de status e
pagamentos de um pedido: do mais novo para o mais antigo) e, com `sort`, acrescenta `id` como
último desempate. Por isso percorrer as páginas nunca repete nem pula um item.

Nas listas com "Carregar mais" em que o usuário pode excluir itens (endereços, telefones, formas de
pagamento, favoritos), excluir com páginas ainda não carregadas recarrega a lista do início: sem
isso, os itens seguintes subiriam uma posição e a próxima página pularia um.

## Painel administrativo

| Tela / funcionalidade | Código | Como funciona |
| --- | --- | --- |
| Histórico de status de um produto (diálogo na lista de produtos) | `admin/products/products.page.ts`, `status-history-dialog.component.ts` | 20 por vez, "Carregar mais" no diálogo, do mais novo para o mais antigo (ordem da API). |
| Histórico de status de um pedido | `admin/orders/order-detail.page.ts` | 20 por vez, "Carregar mais"; volta à primeira página depois de uma ação. |
| Pagamentos de um pedido | `admin/orders/order-admin.service.ts` (`payments`), `order-detail.page.ts` | Idem ao histórico do pedido. |
| Endereços, telefones e histórico de um cliente | `admin/clients/client-detail.page.ts` | 20 por vez, "Carregar mais" em cada lista. |
| Lista de categorias | `admin/categories/category-admin.service.ts` (`list`), `categories.page.ts` | `<am-paginator>`, 20 por página, `sort=group,displayOrder`. |

## Loja e área do cliente

| Tela / funcionalidade | Código | Como funciona |
| --- | --- | --- |
| Corredor da vitrine (home) | `catalog/product.service.ts` (`showcase`), `showcase/home.page.ts` | Uma página por tipo de veículo, em paralelo: os 10 mais caros (`sort=price,desc`). A vitrine não baixa mais o catálogo inteiro. |
| Categorias do catálogo (filtros, formulário de produto, filtro do admin) | `catalog/category.service.ts` | `fetchAllPages`, uma vez por sessão. As sem ordem de exibição vão para o fim (ajuste feito sobre a lista completa). |
| Favoritos | `account/favorite.service.ts`, `account/favorites.page.ts` | Página: 12 por vez, mais novos primeiro. Mapa de ids do coração: `fetchAllPages`, independente da página mostrada. |
| Endereços do cliente | `account/address.service.ts`, `addresses.page.ts`, `checkout/checkout.page.ts` | 10 por vez, "Carregar mais" na conta e no checkout. |
| Telefones do cliente | `account/phone.service.ts`, `phones.page.ts` | 10 por vez, "Carregar mais". |
| Formas de pagamento salvas | `account/payment-method.service.ts`, `payment-methods.page.ts`, `orders/payment-step.component.ts` | Conta: 10 por vez, "Carregar mais". Etapa de pagamento: `fetchAllPages`, porque filtra por tipo e pré-seleciona o primeiro cartão. |
| Pagamentos de um pedido do cliente | `orders/payment.service.ts` (`list`) | `fetchAllPages`: a etapa de pagamento precisa achar o PIX pendente, que pode não estar na primeira página. |

## Fora desta lista

Já eram paginadas de verdade: catálogo, pedidos do cliente, avaliações de um produto e as
listagens do admin com `<am-paginator>` (produtos, clientes, pedidos, cupons, avaliações,
administradores). O histórico de status do pedido na área do cliente
(`GET /me/orders/{id}/status-history`) é devolvido pela API como lista simples, sem página.
