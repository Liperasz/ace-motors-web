# 7. Identidade visual e usabilidade

## 7.1 Direção

O site deve passar a sensação de que não existe experiência mais rica em nenhuma outra loja de veículos. A direção escolhida se chama **Palco**: cada veículo aparece sob um único feixe de luz branca, com um reflexo dourado no chão e uma penumbra azul profunda no alto da página. O luxo vem da tipografia, da luz, do espaço e de pouco movimento, não de enfeites.

O que o site evita, mesmo funcionando:

- parecer um modelo pronto ou um kit de componentes (Material, PrimeNG, Bootstrap);
- parecer um classificado de carros: cartões apertados, selos, faixas de "melhor preço";
- dourado em grandes áreas, que fica amarelo e barato;
- animação em todo lugar.

## 7.2 Paleta

Definida em `src/styles/_tokens.scss`. O site é só escuro.

| Token         | Valor                                               | Uso                                                                                                         |
| ------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `--ink`       | `#121212` (preto)                                   | Fundo de todas as telas                                                                                     |
| `--paper`     | `#FAFAFA` (branco)                                  | Texto e preenchimento do botão principal                                                                    |
| `--deep`      | `#0A1930` (azul profundo)                           | Penumbra do palco, trilho de categorias, faixa da ficha técnica, barra de compra, aviso de conta desativada |
| `--gold`      | degradê de `#8C6A2B` a `#F3E1A6`, aplicado no texto | Preços, estrelas, números da ficha técnica, texto de chamadas, filetes sob nomes                            |
| `--gold-line` | `#CFAE5E` (com opacidade menor nos divisores)       | Linhas de 1px: sob o cabeçalho, separadores, bordas de botão, item ativo, anel de foco                      |
| `--tongue`    | `#1B2A4E`                                           | A língua do chow chow no logotipo                                                                           |
| `--danger`    | `#D4574E`                                           | Ações destrutivas e erros                                                                                   |

As três primeiras cores são a base da marca; o dourado aparece sempre em detalhes, nunca como fundo. Os demais tons (`--paper-muted`, `--hairline`, `--beam`, `--pool`...) são derivados dessas cores.

## 7.3 Tipografia

- **Bodoni Moda** (títulos): nomes dos veículos, preços, números da ficha técnica, descrição longa, notas.
- **Jost** (texto e interface), pesos 300 e 400: todo o resto.
- Escala fluida (`--step--2` a `--step-6`, com `clamp`), que cresce com a tela até 1440px; acima disso cresce a fonte raiz.
- Sem rótulos em caixa alta nem uma palavra destacada no meio de um título.

## 7.4 Marca

O kit vetorial está em `brand/` (logotipo vertical e horizontal, só o nome, só o símbolo, avatar, favicon, banners). O símbolo é um chow chow geométrico; o losango azul é a língua. As versões do site, em `public/brand/`, recolorem a língua para `--tongue` e as partes brancas para `--paper`.

## 7.5 Movimento

- **Momento de assinatura:** na página inicial e na do veículo, a luz acende sobre o veículo e depois o nome aparece. Uma vez por carregamento.
- **O resto do movimento só responde à pessoa:** adicionar ao carrinho, trocar a imagem da galeria, abrir um filtro, mudar de página (view transitions).
- **Ferramentas:** GSAP para o momento de assinatura e o corredor; Lenis para a rolagem suave da vitrine. Os dois são baixados sob demanda.
- **Movimento reduzido:** com `prefers-reduced-motion`, animações, transições e rolagem suave são desligadas, e nenhum conteúdo depende de uma animação para aparecer.

## 7.6 Tom das telas de serviço

Carrinho, checkout, pedidos e conta seguem a mesma identidade escura, com o dourado só em detalhes. O texto é de atendimento pessoal, curto e humano: "Seu pedido está reservado por 1 hora" em vez de "Aguardando pagamento". O painel administrativo é mais denso e funcional, sem palco nem animação.

## 7.7 Responsividade

- Tudo é pensado do celular ao monitor largo: espaçamentos e fontes com `clamp`, margens laterais (`--gutter`) que acompanham a tela.
- Abaixo de 1024px o cabeçalho fica mais baixo e os links viram um menu em tela cheia.
- Página inicial: um veículo por tela, deslizando com o dedo. Coleção: uma coluna. Ficha técnica: grade 2×2.
- Os fluxos de compra são testados de ponta a ponta também numa tela de celular (Pixel 7).

## 7.8 Acessibilidade

- Anel de foco visível em tudo que recebe foco (`:focus-visible`, linha dourada).
- Diálogos e menus pelo Angular CDK: foco preso dentro do diálogo, `Esc` fecha, o foco volta ao botão de origem.
- O corredor da página inicial também anda pelas setas do teclado e por botões.
- Botões só com ícone têm `aria-label` (carrinho com a quantidade, favoritar, menu); imagens de veículo têm texto alternativo, editável pelo administrador.
- Contraste: o texto principal (`#FAFAFA` sobre `#121212`) fica perto de 18:1, bem acima do nível AA (4,5:1). O dourado é um degradê: o tom mais escuro (`#8C6A2B`) fica perto de 3:1, os mais claros passam de 9:1. Por isso o dourado é usado em textos grandes ou de reforço (preços, números, notas), nunca como única forma de transmitir uma informação.
- Formulários com rótulo em cada campo e a mensagem de erro logo abaixo.
