

export interface BaseEntity {
    id: string;
    createdAt: string;
    updatedAt?: string;
}

export interface AuditLog extends BaseEntity {
    timestamp: string;
    userId: string;
    action: 'create' | 'update' | 'delete';
    entityType: string;
    entityId: string;
    details: string;
}

export interface ExpenseCategory extends BaseEntity {
    name: string;
}

export type Permission =
  | 'dashboard:view'
  | 'loads:view'
  | 'loads:create'
  | 'loads:edit'
  | 'loads:delete'
  | 'customers:view'
  | 'customers:create'
  | 'customers:edit'
  | 'customers:delete'
  | 'suppliers:view'
  | 'suppliers:create'
  | 'suppliers:edit'
  | 'suppliers:delete'
  | 'shippers:view'
  | 'shippers:create'
  | 'shippers:edit'
  | 'shippers:delete'
  | 'accounting:view'
  | 'accounting:create'
  | 'accounting:edit'
  | 'accounting:delete'
  | 'promissory-notes:view'
  | 'promissory-notes:create'
  | 'promissory-notes:edit'
  | 'promissory-notes:delete'
  | 'fuel:view'
  | 'fuel:create'
  | 'fuel:edit'
  | 'fuel:delete'
  | 'payroll:view'
  | 'payroll:create'
  | 'payroll:edit'
  | 'payroll:delete'
  | 'drivers:view'
  | 'drivers:create'
  | 'drivers:edit'
  | 'drivers:delete'
  | 'vehicles:view'
  | 'vehicles:create'
  | 'vehicles:edit'
  | 'vehicles:delete'
  | 'invoices:view'
  | 'invoices:create'
  | 'invoices:edit'
  | 'invoices:delete'
  | 'expenses:view'
  | 'expenses:create'
  | 'expenses:edit'
  | 'expenses:delete'
  | 'maintenance:view'
  | 'maintenance:create'
  | 'maintenance:edit'
  | 'maintenance:delete'
  | 'documents:view'
  | 'documents:create'
  | 'documents:edit'
  | 'documents:delete'
  | 'analytics:view'
  | 'crm:view'
  | 'settings:company'
  | 'settings:users';


export interface Role extends BaseEntity {
    name: string;
    permissions: Permission[];
}

export interface User extends BaseEntity {
    username: string;
    password?: string; // Should not be stored in plain text
    name: string;
    email: string;
    roleId: string;
    status: 'Aktif' | 'Pasif' | 'Beklemede';
    permissions: Permission[];
}

// FIX: Update Settings interface to extend BaseEntity.
// This ensures it has the 'id' and 'createdAt' fields required by the useLocalStorage hook.
export interface Settings extends BaseEntity {
    companyName: string;
    companyLogo: string;
    logoSizeMode?: 'contain' | 'fullWidth';
    logoHeight?: number;
    primaryColor?: string;
    companyVKN: string;
    companyPhone: string;
    companyEmail: string;
    shipperConfirmationRules?: string;
}

export interface Customer extends BaseEntity {
    name: string;
    vkn: string;
    phone: string;
    email: string;
    address: string;
    paymentTerms?: number; // Vade (gün)
    creditLimit?: number; // Kredi Limiti
    status: 'Aktif' | 'Beklemede' | 'Engelli' | 'İptal/Silinmiş';
}

export interface Supplier extends BaseEntity {
    name: string;
    expenseCategoryId: string;
    vkn: string;
    phone: string;
    email: string;
    address: string;
    paymentTerms?: number; // Vade (gün)
    creditLimit?: number; // Kredi Limiti
    status: 'Aktif' | 'Beklemede' | 'Engelli' | 'İptal/Silinmiş';
}

export interface Shipper extends BaseEntity {
    name: string;
    vkn: string;
    phone: string;
    email: string;
    address: string;
    paymentTerms?: number; // Vade (gün)
    status: 'Aktif' | 'Beklemede' | 'Engelli' | 'İptal/Silinmiş';
}

export interface Personnel extends BaseEntity {
    name: string;
    surname: string;
    tc: string;
    phone: string;
    position: 'Şoför' | 'Ofis Personeli' | 'Muhasebe' | 'Yönetici' | 'Tamirci' | 'Diğer';
    licenseType?: string;
    licenseDate?: string;
    srcDate?: string;
    fixedSalary?: number;
    hireDate?: string;
    terminationDate?: string;
    status: 'Aktif' | 'Beklemede' | 'Engelli' | 'Çıkışı Yapıldı';
}

