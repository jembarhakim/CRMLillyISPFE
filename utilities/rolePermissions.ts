// Role-based permissions and menu configuration
export interface MenuItem {
  label: string
  icon: string
  link: string
  feature?: string
  roles?: string[] // Keep for backward compatibility
  description?: string
}

export interface RoleConfig {
  name: string
  displayName: string
  description: string
  permissions: string[]
}

// Define all available roles
// ADMIN role no longer exists - SUPERADMIN is the only admin role
export const ROLES = {
  SUPERADMIN: 'SUPERADMIN',
  CUSTOMER_SERVICE: 'CUSTOMER_SERVICE', 
  NOC: 'NOC',
  TECHNICIAN: 'TECHNICIAN',
  FINANCE: 'FINANCE',
  MANAJEMEN: 'MANAJEMEN',
  SIDEKEEPER: 'SIDEKEEPER'
} as const

// Role mapping to handle backend role names (with spaces) to frontend role names (with underscores)
// ADMIN role no longer exists in the system
// SUPERADMIN is the only admin role with full permissions
export const ROLE_MAPPING: Record<string, string> = {
  'CUSTOMER SERVICE': 'CUSTOMER_SERVICE',
  'CUSTOMER_SERVICE': 'CUSTOMER_SERVICE',
  'SUPERADMIN': 'SUPERADMIN', // SUPERADMIN is the only admin role
  'ADMIN': 'SUPERADMIN',
  'NOC': 'NOC',
  'TECHNICIAN': 'TECHNICIAN',
  'TEKNISI': 'TECHNICIAN',
  'FINANCE': 'FINANCE',
  'KEUANGAN': 'FINANCE',
  'MANAJEMEN': 'MANAJEMEN',
  'MANAGEMENT': 'MANAJEMEN',
  'MANAGER': 'MANAJEMEN',
  'SIDEKEEPER': 'SIDEKEEPER'
}

// Function to normalize role names
export function normalizeRole(role: string): string {
  const key = (role || '').trim().toUpperCase()
  return ROLE_MAPPING[key] || ROLE_MAPPING[role] || role
}

// Role configurations
// ADMIN role no longer exists - SUPERADMIN is the only admin role
export const ROLE_CONFIGS: Record<string, RoleConfig> = {
  [ROLES.SUPERADMIN]: {
    name: ROLES.SUPERADMIN,
    displayName: 'Super Administrator',
    description: 'Full system access with elevated privileges',
    permissions: ['*'] // All permissions
  },
  [ROLES.CUSTOMER_SERVICE]: {
    name: ROLES.CUSTOMER_SERVICE,
    displayName: 'Customer Service',
    description: 'Customer management and ticket handling',
    permissions: [
      'dashboard:view',
      'customer:manage',
      'customer:view',
      'area:view',
      'area:manage',
      'report:view',
      'internet_package:view',
      'internet_package:manage',
      'assets:view',
      'assets:manage',
      'company:view',
      'company:manage',
      'invoice:view',
      'transaction:view',
      'tickets:view',
      'tickets:manage',
      'tickets:create',
    ]
  },
  [ROLES.NOC]: {
    name: ROLES.NOC,
    displayName: 'Network Operations Center',
    description: 'Network monitoring and technical support',
    permissions: [
      'dashboard:view',
      'customer:view',
      'report:view',
      'tickets:view',
      'tickets:manage',
      'mikrotik:manage',
    ]
  },
  [ROLES.TECHNICIAN]: {
    name: ROLES.TECHNICIAN,
    displayName: 'Technician',
    description: 'Field work and technical resolution',
    permissions: [
      'dashboard:view',
      'customer:view',
      'tickets:view',
      'tickets:manage',
    ]
  },
  [ROLES.FINANCE]: {
    name: ROLES.FINANCE,
    displayName: 'Finance',
    description: 'Financial management, invoice approval, and cash reporting',
    permissions: [
      'dashboard:view',
      'customer:view',
      'report:view',
      'invoice:view',
      'invoice:manage',
      'transaction:view',
      'transaction:manage',
      'account:manage',
      'field_payment:close',
      'audit_log:view',
    ]
  },
  [ROLES.MANAJEMEN]: {
    name: ROLES.MANAJEMEN,
    displayName: 'Manajemen',
    description: 'Executive monitoring, financial oversight, and audit log review',
    permissions: [
      'dashboard:view',
      'customer:view',
      'report:view',
      'invoice:view',
      'transaction:view',
      'tickets:view',
      'b2b:view',
      'audit_log:view',
    ]
  }
}

