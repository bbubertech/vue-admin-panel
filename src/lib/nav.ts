export interface NavItem {
  label: string
  to: string
  icon: 'home' | 'customers' | 'users' | 'audit' | 'import' | 'plan'
  permission?: string
}

export const navItems: NavItem[] = [{ label: 'Overview', to: '/', icon: 'home' }]
