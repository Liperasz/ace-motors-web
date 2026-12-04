import { Component } from '@angular/core';
import { Routes } from '@angular/router';

// componente provisório, substituído quando a funcionalidade for construída
@Component({
  selector: 'am-showcase-placeholder',
  template: '<p>Home</p>',
})
class ShowcasePlaceholder {}

export const SHOWCASE_ROUTES: Routes = [{ path: '', component: ShowcasePlaceholder }];