export interface Vehicle extends BaseEntity {
    plate: string;
    type: 'Çekici' | 'Dorse' | 'Kamyon' | 'Kamyonet' | 'Pilot';
    subtype?: string; // For trailer types
    brand?: string;
    model?: string;
    year?: number;
    km?: number;
    capacity?: number; // in tons
    inspectionDate?: string;
    notes?: string;
    status: 'Aktif' | 'Beklemede' | 'Pasif';
    // Maintenance tracking fields
    oilChangeKmInterval?: number;
    lastOilChangeKm?: number;
    oilChangeDateInterval?: number; // in months
    lastOilChangeDate?: string;
}

export interface Load extends BaseEntity {
    loadNumber: string;
    customerId: string;
    origin: string;
    destination: string;
    originPoint?: string;
    destinationPoint?: string;
    originDate?: string;
    destinationDate?: string;
    driverId?: string;
    vehicleId?: string;
    trailerId?: string;
    status: string; // From LOAD_STATUSES
    price: number;
    currency: 'TRY' | 'USD' | 'EUR';
    vatType?: 'included' | 'excluded';
    vatRate?: number;
    driverBonus?: number; // Always in TRY
    description: string;
    weight?: number; // in kg
    dimensions?: string; // e.g., "13.6x2.45x2.7m"
    specialInstructions?: string;
    cargoType?: string;
    referenceNumber?: string;
    isRoundTrip?: boolean;
    subcontractedToShipperId?: string;
    subcontractedPrice?: number;
    subcontractedCurrency?: 'TRY' | 'USD' | 'EUR';
}

export interface InvoiceItem {
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
    relatedLoadId?: string;
}

export interface Invoice extends BaseEntity {
    invoiceNumber: string;
    referenceNumber?: string;
    customerId: string;
    items: InvoiceItem[];
    subtotal: number;
    vatAmount: number;
    totalAmount: number;
    currency: 'TRY' | 'USD' | 'EUR';
    vatType?: 'included' | 'excluded';
    vatRate?: number;
    status: 'Taslak' | 'Oluşturuldu' | 'Gönderildi' | 'Ödendi' | 'İptal';
    date: string;
    dueDate: string;
    paymentTerms?: number;
    notes?: string;
}

export interface Expense extends BaseEntity {
    date: string;
    expenseCategoryId: string;
    vehicleId?: string;
    supplierId?: string;
    personnelId?: string;
    description: string;
    amount: number;
    currency: 'TRY' | 'USD' | 'EUR';
    vatType?: 'included' | 'excluded';
    vatRate?: number;
    referenceNumber?: string;
    documentId?: string;
    observationNotes?: string;
    status: 'Taslak' | 'Onaylandı' | 'İptal Edildi';
    loadId?: string;
    fileUrl?: string; 
    fileName?: string;
    fileType?: string;
}

export interface MaintenanceLog extends BaseEntity {
    vehicleId: string;
    supplierId?: string;
    type: 'Periyodik' | 'Arıza' | 'Kaza';
    date: string;
    km: number;
    description: string;
    amount: number;
    currency: 'TRY' | 'USD' | 'EUR';
    vatType?: 'included' | 'excluded';
    vatRate?: number;
    referenceNumber?: string;
    status: 'Taslak' | 'İşlemde' | 'Tamamlandı' | 'İptal';
    observationNotes?: string;
    fileUrl?: string;
    fileName?: string;
    fileType?: string;
}

export interface Document extends BaseEntity {
    name: string;
    type: 'Ruhsat' | 'Sigorta' | 'Muayene' | 'İzin' | 'Fatura' | 'Masraf Fişi' | 'Ödeme Dekontu' | 'İrsaliye' | 'Diğer';
    date: string;
    description: string;
    fileUrl?: string; // For potential file uploads - will store data URL
    fileName?: string;
    fileType?: string;
    relatedTo?: 'load' | 'invoice' | 'expense' | 'transaction' | 'fuel_log' | 'other';
    relatedId?: string;
    status: 'Aktif' | 'Arşivlenmiş' | 'İptal Edilmiş';
}

export interface FinancialAccount extends BaseEntity {
    name: string;
    type: 'Kasa' | 'Banka' | 'Kredi Kartı' | 'Çek/Senet';
    currency: 'TRY' | 'USD' | 'EUR';
    balance: number;
    status: 'Aktif' | 'Beklemede' | 'İptal';
    notes?: string;

