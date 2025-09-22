

import React, { useState, useContext, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Supplier, ExpenseCategory } from '../types';
import { AppContext } from '../contexts/AppContext';
import { defaultSuppliers, defaultExpenseCategories } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import { PlusIcon, EditIcon, SearchIcon, FilterIcon, UploadCloudIcon, XIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon } from '../components/icons';
import Popover from '../components/ui/Popover';
import Select from '../components/ui/Select';
import Badge from '../components/ui/Badge';
import { CONTACT_STATUSES, CONTACT_STATUS_COLORS } from '../constants';

type SortableKeys = 'name' | 'expenseCategoryId';

const SuppliersPage: React.FC = () => {
    const { data: suppliers, create, update } = useLocalStorage<Supplier>('suppliers', defaultSuppliers);
    const { data: expenseCategories } = useLocalStorage<ExpenseCategory>('expenseCategories', defaultExpenseCategories);
    const { showToast, settings } = useContext(AppContext);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [filters, setFilters] = useState({ name: '', category: '', vkn: '', status: 'all' });
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' } | null>(null);
    
    const displayedSuppliers = useMemo(() => {
        let filteredData = [...suppliers];
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            filteredData = filteredData.filter(s => {
                const categoryName = expenseCategories.find(c => c.id === s.expenseCategoryId)?.name || '';
                return s.name.toLowerCase().includes(lowerSearch) || categoryName.toLowerCase().includes(lowerSearch)
            });
        }
        filteredData = filteredData.filter(s => {
            const categoryName = expenseCategories.find(c => c.id === s.expenseCategoryId)?.name || '';
            if (filters.name && !s.name.toLowerCase().includes(filters.name.toLowerCase())) return false;
            if (filters.category && !categoryName.toLowerCase().includes(filters.category.toLowerCase())) return false;
            if (filters.vkn && !s.vkn.includes(filters.vkn)) return false;
            if (filters.status !== 'all' && s.status !== filters.status) return false;
            return true;
        });
        if (sortConfig !== null) {
            filteredData.sort((a, b) => {
                let aValue = a[sortConfig.key];
                let bValue = b[sortConfig.key];

                if (sortConfig.key === 'expenseCategoryId') {
                    aValue = expenseCategories.find(c => c.id === a.expenseCategoryId)?.name || '';
                    bValue = expenseCategories.find(c => c.id === b.expenseCategoryId)?.name || '';
                }

                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return filteredData;
    }, [suppliers, searchTerm, filters, sortConfig, expenseCategories]);

    const openModal = (supplier: Supplier | null = null) => {
        setSelectedSupplier(supplier);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedSupplier(null);
    };
    
    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const clearFilters = () => {
        setFilters({ name: '', category: '', vkn: '', status: 'all' });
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
    
        const tableRows = displayedSuppliers.map(supplier => `
            <tr>
                <td>${supplier.name}</td>
                <td>${expenseCategories.find(c => c.id === supplier.expenseCategoryId)?.name || ''}</td>
                <td>${supplier.phone}</td>
                <td>${supplier.email}</td>
            </tr>
        `).join('');
    
        const htmlContent = `
            <!DOCTYPE html><html lang="tr"><head><title>Tedarikçi Listesi</title><meta charset="UTF-8">
            <style>body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
                    table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #ddd; padding: 8px; }
                    th { background-color: #f2f2f2; } .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; }
                    .header-info { text-align: right; } h1 { margin: 0; } p { margin: 2px 0; }</style></head>
            <body><div class="header"><div>${logoHtml}</div><div class="header-info"><h1>Tedarikçi Raporu</h1><p>${settings?.companyName || ''}</p><p>Tarih: ${new Date().toLocaleDateString('tr-TR')}</p></div></div>
            <table><thead><tr><th>Firma Adı</th><th>Kategori</th><th>Telefon</th><th>E-posta</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>
        `;
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(htmlContent);
            win.document.close();
            setTimeout(() => win.print(), 500);
        }
    };

    const handleExportExcel = () => {
        const headers = ['Firma Adı', 'Kategori', 'VKN', 'Telefon', 'E-posta', 'Adres', 'Vade (gün)'];
        const csvRows = [headers.join(',')];
        displayedSuppliers.forEach(s => {
            const row = [
                `"${s.name}"`,
                `"${expenseCategories.find(c => c.id === s.expenseCategoryId)?.name || ''}"`,
                `"${s.vkn}"`,
                `"${s.phone}"`,
                `"${s.email}"`,
                `"${s.address}"`,
                s.paymentTerms || ''
            ];
            csvRows.push(row.join(','));
        });
        const csvString = csvRows.join('\n');
        const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'tedarikci_listesi.csv';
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
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Tedarikçi Yönetimi</h1>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Tedarikçi
                </Button>
            </div>

            <Card>
                <CardBody className="!p-0">
                    <div className="p-4">
                        <div className="flex justify-between items-center">
                            <div className="relative w-full max-w-sm">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                                <Input placeholder="Tedarikçi adı veya kategori ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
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
                                <SortableTh sortKey="expenseCategoryId">Kategori</SortableTh>
                                <Th>Telefon</Th>
                                <Th>E-posta</Th>
                                <Th>Durum</Th>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {displayedSuppliers.map(supplier => (
                                <Tr key={supplier.id}>
                                    <Td>{supplier.name}</Td>
                                    <Td>{expenseCategories.find(c => c.id === supplier.expenseCategoryId)?.name || '-'}</Td>
                                    <Td>{supplier.phone}</Td>
                                    <Td>{supplier.email}</Td>
                                    <Td>
                                        <Badge className={CONTACT_STATUS_COLORS[supplier.status] || 'bg-gray-100'}>
                                            {supplier.status}
                                        </Badge>
                                    </Td>
                                    <Td>
                                        <div className="flex space-x-2">
                                            <Button size="icon" variant="ghost" onClick={() => openModal(supplier)}><EditIcon className="h-4 w-4" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            ))}
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
            
            <SupplierForm 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                supplier={selectedSupplier}
                expenseCategories={expenseCategories}
                onSave={(data) => {
                    if (selectedSupplier) {
                        update(selectedSupplier.id, data);
                        showToast('Tedarikçi güncellendi.', 'success');
                    } else {
                        create(data);
                        showToast('Tedarikçi oluşturuldu.', 'success');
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
                             <Input label="Kategori" name="category" value={filters.category} onChange={handleFilterChange} />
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

interface SupplierFormProps {
    isOpen: boolean;
    onClose: () => void;
    supplier: Supplier | null;
    expenseCategories: ExpenseCategory[];
    onSave: (data: any) => void;
}

const SupplierForm: React.FC<SupplierFormProps> = ({ isOpen, onClose, supplier, expenseCategories, onSave }) => {
    const [formData, setFormData] = useState<Partial<Supplier>>({});

    React.useEffect(() => {
        setFormData(supplier || { expenseCategoryId: expenseCategories[0]?.id || '', status: 'Aktif' });
    }, [supplier, isOpen, expenseCategories]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={supplier ? "Tedarikçi Düzenle" : "Yeni Tedarikçi Ekle"}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Firma Adı" name="name" value={formData.name || ''} onChange={handleChange} required />
                <Select label="Kategori" name="expenseCategoryId" value={formData.expenseCategoryId || ''} onChange={handleChange} required>
                    <option value="">Kategori Seçin</option>
                    {expenseCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </Select>
                <Input label="VKN" name="vkn" value={formData.vkn || ''} onChange={handleChange} />
                <Input label="Telefon" name="phone" type="tel" value={formData.phone || ''} onChange={handleChange} />
                <Input label="E-posta" name="email" type="email" value={formData.email || ''} onChange={handleChange} />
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

export default SuppliersPage;