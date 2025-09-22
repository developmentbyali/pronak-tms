import React, { useState, useContext, useMemo, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Invoice, Customer, Load, FinancialAccount, Settings, InvoiceItem, Transaction } from '../types';
import { AppContext } from '../contexts/AppContext';
import { CurrencyContext } from '../contexts/CurrencyContext';
import { formatCurrency } from '../utils/currency';
import { defaultInvoices } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody, CardHeader, CardTitle, CardFooter } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import StatCard from '../components/ui/StatCard';
import { 
    PlusIcon, EditIcon, DollarSignIcon, FileTextIcon, BellIcon, FilterIcon, 
    SearchIcon, XIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon, CalendarIcon,
    TrashIcon
} from '../components/icons';
import { INVOICE_STATUS_COLORS } from '../constants';
import Textarea from '../components/ui/Textarea';
import Popover from '../components/ui/Popover';


const generateInvoicePdfHtml = (
    invoice: Invoice, 
    customer: Customer, 
    ourCompany: Settings | null,
    bankAccount: FinancialAccount | undefined,
    latestCompletionDate: string | null
): string => {
    const formatDate = (dateString?: string) => dateString ? new Date(dateString).toLocaleDateString('tr-TR') : '-';
    
    const itemsHtml = invoice.items.map(item => `
        <tr class="border-b">
            <td class="py-2 px-3 align-top">${item.description}</td>
            <td class="py-2 px-3 align-top text-center">${item.quantity}</td>
            <td class="py-2 px-3 align-top text-right">${formatCurrency(item.unitPrice, invoice.currency)}</td>
            <td class="py-2 px-3 align-top text-right">${formatCurrency(item.total, invoice.currency)}</td>
        </tr>
    `).join('');

    return `
    <!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Fatura - ${invoice.invoiceNumber}</title>
    <script src="https://cdn.tailwindcss.com"></script></head>
    <body class="font-sans p-8 bg-white text-gray-800"><div class="container mx-auto max-w-4xl">
        <header class="flex justify-between items-start mb-10 pb-4 border-b-2 border-gray-800">
            <div>
                ${ourCompany?.companyLogo && ourCompany.companyLogo.startsWith('data:image') ? `<img src="${ourCompany.companyLogo}" alt="Logo" style="max-height: 80px;">` : `<div class="text-5xl">${ourCompany?.companyLogo || '🚚'}</div>`}
                <h2 class="text-2xl font-bold mt-2">${ourCompany?.companyName || ''}</h2>
                <p class="text-xs text-gray-600">${ourCompany?.companyVKN ? `VKN: ${ourCompany.companyVKN}` : ''}</p>
                <p class="text-xs text-gray-600">${ourCompany?.companyPhone || ''}</p>
                <p class="text-xs text-gray-600">${ourCompany?.companyEmail || ''}</p>
            </div>
            <div class="text-right">
                <h1 class="text-4xl font-bold text-gray-800">FATURA</h1>
                <p><strong>Fatura No:</strong> ${invoice.invoiceNumber}</p>
                ${invoice.referenceNumber ? `<p><strong>Referans No:</strong> ${invoice.referenceNumber}</p>` : ''}
                <p><strong>Tarih:</strong> ${formatDate(invoice.date)}</p>
                ${latestCompletionDate ? `<p><strong>Teslimat Tarihi:</strong> ${formatDate(latestCompletionDate)}</p>` : ''}
                <p><strong>Vade Tarihi:</strong> ${formatDate(invoice.dueDate)}</p>
                ${invoice.paymentTerms ? `<p><strong>Ödeme Vadesi:</strong> ${invoice.paymentTerms} gün</p>` : ''}
            </div>
        </header>

        <section class="mb-10"><h3 class="font-bold text-lg mb-2 border-b pb-1 text-gray-600">MÜŞTERİ BİLGİLERİ</h3>
            <p class="font-semibold text-xl">${customer.name}</p>
            <p>${customer.address || ''}</p>
            <p>VKN: ${customer.vkn}</p>
            <p>Tel: ${customer.phone} | Email: ${customer.email}</p>
        </section>

        <section class="mb-10">
            <h3 class="font-bold text-lg mb-2 border-b pb-1 text-gray-600">FATURA KALEMLERİ</h3>
            <table class="w-full text-left text-sm"><thead class="bg-gray-100">
                <tr><th class="py-2 px-3 font-semibold">Açıklama</th><th class="py-2 px-3 font-semibold text-center">Miktar</th><th class="py-2 px-3 font-semibold text-right">Birim Fiyat</th><th class="py-2 px-3 font-semibold text-right">Toplam</th></tr>
            </thead><tbody>${itemsHtml}</tbody></table>
        </section>

        <section class="flex justify-end mb-10">
            <div class="w-full sm:w-1/2 lg:w-2/5 space-y-2">
                <div class="flex justify-between"><span class="text-gray-600">Ara Toplam:</span><span class="font-semibold">${formatCurrency(invoice.subtotal, invoice.currency)}</span></div>
                <div class="flex justify-between"><span class="text-gray-600">KDV (%${invoice.vatRate || 0}):</span><span class="font-semibold">${formatCurrency(invoice.vatAmount, invoice.currency)}</span></div>
                <div class="flex justify-between text-xl font-bold border-t-2 border-gray-800 pt-2 mt-2"><span >GENEL TOPLAM:</span><span>${formatCurrency(invoice.totalAmount, invoice.currency)}</span></div>
            </div>
        </section>
        
        ${invoice.notes ? `
        <section class="mt-10 pt-4 border-t">
            <h3 class="font-bold text-lg mb-2 text-gray-600">NOTLAR</h3>
            <div class="p-4 bg-gray-50 rounded-lg text-sm whitespace-pre-wrap">${invoice.notes}</div>
        </section>
        ` : ''}

        ${bankAccount ? `
        <section class="mt-10 pt-4 border-t"><h3 class="font-bold text-lg mb-2 text-gray-600">ÖDEME BİLGİLERİ</h3>
            <div class="p-4 bg-gray-50 rounded-lg text-sm">
                <p><strong>Banka:</strong> ${bankAccount.bankName || 'Belirtilmemiş'}</p>
                <p><strong>IBAN:</strong> ${bankAccount.iban || 'Belirtilmemiş'}</p>
                <p><strong>Alıcı:</strong> ${ourCompany?.companyName || ''}</p>
            </div>
        </section>` : ''}
        <footer class="text-center text-xs text-gray-500 pt-10 mt-10 border-t">Bu fatura elektronik olarak oluşturulmuştur.</footer>
    </div></body></html>
    `;
};


