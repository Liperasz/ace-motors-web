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

## Testes

Para rodar os testes uma vez, sem ficar observando as mudanças:

```bash
npx ng test --watch=false
```

Sem a flag `--watch=false`, o runner de testes fica em modo de observação e roda de novo a cada alteração nos arquivos.

## Deploy com Docker

O `Dockerfile` faz o build da aplicação em uma imagem `node:24-alpine` e depois copia o resultado para uma imagem `nginx:alpine`, que serve os arquivos estáticos. O `nginx.conf` faz com que as rotas do Angular, como `/colecao/4`, sejam tratadas pelo `index.html`.

Para gerar a imagem:

```bash
docker build -t ace-motors-web .
```

Para rodar o container, expondo a aplicação na porta 8081 do host:

```bash
docker run --rm -p 8081:80 ace-motors-web
```

Depois disso, a aplicação fica disponível em `http://localhost:8081/`.

## Documentação

- Especificação do projeto: [docs/superpowers/specs/2026-12-04-ace-motors-web-design.md](docs/superpowers/specs/2026-12-04-ace-motors-web-design.md)
- Planos de implementação: [docs/superpowers/plans/](docs/superpowers/plans/)
- Mudanças pedidas no backend: [docs/backend-changes/](docs/backend-changes/)
- Guia de prompts para as imagens dos veículos: [docs/image-prompt-guide.md](docs/image-prompt-guide.md)
