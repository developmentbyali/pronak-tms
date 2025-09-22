

import React, { useState, useContext, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Personnel, Load, PersonnelPayment } from '../types';
import { AppContext } from '../contexts/AppContext';
import { defaultPersonnel } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { PlusIcon, EditIcon, SearchIcon, FilterIcon, UploadCloudIcon, XIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon } from '../components/icons';
import Popover from '../components/ui/Popover';
import { formatCurrency } from '../utils/currency';
import Badge from '../components/ui/Badge';
import { PERSONNEL_STATUS_COLORS, PERSONNEL_STATUSES } from '../constants';

type SortableKeys = 'name' | 'position' | 'balance';
type DisplayPersonnel = Personnel & { balance: number };

const DriversPage: React.FC = () => {
    const { data: personnel, create, update } = useLocalStorage<Personnel>('personnel', defaultPersonnel);
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: payments } = useLocalStorage<PersonnelPayment>('personnelPayments');
    const { showToast, settings } = useContext(AppContext);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPersonnel, setSelectedPersonnel] = useState<Personnel | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [filters, setFilters] = useState({ name: '', position: '', status: 'all' });
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' } | null>({ key: 'name', direction: 'ascending'});

    const personnelWithBalances = useMemo(() => {
        return personnel.map(p => {
            let earned = p.fixedSalary || 0;
            loads.forEach(load => {
                if ((load.status === 'Ödendi' || load.status === 'Faturalandı') && load.driverId === p.id && load.driverBonus) {
                    earned += load.driverBonus;
                }
            });
            const paid = payments.filter(pay => pay.personnelId === p.id).reduce((sum, pay) => sum + pay.amount, 0);
            return { ...p, balance: earned - paid };
        });
    }, [personnel, loads, payments]);

    const displayedPersonnel = useMemo(() => {
        let filteredData: DisplayPersonnel[] = [...personnelWithBalances];

        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            filteredData = filteredData.filter(p =>
                (p.name.toLowerCase() + ' ' + p.surname.toLowerCase()).includes(lowerSearch) ||
                p.phone.includes(lowerSearch)
            );
        }

        filteredData = filteredData.filter(p => {
            if (filters.name && !(p.name.toLowerCase() + ' ' + p.surname.toLowerCase()).includes(filters.name.toLowerCase())) return false;
            if (filters.position && p.position !== filters.position) return false;
            if (filters.status !== 'all' && p.status !== filters.status) return false;
            return true;
        });
        
        if (sortConfig !== null) {
            filteredData.sort((a, b) => {
                let aValue: any;
                let bValue: any;

                if (sortConfig.key === 'name') {
                    aValue = `${a.name} ${a.surname}`;
                    bValue = `${b.name} ${b.surname}`;
                } else {
                    aValue = a[sortConfig.key] || 0;
                    bValue = b[sortConfig.key] || 0;
                }
                
                if (typeof aValue === 'string' && typeof bValue === 'string') {
                    return sortConfig.direction === 'ascending' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
                }
                
                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        
        return filteredData;

    }, [personnelWithBalances, searchTerm, filters, sortConfig]);

    const openModal = (person: Personnel | null = null) => {
        setSelectedPersonnel(person);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedPersonnel(null);
    };

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const clearFilters = () => {
        setFilters({ name: '', position: '', status: 'all' });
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

        const tableRows = displayedPersonnel.map(p => `
            <tr>
                <td>${p.name} ${p.surname}</td>
                <td>${p.status}</td>
                <td>${p.position}</td>
                <td>${p.phone}</td>
                <td>${formatCurrency(p.balance || 0, 'TRY')}</td>
            </tr>
        `).join('');

        const htmlContent = `
            <!DOCTYPE html><html lang="tr"><head><title>Personel Listesi</title><meta charset="UTF-8">
            <style>body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
                    table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #ddd; padding: 8px; }
                    th { background-color: #f2f2f2; } .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; }
                    .header-info { text-align: right; } h1 { margin: 0; } p { margin: 2px 0; }</style></head>
            <body><div class="header"><div>${logoHtml}</div><div class="header-info"><h1>Personel Raporu</h1><p>${settings?.companyName || ''}</p><p>Tarih: ${new Date().toLocaleDateString('tr-TR')}</p></div></div>
            <table><thead><tr><th>Ad Soyad</th><th>Durum</th><th>Pozisyon</th><th>Telefon</th><th>Bakiye</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>
        `;
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(htmlContent);
            win.document.close();
            setTimeout(() => win.print(), 500);
        }
    };

    const handleExportExcel = () => {
        const headers = ['Ad', 'Soyad', 'Durum', 'Pozisyon', 'Telefon', 'Bakiye (TRY)'];
        const csvRows = [headers.join(',')];

        displayedPersonnel.forEach(p => {
            const row = [
                `"${p.name}"`,
                `"${p.surname}"`,
                p.status,
                `"${p.position}"`,
                `"${p.phone}"`,
                p.balance || 0,
            ];
            csvRows.push(row.join(','));
        });

        const csvString = csvRows.join('\n');
        const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'personel_listesi.csv';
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
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Personel Yönetimi</h1>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Personel
                </Button>
            </div>

            <Card>
                <CardBody className="!p-0">
                    <div className="p-4">
                        <div className="flex justify-between items-center">
                            <div className="relative w-full max-w-sm">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                                <Input placeholder="Personel adı veya telefon ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                            </div>
                             <div className="flex items-center gap-2">
                                <Button variant="secondary" onClick={() => setIsFilterPanelOpen(true)}>
                                    <FilterIcon className="h-4 w-4 mr-2" /> Filtrele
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
                                <SortableTh sortKey="name">Ad Soyad</SortableTh>
                                <SortableTh sortKey="position">Pozisyon</SortableTh>
                                <Th>Telefon</Th>
                                <SortableTh sortKey="balance">Bakiye</SortableTh>
                                <Th>Durum</Th>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {displayedPersonnel.map(person => (
                                <Tr key={person.id}>
                                    <Td>{person.name} {person.surname}</Td>
                                    <Td>{person.position}</Td>
                                    <Td>{person.phone}</Td>
                                    <Td>
                                        <span className={person.balance > 0 ? 'text-green-600 font-semibold' : ''}>
                                            {formatCurrency(person.balance || 0, 'TRY')}
                                        </span>
                                    </Td>
                                    <Td>
                                        <Badge className={PERSONNEL_STATUS_COLORS[person.status] || 'bg-gray-100'}>
                                            {person.status}
                                        </Badge>
                                    </Td>
                                    <Td>
                                        <div className="flex space-x-2">
                                            <Button size="icon" variant="ghost" onClick={() => openModal(person)}><EditIcon className="h-4 w-4" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            ))}
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
            
            <PersonnelForm 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                personnel={selectedPersonnel}
                onSave={(data) => {
                    if (selectedPersonnel) {
                        update(selectedPersonnel.id, data);
                        showToast('Personel güncellendi.', 'success');
                    } else {
                        create(data);
                        showToast('Personel oluşturuldu.', 'success');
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
                             <Input label="Ad Soyad" name="name" value={filters.name} onChange={handleFilterChange} />
                             <Select label="Pozisyon" name="position" value={filters.position} onChange={handleFilterChange}>
                                <option value="">Tümü</option>
                                <option value="Şoför">Şoför</option>
                                <option value="Ofis Personeli">Ofis Personeli</option>
                                <option value="Muhasebe">Muhasebe</option>
                                <option value="Yönetici">Yönetici</option>
                                <option value="Tamirci">Tamirci</option>
                                <option value="Diğer">Diğer</option>
                             </Select>
                             <Select label="Durum" name="status" value={filters.status} onChange={handleFilterChange}>
                                <option value="all">Tümü</option>
                                {PERSONNEL_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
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

interface PersonnelFormProps {
    isOpen: boolean;
    onClose: () => void;
    personnel: Personnel | null;
    onSave: (data: any) => void;
}

const PersonnelForm: React.FC<PersonnelFormProps> = ({ isOpen, onClose, personnel, onSave }) => {
    const [formData, setFormData] = useState<Partial<Personnel>>({});

    React.useEffect(() => {
        setFormData(personnel || { position: 'Şoför', status: 'Aktif' });
    }, [personnel, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const target = e.target as HTMLInputElement;
        setFormData(prev => ({ 
            ...prev, 
            [name]: target.type === 'number' ? (value ? Number(value) : '') : value 
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={personnel ? "Personel Düzenle" : "Yeni Personel Ekle"} size="lg">
            <form onSubmit={handleSubmit} className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="Ad" name="name" value={formData.name || ''} onChange={handleChange} required />
                    <Input label="Soyad" name="surname" value={formData.surname || ''} onChange={handleChange} required />
                    <Input label="TC No" name="tc" value={formData.tc || ''} onChange={handleChange} />
                    <Input label="Telefon" name="phone" type="tel" value={formData.phone || ''} onChange={handleChange} />
                    <Select label="Pozisyon" name="position" value={formData.position || ''} onChange={handleChange} required>
                        <option value="Şoför">Şoför</option>
                        <option value="Ofis Personeli">Ofis Personeli</option>
                        <option value="Muhasebe">Muhasebe</option>
                        <option value="Yönetici">Yönetici</option>
                        <option value="Tamirci">Tamirci</option>
                        <option value="Diğer">Diğer</option>
                    </Select>
                    <Input label="Sabit Aylık Maaş (₺)" name="fixedSalary" type="number" value={formData.fixedSalary || ''} onChange={handleChange} />

                    <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange}>
                        {PERSONNEL_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
                    </Select>
                    <div />

                    <Input label="İşe Alım Tarihi" name="hireDate" type="date" value={formData.hireDate || ''} onChange={handleChange} />
                    <Input label="İşten Çıkış Tarihi" name="terminationDate" type="date" value={formData.terminationDate || ''} onChange={handleChange} />

                    {formData.position === 'Şoför' && (
                        <>
                            <Input label="Ehliyet Sınıfı" name="licenseType" value={formData.licenseType || ''} onChange={handleChange} placeholder="Örn: C+E" containerClassName="md:col-span-2" />
                            <Input label="Ehliyet Alış Tarihi" name="licenseDate" type="date" value={formData.licenseDate || ''} onChange={handleChange} />
                            <Input label="SRC Belge Tarihi" name="srcDate" type="date" value={formData.srcDate || ''} onChange={handleChange} />
                        </>
                    )}
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

export default DriversPage;