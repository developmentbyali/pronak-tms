import React, { useState, useContext, useMemo, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Personnel, Load, FinancialAccount, Transaction, PersonnelStatement, PersonnelStatementItem, Settings, PersonnelPayment } from '../types';
import { AppContext } from '../contexts/AppContext';
import { defaultPersonnel, defaultPersonnelStatements } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { PlusIcon, EditIcon, BanknoteIcon, EyeIcon, FileTextIcon, XIcon, ChevronsUpDownIcon, ArrowUpIcon, ArrowDownIcon, DollarSignIcon, AlertTriangleIcon } from '../components/icons';
// FIX: Corrected the import path for `formatCurrency` from `../../utils/currency` to `../utils/currency` to match the project's directory structure, resolving a module not found error.
import { formatCurrency } from '../utils/currency';
import Badge from '../components/ui/Badge';
import Textarea from '../components/ui/Textarea';
import StatCard from '../components/ui/StatCard';
import Popover from '../components/ui/Popover';
import { PERSONNEL_PAYMENT_STATUS_COLORS } from '../constants';

const STATEMENT_STATUSES = ['Hazırlandı', 'Gönderildi', 'Ödendi', 'İptal'];
const STATEMENT_STATUS_COLORS: { [key: string]: string } = {
    'Hazırlandı': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    'Gönderildi': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    'Ödendi': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'İptal': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

const PAYMENT_TYPE_COLORS: { [key: string]: string } = {
    'Maaş': 'bg-blue-100 text-blue-800',
    'Prim': 'bg-green-100 text-green-800',
    'Avans': 'bg-yellow-100 text-yellow-800',
    'Hakediş Ödemesi': 'bg-indigo-100 text-indigo-800',
    'Ek Ödeme': 'bg-sky-100 text-sky-800',
    'Kesinti': 'bg-red-100 text-red-800',
};

// FIX: Added constants for earnings and deduction types to correctly categorize statement items.
const EARNING_TYPES: PersonnelStatementItem['type'][] = ['Maaş', 'Prim', 'Ek Ödeme'];
const DEDUCTION_TYPES: PersonnelStatementItem['type'][] = ['Kesinti', 'Avans'];

const generateStatementPdfHtml = (statement: PersonnelStatement, person: Personnel, ourCompany: Settings | null): string => {
    const formatDate = (isoString?: string) => {
        if (!isoString) return '-';
        return new Date(isoString).toLocaleDateString('tr-TR');
    };

    const itemsHtml = statement.items.map(item => `
        <tr class="border-b dark:border-gray-700">
            <td class="py-2 px-4">${item.description}</td>
            <td class="py-2 px-4">${item.type}</td>
            <td class="py-2 px-4 text-right">${item.amount > 0 ? formatCurrency(item.amount, 'TRY') : '-'}</td>
            <td class="py-2 px-4 text-right">${item.amount < 0 ? formatCurrency(Math.abs(item.amount), 'TRY') : '-'}</td>
        </tr>
    `).join('');

    return `
        <!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Hakediş Ekstresi - ${statement.statementNumber}</title><script src="https://cdn.tailwindcss.com"></script></head>
        <body class="font-sans p-8 bg-white">
            <div class="container mx-auto max-w-4xl">
                <header class="flex justify-between items-start mb-8 pb-4 border-b">
                    <div>
                        ${ourCompany?.companyLogo && ourCompany.companyLogo.startsWith('data:image') ? `<img src="${ourCompany.companyLogo}" alt="Logo" style="max-height: 80px;">` : `<div class="text-5xl">${ourCompany?.companyLogo || '🚚'}</div>`}
                        <h1 class="text-xl font-bold mt-2">${ourCompany?.companyName || 'TMS Lojistik A.Ş.'}</h1>
                    </div>
                    <div class="text-right">
                        <h2 class="text-2xl font-bold text-gray-700">PERSONEL HAKEDİŞ EKSTRESİ</h2>
                        <p><strong>Ekstre No:</strong> ${statement.statementNumber}</p>
                        <p><strong>Dönem:</strong> ${formatDate(statement.startDate)} - ${formatDate(statement.endDate)}</p>
                    </div>
                </header>
                <section class="mb-8">
                    <h3 class="font-bold text-lg mb-2 border-b pb-1">Personel Bilgileri</h3>
                    <p><strong>Ad Soyad:</strong> ${person.name} ${person.surname}</p>
                    <p><strong>TC Kimlik No:</strong> ${person.tc}</p>
                    <p><strong>Pozisyon:</strong> ${person.position}</p>
                </section>
                <section>
                    <table class="w-full text-left">
                        <thead class="bg-gray-100"><tr class="border-b">
                            <th class="py-2 px-4">Açıklama</th><th class="py-2 px-4">Tür</th><th class="py-2 px-4 text-right">Hakediş (+)</th><th class="py-2 px-4 text-right">Kesinti (-)</th>
                        </tr></thead>
                        <tbody>${itemsHtml}</tbody>
                        <tfoot>
                            <tr class="font-bold bg-gray-50"><td colspan="2" class="py-2 px-4 text-right">Toplam Hakediş:</td><td class="py-2 px-4 text-right">${formatCurrency(statement.totalEarnings, 'TRY')}</td><td></td></tr>
                            <tr class="font-bold bg-gray-50"><td colspan="3" class="py-2 px-4 text-right">Toplam Kesinti:</td><td class="py-2 px-4 text-right">${formatCurrency(Math.abs(statement.totalDeductions), 'TRY')}</td></tr>
                            <tr class="font-bold text-xl bg-gray-100"><td colspan="3" class="py-3 px-4 text-right">Net Ödenecek Tutar:</td><td class="py-3 px-4 text-right">${formatCurrency(statement.netPay, 'TRY')}</td></tr>
                        </tfoot>
                    </table>
                </section>
                <footer class="mt-16 text-xs text-gray-500 text-center">Bu ekstre ${new Date().toLocaleDateString('tr-TR')} tarihinde oluşturulmuştur.</footer>
            </div>
        </body></html>`;
};


type SortableKeys = 'statementNumber' | 'personnelId' | 'netPay' | 'status';
type PaymentSortableKeys = 'date' | 'personnelId' | 'type' | 'amount';

const PayrollPage: React.FC = () => {
    const { data: statements, create: createStatement, update: updateStatement } = useLocalStorage<PersonnelStatement>('personnelStatements', defaultPersonnelStatements);
    const { data: personnel } = useLocalStorage<Personnel>('personnel', defaultPersonnel);
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: financialAccounts, update: updateAccount } = useLocalStorage<FinancialAccount>('financialAccounts');
    const { data: allTransactions, create: createTransaction, remove: removeTransaction } = useLocalStorage<Transaction>('transactions');
    const { data: payments, create: createPayment, update: updatePayment, remove: removePayment } = useLocalStorage<PersonnelPayment>('personnelPayments');
    const { showToast, settings } = useContext(AppContext);
    
    const [activeTab, setActiveTab] = useState<'statements' | 'payments'>('statements');
    const [isStatementModalOpen, setIsStatementModalOpen] = useState(false);
    const [isAdvanceModalOpen, setIsAdvanceModalOpen] = useState(false);
    const [statementToEdit, setStatementToEdit] = useState<PersonnelStatement | null>(null);

    // Filters and Sorting State
    const [statementFilters, setStatementFilters] = useState({ personnelId: '', status: '', startDate: '', endDate: '' });
    const [statementSort, setStatementSort] = useState<{ key: SortableKeys; dir: 'asc' | 'desc' }>({ key: 'statementNumber', dir: 'desc' });
    const [paymentFilters, setPaymentFilters] = useState({ personnelId: '', type: '', startDate: '', endDate: '' });
    const [paymentSort, setPaymentSort] = useState<{ key: PaymentSortableKeys; dir: 'asc' | 'desc' }>({ key: 'date', dir: 'desc' });

    const dashboardStats = useMemo(() => {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        const paymentsThisMonth = payments.filter(p => {
            const paymentDate = new Date(p.date);
            return paymentDate >= startOfMonth && paymentDate <= endOfMonth;
        });

        const totalPaid = paymentsThisMonth.reduce((sum, p) => sum + p.amount, 0);
        const advancesPaid = paymentsThisMonth.filter(p => p.type === 'Avans').reduce((sum, p) => sum + p.amount, 0);
        const pendingStatements = statements.filter(s => s.status === 'Hazırlandı' || s.status === 'Gönderildi').length;

        return { totalPaid, advancesPaid, pendingStatements };
    }, [payments, statements]);

    const filteredStatements = useMemo(() => {
        return statements
            .filter(s => {
                if (statementFilters.personnelId && s.personnelId !== statementFilters.personnelId) return false;
                if (statementFilters.status) {
                    if (statementFilters.status === 'Ödenecek') {
                        if (s.status !== 'Hazırlandı' && s.status !== 'Gönderildi') return false;
                    } else if (s.status !== statementFilters.status) {
                        return false;
                    }
                }
                if (statementFilters.startDate && new Date(s.endDate) < new Date(statementFilters.startDate)) return false;
                if (statementFilters.endDate && new Date(s.startDate) > new Date(statementFilters.endDate)) return false;
                return true;
            })
            .sort((a, b) => {
                const key = statementSort.key;
                const dir = statementSort.dir === 'asc' ? 1 : -1;
                const valA = a[key];
                const valB = b[key];
                if (valA < valB) return -1 * dir;
                if (valA > valB) return 1 * dir;
                return 0;
            });
    }, [statements, statementFilters, statementSort]);

    const filteredPayments = useMemo(() => {
        return payments
            .filter(p => {
                if (paymentFilters.personnelId && p.personnelId !== paymentFilters.personnelId) return false;
                if (paymentFilters.type && p.type !== paymentFilters.type) return false;
                if (paymentFilters.startDate && new Date(p.date) < new Date(paymentFilters.startDate)) return false;
                if (paymentFilters.endDate && new Date(p.date) > new Date(paymentFilters.endDate)) return false;
                return true;
            })
            .sort((a, b) => {
                const key = paymentSort.key;
                const dir = paymentSort.dir === 'asc' ? 1 : -1;
                const valA = key === 'date' ? new Date(a.date).getTime() : a[key];
                const valB = key === 'date' ? new Date(b.date).getTime() : b[key];
                if (valA < valB) return -1 * dir;
                if (valA > valB) return 1 * dir;
                return 0;
            });
    }, [payments, paymentFilters, paymentSort]);

    const openStatementModal = (stmt: PersonnelStatement | null = null) => {
        setStatementToEdit(stmt);
        setIsStatementModalOpen(true);
    };

    const closeModal = () => {
        setIsStatementModalOpen(false);
        setStatementToEdit(null);
    };

    const reverseStatementPayment = (statementId: string) => {
        const transaction = allTransactions.find(t => t.relatedDocumentId === statementId && t.type === 'Personel Ödemesi');
        if (transaction) {
            const account = financialAccounts.find(acc => acc.id === transaction.financialAccountId);
            if (account) {
                updateAccount(account.id, { balance: account.balance - transaction.amount });
            }
            removeTransaction(transaction.id);
        }

        const paymentRecord = payments.find(p => p.relatedStatementId === statementId && p.type === 'Hakediş Ödemesi');
        if (paymentRecord) {
            removePayment(paymentRecord.id);
        }

        const statement = statements.find(s => s.id === statementId);
        const advanceItems = statement?.items?.filter(i => i.type === 'Avans') || [];
        advanceItems.forEach(item => {
            if (item.relatedLoadId) { 
                const advancePayment = payments.find(p => p.id === item.relatedLoadId);
                if (advancePayment && advancePayment.relatedStatementId === statementId) {
                    updatePayment(advancePayment.id, { relatedStatementId: undefined });
                }
            }
        });
    };
    
    const handleSaveStatement = (data: Partial<PersonnelStatement>) => {
        if (statementToEdit) {
            updateStatement(statementToEdit.id, data);
            showToast('Ekstre güncellendi.', 'success');
        } else {
            const newStatement = createStatement(data as any);
            const advanceItems = data.items?.filter(i => i.type === 'Avans' && i.relatedLoadId) || [];
            advanceItems.forEach(item => {
                updatePayment(item.relatedLoadId!, { relatedStatementId: newStatement.id });
            });
            showToast('Ekstre oluşturuldu.', 'success');
        }
        closeModal();
    };

    const handleStatusChange = (statement: PersonnelStatement, newStatus: PersonnelStatement['status']) => {
        const wasPaid = statement.status === 'Ödendi';
        const isCancelled = newStatus === 'İptal';

        if(wasPaid && isCancelled) {
             if (window.confirm('Bu ekstre ödenmiştir. İptal etmek, ilgili ödeme kaydını geri alacaktır. Devam etmek istiyor musunuz?')) {
                reverseStatementPayment(statement.id);
             } else {
                return; // User cancelled
             }
        } else if(isCancelled) {
            const advanceItems = statement.items?.filter(i => i.type === 'Avans') || [];
            advanceItems.forEach(item => {
                if (item.relatedLoadId) {
                    const paymentToUpdate = payments.find(p => p.id === item.relatedLoadId);
                    if(paymentToUpdate && paymentToUpdate.relatedStatementId === statement.id){
                        updatePayment(paymentToUpdate.id, { relatedStatementId: undefined });
                    }
                }
            });
        }
        
        updateStatement(statement.id, { status: newStatus });
        showToast(`Ekstre durumu "${newStatus}" olarak güncellendi.`, 'success');
    };

    const handleRevertPayment = (statement: PersonnelStatement) => {
        if (window.confirm(`'${statement.statementNumber}' numaralı ekstrenin ödemesini geri almak istediğinizden emin misiniz? Bu işlem, ilgili finansal kayıtları silecek ve kasa/banka bakiyesini güncelleyecektir.`)) {
            reverseStatementPayment(statement.id);
            updateStatement(statement.id, { 
                status: 'Hazırlandı', 
                paymentDate: undefined, 
                paymentFinancialAccountId: undefined 
            });
    
            showToast('Ödeme başarıyla geri alındı.', 'success');
        }
    };
    
    const handleSaveAdvance = (paymentData: Partial<PersonnelPayment>) => {
        const account = financialAccounts.find(acc => acc.id === paymentData.financialAccountId);
        if (!account) { showToast('Hesap bulunamadı.', 'error'); return; }

        const newPayment = createPayment({ ...paymentData, status: 'Ödendi' } as any);
        const person = personnel.find(p => p.id === newPayment.personnelId);
        createTransaction({
            date: newPayment.date,
            type: 'Personel Ödemesi',
            description: `${person?.name} ${person?.surname} - ${newPayment.description}`,
            amount: -newPayment.amount,
            currency: account.currency,
            contactId: newPayment.personnelId,
            contactType: 'personnel',
            financialAccountId: newPayment.financialAccountId,
            relatedDocumentId: newPayment.id
        } as any);
        updateAccount(account.id, { balance: account.balance - newPayment.amount });
        showToast('Avans ödemesi başarıyla kaydedildi.', 'success');
        setIsAdvanceModalOpen(false);
    };

    const handlePayStatement = (statement: PersonnelStatement, paymentAccountId: string) => {
        const account = financialAccounts.find(acc => acc.id === paymentAccountId);
        if (!account) { showToast('Geçerli bir ödeme hesabı seçilmelidir.', 'error'); return; }
        if (account.currency !== 'TRY') { showToast('Ödemeler şimdilik sadece TRY hesaplarından yapılabilir.', 'error'); return; }

        const paymentDate = new Date().toISOString();
        updateStatement(statement.id, { status: 'Ödendi', paymentDate, paymentFinancialAccountId: paymentAccountId });
        createPayment({
            personnelId: statement.personnelId, date: paymentDate, type: 'Hakediş Ödemesi', amount: statement.netPay,
            description: `Ekstre No: ${statement.statementNumber}`, financialAccountId: paymentAccountId, relatedStatementId: statement.id, status: 'Ödendi'
        } as any);
        const person = personnel.find(p => p.id === statement.personnelId);
        createTransaction({
            date: paymentDate, type: 'Personel Ödemesi', description: `${person?.name} ${person?.surname} - Hakediş ${statement.statementNumber}`,
            amount: -statement.netPay, currency: 'TRY', contactId: statement.personnelId, contactType: 'personnel',
            financialAccountId: paymentAccountId, relatedDocumentId: statement.id
        } as any);
        updateAccount(account.id, { balance: account.balance - statement.netPay });
        showToast('Ekstre ödendi olarak işaretlendi.', 'success');
    };
    
    const handleGeneratePdf = (statement: PersonnelStatement) => {
        const person = personnel.find(p => p.id === statement.personnelId);
        if (!person) { showToast('Personel bulunamadı.', 'error'); return; }
        const pdfHtml = generateStatementPdfHtml(statement, person, settings);
        const pdfWindow = window.open("", "_blank");
        if (pdfWindow) {
            pdfWindow.document.write(pdfHtml);
            pdfWindow.document.close();
            setTimeout(() => { pdfWindow.focus(); pdfWindow.print(); }, 500);
        } else {
            showToast('Lütfen pop-up engelleyicinizi devre dışı bırakın.', 'error');
        }
    };

    const SortableTh: React.FC<{ children: React.ReactNode, sortKey: string, config: any, setConfig: any }> = ({ children, sortKey, config, setConfig }) => {
        const isSorted = config.key === sortKey;
        const toggleSort = () => setConfig({ key: sortKey, dir: isSorted && config.dir === 'asc' ? 'desc' : 'asc' });
        return (
            <Th>
                <button onClick={toggleSort} className="flex items-center gap-2 group w-full text-left">
                    {children}
                    <span className="opacity-50 group-hover:opacity-100">
                        {isSorted ? (config.dir === 'asc' ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />) : <ChevronsUpDownIcon className="h-4 w-4" />}
                    </span>
                </button>
            </Th>
        );
    };

    const statementCounts = useMemo(() => ({
        all: statements.length,
        pending: statements.filter(s => s.status === 'Hazırlandı' || s.status === 'Gönderildi').length,
        paid: statements.filter(s => s.status === 'Ödendi').length,
        cancelled: statements.filter(s => s.status === 'İptal').length
    }), [statements]);

    const StatusFilterButton = ({ value, label, count }: { value: string, label: string, count: number }) => {
        const isActive = statementFilters.status === value;
        return (
            <button
                onClick={() => setStatementFilters(p => ({ ...p, status: value }))}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors w-full ${isActive ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-white/60 dark:hover:bg-gray-700/60'}`}
            >
                {label} <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${isActive ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'bg-gray-200 dark:bg-gray-600'}`}>{count}</span>
            </button>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Personel Finans Yönetimi</h1>
                <div className="flex items-center gap-2">
                    <Button variant="secondary" onClick={() => setIsAdvanceModalOpen(true)}>
                        <DollarSignIcon className="h-4 w-4 mr-2" />
                        Hızlı Avans Ver
                    </Button>
                    <Button onClick={() => openStatementModal()}>
                        <PlusIcon className="h-5 w-5 mr-2" />
                        Yeni Hakediş Ekstresi
                    </Button>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Bu Ay Ödenen Toplam" value={formatCurrency(dashboardStats.totalPaid, 'TRY')} icon={<BanknoteIcon/>} colorClass="text-green-500" />
                <StatCard title="Ödeme Bekleyen Ekstreler" value={dashboardStats.pendingStatements} icon={<FileTextIcon/>} colorClass="text-yellow-500" />
                <StatCard title="Bu Ay Verilen Avans" value={formatCurrency(dashboardStats.advancesPaid, 'TRY')} icon={<DollarSignIcon/>} colorClass="text-blue-500" />
            </div>

            <Card>
                 <CardHeader className="!p-0 border-b dark:border-gray-700">
                    <nav className="flex space-x-2 p-2">
                        <button onClick={() => setActiveTab('statements')} className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === 'statements' ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>Hakediş Ekstreleri</button>
                        <button onClick={() => setActiveTab('payments')} className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === 'payments' ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>Ödeme Kayıtları</button>
                    </nav>
                 </CardHeader>
                <CardBody>
                   {activeTab === 'statements' && (
                       <div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                <Select value={statementFilters.personnelId} onChange={e => setStatementFilters(p => ({...p, personnelId: e.target.value}))}><option value="">Tüm Personeller</option>{personnel.map(p => <option key={p.id} value={p.id}>{p.name} {p.surname}</option>)}</Select>
                                <Input placeholder="Başlangıç Tarihi" type="date" value={statementFilters.startDate} onChange={e => setStatementFilters(p => ({...p, startDate: e.target.value}))} />
                                <Input placeholder="Bitiş Tarihi" type="date" value={statementFilters.endDate} onChange={e => setStatementFilters(p => ({...p, endDate: e.target.value}))} />
                            </div>
                             <div className="flex items-center gap-2 p-1 bg-gray-100 dark:bg-gray-900 rounded-lg mb-4">
                                <StatusFilterButton value="" label="Tümü" count={statementCounts.all} />
                                <StatusFilterButton value="Ödenecek" label="Ödenecek" count={statementCounts.pending} />
                                <StatusFilterButton value="Ödendi" label="Ödendi" count={statementCounts.paid} />
                                <StatusFilterButton value="İptal" label="İptal" count={statementCounts.cancelled} />
                            </div>
                            <Table>
                                <Thead>
                                    <Tr>
                                        <SortableTh sortKey="statementNumber" config={statementSort} setConfig={setStatementSort}>Ekstre No</SortableTh>
                                        <SortableTh sortKey="personnelId" config={statementSort} setConfig={setStatementSort}>Personel</SortableTh>
                                        <Th>Dönem</Th>
                                        <SortableTh sortKey="netPay" config={statementSort} setConfig={setStatementSort}>Net Ödenecek</SortableTh>
                                        <SortableTh sortKey="status" config={statementSort} setConfig={setStatementSort}>Durum</SortableTh>
                                        <Th>İşlemler</Th>
                                    </Tr>
                                </Thead>
                                <Tbody>
                                    {filteredStatements.map(stmt => {
                                        const person = personnel.find(p => p.id === stmt.personnelId);
                                        return (
                                        <Tr key={stmt.id}>
                                            <Td>{stmt.statementNumber}</Td>
                                            <Td>{person ? `${person.name} ${person.surname}`: 'Bilinmeyen'}</Td>
                                            <Td>{new Date(stmt.startDate).toLocaleDateString('tr-TR')} - {new Date(stmt.endDate).toLocaleDateString('tr-TR')}</Td>
                                            <Td className="font-semibold">{formatCurrency(stmt.netPay, 'TRY')}</Td>
                                            <Td><Badge className={`${STATEMENT_STATUS_COLORS[stmt.status]} dark:text-white`}>{stmt.status}</Badge></Td>
                                            <Td>
                                                <div className="flex items-center space-x-1">
                                                    {stmt.status !== 'Ödendi' && stmt.status !== 'İptal' && ( <PayButton statement={stmt} onPay={handlePayStatement} financialAccounts={financialAccounts} /> )}
                                                    {stmt.status === 'Ödendi' && <Button size="sm" variant="secondary" onClick={() => handleRevertPayment(stmt)}>Ödemeyi Geri Al</Button>}
                                                    <Button size="icon" variant="ghost" onClick={() => handleGeneratePdf(stmt)} title="PDF Görüntüle"><FileTextIcon className="h-4 w-4" /></Button>
                                                    <Button size="icon" variant="ghost" onClick={() => openStatementModal(stmt)} title="Düzenle"><EditIcon className="h-4 w-4" /></Button>
                                                </div>
                                            </Td>
                                        </Tr>
                                    )})}
                                </Tbody>
                            </Table>
                       </div>
                   )}
                   {activeTab === 'payments' && (
                       <div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                <Select value={paymentFilters.personnelId} onChange={e => setPaymentFilters(p => ({...p, personnelId: e.target.value}))}><option value="">Tüm Personeller</option>{personnel.map(p => <option key={p.id} value={p.id}>{p.name} {p.surname}</option>)}</Select>
                                <Select value={paymentFilters.type} onChange={e => setPaymentFilters(p => ({...p, type: e.target.value}))}><option value="">Tüm Tipler</option>{Object.keys(PAYMENT_TYPE_COLORS).map(s => <option key={s} value={s}>{s}</option>)}</Select>
                                <Input type="date" value={paymentFilters.startDate} onChange={e => setPaymentFilters(p => ({...p, startDate: e.target.value}))} />
                                <Input type="date" value={paymentFilters.endDate} onChange={e => setPaymentFilters(p => ({...p, endDate: e.target.value}))} />
                            </div>
                            <Table>
                                <Thead><Tr>
                                    <SortableTh sortKey="date" config={paymentSort} setConfig={setPaymentSort}>Tarih</SortableTh>
                                    <SortableTh sortKey="personnelId" config={paymentSort} setConfig={setPaymentSort}>Personel</SortableTh>
                                    <SortableTh sortKey="type" config={paymentSort} setConfig={setPaymentSort}>Tip</SortableTh>
                                    <Th>Açıklama</Th>
                                    <Th>Ödeme Hesabı</Th>
                                    <Th>Durum</Th>
                                    <SortableTh sortKey="amount" config={paymentSort} setConfig={setPaymentSort}>Tutar</SortableTh>
                                </Tr></Thead>
                                <Tbody>
                                    {filteredPayments.map(p => {
                                        const person = personnel.find(pr => pr.id === p.personnelId);
                                        const account = financialAccounts.find(a => a.id === p.financialAccountId);
                                        return (
                                            <Tr key={p.id}>
                                                <Td>{new Date(p.date).toLocaleString('tr-TR')}</Td>
                                                <Td>{person ? `${person.name} ${person.surname}` : 'Bilinmeyen'}</Td>
                                                <Td><Badge className={`${PAYMENT_TYPE_COLORS[p.type] || 'bg-gray-100'} dark:text-gray-800`}>{p.type}</Badge></Td>
                                                <Td>{p.description}</Td>
                                                <Td>{account?.name || '-'}</Td>
                                                <Td><Badge className={PERSONNEL_PAYMENT_STATUS_COLORS[p.status]}>{p.status}</Badge></Td>
                                                <Td className="font-semibold">{formatCurrency(p.amount, 'TRY')}</Td>
                                            </Tr>
                                        )
                                    })}
                                </Tbody>
                            </Table>
                       </div>
                   )}
                </CardBody>
            </Card>
            
             <StatementModal
                isOpen={isStatementModalOpen}
                onClose={closeModal}
                onSave={handleSaveStatement}
                statementToEdit={statementToEdit}
                personnelList={personnel}
                loads={loads}
                payments={payments}
            />
            <QuickAdvanceModal 
                isOpen={isAdvanceModalOpen}
                onClose={() => setIsAdvanceModalOpen(false)}
                onSave={handleSaveAdvance}
                personnelList={personnel}
                financialAccounts={financialAccounts}
            />
        </div>
    );
};

const PayButton: React.FC<{statement: PersonnelStatement, onPay: (statement: PersonnelStatement, paymentAccountId: string) => void, financialAccounts: FinancialAccount[]}> = ({statement, onPay, financialAccounts}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [accountId, setAccountId] = useState('');

    useEffect(() => {
        if (isOpen) {
            const defaultAccount = financialAccounts.find(a => a.currency === 'TRY');
            if (defaultAccount) setAccountId(defaultAccount.id);
        }
    }, [isOpen, financialAccounts]);

    const handleConfirm = () => {
        if (accountId) {
            onPay(statement, accountId);
            setIsOpen(false);
        }
    };

    return <>
        <Button size="sm" variant="secondary" onClick={() => setIsOpen(true)}>
            <BanknoteIcon className="h-4 w-4 mr-2" />
            Öde
        </Button>
        <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title={`Ekstre Ödemesi: ${statement.statementNumber}`}>
            <div className="space-y-4">
                <p><strong>Personel:</strong> {statement.personnelId}</p>
                <p><strong>Tutar:</strong> <span className="font-bold text-lg">{formatCurrency(statement.netPay, 'TRY')}</span></p>
                <Select label="Ödeme Hesabı" value={accountId} onChange={e => setAccountId(e.target.value)}>
                    <option value="">Seçiniz...</option>
                    {financialAccounts.filter(a => a.currency === 'TRY').map(a => <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.balance, 'TRY')})</option>)}
                </Select>
                 <div className="flex justify-end gap-2 pt-4">
                    <Button variant="secondary" onClick={() => setIsOpen(false)}>İptal</Button>
                    <Button onClick={handleConfirm} disabled={!accountId}>Ödemeyi Onayla</Button>
                </div>
            </div>
        </Modal>
    </>
};

const StatementItemRow: React.FC<{
    item: PersonnelStatementItem;
    onItemChange: (itemId: string, field: keyof PersonnelStatementItem, value: any) => void;
    onRemoveItem: (itemId: string) => void;
}> = ({ item, onItemChange, onRemoveItem }) => {
    const isAuto = useMemo(() => item.id.startsWith('item-'), [item.id]);
    // FIX: Changed logic to use DEDUCTION_TYPES constant for consistency and correctness.
    const isDeduction = DEDUCTION_TYPES.includes(item.type);

    return (
        // FIX: Added conditional styling for deduction items to give them a red appearance.
        <div className={`flex items-center gap-2 p-2 rounded-md transition-colors ${isDeduction ? 'bg-red-50 dark:bg-red-900/20' : 'bg-gray-50 dark:bg-gray-800/50'}`}>
            <div className="flex-grow space-y-1">
                <Input
                    className={`!py-1 text-sm bg-transparent border-0 focus:ring-0 px-1 ${isDeduction ? 'text-red-900 dark:text-red-200 placeholder:text-red-400' : 'text-gray-900 dark:text-gray-200'}`}
                    value={item.description}
                    onChange={e => onItemChange(item.id, 'description', e.target.value)}
                    readOnly={isAuto}
                    placeholder={isDeduction ? "Kesinti açıklaması" : "Hakediş açıklaması"}
                />
                <Badge className={`${(PAYMENT_TYPE_COLORS as any)[item.type] || 'bg-gray-200'} ml-1`}>{item.type}</Badge>
            </div>
            <Input
                className={`!py-1 text-sm w-28 text-right bg-transparent border-0 focus:ring-0 font-semibold ${isDeduction ? 'text-red-800 dark:text-red-200' : 'text-gray-800 dark:text-gray-200'}`}
                type="number"
                step="0.01"
                value={Math.abs(item.amount)}
                onChange={e => onItemChange(item.id, 'amount', e.target.value)}
                readOnly={isAuto && item.type !== 'Maaş'}
            />
            <Button type="button" size="icon" variant="ghost" onClick={() => onRemoveItem(item.id)} disabled={isAuto}>
                <XIcon className="w-4 h-4 text-red-500"/>
            </Button>
        </div>
    );
};


const StatementModal: React.FC<{
    isOpen: boolean; onClose: () => void; onSave: (data: Partial<PersonnelStatement>) => void;
    statementToEdit: PersonnelStatement | null; personnelList: Personnel[]; loads: Load[]; payments: PersonnelPayment[];
}> = ({isOpen, onClose, onSave, statementToEdit, personnelList, loads, payments}) => {
    const [statementData, setStatementData] = useState<Partial<PersonnelStatement>>({ items: [] });
    
    useEffect(() => {
        if (isOpen) {
            if (statementToEdit) setStatementData(statementToEdit);
            else {
                const today = new Date();
                const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
                const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
                setStatementData({ statementNumber: `HAK-${Date.now().toString(36).toUpperCase()}`, startDate: firstDay, endDate: lastDay, items: [], status: 'Hazırlandı' });
            }
        }
    }, [statementToEdit, isOpen]);
    
    useEffect(() => {
        const autoCalculate = () => {
            if (!statementData.personnelId || !statementData.startDate || !statementData.endDate) {
                const manualItems = (statementData.items || []).filter(item => item.id.startsWith('manual-'));
                setStatementData(prev => ({ ...prev, items: manualItems }));
                return;
            }
            const person = personnelList.find(p => p.id === statementData.personnelId);
            if (!person) return;
            const autoItems: PersonnelStatementItem[] = [];
            const startDate = new Date(statementData.startDate);
            const endDate = new Date(statementData.endDate);
            endDate.setHours(23, 59, 59, 999);
            if (person.fixedSalary && person.fixedSalary > 0) {
                let calculatedSalary = 0;
                const loopDate = new Date(startDate);
                while (loopDate <= endDate) {
                    const year = loopDate.getFullYear();
                    const month = loopDate.getMonth();
                    const daysInMonth = new Date(year, month + 1, 0).getDate();
                    calculatedSalary += (person.fixedSalary / daysInMonth);
                    loopDate.setDate(loopDate.getDate() + 1);
                }
                autoItems.push({ id: `item-salary-${Date.now()}`, type: 'Maaş', description: `Dönem Maaş Hakedişi`, amount: Math.round(calculatedSalary) });
            }
            loads.filter(l => l.driverId === person.id && l.destinationDate && new Date(l.destinationDate) >= startDate && new Date(l.destinationDate) <= endDate && (l.status === 'Teslim Edildi' || l.status === 'Faturalandı' || l.status === 'Ödendi') && l.driverBonus).forEach(l => {
                autoItems.push({ id: `item-load-${l.id}`, type: 'Prim', description: `Yük Primi: ${l.loadNumber}`, amount: l.driverBonus!, relatedLoadId: l.id });
            });
            payments.filter(p => p.personnelId === person.id && p.type === 'Avans' && !p.relatedStatementId && new Date(p.date) >= startDate && new Date(p.date) <= endDate).forEach(p => {
                autoItems.push({ id: `item-avans-${p.id}`, type: 'Avans', description: `Mahsup Edilen Avans (${new Date(p.date).toLocaleDateString('tr-TR')})`, amount: -p.amount, relatedLoadId: p.id });
            });
            const manualItems = (statementData.items || []).filter(item => item.id.startsWith('manual-'));
            setStatementData(prev => ({ ...prev, items: [...manualItems, ...autoItems] }));
        };
        autoCalculate();
    }, [statementData.personnelId, statementData.startDate, statementData.endDate, personnelList, loads, payments, isOpen]);

    useEffect(() => {
        const items = statementData.items || [];
        const totalEarnings = items.filter(i => i.amount > 0).reduce((sum, i) => sum + i.amount, 0);
        const totalDeductions = items.filter(i => i.amount < 0).reduce((sum, i) => sum + i.amount, 0);
        const netPay = totalEarnings + totalDeductions;
        setStatementData(prev => ({ ...prev, totalEarnings, totalDeductions, netPay }));
    }, [statementData.items]);

    const handleAddItem = (type: 'Ek Ödeme' | 'Kesinti') => {
        const newItem: PersonnelStatementItem = { id: `manual-${Date.now()}`, type: type, description: '', amount: type === 'Kesinti' ? 0 : 0 };
        setStatementData(prev => ({...prev, items: [...(prev.items || []), newItem]}));
    };

    const handleItemChange = (itemId: string, field: keyof PersonnelStatementItem, value: any) => {
        setStatementData(prev => ({...prev, items: prev.items?.map(item => {
            if (item.id === itemId) {
                const updatedItem = { ...item, [field]: value };
                if (field === 'amount') {
                    const isDeduction = DEDUCTION_TYPES.includes(updatedItem.type);
                    updatedItem.amount = isDeduction ? -Math.abs(Number(value)) : Math.abs(Number(value));
                }
                return updatedItem;
            }
            return item;
        })}));
    };

    const handleRemoveItem = (itemId: string) => setStatementData(prev => ({ ...prev, items: prev.items?.filter(i => i.id !== itemId)}));
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSave(statementData); };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={statementToEdit ? "Hakediş Düzenle" : "Yeni Hakediş Oluştur"} size="6xl">
            <form onSubmit={handleSubmit} className="space-y-4">
                 {statementToEdit?.status === 'Ödendi' && <div className="p-3 mb-4 text-sm text-yellow-800 rounded-lg bg-yellow-50 dark:bg-gray-800 dark:text-yellow-300 flex items-center gap-2" role="alert"><AlertTriangleIcon className="w-5 h-5" /><span className="font-medium">Uyarı:</span> Bu ekstre 'Ödendi' olarak işaretlenmiştir. Yapacağınız değişiklikler mevcut ödeme kaydıyla tutarsızlığa neden olabilir.</div>}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-700/50">
                    <Select label="Personel" value={statementData.personnelId || ''} onChange={e => setStatementData(p => ({...p, personnelId: e.target.value}))} required><option value="">Seçiniz</option>{personnelList.map(p => <option key={p.id} value={p.id}>{p.name} {p.surname}</option>)}</Select>
                    <Input label="Başlangıç Tarihi" type="date" value={statementData.startDate || ''} onChange={e => setStatementData(p => ({...p, startDate: e.target.value}))} />
                    <Input label="Bitiş Tarihi" type="date" value={statementData.endDate || ''} onChange={e => setStatementData(p => ({...p, endDate: e.target.value}))} />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                    <div className="space-y-3">
                        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Hakedişler</h3>
                        {/* FIX: Changed filter logic from amount-based to type-based to correctly categorize new items. */}
                        <div className="space-y-2 p-3 border rounded-lg max-h-96 overflow-y-auto min-h-[200px]">{statementData.items?.filter(i => EARNING_TYPES.includes(i.type)).map(item => (<StatementItemRow key={item.id} item={item} onItemChange={handleItemChange} onRemoveItem={handleRemoveItem} />))}</div>
                        <Button type="button" size="sm" variant="secondary" onClick={() => handleAddItem('Ek Ödeme')}><PlusIcon className="w-4 h-4 mr-2" /> Hakediş Ekle</Button>
                    </div>
                    <div className="space-y-3">
                        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Kesintiler</h3>
                        {/* FIX: Changed filter logic from amount-based to type-based to correctly categorize new items. */}
                        <div className="space-y-2 p-3 border rounded-lg max-h-96 overflow-y-auto min-h-[200px]">{statementData.items?.filter(i => DEDUCTION_TYPES.includes(i.type)).map(item => (<StatementItemRow key={item.id} item={item} onItemChange={handleItemChange} onRemoveItem={handleRemoveItem} />))}</div>
                        <Button type="button" size="sm" variant="secondary" onClick={() => handleAddItem('Kesinti')}><PlusIcon className="w-4 h-4 mr-2" /> Kesinti Ekle</Button>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end pt-4">
                    <Textarea label="Notlar" name="notes" value={statementData.notes || ''} onChange={e => setStatementData(p => ({...p, notes: e.target.value}))} rows={4} />
                    <div className="w-full space-y-2 p-4 rounded-lg bg-gray-50 dark:bg-gray-800/50 border dark:border-gray-700">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-600 dark:text-gray-400">Toplam Hakediş:</span>
                            <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(statementData.totalEarnings || 0, 'TRY')}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-600 dark:text-gray-400">Toplam Kesinti:</span>
                            <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(statementData.totalDeductions || 0, 'TRY')}</span>
                        </div>
                        <div className="flex justify-between text-xl font-bold pt-2 border-t dark:border-gray-600">
                            <span className="text-gray-900 dark:text-white">Net Ödenecek:</span>
                            <span className="text-gray-900 dark:text-white">{formatCurrency(statementData.netPay || 0, 'TRY')}</span>
                        </div>
                    </div>
                </div>
                <div className="flex justify-end space-x-2 pt-4 border-t dark:border-gray-700">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Ekstreyi Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

const QuickAdvanceModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: Partial<PersonnelPayment>) => void;
    personnelList: Personnel[];
    financialAccounts: FinancialAccount[];
}> = ({ isOpen, onClose, onSave, personnelList, financialAccounts }) => {
    const [formData, setFormData] = useState<Partial<PersonnelPayment>>({});

    useEffect(() => {
        if (isOpen) {
            setFormData({
                date: new Date().toISOString().split('T')[0],
                type: 'Avans',
                status: 'Ödenecek',
                description: 'Avans Ödemesi'
            });
        }
    }, [isOpen]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const target = e.target as HTMLInputElement;
        setFormData(prev => ({ ...prev, [name]: target.type === 'number' ? (value ? Number(value) : '') : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Hızlı Avans Ödemesi">
            <form onSubmit={handleSubmit} className="space-y-4">
                <Select label="Personel" name="personnelId" value={formData.personnelId || ''} onChange={handleChange} required>
                    <option value="">Seçiniz</option>
                    {personnelList.map(p => <option key={p.id} value={p.id}>{p.name} {p.surname}</option>)}
                </Select>
                <Input label="Tutar" name="amount" type="number" step="0.01" value={formData.amount || ''} onChange={handleChange} required />
                <Input label="Tarih" name="date" type="date" value={formData.date || ''} onChange={handleChange} required />
                <Textarea label="Açıklama" name="description" value={formData.description || ''} onChange={handleChange} />
                <Select label="Ödeme Hesabı" name="financialAccountId" value={formData.financialAccountId || ''} onChange={handleChange} required>
                    <option value="">Seçiniz</option>
                    {financialAccounts.filter(a => a.currency === 'TRY').map(a => <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.balance, 'TRY')})</option>)}
                </Select>
                <div className="flex justify-end gap-2 pt-4">
                    <Button variant="secondary" type="button" onClick={onClose}>İptal</Button>
                    <Button type="submit">Avansı Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};
export default PayrollPage;