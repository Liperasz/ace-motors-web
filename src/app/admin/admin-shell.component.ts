import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { visibleAdminSections } from './admin.models';

@Component({
  selector: 'am-admin-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="admin">
      <nav class="admin__nav" aria-label="Painel administrativo">
        @for (section of sections(); track section.path) {
          <a
            class="admin__link"
            [routerLink]="['/admin', section.path]"
            routerLinkActive="admin__link--active"
          >
            {{ section.label }}
          </a>
        }
      </nav>

      <!-- o <main> da página já vem do layout do site; aqui é só a coluna do conteúdo -->
      <div class="admin__content">
        <router-outlet />
      </div>
    </div>
  `,
  styleUrl: './admin-shell.component.scss',
})
export class AdminShellComponent {
  private readonly authService = inject(AuthService);

  protected readonly sections = computed(() =>
    visibleAdminSections((...roles) => this.authService.hasPermission(...roles)),
  );
}
