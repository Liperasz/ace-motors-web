# Testes de ponta a ponta (Playwright)

Abrem o site num Chromium de verdade, falando com a API de verdade. Complementam os testes de
componente (`npm test`), que rodam com a API simulada.

## Antes de rodar

1. Suba a API em container, que manda os e-mails para o Mailpit (no repositório `ace-motors`):

   ```sh
   docker compose --profile full up -d --build
   ```

   - API: <http://localhost:8080>
   - Mailpit (caixa de e-mails falsa): <http://localhost:8025>

2. Na primeira vez nesta máquina, baixe o navegador do Playwright:

   ```sh
   npx playwright install chromium
   ```

O site (`ng serve` na porta 4200) sobe sozinho se ainda não estiver no ar. Se a API ou o Mailpit
estiverem fora, a rodada para logo no começo com uma mensagem dizendo o que subir.

## Como rodar

| Comando                      | O que faz                                                        |
| ---------------------------- | ---------------------------------------------------------------- |
| `npm run e2e`                | Roda a suíte inteira, sem abrir janela                           |
| `npm run e2e -- client`      | Só os arquivos com `client` no nome                              |
| `npm run e2e -- -g "coupon"` | Só os testes com `coupon` no título                              |
| `npm run e2e:ui`             | Abre a interface do Playwright, para ver e repetir passo a passo |
| `npm run e2e:report`         | Abre o relatório da última rodada, com o rastro das falhas       |

## O que cada arquivo cobre

- `auth.setup.ts`: roda primeiro. Cria um **cliente novo** pelo cadastro do site e confirma o
  e-mail com o código lido no Mailpit.
- `visitor.spec.ts`:
  - visitante: vitrine, busca, filtro por tipo, página do veículo com a galeria;
  - "adicionar ao carrinho" sem login leva ao login e volta para o veículo;
  - senha errada; rotas protegidas mandam para o login;
  - entrar antes de confirmar o e-mail leva à tela do código, e um código errado é recusado;
  - recuperação de senha pelo link do e-mail.
- `client.spec.ts` (com o cliente da rodada):
  - favoritar e desfavoritar; endereço; telefone;
  - quantidade no carrinho e esvaziar;
  - cupom inexistente recusado;
  - compra com cupom e PIX, depois cancelada; compra com cartão, paga;
  - a sessão continua depois do F5.
- `admin.spec.ts`:
  - painel com os totais, a legenda das categorias e o PDF; a sessão continua depois do F5;
  - produto: criar com ficha técnica e imagem, editar e excluir;
  - categoria: criar, renomear e excluir; cupom: criar, desativar e excluir;
  - pedido pago: passar para "A caminho" e cancelar;
  - bloquear e desbloquear cliente; criar e desativar administrador;
  - avaliações de um produto.
- `cleanup.teardown.ts`: roda por último e desativa o cliente da rodada.

## Dados

- Tudo que os testes criam leva a marca `E2E…` (cupons, categorias, produtos, e-mails
  `e2e…@teste.com`). Cada arquivo apaga o que criou, mesmo quando um teste falha no meio.
- O que a API não deixa apagar fica **desativado**:
  - cupom já usado num pedido;
  - administrador;
  - conta de cliente (a API apaga os dados pessoais depois de 30 dias).
- As compras usam o Zipline S (produto 8) e são canceladas no fim, então o estoque volta.
- Os testes rodam um por vez (`workers: 1`): todos dividem o mesmo banco e os mesmos limites da API.

## Cuidados

- **Limites por IP da API:**
  - 10 códigos de confirmação errados por hora;
  - 3 reenvios de código por hora.

  Cada rodada gasta um código errado e nenhum reenvio. Se aparecer `429`, reinicie o container da
  API, que zera a contagem.

- **Login:** cada teste entra pela tela de login, em vez de reaproveitar uma sessão salva. O
  refresh token da API muda a cada uso, então um cookie salvo só valeria para um teste.
