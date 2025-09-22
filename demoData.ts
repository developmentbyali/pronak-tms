// FIX: Added Shift to type imports to resolve a missing member error.
import type { Customer, Personnel, Vehicle, Load, Invoice, Expense, MaintenanceLog, Document, User, Role, Permission, Supplier, Shipper, FinancialAccount, Transaction, FuelLog, PersonnelPayment, PersonnelStatement, InvoiceItem, ExpenseCategory, Shift, Settings, PromissoryNote } from './types';

const allPermissions: Permission[] = [
    'dashboard:view',
    'loads:view', 'loads:create', 'loads:edit', 'loads:delete',
    'customers:view', 'customers:create', 'customers:edit', 'customers:delete',
    'suppliers:view', 'suppliers:create', 'suppliers:edit', 'suppliers:delete',
    'shippers:view', 'shippers:create', 'shippers:edit', 'shippers:delete',
    'accounting:view', 'accounting:create', 'accounting:edit', 'accounting:delete',
    'promissory-notes:view', 'promissory-notes:create', 'promissory-notes:edit', 'promissory-notes:delete',
    'fuel:view', 'fuel:create', 'fuel:edit', 'fuel:delete',
    'payroll:view', 'payroll:create', 'payroll:edit', 'payroll:delete',
    'drivers:view', 'drivers:create', 'drivers:edit', 'drivers:delete',
    'vehicles:view', 'vehicles:create', 'vehicles:edit', 'vehicles:delete',
    'invoices:view', 'invoices:create', 'invoices:edit', 'invoices:delete',
    'expenses:view', 'expenses:create', 'expenses:edit', 'expenses:delete',
    'maintenance:view', 'maintenance:create', 'maintenance:edit', 'maintenance:delete',
    'documents:view', 'documents:create', 'documents:edit', 'documents:delete',
    'analytics:view',
    'crm:view',
    'settings:company', 'settings:users'
];

export const defaultRoles: Role[] = [
    {
        id: 'role-super-admin',
        name: 'Süper Admin',
        permissions: allPermissions,
        createdAt: new Date().toISOString()
    },
    {
        id: 'role-admin',
        name: 'Admin',
        permissions: allPermissions,
        createdAt: new Date().toISOString()
    },
    {
        id: 'role-operasyon',
        name: 'Operasyon',
        permissions: [
            'dashboard:view',
            'loads:view', 'loads:create', 'loads:edit', 'loads:delete',
            'customers:view', 'customers:create', 'customers:edit', 'customers:delete',
            'suppliers:view', 'suppliers:create', 'suppliers:edit',
            'shippers:view', 'shippers:create', 'shippers:edit', 'shippers:delete',
            'accounting:view',
            'fuel:view', 'fuel:create', 'fuel:edit',
            'payroll:view',
            'drivers:view', 'drivers:create', 'drivers:edit', 'drivers:delete',
            'vehicles:view', 'vehicles:create', 'vehicles:edit', 'vehicles:delete',
            'maintenance:view', 'maintenance:create', 'maintenance:edit',
            'documents:view', 'documents:create', 'documents:edit',
        ],
        createdAt: new Date().toISOString()
    },
    {
        id: 'role-muhasebe',
        name: 'Muhasebe',
        permissions: [
            'dashboard:view',
            'loads:view',
            'customers:view',
            'suppliers:view', 'suppliers:create', 'suppliers:edit', 'suppliers:delete',
            'accounting:view', 'accounting:create', 'accounting:edit', 'accounting:delete',
            'promissory-notes:view', 'promissory-notes:create', 'promissory-notes:edit', 'promissory-notes:delete',
            'fuel:view', 'fuel:create', 'fuel:edit', 'fuel:delete',
            'payroll:view', 'payroll:create', 'payroll:edit', 'payroll:delete',
            'invoices:view', 'invoices:create', 'invoices:edit', 'invoices:delete',
            'expenses:view', 'expenses:create', 'expenses:edit', 'expenses:delete',
            'analytics:view',
        ],
        createdAt: new Date().toISOString()
    },
    {
        id: 'role-satis',
        name: 'Satış',
        permissions: [
            'dashboard:view',
            'loads:view',
            'customers:view', 'customers:create', 'customers:edit',
            'crm:view',
        ],
        createdAt: new Date().toISOString()
    }
];