// Main navigation menu with role-based permissions
export const MAIN_MENU: MenuItem[] = [
  {
    label: 'Dashboard',
    icon: 'heroicons:home',
    link: '/dashboard',
    feature: 'dashboard',
    description: 'Main dashboard overview'
  },
  {
    label: 'Proyek B2B',
    icon: 'heroicons:briefcase',
    link: '/dashboard/b2b-project',
    roles: [ROLES.SUPERADMIN, ROLES.CUSTOMER_SERVICE, ROLES.FINANCE, ROLES.MANAJEMEN],
    description: 'Proyek borongan B2B, penawaran, termin, dan BAST'
  },
  {
    label: 'Customer',
    icon: 'heroicons:user-circle',
    link: '/dashboard/customer',
    feature: 'customer',
    description: 'Customer management'
  },
  {
    label: 'Peta Pelanggan',
    icon: 'heroicons:map',
    link: '/dashboard/customer-map',
    feature: 'customer',
    description: 'Peta sebaran lokasi pelanggan'
  },
  {
    label: 'Area',
    icon: 'heroicons:map',
    link: '/dashboard/area',
    feature: 'area',
    description: 'Geographic area management'
  },
  {
    label: 'Report',
    icon: 'heroicons:document-text',
    link: '/dashboard/report',
    feature: 'report',
    description: 'System reports and analytics'
  },
  {
    label: 'Internet Package',
    icon: 'heroicons:signal',
    link: '/dashboard/internet-package',
    feature: 'internet_package',
    description: 'Internet package management'
  },
  {
    label: 'MikroTik',
    icon: 'heroicons:server-stack',
    link: '/dashboard/mikrotik',
    roles: [ROLES.SUPERADMIN, ROLES.NOC, ROLES.CUSTOMER_SERVICE],
    description: 'RouterOS user management'
  },
  {
    label: 'News',
    icon: 'heroicons:newspaper',
    link: '/dashboard/news',
    feature: 'news',
    description: 'News article management'
  },
  {
    label: 'Assets',
    icon: 'heroicons:archive-box',
    link: '/dashboard/asset',
    feature: 'assets',
    description: 'Asset inventory management'
  },
  {
    label: 'Company',
    icon: 'heroicons:building-office',
    link: '/dashboard/companies',
    feature: 'company',
    description: 'Company management'
  },
  {
    label: 'Invoice',
    icon: 'heroicons:currency-dollar',
    link: '/dashboard/invoice',
    feature: 'invoice',
    description: 'Invoice management'
  },
  {
    label: 'Recurring Invoices',
    icon: 'heroicons:arrow-path',
    link: '/dashboard/recurring-invoice',
    feature: 'invoice',
    description: 'Recurring invoice management'
  },
  {
    label: 'WhatsApp Notifications',
    icon: 'heroicons:chat-bubble-left-right',
    link: '/dashboard/notifications',
    feature: 'invoice',
    description: 'WhatsApp templates, delivery queue, and billing reminders'
  },
  {
    label: 'Transaction',
    icon: 'heroicons:credit-card',
    link: '/dashboard/transaction',
    feature: 'transaction',
    description: 'Financial transactions'
  },
  {
    label: 'Tickets',
    icon: 'heroicons:ticket',
    link: '/dashboard/tickets',
    feature: 'tickets',
    description: 'Support ticket management'
  },
  {
    label: 'Setoran Lapangan',
    icon: 'heroicons:banknotes',
    link: '/dashboard/field-payment',
    roles: [ROLES.SUPERADMIN, ROLES.FINANCE, ROLES.TECHNICIAN],
    description: 'Penagihan tunai teknisi lapangan & closing kasir harian'
  },
  {
    label: 'Pengajuan Layanan',
    icon: 'heroicons:arrows-right-left',
    link: '/dashboard/service-requests',
    roles: [ROLES.SUPERADMIN, ROLES.CUSTOMER_SERVICE, ROLES.MANAJEMEN],
    description: 'Antrean persetujuan upgrade, downgrade, dan relokasi pelanggan'
  },
  {
    label: 'Mutasi Stok Lokasi',
    icon: 'heroicons:truck',
    link: '/dashboard/asset/stock-transfer',
    roles: [ROLES.SUPERADMIN, ROLES.CUSTOMER_SERVICE, ROLES.TECHNICIAN, ROLES.NOC, ROLES.MANAJEMEN],
    description: 'Saldo & transfer stok barang antara gudang utama dan teknisi'
  },
  {
    label: 'Audit Log',
    icon: 'heroicons:clipboard-document-list',
    link: '/dashboard/audit-logs',
    roles: [ROLES.SUPERADMIN, ROLES.MANAJEMEN, ROLES.FINANCE],
    description: 'Riwayat append-only perubahan data sistem'
  },
  {
    label: 'Topologi & ODP',
    icon: 'heroicons:share',
    link: '/dashboard/topology',
    roles: [ROLES.SUPERADMIN, ROLES.NOC, ROLES.TECHNICIAN, ROLES.CUSTOMER_SERVICE, ROLES.MANAJEMEN],
    description: 'Pohon topologi Server-OLT-ODC-ODP, kapasitas port ODP & redaman optik'
  },
  {
    label: 'Insiden Massal',
    icon: 'heroicons:exclamation-triangle',
    link: '/dashboard/incidents',
    roles: [ROLES.SUPERADMIN, ROLES.NOC, ROLES.CUSTOMER_SERVICE, ROLES.MANAJEMEN, ROLES.TECHNICIAN],
    description: 'Deteksi gangguan massal, broadcast pelanggan & input ETA'
  },
  {
    label: 'Dashboard Eksekutif',
    icon: 'heroicons:presentation-chart-line',
    link: '/dashboard/executive',
    roles: [ROLES.SUPERADMIN, ROLES.MANAJEMEN, ROLES.FINANCE],
    description: 'KPI bisnis ISP: MRR, ARPU, Churn Rate & breakdown Area/OLT'
  },
  {
    label: 'Pusat Bantuan FAQ',
    icon: 'heroicons:question-mark-circle',
    link: '/dashboard/faq',
    roles: [ROLES.SUPERADMIN, ROLES.CUSTOMER_SERVICE, ROLES.NOC, ROLES.MANAJEMEN],
    description: 'Manajemen artikel FAQ & panduan asisten mandiri pelanggan'
  },
  {
    label: 'User Management',
    icon: 'heroicons:users',
    link: '/dashboard/user-management',
    feature: 'user_management',
    description: 'User and role management'
  }
]

