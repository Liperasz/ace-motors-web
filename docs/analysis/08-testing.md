# 8. Testes

O site tem dois níveis de teste: **de componente**, rápidos e com a API simulada, e **de ponta a ponta**, num navegador de verdade falando com a API de verdade.

## 8.1 Testes de componente (Vitest)

- **Como rodar:** `npx ng test --watch=false` (o builder `@angular/build:unit-test`, com Vitest e jsdom).
- **Tamanho:** 97 arquivos `*.spec.ts`, 577 testes. Rodada de 2026-12-08: todos passando, em cerca de 8 segundos.
- **Como funcionam:** cada teste monta o componente ou o serviço com o `TestBed` e responde às requisições com o `HttpTestingController`, sem rede e sem API.

| Área                                | Arquivos | Exemplos do que é conferido                                                                                                                                                                                   |
| ----------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/`                             | 13       | Interceptor (Bearer só para a API, renovação única no 401, nada no 403), guardas, `AuthService` (codificação do formulário, permissões do JWT), tratamento de erros, contagem do `Retry-After`, título da aba |
| `shared/`                           | 9        | Validadores (72 bytes, CEP, telefone, Luhn, confirmação de senha), erro de campo, prazo de pagamento                                                                                                          |
| `auth/`                             | 5        | Login com redirecionamento, e-mail não confirmado, cadastro, código, recuperação de senha                                                                                                                     |
| `catalog/`, `product/`, `showcase/` | 11       | Filtros na URL, parâmetros enviados à API, galeria, avaliações e "avaliar meu..."                                                                                                                             |
| `cart/`, `checkout/`, `orders/`     | 13       | Quantidade, etapas do checkout, 409 de preço alterado, PIX, cartão, forma salva, cancelamento, devolução, linha do tempo                                                                                      |
| `account/`                          | 10       | Perfil (troca de e-mail e senha encerram a sessão), endereços, telefones, pagamentos salvos, favoritos, desativação                                                                                           |
| `admin/`                            | 34       | Seções por permissão, tabelas e paginação, formulários de produto, categoria, cupom e administrador, galeria (tipo e tamanho), relatórios e PDF, moderação, guarda de alterações não salvas                   |
| raiz                                | 2        | Rotas e componente principal                                                                                                                                                                                  |

## 8.2 Testes de ponta a ponta (Playwright)

- **Como rodar:** com a API em container (`docker compose --profile full up -d --build` no repositório da API, que manda os e-mails para o Mailpit), `npm run e2e`. O site sobe sozinho se não estiver no ar. Detalhes em [`e2e/README.md`](../../e2e/README.md).
- **Dois tamanhos de tela:** `chromium` (desktop, todos os arquivos) e `mobile` (Pixel 7, os fluxos de quem compra).
- **Dados próprios:** a rodada cria um cliente pelo próprio cadastro do site, confirma o e-mail lendo o código no Mailpit e, no fim, desativa a conta. Tudo que os testes criam leva a marca `E2E` e é apagado (ou desativado, quando a API não deixa apagar) mesmo se um teste falhar.

| Arquivo               | Testes     | Cobre                                                                                                                               |
| --------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `auth.setup.ts`       | preparação | Cadastro e confirmação do e-mail do cliente da rodada                                                                               |
| `visitor.spec.ts`     | 7          | Vitrine, busca, filtros, página do veículo, carrinho sem login, senha errada, rotas protegidas, código errado, recuperação de senha |
| `client.spec.ts`      | 8          | Favoritos, endereço, telefone, carrinho, cupom recusado, compra com cupom e PIX cancelada, compra com cartão, sessão após F5        |
| `account.spec.ts`     | 5          | Troca de nome, senha e e-mail; cartão salvo; desativar e reativar                                                                   |
| `after-sales.spec.ts` | 4          | Avaliação, devolução, aprovação pelo administrador, moderação                                                                       |
| `admin.spec.ts`       | 11         | Painel e PDF, produto com ficha e imagens, status, categoria, cupom, pedido, PIX, cliente, administrador, avaliações                |
| `cleanup.teardown.ts` | limpeza    | Desativa o cliente da rodada                                                                                                        |

Os testes rodam um por vez: todos dividem o mesmo banco e os mesmos limites por IP da API.

## 8.3 O que não é testado automaticamente

- A aparência (cores, espaçamentos, animações) é conferida a olho; não há teste de comparação de imagens.
- A acessibilidade não tem verificação automática (como axe). Os testes de ponta a ponta encontram os elementos pelo papel e pelo nome acessível, e um deles escolhe opções pelo teclado, mas isso não substitui uma auditoria.
