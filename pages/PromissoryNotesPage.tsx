import React, { useState, useContext, useMemo, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { PromissoryNote, Customer, Supplier, FinancialAccount, Transaction, Invoice } from '../types';
import { AppContext } from '../contexts/AppContext';
import { defaultPromissoryNotes } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Textarea from '../components/ui/Textarea';
import { PlusIcon, EditIcon, ChevronsUpDownIcon, ArrowUpIcon, ArrowDownIcon } from '../components/icons';
import Popover from '../components/ui/Popover';
import { formatCurrency } from '../utils/currency';
import Badge from '../components/ui/Badge';
import { PROMISSORY_NOTE_STATUSES, PROMISSORY_NOTE_STATUS_COLORS } from '../constants';

type SortableKeys = 'noteNumber' | 'type' | 'contactId' | 'dueDate' | 'amount' | 'status';

const PromissoryNotesPage: React.FC = () => {
    const { data: notes, create, update, remove } = useLocalStorage<PromissoryNote>('promissory_notes', defaultPromissoryNotes);
    const { data: customers } = useLocalStorage<Customer>('customers');
    const { data: suppliers } = useLocalStorage<Supplier>('suppliers');
    const { data: invoices } = useLocalStorage<Invoice>('invoices');
    const { data: financialAccounts, update: updateAccount } = useLocalStorage<FinancialAccount>('financialAccounts');
    const { data: allTransactions, create: createTransaction, remove: removeTransaction } = useLocalStorage<Transaction>('transactions');
    const { showToast } = useContext(AppContext);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [noteToPay, setNoteToPay] = useState<PromissoryNote | null>(null);
    const [selectedNote, setSelectedNote] = useState<PromissoryNote | null>(null);
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' }>({ key: 'dueDate', direction: 'ascending' });

    const contactMap = useMemo(() => {
        const map = new Map<string, { name: string }>();
        customers.forEach(c => map.set(c.id, { name: c.name }));
        suppliers.forEach(s => map.set(s.id, { name: s.name }));
        return map;
    }, [customers, suppliers]);

    const displayedNotes = useMemo(() => {
        return [...notes].sort((a, b) => {
            const key = sortConfig.key;
            const dir = sortConfig.direction === 'ascending' ? 1 : -1;
            let valA: any = a[key];
            let valB: any = b[key];

            if (key === 'contactId') {
                valA = contactMap.get(a.contactId)?.name || '';
                valB = contactMap.get(b.contactId)?.name || '';
            }

            if (valA < valB) return -1 * dir;
            if (valA > valB) return 1 * dir;
            return 0;
        });
    }, [notes, sortConfig, contactMap]);

    const openModal = (note: PromissoryNote | null = null) => {
        setSelectedNote(note);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedNote(null);
    };

    const handleSave = (data: Partial<PromissoryNote>) => {
        if (selectedNote) {
            update(selectedNote.id, data);
            showToast('Kayıt güncellendi.', 'success');
        } else {
            create(data as any);
            showToast('Kayıt oluşturuldu.', 'success');
        }
        closeModal();
    };
    
    const reversePayment = (noteId: string) => {
        const transaction = allTransactions.find(t => t.relatedDocumentId === noteId);
        if (transaction) {
            const account = financialAccounts.find(acc => acc.id === transaction.financialAccountId);
            if (account) {
                // Reverse the amount: if it was an income (negative amount), add it back. If it was an expense (positive), subtract it.
                updateAccount(account.id, { balance: account.balance - transaction.amount });
            }
            removeTransaction(transaction.id);
        }
    };
    
    const handleStatusChange = (note: PromissoryNote, newStatus: PromissoryNote['status']) => {
        const wasPaid = note.status === 'Ödendi';
        const isPaid = newStatus === 'Ödendi';

        if (wasPaid && !isPaid) {
            reversePayment(note.id);
            update(note.id, { status: newStatus });
            showToast('Ödeme geri alındı ve durum güncellendi.', 'success');
        } else if (!wasPaid && isPaid) {
            setNoteToPay(note);
            setIsPaymentModalOpen(true);
        } else {
            update(note.id, { status: newStatus });
            showToast('Durum güncellendi.', 'success');
        }
    };
    
    const handleConfirmPayment = (paymentAccountId: string) => {
        if (!noteToPay || !paymentAccountId) return;
        
        const account = financialAccounts.find(acc => acc.id === paymentAccountId);
        if (!account) {
            showToast('Hesap bulunamadı.', 'error');
            return;
        }

        const isReceivable = noteToPay.type.includes('Alınan');
        const transactionAmount = isReceivable ? -noteToPay.amount : noteToPay.amount;
        const accountBalanceChange = isReceivable ? noteToPay.amount : -noteToPay.amount;
        
        createTransaction({
            date: new Date().toISOString(),
            type: isReceivable ? 'Tahsilat' : 'Ödeme',
            description: `${noteToPay.noteNumber} Nolu ${noteToPay.type} Ödemesi`,
            amount: transactionAmount,
            currency: noteToPay.currency,
            contactId: noteToPay.contactId,
            contactType: noteToPay.contactType,
            financialAccountId: paymentAccountId,
            relatedDocumentId: noteToPay.id,
        } as any);

        updateAccount(paymentAccountId, { balance: account.balance + accountBalanceChange });
        update(noteToPay.id, { status: 'Ödendi' });

        showToast(`${noteToPay.noteNumber} ödendi olarak işaretlendi.`, 'success');
        setIsPaymentModalOpen(false);
        setNoteToPay(null);
    };

    const requestSort = (key: SortableKeys) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const SortableTh: React.FC<{ children: React.ReactNode, sortKey: SortableKeys }> = ({ children, sortKey }) => {
        const isSorted = sortConfig.key === sortKey;
        return (
            <Th>
                <button onClick={() => requestSort(sortKey)} className="flex items-center gap-2 group">
                    {children}
                    <span className="opacity-50 group-hover:opacity-100">
                        {isSorted ? (sortConfig.direction === 'ascending' ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />) : <ChevronsUpDownIcon className="h-4 w-4" />}
                    </span>
                </button>
            </Th>
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Çek/Senet Yönetimi</h1>
                <Button onClick={() => openModal()}><PlusIcon className="h-5 w-5 mr-2" />Yeni Kayıt</Button>
            </div>

            <Card>
                <CardBody className="!p-0">
                    <Table>
                        <Thead>
                            <Tr>
                                <SortableTh sortKey="noteNumber">Numara</SortableTh>
                                <SortableTh sortKey="type">Tip</SortableTh>
                                <SortableTh sortKey="contactId">Cari</SortableTh>
                                <SortableTh sortKey="dueDate">Vade Tarihi</SortableTh>
                                <SortableTh sortKey="amount">Tutar</SortableTh>
                                <SortableTh sortKey="status">Durum</SortableTh>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {displayedNotes.map(note => (
                                <Tr key={note.id}>
                                    <Td>{note.noteNumber}</Td>
                                    <Td>{note.type}</Td>
                                    <Td>{contactMap.get(note.contactId)?.name || '-'}</Td>
                                    <Td>{new Date(note.dueDate).toLocaleDateString('tr-TR')}</Td>
                                    <Td className="font-semibold">{formatCurrency(note.amount, note.currency)}</Td>
                                    <Td>
                                        <Popover trigger={<Badge className={`${PROMISSORY_NOTE_STATUS_COLORS[note.status]} cursor-pointer`}>{note.status}</Badge>} contentClassName="w-40">
                                            <div className="p-1">
                                                {PROMISSORY_NOTE_STATUSES.map(status => (
                                                    <button key={status} onClick={() => handleStatusChange(note, status)} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">{status}</button>
                                                ))}
                                            </div>
                                        </Popover>
                                    </Td>
                                    <Td>
                                        <Button size="icon" variant="ghost" onClick={() => openModal(note)}><EditIcon className="h-4 w-4" /></Button>
                                    </Td>
                                </Tr>
                            ))}
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
            
            <PromissoryNoteForm isOpen={isModalOpen} onClose={closeModal} note={selectedNote} onSave={handleSave} customers={customers} suppliers={suppliers} invoices={invoices} />

            {noteToPay && (
                 <Modal isOpen={isPaymentModalOpen} onClose={() => setIsPaymentModalOpen(false)} title={`Ödeme Onayı: ${noteToPay.noteNumber}`}>
                    <PaymentConfirmationForm note={noteToPay} financialAccounts={financialAccounts} onConfirm={handleConfirmPayment} onCancel={() => setIsPaymentModalOpen(false)} />
                </Modal>
            )}
        </div>
    );
};


interface PromissoryNoteFormProps { isOpen: boolean; onClose: () => void; note: PromissoryNote | null; onSave: (data: Partial<PromissoryNote>) => void; customers: Customer[]; suppliers: Supplier[]; invoices: Invoice[]; }
const PromissoryNoteForm: React.FC<PromissoryNoteFormProps> = ({ isOpen, onClose, note, onSave, customers, suppliers, invoices }) => {
    const [formData, setFormData] = useState<Partial<PromissoryNote>>({});
    
    useEffect(() => {
        if (isOpen) {
            setFormData(note || { type: 'Alınan Çek', contactType: 'customer', status: 'Portföyde', currency: 'TRY', issueDate: new Date().toISOString().split('T')[0] });
        }
    }, [note, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => {
            const newState = { ...prev, [name]: value };
            if (name === 'type') {
                if (value.includes('Alınan')) {
                    newState.contactType = 'customer';
                } else {
                    newState.contactType = 'supplier';
                }
                newState.contactId = '';
                newState.relatedInvoiceId = undefined;
            }
            if (name === 'contactId') {
                newState.relatedInvoiceId = undefined;
            }
            return newState;
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    const contactList = formData.contactType === 'customer' ? customers : suppliers;
    
    const unpaidInvoices = useMemo(() => {
        if (formData.contactType !== 'customer' || !formData.contactId) return [];
        return invoices.filter(inv => inv.customerId === formData.contactId && (inv.status === 'Oluşturuldu' || inv.status === 'Gönderildi'));
    }, [formData.contactId, formData.contactType, invoices]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={note ? "Kaydı Düzenle" : "Yeni Kayıt Ekle"} size="lg">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="Çek/Senet No" name="noteNumber" value={formData.noteNumber || ''} onChange={handleChange} required />
                    <Select label="Tip" name="type" value={formData.type || ''} onChange={handleChange}>
                        <option>Alınan Çek</option><option>Verilen Çek</option><option>Alınan Senet</option><option>Verilen Senet</option>
                    </Select>
                    <Select label="Cari Tipi" name="contactType" value={formData.contactType || ''} onChange={handleChange} disabled>
                        <option value="customer">Müşteri</option><option value="supplier">Tedarikçi</option>
                    </Select>
                    <Select label="Cari Hesap" name="contactId" value={formData.contactId || ''} onChange={handleChange} required>
                        <option value="">Seçiniz...</option>
                        {contactList.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </Select>
                    <Input label="Veriliş Tarihi" name="issueDate" type="date" value={formData.issueDate?.split('T')[0] || ''} onChange={handleChange} required />
                    <Input label="Vade Tarihi" name="dueDate" type="date" value={formData.dueDate?.split('T')[0] || ''} onChange={handleChange} required />
                </div>
                {formData.contactType === 'customer' && (
                     <Select label="İlişkili Fatura (Opsiyonel)" name="relatedInvoiceId" value={formData.relatedInvoiceId || ''} onChange={handleChange} disabled={unpaidInvoices.length === 0}>
                        <option value="">Fatura Seçin...</option>
                        {unpaidInvoices.map(inv => <option key={inv.id} value={inv.id}>{inv.invoiceNumber} - {formatCurrency(inv.totalAmount, inv.currency)}</option>)}
                    </Select>
                )}
                <div className="grid grid-cols-2 gap-4">
                    <Input label="Tutar" name="amount" type="number" step="0.01" value={formData.amount || ''} onChange={handleChange} required />
                    <Select label="Para Birimi" name="currency" value={formData.currency || ''} onChange={handleChange}>
                        <option value="TRY">TRY</option><option value="USD">USD</option><option value="EUR">EUR</option>
                    </Select>
                </div>
                <Textarea label="Açıklama" name="description" value={formData.description || ''} onChange={handleChange} rows={2} />
                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

const PaymentConfirmationForm: React.FC<{
    note: PromissoryNote,
    financialAccounts: FinancialAccount[],
    onConfirm: (paymentAccountId: string) => void,
    onCancel: () => void
}> = ({ note, financialAccounts, onConfirm, onCancel }) => {
    const [accountId, setAccountId] = useState('');

    return (
        <div className="space-y-4">
            <p><strong>Cari:</strong> {note.contactId}</p>
            <p><strong>Tutar:</strong> <span className="font-bold text-lg">{formatCurrency(note.amount, note.currency)}</span></p>
            <Select label="Ödemenin Yapılacağı/Alınacağı Kasa/Banka Hesabı" value={accountId} onChange={e => setAccountId(e.target.value)} required>
                <option value="">Hesap Seçiniz...</option>
                {financialAccounts.filter(a => a.currency === note.currency).map(a => <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.balance, a.currency)})</option>)}
            </Select>
            <div className="flex justify-end gap-2 pt-4">
                <Button variant="secondary" onClick={onCancel}>İptal</Button>
                <Button onClick={() => onConfirm(accountId)} disabled={!accountId}>Ödemeyi Onayla</Button>
            </div>
        </div>
    )
}

export default PromissoryNotesPage;