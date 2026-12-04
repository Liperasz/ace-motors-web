import { Component } from '@angular/core';

@Component({
  selector: 'am-footer',
  template: `
    <footer class="footer">
      <img src="/brand/06-wordmark-only-dark.svg" alt="Ace Motors" height="20" />
      <p>© Ace Motors</p>
      <a href="mailto:concierge@acemotors.example">concierge@acemotors.example</a>
    </footer>
  `,
  styles: `
    :host {
      display: block;
      border-top: 1px solid color-mix(in srgb, var(--gold-line) 35%, transparent);
    }

    .footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 2rem clamp(1rem, 4vw, 3rem);
      font-size: var(--step--1);

      img {
        height: 20px;
        width: auto;
      }

      p {
        margin: 0;
      }
    }
  `,
})
export class FooterComponent {}
