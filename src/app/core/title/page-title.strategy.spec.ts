import { Title } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Component } from '@angular/core';
import { PageTitleStrategy } from './page-title.strategy';

@Component({ template: '' })
class BlankComponent {}

describe('PageTitleStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'com-titulo', title: 'Coleção', component: BlankComponent },
          { path: 'sem-titulo', component: BlankComponent },
        ]),
        { provide: TitleStrategy, useClass: PageTitleStrategy },
      ],
    });
  });

  it('appends the brand to the route title', async () => {
    await RouterTestingHarness.create('/com-titulo');

    expect(TestBed.inject(Title).getTitle()).toBe('Coleção | Ace Motors');
  });

  it('uses only the brand when the route has no title', async () => {
    await RouterTestingHarness.create('/sem-titulo');

    expect(TestBed.inject(Title).getTitle()).toBe('Ace Motors');
    expect(TestBed.inject(Router).url).toBe('/sem-titulo');
  });
});
