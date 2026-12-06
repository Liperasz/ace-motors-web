# Ace Motors Web

Frontend da Ace Motors, uma concessionária fictícia de veículos de luxo, que vende desde patinetes elétricos até jatos executivos. O projeto é feito em Angular 22 e consome a API do repositório [ace-motors-api](https://github.com/Liperasz/ace-motors-api).

## Requisitos

- Node.js 24
- npm (já vem com o Node.js)

## Como rodar

Instale as dependências:

```bash
npm install
```

Antes de rodar o projeto, configure o `clientSecret` do ambiente de desenvolvimento no arquivo `src/environments/environment.development.ts`. O valor deve ser o mesmo da variável `OAUTH_ANGULAR_SECRET` do arquivo `.env` da API. Não coloque esse valor em nenhum arquivo versionado.

Suba o servidor de desenvolvimento:

```bash
npx ng serve
```

A aplicação fica disponível em `http://localhost:4200/`. A API precisa estar rodando em `http://localhost:8080` para que o catálogo e o login funcionem.

## Telas

Estas são as rotas da aplicação. As rotas de compra (`/carrinho`, `/finalizar-compra`, `/pedidos`) e as de conta do cliente só abrem para cliente logado. Um administrador não vê esses links.

- `/`: vitrine inicial, com os trilhos de categorias e os veículos em destaque.
- `/colecao`: catálogo de veículos, com filtros e busca.
- `/colecao/:id`: página de um veículo, com fotos, descrição e avaliações.
- `/entrar`: login com e-mail e senha.
- `/cadastro`: criação de conta de cliente.
- `/esqueci-a-senha`: pedido de e-mail para recuperar a senha.
- `/reset-password`: definição de nova senha, a partir do link recebido por e-mail (`?token=`).
- `/carrinho`: carrinho do cliente, com quantidade e subtotal.
- `/finalizar-compra`: compra em etapas: endereço de entrega, cupom, revisão do pedido e pagamento.
- `/pedidos`: lista dos pedidos do cliente.
- `/pedidos/:id`: detalhe de um pedido, com os itens, o acompanhamento e o pagamento.
- `/conta`: dados pessoais, e-mail, senha e desativação da conta.
- `/conta/enderecos`: endereços de entrega.
- `/conta/telefones`: telefones de contato.
- `/conta/pagamentos`: formas de pagamento salvas.
- `/conta/favoritos`: veículos marcados como favoritos.
- `/admin/painel`: painel de vendas, com gráficos e exportação em PDF.
- `/admin/pedidos`: lista de pedidos.
- `/admin/pedidos/:id`: detalhe de um pedido.
- `/admin/produtos`: lista de produtos.
- `/admin/produtos/novo`: cadastro de um novo produto.
- `/admin/produtos/:id`: edição de um produto.
- `/admin/categorias`: lista de categorias.
- `/admin/categorias/nova`: cadastro de uma nova categoria.
- `/admin/categorias/:id`: edição de uma categoria.
- `/admin/clientes`: busca de clientes.
- `/admin/clientes/:id`: dados de um cliente.
- `/admin/cupons`: lista de cupons.
- `/admin/cupons/novo`: cadastro de um novo cupom.
- `/admin/cupons/:id`: edição de um cupom.
- `/admin/avaliacoes`: moderação de avaliações.
- `/admin/administradores`: lista de administradores.
- `/admin/administradores/novo`: cadastro de um novo administrador. Exige as permissões de super administrador e de cadastro de administrador.
- `/admin/administradores/:id`: edição de um administrador. Também exige as duas permissões.
- `/nao-autorizado`: aviso de área reservada.
- `/pagina-nao-encontrada`: página de caminho inexistente. Qualquer endereço desconhecido cai aqui.

## Painel administrativo

Só administradores entram na área `/admin`. Cada administrador vê apenas as seções e as ações liberadas pelas suas permissões, que chegam no token como papéis `ROLE_*`. Uma seção que exige uma permissão que o administrador não tem não aparece no menu, e a rota dela também fica bloqueada. Ao abrir `/admin`, o administrador vai direto para a primeira seção que ele pode ver.

## Testes

Para rodar os testes uma vez, sem ficar observando as mudanças:

```bash
npx ng test --watch=false
```

Sem a flag `--watch=false`, o runner de testes fica em modo de observação e roda de novo a cada alteração nos arquivos.

## Deploy com Docker

O `Dockerfile` faz o build da aplicação em uma imagem `node:24-alpine` e depois copia o resultado para uma imagem `nginx:alpine`, que serve os arquivos estáticos. O `nginx.conf` faz com que as rotas do Angular, como `/colecao/4`, sejam tratadas pelo `index.html`.

Para gerar a imagem:

O endereço da API e o segredo da aplicação `angular` (o `OAUTH_ANGULAR_SECRET` da API) são gravados no build, e o build falha sem eles:

```bash
docker build -t ace-motors-web \
  --build-arg API_URL=http://localhost:8080 \
  --build-arg OAUTH_CLIENT_SECRET=<OAUTH_ANGULAR_SECRET da API> .
```

No servidor, o `docker-compose.server.yml` da API faz esse build sozinho, com o `PUBLIC_API_URL` e o `OAUTH_ANGULAR_SECRET` do `.env` dela.

Para rodar o container, expondo a aplicação na porta 8081 do host:

```bash
docker run --rm -p 8081:80 ace-motors-web
```

Depois disso, a aplicação fica disponível em `http://localhost:8081/`.

## Documentação

- Especificação do projeto: [docs/superpowers/specs/2026-12-04-ace-motors-web-design.md](docs/superpowers/specs/2026-12-04-ace-motors-web-design.md)
- Planos de implementação: [docs/superpowers/plans/](docs/superpowers/plans/)
- Guia de prompts para as imagens dos veículos: [docs/image-prompt-guide.md](docs/image-prompt-guide.md)