export const defaultUsers: User[] = [
    {
        id: 'user-1',
        username: 'superadmin',
        password: btoa('superadmin123'),
        name: 'Süper Admin',
        email: 'superadmin@tms.com',
        roleId: 'role-super-admin',
        // FIX: Added missing status property.
        status: 'Aktif',
        permissions: defaultRoles.find(r => r.id === 'role-super-admin')?.permissions || [],
        createdAt: new Date('2023-01-01T10:00:00Z').toISOString()
    },
    {
        id: 'user-2',
        username: 'admin',
        password: btoa('admin123'),
        name: 'Admin User',
        email: 'admin@tms.com',
        roleId: 'role-admin',
        // FIX: Added missing status property.
        status: 'Aktif',
        permissions: defaultRoles.find(r => r.id === 'role-admin')?.permissions || [],
        createdAt: new Date('2023-01-02T11:00:00Z').toISOString()
    },
    {
        id: 'user-3',
        username: 'operasyon',
        password: btoa('operasyon123'),
        name: 'Operasyon Kullanıcısı',
        email: 'operasyon@tms.com',
        roleId: 'role-operasyon',
        // FIX: Added missing status property.
        status: 'Aktif',
        permissions: defaultRoles.find(r => r.id === 'role-operasyon')?.permissions || [],
        createdAt: new Date('2023-01-03T12:00:00Z').toISOString()
    },
    {
        id: 'user-4',
        username: 'muhasebe',
        password: btoa('muhasebe123'),
        name: 'Muhasebe Kullanıcısı',
        email: 'muhasebe@tms.com',
        roleId: 'role-muhasebe',
        // FIX: Added missing status property.
        status: 'Aktif',
        permissions: defaultRoles.find(r => r.id === 'role-muhasebe')?.permissions || [],
        createdAt: new Date('2023-01-04T13:00:00Z').toISOString()
    },
    {
        id: 'user-5',
        username: 'satis',
        password: btoa('satis123'),
        name: 'Satış Kullanıcısı',
        email: 'satis@tms.com',
        roleId: 'role-satis',
        // FIX: Added missing status property.
        status: 'Aktif',
        permissions: defaultRoles.find(r => r.id === 'role-satis')?.permissions || [],
        createdAt: new Date('2023-01-05T14:00:00Z').toISOString()
    }
];


export const defaultCustomers: Customer[] = [
    { id: 'cust-1', name: 'Arçelik A.Ş.', vkn: '1234567890', phone: '0212 111 2233', email: 'info@arcelik.com', address: 'Sütlüce, Karaağaç Cd. No:2, 34445 Beyoğlu/İstanbul', paymentTerms: 30, creditLimit: 100000, status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'cust-2', name: 'Beko Ticaret', vkn: '0987654321', phone: '0216 222 3344', email: 'contact@beko.com', address: 'Ataşehir, İstanbul', paymentTerms: 45, creditLimit: 150000, status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'cust-3', name: 'Vestel Elektronik', vkn: '1122334455', phone: '0236 333 4455', email: 'info@vestel.com', address: 'Manisa Organize Sanayi Bölgesi, Manisa', paymentTerms: 60, creditLimit: 200000, status: 'Beklemede', createdAt: new Date().toISOString() },
    { id: 'cust-4', name: 'Engelli Müşteri A.Ş.', vkn: '9998887776', phone: '0212 999 8877', email: 'blocked@customer.com', address: 'Blokeli Sanayi Sitesi', paymentTerms: 90, creditLimit: 10000, status: 'Engelli', createdAt: new Date().toISOString() },
];

