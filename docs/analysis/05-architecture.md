# 5. Arquitetura

## 5.1 Tecnologias

| Camada                  | Tecnologia                                                                   | Para quê                                                         |
| ----------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Framework               | Angular 22 (componentes standalone, signals, controle de fluxo `@if`/`@for`) | Estrutura do site, rotas, formulários e HTTP                     |
| Linguagem               | TypeScript 6                                                                 | Tipagem dos dados da API (interfaces escritas a partir dos DTOs) |
| Estilo                  | SCSS próprio, com tokens CSS                                                 | Identidade visual feita à mão, sem kit de componentes            |
| Comportamento acessível | Angular CDK (dialog, overlay, menu, a11y, clipboard)                         | Diálogos com foco preso, menus e camadas sem impor aparência     |
| Gráficos                | Chart.js 4                                                                   | Painel de vendas                                                 |
| Movimento               | GSAP e Lenis, baixados sob demanda                                           | Momento de abertura da vitrine, corredor e rolagem suave         |
| Fontes                  | `@fontsource` (Bodoni Moda e Jost)                                           | Fontes servidas pelo próprio site                                |
| Testes                  | Vitest + jsdom (componente), Playwright (ponta a ponta)                      | Capítulo 8                                                       |
| Implantação             | Docker (Node 24 para o build, Nginx para servir)                             | Capítulo 5.6                                                     |

## 5.2 Organização das pastas

```
src/
  app/
    core/        o que existe uma vez no app
      api/         apiUrl(), modelos de página e erro, busca de todas as páginas
      auth/        AuthService, interceptor, guardas, inicializador da sessão
      errors/      ErrorHandlerService, contagem regressiva do Retry-After
      layout/      cabeçalho, rodapé, aviso de conta desativada
      confirm/ toast/ title/ motion/ pages/ (404 e área reservada)
    shared/      peças reutilizadas pelas telas: validadores, erro de campo, formulário de
                 endereço, palco, título de página, diretivas de movimento
    showcase/    página inicial (corredor e trilho de categorias)
    catalog/     coleção, barra de filtros, serviços de produto e categoria
    product/     página do veículo (palco, ficha, galeria, avaliações, barra de compra)
    auth/        login, cadastro, confirmação do e-mail, recuperação de senha
    cart/  checkout/  orders/  account/
    admin/       painel: uma pasta por seção + shared/ (tabela, paginador, diálogos, filtros)
  environments/  environment.ts (produção) e environment.development.ts
  styles/        tokens, base, tipografia, formulários, vitrine, movimento
```

Cada pasta de funcionalidade tem o seu arquivo de rotas, os seus serviços e os seus modelos (`*.models.ts`). Nenhuma funcionalidade importa outra, salvo componentes que nasceram para ser compartilhados (a etapa de pagamento de `orders/`, usada também pelo checkout).

## 5.3 Camadas dentro de uma funcionalidade

```mermaid
flowchart LR
    T[Template HTML] --> C[Componente da página<br/>signals e formulário reativo]
    C --> S[Serviço da funcionalidade<br/>HttpClient]
    S --> I[authInterceptor]
    I --> A[(API)]
    C --> E[ErrorHandlerService / ToastService]
```

- **Componentes de página** (`*.page.ts`) cuidam do estado da tela com `signal`/`computed` e de formulários reativos (`FormBuilder`).
- **Serviços** (`*.service.ts`, `providedIn: 'root'`) só falam com a API e devolvem `Observable` tipados. Um serviço por recurso: `ProductService`, `CartService`, `OrderService`, `AdminProductService`...
- **Estado compartilhado** fica em signals dentro de serviços: a sessão no `AuthService`, o carrinho no `CartService` (o número no cabeçalho), os favoritos no `FavoriteService`. Não há biblioteca de estado (NgRx etc.): os signals bastam para o tamanho do site.
- **Corpo das requisições:** só os campos do `Request` da API. Ela recusa campo desconhecido com 400, então os modelos de envio são separados dos de resposta.
- **Paginação:** as listas recebem `{ content, page }`. O painel usa paginação no servidor (tabela e paginador próprios). Algumas telas precisam da lista inteira (a vitrine, as categorias, as formas de pagamento salvas) e usam `fetchAllPages`, que percorre as páginas.

## 5.4 Rotas e carregamento sob demanda

Todas as áreas são carregadas sob demanda (`loadChildren` ou `loadComponent`): quem só olha a vitrine não baixa o código do painel nem o Chart.js. O GSAP e o Lenis também são importados dinamicamente pelo `MotionService`. As rotas são registradas com:

- `withInMemoryScrolling`: cada página nova começa do topo, e voltar restaura a posição;
- `withViewTransitions`: transição suave entre páginas, pulada com `prefers-reduced-motion`;
- `PageTitleStrategy`: título da aba por rota.

## 5.5 Configuração por ambiente

| Arquivo                                       | Uso                   | `apiUrl`                | `clientSecret`                                                                       |
| --------------------------------------------- | --------------------- | ----------------------- | ------------------------------------------------------------------------------------ |
| `src/environments/environment.development.ts` | `ng serve`            | `http://localhost:8080` | o `OAUTH_ANGULAR_SECRET` do `.env` da API, colocado só na máquina de quem desenvolve |
| `src/environments/environment.ts`             | `ng build` (produção) | marcador                | marcador; o `Dockerfile` reescreve o arquivo com os argumentos do build              |

O `angular.json` troca um arquivo pelo outro conforme a configuração. Imagens enviadas pela API são montadas como `${apiUrl}${imageUrl}` (`imageUrl()` em `core/api/api-url.ts`).

## 5.6 Implantação

```mermaid
flowchart LR
    subgraph build [Estágio 1: node:24-alpine]
        N1[npm ci] --> N2["environment.ts com API_URL<br/>e OAUTH_CLIENT_SECRET"] --> N3[ng build]
    end
    subgraph run [Estágio 2: nginx:alpine]
        X["/usr/share/nginx/html<br/>nginx.conf"]
    end
    N3 -->|dist/ace-motors-web/browser| X
```

- O build falha se `API_URL` ou `OAUTH_CLIENT_SECRET` não forem informados.
- O `nginx.conf` manda todo caminho desconhecido para o `index.html` (as rotas do Angular, como `/colecao/4`, funcionam ao recarregar), comprime com gzip, guarda JS, CSS e fontes por um ano (os nomes têm hash) e sempre revalida o `index.html`.
- No servidor, o `docker-compose.server.yml` da API faz o build desta imagem junto com a API e o banco.
