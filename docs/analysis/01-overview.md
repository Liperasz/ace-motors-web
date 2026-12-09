# 1. Visão geral

## 1.1 Contexto

A **Ace** é um grupo fictício do segmento de extremo luxo, e a **Ace Motors** é a sua divisão de mobilidade. Ela vende veículos da marca própria Ace, de patinetes elétricos a jatos executivos: carros, motos, micromobilidade, helicópteros, jatos e embarcações. Os modelos não existem, mas são plausíveis (tecnologia atual, nada futurista), e as imagens são geradas por IA.

Este repositório é o **site** da loja, feito em Angular. Todo dado vem da API REST do Ace Motors, que fica em outro repositório e guarda as regras de negócio, o banco e a segurança.

## 1.2 Problema e objetivos

Uma loja de veículos de luxo não pode parecer uma loja comum. O site precisa:

- **vender:** catálogo com busca e filtros, carrinho, checkout com cupom e pagamento, acompanhamento do pedido;
- **impressionar:** a vitrine (página inicial, coleção e página do veículo) deve ser algo que a pessoa queira percorrer mesmo sem comprar, com o veículo "em palco", sob um feixe de luz;
- **administrar:** um painel para a equipe da loja cuidar do catálogo, dos pedidos, dos clientes, dos cupons, das avaliações, dos administradores e ver os relatórios de vendas;
- **ser correto:** seguir as regras da API sem duplicá-las, mostrar as mensagens de erro que ela devolve e nunca expor dados sensíveis no navegador.

## 1.3 Escopo

**Dentro do escopo**

- Vitrine pública: página inicial em corredor, coleção com filtros e página do veículo com galeria, ficha técnica e avaliações.
- Conta do cliente: cadastro com confirmação do e-mail por código, login, recuperação de senha, perfil, endereços, telefones, formas de pagamento salvas, favoritos, desativação e reativação da conta.
- Compra: carrinho, checkout em etapas (endereço, cupom, revisão e pagamento), pedidos com linha do tempo, cancelamento, devolução e avaliação dos itens entregues.
- Painel administrativo com as seções liberadas pelas permissões de cada administrador.
- Imagem Docker (Nginx) para publicar o site.

**Fora do escopo**

| Item                                                      | Motivo                                                                                                 |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Regras de negócio, banco e envio de e-mail                | São da API; o site só chama os endpoints.                                                              |
| Comparação de veículos, chat ou atendimento em tempo real | Não fazem parte do que a loja precisa entregar agora. O concierge do rodapé é só um e-mail de contato. |
| Vários idiomas e tema claro                               | A interface é em português do Brasil e só escura.                                                      |
| Renderização no servidor (SSR)                            | O token fica em memória e o site é estático no Nginx: SSR não traria ganho.                            |
| Aplicativo móvel                                          | O site é responsivo; um app nativo seria outro projeto, que a API já prevê com a aplicação `mobile`.   |

## 1.4 Atores

| Ator                    | Quem é                                  | O que faz no site                                                                                      |
| ----------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Visitante**           | Qualquer pessoa sem login               | Navega pela vitrine, filtra a coleção, vê veículos e avaliações, cria conta, recupera a senha.         |
| **Cliente**             | Pessoa cadastrada com e-mail confirmado | Tudo do visitante, mais carrinho, compra, pagamento, pedidos, avaliações, favoritos e a própria conta. |
| **Administrador**       | Funcionário da loja                     | Usa o painel `/admin`; vê só as seções das suas permissões. Não compra.                                |
| **Super administrador** | Administrador com o papel de super      | Também cria, edita, desativa e reativa administradores.                                                |
| **API Ace Motors**      | Sistema externo                         | Autentica, aplica as regras e devolve os dados.                                                        |

## 1.5 Visão da solução

```mermaid
flowchart LR
    U[Visitante / Cliente / Administrador] -->|navegador| WEB[ace-motors-web<br/>Angular, servido pelo Nginx]
    WEB -->|HTTP/JSON + Bearer JWT<br/>cookie do refresh token| API[ace-motors-api<br/>Spring Boot]
    API --> DB[(MySQL)]
    API -->|imagens /uploads| WEB
```

- **Arquitetura:** aplicação de página única (SPA) separada da API, cada uma no seu repositório e no seu container.
- **Comunicação:** HTTP/JSON. O site se identifica como a aplicação `angular` no login (OAuth 2, password flow) e manda o access token JWT nas demais requisições.
- **Execução:** `ng serve` na porta 4200 durante o desenvolvimento; em produção, os arquivos gerados por `ng build` são servidos pelo Nginx.
