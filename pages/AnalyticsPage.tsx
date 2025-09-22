import React, { useContext, useMemo, useState, useCallback, Fragment, useEffect } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Load, Expense, Customer, Vehicle, ExpenseCategory, Personnel, Supplier, Settings, Invoice, Transaction, MaintenanceLog, FuelLog } from '../types';
import { CurrencyContext } from '../contexts/CurrencyContext';
import { formatCurrency } from '../utils/currency';
import StatCard from '../components/ui/StatCard';
import Card, { CardHeader, CardTitle, CardBody } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import { DollarSignIcon, TruckIcon, TrendingUpIcon, TrendingDownIcon, UsersIcon, DownloadIcon, ChevronsUpDownIcon, ArrowUpIcon, ArrowDownIcon, FileTextIcon } from '../components/icons';
import { defaultExpenseCategories, defaultMaintenanceLogs, defaultFuelLogs } from '../demoData';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Select from '../components/ui/Select';
import { CONTACT_STATUS_COLORS, PERSONNEL_STATUS_COLORS, VEHICLE_TYPES, VEHICLE_STATUSES } from '../constants';
import Badge from '../components/ui/Badge';
import { AppContext } from '../contexts/AppContext';


const PIE_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f97316', '#ef4444', '#6b7280', '#06b6d4', '#d946ef'];
type ReportTab = 'vehicles' | 'customers' | 'personnel' | 'suppliers' | 'receivables' | 'payables' | 'loads' | 'expenses';

