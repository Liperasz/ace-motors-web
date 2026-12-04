# 06 - Grupos de categoria e filtro por várias categorias

**Situação:** Feita (API)

## Como está hoje
As categorias são uma lista única (`CategoryResponse = { id, name, description }`), onde os tipos de veículo (Carros, Motos, Helicópteros, Jatos executivos, Embarcações, Micromobilidade) ficam misturados com as tecnologias (Elétricos, Combustão, Híbridos). Cada produto possui uma categoria de cada, porém o `GET /products` aceita só um `categoryId`.

## Por que o frontend precisa
O RF-W01 pede filtros separados para tipo de veículo e para tecnologia, e combinados, como por exemplo "Motos" + "Elétricos". A faixa da página inicial também lista apenas os tipos de veículo. Sem um campo de grupo, o frontend teria que fixar no código os nomes das categorias, e sem o filtro por várias categorias não dá pra paginar no servidor.

## Sugestão de formato na API
- Nova coluna `category.group` (enum `VEHICLE_TYPE` | `TECHNOLOGY`), no `CategoryRequest` e no `CategoryResponse`. Seed: ids 1 e 5 a 9 → `VEHICLE_TYPE`; ids 2 a 4 → `TECHNOLOGY`.
- `GET /categories?group=VEHICLE_TYPE` para listar apenas um grupo.
- `GET /products?categoryId=5&categoryId=2`, ou seja, o parâmetro repetido com lógica de E (o produto precisa ter todas as categorias).
- Opcional: um campo de ordem (`displayOrder`) nos tipos de veículo, para a ordem da faixa vir dos dados e não do código. Sem ele, o frontend ordena a faixa pelo veículo mais barato de cada tipo.

## Como ficou na API
- Coluna `category_group` (no JSON, `group`: `VEHICLE_TYPE` | `TECHNOLOGY`), **obrigatória** no `CategoryRequest`, e `displayOrder` opcional. Seed: 1 e 5–9 tipos de veículo (ordem: Carros, Motos, Embarcações, Helicópteros, Jatos executivos, Micromobilidade), 2–4 tecnologias (Elétricos, Híbridos, Combustão).
- `GET /categories?group=VEHICLE_TYPE&sort=displayOrder`.
- `GET /products?categoryId=5&categoryId=2` com lógica de E (vale também com `?summary`).
