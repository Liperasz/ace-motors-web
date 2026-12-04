import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StageComponent } from '../../shared/stage/stage.component';

@Component({
  selector: 'am-not-found-page',
  imports: [RouterLink, StageComponent],
  template: `
    <am-stage [src]="null" size="hero" [lightUp]="true">
      <div stageTitle class="lost">
        <h1 class="lost__title">
          <span class="mask-line"><span>Este veículo saiu da nossa coleção,</span></span>
          <span class="mask-line"><span>ou nunca esteve nela.</span></span>
        </h1>
        <div class="form-actions lost__actions">
          <a class="button" routerLink="/colecao">Ver a coleção</a>
          <a class="link-underline" routerLink="/">Voltar ao início</a>
        </div>
      </div>
    </am-stage>
  `,
  styleUrl: './lost.scss',
})
export class NotFoundPage {}