    // Bank Details
    bankName?: string;
    branchName?: string;
    iban?: string;
    accountNumber?: string;
    
    // Credit Card Details
    cardholderName?: string;
    cardNumber?: string;
    expiryDate?: string;
    creditLimit?: number;
    statementDay?: number; // Ekstre kesim günü (1-31)
    paymentDueDay?: number; // Son ödeme günü (1-31)
    reminderDays?: number; // Son ödemeden kaç gün önce hatırlat

    // Promissory Note / Check Details
    checkNumber?: string;
    payer?: string;
    issueDate?: string;
    dueDate?: string;
    referenceNumber?: string;
}

export interface PromissoryNote extends BaseEntity {
    noteNumber: string;
    type: 'Alınan Çek' | 'Verilen Çek' | 'Alınan Senet' | 'Verilen Senet';
    status: 'Portföyde' | 'Tahsilde' | 'Ciro Edildi' | 'Ödendi' | 'Karşılıksız' | 'İptal';
    contactId: string; // Customer or Supplier ID
    contactType: 'customer' | 'supplier';
    issueDate: string; // Veriliş Tarihi
    dueDate: string; // Vade Tarihi
    amount: number;
    currency: 'TRY' | 'USD' | 'EUR';
    description?: string;
    financialAccountId?: string; // Hangi portföyde olduğu
    endorsedTo?: string; // Kime ciro edildiği
    relatedInvoiceId?: string;
}

export type TransactionType = 'Fatura' | 'Masraf' | 'Tahsilat' | 'Ödeme' | 'Personel Ödemesi' | 'Açılış Fişi';

export interface Transaction extends BaseEntity {
    date: string;
    type: TransactionType;
    description: string;
    amount: number; // Positive for income/receivable, negative for expense/payable from company perspective
    currency: 'TRY' | 'USD' | 'EUR';
    contactId: string; // Customer or Supplier ID
    contactType: 'customer' | 'supplier' | 'personnel';
    financialAccountId?: string; // Kasa or Banka ID for cash transactions
    relatedDocumentId?: string; // e.g., Invoice ID or Expense ID
    paidBy?: string; // Ödemeyi yapan (kendi personelimiz vb.)
    receivedBy?: string; // Ödemeyi alan (karşı taraf)
}

export interface FuelLog extends BaseEntity {
    vehicleId: string;
    driverId?: string;
    date: string;
    supplierId: string;
    liters: number;
    pricePerLiter: number;
    totalAmount: number;
    currency: 'TRY' | 'USD' | 'EUR';
    vatType?: 'included' | 'excluded';
    vatRate?: number;
    odometer: number;
    status: 'Taslak' | 'Onaylandı' | 'Arşivlendi';
    referenceNumber?: string;
    documentId?: string;
    loadId?: string;
    fileUrl?: string; 
    fileName?: string;
    fileType?: string;
}

export interface PersonnelPayment extends BaseEntity {
    personnelId: string;
    date: string;
    type: 'Maaş' | 'Prim' | 'Avans' | 'Hakediş Ödemesi';
    amount: number;
    description: string;
    financialAccountId: string;
    status: 'Taslak' | 'Ödenecek' | 'Ödendi' | 'İptal';
    relatedStatementId?: string;
}

export interface PersonnelStatementItem {
    id: string;
    description: string;
    type: 'Maaş' | 'Prim' | 'Ek Ödeme' | 'Kesinti' | 'Avans';
    amount: number; // Positive for earnings, negative for deductions
    relatedLoadId?: string;
}

export interface PersonnelStatement extends BaseEntity {
    statementNumber: string;
    personnelId: string;
    startDate: string;
    endDate: string;
    items: PersonnelStatementItem[];
    totalEarnings: number;
    totalDeductions: number;
    netPay: number;
    status: 'Hazırlandı' | 'Gönderildi' | 'Ödendi' | 'İptal';
    paymentDate?: string;
    paymentFinancialAccountId?: string;
    notes?: string;
}

// FIX: Added Shift interface to define the data structure for shifts.
export interface Shift extends BaseEntity {
    driverId: string;
    vehicleId: string;
    trailerId?: string;
    startTime: string;
    endTime: string;
    bonus?: number;
    notes?: string;
}