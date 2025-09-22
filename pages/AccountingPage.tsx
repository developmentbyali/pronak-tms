

import React, { useState, useMemo, useContext, useEffect, useCallback } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import type { Customer, Supplier, FinancialAccount, Transaction, Invoice, Personnel, PersonnelPayment, Load, Expense, MaintenanceLog, Settings } from '../types';
import { CurrencyContext, Currency } from '../contexts/CurrencyContext';
import { formatCurrency } from '../utils/currency';
import { defaultCustomers, defaultSuppliers, defaultFinancialAccounts, defaultTransactions, defaultInvoices, defaultPersonnel, defaultPersonnelPayments } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import StatCard from '../components/ui/StatCard';
import { DollarSignIcon, UsersIcon, BuildingIcon, PlusIcon, EditIcon, TrashIcon, ChevronsUpDownIcon, ArrowUpIcon, ArrowDownIcon, FileTextIcon, AlertTriangleIcon } from '../components/icons';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Textarea from '../components/ui/Textarea';
import { AppContext } from '../contexts/AppContext';

type ActiveTab = 'cari' | 'kasa' | 'islemler';
type Contact = (Customer | Supplier | Personnel) & { type: 'customer' | 'supplier' | 'personnel' };


// --- PDF Generation Functions ---

const generateCariStatementPdfHtml = (contact: Contact, transactions: Transaction[], companySettings: Settings | null, summary: {totalDebit: number, totalCredit: number, finalBalance: number}): string => {
    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('tr-TR');
    const runningBalance = { value: 0 };

    const itemsHtml = transactions.map(t => {
        let debit = 0;
        let credit = 0;
        if (contact.type === 'customer' || contact.type === 'personnel') {
            if (t.amount > 0) debit = t.amount; else credit = Math.abs(t.amount);
        } else {
            if (t.amount < 0) debit = Math.abs(t.amount); else credit = t.amount;
        }
        runningBalance.value += (debit - credit);

        return `
            <tr>
                <td>${formatDate(t.date)}</td>
                <td>${t.description}</td>
                <td class="text-right">${debit > 0 ? formatCurrency(debit, t.currency) : '-'}</td>
                <td class="text-right">${credit > 0 ? formatCurrency(credit, t.currency) : '-'}</td>
                <td class="text-right">${formatCurrency(runningBalance.value, t.currency)}</td>
            </tr>
        `;
    }).join('');

    return `
        <!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Hesap Ekstresi - ${contact.name}</title><script src="https://cdn.tailwindcss.com"></script></head>
        <body class="font-sans p-8 bg-white"><div class="container mx-auto max-w-4xl">
            <header class="flex justify-between items-start mb-8 pb-4 border-b">
                <div>
                    ${companySettings?.companyLogo && companySettings.companyLogo.startsWith('data:image') ? `<img src="${companySettings.companyLogo}" alt="Logo" style="max-height: 80px;">` : `<div class="text-5xl">${companySettings?.companyLogo || '🚚'}</div>`}
                    <h1 class="text-xl font-bold mt-2">${companySettings?.companyName || ''}</h1>
                    <p class="text-xs text-gray-600">${companySettings?.companyVKN || ''}</p>
                </div>
                <div class="text-right">
                    <h2 class="text-2xl font-bold text-gray-700">CARİ HESAP EKSTRESİ</h2>
                    <p><strong>Firma:</strong> ${contact.name}</p>
                    <p><strong>Rapor Tarihi:</strong> ${new Date().toLocaleDateString('tr-TR')}</p>
                </div>
            </header>
            <table class="w-full text-xs">
                <thead class="bg-gray-100"><tr>
                    <th class="py-2 px-3 text-left">Tarih</th><th class="py-2 px-3 text-left">Açıklama</th>
                    <th class="py-2 px-3 text-right">Borç</th><th class="py-2 px-3 text-right">Alacak</th><th class="py-2 px-3 text-right">Bakiye</th>
                </tr></thead>
                <tbody>${itemsHtml}</tbody>
                <tfoot class="bg-gray-100 font-bold">
                    <tr><td colspan="2" class="py-2 px-3 text-right">Toplamlar:</td><td class="py-2 px-3 text-right">${formatCurrency(summary.totalDebit, 'TRY')}</td><td class="py-2 px-3 text-right">${formatCurrency(summary.totalCredit, 'TRY')}</td><td></td></tr>
                    <tr><td colspan="4" class="py-3 px-3 text-right text-base">Genel Bakiye:</td><td class="py-3 px-3 text-right text-base">${formatCurrency(summary.finalBalance, 'TRY')} ${summary.finalBalance > 0 ? ' (Borç)' : ' (Alacak)'}</td></tr>
                </tfoot>
            </table>
        </div></body></html>`;
};

const generateFinancialAccountStatementPdfHtml = (account: FinancialAccount, transactions: Transaction[], companySettings: Settings | null, summary: { openingBalance: number, totalIn: number, totalOut: number, closingBalance: number }): string => {
    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('tr-TR');
    let runningBalance = summary.openingBalance;

    const itemsHtml = transactions.map(t => {
        const income = t.amount > 0 ? t.amount : 0;
        const expense = t.amount < 0 ? Math.abs(t.amount) : 0;
        runningBalance += t.amount;
        return `
            <tr>
                <td>${formatDate(t.date)}</td><td>${t.description}</td>
                <td class="text-right">${income > 0 ? formatCurrency(income, account.currency) : '-'}</td>
                <td class="text-right">${expense > 0 ? formatCurrency(expense, account.currency) : '-'}</td>
                <td class="text-right">${formatCurrency(runningBalance, account.currency)}</td>
            </tr>
        `;
    }).join('');

    return `
         <!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Hesap Ekstresi - ${account.name}</title><script src="https://cdn.tailwindcss.com"></script></head>
        <body class="font-sans p-8 bg-white"><div class="container mx-auto max-w-4xl">
            <header class="flex justify-between items-start mb-8 pb-4 border-b">
                <div>
                    ${companySettings?.companyLogo && companySettings.companyLogo.startsWith('data:image') ? `<img src="${companySettings.companyLogo}" alt="Logo" style="max-height: 80px;">` : `<div class="text-5xl">${companySettings?.companyLogo || '🚚'}</div>`}
                </div>
                <div class="text-right">
                    <h2 class="text-2xl font-bold text-gray-700">HESAP EKSTRESİ</h2>
                    <p><strong>Hesap:</strong> ${account.name} (${account.currency})</p>
                    <p><strong>Rapor Tarihi:</strong> ${new Date().toLocaleDateString('tr-TR')}</p>
                </div>
            </header>
            <table class="w-full text-xs">
                <thead class="bg-gray-100"><tr>
                    <th class="py-2 px-3 text-left">Tarih</th><th class="py-2 px-3 text-left">Açıklama</th>
                    <th class="py-2 px-3 text-right">Giriş (+)</th><th class="py-2 px-3 text-right">Çıkış (-)</th><th class="py-2 px-3 text-right">Bakiye</th>
                </tr></thead>
                <tbody>
                    <tr class="font-semibold"><td colspan="4" class="py-2 px-3 text-right">Açılış Bakiyesi:</td><td class="py-2 px-3 text-right">${formatCurrency(summary.openingBalance, account.currency)}</td></tr>
                    ${itemsHtml}
                </tbody>
                <tfoot class="bg-gray-100 font-bold">
                    <tr><td colspan="2" class="py-2 px-3 text-right">Toplamlar:</td><td class="py-2 px-3 text-right">${formatCurrency(summary.totalIn, account.currency)}</td><td class="py-2 px-3 text-right">${formatCurrency(summary.totalOut, account.currency)}</td><td></td></tr>
                    <tr><td colspan="4" class="py-3 px-3 text-right text-base">Kapanış Bakiyesi:</td><td class="py-3 px-3 text-right text-base">${formatCurrency(summary.closingBalance, account.currency)}</td></tr>
                </tfoot>
            </table>
        </div></body></html>`;
};


