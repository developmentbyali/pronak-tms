import React, { useState, useContext, useMemo, useEffect, useRef } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import type { Expense, Vehicle, Supplier, Personnel, Transaction, Settings, ExpenseCategory, Load } from '../types';
import { AppContext } from '../contexts/AppContext';
import { CurrencyContext } from '../contexts/CurrencyContext';
import { formatCurrency } from '../utils/currency';
import { EXPENSE_STATUSES, EXPENSE_STATUS_COLORS } from '../constants';
import { defaultExpenses, defaultPersonnel, defaultExpenseCategories } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { PlusIcon, EditIcon, ChevronsUpDownIcon, ArrowUpIcon, ArrowDownIcon, DollarSignIcon, SearchIcon, FilterIcon, XIcon, EyeIcon, FileTextIcon, UploadCloudIcon, DownloadIcon } from '../components/icons';
import FinancialSummary from '../components/FinancialSummary';
import StatCard from '../components/ui/StatCard';
import Textarea from '../components/ui/Textarea';
import Popover from '../components/ui/Popover';

const generateObservationPdfHtml = (expense: Expense, vehicle: Vehicle | undefined, supplier: Supplier | undefined, person: Personnel | undefined, settings: Settings | null, expenseCategoryName: string): string => {
    const formatDate = (dateString?: string) => dateString ? new Date(dateString).toLocaleDateString('tr-TR') : '-';

    return `
        <!DOCTYPE html>
        <html lang="tr">
        <head>
            <meta charset="UTF-8">
            <title>Masraf Gözlem Raporu - ${expense.referenceNumber || expense.id}</title>
            <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body class="font-sans p-8 bg-white">
            <div class="container mx-auto max-w-4xl">
                <header class="flex justify-between items-start mb-8 pb-4 border-b">
                    <div>
                        ${settings?.companyLogo && settings.companyLogo.startsWith('data:image') ? `<img src="${settings.companyLogo}" alt="Logo" style="max-height: 80px;">` : `<div class="text-5xl">${settings?.companyLogo || '🚚'}</div>`}
                    </div>
                    <div class="text-right">
                        <h2 class="text-2xl font-bold text-gray-700">MASRAF GÖZLEM RAPORU</h2>
                        <p class="text-gray-600"><strong>Rapor Tarihi:</strong> ${new Date().toLocaleDateString('tr-TR')}</p>
                    </div>
                </header>
                <section class="mb-8">
                    <h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Masraf Detayları</h3>
                    <table class="w-full text-left">
                        <tbody>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Tarih:</td><td class="py-2">${formatDate(expense.date)}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Kategori:</td><td class="py-2">${expenseCategoryName}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Tutar:</td><td class="py-2 font-bold">${formatCurrency(expense.amount, expense.currency)}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Açıklama:</td><td class="py-2">${expense.description}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Referans No:</td><td class="py-2">${expense.referenceNumber || '-'}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">İlgili Araç:</td><td class="py-2">${vehicle?.plate || '-'}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">İlgili Personel:</td><td class="py-2">${person ? `${person.name} ${person.surname}` : '-'}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Tedarikçi:</td><td class="py-2">${supplier?.name || '-'}</td></tr>
                        </tbody>
                    </table>
                </section>
                <section>
                    <h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Gözlemler / Notlar</h3>
                    <div class="p-4 border rounded-lg min-h-[200px] whitespace-pre-wrap bg-gray-50">
                        ${expense.observationNotes || 'Bu masraf için özel bir gözlem notu girilmemiştir.'}
                    </div>
                </section>
                <footer class="mt-16 pt-8 border-t grid grid-cols-2 gap-16 text-center">
                    <div>
                        <p class="font-bold">Hazırlayan</p>
                        <div class="mt-16 border-t border-gray-400">İsim / İmza</div>
                    </div>
                    <div>
                        <p class="font-bold">Onaylayan</p>
                        <div class="mt-16 border-t border-gray-400">İsim / İmza</div>
                    </div>
                </footer>
            </div>
        </body>
        </html>
    `;
};