const AnalyticsPage: React.FC = () => {
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: expenses } = useLocalStorage<Expense>('expenses');
    const { data: customers } = useLocalStorage<Customer>('customers');
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { data: personnel } = useLocalStorage<Personnel>('personnel');
    const { data: suppliers } = useLocalStorage<Supplier>('suppliers');
    const { data: invoices } = useLocalStorage<Invoice>('invoices');
    const { data: transactions } = useLocalStorage<Transaction>('transactions');
    const { data: expenseCategories } = useLocalStorage<ExpenseCategory>('expenseCategories', defaultExpenseCategories);
    const { data: maintenanceLogs } = useLocalStorage<MaintenanceLog>('maintenance_logs', defaultMaintenanceLogs);
    const { data: fuelLogs } = useLocalStorage<FuelLog>('fuelLogs', defaultFuelLogs);
    const { convertToTRY, baseCurrency } = useContext(CurrencyContext);
    const { settings } = useContext(AppContext);

    // --- State Management ---
    const today = new Date();
    const thirtyDaysAgo = new Date(new Date().setDate(today.getDate() - 30));
    const [dateRange, setDateRange] = useState({
        start: thirtyDaysAgo.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0],
    });

    const [activeReportTab, setActiveReportTab] = useState<ReportTab>('vehicles');
    const [reportFilters, setReportFilters] = useState<{ [key in ReportTab]?: any }>({});
    const [reportData, setReportData] = useState<any[]>([]);
    const [isReportLoading, setIsReportLoading] = useState(false);
    const [isReportGenerated, setIsReportGenerated] = useState(false);
    const [reportSortConfig, setReportSortConfig] = useState<{ key: string | null; direction: 'ascending' | 'descending' }>({ key: null, direction: 'ascending' });
    const [profileModalState, setProfileModalState] = useState<{ isOpen: boolean, type: string, id: string | null }>({ isOpen: false, type: '', id: null });
    const [reportDateRange, setReportDateRange] = useState({
        start: thirtyDaysAgo.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0],
    });

    // --- General Date Filtering ---
    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setDateRange(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };
    
    const handleReportDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setReportDateRange(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handlePresetDateRange = (preset: '30d' | 'this_year' | 'last_year') => {
        const end = new Date();
        let start = new Date();
        const currentYear = end.getFullYear();

        switch (preset) {
            case '30d': start.setDate(end.getDate() - 30); break;
            case 'this_year': start = new Date(currentYear, 0, 1); break;
            case 'last_year': 
                start = new Date(currentYear - 1, 0, 1);
                end.setFullYear(currentYear - 1, 11, 31);
                break;
        }
        setDateRange({
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0],
        });
    };

    const { filteredLoads, filteredExpenses } = useMemo(() => {
        if (!dateRange.start || !dateRange.end) return { filteredLoads: [], filteredExpenses: [] };
        const start = new Date(dateRange.start);
        const end = new Date(dateRange.end);
        end.setHours(23, 59, 59, 999);

        const loadsInRange = loads.filter(l => { const d = new Date(l.createdAt); return d >= start && d <= end; });
        const expensesInRange = expenses.filter(e => { const d = new Date(e.date); return e.status === 'Onaylandı' && d >= start && d <= end; });
        return { filteredLoads: loadsInRange, filteredExpenses: expensesInRange };
    }, [loads, expenses, dateRange]);


    // --- KPI & Chart Data Calculations ---
    const kpiStats = useMemo(() => {
        const totalRevenue = filteredLoads.reduce((sum, l) => sum + convertToTRY(l.price || 0, l.currency), 0);
        const totalExpenses = filteredExpenses.reduce((sum, e) => sum + convertToTRY(e.amount || 0, e.currency), 0);
        return { totalRevenue, totalExpenses, netProfit: totalRevenue - totalExpenses };
    }, [filteredLoads, filteredExpenses, convertToTRY]);

    const financialPerformanceData = useMemo(() => {
        const dataMap = new Map<string, { name: string, Gelir: number, Gider: number }>();
        const formatKey = (d: Date) => d.toISOString().slice(0, 7); // Group by month
        
        filteredLoads.forEach(l => {
            const key = formatKey(new Date(l.createdAt));
            const entry = dataMap.get(key) || { name: key, Gelir: 0, Gider: 0 };
            entry.Gelir += convertToTRY(l.price, l.currency);
            dataMap.set(key, entry);
        });
        filteredExpenses.forEach(e => {
            const key = formatKey(new Date(e.date));
            const entry = dataMap.get(key) || { name: key, Gelir: 0, Gider: 0 };
            entry.Gider += convertToTRY(e.amount, e.currency);
            dataMap.set(key, entry);
        });
        
        return Array.from(dataMap.values()).sort((a,b) => a.name.localeCompare(b.name)).map(item => ({...item, name: new Date(item.name).toLocaleString('tr-TR', {month: 'short', year: '2-digit'})}));
    }, [filteredLoads, filteredExpenses, convertToTRY]);
    
    const expenseByCategoryData = useMemo(() => {
        const byCategory: { [key: string]: number } = {};
        filteredExpenses.forEach(e => {
            const categoryName = expenseCategories.find(c => c.id === e.expenseCategoryId)?.name || 'Diğer';
            byCategory[categoryName] = (byCategory[categoryName] || 0) + convertToTRY(e.amount, e.currency);
        });
        return Object.entries(byCategory).map(([name, value]) => ({ name, value }));
    }, [filteredExpenses, expenseCategories, convertToTRY]);
    
    const customerRevenueData = useMemo(() => {
        const byCustomer: {[key: string]: number} = {};
        filteredLoads.forEach(l => {
            byCustomer[l.customerId] = (byCustomer[l.customerId] || 0) + convertToTRY(l.price, l.currency);
        });
        return Object.entries(byCustomer).map(([id, revenue]) => ({ name: customers.find(c => c.id === id)?.name || 'Bilinmeyen', Ciro: revenue })).sort((a,b) => b.Ciro - a.Ciro).slice(0, 10).reverse();
    }, [filteredLoads, customers, convertToTRY]);
    
    const vehicleProfitabilityData = useMemo(() => {
        const byVehicle: {[key: string]: {revenue: number, expense: number}} = {};
        vehicles.forEach(v => byVehicle[v.id] = {revenue: 0, expense: 0});
        filteredLoads.forEach(l => {
            if(l.vehicleId && byVehicle[l.vehicleId]) byVehicle[l.vehicleId].revenue += convertToTRY(l.price, l.currency);
            if(l.trailerId && byVehicle[l.trailerId]) byVehicle[l.trailerId].revenue += convertToTRY(l.price, l.currency);
        });
        const allExpenses = [...expenses, ...maintenanceLogs, ...fuelLogs];
        allExpenses.forEach(e => {
            if ('vehicleId' in e && e.vehicleId && byVehicle[e.vehicleId]) {
                const amount = 'totalAmount' in e ? e.totalAmount : e.amount;
                byVehicle[e.vehicleId].expense += convertToTRY(amount, e.currency);
            }
        });
        return Object.entries(byVehicle).map(([id, data]) => ({ name: vehicles.find(v => v.id === id)?.plate || 'Bilinmeyen', Karlılık: data.revenue - data.expense })).filter(d => d.Karlılık !== 0 || byVehicle[vehicles.find(v => v.plate === d.name)!.id].revenue !== 0).sort((a,b) => b.Karlılık - a.Karlılık).slice(0, 15);
    }, [filteredLoads, expenses, maintenanceLogs, fuelLogs, vehicles, convertToTRY]);


    // --- Detailed Report Logic ---
    const handleGenerateReport = useCallback(() => {
        setIsReportLoading(true);
        setReportData([]);
        setIsReportGenerated(false);
        
        const filters = reportFilters[activeReportTab] || {};
        let data: any[] = [];
        const start = new Date(reportDateRange.start);
        const end = new Date(reportDateRange.end);
        end.setHours(23, 59, 59, 999);
        
        switch(activeReportTab) {
            case 'vehicles':
                data = vehicles.filter(v => 
                    (!filters.type || v.type === filters.type) &&
                    (!filters.plate || v.plate.toLowerCase().includes(filters.plate.toLowerCase())) &&
                    (!filters.status || v.status === filters.status)
                ).map(v => {
                    const relatedLoads = loads.filter(l => (l.vehicleId === v.id || l.trailerId === v.id) && new Date(l.createdAt) >= start && new Date(l.createdAt) <= end);
                    const relatedExpenses = expenses.filter(e => e.vehicleId === v.id && e.status === 'Onaylandı' && new Date(e.date) >= start && new Date(e.date) <= end);
                    const relatedMaintenance = maintenanceLogs.filter(m => m.vehicleId === v.id && m.status === 'Tamamlandı' && new Date(m.date) >= start && new Date(m.date) <= end);
                    const relatedFuel = fuelLogs.filter(f => f.vehicleId === v.id && f.status === 'Onaylandı' && new Date(f.date) >= start && new Date(f.date) <= end);
                    
                    const revenue = relatedLoads.reduce((s, l) => s + convertToTRY(l.price, l.currency), 0);
                    
                    const expenseGen = relatedExpenses.reduce((s, e) => s + convertToTRY(e.amount, e.currency), 0);
                    const expenseMaint = relatedMaintenance.reduce((s, m) => s + convertToTRY(m.amount, m.currency), 0);
                    const expenseFuel = relatedFuel.reduce((s, f) => s + convertToTRY(f.totalAmount, f.currency), 0);
                    const driverBonuses = relatedLoads.reduce((s, l) => s + (l.driverBonus || 0), 0);
                    const subcontractCosts = relatedLoads.reduce((s, l) => s + convertToTRY(l.subcontractedPrice || 0, l.subcontractedCurrency || 'TRY'), 0);
                    
                    const expense = expenseGen + expenseMaint + expenseFuel + driverBonuses + subcontractCosts;

                    return { ...v, revenue, expense, profit: revenue - expense, loadCount: relatedLoads.length };
                });
                setReportSortConfig({ key: 'profit', direction: 'descending'});
                break;
            case 'customers':
                data = customers.filter(c => (!filters.status || c.status === filters.status)).map(c => {
                    const relatedLoads = loads.filter(l => l.customerId === c.id && new Date(l.createdAt) >= start && new Date(l.createdAt) <= end);
                    const balance = transactions.filter(t => t.contactId === c.id).reduce((s, t) => s + convertToTRY(t.amount, t.currency), 0);
                    const revenue = relatedLoads.reduce((s, l) => s + convertToTRY(l.price, l.currency), 0);
                    return { ...c, revenue, balance, loadCount: relatedLoads.length };
                });
                setReportSortConfig({ key: 'revenue', direction: 'descending'});
                break;
             case 'personnel':
                 data = personnel.filter(p => (!filters.status || p.status === filters.status) && (!filters.position || p.position === filters.position)).map(p => {
                    const relatedLoads = loads.filter(l => l.driverId === p.id && new Date(l.createdAt) >= start && new Date(l.createdAt) <= end);
                    const revenue = relatedLoads.reduce((s, l) => s + convertToTRY(l.price, l.currency), 0);
                    const balance = transactions.filter(t => t.contactId === p.id && t.contactType === 'personnel').reduce((s,t) => s + convertToTRY(t.amount, t.currency), 0);
                    return { ...p, fullName: `${p.name} ${p.surname}`, revenue, balance, loadCount: relatedLoads.length };
                });
                setReportSortConfig({ key: 'fullName', direction: 'ascending'});
                break;
        }
        
        setTimeout(() => { // Simulate loading
            setReportData(data);
            setIsReportLoading(false);
            setIsReportGenerated(true);
        }, 500);

    }, [activeReportTab, reportFilters, reportDateRange, vehicles, customers, personnel, suppliers, invoices, loads, expenses, transactions, convertToTRY, maintenanceLogs, fuelLogs]);

    const handleSortReport = (key: string) => {
        setReportSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'ascending' ? 'descending' : 'descending'
        }));
    };

    const sortedReportData = useMemo(() => {
        if (!reportSortConfig.key) return reportData;
        return [...reportData].sort((a, b) => {
            const valA = a[reportSortConfig.key!];
            const valB = b[reportSortConfig.key!];
            const direction = reportSortConfig.direction === 'ascending' ? 1 : -1;
    
            if (valA == null && valB == null) return 0;
            if (valA == null) return 1 * direction;
            if (valB == null) return -1 * direction;
    
            if (typeof valA === 'number' && typeof valB === 'number') {
                return (valA - valB) * direction;
            }
            
            return String(valA).localeCompare(String(valB), 'tr', { numeric: true }) * direction;
        });
    }, [reportData, reportSortConfig]);
    
    const renderReportFilters = () => {
        const filters = reportFilters[activeReportTab] || {};
        const updateFilters = (key: string, value: any) => { setReportFilters(prev => ({ ...prev, [activeReportTab]: { ...prev[activeReportTab], [key]: value }})); };

        switch (activeReportTab) {
            case 'vehicles': return (<> <Select value={filters.type || ''} onChange={e => updateFilters('type', e.target.value)}><option value="">Tüm Tipler</option>{VEHICLE_TYPES.map(t => <option key={t}>{t}</option>)}</Select> <Input placeholder="Plaka Ara" value={filters.plate || ''} onChange={e => updateFilters('plate', e.target.value)} /> <Select value={filters.status || ''} onChange={e => updateFilters('status', e.target.value)}><option value="">Tüm Durumlar</option>{VEHICLE_STATUSES.map(s => <option key={s}>{s}</option>)}</Select> </>);
            case 'customers': return (<> <Select value={filters.status || ''} onChange={e => updateFilters('status', e.target.value)}><option value="">Tüm Durumlar</option><option value="Aktif">Aktif</option><option value="Beklemede">Beklemede</option><option value="Engelli">Engelli</option></Select> </>);
            case 'personnel': return (<> <Select value={filters.position || ''} onChange={e => updateFilters('position', e.target.value)}><option value="">Tüm Pozisyonlar</option><option>Şoför</option><option>Ofis Personeli</option></Select> <Select value={filters.status || ''} onChange={e => updateFilters('status', e.target.value)}><option value="">Tüm Durumlar</option><option>Aktif</option><option>Beklemede</option><option>Çıkışı Yapıldı</option></Select> </>);
            default: return <p className="text-sm text-gray-500 col-span-full">Bu rapor için özel filtre bulunmamaktadır.</p>;
        }
    };
    
    const renderReportTable = () => {
        if (isReportLoading) return <p className="text-center p-8">Rapor oluşturuluyor...</p>;
        if (!isReportGenerated) return <p className="text-center p-8">Rapor oluşturmak için yukarıdaki filtreleri uygulayın ve 'Rapor Oluştur' butonuna tıklayın.</p>;
        if (reportData.length === 0) return <p className="text-center p-8">Seçilen kriterlere uygun veri bulunamadı.</p>;

        const SortableTh = ({ sortKey, children }: { sortKey: string, children: React.ReactNode}) => ( <Th><button onClick={() => handleSortReport(sortKey)} className="flex items-center gap-2">{children} {reportSortConfig.key === sortKey ? (reportSortConfig.direction === 'ascending' ? <ArrowUpIcon className="h-4"/> : <ArrowDownIcon className="h-4"/>) : <ChevronsUpDownIcon className="h-4"/>}</button></Th> );

        switch (activeReportTab) {
            case 'vehicles': return ( <Table><Thead><Tr><SortableTh sortKey="plate">Plaka</SortableTh><SortableTh sortKey="type">Tip</SortableTh><SortableTh sortKey="loadCount">Yük Sayısı</SortableTh><SortableTh sortKey="revenue">Ciro</SortableTh><SortableTh sortKey="expense">Masraf</SortableTh><SortableTh sortKey="profit">Net Kâr</SortableTh></Tr></Thead><Tbody>{sortedReportData.map(v => <Tr key={v.id}><Td><Button variant="ghost" className="!p-0 !font-normal" onClick={() => setProfileModalState({ isOpen: true, type: 'vehicle', id: v.id })}>{v.plate}</Button></Td><Td>{v.type}</Td><Td>{v.loadCount}</Td><Td>{formatCurrency(v.revenue, baseCurrency)}</Td><Td>{formatCurrency(v.expense, baseCurrency)}</Td><Td className={v.profit >= 0 ? 'text-green-600' : 'text-red-600'}>{formatCurrency(v.profit, baseCurrency)}</Td></Tr>)}</Tbody></Table> );
            case 'customers': return ( <Table><Thead><Tr><SortableTh sortKey="name">Müşteri</SortableTh><SortableTh sortKey="status">Durum</SortableTh><SortableTh sortKey="loadCount">Yük Sayısı</SortableTh><SortableTh sortKey="revenue">Dönem Cirosu</SortableTh><SortableTh sortKey="balance">Genel Bakiye</SortableTh></Tr></Thead><Tbody>{sortedReportData.map(c => <Tr key={c.id}><Td><Button variant="ghost" className="!p-0 !font-normal" onClick={() => setProfileModalState({ isOpen: true, type: 'customer', id: c.id })}>{c.name}</Button></Td><Td><Badge className={CONTACT_STATUS_COLORS[c.status]}>{c.status}</Badge></Td><Td>{c.loadCount}</Td><Td>{formatCurrency(c.revenue, baseCurrency)}</Td><Td className={c.balance > 0 ? 'text-red-600' : 'text-green-600'}>{formatCurrency(c.balance, baseCurrency)}</Td></Tr>)}</Tbody></Table> );
            case 'personnel': return ( <Table><Thead><Tr><SortableTh sortKey="fullName">Personel</SortableTh><SortableTh sortKey="position">Pozisyon</SortableTh><SortableTh sortKey="loadCount">Yük Sayısı</SortableTh><SortableTh sortKey="revenue">Getirilen Ciro</SortableTh><SortableTh sortKey="balance">Genel Bakiye</SortableTh></Tr></Thead><Tbody>{sortedReportData.map(p => <Tr key={p.id}><Td><Button variant="ghost" className="!p-0 !font-normal" onClick={() => setProfileModalState({ isOpen: true, type: 'personnel', id: p.id })}>{p.fullName}</Button></Td><Td>{p.position}</Td><Td>{p.loadCount}</Td><Td>{formatCurrency(p.revenue, baseCurrency)}</Td><Td className={p.balance > 0 ? 'text-red-600' : 'text-green-600'}>{formatCurrency(p.balance, baseCurrency)}</Td></Tr>)}</Tbody></Table> );
            default: return <p>Bu rapor tipi için tablo görünümü henüz tanımlanmamış.</p>;
        }
    };
    
    // --- Export Logic ---
    const handleExport = (format: 'pdf' | 'excel') => {
        if (!isReportGenerated || reportData.length === 0) {
            alert("Lütfen önce bir rapor oluşturun.");
            return;
        }

        let headers: { key: string, label: string }[] = [];
        let title = "";
        
        switch (activeReportTab) {
            case 'vehicles':
                title = "Araç Performans Raporu";
                headers = [{key: 'plate', label: 'Plaka'}, {key: 'type', label: 'Tip'}, {key: 'loadCount', label: 'Yük Sayısı'}, {key: 'revenue', label: 'Ciro'}, {key: 'expense', label: 'Masraf'}, {key: 'profit', label: 'Net Kâr'}];
                break;
            case 'customers':
                title = "Müşteri Performans Raporu";
                headers = [{key: 'name', label: 'Müşteri'}, {key: 'status', label: 'Durum'}, {key: 'loadCount', label: 'Yük Sayısı'}, {key: 'revenue', label: 'Dönem Cirosu'}, {key: 'balance', label: 'Genel Bakiye'}];
                break;
            case 'personnel':
                title = "Personel Performans Raporu";
                headers = [{key: 'fullName', label: 'Personel'}, {key: 'position', label: 'Pozisyon'}, {key: 'loadCount', label: 'Yük Sayısı'}, {key: 'revenue', label: 'Getirilen Ciro'}, {key: 'balance', label: 'Genel Bakiye'}];
                break;
        }

        if (format === 'excel') {
            const csvHeaders = headers.map(h => `"${h.label}"`).join(',');
            const csvRows = sortedReportData.map(row => 
                headers.map(header => {
                    let value = row[header.key];
                    if (typeof value === 'number' && (header.key === 'revenue' || header.key === 'expense' || header.key === 'profit' || header.key === 'balance')) {
                        return value.toFixed(2);
                    }
                    return `"${value || ''}"`;
                }).join(',')
            );
            const csvString = `${csvHeaders}\n${csvRows.join('\n')}`;
            const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `${title.replace(/ /g, '_').toLowerCase()}.csv`;
            link.click();
        } else { // PDF
            const logoHtml = settings?.companyLogo && settings.companyLogo.startsWith('data:image') ? `<img src="${settings.companyLogo}" alt="Logo" style="max-height: 60px; width: auto;">` : `<div style="font-size: 40px;">${settings?.companyLogo || '🚚'}</div>`;
            const tableHeaders = headers.map(h => `<th class="p-2 text-left">${h.label}</th>`).join('');
            const tableRows = sortedReportData.map(row => `
                <tr class="border-b">
                    ${headers.map(header => {
                        let value = row[header.key];
                        if (typeof value === 'number' && (header.key === 'revenue' || header.key === 'expense' || header.key === 'profit' || header.key === 'balance')) {
                            return `<td class="p-2">${formatCurrency(value, baseCurrency)}</td>`;
                        }
                        return `<td class="p-2">${value || ''}</td>`;
                    }).join('')}
                </tr>
            `).join('');

            const htmlContent = `
                <!DOCTYPE html><html lang="tr"><head><title>${title}</title><meta charset="UTF-8">
                <script src="https://cdn.tailwindcss.com"></script>
                <style> body { font-family: sans-serif; } </style></head>
                <body class="p-8"><div class="max-w-4xl mx-auto">
                    <header class="flex justify-between items-start mb-6 pb-4 border-b">
                        <div>${logoHtml}</div>
                        <div class="text-right">
                            <h1 class="text-2xl font-bold">${title}</h1>
                            <p class="text-gray-600 text-sm">${settings?.companyName}</p>
                            <p class="text-gray-500 text-xs">Tarih Aralığı: ${reportDateRange.start} - ${reportDateRange.end}</p>
                        </div>
                    </header>
                    <table class="w-full text-sm">
                        <thead class="bg-gray-100"><tr>${tableHeaders}</tr></thead>
                        <tbody>${tableRows}</tbody>
                    </table>
                </div></body></html>`;

            const win = window.open('', '_blank');
            win?.document.write(htmlContent);
            win?.document.close();
            setTimeout(() => win?.print(), 500);
        }
    };


    return (
        <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">İleri Analitik ve Raporlama</h1>
                <div className="flex items-center gap-2 flex-wrap bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                    <Button onClick={() => handlePresetDateRange('30d')} size="sm" variant="secondary" className="!bg-white dark:!bg-gray-700">Son 30 Gün</Button>
                    <Button onClick={() => handlePresetDateRange('this_year')} size="sm" variant="secondary" className="!bg-white dark:!bg-gray-700">Bu Yıl</Button>
                    <Button onClick={() => handlePresetDateRange('last_year')} size="sm" variant="secondary" className="!bg-white dark:!bg-gray-700">Geçen Yıl</Button>
                    <div className="flex items-center gap-2">
                        <Input type="date" name="start" value={dateRange.start} onChange={handleDateChange} className="!py-1.5" />
                        <span className="text-gray-500">-</span>
                        <Input type="date" name="end" value={dateRange.end} onChange={handleDateChange} className="!py-1.5" />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <StatCard title="Toplam Gelir" value={formatCurrency(kpiStats.totalRevenue, baseCurrency)} icon={<TrendingUpIcon />} colorClass="text-green-500" />
                <StatCard title="Toplam Gider" value={formatCurrency(kpiStats.totalExpenses, baseCurrency)} icon={<TrendingDownIcon />} colorClass="text-red-500" />
                <StatCard title="Net Kâr" value={formatCurrency(kpiStats.netProfit, baseCurrency)} icon={<DollarSignIcon />} colorClass={kpiStats.netProfit >= 0 ? "text-emerald-500" : "text-red-500"} />
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card><CardHeader><CardTitle>Aylık Finansal Performans</CardTitle></CardHeader><CardBody><ResponsiveContainer width="100%" height={300}><LineChart data={financialPerformanceData}><XAxis dataKey="name" stroke="currentColor" fontSize={12} /><YAxis stroke="currentColor" fontSize={12} tickFormatter={(v) => formatCurrency(v, baseCurrency, 0)} /><Tooltip contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', border: 'none' }} labelStyle={{ color: '#fff' }} formatter={(v:number, n:string) => [formatCurrency(v, baseCurrency), n==='Gelir' ? 'Gelir' : 'Gider']} /><Legend /><Line type="monotone" dataKey="Gelir" stroke="#10b981" strokeWidth={2} /><Line type="monotone" dataKey="Gider" stroke="#ef4444" strokeWidth={2} /></LineChart></ResponsiveContainer></CardBody></Card>
                <Card><CardHeader><CardTitle>Masraf Kategorileri</CardTitle></CardHeader><CardBody><ResponsiveContainer width="100%" height={300}><PieChart>
                <Pie data={expenseByCategoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={70} outerRadius={100} paddingAngle={5} 
label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}>{expenseByCategoryData.map((_, i) => <Cell key={`cell-${i}`} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}</Pie><Tooltip formatter={(v) => formatCurrency(Number(v), baseCurrency)} /></PieChart></ResponsiveContainer></CardBody></Card>
                <Card><CardHeader><CardTitle>Müşteri Ciro Sıralaması</CardTitle></CardHeader><CardBody><ResponsiveContainer width="100%" height={300}><BarChart data={customerRevenueData} layout="vertical" margin={{left: 50}}><YAxis type="category" dataKey="name" width={120} stroke="currentColor" fontSize={12} /><XAxis type="number" stroke="currentColor" fontSize={12} tickFormatter={(v) => formatCurrency(v, baseCurrency, 0)} /><Tooltip formatter={(v:number) => [formatCurrency(v, baseCurrency), 'Ciro']} /><Bar dataKey="Ciro" fill="#8b5cf6" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></CardBody></Card>
                <Card><CardHeader><CardTitle>Araç Karlılığı</CardTitle></CardHeader><CardBody><ResponsiveContainer width="100%" height={300}><BarChart data={vehicleProfitabilityData}><XAxis dataKey="name" stroke="currentColor" fontSize={12} /><YAxis stroke="currentColor" fontSize={12} tickFormatter={(v) => formatCurrency(v, baseCurrency, 0)} /><Tooltip formatter={(v:number) => [formatCurrency(v, baseCurrency), 'Karlılık']} /><Bar dataKey="Karlılık" radius={[4, 4, 0, 0]}>{vehicleProfitabilityData.map((d,i) => <Cell key={i} fill={d.Karlılık >= 0 ? '#10b981' : '#ef4444'} />)}</Bar></BarChart></ResponsiveContainer></CardBody></Card>
            </div>

             <Card>
                <CardHeader className="!p-0 border-b dark:border-gray-700">
                    <CardTitle className="p-4">Detaylı Raporlar</CardTitle>
                    <nav className="flex space-x-2 p-2 overflow-x-auto">
                        {(['vehicles', 'customers', 'personnel'] as ReportTab[]).map(tab => (
                            <button key={tab} onClick={() => { setActiveReportTab(tab); setIsReportGenerated(false); }} className={`whitespace-nowrap px-4 py-2 text-sm font-medium rounded-md ${activeReportTab === tab ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                                { {vehicles: 'Araçlar', customers: 'Müşteriler', personnel: 'Personel', suppliers: 'Tedarikçiler', receivables: 'Alacaklar', payables: 'Borçlar'}[tab] }
                            </button>
                        ))}
                    </nav>
                </CardHeader>
                <CardBody className="space-y-4">
                    <div className="flex flex-wrap gap-4 items-end bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg">
                        <div className="flex-grow grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                            <Input label="Başlangıç Tarihi" type="date" name="start" value={reportDateRange.start} onChange={handleReportDateChange} />
                            <Input label="Bitiş Tarihi" type="date" name="end" value={reportDateRange.end} onChange={handleReportDateChange} />
                            {renderReportFilters()}
                        </div>
                        <div className="flex items-center gap-2">
                            <Button onClick={handleGenerateReport} disabled={isReportLoading}>
                                {isReportLoading ? 'Oluşturuluyor...' : 'Rapor Oluştur'}
                            </Button>
                        </div>
                    </div>
                     <div className="mt-4">
                        {isReportGenerated && reportData.length > 0 && (
                            <div className="flex justify-end gap-2 mb-4">
                                <Button variant="secondary" onClick={() => handleExport('pdf')}><DownloadIcon className="h-4 w-4 mr-2" /> PDF İndir</Button>
                                <Button variant="secondary" onClick={() => handleExport('excel')}><DownloadIcon className="h-4 w-4 mr-2" /> Excel İndir</Button>
                            </div>
                        )}
                        <div className="min-h-[200px] overflow-x-auto">
                            {renderReportTable()}
                        </div>
                    </div>
                </CardBody>
            </Card>

            {profileModalState.isOpen && <ProfileModal state={profileModalState} onClose={() => setProfileModalState({ isOpen: false, type: '', id: null })} />}
        </div>
    );
};


// --- Profile Modal Component ---
const ProfileModal = ({ state, onClose }: { state: any, onClose: () => void }) => {
    const { settings } = useContext(AppContext);
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: expenses } = useLocalStorage<Expense>('expenses');
    const { data: customers } = useLocalStorage<Customer>('customers');
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { data: personnel } = useLocalStorage<Personnel>('personnel');
    const { data: maintenanceLogs } = useLocalStorage<MaintenanceLog>('maintenance_logs');
    const { data: fuelLogs } = useLocalStorage<FuelLog>('fuelLogs');
    const { convertToTRY, baseCurrency } = useContext(CurrencyContext);

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const [dateRange, setDateRange] = useState({ start: sixMonthsAgo.toISOString().split('T')[0], end: new Date().toISOString().split('T')[0] });
    const [activitySearch, setActivitySearch] = useState('');
    const [activeKpi, setActiveKpi] = useState<string | null>(null);

    const profileData = useMemo(() => {
        if (!state.id) return null;
        
        const start = new Date(dateRange.start);
        const end = new Date(dateRange.end);
        end.setHours(23, 59, 59, 999);

        let data: any = { name: 'Bilinmeyen', kpis: {}, chartData: [], activity: [] };

        const allActivities: any[] = [];
        
        switch (state.type) {
            case 'vehicle':
                const vehicle = vehicles.find(v => v.id === state.id); if (!vehicle) return null;
                const vLoads = loads.filter(l => (l.vehicleId === state.id || l.trailerId === state.id) && new Date(l.createdAt) >= start && new Date(l.createdAt) <= end);
                const vExpenses = expenses.filter(e => e.vehicleId === state.id && e.status === 'Onaylandı' && new Date(e.date) >= start && new Date(e.date) <= end);
                const vMaintenance = maintenanceLogs.filter(m => m.vehicleId === state.id && m.status === 'Tamamlandı' && new Date(m.date) >= start && new Date(m.date) <= end);
                const vFuel = fuelLogs.filter(f => f.vehicleId === state.id && f.status === 'Onaylandı' && new Date(f.date) >= start && new Date(f.date) <= end);

                const totalRevenue = vLoads.reduce((s,l)=> s + convertToTRY(l.price, l.currency), 0);
                const totalExpense = [
                    ...vExpenses.map(e => convertToTRY(e.amount, e.currency)),
                    ...vMaintenance.map(m => convertToTRY(m.amount, m.currency)),
                    ...vFuel.map(f => convertToTRY(f.totalAmount, f.currency)),
                ].reduce((sum, amount) => sum + amount, 0);

                data.name = vehicle.plate;
                data.kpis = { "Toplam Ciro": formatCurrency(totalRevenue, baseCurrency), "Toplam Masraf": formatCurrency(totalExpense, baseCurrency), "Net Kâr": formatCurrency(totalRevenue - totalExpense, baseCurrency) };
                
                vLoads.forEach(l => allActivities.push({ date: l.createdAt, type: 'Yük', description: `${l.loadNumber}: ${l.origin} -> ${l.destination}`, amount: l.price, currency: l.currency }));
                vExpenses.forEach(e => allActivities.push({ date: e.date, type: 'Masraf', description: e.description, amount: -e.amount, currency: e.currency }));
                vMaintenance.forEach(m => allActivities.push({ date: m.date, type: 'Bakım', description: m.description, amount: -m.amount, currency: m.currency }));
                vFuel.forEach(f => allActivities.push({ date: f.date, type: 'Yakıt', description: `${f.liters.toFixed(2)}L @ ${f.pricePerLiter.toFixed(2)}/L`, amount: -f.totalAmount, currency: f.currency }));
                break;
            case 'customer':
                const customer = customers.find(c => c.id === state.id); if(!customer) return null;
                const cLoads = loads.filter(l => l.customerId === state.id && new Date(l.createdAt) >= start && new Date(l.createdAt) <= end);
                const cTotalRevenue = cLoads.reduce((s,l) => s + convertToTRY(l.price, l.currency), 0);
                data.name = customer.name;
                data.kpis = { "Dönem Cirosu": formatCurrency(cTotalRevenue, baseCurrency), "Yük Sayısı": cLoads.length };
                cLoads.forEach(l => allActivities.push({ date: l.createdAt, type: 'Yük', description: `${l.loadNumber}: ${l.origin} -> ${l.destination}`, amount: l.price, currency: l.currency }));
                break;
            case 'personnel':
                 const person = personnel.find(p => p.id === state.id); if(!person) return null;
                 const pLoads = loads.filter(l => l.driverId === state.id && new Date(l.createdAt) >= start && new Date(l.createdAt) <= end);
                 const pTotalRevenue = pLoads.reduce((s,l) => s + convertToTRY(l.price, l.currency), 0);
                 data.name = `${person.name} ${person.surname}`;
                 data.kpis = { "Getirilen Ciro": formatCurrency(pTotalRevenue, baseCurrency), "Taşınan Yük": pLoads.length };
                 pLoads.forEach(l => allActivities.push({ date: l.createdAt, type: 'Yük', description: `${l.loadNumber}: ${l.origin} -> ${l.destination}`, amount: l.price, currency: l.currency }));
                break;
        }

        const timeDiff = end.getTime() - start.getTime();
        const dayDiff = timeDiff / (1000 * 3600 * 24);
        const groupFormat: Intl.DateTimeFormatOptions | string = dayDiff > 90 ? { month: 'short', year: '2-digit' } : (dayDiff > 14 ? 'yyyy-WW' : { day: '2-digit', month: 'short' });

        const chartMap = new Map<string, { name: string; Gelir: number; Gider: number }>();
        allActivities.forEach(act => {
            const date = new Date(act.date);
            let key;
            if (typeof groupFormat === 'object') {
                key = date.toLocaleString('tr-TR', groupFormat);
            } else { // weekly
                const week = Math.ceil((date.getDate() + (6-date.getDay())) / 7);
                key = `${date.getFullYear()}-H${week}`;
            }
            if(!chartMap.has(key)) chartMap.set(key, { name: key, Gelir: 0, Gider: 0 });
            const entry = chartMap.get(key)!;
            if (act.type === 'Yük') entry.Gelir += convertToTRY(act.amount, act.currency);
            if (['Masraf', 'Bakım', 'Yakıt'].includes(act.type)) entry.Gider += convertToTRY(Math.abs(act.amount), act.currency);
        });
        
        data.chartData = Array.from(chartMap.values()).sort((a,b) => a.name.localeCompare(b.name, 'tr', {numeric: true}));
        data.activity = allActivities.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        return data;

    }, [state.id, state.type, dateRange, vehicles, loads, expenses, customers, personnel, convertToTRY, baseCurrency, maintenanceLogs, fuelLogs]);

    const filteredActivities = useMemo(() => {
        if (!profileData?.activity) return [];
        return profileData.activity.filter(act => 
            act.description.toLowerCase().includes(activitySearch.toLowerCase()) ||
            act.type.toLowerCase().includes(activitySearch.toLowerCase())
        );
    }, [profileData?.activity, activitySearch]);

    useEffect(() => {
        if (profileData?.kpis && !activeKpi) {
            setActiveKpi(Object.keys(profileData.kpis)[0]);
        }
    }, [profileData, activeKpi]);

    if (!profileData) return null;
    
    const handleExport = (format: 'pdf' | 'excel') => {
         const title = `${state.type.charAt(0).toUpperCase() + state.type.slice(1)} Profili Raporu: ${profileData.name}`;
         const headers = [{key: 'type', label: 'Tip'}, {key: 'date', label: 'Tarih'}, {key: 'description', label: 'Açıklama'}, {key: 'amount', label: 'Tutar'}];
         const data = filteredActivities.map(act => ({ ...act, date: new Date(act.date).toLocaleDateString('tr-TR'), amount: formatCurrency(act.amount, act.currency || baseCurrency) }));

        if (format === 'excel') {
            const kpiHeader = Object.keys(profileData.kpis).join(',');
            const kpiValues = Object.values(profileData.kpis).join(',');
            const activityHeaders = headers.map(h => h.label).join(',');
            const activityRows = data.map(row => headers.map(h => `"${(row as any)[h.key]}"`).join(',')).join('\n');
            const csvString = `${kpiHeader}\n${kpiValues}\n\n${activityHeaders}\n${activityRows}`;
            const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `${title.replace(/ /g, '_')}.csv`;
            link.click();
        } else {
            const logoHtml = settings?.companyLogo && settings.companyLogo.startsWith('data:image') ? `<img src="${settings.companyLogo}" alt="Logo" style="max-height: 60px;">` : `<div style="font-size: 40px;">${settings?.companyLogo || '🚚'}</div>`;
            const kpiHtml = Object.entries(profileData.kpis).map(([key, value]) => `<div class="p-2 border rounded text-center"><p class="text-xs text-gray-600">${key}</p><p class="font-bold">${value}</p></div>`).join('');
            const tableRows = data.map(row => `<tr>${headers.map(h => `<td>${(row as any)[h.key]}</td>`).join('')}</tr>`).join('');
            const htmlContent = `<!DOCTYPE html><html><head><title>${title}</title><script src="https://cdn.tailwindcss.com"></script></head><body><div class="p-8"><header class="flex justify-between items-start mb-6 pb-4 border-b"><div>${logoHtml}</div><div class="text-right"><h1 class="text-xl font-bold">${title}</h1><p>${dateRange.start} - ${dateRange.end}</p></div></header><div class="grid grid-cols-3 gap-4 mb-6">${kpiHtml}</div><table class="w-full text-xs"><thead><tr class="bg-gray-100">${headers.map(h=>`<th>${h.label}</th>`).join('')}</tr></thead><tbody>${tableRows}</tbody></table></div></body></html>`;
            const win = window.open('','_blank');
            win?.document.write(htmlContent);
            win?.document.close();
            setTimeout(() => win?.print(), 500);
        }
    };


    return (
        <Modal isOpen={state.isOpen} onClose={onClose} title={`${state.type.charAt(0).toUpperCase() + state.type.slice(1)} Profili: ${profileData.name}`} size="6xl">
            <div className="space-y-6">
                 <div className="border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div className="flex bg-gray-50 dark:bg-gray-800 rounded-t-lg">
                        {Object.keys(profileData.kpis).map((key) => (
                            <button key={key} onClick={() => setActiveKpi(key)} className={`flex-1 p-3 text-sm font-medium text-center border-b-2 transition-colors ${ activeKpi === key ? 'border-primary-500 text-primary-600 dark:text-primary-400 bg-white dark:bg-gray-800' : 'border-transparent text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700' }`}>
                                {key}
                            </button>
                        ))}
                    </div>
                    <div className="p-6 text-center bg-white dark:bg-gray-800 rounded-b-lg">
                        <p className="text-4xl font-bold text-gray-900 dark:text-white">
                            {activeKpi ? profileData.kpis[activeKpi] : '-'}
                        </p>
                    </div>
                </div>
                
                 <Card>
                    <CardHeader>
                        <CardTitle>Performans Analizi</CardTitle>
                        <div className="flex items-center gap-2">
                            <Input type="date" value={dateRange.start} onChange={e => setDateRange(p => ({...p, start: e.target.value}))} className="!py-1.5" />
                            <Input type="date" value={dateRange.end} onChange={e => setDateRange(p => ({...p, end: e.target.value}))} className="!py-1.5" />
                            <Button variant="secondary" size="sm" onClick={() => handleExport('pdf')}>PDF</Button>
                            <Button variant="secondary" size="sm" onClick={() => handleExport('excel')}>Excel</Button>
                        </div>
                    </CardHeader>
                    <CardBody><ResponsiveContainer width="100%" height={250}><LineChart data={profileData.chartData}><XAxis dataKey="name" /><YAxis tickFormatter={(v:number) => formatCurrency(v, baseCurrency, 0)} /><Tooltip formatter={(v:number, n:string) => [formatCurrency(v, baseCurrency), n]} /><Legend /><Line type="monotone" dataKey="Gelir" stroke="#10b981" /><Line type="monotone" dataKey="Gider" stroke="#ef4444" /></LineChart></ResponsiveContainer></CardBody>
                 </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Aktiviteler</CardTitle>
                        <Input placeholder="Aktivitelerde ara..." className="max-w-xs" value={activitySearch} onChange={e => setActivitySearch(e.target.value)} />
                    </CardHeader>
                    <CardBody className="!p-0 max-h-96 overflow-y-auto">
                        <Table><Thead><Tr><Th>Tip</Th><Th>Tarih</Th><Th>Açıklama</Th><Th>Tutar</Th></Tr></Thead>
                        <Tbody>
                            {filteredActivities.map((act: any, index: number) => 
                            <Tr key={index}>
                                <Td><Badge className={act.type === 'Yük' ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'}>{act.type}</Badge></Td>
                                <Td>{new Date(act.date).toLocaleDateString('tr-TR')}</Td>
                                <Td>{act.description}</Td>
                                <Td className={act.amount >= 0 ? 'text-green-600' : 'text-red-600'}>{formatCurrency(act.amount, act.currency || baseCurrency)}</Td>
                            </Tr>)}
                        </Tbody></Table>
                    </CardBody>
                 </Card>
            </div>
        </Modal>
    )
}

export default AnalyticsPage;