import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StageComponent } from '../../shared/stage/stage.component';

@Component({
  selector: 'am-not-found-page',
  imports: [RouterLink, StageComponent],
  template: `
    <am-stage [src]="null" size="hero">
      <div stageTitle class="not-found">
        <h1>Este veículo saiu da nossa coleção, ou nunca esteve nela.</h1>
        <a class="not-found__link" routerLink="/colecao">Ver a coleção</a>
      </div>
    </am-stage>
  `,
  styles: `
    .not-found {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2rem;
      padding: 2rem 1.5rem;
      text-align: center;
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
