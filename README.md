# Ace Motors Web

Site do **Ace Motors**, o e-commerce da Ace, uma marca fictícia de veículos de luxo: carros, motos, patinetes e bicicletas elétricas, helicópteros, jatos executivos e embarcações. Pelo site, o visitante percorre a vitrine e a coleção com filtros. O cliente cria a conta, monta o carrinho, compra com cupom, paga por PIX ou cartão (pagamento simulado), acompanha e avalia os pedidos. A equipe da loja usa um painel administrativo para o catálogo, os pedidos, os clientes, os cupons, as avaliações, os administradores e os relatórios de vendas.

Este repositório é o frontend, feito em Angular. Ele consome a API REST do repositório [ace-motors-api](https://github.com/Liperasz/ace-motors-api), onde ficam as regras de negócio, o banco de dados e a segurança.

O **documento de análise** do site (requisitos, telas e navegação, fluxos, arquitetura, segurança, identidade visual e testes) está em [`docs/analysis/`](docs/analysis/README.md).

## Sumário

1. [Tecnologias](#tecnologias)
2. [Como rodar](#como-rodar)
3. [Banco de dados](#banco-de-dados)
4. [Usuários iniciais](#usuários-iniciais)
5. [Autenticação](#autenticação)
6. [Telas](#telas)
7. [Painel administrativo](#painel-administrativo)
8. [Testes](#testes)
9. [Deploy com Docker](#deploy-com-docker)
10. [Documentação](#documentação)

## Tecnologias

| Camada            | Tecnologia                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------- |
| Framework         | Angular 22 (componentes standalone, signals, rotas carregadas sob demanda)                              |
| Linguagem         | TypeScript 6                                                                                            |
| Estilo            | SCSS próprio, com tokens de cor, fonte e espaçamento; Angular CDK para diálogos, menus e acessibilidade |
| Gráficos          | Chart.js                                                                                                |
| Animações         | GSAP e Lenis                                                                                            |
| Fontes            | Bodoni Moda e Jost, servidas pelo próprio site (`@fontsource`)                                          |
| Testes            | Vitest (componentes) e Playwright (ponta a ponta)                                                       |
| Publicação        | Docker (build com Node 24, arquivos servidos pelo Nginx)                                                |
| Backend consumido | API REST Ace Motors (Spring Boot, MySQL), com OAuth 2 e JWT                                             |

## Como rodar

### Pré-requisitos

- Node.js 24
- npm (já vem com o Node.js)
- A API rodando em `http://localhost:8080`. Siga o README do [ace-motors-api](https://github.com/Liperasz/ace-motors-api): com o Docker, basta configurar o `.env` e rodar `docker compose --profile full up -d --build`, que sobe a API, o banco e o Mailpit (a caixa de e-mails de teste, em `http://localhost:8025`).

### Passos

Instale as dependências:

```bash
npm install
```

Antes de rodar o projeto, configure o `clientSecret` do ambiente de desenvolvimento no arquivo `src/environments/environment.development.ts`. O valor deve ser o mesmo da variável `OAUTH_ANGULAR_SECRET` do arquivo `.env` da API. Não coloque esse valor em nenhum arquivo versionado.

Suba o servidor de desenvolvimento:

```bash
npx ng serve
```

A aplicação fica disponível em `http://localhost:4200/`. A API precisa estar rodando em `http://localhost:8080` para que o catálogo e o login funcionem. O `.env.example` da API já libera esse endereço no CORS (`CORS_ALLOWED_ORIGINS`).

## Banco de dados

O site não acessa o banco: todo dado passa pela API. O banco é um **MySQL 8.4**, criado e versionado pela própria API com o **Flyway** (as migrations ficam em `src/main/resources/db/migration` do repositório da API). Para configurá-lo:

1. No repositório da API, copie o `.env.example` para `.env` e preencha as variáveis do banco (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`).
2. Suba o banco com `docker compose up -d` (ou tudo junto com `--profile full`).
3. Na primeira subida, a API cria as tabelas e carrega os dados de exemplo.

Para ver o site com tudo preenchido (mais clientes, produtos, cupons e uns 40 pedidos), coloque `DEMO_DATA=true` no `.env` da API antes de subi-la. Os detalhes, inclusive como recriar o banco do zero, estão na seção "Banco de dados" do README da API.

## Usuários iniciais

Contas criadas pelos dados de exemplo da API, só para desenvolvimento e demonstração:

| Perfil                | E-mail                | Senha        | Onde entra                                           |
| --------------------- | --------------------- | ------------ | ---------------------------------------------------- |
| Administrador (super) | `admin@acemotors.com` | `senha12345` | `/entrar`, depois o painel em `/admin`               |
| Cliente               | `ana@email.com`       | `senha12345` | `/entrar`, depois a coleção, o carrinho e os pedidos |
| Cliente               | `bruno@email.com`     | `senha12345` | idem                                                 |

Uma conta nova criada em `/cadastro` precisa confirmar o e-mail com um código de 6 dígitos. Com a API em container, o código chega no Mailpit (`http://localhost:8025`). Para pagar com cartão, use um número válido pelo algoritmo de Luhn, como `4111 1111 1111 1111`. Os cupons `ACE10` e `MENOS5000` estão ativos.

## Autenticação

O site usa **OAuth 2 (password flow) com token JWT**, emitido pela API:

1. **Login:** `POST /oauth/token` com o Basic da aplicação `angular` (o `clientSecret` do ambiente, igual ao `OAUTH_ANGULAR_SECRET` da API) e o e-mail e a senha da pessoa. A resposta traz o access token, um JWT válido por 15 minutos.
2. **Requisições:** o interceptor (`core/auth/auth.interceptor.ts`) põe `Authorization: Bearer <token>` em toda chamada à API.
3. **Renovação:** o refresh token fica num cookie HttpOnly, que o JavaScript não lê. Quando a API responde 401, o site renova o token uma vez e repete a requisição. Ao abrir ou recarregar a página, a sessão é restaurada pelo mesmo cookie.
4. **Logout:** `POST /oauth/revoke`, que encerra a sessão no servidor.

O access token fica **só em memória**, nunca no `localStorage`. As permissões (`ROLE_*`) vêm no próprio token e decidem o que cada pessoa vê: guardas de rota (`core/auth/auth.guards.ts`) e botões escondidos. Quem garante o acesso, porém, é a API, que confere o token em cada requisição. Os detalhes estão no capítulo de [segurança](docs/analysis/06-security.md) do documento de análise.

## Telas

Estas são as rotas da aplicação. As rotas de compra (`/carrinho`, `/finalizar-compra`, `/pedidos`) e as de conta do cliente só abrem para cliente logado. Um administrador não vê esses links.

- `/`: vitrine inicial, com os trilhos de categorias e os veículos em destaque.
- `/colecao`: catálogo de veículos, com filtros e busca.
- `/colecao/:id`: página de um veículo, com fotos, descrição e avaliações.
- `/entrar`: login com e-mail e senha.
- `/cadastro`: criação de conta de cliente.
- `/verificar-email`: confirmação do e-mail com o código de 6 dígitos enviado no cadastro, com reenvio.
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

### Testes de componente

Rodam com a API simulada, sem precisar de nada no ar (97 arquivos, 577 testes). Para rodar uma vez, sem ficar observando as mudanças:

```bash
npx ng test --watch=false
```

Sem a flag `--watch=false`, o runner de testes fica em modo de observação e roda de novo a cada alteração nos arquivos.

### Testes de ponta a ponta

Abrem o site num Chromium de verdade, falando com a API de verdade (desktop e tela de celular). Precisam da API em container e, na primeira vez, do navegador do Playwright:

```bash
npx playwright install chromium
npm run e2e
```

O que cada arquivo cobre e os cuidados com os limites da API estão em [`e2e/README.md`](e2e/README.md).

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

- **Documento de análise:** [docs/analysis/](docs/analysis/README.md)
- Mudanças pedidas à API: [docs/backend-changes/](docs/backend-changes/README.md)
- Registro de design (feito antes da implementação): [docs/superpowers/specs/2026-12-04-ace-motors-web-design.md](docs/superpowers/specs/2026-12-04-ace-motors-web-design.md)
- Planos de implementação: [docs/superpowers/plans/](docs/superpowers/plans/)
- Guia de prompts para as imagens dos veículos: [docs/image-prompt-guide.md](docs/image-prompt-guide.md)