const ExpensesPage: React.FC = () => {
    const { data: expenses, create, update: updateExpense } = useLocalStorage<Expense>('expenses', defaultExpenses);
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { data: suppliers } = useLocalStorage<Supplier>('suppliers');
    const { data: personnel } = useLocalStorage<Personnel>('personnel', defaultPersonnel);
    const { data: allTransactions, upsert: upsertTransaction, remove: removeTransaction } = useLocalStorage<Transaction>('transactions');
    const { data: expenseCategories } = useLocalStorage<ExpenseCategory>('expenseCategories', defaultExpenseCategories);
    const { data: loads } = useLocalStorage<Load>('loads');
    const { showToast, settings } = useContext(AppContext);
    const { convertToTRY, baseCurrency } = useContext(CurrencyContext);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
    const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'ascending' | 'descending' }>({ key: 'date', direction: 'descending' });
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState({ expenseCategoryId: '', vehicleId: '', supplierId: '', personnelId: '', startDate: '', endDate: '' });
    const [chartDateRange, setChartDateRange] = useState({ start: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1).toISOString().split('T')[0], end: new Date().toISOString().split('T')[0] });
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [expenseForDetails, setExpenseForDetails] = useState<Expense | null>(null);
    const [vehicleChartCategories, setVehicleChartCategories] = useState<string[]>(expenseCategories.map(c => c.name));
    const [activeTab, setActiveTab] = useState<'all' | 'approved' | 'draft' | 'cancelled'>('all');

    const approvedExpenses = useMemo(() => {
        return expenses.filter(expense => expense.status === 'Onaylandı');
    }, [expenses]);

    const dashboardStats = useMemo(() => {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthlyExpenses = approvedExpenses.filter(e => new Date(e.date) >= startOfMonth);
        const totalMonthly = monthlyExpenses.reduce((sum, e) => sum + convertToTRY(e.amount, e.currency), 0);
        const totalOverall = approvedExpenses.reduce((sum, e) => sum + convertToTRY(e.amount, e.currency), 0);
        const categoryCounts = monthlyExpenses.reduce((acc, e) => {
            const categoryName = expenseCategories.find(c => c.id === e.expenseCategoryId)?.name || 'Bilinmeyen';
            acc[categoryName] = (acc[categoryName] || 0) + convertToTRY(e.amount, e.currency);
            return acc;
        }, {} as { [key: string]: number });
        const topCategory = Object.entries(categoryCounts).sort((a,b) => b[1] - a[1])[0]?.[0] || 'N/A';
        return { totalMonthly, totalOverall, monthlyCount: monthlyExpenses.length, topCategory };
    }, [approvedExpenses, convertToTRY, expenseCategories]);

    const expenseByCategoryChartData = useMemo(() => {
        const startDate = chartDateRange.start ? new Date(chartDateRange.start) : null;
        const endDate = chartDateRange.end ? new Date(chartDateRange.end) : null;
        if (endDate) endDate.setHours(23, 59, 59, 999);

        const filteredExpenses = approvedExpenses.filter(e => {
            const expenseDate = new Date(e.date);
            if (startDate && expenseDate < startDate) return false;
            if (endDate && expenseDate > endDate) return false;
            return true;
        });

        return expenseCategories.map(category => ({
            name: category.name,
            Tutar: filteredExpenses
                .filter(e => e.expenseCategoryId === category.id)
                .reduce((sum, e) => sum + convertToTRY(e.amount, e.currency), 0)
        }));
    }, [approvedExpenses, convertToTRY, chartDateRange, expenseCategories]);
    
    const expenseByVehicleChartData = useMemo(() => {
        const startDate = chartDateRange.start ? new Date(chartDateRange.start) : null;
        const endDate = chartDateRange.end ? new Date(chartDateRange.end) : null;
        if (endDate) endDate.setHours(23, 59, 59, 999);

        const filteredExpenses = approvedExpenses.filter(e => {
            const expenseDate = new Date(e.date);
            if (startDate && expenseDate < startDate) return false;
            if (endDate && expenseDate > endDate) return false;
            const categoryName = expenseCategories.find(c => c.id === e.expenseCategoryId)?.name;
            if (!categoryName || !vehicleChartCategories.includes(categoryName)) return false;
            return !!e.vehicleId;
        });

        const byVehicle = filteredExpenses.reduce((acc, e) => {
            if (!e.vehicleId) return acc;
            const key = e.vehicleId;
            const amount = convertToTRY(e.amount, e.currency);
            acc[key] = (acc[key] || 0) + amount;
            return acc;
        }, {} as { [key: string]: number });

        return Object.entries(byVehicle)
            .map(([vehicleId, total]) => ({
                name: vehicles.find(v => v.id === vehicleId)?.plate || 'Bilinmeyen',
                Tutar: total
            }))
            .sort((a, b) => b.Tutar - a.Tutar)
            .slice(0, 10);
    }, [approvedExpenses, vehicles, convertToTRY, chartDateRange, vehicleChartCategories, expenseCategories]);


    const displayedExpenses = useMemo(() => {
        let data = [...expenses];

        switch(activeTab) {
            case 'approved': data = data.filter(e => e.status === 'Onaylandı'); break;
            case 'draft': data = data.filter(e => e.status === 'Taslak'); break;
            case 'cancelled': data = data.filter(e => e.status === 'İptal Edildi'); break;
        }

        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            data = data.filter(e => e.description.toLowerCase().includes(lowerSearch) || (e.referenceNumber || '').toLowerCase().includes(lowerSearch) || (suppliers.find(s => s.id === e.supplierId)?.name || '').toLowerCase().includes(lowerSearch));
        }
        data = data.filter(e => {
            if (filters.expenseCategoryId && e.expenseCategoryId !== filters.expenseCategoryId) return false;
            if (filters.vehicleId && e.vehicleId !== filters.vehicleId) return false;
            if (filters.supplierId && e.supplierId !== filters.supplierId) return false;
            if (filters.personnelId && e.personnelId !== filters.personnelId) return false;
            if (filters.startDate) try { if (new Date(e.date) < new Date(filters.startDate)) return false; } catch (err) {}
            if (filters.endDate) try { const end = new Date(filters.endDate); end.setHours(23, 59, 59, 999); if (new Date(e.date) > end) return false; } catch (err) {}
            return true;
        });
        if (sortConfig.key) {
            data.sort((a, b) => {
                if (sortConfig.key === 'category') {
                    const aName = expenseCategories.find(c => c.id === a.expenseCategoryId)?.name || '';
                    const bName = expenseCategories.find(c => c.id === b.expenseCategoryId)?.name || '';
                    if (aName < bName) return sortConfig.direction === 'ascending' ? -1 : 1;
                    if (aName > bName) return sortConfig.direction === 'ascending' ? 1 : -1;
                    return 0;
                }
                const aValue = a[sortConfig.key as keyof Expense] || '';
                const bValue = b[sortConfig.key as keyof Expense] || '';
                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return data;
    }, [expenses, searchTerm, filters, sortConfig, suppliers, expenseCategories, activeTab]);

    const openModal = (expense: Expense | null = null) => { setSelectedExpense(expense); setIsModalOpen(true); };
    const closeModal = () => { setIsModalOpen(false); setSelectedExpense(null); };
    const handleOpenDetailsModal = (expense: Expense) => { setExpenseForDetails(expense); setIsDetailsModalOpen(true); };
    
    const readFileAsDataURL = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = (error) => reject(error);
            reader.readAsDataURL(file);
        });
    };

    const handleSave = async (data: Partial<Expense>, file: File | null) => {
        const wasCancelled = selectedExpense?.status === 'İptal Edildi';
        const isCancelled = data.status === 'İptal Edildi';
        
        let finalData = { ...data };
        if (file) {
            try {
                const dataUrl = await readFileAsDataURL(file);
                finalData.fileUrl = dataUrl;
                finalData.fileName = file.name;
                finalData.fileType = file.type;
            } catch (error) {
                showToast('Dosya okunurken hata oluştu.', 'error');
                return;
            }
        }
        
        let savedExpense;
        if (selectedExpense) {
            savedExpense = updateExpense(selectedExpense.id, finalData);
            showToast('Masraf güncellendi.', 'success');
        } else {
            const category = expenseCategories.find(c => c.id === finalData.expenseCategoryId);
            const prefix = category ? category.name.substring(0, 3).toUpperCase() : 'GNL';
            const regex = new RegExp(`^${prefix}-(\\d+)$`);
            let maxNum = 0;
            expenses.forEach(exp => {
                if (exp.referenceNumber && regex.test(exp.referenceNumber)) {
                    const num = parseInt(regex.exec(exp.referenceNumber)![1], 10);
                    if (num > maxNum) maxNum = num;
                }
            });
            const newRef = `${prefix}-${(maxNum + 1).toString().padStart(3, '0')}`;
            savedExpense = create({ ...finalData, referenceNumber: newRef, status: finalData.status || 'Taslak' } as any);
            showToast('Masraf oluşturuldu.', 'success');
        }

        if (!savedExpense) return;

        const existingTransaction = allTransactions.find(t => t.relatedDocumentId === savedExpense!.id && t.contactType === 'supplier');

        if (isCancelled) {
            if(existingTransaction) removeTransaction(existingTransaction.id);
        } else if (savedExpense.supplierId && savedExpense.amount > 0 && savedExpense.status === 'Onaylandı') {
             upsertTransaction({ 
                 id: existingTransaction?.id, 
                 date: savedExpense.date, 
                 type: 'Masraf', 
                 description: savedExpense.description, 
                 amount: -savedExpense.amount, 
                 currency: savedExpense.currency, 
                 contactId: savedExpense.supplierId, 
                 contactType: 'supplier', 
                 relatedDocumentId: savedExpense.id 
            } as any);
        } else if (wasCancelled && !isCancelled && existingTransaction) {
            // This case is handled by the upsert above if status becomes 'Onaylandı'
        }
        
        closeModal();
    };

    const requestSort = (key: string) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') direction = 'descending';
        setSortConfig({ key, direction });
    };

    const SortableTh: React.FC<{ children: React.ReactNode, sortKey: string }> = ({ children, sortKey }) => {
        const isSorted = sortConfig?.key === sortKey;
        const direction = sortConfig?.direction;
        return (
            <Th>
                <button onClick={() => requestSort(sortKey)} className="flex items-center gap-2 group">
                    {children}
                    <span className="opacity-50 group-hover:opacity-100">{isSorted ? (direction === 'ascending' ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />) : <ChevronsUpDownIcon className="h-4 w-4" />}</span>
                </button>
            </Th>
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center"><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Masraf Yönetimi</h1><Button onClick={() => openModal()}><PlusIcon className="h-5 w-5 mr-2" />Yeni Masraf</Button></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"><StatCard title="Bu Ayki Masraflar" value={formatCurrency(dashboardStats.totalMonthly, baseCurrency)} icon={<DollarSignIcon/>} colorClass="text-red-500" /><StatCard title="Toplam Masraf" value={formatCurrency(dashboardStats.totalOverall, baseCurrency)} icon={<DollarSignIcon/>} colorClass="text-red-600" /><StatCard title="Bu Ayki İşlem Sayısı" value={dashboardStats.monthlyCount} icon={<DollarSignIcon/>} colorClass="text-blue-500" /><StatCard title="En Çok Harcama" value={dashboardStats.topCategory} icon={<DollarSignIcon/>} colorClass="text-purple-500" /></div>

            <Card>
                <CardHeader>
                    <CardTitle>Masraf Analizleri</CardTitle>
                    <div className="flex items-center gap-2">
                        <Input type="date" value={chartDateRange.start} onChange={e => setChartDateRange(p => ({...p, start: e.target.value}))} />
                        <span className="text-gray-500">-</span>
                        <Input type="date" value={chartDateRange.end} onChange={e => setChartDateRange(p => ({...p, end: e.target.value}))} />
                    </div>
                </CardHeader>
                <CardBody className="grid grid-cols-1 xl:grid-cols-2 gap-8 pt-8">
                    <div>
                        <h4 className="text-lg font-semibold mb-4 text-center text-gray-700 dark:text-gray-300">Kategori Dağılımı</h4>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={expenseByCategoryChartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                <XAxis dataKey="name" stroke="currentColor" fontSize={12} />
                                <YAxis stroke="currentColor" fontSize={12} tickFormatter={(value) => formatCurrency(value as number, baseCurrency)} />
                                <Tooltip contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', border: 'none' }} labelStyle={{ color: '#fff' }} formatter={(value: number) => [formatCurrency(value, baseCurrency), "Tutar"]} />
                                <Bar dataKey="Tutar" fill="#ef4444" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                     <div>
                        <div className="flex justify-center items-center gap-2 mb-4">
                            <h4 className="text-lg font-semibold text-center text-gray-700 dark:text-gray-300">Araç Bazında Masraf Dağılımı</h4>
                            <Popover
                                trigger={
                                    <Button variant="ghost" size="icon" className="h-7 w-7">
                                        <FilterIcon className="h-4 w-4" />
                                    </Button>
                                }
                                contentClassName="w-56"
                            >
                                <div className="p-2 space-y-1">
                                    <p className="px-2 py-1 text-xs font-semibold text-gray-700 dark:text-gray-300">Kategorileri Filtrele</p>
                                    {expenseCategories.map(category => (
                                        <label key={category.id} className="flex items-center space-x-2 px-2 py-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                                checked={vehicleChartCategories.includes(category.name)}
                                                onChange={(e) => {
                                                    setVehicleChartCategories(prev => 
                                                        e.target.checked 
                                                            ? [...prev, category.name] 
                                                            : prev.filter(c => c !== category.name)
                                                    );
                                                }}
                                            />
                                            <span className="text-sm">{category.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </Popover>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={expenseByVehicleChartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                <XAxis dataKey="name" stroke="currentColor" fontSize={12} />
                                <YAxis stroke="currentColor" fontSize={12} tickFormatter={(value) => formatCurrency(value as number, baseCurrency)} />
                                <Tooltip contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', border: 'none' }} labelStyle={{ color: '#fff' }} formatter={(value: number) => [formatCurrency(value, baseCurrency), "Tutar"]} />
                                <Bar dataKey="Tutar" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </CardBody>
            </Card>

            <Card>
                <CardHeader className="!p-0 border-b dark:border-gray-700">
                    <nav className="flex space-x-2 p-2">
                        <button onClick={() => setActiveTab('all')} className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === 'all' ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>Tümü</button>
                        <button onClick={() => setActiveTab('approved')} className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === 'approved' ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>Onaylanan</button>
                        <button onClick={() => setActiveTab('draft')} className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === 'draft' ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>Taslak</button>
                        <button onClick={() => setActiveTab('cancelled')} className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === 'cancelled' ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>İptal Edilen</button>
                    </nav>
                 </CardHeader>
                 <CardBody className="!p-0">
                    <div className="p-4 flex justify-between items-center">
                        <div className="relative w-full max-w-sm"><SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/><Input placeholder="Açıklama, referans, tedarikçi ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} /></div>
                        <Button variant="secondary" onClick={() => setIsFilterPanelOpen(true)}><FilterIcon className="h-4 w-4 mr-2"/>Filtrele</Button>
                    </div>
                    <Table>
                        <Thead><Tr><SortableTh sortKey="date">Tarih</SortableTh><Th>Açıklama</Th><SortableTh sortKey="category">Kategori</SortableTh><Th>İlgili</Th><Th>Tedarikçi</Th><SortableTh sortKey="amount">Tutar</SortableTh><Th>Durum</Th><Th>İşlemler</Th></Tr></Thead>
                        <Tbody>
                            {displayedExpenses.map(expense => {
                                const vehicle = vehicles.find(v => v.id === expense.vehicleId);
                                const supplier = suppliers.find(s => s.id === expense.supplierId);
                                const person = personnel.find(p => p.id === expense.personnelId);
                                return (
                                <Tr key={expense.id}>
                                    <Td>{new Date(expense.date).toLocaleDateString('tr-TR')}</Td>
                                    <Td><p className="font-medium text-gray-800 dark:text-gray-200">{expense.description}</p>{expense.referenceNumber && <p className="text-xs text-gray-500">Ref: {expense.referenceNumber}</p>}</Td>
                                    <Td><Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300">{expenseCategories.find(c => c.id === expense.expenseCategoryId)?.name}</Badge></Td>
                                    <Td className="text-xs">{vehicle && <div>Araç: {vehicle.plate}</div>}{person && <div>Personel: {person.name} {person.surname}</div>}</Td>
                                    <Td>{supplier?.name || '-'}</Td>
                                    <Td className="font-semibold text-red-600">{formatCurrency(Number(expense.amount), expense.currency)}</Td>
                                    <Td>
                                        <Badge className={EXPENSE_STATUS_COLORS[expense.status]}>{expense.status}</Badge>
                                    </Td>
                                    <Td>
                                        <div className="flex space-x-1">
                                            <Button size="icon" variant="ghost" onClick={() => handleOpenDetailsModal(expense)} title="Gözlemle/Görüntüle"><EyeIcon className="h-4 w-4" /></Button>
                                            <Button size="icon" variant="ghost" onClick={() => openModal(expense)} title="Düzenle"><EditIcon className="h-4 w-4" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            )})}
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
            
            <ExpenseForm isOpen={isModalOpen} onClose={closeModal} expense={selectedExpense} vehicles={vehicles} suppliers={suppliers} personnel={personnel} onSave={handleSave} expenseCategories={expenseCategories} loads={loads}/>
            <ExpenseDetailsModal isOpen={isDetailsModalOpen} onClose={() => setIsDetailsModalOpen(false)} expense={expenseForDetails} vehicles={vehicles} suppliers={suppliers} personnel={personnel} settings={settings} expenseCategories={expenseCategories} />

            {isFilterPanelOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setIsFilterPanelOpen(false)}>
                    <div className="absolute right-0 top-0 h-full w-full max-w-sm bg-white dark:bg-gray-800 shadow-xl flex flex-col" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center p-4 border-b dark:border-gray-700"><h3 className="text-xl font-semibold">Detaylı Filtre</h3><Button variant="ghost" size="icon" onClick={() => setIsFilterPanelOpen(false)}><XIcon className="h-5 w-5" /></Button></div>
                        <div className="p-6 space-y-4 overflow-y-auto flex-grow">
                            <Input label="Başlangıç Tarihi" name="startDate" type="date" value={filters.startDate} onChange={e => setFilters(p => ({...p, startDate: e.target.value}))} />
                            <Input label="Bitiş Tarihi" name="endDate" type="date" value={filters.endDate} onChange={e => setFilters(p => ({...p, endDate: e.target.value}))} />
                            <Select label="Kategori" name="expenseCategoryId" value={filters.expenseCategoryId} onChange={e => setFilters(p => ({...p, expenseCategoryId: e.target.value}))}><option value="">Tümü</option>{expenseCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
                            <Select label="Araç" name="vehicleId" value={filters.vehicleId} onChange={e => setFilters(p => ({...p, vehicleId: e.target.value}))}><option value="">Tümü</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}</Select>
                            <Select label="Tedarikçi" name="supplierId" value={filters.supplierId} onChange={e => setFilters(p => ({...p, supplierId: e.target.value}))}><option value="">Tümü</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
                            <Select label="Personel" name="personnelId" value={filters.personnelId} onChange={e => setFilters(p => ({...p, personnelId: e.target.value}))}><option value="">Tümü</option>{personnel.map(p => <option key={p.id} value={p.id}>{p.name} {p.surname}</option>)}</Select>
                        </div>
                        <div className="flex justify-end gap-2 p-4 border-t dark:border-gray-700"><Button variant="secondary" onClick={() => setFilters({ expenseCategoryId: '', vehicleId: '', supplierId: '', personnelId: '', startDate: '', endDate: '' })}>Temizle</Button><Button onClick={() => setIsFilterPanelOpen(false)}>Uygula</Button></div>
                    </div>
                </div>
            )}
        </div>
    );
};

interface ExpenseFormProps { isOpen: boolean; onClose: () => void; expense: Expense | null; vehicles: Vehicle[]; suppliers: Supplier[]; personnel: Personnel[]; onSave: (data: any, file: File | null) => void; expenseCategories: ExpenseCategory[]; loads: Load[] }
const ExpenseForm: React.FC<ExpenseFormProps> = ({ isOpen, onClose, expense, vehicles, suppliers, personnel, onSave, expenseCategories, loads }) => {
    const [formData, setFormData] = useState<Partial<Expense> & { baseAmountForUI?: number|string }>({});
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { showToast } = useContext(AppContext);
    
    useEffect(() => { if (isOpen) { if (expense) { setFormData({ ...expense, baseAmountForUI: expense.amount }); } else { setFormData({ date: new Date().toISOString().split('T')[0], currency: 'TRY', vatType: 'included', vatRate: 20, baseAmountForUI: '', status: 'Taslak', expenseCategoryId: expenseCategories[0]?.id }); } setSelectedFile(null); setIsDragging(false); } }, [expense, isOpen, expenseCategories]);
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const { name, value } = e.target; setFormData(prev => ({ ...prev, [name]: value })); };
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); const { baseAmountForUI, ...dataToSave } = formData; onSave(dataToSave, selectedFile); };

    const handleGrandTotalChange = React.useCallback((total: number) => { setFormData(prev => { if (prev.amount === total) { return prev; } return { ...prev, amount: total }; }); }, []);
    
    const processFile = (file: File | undefined) => { if (file) { if (file.size > 5 * 1024 * 1024) { showToast('Dosya boyutu 5MB\'dan büyük olamaz.', 'error'); return; } setSelectedFile(file); setFormData(prev => ({ ...prev, fileName: file.name, fileType: file.type })); } };
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { processFile(e.target.files?.[0]); };
    const handleRemoveFile = () => { setSelectedFile(null); setFormData(prev => ({ ...prev, fileName: undefined, fileType: undefined, fileUrl: undefined })); if (fileInputRef.current) fileInputRef.current.value = ""; };
    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); };
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); processFile(e.dataTransfer.files?.[0]); };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={expense ? "Masraf Düzenle" : "Yeni Masraf Ekle"} size="lg">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="Tarih" name="date" type="date" value={formData.date || ''} onChange={handleChange} required />
                    <Select label="Kategori" name="expenseCategoryId" value={formData.expenseCategoryId || ''} onChange={handleChange}>{expenseCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
                    <Select label="Tedarikçi (Opsiyonel)" name="supplierId" value={formData.supplierId || ''} onChange={handleChange}><option value="">Seçiniz</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
                    <Input label="Referans No (Fiş/Fatura)" name="referenceNumber" value={formData.referenceNumber || ''} onChange={handleChange} />
                    <Select label="İlgili Araç (Opsiyonel)" name="vehicleId" value={formData.vehicleId || ''} onChange={handleChange}><option value="">Seçiniz</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}</Select>
                    <Select label="İlgili Yük (Opsiyonel)" name="loadId" value={formData.loadId || ''} onChange={handleChange}><option value="">Seçiniz</option>{loads.map(l => <option key={l.id} value={l.id}>{l.loadNumber} - {l.destination}</option>)}</Select>
                    <Select label="İşlemi Yapan Personel (Opsiyonel)" name="personnelId" value={formData.personnelId || ''} onChange={handleChange}><option value="">Seçiniz</option>{personnel.map(p => <option key={p.id} value={p.id}>{p.name} {p.surname}</option>)}</Select>
                    <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange}>{EXPENSE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}</Select>
                </div>
                <Input label="Açıklama" name="description" value={formData.description || ''} onChange={handleChange} required />
                <FinancialSummary price={formData.baseAmountForUI ?? ''} onPriceChange={(value) => setFormData(prev => ({...prev, baseAmountForUI: value}))} currency={formData.currency || 'TRY'} onCurrencyChange={(value) => setFormData(prev => ({...prev, currency: value}))} vatType={formData.vatType || 'included'} onVatTypeChange={(value) => setFormData(prev => ({ ...prev, vatType: value }))} vatRate={formData.vatRate ?? ''} onVatRateChange={(value) => setFormData(prev => ({ ...prev, vatRate: Number(value) }))} priceLabel="Tutar*" getGrandTotal={handleGrandTotalChange} />
                
                <div>
                    <label className="block text-sm font-medium text-gray-900 dark:text-gray-200 mb-1">Dosya Eki (Opsiyonel)</label>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".pdf,.jpg,.jpeg,.png"/>
                    <div className={`mt-2 flex justify-center rounded-lg border border-dashed px-6 py-10 cursor-pointer hover:border-primary-500 transition-colors ${ isDragging ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-gray-900/25 dark:border-gray-100/25' }`} onClick={() => fileInputRef.current?.click()} onDragEnter={handleDragEnter} onDragLeave={handleDragLeave} onDragOver={handleDragOver} onDrop={handleDrop}>
                        <div className="text-center"><UploadCloudIcon className="mx-auto h-10 w-10 text-gray-400 dark:text-gray-500" /><p className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-400"><span className="font-semibold text-primary-600 dark:text-primary-400">Dosya yüklemek için tıklayın</span> ya da sürükleyip bırakın</p><p className="text-xs leading-5 text-gray-600 dark:text-gray-400">PDF, PNG, JPG (Maks. 5MB)</p></div>
                    </div>
                    {formData.fileName && (
                        <div className="mt-3 text-sm text-gray-700 dark:text-gray-300 flex items-center justify-between bg-gray-50 dark:bg-gray-700/50 p-2 rounded-md border dark:border-gray-600">
                            <div className="flex items-center gap-2 truncate"><FileTextIcon className="h-5 w-5 text-gray-500 flex-shrink-0" /><span className="font-medium truncate">{formData.fileName}</span></div>
                            <Button type="button" variant="ghost" size="icon" onClick={handleRemoveFile}><XIcon className="h-4 w-4" /></Button>
                        </div>
                    )}
                </div>

                <div className="flex justify-end space-x-2 pt-4"><Button type="button" variant="secondary" onClick={onClose}>İptal</Button><Button type="submit">Kaydet</Button></div>
            </form>
        </Modal>
    );
};