type SortableKeys = 'invoiceNumber' | 'customerId' | 'totalAmount' | 'date' | 'dueDate' | 'status' | 'overdueDays';
type ActiveTab = 'all' | 'payable' | 'paid' | 'draft' | 'cancelled' | 'overdue';

const safeFormatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
        return 'Geçersiz Tarih';
    }
    return date.toLocaleDateString('tr-TR');
};

const InvoicesPage: React.FC = () => {
    const { data: invoices, create, update } = useLocalStorage<Invoice>('invoices', defaultInvoices);
    const { data: customers } = useLocalStorage<Customer>('customers');
    const { data: loads, update: updateLoad } = useLocalStorage<Load>('loads');
    const { data: financialAccounts, update: updateAccount } = useLocalStorage<FinancialAccount>('financialAccounts');
    const { data: allTransactions, create: createTransaction } = useLocalStorage<Transaction>('transactions');
    const { showToast, settings } = useContext(AppContext);
    const { convertToTRY, baseCurrency, rates } = useContext(CurrencyContext);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState({ customerId: '', startDate: '', endDate: '' });
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' }>({ key: 'date', direction: 'descending' });
    const [activeTab, setActiveTab] = useState<ActiveTab>('payable');
    
    const [paymentModalState, setPaymentModalState] = useState<{ isOpen: boolean; invoice: Invoice | null }>({ isOpen: false, invoice: null });

    const dashboardStats = useMemo(() => {
        const now = new Date();
        now.setHours(23, 59, 59, 999);
        const totalInvoiced = invoices.reduce((sum, i) => sum + convertToTRY(i.totalAmount, i.currency), 0);
        const unpaidInvoices = invoices.filter(i => i.status === 'Oluşturuldu' || i.status === 'Gönderildi');
        const totalOutstanding = unpaidInvoices.reduce((sum, i) => sum + convertToTRY(i.totalAmount, i.currency), 0);
        const totalOverdue = unpaidInvoices
            .filter(i => new Date(i.dueDate) < now)
            .reduce((sum, i) => sum + convertToTRY(i.totalAmount, i.currency), 0);
        const notYetDue = totalOutstanding - totalOverdue;
            
        return { totalInvoiced, totalOutstanding, totalOverdue, notYetDue };
    }, [invoices, convertToTRY]);

    const invoiceCounts = useMemo(() => {
        const counts = { all: invoices.length, payable: 0, paid: 0, draft: 0, cancelled: 0, overdue: 0 };
        const now = new Date();
        now.setHours(23, 59, 59, 999);
        invoices.forEach(inv => {
            const isPayable = inv.status === 'Oluşturuldu' || inv.status === 'Gönderildi';
            if (isPayable) {
                counts.payable++;
                if (new Date(inv.dueDate) < now) counts.overdue++;
            }
            if (inv.status === 'Ödendi') counts.paid++;
            if (inv.status === 'Taslak') counts.draft++;
            if (inv.status === 'İptal') counts.cancelled++;
        });
        return counts;
    }, [invoices]);

    const getDaysOverdue = (dueDateString: string): number => {
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const dueDate = new Date(dueDateString);
        dueDate.setHours(0, 0, 0, 0);
        if (isNaN(dueDate.getTime())) return 0;
        const diffTime = now.getTime() - dueDate.getTime();
        return Math.floor(diffTime / (1000 * 60 * 60 * 24));
    };

    const displayedInvoices = useMemo(() => {
        let data = [...invoices];
        
        switch(activeTab) {
            case 'payable': data = data.filter(inv => inv.status === 'Oluşturuldu' || inv.status === 'Gönderildi'); break;
            case 'paid': data = data.filter(inv => inv.status === 'Ödendi'); break;
            case 'draft': data = data.filter(inv => inv.status === 'Taslak'); break;
            case 'cancelled': data = data.filter(inv => inv.status === 'İptal'); break;
            case 'overdue':
                const now = new Date(); now.setHours(23, 59, 59, 999);
                data = data.filter(inv => (inv.status === 'Oluşturuldu' || inv.status === 'Gönderildi') && new Date(inv.dueDate) < now);
                break;
        }

        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            data = data.filter(inv => {
                const customer = customers.find(c => c.id === inv.customerId);
                return inv.invoiceNumber.toLowerCase().includes(lowerSearch) || (customer?.name || '').toLowerCase().includes(lowerSearch);
            });
        }

        data = data.filter(inv => {
            if (filters.customerId && inv.customerId !== filters.customerId) return false;
            if (filters.startDate && new Date(inv.date) < new Date(filters.startDate)) return false;
            if (filters.endDate) {
                const endDate = new Date(filters.endDate);
                endDate.setHours(23, 59, 59, 999);
                if (new Date(inv.date) > endDate) return false;
            }
            return true;
        });

        data.sort((a, b) => {
            const key = sortConfig.key;
            const dir = sortConfig.direction === 'ascending' ? 1 : -1;
            let valA: any;
            let valB: any;

            if (key === 'overdueDays') {
                const getOverdueValue = (invoice: Invoice) => {
                    if (invoice.status === 'Ödendi') return -100000;
                    if (invoice.status === 'İptal' || invoice.status === 'Taslak') return -99999;
                    return getDaysOverdue(invoice.dueDate);
                };
                valA = getOverdueValue(a);
                valB = getOverdueValue(b);
            } else if (key === 'customerId') {
                valA = customers.find(c => c.id === a.customerId)?.name || '';
                valB = customers.find(c => c.id === b.customerId)?.name || '';
            } else {
                valA = a[key];
                valB = b[key];
            }
            
            if (valA < valB) return -1 * dir;
            if (valA > valB) return 1 * dir;
            return 0;
        });
        
        return data;
    }, [invoices, customers, searchTerm, filters, sortConfig, activeTab]);

    const openModal = (invoice: Invoice | null = null) => {
        setSelectedInvoice(invoice);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedInvoice(null);
    };
    
    const updateRelatedLoadsStatus = (invoiceId: string, newStatus: string) => {
        const invoice = invoices.find(inv => inv.id === invoiceId) || selectedInvoice;
        if (!invoice) return;

        const loadIds = invoice.items.map(item => item.relatedLoadId).filter((id): id is string => !!id);
        
        let newLoadStatus = '';
        if (newStatus === 'Ödendi') newLoadStatus = 'Ödendi';
        else if (newStatus === 'Taslak' || newStatus === 'İptal') newLoadStatus = 'Teslim Edildi';
        else if (newStatus === 'Oluşturuldu' || newStatus === 'Gönderildi') newLoadStatus = 'Faturalandı';
        
        if (newLoadStatus) {
            loadIds.forEach(id => {
                const load = loads.find(l => l.id === id);
                if (load && load.status !== newLoadStatus) {
                    updateLoad(id, { status: newLoadStatus });
                }
            });
        }
    };

    const handleSave = (data: Partial<Invoice>) => {
        const savedInvoice = selectedInvoice ? update(selectedInvoice.id, data) : create(data as any);
        if (savedInvoice) {
            updateRelatedLoadsStatus(savedInvoice.id, savedInvoice.status);
            showToast(selectedInvoice ? 'Fatura güncellendi.' : 'Fatura oluşturuldu.', 'success');
        }
        closeModal();
    };
    
    const handlePayInvoice = (invoice: Invoice, paymentAccountId: string) => {
        if (!paymentAccountId) {
            showToast('Ödeme hesabı seçilmelidir.', 'error');
            return;
        }
        
        const account = financialAccounts.find(acc => acc.id === paymentAccountId);
        if (!account) {
            showToast('Hesap bulunamadı.', 'error');
            return;
        }

        const paymentAmountInAccountCurrency = convertToTRY(invoice.totalAmount, invoice.currency) / (account.currency === 'USD' ? rates.USD : account.currency === 'EUR' ? rates.EUR : 1);
        
        update(invoice.id, { status: 'Ödendi' });
        updateRelatedLoadsStatus(invoice.id, 'Ödendi');
        
        createTransaction({
            date: new Date().toISOString(),
            type: 'Tahsilat',
            description: `${invoice.invoiceNumber} Nolu Fatura Tahsilatı`,
            amount: -invoice.totalAmount, 
            currency: invoice.currency,
            contactId: invoice.customerId,
            contactType: 'customer',
            financialAccountId: paymentAccountId,
            relatedDocumentId: invoice.id
        } as any);

        updateAccount(account.id, { balance: account.balance + paymentAmountInAccountCurrency });

        showToast('Fatura ödendi olarak işaretlendi.', 'success');
        setPaymentModalState({ isOpen: false, invoice: null });
    };

    const TabButton: React.FC<{ tab: ActiveTab, label: string, count: number }> = ({ tab, label, count }) => (
        <button
            onClick={() => setActiveTab(tab)}
            className={`whitespace-nowrap px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === tab ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-white/60 dark:hover:bg-gray-700/60'}`}
        >
            {label} <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${activeTab === tab ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'bg-gray-200 dark:bg-gray-600'}`}>{count}</span>
        </button>
    );
    
    const SortableTh: React.FC<{ children: React.ReactNode, sortKey: SortableKeys }> = ({ children, sortKey }) => {
        const isSorted = sortConfig.key === sortKey;
        const direction = sortConfig.direction;
        return (
            <Th>
                <button onClick={() => setSortConfig({ key: sortKey, direction: isSorted && direction === 'ascending' ? 'descending' : 'ascending' })} className="flex items-center gap-2 group">
                    {children}
                    <span className="opacity-50 group-hover:opacity-100">
                        {isSorted ? (direction === 'ascending' ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />) : <ChevronsUpDownIcon className="h-4 w-4" />}
                    </span>
                </button>
            </Th>
        );
    };
    
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Faturalar</h1>
                <Button onClick={() => openModal()}><PlusIcon className="h-5 w-5 mr-2" />Yeni Fatura</Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Toplam Faturalandırılan" value={formatCurrency(dashboardStats.totalInvoiced, baseCurrency)} icon={<FileTextIcon />} colorClass="text-blue-500" />
                <StatCard title="Ödenmemiş Bakiye" value={formatCurrency(dashboardStats.totalOutstanding, baseCurrency)} icon={<CalendarIcon />} colorClass="text-orange-500" />
                <StatCard title="Vadesi Geçmiş" value={formatCurrency(dashboardStats.totalOverdue, baseCurrency)} icon={<BellIcon />} colorClass="text-red-500" />
                <StatCard title="Vadesi Gelmemiş" value={formatCurrency(dashboardStats.notYetDue, baseCurrency)} icon={<DollarSignIcon />} colorClass="text-green-500" />
            </div>

            <Card>
                <CardHeader className="!p-0 border-b dark:border-gray-700">
                    <nav className="flex space-x-2 p-2 bg-gray-50 dark:bg-gray-900/50 overflow-x-auto">
                        <TabButton tab="all" label="Tümü" count={invoiceCounts.all} />
                        <TabButton tab="payable" label="Ödenecek" count={invoiceCounts.payable} />
                        <TabButton tab="overdue" label="Vadesi Geçmiş" count={invoiceCounts.overdue} />
                        <TabButton tab="paid" label="Ödendi" count={invoiceCounts.paid} />
                        <TabButton tab="draft" label="Taslak" count={invoiceCounts.draft} />
                        <TabButton tab="cancelled" label="İptal" count={invoiceCounts.cancelled} />
                    </nav>
                </CardHeader>
                <CardBody className="!p-0">
                    <div className="p-4 flex justify-between items-center">
                        <Input placeholder="Fatura No veya Müşteri Ara..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="max-w-sm"/>
                        <Button variant="secondary" onClick={() => setIsFilterPanelOpen(true)}><FilterIcon className="h-4 w-4 mr-2"/>Filtrele</Button>
                    </div>
                    <Table>
                        <Thead><Tr>
                            <SortableTh sortKey="invoiceNumber">Fatura No</SortableTh><SortableTh sortKey="customerId">Müşteri</SortableTh><SortableTh sortKey="totalAmount">Tutar</SortableTh><SortableTh sortKey="date">Tarih</SortableTh><SortableTh sortKey="dueDate">Vade</SortableTh><SortableTh sortKey="overdueDays">Durum</SortableTh><Th>İşlemler</Th>
                        </Tr></Thead>
                        <Tbody>
                            {displayedInvoices.map(inv => {
                                const customer = customers.find(c => c.id === inv.customerId);
                                const overdueDays = getDaysOverdue(inv.dueDate);
                                return (
                                <Tr key={inv.id}>
                                    <Td>{inv.invoiceNumber}</Td>
                                    <Td>{customer?.name || 'Bilinmeyen'}</Td>
                                    <Td className="font-semibold">{formatCurrency(inv.totalAmount, inv.currency)}</Td>
                                    <Td>{safeFormatDate(inv.date)}</Td>
                                    <Td>{safeFormatDate(inv.dueDate)}</Td>
                                    <Td>
                                        <Badge className={`${INVOICE_STATUS_COLORS[inv.status]} whitespace-nowrap`}>{inv.status}</Badge>
                                        { (inv.status === 'Oluşturuldu' || inv.status === 'Gönderildi') && overdueDays > 0 && 
                                            <p className="text-xs text-red-500 mt-1">{overdueDays} gün geçti</p>
                                        }
                                    </Td>
                                    <Td>
                                        <div className="flex gap-1">
                                            {inv.status !== 'Ödendi' && inv.status !== 'İptal' && <Button size="icon" variant="ghost" onClick={() => setPaymentModalState({ isOpen: true, invoice: inv })} title="Ödeme Yap"><DollarSignIcon className="h-4 w-4 text-green-500"/></Button>}
                                            <Button size="icon" variant="ghost" onClick={() => openModal(inv)} title="Düzenle"><EditIcon className="h-4 w-4"/></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            )})}
                        </Tbody>
                    </Table>
                </CardBody>
                 {displayedInvoices.length === 0 && <CardFooter className="text-center text-gray-500">Bu kritere uygun fatura bulunamadı.</CardFooter>}
            </Card>

            <InvoiceFormModal 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                invoice={selectedInvoice} 
                onSave={handleSave}
                customers={customers}
                loads={loads}
                invoices={invoices}
            />

            <PaymentConfirmationModal 
                isOpen={paymentModalState.isOpen}
                onClose={() => setPaymentModalState({isOpen: false, invoice: null})}
                invoice={paymentModalState.invoice}
                onConfirm={handlePayInvoice}
                financialAccounts={financialAccounts}
            />

             {isFilterPanelOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setIsFilterPanelOpen(false)}>
                    <div className="absolute right-0 top-0 h-full w-full max-w-sm bg-white dark:bg-gray-800 shadow-xl flex flex-col" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center p-4 border-b dark:border-gray-700">
                            <h3 className="text-xl font-semibold">Filtrele</h3>
                            <Button variant="ghost" size="icon" onClick={() => setIsFilterPanelOpen(false)}><XIcon className="h-5 w-5" /></Button>
                        </div>
                        <div className="p-6 space-y-4 overflow-y-auto flex-grow">
                            <Select label="Müşteri" name="customerId" value={filters.customerId} onChange={e => setFilters(p => ({ ...p, customerId: e.target.value }))}>
                                <option value="">Tümü</option>
                                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </Select>
                            <Input label="Başlangıç Tarihi" name="startDate" type="date" value={filters.startDate} onChange={e => setFilters(p => ({ ...p, startDate: e.target.value }))} />
                            <Input label="Bitiş Tarihi" name="endDate" type="date" value={filters.endDate} onChange={e => setFilters(p => ({ ...p, endDate: e.target.value }))} />
                        </div>
                        <div className="flex justify-end gap-2 p-4 border-t dark:border-gray-700">
                            <Button variant="secondary" onClick={() => setFilters({ customerId: '', startDate: '', endDate: '' })}>Temizle</Button>
                            <Button onClick={() => setIsFilterPanelOpen(false)}>Uygula</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- Modals and Forms as sub-components ---

const PaymentConfirmationModal: React.FC<{
    isOpen: boolean; onClose: () => void; invoice: Invoice | null; 
    onConfirm: (invoice: Invoice, paymentAccountId: string) => void; 
    financialAccounts: FinancialAccount[];
}> = ({ isOpen, onClose, invoice, onConfirm, financialAccounts }) => {
    const [paymentAccountId, setPaymentAccountId] = useState('');

    useEffect(() => {
        if (isOpen && financialAccounts.length > 0) {
            const defaultAccount = financialAccounts.find(acc => acc.currency === invoice?.currency) || financialAccounts[0];
            setPaymentAccountId(defaultAccount.id);
        }
    }, [isOpen, financialAccounts, invoice]);

    if (!invoice) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Ödeme Onayı: ${invoice.invoiceNumber}`}>
            <div className="space-y-4">
                <p><strong>Müşteri:</strong> {invoice.customerId}</p>
                <p><strong>Tutar:</strong> <span className="font-bold text-lg">{formatCurrency(invoice.totalAmount, invoice.currency)}</span></p>
                <Select label="Ödemenin Yapılacağı Kasa/Banka Hesabı" value={paymentAccountId} onChange={e => setPaymentAccountId(e.target.value)} required>
                    <option value="">Hesap Seçiniz...</option>
                    {financialAccounts.map(a => <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.balance, a.currency)})</option>)}
                </Select>
                 <div className="flex justify-end gap-2 pt-4">
                    <Button variant="secondary" onClick={onClose}>İptal</Button>
                    <Button onClick={() => onConfirm(invoice, paymentAccountId)} disabled={!paymentAccountId}>Ödemeyi Onayla</Button>
                </div>
            </div>
        </Modal>
    );
};