// --- Modals and Forms ---

const TransactionFormModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: Partial<Transaction>) => void;
    transactionToEdit: Partial<Transaction> | null;
    customers: Customer[];
    suppliers: Supplier[];
    personnel: Personnel[];
    financialAccounts: FinancialAccount[];
}> = ({ isOpen, onClose, onSave, transactionToEdit, customers, suppliers, personnel, financialAccounts }) => {

    const [formData, setFormData] = useState<Partial<Transaction>>({});

    useEffect(() => {
        if (isOpen) {
            setFormData(transactionToEdit || { date: new Date().toISOString().split('T')[0], currency: 'TRY' });
        }
    }, [transactionToEdit, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const target = e.target as HTMLInputElement;
        setFormData(prev => ({ ...prev, [name]: target.type === 'number' ? Number(value) : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    const contactList = useMemo(() => {
        switch (formData.contactType) {
            case 'customer': return customers;
            case 'supplier': return suppliers;
            case 'personnel': return personnel.map(p => ({ ...p, name: `${p.name} ${p.surname}` }));
            default: return [];
        }
    }, [formData.contactType, customers, suppliers, personnel]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={formData.id ? "İşlem Düzenle" : "Yeni İşlem Ekle"} size="lg">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <Input label="Tarih" name="date" type="date" value={formData.date?.split('T')[0] || ''} onChange={handleChange} required />
                    <Select label="Tip" name="type" value={formData.type || ''} onChange={handleChange}>
                        <option>Fatura</option><option>Masraf</option><option>Tahsilat</option><option>Ödeme</option><option>Personel Ödemesi</option><option>Açılış Fişi</option>
                    </Select>
                    <Select label="Cari Tipi" name="contactType" value={formData.contactType || ''} onChange={handleChange}>
                        <option value="customer">Müşteri</option><option value="supplier">Tedarikçi</option><option value="personnel">Personel</option>
                    </Select>
                     <Select label="Cari Hesap" name="contactId" value={formData.contactId || ''} onChange={handleChange}>
                        <option value="">Seçiniz...</option>
                        {contactList.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </Select>
                </div>
                <Textarea label="Açıklama" name="description" value={formData.description || ''} onChange={handleChange} />
                <div className="grid grid-cols-2 gap-4">
                     <Input label="Tutar" name="amount" type="number" step="0.01" value={formData.amount || ''} onChange={handleChange} />
                     <Select label="Para Birimi" name="currency" value={formData.currency || ''} onChange={handleChange}>
                        <option value="TRY">TRY</option><option value="USD">USD</option><option value="EUR">EUR</option>
                    </Select>
                </div>
                <Select label="Kasa/Banka Hesabı" name="financialAccountId" value={formData.financialAccountId || ''} onChange={handleChange}>
                    <option value="">(Nakit Değilse Boş Bırakın)</option>
                    {financialAccounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name} ({acc.currency})</option>)}
                </Select>
                 <div className="grid grid-cols-2 gap-4">
                    <Input label="Ödemeyi Yapan (İsteğe Bağlı)" name="paidBy" value={formData.paidBy || ''} onChange={handleChange} placeholder="Örn: Ahmet Yılmaz (Şoför)" />
                    <Input label="Ödemeyi Alan (İsteğe Bağlı)" name="receivedBy" value={formData.receivedBy || ''} onChange={handleChange} placeholder="Örn: Ayşe Çelik (Muhasebe)" />
                </div>
                 <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    )

}


const AccountStatementModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    contact: Contact | null;
    transactions: Transaction[];
    updateTransaction: (id: string, updates: Partial<Transaction>) => void;
    removeTransaction: (id: string) => void;
    customers: Customer[];
    suppliers: Supplier[];
    personnel: Personnel[];
    financialAccounts: FinancialAccount[];
    loads: Load[];
    invoices: Invoice[];
    expenses: Expense[];
    maintenanceLogs: MaintenanceLog[];
    companySettings: Settings | null;
}> = ({ isOpen, onClose, contact, transactions: allTransactions, updateTransaction, removeTransaction, customers, suppliers, personnel, financialAccounts, loads, invoices, expenses, maintenanceLogs, companySettings }) => {

    const { baseCurrency, convertToTRY } = useContext(CurrencyContext);
    const { showToast } = useContext(AppContext);
    const [isTransactionFormOpen, setIsTransactionFormOpen] = useState(false);
    const [transactionToEdit, setTransactionToEdit] = useState<Partial<Transaction> | null>(null);

    const contactTransactions = useMemo(() => {
        if (!contact) return [];
        return allTransactions
            .filter(t => t.contactId === contact.id)
            .map(t => {
                let warning = null;
                if (t.relatedDocumentId) {
                    let docExists = false;
                    if (t.type === 'Fatura') docExists = !!invoices.find(d => d.id === t.relatedDocumentId);
                    else if (t.relatedDocumentId.startsWith('load-')) docExists = !!loads.find(d => d.id === t.relatedDocumentId);
                    else if (t.relatedDocumentId.startsWith('exp-')) docExists = !!expenses.find(d => d.id === t.relatedDocumentId);
                    else if (t.relatedDocumentId.startsWith('maint-')) docExists = !!maintenanceLogs.find(d => d.id === t.relatedDocumentId);
                    
                    if (!docExists) {
                        warning = 'İlişkili ana kayıt (fatura, masraf vb.) silinmiş.';
                    }
                }
                return { ...t, integrityWarning: warning };
            })
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [contact, allTransactions, invoices, loads, expenses, maintenanceLogs]);
    
    const handlePrint = () => {
        if (!contact) return;
        const totalDebit = contactTransactions.reduce((acc, t) => acc + (t.amount > 0 ? convertToTRY(t.amount, t.currency) : 0), 0);
        const totalCredit = contactTransactions.reduce((acc, t) => acc + (t.amount < 0 ? Math.abs(convertToTRY(t.amount, t.currency)) : 0), 0);
        const finalBalance = totalDebit - totalCredit;

        // Note: For suppliers, the logic is reversed in the UI, but the underlying data is consistent. We pass the raw totals.
        const summary = { totalDebit, totalCredit, finalBalance };

        const html = generateCariStatementPdfHtml(contact, contactTransactions, companySettings, summary);
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(html);
            win.document.close();
            setTimeout(() => win.print(), 500);
        } else {
            showToast('Lütfen pop-up pencerelere izin verin.', 'error');
        }
    };


    const handleEdit = (transaction: Transaction) => {
        setTransactionToEdit(transaction);
        setIsTransactionFormOpen(true);
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Bu işlemi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.')) {
            removeTransaction(id);
        }
    };
    
    const handleSaveTransaction = (data: Partial<Transaction>) => {
        if (data.id) {
            updateTransaction(data.id, data);
        }
        setIsTransactionFormOpen(false);
        setTransactionToEdit(null);
    };

    let runningBalance = 0;
    
    const finalBalanceInTry = contactTransactions.reduce((acc, t) => acc + convertToTRY(t.amount, t.currency), 0);
    
    const finalBalanceDisplay = contact?.type === 'customer' || contact?.type === 'personnel' ? finalBalanceInTry : -finalBalanceInTry;


    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`${contact?.name} - Hesap Ekstresi (TRY)`} size="6xl">
            <div className="min-h-[60vh] flex flex-col">
                <div className="mb-4 flex justify-end">
                    <Button variant="secondary" onClick={handlePrint}><FileTextIcon className="h-4 w-4 mr-2"/>PDF Yazdır</Button>
                </div>
                <div className="flex-grow overflow-y-auto">
                    <Table>
                        <Thead>
                            <Tr>
                                <Th>Tarih</Th>
                                <Th>Açıklama</Th>
                                <Th className="text-right">Borç</Th>
                                <Th className="text-right">Alacak</Th>
                                <Th className="text-right">Bakiye</Th>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {contactTransactions.map(t => {
                                const amountInTRY = convertToTRY(t.amount, t.currency);
                                const financialAccount = financialAccounts.find(fa => fa.id === t.financialAccountId);
                                let debit = 0;
                                let credit = 0;
                                
                                if (contact?.type === 'customer' || contact?.type === 'personnel') {
                                    if (amountInTRY > 0) debit = amountInTRY; else credit = Math.abs(amountInTRY);
                                } else { 
                                    if (amountInTRY < 0) debit = Math.abs(amountInTRY); else credit = amountInTRY;
                                }
                                
                                runningBalance += (debit - credit);

                                return (
                                    <Tr key={t.id} className={t.integrityWarning ? 'bg-yellow-50 dark:bg-yellow-900/20' : ''}>
                                        <Td>{new Date(t.date).toLocaleDateString('tr-TR')}</Td>
                                        <Td>
                                            <p className="font-medium">{t.description}</p>
                                            <div className="text-xs text-gray-500 space-y-0.5 mt-1">
                                                {financialAccount && <div className="flex items-center gap-1.5"><DollarSignIcon className="w-3 h-3"/> {financialAccount.name}</div>}
                                                {t.paidBy && <div><span className="font-semibold">Ödeyen:</span> {t.paidBy}</div>}
                                                {t.receivedBy && <div><span className="font-semibold">Alan:</span> {t.receivedBy}</div>}
                                                {t.type && <div className="italic">{t.type}</div>}
                                            </div>
                                            {t.integrityWarning && (
                                                <div className="flex items-center gap-1 mt-1 text-yellow-600 text-xs font-semibold">
                                                    <AlertTriangleIcon className="w-4 h-4" />
                                                    <span>{t.integrityWarning}</span>
                                                </div>
                                            )}
                                        </Td>
                                        <Td className="text-right">{debit > 0 ? formatCurrency(debit, baseCurrency) : '-'}</Td>
                                        <Td className="text-right text-green-600">{credit > 0 ? formatCurrency(credit, baseCurrency) : '-'}</Td>
                                        <Td className={`text-right font-semibold ${runningBalance >= 0 ? 'text-gray-800 dark:text-gray-200' : 'text-red-600'}`}>
                                            {formatCurrency(runningBalance, baseCurrency)}
                                            {runningBalance >= 0 ? ' B' : ' A'}
                                        </Td>
                                        <Td>
                                            <div className="flex items-center space-x-1">
                                                <Button size="icon" variant="ghost" onClick={() => handleEdit(t)}><EditIcon className="h-4 w-4" /></Button>
                                                <Button size="icon" variant="ghost" onClick={() => handleDelete(t.id)}><TrashIcon className="h-4 w-4 text-red-500" /></Button>
                                            </div>
                                        </Td>
                                    </Tr>
                                )
                            })}
                        </Tbody>
                    </Table>
                </div>
                <div className="mt-auto pt-4 border-t-2 dark:border-gray-700 flex justify-end text-lg font-bold pr-6">
                    <div className="min-w-[250px] text-right">
                        <span>Son Bakiye: </span>
                        <span className={finalBalanceDisplay >= 0 ? 'text-red-600' : 'text-green-600'}>
                             {formatCurrency(Math.abs(finalBalanceDisplay), baseCurrency)}
                             {finalBalanceDisplay >= 0 ? ' Borçlu' : ' Alacaklı'}
                        </span>
                    </div>
                </div>
            </div>
             <TransactionFormModal
                isOpen={isTransactionFormOpen}
                onClose={() => setIsTransactionFormOpen(false)}
                onSave={handleSaveTransaction}
                transactionToEdit={transactionToEdit}
                customers={customers}
                suppliers={suppliers}
                personnel={personnel}
                financialAccounts={financialAccounts}
            />
        </Modal>
    );
};


const FinancialAccountStatementModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    account: FinancialAccount | null;
    allTransactions: Transaction[];
    customers: Customer[];
    suppliers: Supplier[];
    personnel: Personnel[];
    companySettings: Settings | null;
}> = ({ isOpen, onClose, account, allTransactions, customers, suppliers, personnel, companySettings }) => {
    const { showToast } = useContext(AppContext);
    const [filters, setFilters] = useState({ startDate: '', endDate: '' });

    const filteredTransactions = useMemo(() => {
        if (!account) return [];
        return allTransactions
            .filter(t => {
                if (t.financialAccountId !== account.id) return false;
                if (filters.startDate && new Date(t.date) < new Date(filters.startDate)) return false;
                if (filters.endDate) {
                    const endDate = new Date(filters.endDate);
                    endDate.setHours(23, 59, 59, 999);
                    if (new Date(t.date) > endDate) return false;
                }
                return true;
            })
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [account, allTransactions, filters]);
    
    const summary = useMemo(() => {
        if (!account) return { openingBalance: 0, totalIn: 0, totalOut: 0, closingBalance: 0 };

        const openingBalance = account.balance - filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
        const totalIn = filteredTransactions.reduce((sum, t) => sum + (t.amount > 0 ? t.amount : 0), 0);
        const totalOut = filteredTransactions.reduce((sum, t) => sum + (t.amount < 0 ? Math.abs(t.amount) : 0), 0);
        
        return { openingBalance, totalIn, totalOut, closingBalance: account.balance };
    }, [account, filteredTransactions]);
    
    const handlePrint = () => {
        if (!account) return;
        const html = generateFinancialAccountStatementPdfHtml(account, filteredTransactions, companySettings, summary);
        const win = window.open('', '_blank');
        if(win) {
            win.document.write(html);
            win.document.close();
            setTimeout(() => win.print(), 500);
        } else {
             showToast('Lütfen pop-up pencerelere izin verin.', 'error');
        }
    };
    
    let runningBalance = summary.openingBalance;

    if (!account) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`${account.name} - Hesap Ekstresi`} size="6xl">
            <div className="min-h-[60vh] flex flex-col">
                <div className="flex justify-between items-center mb-4">
                     <div className="flex items-center gap-4">
                        <Input label="Başlangıç" type="date" value={filters.startDate} onChange={e => setFilters(p => ({ ...p, startDate: e.target.value }))} />
                        <Input label="Bitiş" type="date" value={filters.endDate} onChange={e => setFilters(p => ({ ...p, endDate: e.target.value }))} />
                    </div>
                    <Button variant="secondary" onClick={handlePrint}><FileTextIcon className="h-4 w-4 mr-2"/>PDF Yazdır</Button>
                </div>
                <div className="flex-grow overflow-y-auto">
                    <Table>
                         <Thead>
                            <Tr>
                                <Th>Tarih</Th><Th>Açıklama</Th>
                                <Th className="text-right">Giriş</Th><Th className="text-right">Çıkış</Th><Th className="text-right">Bakiye</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                             <Tr className="font-semibold bg-gray-50 dark:bg-gray-700/50">
                                <Td colSpan={4} className="text-right">Filtre Başlangıç Bakiyesi</Td>
                                <Td className="text-right">{formatCurrency(summary.openingBalance, account.currency)}</Td>
                            </Tr>
                            {filteredTransactions.map(t => {
                                const income = t.amount > 0 ? t.amount : 0;
                                const expense = t.amount < 0 ? Math.abs(t.amount) : 0;
                                runningBalance += t.amount;
                                return (
                                    <Tr key={t.id}>
                                        <Td>{new Date(t.date).toLocaleDateString('tr-TR')}</Td>
                                        <Td>{t.description}</Td>
                                        <Td className="text-right text-green-600">{income > 0 ? formatCurrency(income, account.currency) : '-'}</Td>
                                        <Td className="text-right text-red-600">{expense > 0 ? formatCurrency(expense, account.currency) : '-'}</Td>
                                        <Td className="text-right font-semibold">{formatCurrency(runningBalance, account.currency)}</Td>
                                    </Tr>
                                );
                            })}
                        </Tbody>
                    </Table>
                </div>
                 <div className="mt-auto pt-4 border-t-2 dark:border-gray-700 flex justify-end text-lg font-bold pr-6">
                    <span>Son Bakiye: {formatCurrency(account.balance, account.currency)}</span>
                 </div>
            </div>
        </Modal>
    );
};