// FIX: Added defaultExpenseCategories export
export const defaultExpenseCategories: ExpenseCategory[] = [
    { id: 'cat-1', name: 'Yakıt', createdAt: new Date().toISOString() },
    { id: 'cat-2', name: 'Bakım', createdAt: new Date().toISOString() },
    { id: 'cat-3', name: 'Otoyol', createdAt: new Date().toISOString() },
    { id: 'cat-4', name: 'Personel', createdAt: new Date().toISOString() },
    { id: 'cat-5', name: 'Yemek', createdAt: new Date().toISOString() },
    { id: 'cat-6', name: 'Diğer', createdAt: new Date().toISOString() },
];

export const defaultSuppliers: Supplier[] = [
    // FIX: Replaced `category` with `expenseCategoryId` to match the Supplier type.
    { id: 'sup-1', name: 'Opet Akaryakıt', expenseCategoryId: 'cat-1', vkn: '555666777', phone: '0212 505 5555', email: 'info@opet.com.tr', address: 'İstanbul', paymentTerms: 15, creditLimit: 50000, status: 'Aktif', createdAt: new Date().toISOString() },
    // FIX: Replaced `category` with `expenseCategoryId` to match the Supplier type.
    { id: 'sup-2', name: 'Scania Servis', expenseCategoryId: 'cat-2', vkn: '888999000', phone: '0216 123 4567', email: 'servis@scania.com.tr', address: 'Gebze, Kocaeli', paymentTerms: 30, creditLimit: 25000, status: 'Aktif', createdAt: new Date().toISOString() },
];

export const defaultShippers: Shipper[] = [
    { id: 'ship-1', name: 'Horoz Lojistik', vkn: '1010101010', phone: '0212 123 4567', email: 'info@horoz.com.tr', address: 'İstanbul', status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'ship-2', name: 'Ekol Lojistik', vkn: '2020202020', phone: '0216 765 4321', email: 'contact@ekol.com', address: 'Kocaeli', status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'ship-3', name: 'Engelli Nakliyeci', vkn: '3030303030', phone: '0216 333 2211', email: 'blocked@shipper.com', address: 'Yasaklılar Sanayi', status: 'Engelli', createdAt: new Date().toISOString() },
];

export const defaultPersonnel: Personnel[] = [
    { id: 'drv-1', name: 'Ahmet', surname: 'Yılmaz', tc: '11111111111', phone: '0532 111 2233', position: 'Şoför', licenseType: 'E', licenseDate: '2010-05-20', fixedSalary: 25000, hireDate: '2010-05-20', status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'drv-2', name: 'Mehmet', surname: 'Kaya', tc: '22222222222', phone: '0533 222 3344', position: 'Şoför', licenseType: 'E', licenseDate: '2015-08-15', fixedSalary: 24000, hireDate: '2015-08-15', status: 'Beklemede', createdAt: new Date().toISOString() },
    { id: 'drv-3', name: 'Hasan', surname: 'Demir', tc: '33333333333', phone: '0544 333 4455', position: 'Şoför', licenseType: 'C', licenseDate: '2018-01-10', fixedSalary: 22000, hireDate: '2018-01-10', status: 'Çıkışı Yapıldı', terminationDate: '2024-05-01', createdAt: new Date().toISOString() },
    { id: 'per-1', name: 'Ayşe', surname: 'Çelik', tc: '44444444444', phone: '0555 444 5566', position: 'Muhasebe', fixedSalary: 30000, hireDate: '2020-01-01', status: 'Aktif', createdAt: new Date().toISOString() },
];

