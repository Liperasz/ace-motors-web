import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'am-not-authorized-page',
  imports: [RouterLink],
  template: `
    <section class="not-authorized">
      <h1>Esta área é reservada.</h1>
      <a class="not-authorized__link" routerLink="/">Voltar ao início</a>
    </section>
  `,
  styles: `
    .not-authorized {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2rem;
      min-height: 70vh;
      padding: 4rem 1.5rem;
      text-align: center;
    }

    .not-authorized__link {
      padding: 0.75rem 1.75rem;
      border: 1px solid var(--gold-line);
      text-decoration: none;
      letter-spacing: 0.04em;
    }
  `,
})
export class NotAuthorizedPage {}