// InvoiceFormModal will be a large component defined here.
const InvoiceFormModal: React.FC<{
    isOpen: boolean; onClose: () => void; invoice: Invoice | null; onSave: (data: Partial<Invoice>) => void;
    customers: Customer[]; loads: Load[]; invoices: Invoice[];
}> = ({ isOpen, onClose, invoice, onSave, customers, loads, invoices }) => {
    // ... Implementation of the form modal
    const [formData, setFormData] = useState<Partial<Invoice>>({});

    useEffect(() => {
        if (isOpen) {
            if (invoice) {
                setFormData(invoice);
            } else {
                const lastInvoiceNumber = invoices.map(i => parseInt(i.invoiceNumber.split('-').pop() || '0')).sort((a,b) => b-a)[0] || 0;
                setFormData({
                    invoiceNumber: `FTR-${new Date().getFullYear()}-${(lastInvoiceNumber + 1).toString().padStart(3, '0')}`,
                    items: [],
                    status: 'Taslak',
                    date: new Date().toISOString().split('T')[0],
                    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
                    currency: 'TRY',
                    vatType: 'included',
                    vatRate: 20,
                });
            }
        }
    }, [invoice, isOpen, invoices]);

     useEffect(() => {
        const items = formData.items || [];
        const vatRate = Number(formData.vatRate) || 0;
        const subtotal = items.reduce((sum, item) => sum + item.total, 0);
        let vatAmount = 0;
        let totalAmount = 0;

        if (formData.vatType === 'included') {
            totalAmount = subtotal;
            vatAmount = totalAmount - (totalAmount / (1 + vatRate / 100));
        } else {
            vatAmount = subtotal * (vatRate / 100);
            totalAmount = subtotal + vatAmount;
        }

        setFormData(prev => ({
            ...prev,
            subtotal: Math.round(subtotal * 100) / 100,
            vatAmount: Math.round(vatAmount * 100) / 100,
            totalAmount: Math.round(totalAmount * 100) / 100,
        }));
    }, [formData.items, formData.vatType, formData.vatRate]);
    
    const handleItemChange = (itemId: string, field: keyof InvoiceItem, value: any) => {
        setFormData(prev => {
            const newItems = (prev.items || []).map(item => {
                if (item.id === itemId) {
                    const updatedItem = { ...item, [field]: value };
                    if (field === 'quantity' || field === 'unitPrice') {
                        updatedItem.total = (Number(updatedItem.quantity) || 0) * (Number(updatedItem.unitPrice) || 0);
                    }
                    return updatedItem;
                }
                return item;
            });
            return { ...prev, items: newItems };
        });
    };

    const handleAddItem = () => {
        const newItem: InvoiceItem = { id: `new-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, total: 0 };
        setFormData(prev => ({ ...prev, items: [...(prev.items || []), newItem] }));
    };

    const handleRemoveItem = (itemId: string) => {
        setFormData(prev => ({ ...prev, items: (prev.items || []).filter(item => item.id !== itemId) }));
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={invoice ? "Fatura Düzenle" : "Yeni Fatura Oluştur"} size="6xl">
            <form onSubmit={handleSubmit} className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Select label="Müşteri" name="customerId" value={formData.customerId || ''} onChange={e => setFormData(p => ({...p, customerId: e.target.value}))} containerClassName="md:col-span-2">
                        <option value="">Müşteri Seçiniz</option>
                        {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </Select>
                     <Input label="Fatura Tarihi" name="date" type="date" value={formData.date?.split('T')[0] || ''} onChange={e => setFormData(p => ({...p, date: e.target.value}))} />
                     <Input label="Vade Tarihi" name="dueDate" type="date" value={formData.dueDate?.split('T')[0] || ''} onChange={e => setFormData(p => ({...p, dueDate: e.target.value}))} />
                 </div>
                 
                 <Card>
                    <CardHeader><CardTitle>Fatura Kalemleri</CardTitle></CardHeader>
                    <CardBody className="!p-0">
                        <Table>
                            <Thead>
                                <Tr><Th className="w-1/2">Açıklama</Th><Th>Miktar</Th><Th>Birim Fiyat</Th><Th>Toplam</Th><Th></Th></Tr>
                            </Thead>
                            <Tbody>
                                {formData.items?.map(item => (
                                    <Tr key={item.id}>
                                        <Td><Input value={item.description} onChange={e => handleItemChange(item.id, 'description', e.target.value)} className="w-full" /></Td>
                                        <Td><Input type="number" value={item.quantity} onChange={e => handleItemChange(item.id, 'quantity', e.target.value)} className="w-20" /></Td>
                                        <Td><Input type="number" step="0.01" value={item.unitPrice} onChange={e => handleItemChange(item.id, 'unitPrice', e.target.value)} className="w-32" /></Td>
                                        <Td>{formatCurrency(item.total, formData.currency || 'TRY')}</Td>
                                        <Td><Button type="button" size="icon" variant="ghost" onClick={() => handleRemoveItem(item.id)}><TrashIcon className="h-4 w-4 text-red-500" /></Button></Td>
                                    </Tr>
                                ))}
                            </Tbody>
                        </Table>
                    </CardBody>
                    <CardFooter>
                        <Button type="button" onClick={handleAddItem} variant="secondary"><PlusIcon className="h-4 w-4 mr-2"/>Kalem Ekle</Button>
                    </CardFooter>
                 </Card>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     <Textarea label="Notlar" name="notes" value={formData.notes || ''} onChange={e => setFormData(p => ({...p, notes: e.target.value}))} rows={5} />
                     <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-700/50 space-y-4 border dark:border-gray-700">
                         <div className="grid grid-cols-2 gap-4">
                            <Select label="Para Birimi" name="currency" value={formData.currency} onChange={e => setFormData(p => ({...p, currency: e.target.value as any}))}><option value="TRY">TRY</option><option value="USD">USD</option><option value="EUR">EUR</option></Select>
                            <Select label="Durum" name="status" value={formData.status || ''} onChange={e => setFormData(p => ({...p, status: e.target.value as any}))}><option>Taslak</option><option>Oluşturuldu</option><option>Gönderildi</option><option>İptal</option></Select>
                         </div>
                        <div className="grid grid-cols-2 gap-4">
                            <Select label="KDV Tipi" name="vatType" value={formData.vatType} onChange={e => setFormData(p => ({...p, vatType: e.target.value as any}))}><option value="included">Dahil</option><option value="excluded">Hariç</option></Select>
                            <Input label="KDV Oranı (%)" name="vatRate" type="number" value={formData.vatRate} onChange={e => setFormData(p => ({...p, vatRate: Number(e.target.value)}))} />
                        </div>
                        <div className="space-y-2 pt-2 border-t dark:border-gray-600">
                            <div className="flex justify-between text-sm"><span className="text-gray-500 dark:text-gray-400">Ara Toplam:</span><span className="font-medium text-gray-800 dark:text-gray-200">{formatCurrency(formData.subtotal || 0, formData.currency || 'TRY')}</span></div>
                            <div className="flex justify-between text-sm"><span className="text-gray-500 dark:text-gray-400">KDV Tutarı:</span><span className="font-medium text-gray-800 dark:text-gray-200">{formatCurrency(formData.vatAmount || 0, formData.currency || 'TRY')}</span></div>
                            <div className="flex justify-between text-xl font-bold"><span className="text-gray-900 dark:text-white">Genel Toplam:</span><span className="text-primary-600 dark:text-primary-400">{formatCurrency(formData.totalAmount || 0, formData.currency || 'TRY')}</span></div>
                        </div>
                     </div>
                 </div>
                
                <div className="flex justify-end space-x-2 pt-4 border-t dark:border-gray-700">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

export default InvoicesPage;