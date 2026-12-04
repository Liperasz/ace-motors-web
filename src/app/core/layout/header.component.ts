import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'am-header',
  imports: [RouterLink, CdkMenu, CdkMenuItem, CdkMenuTrigger],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  protected readonly authService = inject(AuthService);

  protected readonly firstName = computed(
    () => this.authService.profile()?.name.split(' ')[0] ?? '',
  );

  protected logout(): void {
    void this.authService.logout();
  }
}
