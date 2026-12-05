/** Seção do painel; `roles` vazio significa que qualquer administrador enxerga. */
export interface AdminSection {
  path: string;
  label: string;
  roles: string[];
}

/** Seções na ordem em que aparecem no menu lateral. */
export const ADMIN_SECTIONS: AdminSection[] = [
  { path: 'painel', label: 'Painel', roles: ['ROLE_VIEW_REPORTS'] },
  { path: 'pedidos', label: 'Pedidos', roles: ['ROLE_SEARCH_ORDER'] },
  { path: 'produtos', label: 'Produtos', roles: [] },
  { path: 'categorias', label: 'Categorias', roles: [] },
  { path: 'clientes', label: 'Clientes', roles: ['ROLE_SEARCH_CLIENT'] },
  { path: 'cupons', label: 'Cupons', roles: ['ROLE_SEARCH_COUPON'] },
  { path: 'avaliacoes', label: 'Avaliações', roles: [] },
  { path: 'administradores', label: 'Administradores', roles: ['ROLE_SEARCH_ADMINISTRATOR'] },
];

/** Seções que a pessoa pode ver, segundo a função de permissão informada. */
export function visibleAdminSections(
  hasPermission: (...roles: string[]) => boolean,
): AdminSection[] {
  return ADMIN_SECTIONS.filter(
    (section) => section.roles.length === 0 || hasPermission(...section.roles),
  );
}
