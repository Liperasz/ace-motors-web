import { Component } from '@angular/core';
import { Routes } from '@angular/router';

// componente provisório, substituído quando a funcionalidade for construída
@Component({
  selector: 'am-product-placeholder',
  template: '<p>Veículo</p>',
})
class ProductPlaceholder {}

export const PRODUCT_ROUTES: Routes = [{ path: '', component: ProductPlaceholder }];