// --- Main Component ---

const AccountingPage: React.FC = () => {
    const { data: customers } = useLocalStorage<Customer>('customers', defaultCustomers);
    const { data: suppliers } = useLocalStorage<Supplier>('suppliers', defaultSuppliers);
    const { data: personnel } = useLocalStorage<Personnel>('personnel', defaultPersonnel);
    const { data: financialAccounts, create: createAccount, update: updateAccount } = useLocalStorage<FinancialAccount>('financialAccounts', defaultFinancialAccounts);
    const { data: transactions, update: updateTransaction, remove: removeTransaction } = useLocalStorage<Transaction>('transactions', defaultTransactions);
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: invoices } = useLocalStorage<Invoice>('invoices');
    const { data: expenses } = useLocalStorage<Expense>('expenses');
    const { data: maintenanceLogs } = useLocalStorage<MaintenanceLog>('maintenance_logs');
    
    const { baseCurrency, convertToTRY } = useContext(CurrencyContext);
    const { settings } = useContext(AppContext);
    
    const [activeTab, setActiveTab] = useState<ActiveTab>('cari');
    const [isStatementOpen, setIsStatementOpen] = useState(false);
    const [isFinancialStatementOpen, setIsFinancialStatementOpen] = useState(false);
    const [isAccountFormOpen, setIsAccountFormOpen] = useState(false);
    const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
    const [selectedAccount, setSelectedAccount] = useState<FinancialAccount | null>(null);

    const [customerFilters, setCustomerFilters] = useState({ name: '' });
    const [supplierFilters, setSupplierFilters] = useState({ name: '' });
    const [accountFilters, setAccountFilters] = useState({ name: '', type: '', currency: '' });
    const [transactionFilters, setTransactionFilters] = useState({ description: '', type: '', contactType: '', financialAccountId: '' });

    const [customerSort, setCustomerSort] = useState<{ key: string, dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });
    const [supplierSort, setSupplierSort] = useState<{ key: string, dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });
    const [accountSort, setAccountSort] = useState<{ key: string, dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });
    const [transactionSort, setTransactionSort] = useState<{ key: string, dir: 'asc' | 'desc' }>({ key: 'date', dir: 'desc' });
    
    const calculateTotalBalanceInTRY = useCallback((balances: { [c in Currency]?: number } = {}) => {
        let total = 0;
        if (balances.TRY) total += balances.TRY;
        if (balances.USD) total += convertToTRY(balances.USD, 'USD');
        if (balances.EUR) total += convertToTRY(balances.EUR, 'EUR');
        return total;
    }, [convertToTRY]);

    const contactBalances = useMemo(() => {
        const balances: { [key: string]: { [c in Currency]?: number } } = {};
        transactions.forEach(t => {
            if (!balances[t.contactId]) balances[t.contactId] = {};
            const currency = t.currency || 'TRY';
            if (!balances[t.contactId][currency]) balances[t.contactId][currency] = 0;
            balances[t.contactId][currency]! += t.amount;
        });
        return balances;
    }, [transactions]);
    
    const totalReceivables = useMemo(() => {
        let total = 0;
        customers.forEach(c => {
            const balanceTRY = calculateTotalBalanceInTRY(contactBalances[c.id]);
            if (balanceTRY > 0) {
                total += balanceTRY;
            }
        });
        return total;
    }, [contactBalances, customers, calculateTotalBalanceInTRY]);
    
    const totalPayables = useMemo(() => {
        let total = 0;
        suppliers.forEach(s => {
            const balanceTRY = calculateTotalBalanceInTRY(contactBalances[s.id]);
            if (balanceTRY < 0) {
                total += balanceTRY;
            }
        });
        return total;
    }, [contactBalances, suppliers, calculateTotalBalanceInTRY]);

    const totalCashBank = useMemo(() => financialAccounts.reduce((sum, acc) => sum + convertToTRY(acc.balance, acc.currency), 0), [financialAccounts, convertToTRY]);
    
    const genericSort = (data: any[], config: { key: string, dir: 'asc' | 'desc' }) => {
        return [...data].sort((a, b) => {
            let valA = a[config.key];
            let valB = b[config.key];
            if (typeof valA === 'string') valA = valA.toLowerCase();
            if (typeof valB === 'string') valB = valB.toLowerCase();
            if (valA < valB) return config.dir === 'asc' ? -1 : 1;
            if (valA > valB) return config.dir === 'asc' ? 1 : -1;
            return 0;
        });
    };
    
    const filteredAndSortedCustomers = useMemo(() => {
        const withBalance = customers.map(c => ({...c, balance: calculateTotalBalanceInTRY(contactBalances[c.id])}));
        const filtered = withBalance.filter(c => c.name.toLowerCase().includes(customerFilters.name.toLowerCase()));
        return genericSort(filtered, customerSort);
    }, [customers, contactBalances, customerFilters, customerSort, calculateTotalBalanceInTRY]);
    
    const filteredAndSortedSuppliers = useMemo(() => {
        const withBalance = suppliers.map(s => ({...s, balance: calculateTotalBalanceInTRY(contactBalances[s.id])}));
        const filtered = withBalance.filter(s => s.name.toLowerCase().includes(supplierFilters.name.toLowerCase()));
        return genericSort(filtered, supplierSort);
    }, [suppliers, contactBalances, supplierFilters, supplierSort, calculateTotalBalanceInTRY]);

    const filteredAndSortedAccounts = useMemo(() => {
        const filtered = financialAccounts.filter(acc => 
            acc.name.toLowerCase().includes(accountFilters.name.toLowerCase()) &&
            (accountFilters.type ? acc.type === accountFilters.type : true) &&
            (accountFilters.currency ? acc.currency === accountFilters.currency : true)
        );
        return genericSort(filtered, accountSort);
    }, [financialAccounts, accountFilters, accountSort]);

    const filteredAndSortedTransactions = useMemo(() => {
        const allContacts = [...customers, ...suppliers, ...personnel.map(p => ({...p, name: `${p.name} ${p.surname}`}))];
        const filtered = transactions.filter(t => {
            const contact = allContacts.find(c => c.id === t.contactId);
            return (
                (
                    t.description.toLowerCase().includes(transactionFilters.description.toLowerCase()) ||
                    (contact?.name.toLowerCase().includes(transactionFilters.description.toLowerCase()))
                ) &&
                (transactionFilters.type ? t.type === transactionFilters.type : true) &&
                (transactionFilters.contactType ? t.contactType === transactionFilters.contactType : true) &&
                (transactionFilters.financialAccountId ? t.financialAccountId === transactionFilters.financialAccountId : true)
            )
        });
        return genericSort(filtered, transactionSort);
    }, [transactions, transactionFilters, transactionSort, customers, suppliers, personnel]);


    const openStatementModal = (contact: Contact) => {
        setSelectedContact(contact);
        setIsStatementOpen(true);
    };
    const closeStatementModal = () => {
        setIsStatementOpen(false);
        setSelectedContact(null);
    };
    const openFinancialStatementModal = (account: FinancialAccount) => {
        setSelectedAccount(account);
        setIsFinancialStatementOpen(true);
    };
    const closeFinancialStatementModal = () => {
        setIsFinancialStatementOpen(false);
        setSelectedAccount(null);
    };

    const openAccountModal = (account: FinancialAccount | null = null) => {
        setSelectedAccount(account);
        setIsAccountFormOpen(true);
    };
    const closeAccountModal = () => {
        setIsAccountFormOpen(false);
        setSelectedAccount(null);
    };
    const handleSaveAccount = (data: Partial<FinancialAccount>) => {
        if (selectedAccount) {
            updateAccount(selectedAccount.id, data);
        } else {
            createAccount(data as any);
        }
        closeAccountModal();
    };
    
    const topCustomerData = useMemo(() => {
        const customerRevenue: {[key: string]: number} = {};
        transactions.filter(t => t.contactType === 'customer').forEach(t => {
            if (!customerRevenue[t.contactId]) customerRevenue[t.contactId] = 0;
            customerRevenue[t.contactId] += convertToTRY(t.amount, t.currency);
        });
        return Object.entries(customerRevenue)
            .map(([id, total]) => ({ name: customers.find(c=>c.id === id)?.name || 'Bilinmeyen', Ciro: Math.round(total) }))
            .filter(item => item.Ciro > 0)
            .sort((a,b) => b.Ciro - a.Ciro)
            .slice(0, 5);
    }, [transactions, customers, convertToTRY]);
    
    const topSupplierData = useMemo(() => {
        const supplierPayments: {[key: string]: number} = {};
        transactions.filter(t => t.contactType === 'supplier').forEach(t => {
            if (!supplierPayments[t.contactId]) supplierPayments[t.contactId] = 0;
            supplierPayments[t.contactId] += convertToTRY(t.amount, t.currency);
        });
        return Object.entries(supplierPayments)
            .map(([id, total]) => ({ name: suppliers.find(s=>s.id === id)?.name || 'Bilinmeyen', Ödeme: Math.round(Math.abs(total)) }))
            .filter(item => item.Ödeme > 0)
            .sort((a,b) => b.Ödeme - a.Ödeme)
            .slice(0, 5);
    }, [transactions, suppliers, convertToTRY]);


    const TabButton: React.FC<{ tab: ActiveTab, label: string }> = ({ tab, label }) => (
        <button
            onClick={() => setActiveTab(tab)}
            className={`whitespace-nowrap py-3 px-4 rounded-t-lg font-medium text-sm transition-colors ${
                activeTab === tab
                    ? 'bg-white dark:bg-gray-800 border-t border-l border-r border-gray-200 dark:border-gray-700'
                    : 'bg-gray-100 dark:bg-gray-900 text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700'
            }`}
        >
            {label}
        </button>
    );
    
    const SortableTh: React.FC<{ children: React.ReactNode, sortKey: string, config: { key: string, dir: 'asc'|'desc' }, setConfig: Function }> = ({ children, sortKey, config, setConfig }) => {
        const isSorted = config.key === sortKey;
        const toggleSort = () => {
            if (isSorted) {
                setConfig({ key: sortKey, dir: config.dir === 'asc' ? 'desc' : 'asc' });
            } else {
                setConfig({ key: sortKey, dir: 'asc' });
            }
        };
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

    const renderBalance = (balance: number, type: 'customer' | 'supplier') => {
        const effectiveBalance = type === 'supplier' ? balance * -1 : balance;
        if (effectiveBalance > 0.01) return <span className="text-red-600 font-semibold">{formatCurrency(effectiveBalance, baseCurrency)} (Borçlu)</span>;
        if (effectiveBalance < -0.01) return <span className="text-green-600 font-semibold">{formatCurrency(Math.abs(effectiveBalance), baseCurrency)} (Alacaklı)</span>;
        return <span>{formatCurrency(0, baseCurrency)}</span>;
    };
    
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Muhasebe Paneli</h1>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Toplam Alacak (Müşteriler)" value={formatCurrency(totalReceivables, baseCurrency)} icon={<UsersIcon />} colorClass="text-green-500" />
                <StatCard title="Toplam Borç (Tedarikçiler)" value={formatCurrency(Math.abs(totalPayables), baseCurrency)} icon={<BuildingIcon />} colorClass="text-red-500" />
                <StatCard title="Kasa & Banka Toplamı (TRY Eşdeğeri)" value={formatCurrency(totalCashBank, baseCurrency)} icon={<DollarSignIcon />} colorClass="text-blue-500" />
            </div>

            <div>
                <div className="flex space-x-2">
                    <TabButton tab="cari" label="Cari Hesaplar" />
                    <TabButton tab="kasa" label="Kasa, Banka ve Kartlar" />
                    <TabButton tab="islemler" label="Tüm İşlemler" />
                </div>
                <Card className="rounded-t-none border-t-0">
                    <CardBody>
                        {activeTab === 'cari' && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <Card>
                                        <CardHeader><CardTitle>Müşteri Carileri</CardTitle></CardHeader>
                                        <CardBody>
                                            <div className="mb-4"><Input placeholder="Müşteri adıyla filtrele..." value={customerFilters.name} onChange={e => setCustomerFilters({ name: e.target.value })}/></div>
                                            <Table>
                                                <Thead><Tr>
                                                    <SortableTh sortKey="name" config={customerSort} setConfig={setCustomerSort}>Müşteri</SortableTh>
                                                    <SortableTh sortKey="balance" config={customerSort} setConfig={setCustomerSort}>Bakiye</SortableTh>
                                                    <Th>İşlemler</Th>
                                                </Tr></Thead>
                                                <Tbody>
                                                    {filteredAndSortedCustomers.map(c => (
                                                        <Tr key={c.id}>
                                                            <Td>{c.name}<br/><span className="text-xs text-gray-500">{c.vkn}</span></Td>
                                                            <Td>{renderBalance(c.balance, 'customer')}</Td>
                                                            <Td><Button variant="ghost" size="sm" onClick={() => openStatementModal({...c, type: 'customer'})}>Ekstre</Button></Td>
                                                        </Tr>
                                                    ))}
                                                </Tbody>
                                            </Table>
                                        </CardBody>
                                    </Card>
                                     <Card>
                                        <CardHeader><CardTitle>Tedarikçi Carileri</CardTitle></CardHeader>
                                        <CardBody>
                                            <div className="mb-4"><Input placeholder="Tedarikçi adıyla filtrele..." value={supplierFilters.name} onChange={e => setSupplierFilters({ name: e.target.value })}/></div>
                                            <Table>
                                                <Thead><Tr>
                                                    <SortableTh sortKey="name" config={supplierSort} setConfig={setSupplierSort}>Tedarikçi</SortableTh>
                                                    <SortableTh sortKey="balance" config={supplierSort} setConfig={setSupplierSort}>Bakiye</SortableTh>
                                                    <Th>İşlemler</Th>
                                                </Tr></Thead>
                                                <Tbody>
                                                    {filteredAndSortedSuppliers.map(s => (
                                                        <Tr key={s.id}>
                                                            <Td>{s.name}<br/><span className="text-xs text-gray-500">{s.category}</span></Td>
                                                            <Td>{renderBalance(s.balance, 'supplier')}</Td>
                                                            <Td><Button variant="ghost" size="sm" onClick={() => openStatementModal({...s, type: 'supplier'})}>Ekstre</Button></Td>
                                                        </Tr>
                                                    ))}
                                                </Tbody>
                                            </Table>
                                        </CardBody>
                                    </Card>
                                </div>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6 border-t dark:border-gray-700">
                                    <Card>
                                        <CardHeader><CardTitle>Top 5 Müşteri Cirosu</CardTitle></CardHeader>
                                        <CardBody>
                                            <ResponsiveContainer width="100%" height={250}>
                                                <BarChart data={topCustomerData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                                                    <XAxis type="number" stroke="currentColor" fontSize={10} tickFormatter={(v) => formatCurrency(v, baseCurrency)} />
                                                    <YAxis type="category" dataKey="name" stroke="currentColor" fontSize={10} width={80} />
                                                    <Tooltip contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', border: 'none' }} formatter={(value) => formatCurrency(value as number, baseCurrency)} />
                                                    <Bar dataKey="Ciro" fill="#10b981" radius={[0, 4, 4, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </CardBody>
                                    </Card>
                                    <Card>
                                        <CardHeader><CardTitle>Top 5 Tedarikçi Ödemesi</CardTitle></CardHeader>
                                        <CardBody>
                                            <ResponsiveContainer width="100%" height={250}>
                                                <BarChart data={topSupplierData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                                                    <XAxis type="number" stroke="currentColor" fontSize={10} tickFormatter={(v) => formatCurrency(v, baseCurrency)} />
                                                    <YAxis type="category" dataKey="name" stroke="currentColor" fontSize={10} width={80} />
                                                    <Tooltip contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', border: 'none' }} formatter={(value) => formatCurrency(value as number, baseCurrency)} />
                                                    <Bar dataKey="Ödeme" fill="#ef4444" radius={[0, 4, 4, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </CardBody>
                                    </Card>
                                </div>
                            </div>
                        )}
                        {activeTab === 'kasa' && (
                             <div>
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="text-xl font-semibold">Kasa, Banka ve Kart Hesapları</h3>
                                    <Button onClick={() => openAccountModal()}><PlusIcon className="h-4 w-4 mr-2"/>Hesap Ekle</Button>
                                </div>
                                <div className="grid grid-cols-3 gap-4 mb-4">
                                    <Input placeholder="Hesap adı ile filtrele..." value={accountFilters.name} onChange={e => setAccountFilters(p => ({...p, name: e.target.value}))} />
                                    <Select value={accountFilters.type} onChange={e => setAccountFilters(p => ({...p, type: e.target.value}))}><option value="">Tüm Tipler</option><option>Banka</option><option>Kasa</option><option>Kredi Kartı</option><option>Çek/Senet</option></Select>
                                    <Select value={accountFilters.currency} onChange={e => setAccountFilters(p => ({...p, currency: e.target.value}))}><option value="">Tüm Para Birimleri</option><option>TRY</option><option>USD</option><option>EUR</option></Select>
                                </div>
                                <Table>
                                    <Thead><Tr>
                                        <SortableTh sortKey="name" config={accountSort} setConfig={setAccountSort}>Hesap Adı</SortableTh>
                                        <Th>Detaylar</Th>
                                        <SortableTh sortKey="balance" config={accountSort} setConfig={setAccountSort}>Bakiye</SortableTh>
                                        <Th>İşlemler</Th>
                                    </Tr></Thead>
                                    <Tbody>
                                        {filteredAndSortedAccounts.map(acc => (
                                            <Tr key={acc.id}>
                                                <Td>{acc.name}<br/><span className="text-xs text-gray-500">{acc.type}</span></Td>
                                                <Td className="text-xs text-gray-600 dark:text-gray-400">
                                                    {acc.type === 'Banka' && `IBAN: ${acc.iban || 'N/A'}`}
                                                    {acc.type === 'Kredi Kartı' && (
                                                        <div>
                                                            <p>Ekstre: Ayın {acc.statementDay || 'N/A'}. günü</p>
                                                            <p>Son Ödeme: Ayın {acc.paymentDueDay || 'N/A'}. günü</p>
                                                        </div>
                                                    )}
                                                     {acc.type === 'Çek/Senet' && (
                                                        <div>
                                                            <p>Vade: {acc.dueDate ? new Date(acc.dueDate).toLocaleDateString('tr-TR') : 'N/A'}</p>
                                                            <p>Keşideci: {acc.payer || 'N/A'}</p>
                                                        </div>
                                                    )}
                                                    {acc.notes && <p className="italic mt-1">Not: {acc.notes}</p>}
                                                </Td>
                                                <Td className="font-semibold">{formatCurrency(acc.balance, acc.currency)}</Td>
                                                <Td>
                                                    <div className="flex items-center space-x-1">
                                                        <Button size="sm" variant="ghost" onClick={() => openFinancialStatementModal(acc)}>Ekstre</Button>
                                                        <Button size="icon" variant="ghost" onClick={() => openAccountModal(acc)}><EditIcon className="h-4 w-4" /></Button>
                                                    </div>
                                                </Td>
                                            </Tr>
                                        ))}
                                    </Tbody>
                                </Table>
                            </div>
                        )}
                        {activeTab === 'islemler' && (
                            <div>
                                <h3 className="text-xl font-semibold mb-3">Tüm Finansal İşlemler</h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                     <Input placeholder="Açıklama veya cari ara..." value={transactionFilters.description} onChange={e => setTransactionFilters(p => ({...p, description: e.target.value}))} />
                                     <Select value={transactionFilters.type} onChange={e => setTransactionFilters(p => ({...p, type: e.target.value}))}>
                                        <option value="">Tüm Tipler</option><option>Fatura</option><option>Masraf</option><option>Tahsilat</option><option>Ödeme</option><option>Personel Ödemesi</option><option>Açılış Fişi</option>
                                     </Select>
                                     <Select value={transactionFilters.contactType} onChange={e => setTransactionFilters(p => ({...p, contactType: e.target.value}))}>
                                        <option value="">Tüm Cari Tipleri</option><option value="customer">Müşteri</option><option value="supplier">Tedarikçi</option><option value="personnel">Personel</option>
                                     </Select>
                                      <Select value={transactionFilters.financialAccountId} onChange={e => setTransactionFilters(p => ({...p, financialAccountId: e.target.value}))}>
                                        <option value="">Tüm Hesaplar</option>
                                        {financialAccounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
                                     </Select>
                                </div>
                                <Table>
                                    <Thead><Tr>
                                        <SortableTh sortKey="date" config={transactionSort} setConfig={setTransactionSort}>Tarih</SortableTh>
                                        <SortableTh sortKey="type" config={transactionSort} setConfig={setTransactionSort}>Tip</SortableTh>
                                        <SortableTh sortKey="description" config={transactionSort} setConfig={setTransactionSort}>Açıklama</SortableTh>
                                        <SortableTh sortKey="amount" config={transactionSort} setConfig={setTransactionSort}>Tutar</SortableTh>
                                        <Th>Cari Hesap</Th>
                                    </Tr></Thead>
                                    <Tbody>
                                        {filteredAndSortedTransactions.map(t => {
                                            const allContacts = [...customers, ...suppliers, ...personnel.map(p => ({...p, name: `${p.name} ${p.surname}`}))];
                                            const contact = allContacts.find(c => c.id === t.contactId);
                                            return (
                                                <Tr key={t.id}>
                                                    <Td>{new Date(t.date).toLocaleDateString('tr-TR')}</Td>
                                                    <Td>{t.type}</Td>
                                                    <Td>{t.description}</Td>
                                                    <Td className={t.amount >= 0 ? 'text-green-600' : 'text-red-600'}>{formatCurrency(t.amount, t.currency)}</Td>
                                                    <Td>{contact?.name || 'N/A'}</Td>
                                                </Tr>
                                            )
                                        })}
                                    </Tbody>
                                </Table>
                            </div>
                        )}
                    </CardBody>
                </Card>
            </div>

            <AccountStatementModal 
                isOpen={isStatementOpen}
                onClose={closeStatementModal}
                contact={selectedContact}
                transactions={transactions}
                updateTransaction={updateTransaction}
                removeTransaction={removeTransaction}
                customers={customers}
                suppliers={suppliers}
                personnel={personnel}
                financialAccounts={financialAccounts}
                loads={loads}
                invoices={invoices}
                expenses={expenses}
                maintenanceLogs={maintenanceLogs}
                companySettings={settings}
            />
            <FinancialAccountStatementModal
                isOpen={isFinancialStatementOpen}
                onClose={closeFinancialStatementModal}
                account={selectedAccount}
                allTransactions={transactions}
                customers={customers}
                suppliers={suppliers}
                personnel={personnel}
                companySettings={settings}
            />
            <FinancialAccountForm
                isOpen={isAccountFormOpen}
                onClose={closeAccountModal}
                account={selectedAccount}
                onSave={handleSaveAccount}
            />
        </div>
    );
};

interface FinancialAccountFormProps {
    isOpen: boolean;
    onClose: () => void;
    account: FinancialAccount | null;
    onSave: (data: Partial<FinancialAccount>) => void;
}

const FinancialAccountForm: React.FC<FinancialAccountFormProps> = ({ isOpen, onClose, account, onSave }) => {
    const [formData, setFormData] = useState<Partial<FinancialAccount>>({});

    useEffect(() => {
        if (isOpen) {
            setFormData(account || { type: 'Banka', currency: 'TRY', status: 'Aktif' });
        }
    }, [account, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const target = e.target as HTMLInputElement;
        setFormData(prev => ({ ...prev, [name]: target.type === 'number' ? Number(value) : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={account ? "Hesap Düzenle" : "Yeni Hesap Ekle"} size="lg">
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="Hesap Adı" name="name" value={formData.name || ''} onChange={handleChange} required />
                    <Select label="Hesap Tipi" name="type" value={formData.type || ''} onChange={handleChange}>
                        <option value="Banka">Banka</option>
                        <option value="Kasa">Kasa</option>
                        <option value="Kredi Kartı">Kredi Kartı</option>
                        <option value="Çek/Senet">Çek/Senet</option>
                    </Select>
                     <Select label="Para Birimi" name="currency" value={formData.currency || ''} onChange={handleChange}>
                        <option value="TRY">TRY</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                    </Select>
                    <Input label="Başlangıç Bakiyesi" name="balance" type="number" step="0.01" value={formData.balance || ''} onChange={handleChange} required />
                </div>

                {formData.type === 'Banka' && (
                    <div className="p-4 border rounded-md space-y-4 bg-gray-50 dark:bg-gray-700/50">
                        <h4 className="font-semibold">Banka Detayları</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <Input label="Banka Adı" name="bankName" value={formData.bankName || ''} onChange={handleChange}/>
                             <Input label="Şube Adı" name="branchName" value={formData.branchName || ''} onChange={handleChange}/>
                             <Input label="Hesap Numarası" name="accountNumber" value={formData.accountNumber || ''} onChange={handleChange}/>
                             <Input label="IBAN" name="iban" value={formData.iban || ''} onChange={handleChange}/>
                        </div>
                    </div>
                )}
                 {formData.type === 'Kredi Kartı' && (
                    <div className="p-4 border rounded-md space-y-4 bg-gray-50 dark:bg-gray-700/50">
                        <h4 className="font-semibold">Kredi Kartı Detayları</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <Input label="Kart Sahibi" name="cardholderName" value={formData.cardholderName || ''} onChange={handleChange}/>
                             <Input label="Kredi Limiti" name="creditLimit" type="number" value={formData.creditLimit || ''} onChange={handleChange}/>
                             <Input label="Ekstre Kesim Günü" name="statementDay" type="number" min="1" max="31" value={formData.statementDay || ''} onChange={handleChange}/>
                             <Input label="Son Ödeme Günü" name="paymentDueDay" type="number" min="1" max="31" value={formData.paymentDueDay || ''} onChange={handleChange}/>
                             <Input containerClassName="md:col-span-2" label="Son Ödemeden Kaç Gün Önce Hatırlat" name="reminderDays" type="number" min="1" max="30" value={formData.reminderDays || ''} onChange={handleChange}/>
                        </div>
                    </div>
                )}
                 {formData.type === 'Çek/Senet' && (
                    <div className="p-4 border rounded-md space-y-4 bg-gray-50 dark:bg-gray-700/50">
                        <h4 className="font-semibold">Çek/Senet Detayları</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <Input label="Çek/Senet No" name="checkNumber" value={formData.checkNumber || ''} onChange={handleChange}/>
                             <Input label="Keşideci (Ödeyen)" name="payer" value={formData.payer || ''} onChange={handleChange}/>
                             <Input label="Alınma Tarihi" name="issueDate" type="date" value={formData.issueDate || ''} onChange={handleChange}/>
                             <Input label="Vade Tarihi" name="dueDate" type="date" value={formData.dueDate || ''} onChange={handleChange}/>
                             <Input containerClassName="md:col-span-2" label="Referans (Fatura No)" name="referenceNumber" value={formData.referenceNumber || ''} onChange={handleChange}/>
                        </div>
                    </div>
                )}
                
                <Textarea label="Notlar" name="notes" value={formData.notes || ''} onChange={handleChange} rows={2} />

                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

export default AccountingPage;