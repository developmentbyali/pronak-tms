import React, { useContext, useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Customer, Load, Transaction, Settings } from '../types';
import { CurrencyContext } from '../contexts/CurrencyContext';
import { formatCurrency } from '../utils/currency';
import Card, { CardHeader, CardTitle, CardBody } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import { SearchIcon, UsersIcon, DollarSignIcon, PackageIcon, UploadCloudIcon } from '../components/icons';
import Input from '../components/ui/Input';
import Badge from '../components/ui/Badge';
import { STATUS_COLORS } from '../constants';
import StatCard from '../components/ui/StatCard';
import Popover from '../components/ui/Popover';
import Button from '../components/ui/Button';
import { AppContext } from '../contexts/AppContext';

const CrmPage: React.FC = () => {
    const { data: customers } = useLocalStorage<Customer>('customers');
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: transactions } = useLocalStorage<Transaction>('transactions');
    const { convertToTRY, baseCurrency } = useContext(CurrencyContext);
    const { settings } = useContext(AppContext);
    
    const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(customers[0]?.id || null);
    const [searchTerm, setSearchTerm] = useState('');

    const customerListStats = useMemo(() => {
        return customers.map(customer => {
            const customerLoads = loads.filter(l => l.customerId === customer.id);
            const customerTransactions = transactions.filter(t => t.contactId === customer.id && t.contactType === 'customer');
            const totalRevenue = customerLoads.reduce((sum, l) => sum + convertToTRY(l.price, l.currency), 0);
            const balance = customerTransactions.reduce((sum, t) => sum + convertToTRY(t.amount, t.currency), 0);
            const lastLoad = customerLoads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
            return { id: customer.id, name: customer.name, totalRevenue, balance, lastActivity: lastLoad?.createdAt };
        }).sort((a, b) => b.totalRevenue - a.totalRevenue);
    }, [customers, loads, transactions, convertToTRY]);

    const filteredCustomerList = useMemo(() => {
        return customerListStats.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [customerListStats, searchTerm]);
    
    const selectedCustomerData = useMemo(() => {
        if (!selectedCustomerId) return null;
        
        const customer = customers.find(c => c.id === selectedCustomerId);
        if (!customer) return null;

        const customerLoads = loads.filter(l => l.customerId === selectedCustomerId).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        const customerTransactions = transactions.filter(t => t.contactId === selectedCustomerId && t.contactType === 'customer');

        const totalRevenue = customerLoads.reduce((sum, l) => sum + convertToTRY(l.price, l.currency), 0);
        const balance = customerTransactions.reduce((sum, t) => sum + convertToTRY(t.amount, t.currency), 0);

        const monthlyRevenue: { [key: string]: number } = {};
        for(let i = 11; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const key = d.toLocaleString('tr-TR', { month: 'short', year: '2-digit'});
            monthlyRevenue[key] = 0;
        }

        customerLoads.forEach(l => {
            const d = new Date(l.createdAt);
            const key = d.toLocaleString('tr-TR', { month: 'short', year: '2-digit'});
            if(monthlyRevenue.hasOwnProperty(key)) {
                monthlyRevenue[key] += convertToTRY(l.price, l.currency);
            }
        });

        const revenueChartData = Object.entries(monthlyRevenue).map(([name, Ciro]) => ({ name, Ciro }));
        
        return { ...customer, totalRevenue, balance, totalLoads: customerLoads.length, loadHistory: customerLoads, revenueChartData };
    }, [selectedCustomerId, customers, loads, transactions, convertToTRY]);

    const handleExportCustomerList = (format: 'pdf' | 'excel') => {
        const title = "Müşteri Ciro Raporu";
        if (format === 'pdf') {
             const logoHtml = settings?.companyLogo && settings.companyLogo.startsWith('data:image') ? `<img src="${settings.companyLogo}" alt="Logo" style="max-height: 70px;">` : `<div style="font-size: 48px;">${settings?.companyLogo || '🚚'}</div>`;
            const tableRows = filteredCustomerList.map(c => `
                <tr class="border-b">
                    <td class="p-2">${c.name}</td>
                    <td class="p-2 text-right">${formatCurrency(c.totalRevenue, baseCurrency)}</td>
                    <td class="p-2 text-right ${c.balance > 0 ? 'text-red-600' : 'text-green-600'}">${formatCurrency(c.balance, baseCurrency)}</td>
                </tr>
            `).join('');

            const htmlContent = `
                <!DOCTYPE html>
                <html lang="tr">
                <head>
                    <meta charset="UTF-8">
                    <title>${title}</title>
                    <script src="https://cdn.tailwindcss.com"></script>
                </head>
                <body class="font-sans p-8 bg-white">
                    <div class="container mx-auto max-w-4xl">
                        <header class="flex justify-between items-start mb-8 pb-4 border-b">
                            <div>${logoHtml}</div>
                            <div class="text-right">
                                <h1 class="text-2xl font-bold">${title}</h1>
                                <p class="text-gray-600">${settings?.companyName}</p>
                                <p class="text-gray-600">Tarih: ${new Date().toLocaleDateString('tr-TR')}</p>
                            </div>
                        </header>
                        <table class="w-full text-left text-sm">
                            <thead class="bg-gray-100">
                                <tr>
                                    <th class="p-2">Müşteri</th>
                                    <th class="p-2 text-right">Toplam Ciro</th>
                                    <th class="p-2 text-right">Bakiye</th>
                                </tr>
                            </thead>
                            <tbody>${tableRows}</tbody>
                        </table>
                    </div>
                </body>
                </html>`;
            const win = window.open('', '_blank');
            win?.document.write(htmlContent);
            win?.document.close();
            win?.print();
        } else {
            const headers = ['Müşteri', 'Toplam Ciro', 'Bakiye'];
            const csvRows = [headers.join(',')];
            filteredCustomerList.forEach(c => csvRows.push([`"${c.name}"`, c.totalRevenue, c.balance].join(',')));
            const csvString = csvRows.join('\n');
            const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = 'musteri_ciro_raporu.csv';
            link.click();
        }
    };

    const handleExportCustomerDetail = (format: 'pdf' | 'excel') => {
        if (!selectedCustomerData) return;
        const title = `${selectedCustomerData.name} Detay Raporu`;
        if (format === 'pdf') {
            const logoHtml = settings?.companyLogo && settings.companyLogo.startsWith('data:image') ? `<img src="${settings.companyLogo}" alt="Logo" style="max-height: 70px;">` : `<div style="font-size: 48px;">${settings?.companyLogo || '🚚'}</div>`;
            const loadRows = selectedCustomerData.loadHistory.map(l => `
                <tr class="border-b">
                    <td class="p-2">${l.loadNumber}</td>
                    <td class="p-2">${l.origin} → ${l.destination}</td>
                    <td class="p-2 text-right">${formatCurrency(l.price, l.currency)}</td>
                    <td class="p-2">${l.status}</td>
                </tr>
            `).join('');
            const html = `
                <!DOCTYPE html>
                <html lang="tr">
                <head>
                    <meta charset="UTF-8">
                    <title>${title}</title>
                    <script src="https://cdn.tailwindcss.com"></script>
                </head>
                <body class="font-sans p-8 bg-white">
                    <div class="container mx-auto max-w-4xl">
                        <header class="flex justify-between items-start mb-8 pb-4 border-b">
                            <div>${logoHtml}</div>
                            <div class="text-right">
                                <h1 class="text-2xl font-bold">${title}</h1>
                                <p class="text-gray-600">Tarih: ${new Date().toLocaleDateString('tr-TR')}</p>
                            </div>
                        </header>
                        <section class="mb-8">
                            <h2 class="text-xl font-bold mb-4 bg-gray-100 p-2 rounded">Özet</h2>
                            <div class="grid grid-cols-3 gap-4">
                                <div class="p-4 border rounded"><strong>Toplam Ciro:</strong> ${formatCurrency(selectedCustomerData.totalRevenue, baseCurrency)}</div>
                                <div class="p-4 border rounded"><strong>Bakiye:</strong> ${formatCurrency(selectedCustomerData.balance, baseCurrency)}</div>
                                <div class="p-4 border rounded"><strong>Toplam Yük:</strong> ${selectedCustomerData.totalLoads}</div>
                            </div>
                        </section>
                        <section>
                            <h2 class="text-xl font-bold mb-4 bg-gray-100 p-2 rounded">Yük Geçmişi</h2>
                            <table class="w-full text-left text-sm">
                                <thead class="bg-gray-100">
                                    <tr>
                                        <th class="p-2">Yük No</th>
                                        <th class="p-2">Güzergah</th>
                                        <th class="p-2 text-right">Fiyat</th>
                                        <th class="p-2">Durum</th>
                                    </tr>
                                </thead>
                                <tbody>${loadRows}</tbody>
                            </table>
                        </section>
                    </div>
                </body>
                </html>`;
            const win = window.open('', '_blank');
            win?.document.write(html);
            win?.document.close();
            win?.print();
        } else {
             const csvRows = [`"${title}"`];
             csvRows.push('');
             csvRows.push('Özet');
             csvRows.push(`Toplam Ciro,${selectedCustomerData.totalRevenue}`);
             csvRows.push(`Bakiye,${selectedCustomerData.balance}`);
             csvRows.push('');
             csvRows.push('Yük Geçmişi');
             csvRows.push('Yük No,Güzergah,Fiyat,Durum');
             selectedCustomerData.loadHistory.forEach(l => csvRows.push([`"${l.loadNumber}"`, `"${l.origin} → ${l.destination}"`, l.price, l.status].join(',')));
             const csvString = csvRows.join('\n');
             const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
             const link = document.createElement('a');
             link.href = URL.createObjectURL(blob);
             link.download = `${selectedCustomerData.name}_detay_raporu.csv`;
             link.click();
        }
    }


    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">CRM - Müşteri İlişkileri</h1>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-12rem)]">
                <Card className="lg:col-span-1 flex flex-col">
                    <CardHeader>
                        <div className="relative w-full">
                            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                            <Input placeholder="Müşteri ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                        </div>
                         <Popover trigger={<Button variant="ghost" size="icon"><UploadCloudIcon className="h-5 w-5"/></Button>}>
                            <div className="p-1">
                                <button onClick={() => handleExportCustomerList('pdf')} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">PDF Aktar</button>
                                <button onClick={() => handleExportCustomerList('excel')} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Excel Aktar</button>
                            </div>
                        </Popover>
                    </CardHeader>
                    <CardBody className="!p-0 flex-grow overflow-y-auto">
                        <ul className="divide-y dark:divide-gray-700">
                           {filteredCustomerList.map(c => (
                               <li key={c.id} onClick={() => setSelectedCustomerId(c.id)} className={`p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 ${selectedCustomerId === c.id ? 'bg-primary-50 dark:bg-primary-900/30' : ''}`}>
                                   <div className="flex justify-between items-start">
                                       <div>
                                           <p className="font-semibold text-gray-800 dark:text-gray-200">{c.name}</p>
                                           <p className="text-xs text-gray-500">Son Yük: {c.lastActivity ? new Date(c.lastActivity).toLocaleDateString('tr-TR') : 'Yok'}</p>
                                       </div>
                                       <div className="text-right">
                                           <p className="font-semibold text-sm">{formatCurrency(c.totalRevenue, baseCurrency)}</p>
                                           <p className={`text-xs ${c.balance > 0 ? 'text-red-500' : 'text-green-500'}`}>{formatCurrency(c.balance, baseCurrency)}</p>
                                       </div>
                                   </div>
                               </li>
                           ))}
                        </ul>
                    </CardBody>
                </Card>
                <div className="lg:col-span-2 flex flex-col gap-6 overflow-y-auto pr-2">
                    {selectedCustomerData ? (
                        <>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-2xl">{selectedCustomerData.name}</CardTitle>
                                     <Popover trigger={<Button variant="secondary"><UploadCloudIcon className="h-4 w-4 mr-2"/>Raporu Dışa Aktar</Button>}>
                                        <div className="p-1">
                                            <button onClick={() => handleExportCustomerDetail('pdf')} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">PDF Aktar</button>
                                            <button onClick={() => handleExportCustomerDetail('excel')} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Excel Aktar</button>
                                        </div>
                                    </Popover>
                                </CardHeader>
                                <CardBody className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                     <StatCard title="Toplam Ciro" value={formatCurrency(selectedCustomerData.totalRevenue, baseCurrency)} icon={<DollarSignIcon />} colorClass="text-green-500" />
                                     <StatCard title="Güncel Bakiye" value={formatCurrency(selectedCustomerData.balance, baseCurrency)} icon={<UsersIcon />} colorClass={selectedCustomerData.balance >= 0 ? "text-red-500" : "text-green-500"} />
                                     <StatCard title="Toplam Yük" value={selectedCustomerData.totalLoads} icon={<PackageIcon />} colorClass="text-blue-500" />
                                </CardBody>
                            </Card>
                            <Card>
                                <CardHeader><CardTitle>Son 12 Aylık Ciro Grafiği</CardTitle></CardHeader>
                                <CardBody>
                                     <ResponsiveContainer width="100%" height={250}>
                                        <BarChart data={selectedCustomerData.revenueChartData}>
                                            <XAxis dataKey="name" stroke="currentColor" fontSize={12} />
                                            <YAxis stroke="currentColor" fontSize={12} tickFormatter={(value) => formatCurrency(Number(value), baseCurrency, 0)} />
                                            <Tooltip contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', border: 'none' }} formatter={(value: number) => formatCurrency(value, baseCurrency)} />
                                            <Bar dataKey="Ciro" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </CardBody>
                            </Card>
                            <Card>
                                <CardHeader><CardTitle>Yük Geçmişi</CardTitle></CardHeader>
                                <CardBody className="!p-0">
                                    <Table>
                                        <Thead><Tr><Th>Yük No</Th><Th>Güzergah</Th><Th>Tarih</Th><Th>Fiyat</Th><Th>Durum</Th></Tr></Thead>
                                        <Tbody>
                                            {selectedCustomerData.loadHistory.map(l => (
                                                <Tr key={l.id}>
                                                    <Td>{l.loadNumber}</Td>
                                                    <Td>{l.origin} → {l.destination}</Td>
                                                    <Td>{new Date(l.createdAt).toLocaleDateString('tr-TR')}</Td>
                                                    <Td>{formatCurrency(l.price, l.currency)}</Td>
                                                    <Td><Badge className={STATUS_COLORS[l.status] || 'bg-gray-100'}>{l.status}</Badge></Td>
                                                </Tr>
                                            ))}
                                        </Tbody>
                                    </Table>
                                </CardBody>
                            </Card>
                        </>
                    ) : (
                        <Card className="flex items-center justify-center h-full">
                            <p className="text-gray-500">Detayları görmek için bir müşteri seçin.</p>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CrmPage;