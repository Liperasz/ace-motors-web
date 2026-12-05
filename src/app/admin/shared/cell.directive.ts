import { Directive, inject, input, TemplateRef } from '@angular/core';

/** Marca um `ng-template` como o conteúdo da célula de uma coluna da tabela. */
@Directive({ selector: 'ng-template[amCell]' })
export class CellDirective {
  readonly key = input.required<string>({ alias: 'amCell' });
  readonly template = inject<TemplateRef<{ $implicit: unknown }>>(TemplateRef);
}
