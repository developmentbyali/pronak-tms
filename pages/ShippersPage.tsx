import React, { useState, useContext, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Shipper } from '../types';
import { AppContext } from '../contexts/AppContext';
import { defaultShippers } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import { PlusIcon, EditIcon, SearchIcon, FilterIcon, UploadCloudIcon, XIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon } from '../components/icons';
import Badge from '../components/ui/Badge';
import Popover from '../components/ui/Popover';
import Select from '../components/ui/Select';
import { CONTACT_STATUSES, CONTACT_STATUS_COLORS } from '../constants';

type SortableKeys = 'name' | 'vkn' | 'paymentTerms';

const ShippersPage: React.FC = () => {
    const { data: shippers, create, update } = useLocalStorage<Shipper>('shippers', defaultShippers);
    const { showToast, settings } = useContext(AppContext);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedShipper, setSelectedShipper] = useState<Shipper | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [filters, setFilters] = useState({ name: '', vkn: '', status: 'all' });
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' } | null>(null);

     const displayedShippers = useMemo(() => {
        let filteredData = [...shippers];
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            filteredData = filteredData.filter(s => s.name.toLowerCase().includes(lowerSearch) || s.vkn.includes(lowerSearch));
        }
        filteredData = filteredData.filter(s => {
            if (filters.name && !s.name.toLowerCase().includes(filters.name.toLowerCase())) return false;
            if (filters.vkn && !s.vkn.includes(filters.vkn)) return false;
            if (filters.status !== 'all' && s.status !== filters.status) return false;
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
        return filteredData;
    }, [shippers, searchTerm, filters, sortConfig]);


    const openModal = (shipper: Shipper | null = null) => {
        setSelectedShipper(shipper);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedShipper(null);
    };
    
     const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const clearFilters = () => {
        setFilters({ name: '', vkn: '', status: 'all' });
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
    
        const tableRows = displayedShippers.map(shipper => `
            <tr>
                <td>${shipper.name}</td>
                <td>${shipper.vkn}</td>
                <td>${shipper.phone}</td>
                <td>${shipper.paymentTerms ? `${shipper.paymentTerms} gün` : '-'}</td>
                <td>${shipper.status}</td>
            </tr>
        `).join('');
    
        const htmlContent = `
            <!DOCTYPE html><html lang="tr"><head><title>Nakliyeci Listesi</title><meta charset="UTF-8">
            <style>body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
                    table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #ddd; padding: 8px; }
                    th { background-color: #f2f2f2; } .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; }
                    .header-info { text-align: right; } h1 { margin: 0; } p { margin: 2px 0; }</style></head>
            <body><div class="header"><div>${logoHtml}</div><div class="header-info"><h1>Nakliyeci Raporu</h1><p>${settings?.companyName || ''}</p><p>Tarih: ${new Date().toLocaleDateString('tr-TR')}</p></div></div>
            <table><thead><tr><th>Firma Adı</th><th>VKN</th><th>Telefon</th><th>Vade</th><th>Durum</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>
        `;
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(htmlContent);
            win.document.close();
            setTimeout(() => win.print(), 500);
        }
    };

    const handleExportExcel = () => {
        const headers = ['Firma Adı', 'VKN', 'Telefon', 'E-posta', 'Adres', 'Vade (gün)', 'Durum'];
        const csvRows = [headers.join(',')];
        displayedShippers.forEach(s => {
            const row = [
                `"${s.name}"`,
                `"${s.vkn}"`,
                `"${s.phone}"`,
                `"${s.email}"`,
                `"${s.address}"`,
                s.paymentTerms || '',
                s.status
            ];
            csvRows.push(row.join(','));
        });
        const csvString = csvRows.join('\n');
        const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'nakliyeci_listesi.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const SortableTh: React.FC<{ children: React.ReactNode, sortKey: SortableKeys }> = ({ children, sortKey }) => {
        const isSorted = sortConfig?.key === sortKey;
        return (
            <Th>
                <button onClick={() => requestSort(sortKey)} className="flex items-center gap-2 group">
                    {children}
                    <span className="opacity-50 group-hover:opacity-100">
                        {isSorted ? (sortConfig?.direction === 'ascending' ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />) : <ChevronsUpDownIcon className="h-4 w-4" />}
                    </span>
                </button>
            </Th>
        );
    };
    
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Nakliyeci Yönetimi</h1>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Nakliyeci
                </Button>
            </div>

            <Card>
                <CardBody className="!p-0">
                     <div className="p-4">
                        <div className="flex justify-between items-center">
                            <div className="relative w-full max-w-sm">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                                <Input placeholder="Nakliyeci adı veya VKN ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                            </div>
                             <div className="flex items-center gap-2">
                                <Button variant="secondary" onClick={() => setIsFilterPanelOpen(true)}><FilterIcon className="h-4 w-4 mr-2" /> Filtrele</Button>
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
                                <Th>Telefon</Th>
                                <SortableTh sortKey="paymentTerms">Vade</SortableTh>
                                <Th>Durum</Th>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {displayedShippers.map(shipper => (
                                <Tr key={shipper.id}>
                                    <Td>{shipper.name}</Td>
                                    <Td>{shipper.vkn}</Td>
                                    <Td>{shipper.phone}</Td>
                                    <Td>{shipper.paymentTerms ? `${shipper.paymentTerms} gün` : '-'}</Td>
                                    <Td>
                                        <Badge className={CONTACT_STATUS_COLORS[shipper.status] || 'bg-gray-100'}>
                                            {shipper.status}
                                        </Badge>
                                    </Td>
                                    <Td>
                                        <div className="flex space-x-2">
                                            <Button size="icon" variant="ghost" onClick={() => openModal(shipper)}><EditIcon className="h-4 w-4" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            ))}
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
            
            <ShipperForm 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                shipper={selectedShipper}
                onSave={(data) => {
                    if (selectedShipper) {
                        update(selectedShipper.id, data);
                        showToast('Nakliyeci güncellendi.', 'success');
                    } else {
                        create(data);
                        showToast('Nakliyeci oluşturuldu.', 'success');
                    }
                    closeModal();
                }}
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

interface ShipperFormProps {
    isOpen: boolean;
    onClose: () => void;
    shipper: Shipper | null;
    onSave: (data: any) => void;
}

const ShipperForm: React.FC<ShipperFormProps> = ({ isOpen, onClose, shipper, onSave }) => {
    const [formData, setFormData] = useState<Partial<Shipper>>({});

    React.useEffect(() => {
        setFormData(shipper || { status: 'Aktif' });
    }, [shipper, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const target = e.target as HTMLInputElement;

        const newValue = target.type === 'number' ? (value ? Number(value) : '') : value;
        setFormData(prev => ({ ...prev, [name]: newValue }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={shipper ? "Nakliyeci Düzenle" : "Yeni Nakliyeci Ekle"}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Firma Adı" name="name" value={formData.name || ''} onChange={handleChange} required />
                <Input label="VKN" name="vkn" value={formData.vkn || ''} onChange={handleChange} />
                <Input label="Telefon" name="phone" type="tel" value={formData.phone || ''} onChange={handleChange} />
                <Input label="E-posta" name="email" type="email" value={formData.email || ''} onChange={handleChange} />
                <Input label="Vade (gün)" name="paymentTerms" type="number" value={formData.paymentTerms || ''} onChange={handleChange} />
                <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange}>
                    {CONTACT_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
                </Select>
                <Textarea label="Adres" name="address" value={formData.address || ''} onChange={handleChange} rows={3} />
                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

export default ShippersPage;
