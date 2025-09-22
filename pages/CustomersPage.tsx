import React, { useState, useContext, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Customer, Load, Vehicle, Settings } from '../types';
import { AppContext } from '../contexts/AppContext';
import { defaultCustomers } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardHeader, CardTitle, CardBody, CardFooter } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import { PlusIcon, EditIcon, SearchIcon, FilterIcon, UploadCloudIcon, XIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon, FileTextIcon } from '../components/icons';
import Badge from '../components/ui/Badge';
import Popover from '../components/ui/Popover';
import { formatCurrency } from '../utils/currency';
import Select from '../components/ui/Select';
import { CONTACT_STATUS_COLORS, CONTACT_STATUSES } from '../constants';

type SortableKeys = 'name' | 'vkn' | 'phone' | 'paymentTerms' | 'creditLimit';

const formatDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    try {
        const date = new Date(isoString);
        return date.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
    } catch {
        return 'Geçersiz Tarih';
    }
};

const PAGE_SIZE = 25;

const CustomersPage: React.FC = () => {
    const { data: customers, create, update } = useLocalStorage<Customer>('customers', defaultCustomers);
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { showToast, settings } = useContext(AppContext);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [customerForReport, setCustomerForReport] = useState<Customer | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [filters, setFilters] = useState({ name: '', vkn: '', phone: '', status: 'all' });
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' } | null>(null);
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

    const { paginatedCustomers, totalCustomers } = useMemo(() => {
        let filteredData = [...customers];

        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            filteredData = filteredData.filter(c =>
                c.name.toLowerCase().includes(lowerSearch) ||
                c.vkn.toLowerCase().includes(lowerSearch) ||
                c.phone.toLowerCase().includes(lowerSearch)
            );
        }
        
        filteredData = filteredData.filter(c => {
            if (filters.name && !c.name.toLowerCase().includes(filters.name.toLowerCase())) return false;
            if (filters.vkn && !c.vkn.toLowerCase().includes(filters.vkn.toLowerCase())) return false;
            if (filters.phone && !c.phone.toLowerCase().includes(filters.phone.toLowerCase())) return false;
            if (filters.status !== 'all' && c.status !== filters.status) return false;
            return true;
        });

        if (sortConfig !== null) {
            filteredData.sort((a, b) => {
                const aValue = a[sortConfig.key] || '';
                const bValue = b[sortConfig.key] || '';
                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        
        return {
            paginatedCustomers: filteredData.slice(0, visibleCount),
            totalCustomers: filteredData.length
        };
    }, [customers, searchTerm, filters, sortConfig, visibleCount]);

    const openModal = (customer: Customer | null = null) => {
        setSelectedCustomer(customer);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedCustomer(null);
    };
    
    const openReportModal = (customer: Customer) => {
        setCustomerForReport(customer);
        setIsReportModalOpen(true);
    };

    const closeReportModal = () => {
        setIsReportModalOpen(false);
        setCustomerForReport(null);
    };

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const clearFilters = () => {
        setFilters({ name: '', vkn: '', phone: '', status: 'all' });
    };

    const requestSort = (key: SortableKeys) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig?.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };
    
    const handleExportPDF = () => {
        const logoHtml = settings?.companyLogo && settings.companyLogo.startsWith('data:image')
            ? `<img src="${settings.companyLogo}" alt="Logo" style="max-height: 70px; width: auto;">`
            : `<div style="font-size: 48px;">${settings?.companyLogo || '🚚'}</div>`;

        const tableRows = paginatedCustomers.map(customer => `
            <tr>
                <td>${customer.name}</td>
                <td>${customer.vkn}</td>
                <td>${customer.phone}</td>
                <td>${customer.status}</td>
                <td>${customer.paymentTerms || '-'} gün</td>
            </tr>
        `).join('');

        const htmlContent = `
            <!DOCTYPE html><html lang="tr"><head><title>Müşteri Listesi</title><meta charset="UTF-8">
            <style>body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
                   table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #ddd; padding: 8px; }
                   th { background-color: #f2f2f2; } .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; }
                   .header-info { text-align: right; } h1 { margin: 0; } p { margin: 2px 0; }</style></head>
            <body><div class="header"><div>${logoHtml}</div><div class="header-info"><h1>Müşteri Raporu</h1><p>${settings?.companyName || ''}</p><p>Tarih: ${new Date().toLocaleDateString('tr-TR')}</p></div></div>
            <table><thead><tr><th>Firma Adı</th><th>VKN</th><th>Telefon</th><th>Durum</th><th>Vade</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>
        `;
        const win = window.open('', '_blank');
        win?.document.write(htmlContent);
        win?.document.close();
        setTimeout(() => win?.print(), 500);
    };

    const handleExportExcel = () => {
        const headers = ['Firma Adı', 'VKN', 'Telefon', 'E-posta', 'Durum', 'Vade (gün)'];
        const csvRows = [headers.join(',')];
        paginatedCustomers.forEach(c => {
            const row = [ `"${c.name}"`, `"${c.vkn}"`, `"${c.phone}"`, `"${c.email}"`, c.status, c.paymentTerms || '' ];
            csvRows.push(row.join(','));
        });
        const csvString = csvRows.join('\n');
        const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'musteri_listesi.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    
    const SortableTh: React.FC<{ children: React.ReactNode, sortKey: SortableKeys }> = ({ children, sortKey }) => {
        const isSorted = sortConfig?.key === sortKey;
        const direction = sortConfig?.direction;
        return (
            <Th>
                <button onClick={() => requestSort(sortKey)} className="flex items-center gap-2 group">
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
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Müşteri Yönetimi</h1>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Müşteri
                </Button>
            </div>

            <Card>
                <CardBody className="!p-0">
                     <div className="p-4">
                        <div className="flex justify-between items-center">
                            <div className="relative w-full max-w-sm">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                                <Input placeholder="Müşteri, VKN veya telefon ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                            </div>
                             <div className="flex items-center gap-2">
                                <Button variant="secondary" onClick={() => setIsFilterPanelOpen(true)}>
                                    <FilterIcon className="h-4 w-4 mr-2" />
                                    Filtrele
                                </Button>
                                <Popover trigger={<Button variant="secondary"><UploadCloudIcon className="h-4 w-4 mr-2" />Dışa Aktar</Button>}>
                                    <div className="p-1">
                                        <button onClick={handleExportPDF} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">PDF olarak Aktar</button>
                                        <button onClick={handleExportExcel} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Excel olarak Aktar</button>
                                    </div>
                                </Popover>
                            </div>
                        </div>
                    </div>
                    <Table>
                        <Thead>
                            <Tr>
                                <SortableTh sortKey="name">Firma Adı</SortableTh>
                                <SortableTh sortKey="vkn">VKN</SortableTh>
                                <SortableTh sortKey="phone">Telefon</SortableTh>
                                <Th>Durum</Th>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {paginatedCustomers.map(customer => (
                                <Tr key={customer.id}>
                                    <Td>{customer.name}</Td>
                                    <Td>{customer.vkn}</Td>
                                    <Td>{customer.phone}</Td>
                                    <Td>
                                        <Badge className={CONTACT_STATUS_COLORS[customer.status] || 'bg-gray-100'}>
                                            {customer.status}
                                        </Badge>
                                    </Td>
                                    <Td>
                                        <div className="flex space-x-2">
                                            <Button size="icon" variant="ghost" onClick={() => openReportModal(customer)} title="Müşteri Yük Raporu">
                                                <FileTextIcon className="h-4 w-4" />
                                            </Button>
                                            <Button size="icon" variant="ghost" onClick={() => openModal(customer)}><EditIcon className="h-4 w-4" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            ))}
                        </Tbody>
                    </Table>
                </CardBody>
                 {paginatedCustomers.length < totalCustomers && (
                    <CardFooter className="text-center">
                        <Button variant="secondary" onClick={() => setVisibleCount(c => c + PAGE_SIZE)}>
                            Daha Fazla Yükle ({paginatedCustomers.length} / {totalCustomers})
                        </Button>
                    </CardFooter>
                )}
            </Card>
            
            <CustomerForm 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                customer={selectedCustomer}
                onSave={(data) => {
                    if (selectedCustomer) {
                        update(selectedCustomer.id, data);
                        showToast('Müşteri güncellendi.', 'success');
                    } else {
                        create(data);
                        showToast('Müşteri oluşturuldu.', 'success');
                    }
                    closeModal();
                }}
            />
            
            <CustomerLoadReportModal
                isOpen={isReportModalOpen}
                onClose={closeReportModal}
                customer={customerForReport}
                loads={loads}
                vehicles={vehicles}
                settings={settings}
            />

             {isFilterPanelOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setIsFilterPanelOpen(false)}>
                    <div className="absolute right-0 top-0 h-full w-full max-w-sm bg-white dark:bg-gray-800 shadow-xl flex flex-col" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center p-4 border-b dark:border-gray-700">
                            <h3 className="text-xl font-semibold">Filtrele</h3>
                            <Button variant="ghost" size="icon" onClick={() => setIsFilterPanelOpen(false)}><XIcon className="h-5 w-5" /></Button>
                        </div>
                        <div className="p-6 space-y-4 overflow-y-auto flex-grow">
                            <Input label="Firma Adı" name="name" value={filters.name} onChange={handleFilterChange} />
                            <Input label="VKN" name="vkn" value={filters.vkn} onChange={handleFilterChange} />
                            <Input label="Telefon" name="phone" value={filters.phone} onChange={handleFilterChange} />
                            <Select label="Durum" name="status" value={filters.status} onChange={handleFilterChange}>
                                <option value="all">Tümü</option>
                                {CONTACT_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
                            </Select>
                        </div>
                        <div className="flex justify-end gap-2 p-4 border-t dark:border-gray-700">
                            <Button variant="secondary" onClick={clearFilters}>Temizle</Button>
                            <Button onClick={() => setIsFilterPanelOpen(false)}>Uygula</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

interface CustomerFormProps {
    isOpen: boolean;
    onClose: () => void;
    customer: Customer | null;
    onSave: (data: any) => void;
}

const CustomerForm: React.FC<CustomerFormProps> = ({ isOpen, onClose, customer, onSave }) => {
    const [formData, setFormData] = useState<Partial<Customer>>({});

    React.useEffect(() => {
        setFormData(customer || { status: 'Aktif' });
    }, [customer, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const target = e.target as HTMLInputElement;

        if (type === 'checkbox') {
             setFormData(prev => ({ ...prev, [name]: target.checked }));
        } else {
             setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={customer ? "Müşteri Düzenle" : "Yeni Müşteri Ekle"} size="lg">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input containerClassName="md:col-span-2" label="Firma Adı" name="name" value={formData.name || ''} onChange={handleChange} required />
                    <Input label="VKN" name="vkn" value={formData.vkn || ''} onChange={handleChange} />
                    <Input label="Telefon" name="phone" type="tel" value={formData.phone || ''} onChange={handleChange} />
                    <Input label="E-posta" name="email" type="email" value={formData.email || ''} onChange={handleChange} />
                    <Input label="Vade (gün)" name="paymentTerms" type="number" value={formData.paymentTerms || ''} onChange={handleChange} />
                    <Input label="Kredi Limiti (₺)" name="creditLimit" type="number" value={formData.creditLimit || ''} onChange={handleChange} />
                    <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange}>
                        {CONTACT_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
                    </Select>
                </div>
                <Textarea label="Adres" name="address" value={formData.address || ''} onChange={handleChange} rows={3} />
                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

interface CustomerLoadReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    customer: Customer | null;
    loads: Load[];
    vehicles: Vehicle[];
    settings: Settings | null;
}

const CustomerLoadReportModal: React.FC<CustomerLoadReportModalProps> = ({ isOpen, onClose, customer, loads, vehicles, settings }) => {
    
    const customerLoads = useMemo(() => {
        if (!customer) return [];
        return loads.filter(load => load.customerId === customer.id)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [customer, loads]);

    const handlePrintReport = () => {
        if (!customer) return;

        const logoHtml = settings?.companyLogo && settings.companyLogo.startsWith('data:image')
            ? `<img src="${settings.companyLogo}" alt="Logo" style="max-height: 70px; width: auto;">`
            : `<div style="font-size: 48px;">${settings?.companyLogo || '🚚'}</div>`;

        const tableRows = customerLoads.map(load => {
            const vehicle = vehicles.find(v => v.id === load.vehicleId);
            return `
                <tr>
                    <td>${load.loadNumber}</td>
                    <td>${vehicle?.plate || '-'}</td>
                    <td>${load.origin} → ${load.destination}</td>
                    <td>${formatDateTime(load.originDate)}</td>
                    <td>${formatDateTime(load.destinationDate)}</td>
                    <td>${load.isRoundTrip ? 'Gidiş-Dönüş' : 'Tek Yön'}</td>
                    <td style="text-align: right;">${formatCurrency(load.price, load.currency)}</td>
                </tr>
            `;
        }).join('');

        const htmlContent = `
            <!DOCTYPE html><html lang="tr"><head><title>${customer.name} - Yük Raporu</title><meta charset="UTF-8">
            <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; font-size: 10px; }
                table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
                th, td { border: 1px solid #ddd; padding: 6px; text-align: left; }
                th { background-color: #f2f2f2; }
                .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; border-bottom: 2px solid #ccc; padding-bottom: 1rem; }
                .header-info { text-align: right; } h1 { font-size: 22px; margin: 0; } p { margin: 2px 0; }
            </style></head>
            <body>
                <div class="header">
                    <div>${logoHtml}</div>
                    <div class="header-info">
                        <h1>Müşteri Yük Raporu</h1>
                        <p><strong>Müşteri:</strong> ${customer.name}</p>
                        <p><strong>Rapor Tarihi:</strong> ${new Date().toLocaleDateString('tr-TR')}</p>
                    </div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Yük No</th><th>Plaka</th><th>Güzergah</th><th>Alış Tarihi</th><th>Teslim Tarihi</th><th>Sefer Tipi</th><th style="text-align: right;">Fiyat</th>
                        </tr>
                    </thead>
                    <tbody>${tableRows}</tbody>
                </table>
            </body></html>
        `;

        const win = window.open('', '_blank');
        if (win) {
            win.document.write(htmlContent);
            win.document.close();
            setTimeout(() => win.print(), 500);
        }
    };

    if (!customer) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`${customer.name} - Yük Raporu`} size="6xl">
            <div className="flex justify-end mb-4">
                <Button variant="secondary" onClick={handlePrintReport}>
                    <FileTextIcon className="h-4 w-4 mr-2"/>
                    PDF Olarak Yazdır
                </Button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto">
                <Table>
                    <Thead>
                        <Tr>
                            <Th>Yük No</Th>
                            <Th>Plaka</Th>
                            <Th>Güzergah</Th>
                            <Th>Alış Tarihi</Th>
                            <Th>Teslim Tarihi</Th>
                            <Th>Sefer Tipi</Th>
                            <Th>Fiyat</Th>
                        </Tr>
                    </Thead>
                    <Tbody>
                        {customerLoads.map(load => {
                            const vehicle = vehicles.find(v => v.id === load.vehicleId);
                            return (
                                <Tr key={load.id}>
                                    <Td>{load.loadNumber}</Td>
                                    <Td>{vehicle?.plate || '-'}</Td>
                                    <Td>{load.origin} → ${load.destination}</Td>
                                    <Td>{formatDateTime(load.originDate)}</Td>
                                    <Td>{formatDateTime(load.destinationDate)}</Td>
                                    <Td>{load.isRoundTrip ? 'Gidiş-Dönüş' : 'Tek Yön'}</Td>
                                    <Td>{formatCurrency(load.price, load.currency)}</Td>
                                </Tr>
                            );
                        })}
                         {customerLoads.length === 0 && (
                            <Tr><Td colSpan={7} className="text-center">Bu müşteri için yük bulunamadı.</Td></Tr>
                         )}
                    </Tbody>
                </Table>
            </div>
        </Modal>
    );
};


export default CustomersPage;