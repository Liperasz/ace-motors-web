# 03 - Especificações por tipo de veículo e descrição longa

**Situação:** Feita (API)

## Como está hoje
O produto possui `name`, uma `description` de uma linha (VARCHAR 255) e `price`, e nada além disso descreve o veículo.

## Por que o frontend precisa
A página do veículo é o coração da loja, e as marcas de luxo sempre mostram os números (potência, 0 a 100, alcance, passageiros) junto de um texto mais editorial. Só que as especificações mudam de acordo com o tipo de veículo, ou seja, as de um carro não são as mesmas de um helicóptero, então colunas fixas não funcionam.

## Sugestão de formato na API
- Nova tabela `product_spec (id, product_id, label, value, position)`, basicamente uma lista ordenada de rótulo e valor. Por exemplo, num carro `Potência / 1.900 cv` e `0-100 km/h / 2,1 s`, e num helicóptero `Teto de serviço / 4.500 m` e `Passageiros / 6`.
- Opcional: `category_spec_template (category_id, label, position)`, para o formulário do administrador já começar com os rótulos de costume daquele tipo de veículo (Carros, Motos, Helicópteros, Jatos executivos, Embarcações, Micromobilidade). Endpoint: `GET /categories/{id}/spec-template`.
- `ProductRequest.specs: [{ label, value }]` (a ordem é a da lista) e `ProductResponse.specs` no mesmo formato.
- Novo campo `longDescription` (TEXT) no produto, na requisição e na resposta. A `description` continua sendo a frase curta.
- Seed: specs e descrições longas para os 14 produtos.

## Como ficou na API
- `product.long_description` (até 5.000 caracteres) e `product_spec (product_id, position, label, value)`, sem id próprio: `specs: [{ label, value }]` na requisição e na resposta, na ordem da lista (até 30; rótulo até 60, valor até 100). O `PUT` substitui a ficha inteira.
- `category_spec_template` + `GET /categories/{id}/spec-template` → `["Potência", "Torque", ...]` (público). O modelo é enviado em `specTemplate` no `POST`/`PUT /categories`.
- Seed: ficha e descrição longa dos 14 produtos (e dos 4 da demonstração), com números no topo de cada segmento; modelo para os 6 tipos de veículo.
