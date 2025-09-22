

import React, { useContext, useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Load, Expense, Invoice, Transaction, Customer, Supplier, Vehicle, FinancialAccount } from '../types';
import { CurrencyContext } from '../contexts/CurrencyContext';
import { formatCurrency } from '../utils/currency';
import StatCard from '../components/ui/StatCard';
import Card, { CardHeader, CardTitle, CardBody } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import { STATUS_COLORS } from '../constants';
import { TrendingUpIcon, TrendingDownIcon, DollarSignIcon, FileTextIcon, CalendarIcon } from '../components/icons';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';


type TimeRange = 'monthly' | 'weekly' | 'yearly' | 'custom';

const DashboardPage: React.FC = () => {
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: expenses } = useLocalStorage<Expense>('expenses');
    const { data: invoices } = useLocalStorage<Invoice>('invoices');
    const { data: transactions } = useLocalStorage<Transaction>('transactions');
    const { data: customers } = useLocalStorage<Customer>('customers');
    const { data: suppliers } = useLocalStorage<Supplier>('suppliers');
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { data: financialAccounts } = useLocalStorage<FinancialAccount>('financialAccounts');

    const { convertToTRY, baseCurrency } = useContext(CurrencyContext);

    // State for chart filters and tabs
    const [timeRange, setTimeRange] = useState<TimeRange>('monthly');
    const [customDateRange, setCustomDateRange] = useState({ start: '', end: '' });
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
    const [activeHistoryTab, setActiveHistoryTab] = useState<'loads' | 'financial'>('loads');


    const monthlyStats = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const monthlyRevenue = loads
            .filter(l => {
                const loadDate = new Date(l.createdAt);
                return loadDate.getMonth() === currentMonth && loadDate.getFullYear() === currentYear;
            })
            .reduce((sum, l) => sum + convertToTRY(Number(l.price) || 0, l.currency), 0);

        const monthlyExpenses = expenses
            .filter(e => {
                const expenseDate = new Date(e.date);
                return e.status === 'Onaylandı' && expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
            })
            .reduce((sum, e) => sum + convertToTRY(Number(e.amount) || 0, e.currency), 0);

        return {
            revenue: monthlyRevenue,
            expenses: monthlyExpenses,
            netProfit: monthlyRevenue - monthlyExpenses,
        };
    }, [loads, expenses, convertToTRY]);

    const financialOverview = useMemo(() => {
        const activeReceivables = invoices
            .filter(i => i.status === 'Oluşturuldu' || i.status === 'Gönderildi')
            .reduce((sum, i) => sum + convertToTRY(i.totalAmount, i.currency), 0);
            
        const contactBalances: { [key: string]: number } = {};
        transactions.forEach(t => {
            if (t.contactType === 'supplier') {
                 if (!contactBalances[t.contactId]) contactBalances[t.contactId] = 0;
                 contactBalances[t.contactId] += t.amount;
            }
        });
        
        const activePayables = Object.values(contactBalances)
            .reduce((sum, balance) => sum + (balance < 0 ? Math.abs(balance) : 0), 0);
            
        return { activeReceivables, activePayables };
    }, [invoices, transactions, convertToTRY]);

    const upcomingAndOverdue = useMemo(() => {
        const now = new Date();
        now.setHours(0, 0, 0, 0);

        const receivables = invoices
            .filter(i => i.status === 'Oluşturuldu' || i.status === 'Gönderildi')
            .map(inv => {
                const dueDate = new Date(inv.dueDate);
                dueDate.setHours(0,0,0,0);
                const diffTime = dueDate.getTime() - now.getTime();
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return { ...inv, diffDays };
            })
            .filter(inv => inv.diffDays <= 30) // Show items due in the next 30 days or overdue
            .sort((a, b) => a.diffDays - b.diffDays);
        
        const debts = financialAccounts
            // FIX: Correctly check for `dueDate` on FinancialAccount.
            .filter(acc => acc.type === 'Çek/Senet' && acc.dueDate)
            .map(debt => {
                // FIX: Correctly access `dueDate` which is now part of the FinancialAccount type.
                const dueDate = new Date(debt.dueDate!);
                dueDate.setHours(0,0,0,0);
                const diffTime = dueDate.getTime() - now.getTime();
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return { ...debt, diffDays };
            })
            .filter(debt => debt.diffDays <= 30)
            .sort((a, b) => a.diffDays - b.diffDays);
        
        return { receivables, debts };
    }, [invoices, financialAccounts]);

    
    const financialPerformanceData = useMemo(() => {
        const now = new Date();
        const data: { name: string, Gelir: number, Gider: number }[] = [];
        const monthNames = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

        const groupData = (items: (Load | Expense)[], getDate: (item: any) => Date, keyFn: (date: Date) => string) => {
            const grouped: { [key: string]: { Gelir: number, Gider: number } } = {};
            items.forEach(item => {
                const date = getDate(item);
                const key = keyFn(date);
                if (!grouped[key]) grouped[key] = { Gelir: 0, Gider: 0 };
                if ('price' in item) { // It's a Load
                    grouped[key].Gelir += convertToTRY(item.price, item.currency);
                } else { // It's an Expense
                    grouped[key].Gider += convertToTRY(item.amount, item.currency);
                }
            });
            return grouped;
        };
        
        let groupedData: { [key: string]: { Gelir: number, Gider: number } } = {};
        const activeExpenses = expenses.filter(e => e.status === 'Onaylandı');
        const combinedData = [...loads, ...activeExpenses];
        
        switch (timeRange) {
            case 'monthly':
                for (let i = 5; i >= 0; i--) {
                    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                    data.push({ name: `${monthNames[d.getMonth()]} '${d.getFullYear().toString().slice(-2)}`, Gelir: 0, Gider: 0 });
                }
                groupedData = groupData(combinedData, item => new Date('price' in item ? item.createdAt : item.date), date => `${monthNames[date.getMonth()]} '${date.getFullYear().toString().slice(-2)}`);
                break;
            case 'weekly':
                 for (let i = 7; i >= 0; i--) {
                    const d = new Date(now.getTime() - i * 7 * 86400000);
                    const weekStart = new Date(d.setDate(d.getDate() - d.getDay()));
                    data.push({ name: `H${weekStart.toLocaleDateString('tr-TR', { week: 'numeric' } as any)}`, Gelir: 0, Gider: 0 });
                }
                groupedData = groupData(combinedData, item => new Date('price' in item ? item.createdAt : item.date), date => {
                    const startOfWeek = new Date(date.setDate(date.getDate() - date.getDay()));
                    return `H${startOfWeek.toLocaleDateString('tr-TR', { week: 'numeric' } as any)}`;
                });
                break;
            case 'yearly':
                for (let i = 11; i >= 0; i--) {
                    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                    data.push({ name: `${monthNames[d.getMonth()]} '${d.getFullYear().toString().slice(-2)}`, Gelir: 0, Gider: 0 });
                }
                groupedData = groupData(combinedData, item => new Date('price' in item ? item.createdAt : item.date), date => `${monthNames[date.getMonth()]} '${date.getFullYear().toString().slice(-2)}`);
                break;
             case 'custom':
                if (customDateRange.start && customDateRange.end) {
                    const start = new Date(customDateRange.start);
                    const end = new Date(customDateRange.end);
                    const filtered = combinedData.filter(item => {
                        const itemDate = new Date('price' in item ? item.createdAt : item.date);
                        return itemDate >= start && itemDate <= end;
                    });
                    groupedData = groupData(filtered, item => new Date('price' in item ? item.createdAt : item.date), date => date.toLocaleDateString('tr-TR'));
                    Object.entries(groupedData).forEach(([name, values]) => {
                        data.push({ name, ...values });
                    });
                }
                break;
        }

        if (timeRange !== 'custom') {
            data.forEach(d => {
                if (groupedData[d.name]) {
                    d.Gelir = Math.round(groupedData[d.name].Gelir / 1000);
                    d.Gider = Math.round(groupedData[d.name].Gider / 1000);
                }
            });
            return data;
        } else {
             return data.map(d => ({...d, Gelir: Math.round(d.Gelir / 1000), Gider: Math.round(d.Gider / 1000)}));
        }

    }, [loads, expenses, convertToTRY, timeRange, customDateRange]);

    const receivablesAgingData = useMemo(() => {
        const unpaidInvoices = invoices.filter(i => i.status === 'Oluşturuldu' || i.status === 'Gönderildi');
        
        if (unpaidInvoices.length === 0) {
            return { chartData: [], totalUnpaid: 0 };
        }
    
        const now = new Date();
        now.setHours(0, 0, 0, 0);
    
        const buckets = {
            'Vadesi Gelmemiş': 0,
            '1-30 Gün Geçmiş': 0,
            '31-60 Gün Geçmiş': 0,
            '61-90 Gün Geçmiş': 0,
            '90+ Gün Geçmiş': 0,
        };
    
        unpaidInvoices.forEach(invoice => {
            const dueDate = new Date(invoice.dueDate);
            dueDate.setHours(0, 0, 0, 0);
            const diffTime = now.getTime() - dueDate.getTime();
            const daysOverdue = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            const amountTRY = convertToTRY(invoice.totalAmount, invoice.currency);
    
            if (daysOverdue < 1) {
                buckets['Vadesi Gelmemiş'] += amountTRY;
            } else if (daysOverdue <= 30) {
                buckets['1-30 Gün Geçmiş'] += amountTRY;
            } else if (daysOverdue <= 60) {
                buckets['31-60 Gün Geçmiş'] += amountTRY;
            } else if (daysOverdue <= 90) {
                buckets['61-90 Gün Geçmiş'] += amountTRY;
            } else {
                buckets['90+ Gün Geçmiş'] += amountTRY;
            }
        });
    
        const totalUnpaid = Object.values(buckets).reduce((sum, val) => sum + val, 0);
    
        if (totalUnpaid === 0) {
             return { chartData: [], totalUnpaid: 0 };
        }
    
        const chartData = Object.entries(buckets).map(([name, Tutar]) => ({
            name,
            Tutar,
            percentage: ((Tutar / totalUnpaid) * 100),
        }));
    
        return { chartData, totalUnpaid };
    }, [invoices, convertToTRY]);

    const recentLoads = useMemo(() => loads.slice(-3).reverse(), [loads]);
    const recentFinancials = useMemo(() => transactions.slice(-3).reverse(), [transactions]);
    
    const formatDate = (dateString?: string) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        } catch (e) {
            return 'Invalid Date';
        }
    };
    
    const TimeRangeButton: React.FC<{ range: TimeRange, label: string }> = ({ range, label }) => (
         <button onClick={() => setTimeRange(range)} className={`px-3 py-1 text-xs rounded-md transition-colors ${timeRange === range ? 'bg-primary-600 text-white' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>{label}</button>
    );

    const renderDaysRemaining = (days: number) => {
        if (days < 0) {
            return <span className="text-red-500 font-semibold">{Math.abs(days)} gün geçti</span>;
        }
        if (days === 0) {
            return <span className="text-orange-500 font-semibold">Bugün</span>;
        }
        if (days <= 7) {
            return <span className="text-yellow-600">{days} gün kaldı</span>;
        }
        return <span>{days} gün kaldı</span>;
    };


    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Operasyonlara genel bakış ve canlı veriler</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                <StatCard title="Aylık Gelir" value={formatCurrency(monthlyStats.revenue, baseCurrency)} icon={<TrendingUpIcon />} colorClass="text-green-500" />
                <StatCard title="Aylık Gider" value={formatCurrency(monthlyStats.expenses, baseCurrency)} icon={<TrendingDownIcon />} colorClass="text-red-500" />
                <StatCard title="Aylık Net Kâr" value={formatCurrency(monthlyStats.netProfit, baseCurrency)} icon={<DollarSignIcon />} colorClass={monthlyStats.netProfit >= 0 ? "text-emerald-500" : "text-red-500"} />
                <StatCard title="Aktif Alacaklar (AR)" value={formatCurrency(financialOverview.activeReceivables, baseCurrency)} icon={<FileTextIcon />} colorClass="text-blue-500" />
                <StatCard title="Aktif Borçlar (AP)" value={formatCurrency(financialOverview.activePayables, baseCurrency)} icon={<CalendarIcon />} colorClass="text-orange-500" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Finansal Performans</CardTitle>
                        <div className="flex items-center gap-1">
                            <TimeRangeButton range="weekly" label="Haftalık" />
                            <TimeRangeButton range="monthly" label="Aylık" />
                            <TimeRangeButton range="yearly" label="Yıllık" />
                            <Button size="sm" variant={timeRange === 'custom' ? 'primary' : 'secondary'} className="!px-3 !py-1 !text-xs" onClick={() => setIsDatePickerOpen(true)}>Tarih Aralığı</Button>
                        </div>
                    </CardHeader>
                    <CardBody>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={financialPerformanceData} margin={{ top: 5, right: 20, left: -10, bottom: 20 }}>
                                <XAxis dataKey="name" stroke="currentColor" fontSize={12} />
                                <YAxis stroke="currentColor" fontSize={12} tickFormatter={(value) => `₺${value}k`} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', border: 'none' }}
                                    labelStyle={{ color: '#fff' }}
                                    formatter={(value: number, name: string) => [formatCurrency(value * 1000, baseCurrency), name]}
                                />
                                <Legend wrapperStyle={{ paddingTop: '20px' }} />
                                <Bar dataKey="Gelir" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="Gider" fill="#6b7280" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardBody>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Alacak Yaşlandırma Analizi</CardTitle>
                    </CardHeader>
                    <CardBody>
                        {receivablesAgingData.totalUnpaid > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart
                                    data={receivablesAgingData.chartData}
                                    layout="vertical"
                                    margin={{ top: 5, right: 40, left: 10, bottom: 5 }}
                                >
                                    <XAxis type="number" stroke="currentColor" fontSize={12} tickFormatter={(value) => formatCurrency(value as number, baseCurrency, 0)} />
                                    <YAxis type="category" dataKey="name" stroke="currentColor" fontSize={12} width={120} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', border: 'none', borderRadius: '0.5rem' }}
                                        formatter={(value, name, props) => [`${formatCurrency(value as number, baseCurrency)} (%${props.payload.percentage.toFixed(1)})`, 'Tutar']}
                                    />
                                    <Bar dataKey="Tutar" fill="#8b5cf6" name="Tutar" radius={[0, 4, 4, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-[300px]">
                                <p className="text-gray-500 dark:text-gray-400">Ödenecek fatura bulunmamaktadır.</p>
                            </div>
                        )}
                    </CardBody>
                </Card>
            </div>
            
            <Card>
                 <CardHeader className="!p-0">
                    <div className="border-b border-gray-200 dark:border-gray-700 w-full">
                        <nav className="-mb-px flex space-x-8 px-4">
                            <button onClick={() => setActiveHistoryTab('loads')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeHistoryTab === 'loads' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Son Yük Hareketleri</button>
                            <button onClick={() => setActiveHistoryTab('financial')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeHistoryTab === 'financial' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Son Finansal İşlemler</button>
                        </nav>
                    </div>
                 </CardHeader>
                <CardBody>
                     {activeHistoryTab === 'loads' && (
                         <Table>
                            <Thead>
                                <Tr>
                                    <Th>Yük ID</Th>
                                    <Th>Güzergah</Th>
                                    <Th>Durum</Th>
                                    <Th>Tarih</Th>
                                </Tr>
                            </Thead>
                            <Tbody>
                                {recentLoads.map(load => (
                                    <Tr key={load.id}>
                                        <Td><span className="font-mono text-primary-600 dark:text-primary-400">{load.loadNumber}</span></Td>
                                        <Td>{load.originPoint || load.origin} - {load.destinationPoint || load.destination}</Td>
                                        <Td>
                                            <Badge className={STATUS_COLORS[load.status] || 'bg-gray-100 text-gray-800'}>
                                                {load.status}
                                            </Badge>
                                        </Td>
                                        <Td>{formatDate(load.createdAt)}</Td>
                                    </Tr>
                                ))}
                            </Tbody>
                        </Table>
                     )}
                     {activeHistoryTab === 'financial' && (
                         <Table>
                            <Thead>
                                <Tr>
                                    <Th>Tarih</Th>
                                    <Th>Tip</Th>
                                    <Th>Açıklama</Th>
                                    <Th className="text-right">Tutar</Th>
                                </Tr>
                            </Thead>
                            <Tbody>
                                {recentFinancials.map(t => {
                                    return (
                                        <Tr key={t.id}>
                                            <Td>{formatDate(t.date)}</Td>
                                            <Td>{t.type}</Td>
                                            <Td>{t.description}</Td>
                                            <Td className={`text-right font-semibold ${t.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                {formatCurrency(t.amount, baseCurrency)}
                                            </Td>
                                        </Tr>
                                    )
                                })}
                            </Tbody>
                        </Table>
                     )}
                </CardBody>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="h-full">
                    <CardHeader>
                        <CardTitle>Vadesi Yaklaşan/Geçen Alacaklar</CardTitle>
                    </CardHeader>
                    <CardBody className="p-0">
                        <div className="overflow-y-auto max-h-80">
                            {upcomingAndOverdue.receivables.length > 0 ? (
                                <Table>
                                    <Thead><Tr><Th>Müşteri</Th><Th>Tutar</Th><Th>Vade</Th><Th>Durum</Th></Tr></Thead>
                                    <Tbody>
                                        {upcomingAndOverdue.receivables.map(inv => (
                                            <Tr key={inv.id}>
                                                <Td>{customers.find(c => c.id === inv.customerId)?.name || 'Bilinmeyen'}</Td>
                                                <Td>{formatCurrency(inv.totalAmount, inv.currency)}</Td>
                                                <Td>{formatDate(inv.dueDate)}</Td>
                                                <Td>{renderDaysRemaining(inv.diffDays)}</Td>
                                            </Tr>
                                        ))}
                                    </Tbody>
                                </Table>
                            ) : <p className="text-center text-gray-500 p-8">Vadesi yaklaşan alacak bulunmamaktadır.</p>}
                        </div>
                    </CardBody>
                </Card>
                 <Card className="h-full">
                    <CardHeader>
                        <CardTitle>Vadesi Yaklaşan/Geçen Borçlar</CardTitle>
                    </CardHeader>
                    <CardBody className="p-0">
                        <div className="overflow-y-auto max-h-80">
                            {upcomingAndOverdue.debts.length > 0 ? (
                                <Table>
                                    <Thead><Tr><Th>Keşideci</Th><Th>Tutar</Th><Th>Vade</Th><Th>Durum</Th></Tr></Thead>
                                    <Tbody>
                                        {upcomingAndOverdue.debts.map(debt => (
                                            <Tr key={debt.id}>
                                                {/* FIX: Correctly access `payer` property. */}
                                                <Td>{debt.payer || 'Bilinmeyen'}</Td>
                                                <Td>{formatCurrency(debt.balance, debt.currency)}</Td>
                                                {/* FIX: Correctly access `dueDate` property. */}
                                                <Td>{formatDate(debt.dueDate)}</Td>
                                                <Td>{renderDaysRemaining(debt.diffDays)}</Td>
                                            </Tr>
                                        ))}
                                    </Tbody>
                                </Table>
                            ) : <p className="text-center text-gray-500 p-8">Vadesi yaklaşan borç (Çek/Senet) bulunmamaktadır.</p>}
                        </div>
                    </CardBody>
                </Card>
            </div>

            <Modal isOpen={isDatePickerOpen} onClose={() => setIsDatePickerOpen(false)} title="Tarih Aralığı Seçin">
                 <div className="space-y-4">
                    <Input label="Başlangıç Tarihi" type="date" value={customDateRange.start} onChange={e => setCustomDateRange(p => ({...p, start: e.target.value}))}/>
                    <Input label="Bitiş Tarihi" type="date" value={customDateRange.end} onChange={e => setCustomDateRange(p => ({...p, end: e.target.value}))}/>
                    <div className="flex justify-end gap-2">
                         <Button variant="secondary" onClick={() => setIsDatePickerOpen(false)}>İptal</Button>
                         <Button onClick={() => { setTimeRange('custom'); setIsDatePickerOpen(false); }}>Uygula</Button>
                    </div>
                 </div>
            </Modal>
        </div>
    );
};

export default DashboardPage;