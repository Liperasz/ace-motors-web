# 9. Decisões e limitações

## 9.1 Decisões de projeto

| #     | Decisão                                                                                       | Alternativa descartada                                            | Motivo                                                                                                                                                                                        |
| ----- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DW-01 | Angular com componentes standalone, signals e rotas sob demanda por funcionalidade.           | NgModules; React ou Next.js.                                      | Angular atende o requisito do projeto; o estilo standalone é o atual e menos verboso, e mantém a separação por funcionalidade. SSR não traria ganho com o token em memória e o site estático. |
| DW-02 | Design system próprio em SCSS, com o Angular CDK só para comportamento.                       | Angular Material ou PrimeNG.                                      | Um kit pronto deixaria o site com cara de modelo, o oposto de uma marca de luxo. O CDK dá diálogos e menus acessíveis sem impor aparência.                                                    |
| DW-03 | Access token só em memória; sessão restaurada pelo cookie HttpOnly.                           | Token em `localStorage`.                                          | Um script injetado leria o `localStorage`; o cookie HttpOnly não é acessível pelo JavaScript.                                                                                                 |
| DW-04 | Um interceptor funcional que renova uma vez no 401 e divide a renovação entre requisições.    | Renovar por tempo, antes de vencer; renovar em todo erro.         | Renovar só quando a API recusa evita chamadas desnecessárias; dividir a renovação evita trocar o refresh token várias vezes ao mesmo tempo (a API troca a cada uso).                          |
| DW-05 | Estado compartilhado em signals dentro de serviços.                                           | NgRx ou outra biblioteca de estado.                               | Pouco estado global (sessão, carrinho, favoritos); uma biblioteca acrescentaria código sem benefício.                                                                                         |
| DW-06 | Modelos TypeScript escritos à mão a partir dos DTOs da API, com modelos de envio separados.   | Geração automática a partir do OpenAPI.                           | Poucos recursos e controle sobre os nomes; a API recusa campo desconhecido, então o corpo enviado precisa ter só os campos do `Request`.                                                      |
| DW-07 | Rotas e textos em português; código em inglês.                                                | Tudo em inglês.                                                   | O público é brasileiro e a URL faz parte da interface (`/colecao`, `/finalizar-compra`). `/reset-password` é exceção porque o e-mail da API aponta para esse caminho.                         |
| DW-08 | Filtros da coleção na URL.                                                                    | Filtros só no estado da tela.                                     | O link compartilhado abre a mesma busca, e voltar no navegador restaura os filtros.                                                                                                           |
| DW-09 | Chart.js para os gráficos, carregado só no painel.                                            | Biblioteca maior (ECharts) ou gráficos em SVG à mão.              | Simples, conhecida e suficiente para linha e rosca; carregada sob demanda, não pesa na vitrine.                                                                                               |
| DW-10 | Mudanças que o site precisava na API registradas em `docs/backend-changes/`, uma por arquivo. | Pedir as mudanças informalmente.                                  | Cada pedido tem o motivo, o formato proposto e a situação, e o site teve soluções provisórias até a API acompanhar.                                                                           |
| DW-11 | Imagem Docker em dois estágios, com o endereço da API e o segredo passados no build.          | Servir com o `ng serve`; ler a configuração em tempo de execução. | O Nginx é leve e serve arquivos estáticos com cache; gravar a configuração no build dispensa um endpoint de configuração.                                                                     |

## 9.2 Limitações aceitas

- **Segredo da aplicação visível no navegador:** inevitável num site sem servidor próprio (capítulo 6.5).
- **Configuração presa à imagem:** trocar o endereço da API exige um novo build da imagem.
- **Sessão por aba:** o access token está na memória da aba; outra aba restaura a sessão pelo cookie na abertura.
- **Imagens servidas pela API:** as fotos vêm do disco da instância da API, sem CDN.
- **Sem testes visuais nem de acessibilidade automáticos** (capítulo 8.3).

## 9.3 Evolução possível

- Login com Authorization Code e PKCE, se a API ganhar um servidor de autorização.
- Configuração lida em tempo de execução (um `config.json` servido pelo Nginx), para uma mesma imagem servir vários ambientes.
- Comparação de veículos e atendimento pelo concierge dentro do site.
- Testes automáticos de acessibilidade (axe) dentro do Playwright.