// Utility functions for role-based access control
export function hasPermission(userRole: string, permission: string): boolean {
  // Check original role first (for SUPERADMIN), then normalized role
  let roleConfig = ROLE_CONFIGS[userRole]
  if (!roleConfig) {
    const normalizedRole = normalizeRole(userRole)
    roleConfig = ROLE_CONFIGS[normalizedRole]
  }
  if (!roleConfig) return false
  
  // Admin has all permissions
  if (roleConfig.permissions.includes('*')) return true
  
  return roleConfig.permissions.includes(permission)
}

export function canAccessMenu(userRole: string, menuItem: MenuItem): boolean {
  // If no roles specified, allow access
  if (!menuItem.roles || menuItem.roles.length === 0) {
    return true
  }
  
  return menuItem.roles.includes(userRole)
}

export function canAccessMenuByFeature(featurePermissions: Record<string, number>, menuItem: MenuItem): boolean {
  // If no feature specified, allow access
  if (!menuItem.feature) {
    return true
  }
  
  // Check if user has permission for this feature (can_access = 1)
  return featurePermissions[menuItem.feature] === 1
}

export function getMenuForRole(userRole: string): MenuItem[] {
  const normalizedRole = normalizeRole(userRole)
  return MAIN_MENU.filter(item => canAccessMenu(normalizedRole, item))
}

export function getMenuForFeaturePermissions(featurePermissions: Record<string, number>, userRole?: string): MenuItem[] {
  const normalizedRole = userRole ? normalizeRole(userRole) : ''
  const menu = MAIN_MENU.filter(item => {
    const roleAllowed = !item.roles || item.roles.length === 0 || (normalizedRole !== '' && item.roles.includes(normalizedRole))
    if (!item.feature) {
      return roleAllowed
    }
    if (normalizedRole === ROLES.SUPERADMIN) {
      return roleAllowed
    }
    if (normalizedRole === ROLES.MANAJEMEN && ['dashboard', 'customer', 'report', 'invoice', 'transaction'].includes(item.feature)) {
      return roleAllowed
    }
    return canAccessMenuByFeature(featurePermissions, item) && roleAllowed
  })
  const newsItem = MAIN_MENU.find(item => item.feature === 'news')

  if (featurePermissions.news === undefined && newsItem && normalizedRole !== ROLES.MANAJEMEN) {
    menu.push(newsItem)
  }

  return menu
}

export function getRoleDisplayName(role: string): string {
  // Check original role first for SUPERADMIN, then fall back to normalized
  if (ROLE_CONFIGS[role]) {
    return ROLE_CONFIGS[role].displayName
  }
  const normalizedRole = normalizeRole(role)
  return ROLE_CONFIGS[normalizedRole]?.displayName || role
}

export function getRoleDescription(role: string): string {
  // Check original role first for SUPERADMIN, then fall back to normalized
  if (ROLE_CONFIGS[role]) {
    return ROLE_CONFIGS[role].description
  }
  const normalizedRole = normalizeRole(role)
  return ROLE_CONFIGS[normalizedRole]?.description || ''
}
