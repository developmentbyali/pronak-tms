// FIX: Added Shift to type imports to resolve a missing member error.
import React, { useState, useContext, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Shift, Personnel, Vehicle } from '../types';
import { AppContext } from '../contexts/AppContext';
import { defaultShifts, defaultPersonnel } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { PlusIcon, EditIcon, TrashIcon, SearchIcon, FilterIcon, UploadCloudIcon, XIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon } from '../components/icons';
import Textarea from '../components/ui/Textarea';
import Popover from '../components/ui/Popover';
import { formatCurrency } from '../utils/currency';

type SortableKeys = 'driverId' | 'startTime' | 'endTime' | 'bonus';

const formatDateTime = (dateTimeString: string) => {
    if (!dateTimeString) return 'N/A';
    return new Date(dateTimeString).toLocaleString('tr-TR', {
        dateStyle: 'short',
        timeStyle: 'short'
    });
}

const ShiftsPage: React.FC = () => {
    const { data: shifts, create, update, remove } = useLocalStorage<Shift>('shifts', defaultShifts);
    const { data: personnel } = useLocalStorage<Personnel>('personnel', defaultPersonnel);
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { showToast, settings } = useContext(AppContext);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [filters, setFilters] = useState({ driverId: '', vehicleId: '', startDate: '', endDate: '' });
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' } | null>({ key: 'startTime', direction: 'descending' });

    const displayedShifts = useMemo(() => {
        let filteredData = [...shifts];
        
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            filteredData = filteredData.filter(shift => {
                const driver = personnel.find(p => p.id === shift.driverId);
                const vehicle = vehicles.find(v => v.id === shift.vehicleId);
                return (
                    (driver?.name.toLowerCase() + ' ' + driver?.surname.toLowerCase()).includes(lowerSearch) ||
                    (vehicle?.plate || '').toLowerCase().includes(lowerSearch)
                );
            });
        }
        
        filteredData = filteredData.filter(shift => {
            if (filters.driverId && shift.driverId !== filters.driverId) return false;
            if (filters.vehicleId && shift.vehicleId !== filters.vehicleId) return false;
            if (filters.startDate && new Date(shift.startTime) < new Date(filters.startDate)) return false;
            if (filters.endDate && new Date(shift.startTime) > new Date(filters.endDate)) return false;
            return true;
        });

        if (sortConfig !== null) {
            filteredData.sort((a, b) => {
                let aValue: any = a[sortConfig.key];
                let bValue: any = b[sortConfig.key];
                 if (sortConfig.key === 'driverId') {
                    aValue = personnel.find(p => p.id === a.driverId)?.name || '';
                    bValue = personnel.find(p => p.id === b.driverId)?.name || '';
                }
                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }

        return filteredData;
    }, [shifts, personnel, vehicles, searchTerm, filters, sortConfig]);

    const openModal = (shift: Shift | null = null) => {
        setSelectedShift(shift);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedShift(null);
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Bu vardiyayı silmek istediğinizden emin misiniz?')) {
            remove(id);
            showToast('Vardiya başarıyla silindi.', 'success');
        }
    };
    
    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const clearFilters = () => {
        setFilters({ driverId: '', vehicleId: '', startDate: '', endDate: '' });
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
    
        const tableRows = displayedShifts.map(shift => {
            const driver = personnel.find(d => d.id === shift.driverId);
            const vehicle = vehicles.find(v => v.id === shift.vehicleId);
            const trailer = vehicles.find(v => v.id === shift.trailerId);
            return `
            <tr>
                <td>${driver ? `${driver.name} ${driver.surname}` : 'N/A'}</td>
                <td>${formatDateTime(shift.startTime)}</td>
                <td>${formatDateTime(shift.endTime)}</td>
                <td>${vehicle?.plate || 'N/A'}</td>
                <td>${trailer?.plate || 'N/A'}</td>
                <td>${shift.bonus ? formatCurrency(shift.bonus, 'TRY') : '-'}</td>
            </tr>
        `}).join('');
    
        const htmlContent = `
            <!DOCTYPE html><html lang="tr"><head><title>Vardiya Raporu</title><meta charset="UTF-8">
            <style>body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
                    table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #ddd; padding: 8px; }
                    th { background-color: #f2f2f2; } .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; }
                    .header-info { text-align: right; } h1 { margin: 0; } p { margin: 2px 0; }</style></head>
            <body><div class="header"><div>${logoHtml}</div><div class="header-info"><h1>Vardiya Raporu</h1><p>${settings?.companyName || ''}</p><p>Tarih: ${new Date().toLocaleDateString('tr-TR')}</p></div></div>
            <table><thead><tr><th>Personel</th><th>Başlangıç</th><th>Bitiş</th><th>Araç</th><th>Dorse</th><th>Prim</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>
        `;
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(htmlContent);
            win.document.close();
            setTimeout(() => win.print(), 500);
        }
    };

    const handleExportExcel = () => {
        const headers = ['Personel', 'Başlangıç', 'Bitiş', 'Araç', 'Dorse', 'Prim', 'Notlar'];
        const csvRows = [headers.join(',')];
    
        displayedShifts.forEach(shift => {
            const driver = personnel.find(d => d.id === shift.driverId);
            const vehicle = vehicles.find(v => v.id === shift.vehicleId);
            const trailer = vehicles.find(v => v.id === shift.trailerId);
            const row = [
                `"${driver ? `${driver.name} ${driver.surname}` : 'N/A'}"`,
                `"${formatDateTime(shift.startTime)}"`,
                `"${formatDateTime(shift.endTime)}"`,
                `"${vehicle?.plate || 'N/A'}"`,
                `"${trailer?.plate || 'N/A'}"`,
                shift.bonus || '',
                `"${shift.notes || ''}"`
            ];
            csvRows.push(row.join(','));
        });
    
        const csvString = csvRows.join('\n');
        const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'vardiya_raporu.csv';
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
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Vardiya Planlama</h1>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Vardiya
                </Button>
            </div>

            <Card>
                <CardBody className="!p-0">
                    <div className="p-4">
                        <div className="flex justify-between items-center">
                            <div className="relative w-full max-w-sm">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                                <Input placeholder="Personel veya plaka ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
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
                                <SortableTh sortKey="driverId">Personel</SortableTh>
                                <SortableTh sortKey="startTime">Başlangıç</SortableTh>
                                <SortableTh sortKey="endTime">Bitiş</SortableTh>
                                <Th>Araç</Th>
                                <Th>Dorse</Th>
                                <SortableTh sortKey="bonus">Prim</SortableTh>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {displayedShifts.map(shift => {
                                const driver = personnel.find(d => d.id === shift.driverId);
                                const vehicle = vehicles.find(v => v.id === shift.vehicleId);
                                const trailer = vehicles.find(v => v.id === shift.trailerId);
                                return (
                                <Tr key={shift.id}>
                                    <Td>{driver ? `${driver.name} ${driver.surname}` : 'N/A'}</Td>
                                    <Td>{formatDateTime(shift.startTime)}</Td>
                                    <Td>{formatDateTime(shift.endTime)}</Td>
                                    <Td>{vehicle?.plate || 'N/A'}</Td>
                                    <Td>{trailer?.plate || 'N/A'}</Td>
                                    <Td>{shift.bonus ? formatCurrency(shift.bonus, 'TRY') : '-'}</Td>
                                    <Td>
                                        <div className="flex space-x-2">
                                            <Button size="icon" variant="ghost" onClick={() => openModal(shift)}><EditIcon className="h-4 w-4" /></Button>
                                            <Button size="icon" variant="ghost" onClick={() => handleDelete(shift.id)}><TrashIcon className="h-4 w-4 text-red-500" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            )})}
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
            
            <ShiftForm 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                shift={selectedShift}
                personnel={personnel}
                vehicles={vehicles}
                onSave={(data) => {
                    if (selectedShift) {
                        update(selectedShift.id, data);
                        showToast('Vardiya güncellendi.', 'success');
                    } else {
                        create(data);
                        showToast('Vardiya oluşturuldu.', 'success');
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
                             <Select label="Personel" name="driverId" value={filters.driverId} onChange={handleFilterChange}><option value="">Tümü</option>{personnel.map(p => <option key={p.id} value={p.id}>{p.name} {p.surname}</option>)}</Select>
                             <Select label="Araç" name="vehicleId" value={filters.vehicleId} onChange={handleFilterChange}><option value="">Tümü</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}</Select>
                             <Input label="Başlangıç Tarihi" name="startDate" type="date" value={filters.startDate} onChange={handleFilterChange} />
                             <Input label="Bitiş Tarihi" name="endDate" type="date" value={filters.endDate} onChange={handleFilterChange} />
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

interface ShiftFormProps {
    isOpen: boolean;
    onClose: () => void;
    shift: Shift | null;
    personnel: Personnel[];
    vehicles: Vehicle[];
    onSave: (data: any) => void;
}

const ShiftForm: React.FC<ShiftFormProps> = ({ isOpen, onClose, shift, personnel, vehicles, onSave }) => {
    const [formData, setFormData] = useState<Partial<Shift>>({});
    const poweredVehicles = vehicles.filter(v => v.type !== 'Dorse');
    const availableTrailers = vehicles.filter(v => v.type === 'Dorse');

    React.useEffect(() => {
        setFormData(shift || {});
    }, [shift, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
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
        <Modal isOpen={isOpen} onClose={onClose} title={shift ? "Vardiya Düzenle" : "Yeni Vardiya Ekle"} size="lg">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Select label="Personel" name="driverId" value={formData.driverId || ''} onChange={handleChange} required>
                        <option value="">Seçiniz</option>
                        {personnel.map(d => <option key={d.id} value={d.id}>{d.name} {d.surname}</option>)}
                    </Select>
                    <div /> 
                    <Select label="Araç" name="vehicleId" value={formData.vehicleId || ''} onChange={handleChange}>
                        <option value="">Seçiniz</option>
                        {poweredVehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}
                    </Select>
                     <Select label="Dorse" name="trailerId" value={formData.trailerId || ''} onChange={handleChange}>
                        <option value="">Seçiniz</option>
                        {availableTrailers.map(t => <option key={t.id} value={t.id}>{t.plate}</option>)}
                    </Select>
                    <Input label="Başlangıç" name="startTime" type="datetime-local" value={formData.startTime || ''} onChange={handleChange} required/>
                    <Input label="Bitiş" name="endTime" type="datetime-local" value={formData.endTime || ''} onChange={handleChange}/>
                    <Input label="Prim (₺)" name="bonus" type="number" value={formData.bonus || ''} onChange={handleChange} containerClassName="md:col-span-2" />
                    <Textarea containerClassName="md:col-span-2" label="Notlar" name="notes" value={formData.notes || ''} onChange={handleChange} rows={3} />
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

export default ShiftsPage;