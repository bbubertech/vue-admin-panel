export interface NavItem {
  label: string
  to: string
  icon: 'home' | 'customers' | 'users' | 'audit' | 'import' | 'plan'
  permission?: string
}

export const navItems: NavItem[] = [
  { label: 'Overview', to: '/', icon: 'home' },
  { label: 'Customers', to: '/customers', icon: 'customers', permission: 'customers.view' },
  { label: 'Team', to: '/team', icon: 'users', permission: 'users.view' },
  { label: 'Audit log', to: '/audit-log', icon: 'audit', permission: 'audit.view' },
  { label: 'Import and export', to: '/imports', icon: 'import', permission: 'imports.manage' },
  { label: 'Plan', to: '/plan', icon: 'plan' },
]
