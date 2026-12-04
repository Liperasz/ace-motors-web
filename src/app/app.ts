import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from './core/layout/footer.component';
import { HeaderComponent } from './core/layout/header.component';
import { InactiveNoticeComponent } from './core/layout/inactive-notice.component';
import { ToastOutletComponent } from './core/toast/toast-outlet.component';

@Component({
  imports: [
    RouterOutlet,
    HeaderComponent,
    InactiveNoticeComponent,
    FooterComponent,
    ToastOutletComponent,
  ],
  selector: 'am-root',
  styleUrl: './app.scss',
  template: `
    <am-header />
    <am-inactive-notice />
    <main class="main"><router-outlet /></main>
    <am-footer />
    <am-toast-outlet />
  `,
})
export class App {}
