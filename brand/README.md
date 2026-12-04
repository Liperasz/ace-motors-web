# Ace Motors — Brand Kit Vetorial (SVG)

Todas as 14 variações foram construídas **100% em caminhos vetoriais (paths)**, sem dependência de fontes externas — garantindo renderização idêntica em qualquer navegador, sistema operacional ou editor vetorial (Figma, Inkscape, Illustrator).

## Paleta de Cores Oficial

| Token | Hex | Uso |
|---|---|---|
| Charcoal Principal | `#202328` | Logo e tipografia em modo claro |
| Ace Navy | `#0F2D51` | Diamante de destaque (modo claro) |
| Platinum White | `#F8FAFC` | Logo e tipografia em modo escuro |
| Electric Sapphire | `#3B82F6` | Diamante e linhas futuristas (modo escuro) |
| Obsidian Background | `#0A0E17` | Fundo dark luxury (avatares e banners) |

## Dicas Rápidas de Integração

### Angular (`ace-motors-web`)
- **Favicon:** copie `09-favicon.svg` para `public/favicon.svg` (ou `src/favicon.svg`) e adicione no `index.html`:
  ```html
  <link rel="icon" type="image/svg+xml" href="favicon.svg" />
  ```
- **Navbar:** use `03-logo-horizontal-light.svg` ou `04-logo-horizontal-dark.svg` com `height="40"`.

### Spring Boot — E-mails Transacionais (`ace-motors-api`)
- **Nota de compatibilidade:** alguns clientes de e-mail legados (como Outlook Desktop e Gmail web) bloqueiam `<img src="...svg">` diretamente.
- Os arquivos `12-email-banner-dark.svg` e `13-email-banner-light.svg` já estão na largura padrão de e-mail (**600×180 px**). Para compatibilidade universal em e-mails, basta exportá-los para PNG em 2× (`1200×360 px`) no Inkscape/rsvg-convert (`rsvg-convert -w 1200 12-email-banner-dark.svg -o email-banner-dark.png`) mantendo o SVG como arquivo-mestre vetorial.
