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

| Comando                             | O que faz                                                        |
| ----------------------------------- | ---------------------------------------------------------------- |
| `npm run e2e`                       | Roda a suíte inteira, sem abrir janela                           |
| `npm run e2e -- --project=chromium` | Só no desktop (`--project=mobile` só no celular)                 |
| `npm run e2e -- client`             | Só os arquivos com `client` no nome                              |
| `npm run e2e -- -g "coupon"`        | Só os testes com `coupon` no título                              |
| `npm run e2e:ui`                    | Abre a interface do Playwright, para ver e repetir passo a passo |
| `npm run e2e:report`                | Abre o relatório da última rodada, com o rastro das falhas       |

## Projetos (tamanhos de tela)

- `chromium`: desktop, roda todos os arquivos.
- `mobile`: tela de celular (Pixel 7), roda os fluxos de quem compra (`visitor`, `client`,
  `account` e `after-sales`). O painel administrativo é usado no computador e fica só no desktop.

## O que cada arquivo cobre

- `auth.setup.ts`: roda primeiro. Cria um **cliente novo** pelo cadastro do site e confirma o
  e-mail com o código lido no Mailpit.
- `visitor.spec.ts`:
  - visitante: vitrine, busca, filtro por tipo, página do veículo com a galeria;
  - "adicionar ao carrinho" sem login leva ao login e volta para o veículo;
  - senha errada; rotas protegidas mandam para o login;
  - entrar antes de confirmar o e-mail leva à tela do código, e um código errado é recusado (só
    no desktop, por causa do limite da API);
  - recuperação de senha pelo link do e-mail.
- `client.spec.ts` (com o cliente da rodada):
  - favoritar e desfavoritar; endereço; telefone;
  - quantidade no carrinho e esvaziar;
  - cupom inexistente recusado;
  - compra com cupom e PIX, depois cancelada; compra com cartão, paga;
  - a sessão continua depois do F5.
- `account.spec.ts` (com um cliente só dele): trocar o nome, a senha e o e-mail (que encerra a
  sessão); salvar, renomear e excluir um cartão; desativar a conta e reativá-la pelo aviso.
- `after-sales.spec.ts` (com um cliente só dele, a partir de um pedido entregue): o cliente avalia
  o veículo e pede devolução; o administrador aprova a devolução e remove a avaliação com motivo.
- `admin.spec.ts`:
  - painel com os totais, a legenda das categorias e o PDF; a sessão continua depois do F5;
  - produto: criar com ficha técnica e imagem, editar e excluir; reordenar e excluir imagens;
    tirar um produto da coleção (inativo) e trazer de volta;
  - categoria: criar, renomear e excluir; cupom: criar, desativar e excluir;
  - pedido pago: passar para "A caminho" e cancelar; confirmar o recebimento de um PIX;
  - bloquear e desbloquear cliente; criar e desativar administrador;
  - avaliações de um produto, escolhendo pelo teclado.
- `cleanup.teardown.ts`: roda por último e desativa o cliente da rodada.

## Dados

- Tudo que os testes criam leva a marca `E2E…` (cupons, categorias, produtos, e-mails
  `e2e…@teste.com`). Cada arquivo apaga o que criou, mesmo quando um teste falha no meio.
- O que a API não deixa apagar fica **desativado**:
  - cupom já usado num pedido;
  - administrador;
  - conta de cliente (a API apaga os dados pessoais depois de 30 dias).
- As compras usam o Zipline S (produto 8) e são canceladas ou devolvidas no fim, então o estoque
  volta.
- A troca de status de produto usa o Altitude 300 (produto 10), que volta a ficar ativo no fim:
  produto que já mudou de status não pode ser excluído (o histórico aponta para ele), então o
  teste não cria um produto novo para isso.
- Os testes rodam um por vez (`workers: 1`): todos dividem o mesmo banco e os mesmos limites da API.

## Cuidados

- **Limites por IP da API:**
  - 10 códigos de confirmação errados por hora;
  - 3 reenvios de código por hora.

  Cada rodada gasta um código errado e nenhum reenvio. Passando do limite, a API recusa até o
  código certo, e o cadastro do `auth.setup.ts` falha com "Muitos códigos errados seguidos".
  Espere a hora fechar ou reinicie o container da API, que zera a contagem.

- **Login:** cada teste entra pela tela de login, em vez de reaproveitar uma sessão salva. O
  refresh token da API muda a cada uso, então um cookie salvo só valeria para um teste.
