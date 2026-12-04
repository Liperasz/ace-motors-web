import { Component, input } from '@angular/core';

/** Moldura das telas de acesso: um palco com a marca à esquerda e o formulário à direita. */
@Component({
  selector: 'am-auth-layout',
  template: `
    <div class="auth">
      <div class="auth__stage" aria-hidden="true">
        <div class="auth__beam"></div>
        <div class="auth__pool"></div>
        <img class="auth__symbol" src="/brand/11-symbol-only-dark.svg" alt="" />
        <p class="auth__line">{{ line() }}</p>
      </div>

      <div class="auth__panel">
        <ng-content />
      </div>
    </div>
  `,
  styleUrl: './auth-layout.component.scss',
})
export class AuthLayoutComponent {
  readonly line = input.required<string>();
}