interface ExpenseDetailsModalProps { isOpen: boolean; onClose: () => void; expense: Expense | null; vehicles: Vehicle[]; suppliers: Supplier[]; personnel: Personnel[]; settings: Settings | null; expenseCategories: ExpenseCategory[]; }
const ExpenseDetailsModal: React.FC<ExpenseDetailsModalProps> = ({ isOpen, onClose, expense, vehicles, suppliers, personnel, settings, expenseCategories }) => {
    if (!expense) return null;
    const vehicle = vehicles.find(v => v.id === expense.vehicleId);
    const supplier = suppliers.find(s => s.id === expense.supplierId);
    const person = personnel.find(p => p.id === expense.personnelId);
    const categoryName = expenseCategories.find(c => c.id === expense.expenseCategoryId)?.name || 'Bilinmeyen';
    const handlePrint = () => { const html = generateObservationPdfHtml(expense, vehicle, supplier, person, settings, categoryName); const win = window.open('', '_blank'); if (win) { win.document.write(html); win.document.close(); setTimeout(() => win.print(), 500); } };
    const DetailItem: React.FC<{label: string, value?: string}> = ({label, value}) => (<div><p className="text-xs text-gray-500">{label}</p><p className="font-medium">{value || '-'}</p></div>);
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Masraf Detayı ve Gözlem Raporu" size="xl">
            <div className="space-y-4">
                <Card><CardBody className="grid grid-cols-2 md:grid-cols-4 gap-4"><DetailItem label="Tarih" value={new Date(expense.date).toLocaleDateString('tr-TR')} /><DetailItem label="Kategori" value={categoryName} /><DetailItem label="Tutar" value={formatCurrency(expense.amount, expense.currency)} /><DetailItem label="Araç" value={vehicle?.plate} /></CardBody></Card>
                <Textarea label="Gözlemler / Notlar" value={expense.observationNotes || 'Gözlem notu girilmemiş.'} readOnly rows={5} />
                {expense.fileUrl && (
                     <Card>
                        <CardHeader><CardTitle>Ekli Dosya</CardTitle></CardHeader>
                        <CardBody>
                            <div className="flex items-center justify-between">
                                <p className="font-medium text-sm flex items-center gap-2"><FileTextIcon className="h-5 w-5 text-gray-500" />{expense.fileName}</p>
                                <Button onClick={() => window.open(expense.fileUrl, '_blank')}><DownloadIcon className="h-4 w-4 mr-2"/>Görüntüle/İndir</Button>
                            </div>
                        </CardBody>
                    </Card>
                )}
                <div className="flex justify-between items-center pt-4">
                    <Button variant="secondary" onClick={handlePrint}><FileTextIcon className="h-4 w-4 mr-2"/>PDF Yazdır</Button>
                    <div className="flex gap-2"><Button type="button" variant="secondary" onClick={onClose}>Kapat</Button></div>
                </div>
            </div>
        </Modal>
    )
}

export default ExpensesPage;