# 02 - Expor o `Retry-After` no CORS

**Situação:** Feita (API)

## Como está hoje
O `CorsConfig` expõe apenas o cabeçalho `Location`. Depois de 5 senhas erradas a API responde `429` com o `Retry-After`, porém o navegador esconde esse cabeçalho do JavaScript.

## Por que o frontend precisa
A tela de login deveria dizer exatamente quando dá pra tentar de novo (uma contagem regressiva), invés de mostrar uma mensagem vaga.

## Sugestão de mudança
Em `config/security/CorsConfig.java`:
`configuration.setExposedHeaders(List.of(HttpHeaders.LOCATION, HttpHeaders.RETRY_AFTER));`

## Como ficou na API
- `CorsConfig` expõe `Location`, `Retry-After` e `Content-Disposition`.
