import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StageComponent } from '../../shared/stage/stage.component';

@Component({
  selector: 'am-not-authorized-page',
  imports: [RouterLink, StageComponent],
  template: `
    <am-stage [src]="null" size="hero" [lightUp]="true">
      <div stageTitle class="lost">
        <h1 class="lost__title">
          <span class="mask-line"><span>Esta área é reservada.</span></span>
        </h1>
        <p class="lost__text">Ela não faz parte do acesso da sua conta.</p>
        <div class="form-actions lost__actions">
          <a class="button" routerLink="/">Voltar ao início</a>
        </div>
      </div>
    </am-stage>
  `,
  styleUrl: './lost.scss',
})
export class NotAuthorizedPage {}
