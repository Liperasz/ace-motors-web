import { Component } from '@angular/core';
import { Routes } from '@angular/router';

// componente provisório, substituído quando a funcionalidade for construída
@Component({
  selector: 'am-catalog-placeholder',
  template: '<p>Coleção</p>',
})
class CatalogPlaceholder {}

export const CATALOG_ROUTES: Routes = [{ path: '', component: CatalogPlaceholder }];
