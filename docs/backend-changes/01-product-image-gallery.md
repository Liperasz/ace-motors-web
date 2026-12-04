# 01 - Galeria de imagens do produto

**Situação:** Feita (API)

## Como está hoje
O produto possui uma única imagem (`imageUrl`), enviada por `POST /products/{id}/image` e removida por `DELETE /products/{id}/image`, sendo um WebP de até 5 MB. Os 14 produtos do seed estão com `image_url = NULL`.

## Por que o frontend precisa
A ideia do site é que as pessoas entrem só para ficar admirando os veículos, ou seja, a página de cada veículo precisa de uma galeria (exterior, interior, detalhes) e não de uma foto só. As imagens vão ser renders gerados por IA, todos no mesmo estilo de estúdio.

## Sugestão de formato na API
- Nova tabela `product_image (id, product_id, url, alt_text, position)`.
- `ProductResponse.images: [{ id, url, altText, position }]`, ordenado por `position`.
- `ProductSummary.coverImageUrl`: a imagem da posição 0, o que deixa o catálogo leve.
- Endpoints do administrador (`ROLE_REGISTER_PRODUCT`):
  - `POST /products/{id}/images` (multipart, campo `file`, com `altText` opcional) → `201` com a imagem criada;
  - `DELETE /products/{id}/images/{imageId}` → `204`;
  - `PUT /products/{id}/images/order` com o corpo `{ imageIds: [..] }` → `204`.
- Manter só WebP e o limite de 5 MB por arquivo. Uma sugestão de limite é 12 imagens por produto.
- O `imageUrl` e o `/image` podem ser descontinuados ou virar um apelido para a imagem de capa.
- Seed: os arquivos de imagem dos 14 produtos, assim que os renders existirem.

## Como ficou na API
- Tabela `product_image (id, product_id, url, alt_text, position, created_at)`; até 12 imagens, só WebP de até 5 MB cada.
- `ProductResponse.images: [{ id, url, altText, position }]` em ordem; `ProductSummary.coverImageUrl` (posição 0). O item do carrinho também passou a ter `coverImageUrl` (no lugar do `imageUrl`).
- `POST /products/{id}/images` (multipart `file` + `altText` opcional) → `201` + `Location`; `DELETE /products/{id}/images/{imageId}` → `204`; `PUT /products/{id}/images/order` `{ imageIds }` com **todos** os ids → `204` (incompleta ou repetida → `400`).
- O `imageUrl` e o `/image` foram **removidos** (sem apelido). Sem imagens no seed até os renders existirem.
