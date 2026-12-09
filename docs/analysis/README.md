# Ace Motors Web: documento de análise

Documento de análise e projeto do frontend do **Ace Motors**, o e-commerce de veículos de luxo da marca fictícia Ace. Ele descreve o que o site precisa fazer, as telas e a navegação, os fluxos principais, a arquitetura em Angular, a segurança no navegador, a identidade visual e a estratégia de testes.

As regras de negócio, o banco de dados e os endpoints são da API e estão documentados no repositório dela ([ace-motors-api](https://github.com/Liperasz/ace-motors-api), pasta `docs/`). Aqui fica só o que é do site.

## Capítulos

| #   | Capítulo                                                 | Conteúdo                                                                                |
| --- | -------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 1   | [Visão geral](01-overview.md)                            | Contexto, objetivos, escopo, atores e como o site se liga à API                         |
| 2   | [Requisitos](02-requirements.md)                         | Requisitos funcionais e não funcionais do site, com as telas que os atendem             |
| 3   | [Telas e navegação](03-screens-and-navigation.md)        | Mapa de rotas, quem acessa cada tela e as guardas de rota                               |
| 4   | [Fluxos principais](04-main-flows.md)                    | Login e sessão, cadastro com código, compra, pagamento, pós-venda e administração       |
| 5   | [Arquitetura](05-architecture.md)                        | Pastas, carregamento sob demanda, serviços, estado com signals, ambientes e implantação |
| 6   | [Segurança](06-security.md)                              | Token em memória, renovação, permissões na tela, tratamento de erros e limites          |
| 7   | [Identidade visual e usabilidade](07-visual-identity.md) | Paleta, tipografia, movimento, responsividade e acessibilidade                          |
| 8   | [Testes](08-testing.md)                                  | Testes de componente (Vitest) e de ponta a ponta (Playwright)                           |
| 9   | [Decisões e limitações](09-decisions.md)                 | Decisões de projeto, alternativas descartadas e limitações aceitas                      |

Os diagramas estão escritos em [Mermaid](https://mermaid.js.org/): o GitHub os desenha a partir do texto.

## Convenções

- **Identificadores:** `RF-Wxx` (requisito funcional do site) e `RNF-Wxx` (não funcional).
- **Nomes técnicos** (componentes, serviços, rotas e status) aparecem como estão no código, em inglês e em `monoespaçado`. As rotas e os textos da interface são em português.

## Outros documentos do repositório

- [`docs/backend-changes/`](../backend-changes/README.md): as mudanças que o site pediu à API, com o motivo e a situação de cada uma.
- [`docs/superpowers/specs/`](../superpowers/specs/2026-12-04-ace-motors-web-design.md): o registro de design feito antes da implementação (direção visual, telas e alternativas avaliadas).
- [`docs/image-prompt-guide.md`](../image-prompt-guide.md): o guia usado para gerar as imagens dos veículos.
- [`e2e/README.md`](../../e2e/README.md): como rodar os testes de ponta a ponta.