export const defaultVehicles: Vehicle[] = [
    { id: 'vhc-1', plate: '34 TMS 01', type: 'Çekici', brand: 'Mercedes-Benz', model: 'Actros', year: 2022, km: 150000, inspectionDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0], status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'vhc-2', plate: '35 LOJ 45', type: 'Kamyon', brand: 'Ford', model: 'Cargo', year: 2020, km: 250000, inspectionDate: new Date(Date.now() - 10 * 86400000).toISOString().split('T')[0], status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'vhc-3', plate: '06 ANK 88', type: 'Kamyonet', brand: 'Isuzu', model: 'N-Series', year: 2021, km: 80000, inspectionDate: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0], status: 'Beklemede', createdAt: new Date().toISOString() },
    { id: 'trl-1', plate: '34 TMS 02', type: 'Dorse', subtype: 'Tenteli', capacity: 25, brand: 'Schmitz', model: 'S.CS', year: 2021, inspectionDate: new Date(Date.now() + 120 * 86400000).toISOString().split('T')[0], status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'trl-2', plate: '35 LOJ 46', type: 'Dorse', subtype: 'Frigorifik', capacity: 22, brand: 'Krone', model: 'Cool Liner', year: 2019, inspectionDate: new Date(Date.now() + 25 * 86400000).toISOString().split('T')[0], status: 'Beklemede', createdAt: new Date().toISOString() },
    { id: 'trl-3', plate: '16 BUR 77', type: 'Dorse', subtype: 'Lowbed', capacity: 40, brand: 'Kässbohrer', model: 'SLS', year: 2023, inspectionDate: new Date(Date.now() + 200 * 86400000).toISOString().split('T')[0], status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'vhc-4', plate: '34 PILOT 01', type: 'Pilot', brand: 'Ford', model: 'Focus', status: 'Pasif', createdAt: new Date().toISOString() },
];

