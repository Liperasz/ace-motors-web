import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'am-not-found-page',
  imports: [RouterLink],
  template: `
    <section class="not-found">
      <img class="not-found__symbol" src="/brand/11-symbol-only-dark.svg" alt="" width="120" />
      <h1>Este veículo saiu da nossa coleção, ou nunca esteve nela.</h1>
      <a class="not-found__link" routerLink="/colecao">Ver a coleção</a>
    </section>
  `,
  styles: `
    .not-found {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2rem;
      min-height: 70vh;
      padding: 4rem 1.5rem;
      text-align: center;
    }

    .not-found__symbol {
      opacity: 0.3;
    }

    h1 {
      max-width: 22ch;
      font-size: var(--display-md);
    }

    .not-found__link {
      padding: 0.75rem 1.75rem;
      border: 1px solid var(--gold-line);
      text-decoration: none;
      letter-spacing: 0.04em;
    }
  `,
})
export class NotFoundPage {}
