/** What each plan includes, shown on the plan page. Mirrors the API's plan seeder. */
export const plans = [
  {
    slug: 'starter',
    name: 'Starter',
    price: 'Free',
    lines: ['100 customers', '3 team members', 'Customer list and search'],
  },
  {
    slug: 'growth',
    name: 'Growth',
    price: '$49 a month',
    lines: [
      '5,000 customers',
      '15 team members',
      'Audit log',
      'Bulk import and export',
      '3 webhooks',
    ],
  },
  {
    slug: 'enterprise',
    name: 'Enterprise',
    price: '$199 a month',
    lines: ['Unlimited customers and members', 'Everything in Growth', 'Unlimited webhooks'],
  },
] as const

export const featureLabels: Record<string, string> = {
  customers: 'Customers',
  users: 'Team members',
  audit_log: 'Audit log',
  bulk_import: 'Bulk import and export',
  webhooks: 'Webhooks',
}