export const defaultLoads: Load[] = [
    // FIX: Changed Date object to ISO string for date properties.
    { id: 'load-1', loadNumber: 'YK-202401', customerId: 'cust-1', origin: 'İstanbul', destination: 'Ankara', originDate: new Date(Date.now() - 10 * 86400000).toISOString(), destinationDate: new Date(Date.now() - 9 * 86400000 + 8 * 3600000).toISOString(), driverId: 'drv-1', vehicleId: 'vhc-1', trailerId: 'trl-1', status: 'Teslim Edildi', price: 5000, currency: 'TRY', driverBonus: 500, description: 'Beyaz Eşya', createdAt: new Date(Date.now() - 10 * 86400000).toISOString() },
    // FIX: Changed Date object to ISO string for date properties.
    { id: 'load-2', loadNumber: 'YK-202402', customerId: 'cust-2', origin: 'İzmir', destination: 'Bursa', originDate: new Date(Date.now() - 5 * 86400000).toISOString(), destinationDate: new Date(Date.now() - 4 * 86400000).toISOString(), driverId: 'drv-2', vehicleId: 'vhc-2', trailerId: 'trl-2', status: 'Yolda', price: 3500, currency: 'TRY', driverBonus: 300, description: 'Gıda Maddesi', createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
    // FIX: Changed Date object to ISO string for date properties.
    { id: 'load-3', loadNumber: 'YK-202403', customerId: 'cust-3', origin: 'Manisa', destination: 'Konya', originDate: new Date(Date.now() - 2 * 86400000).toISOString(), destinationDate: new Date(Date.now() - 1 * 86400000).toISOString(), subcontractedToShipperId: 'ship-1', subcontractedPrice: 4200, subcontractedCurrency: 'TRY', status: 'Yükleniyor', price: 4800, currency: 'TRY', description: 'Elektronik Eşya', createdAt: new Date(Date.now() - 2 * 86400000).toISOString() },
    // FIX: Changed Date object to ISO string for date properties.
    { id: 'load-4', loadNumber: 'YK-202404', customerId: 'cust-1', origin: 'Ankara', destination: 'İstanbul', originDate: new Date(Date.now() - 20 * 86400000).toISOString(), destinationDate: new Date(Date.now() - 19 * 86400000).toISOString(), driverId: 'drv-1', vehicleId: 'vhc-1', trailerId: 'trl-1', status: 'Ödendi', price: 5200, currency: 'TRY', driverBonus: 500, description: 'Beyaz Eşya (Dönüş)', isRoundTrip: true, createdAt: new Date(Date.now() - 20 * 86400000).toISOString() },
];
// FIX: Added export for constants to be used in other files.
export const defaultInvoices: Invoice[] = [
    { id: 'inv-1', invoiceNumber: 'FTR-2024-001', customerId: 'cust-1', items: [{ id: 'item-1', description: 'İstanbul - Ankara Nakliyesi', quantity: 1, unitPrice: 5000, total: 5000, relatedLoadId: 'load-1' }], subtotal: 4166.67, vatAmount: 833.33, totalAmount: 5000, currency: 'TRY', vatType: 'included', vatRate: 20, status: 'Ödendi', date: new Date(Date.now() - 8 * 86400000).toISOString(), dueDate: new Date(Date.now() + 22 * 86400000).toISOString(), createdAt: new Date(Date.now() - 8 * 86400000).toISOString() },
    { id: 'inv-2', invoiceNumber: 'FTR-2024-002', customerId: 'cust-2', items: [{ id: 'item-2', description: 'İzmir - Bursa Nakliyesi', quantity: 1, unitPrice: 3500, total: 3500, relatedLoadId: 'load-2' }], subtotal: 3500, vatAmount: 700, totalAmount: 4200, currency: 'TRY', vatType: 'excluded', vatRate: 20, status: 'Gönderildi', date: new Date(Date.now() - 3 * 86400000).toISOString(), dueDate: new Date(Date.now() + 42 * 86400000).toISOString(), createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
];
// FIX: Added export for constants to be used in other files.
export const defaultExpenses: Expense[] = [
    { id: 'exp-1', date: new Date(Date.now() - 9 * 86400000).toISOString(), expenseCategoryId: 'cat-1', vehicleId: 'vhc-1', supplierId: 'sup-1', description: 'Ankara Girişi Yakıt Alımı', amount: 2500, currency: 'TRY', status: 'Onaylandı', loadId: 'load-1', createdAt: new Date().toISOString() },
    { id: 'exp-2', date: new Date(Date.now() - 4 * 86400000).toISOString(), expenseCategoryId: 'cat-3', vehicleId: 'vhc-2', description: 'Osmangazi Köprü Geçişi', amount: 290, currency: 'TRY', status: 'Onaylandı', loadId: 'load-2', createdAt: new Date().toISOString() },
];
// FIX: Added export for constants to be used in other files.
export const defaultMaintenanceLogs: MaintenanceLog[] = [
    { id: 'maint-1', vehicleId: 'vhc-1', supplierId: 'sup-2', type: 'Periyodik', date: new Date(Date.now() - 30 * 86400000).toISOString(), km: 145000, description: '150.000km Bakımı', amount: 3500, currency: 'TRY', status: 'Tamamlandı', createdAt: new Date().toISOString() },
];
// FIX: Added export for constants to be used in other files.
export const defaultDocuments: Document[] = [
    { id: 'doc-1', name: '34 TMS 01 Ruhsat', type: 'Ruhsat', date: '2022-01-15', description: 'Mercedes Actros Ruhsatı', relatedTo: 'other', relatedId: 'vhc-1', status: 'Aktif', createdAt: new Date().toISOString() },
];
// FIX: Added export for constants to be used in other files.
export const defaultFinancialAccounts: FinancialAccount[] = [
    { id: 'acc-1', name: 'Merkez Kasa (TRY)', type: 'Kasa', currency: 'TRY', balance: 50000, status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'acc-2', name: 'Garanti Bankası (TRY)', type: 'Banka', currency: 'TRY', balance: 250000, bankName: 'Garanti BBVA', iban: 'TR...', status: 'Aktif', createdAt: new Date().toISOString() },
    { id: 'acc-3', name: 'Garanti Bankası (USD)', type: 'Banka', currency: 'USD', balance: 15000, bankName: 'Garanti BBVA', iban: 'TR...', status: 'Aktif', createdAt: new Date().toISOString() },
];
// FIX: Added export for constants to be used in other files.
export const defaultTransactions: Transaction[] = [
    { id: 'trans-1', date: new Date(Date.now() - 8 * 86400000).toISOString(), type: 'Fatura', description: 'FTR-2024-001', amount: 5000, currency: 'TRY', contactId: 'cust-1', contactType: 'customer', relatedDocumentId: 'inv-1', createdAt: new Date().toISOString() },
    { id: 'trans-2', date: new Date(Date.now() - 7 * 86400000).toISOString(), type: 'Tahsilat', description: 'FTR-2024-001 Ödemesi', amount: -5000, currency: 'TRY', contactId: 'cust-1', contactType: 'customer', financialAccountId: 'acc-2', relatedDocumentId: 'inv-1', createdAt: new Date().toISOString() },
];
// FIX: Added export for constants to be used in other files.
export const defaultFuelLogs: FuelLog[] = [
    { id: 'fuel-1', vehicleId: 'vhc-1', driverId: 'drv-1', date: new Date(Date.now() - 10 * 86400000).toISOString(), supplierId: 'sup-1', liters: 300, pricePerLiter: 40.5, totalAmount: 12150, currency: 'TRY', odometer: 148000, status: 'Onaylandı', loadId: 'load-1', createdAt: new Date().toISOString() },
];
// FIX: Added export for constants to be used in other files.
export const defaultPersonnelPayments: PersonnelPayment[] = [
    { id: 'pp-1', personnelId: 'drv-1', date: new Date(Date.now() - 15 * 86400000).toISOString(), type: 'Maaş', amount: 25000, description: 'Mayıs 2024 Maaş', financialAccountId: 'acc-2', status: 'Ödendi', createdAt: new Date().toISOString() },
];
// FIX: Added export for constants to be used in other files.
export const defaultPersonnelStatements: PersonnelStatement[] = [
    { id: 'ps-1', statementNumber: 'HAK-2024-05-01', personnelId: 'drv-1', startDate: '2024-05-01', endDate: '2024-05-31', items: [{ id: 'psi-1', description: 'Mayıs Maaşı', type: 'Maaş', amount: 25000 }, { id: 'psi-2', description: 'YK-202404 Prim', type: 'Prim', amount: 500, relatedLoadId: 'load-4' }], totalEarnings: 25500, totalDeductions: 0, netPay: 25500, status: 'Ödendi', createdAt: new Date().toISOString() },
];
// FIX: Added export for constants to be used in other files.
export const defaultShifts: Shift[] = [
    { id: 'shift-1', driverId: 'drv-1', vehicleId: 'vhc-1', startTime: new Date(Date.now() - 2 * 86400000).toISOString(), endTime: new Date(Date.now() - 1 * 86400000).toISOString(), notes: 'Ankara sevkiyatı', createdAt: new Date().toISOString() },
];

export const defaultPromissoryNotes: PromissoryNote[] = [
    { id: 'pn-1', noteNumber: 'CK2024001', type: 'Alınan Çek', status: 'Portföyde', contactId: 'cust-2', contactType: 'customer', issueDate: new Date(Date.now() - 20 * 86400000).toISOString(), dueDate: new Date(Date.now() + 10 * 86400000).toISOString(), amount: 15000, currency: 'TRY', description: 'Nisan Ayı Ödemesi', createdAt: new Date().toISOString() },
    { id: 'pn-2', noteNumber: 'SN2024001', type: 'Verilen Senet', status: 'Tahsilde', contactId: 'sup-2', contactType: 'supplier', issueDate: new Date(Date.now() - 15 * 86400000).toISOString(), dueDate: new Date(Date.now() + 15 * 86400000).toISOString(), amount: 3500, currency: 'TRY', description: 'Bakım Faturası Ödemesi', createdAt: new Date().toISOString() }
];