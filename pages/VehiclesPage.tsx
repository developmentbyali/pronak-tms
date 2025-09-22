






import React, { useState, useContext, useMemo, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Vehicle } from '../types';
import { AppContext } from '../contexts/AppContext';
import { VEHICLE_TYPES, VEHICLE_STATUSES, VEHICLE_STATUS_COLORS } from '../constants';
import { defaultVehicles } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Textarea from '../components/ui/Textarea';
import { PlusIcon, EditIcon, SearchIcon, FilterIcon, UploadCloudIcon, XIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon, EyeIcon } from '../components/icons';
import Popover from '../components/ui/Popover';
import Badge from '../components/ui/Badge';

type SortableKeys = 'plate' | 'type' | 'brand' | 'year' | 'km' | 'inspectionDate';

const VehiclesPage: React.FC = () => {
    const { data: vehicles, create, update } = useLocalStorage<Vehicle>('vehicles', defaultVehicles);
    const { showToast, settings } = useContext(AppContext);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [filters, setFilters] = useState({ plate: '', type: '', brand: '', inspectionStatus: 'all', status: 'all' });
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' } | null>({ key: 'plate', direction: 'ascending' });

    const getInspectionStatusInfo = (dateString?: string) => {
        if (!dateString) return { status: 'none', text: '-', color: 'text-gray-500' };
        const inspectionDate = new Date(dateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const diffTime = inspectionDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const formattedDate = new Date(dateString).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });

        if (diffDays < 0) return { status: 'overdue', text: formattedDate, color: 'text-red-500 font-semibold' };
        if (diffDays <= 30) return { status: 'soon', text: formattedDate, color: 'text-yellow-500 font-semibold' };
        return { status: 'valid', text: formattedDate, color: 'text-gray-700 dark:text-gray-300' };
    };

    const displayedVehicles = useMemo(() => {
        let filteredData = [...vehicles];
        
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            filteredData = filteredData.filter(v =>
                v.plate.toLowerCase().includes(lowerSearch) ||
                (v.brand || '').toLowerCase().includes(lowerSearch) ||
                (v.model || '').toLowerCase().includes(lowerSearch)
            );
        }

        filteredData = filteredData.filter(v => {
            if (filters.plate && !v.plate.toLowerCase().includes(filters.plate.toLowerCase())) return false;
            if (filters.type && v.type !== filters.type) return false;
            if (filters.brand && !(v.brand || '').toLowerCase().includes(filters.brand.toLowerCase())) return false;
            if (filters.inspectionStatus !== 'all' && getInspectionStatusInfo(v.inspectionDate).status !== filters.inspectionStatus) return false;
            if (filters.status !== 'all' && v.status !== filters.status) return false;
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
    }, [vehicles, searchTerm, filters, sortConfig]);

    const openModal = (vehicle: Vehicle | null = null) => {
        setSelectedVehicle(vehicle);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedVehicle(null);
    };

    const handleStatusChange = (vehicle: Vehicle, newStatus: Vehicle['status']) => {
        update(vehicle.id, { status: newStatus });
        showToast(`Araç durumu güncellendi: ${newStatus}`, 'success');
    };
    
    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const clearFilters = () => {
        setFilters({ plate: '', type: '', brand: '', inspectionStatus: 'all', status: 'all' });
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
    
        const tableRows = displayedVehicles.map(vehicle => {
            const inspectionStatus = getInspectionStatusInfo(vehicle.inspectionDate);
            return `
            <tr>
                <td>${vehicle.plate}</td>
                <td>${vehicle.status}</td>
                <td>${vehicle.type} ${vehicle.subtype ? `(${vehicle.subtype})` : ''}</td>
                <td>${vehicle.brand || '-'} / ${vehicle.model || '-'}</td>
                <td>${vehicle.year || '-'}</td>
                <td>${vehicle.km ? vehicle.km.toLocaleString() : '-'}</td>
                <td>${inspectionStatus.text}</td>
            </tr>
        `}).join('');
    
        const htmlContent = `
            <!DOCTYPE html><html lang="tr"><head><title>Filo Listesi</title><meta charset="UTF-8">
            <style>body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
                    table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #ddd; padding: 8px; }
                    th { background-color: #f2f2f2; } .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; }
                    .header-info { text-align: right; } h1 { margin: 0; } p { margin: 2px 0; }</style></head>
            <body><div class="header"><div>${logoHtml}</div><div class="header-info"><h1>Filo Raporu</h1><p>${settings?.companyName || ''}</p><p>Tarih: ${new Date().toLocaleDateString('tr-TR')}</p></div></div>
            <table><thead><tr><th>Plaka</th><th>Durum</th><th>Tip</th><th>Marka / Model</th><th>Yıl</th><th>KM</th><th>Muayene Tarihi</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>
        `;
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(htmlContent);
            win.document.close();
            setTimeout(() => win.print(), 500);
        }
    };
    
    const handleExportExcel = () => {
        const headers = ['Plaka', 'Durum', 'Tip', 'Alt Tip', 'Marka', 'Model', 'Yıl', 'KM', 'Muayene Tarihi'];
        const csvRows = [headers.join(',')];
    
        displayedVehicles.forEach(v => {
            const inspectionStatus = getInspectionStatusInfo(v.inspectionDate);
            const row = [
                `"${v.plate}"`,
                v.status,
                `"${v.type}"`,
                `"${v.subtype || ''}"`,
                `"${v.brand || ''}"`,
                `"${v.model || ''}"`,
                v.year || '',
                v.km || '',
                `"${inspectionStatus.text}"`,
            ];
            csvRows.push(row.join(','));
        });
    
        const csvString = csvRows.join('\n');
        const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'filo_listesi.csv';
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
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Filo Yönetimi</h1>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Filo Aracı
                </Button>
            </div>

            <Card>
                 <CardBody className="!p-0">
                    <div className="p-4">
                        <div className="flex justify-between items-center">
                            <div className="relative w-full max-w-sm">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                                <Input placeholder="Plaka, marka veya model ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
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
                                <SortableTh sortKey="plate">Plaka</SortableTh>
                                <SortableTh sortKey="type">Tip</SortableTh>
                                <SortableTh sortKey="brand">Marka / Model</SortableTh>
                                <SortableTh sortKey="year">Yıl</SortableTh>
                                <SortableTh sortKey="km">KM</SortableTh>
                                <SortableTh sortKey="inspectionDate">Muayene Tarihi</SortableTh>
                                <Th>Durum</Th>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {displayedVehicles.map(vehicle => {
                                const inspectionStatus = getInspectionStatusInfo(vehicle.inspectionDate);
                                return (
                                <Tr key={vehicle.id} className={vehicle.status === 'Pasif' ? 'bg-gray-50 dark:bg-gray-800/50 opacity-60' : ''}>
                                    <Td>{vehicle.plate}</Td>
                                    <Td>{vehicle.type} {vehicle.subtype ? `(${vehicle.subtype})` : ''}</Td>
                                    <Td>{vehicle.brand || '-'} / {vehicle.model || '-'}</Td>
                                    <Td>{vehicle.year || '-'}</Td>
                                    <Td>{vehicle.km ? vehicle.km.toLocaleString() : '-'}</Td>
                                    <Td className={inspectionStatus.color}>{inspectionStatus.text}</Td>
                                    <Td>
                                        <Popover trigger={
                                            <Badge className={`${VEHICLE_STATUS_COLORS[vehicle.status]} cursor-pointer`}>
                                                {vehicle.status}
                                            </Badge>
                                        } contentClassName="w-40">
                                            <div className="p-1">
                                                {VEHICLE_STATUSES.map(status => (
                                                    <button key={status} onClick={() => handleStatusChange(vehicle, status)} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
                                                        {status}
                                                    </button>
                                                ))}
                                            </div>
                                        </Popover>
                                    </Td>
                                    <Td>
                                        <div className="flex space-x-2">
                                            <Button size="icon" variant="ghost" onClick={() => openModal(vehicle)}><EditIcon className="h-4 w-4" /></Button>
                                            <Button size="icon" variant="ghost" disabled><EyeIcon className="h-4 w-4" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            )})}
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
            
            <VehicleForm 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                vehicle={selectedVehicle}
                onSave={(data) => {
                    if (selectedVehicle) {
                        update(selectedVehicle.id, data);
                        showToast('Filo aracı güncellendi.', 'success');
                    } else {
                        create(data);
                        showToast('Filo aracı oluşturuldu.', 'success');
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
                             <Input label="Plaka" name="plate" value={filters.plate} onChange={handleFilterChange} />
                             <Input label="Marka" name="brand" value={filters.brand} onChange={handleFilterChange} />
                             <Select label="Tip" name="type" value={filters.type} onChange={handleFilterChange}>
                                <option value="">Tümü</option>{VEHICLE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                             </Select>
                             <Select label="Muayene Durumu" name="inspectionStatus" value={filters.inspectionStatus} onChange={handleFilterChange}>
                                <option value="all">Tümü</option><option value="valid">Geçerli</option><option value="soon">Yakında Dolacak</option><option value="overdue">Gecikmiş</option>
                             </Select>
                             <Select label="Durum" name="status" value={filters.status} onChange={handleFilterChange}>
                                <option value="all">Tümü</option>
                                {VEHICLE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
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

interface VehicleFormProps {
    isOpen: boolean;
    onClose: () => void;
    vehicle: Vehicle | null;
    onSave: (data: any) => void;
}

const VehicleForm: React.FC<VehicleFormProps> = ({ isOpen, onClose, vehicle, onSave }) => {
    const [formData, setFormData] = useState<Partial<Vehicle>>({});
    const [activeTab, setActiveTab] = useState<'general' | 'maintenance'>('general');

    useEffect(() => {
        if(isOpen) {
            setFormData(vehicle || { type: 'Çekici', status: 'Aktif' });
            setActiveTab('general');
        }
    }, [vehicle, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const target = e.target as HTMLInputElement;
        
        setFormData(prev => {
            const newState = { 
                ...prev, 
                [name]: target.type === 'number' ? (value ? Number(value) : '') : value 
            };
            if (name === 'type' && value !== 'Dorse') {
                delete newState.subtype;
            }
            return newState;
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={vehicle ? "Filo Aracını Düzenle" : "Yeni Filo Aracı Ekle"} size="xl">
            <div className="border-b border-gray-200 dark:border-gray-700">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                    <button onClick={() => setActiveTab('general')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'general' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>Genel Bilgiler</button>
                    {formData.type !== 'Dorse' && <button onClick={() => setActiveTab('maintenance')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'maintenance' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>Bakım Takibi</button>}
                </nav>
            </div>
            <form onSubmit={handleSubmit}>
                <div className="py-6">
                    {activeTab === 'general' && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Input label="Plaka" name="plate" value={formData.plate || ''} onChange={handleChange} required />
                                <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange} required>
                                    {VEHICLE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                                </Select>
                                <Select label="Ana Tip" name="type" value={formData.type || ''} onChange={handleChange} required>
                                    {VEHICLE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                                </Select>
                                <Input label="Marka" name="brand" value={formData.brand || ''} onChange={handleChange} />
                                <Input label="Model" name="model" value={formData.model || ''} onChange={handleChange} />
                                <Input label="Yıl" name="year" type="number" value={formData.year || ''} onChange={handleChange} />
                                {formData.type !== 'Dorse' && (<Input label="KM" name="km" type="number" value={formData.km ?? ''} onChange={handleChange} />)}
                                {formData.type === 'Dorse' && (
                                    <>
                                        <Input label="Dorse Tipi" name="subtype" value={formData.subtype || ''} onChange={handleChange} placeholder="Örn: Tenteli, Frigo, Lowbed..." />
                                        <Input label="Kapasite (Ton)" name="capacity" type="number" value={formData.capacity || ''} onChange={handleChange} />
                                    </>
                                )}
                                <Input containerClassName="md:col-span-2" label="Muayene Bitiş Tarihi" name="inspectionDate" type="date" value={formData.inspectionDate || ''} onChange={handleChange} />
                            </div>
                            <Textarea label="Notlar" name="notes" value={formData.notes || ''} onChange={handleChange} rows={4} placeholder="Araç ile ilgili ek notlar..." />
                        </div>
                    )}
                     {activeTab === 'maintenance' && formData.type !== 'Dorse' && (
                        <div className="space-y-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border dark:border-gray-700">
                             <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Yağ Bakımı Hatırlatma Ayarları</h3>
                             <p className="text-sm text-gray-600 dark:text-gray-400 -mt-4">Sistemin otomatik bakım hatırlatmaları oluşturması için bu alanları doldurun. İki koşuldan biri (KM veya tarih) gerçekleştiğinde bildirim alırsınız.</p>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Input label="Yağ Değişim Aralığı (KM)" name="oilChangeKmInterval" type="number" value={formData.oilChangeKmInterval || ''} onChange={handleChange} placeholder="Örn: 15000" />
                                <Input label="Son Yağ Değişim KM'si" name="lastOilChangeKm" type="number" value={formData.lastOilChangeKm || ''} onChange={handleChange} placeholder="Örn: 150000" />
                                <Input label="Yağ Değişim Aralığı (Ay)" name="oilChangeDateInterval" type="number" value={formData.oilChangeDateInterval || ''} onChange={handleChange} placeholder="Örn: 12" />
                                <Input label="Son Yağ Değişim Tarihi" name="lastOilChangeDate" type="date" value={formData.lastOilChangeDate || ''} onChange={handleChange} />
                            </div>
                        </div>
                    )}
                </div>
                <div className="flex justify-end space-x-2 pt-4 border-t dark:border-gray-700">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

export default VehiclesPage;