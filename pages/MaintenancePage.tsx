import React, { useState, useContext, useEffect, useMemo, useRef } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { MaintenanceLog, Vehicle, Supplier, Transaction, Settings } from '../types';
import { AppContext } from '../contexts/AppContext';
import { CurrencyContext } from '../contexts/CurrencyContext';
import { formatCurrency } from '../utils/currency';
import { defaultMaintenanceLogs } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Textarea from '../components/ui/Textarea';
import { PlusIcon, EditIcon, SearchIcon, FilterIcon, UploadCloudIcon, XIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon, EyeIcon, FileTextIcon, DownloadIcon } from '../components/icons';
import FinancialSummary from '../components/FinancialSummary';
import Popover from '../components/ui/Popover';
import Badge from '../components/ui/Badge';
import { MAINTENANCE_STATUSES, MAINTENANCE_STATUS_COLORS } from '../constants';

type SortableKeys = 'vehicleId' | 'type' | 'date' | 'amount' | 'status';

const generateObservationPdfHtml = (log: MaintenanceLog, vehicle: Vehicle | undefined, supplier: Supplier | undefined, settings: Settings | null): string => {
    const formatDate = (dateString?: string) => dateString ? new Date(dateString).toLocaleDateString('tr-TR') : '-';

    return `
        <!DOCTYPE html>
        <html lang="tr">
        <head>
            <meta charset="UTF-8">
            <title>Bakım Gözlem Raporu - ${log.referenceNumber || log.id}</title>
            <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body class="font-sans p-8 bg-white">
            <div class="container mx-auto max-w-4xl">
                <header class="flex justify-between items-start mb-8 pb-4 border-b">
                    <div>
                        ${settings?.companyLogo && settings.companyLogo.startsWith('data:image') ? `<img src="${settings.companyLogo}" alt="Logo" style="max-height: 80px;">` : `<div class="text-5xl">${settings?.companyLogo || '🚚'}</div>`}
                    </div>
                    <div class="text-right">
                        <h2 class="text-2xl font-bold text-gray-700">BAKIM GÖZLEM RAPORU</h2>
                        <p class="text-gray-600"><strong>Rapor Tarihi:</strong> ${new Date().toLocaleDateString('tr-TR')}</p>
                    </div>
                </header>
                <section class="mb-8">
                    <h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Bakım Detayları</h3>
                    <table class="w-full text-left">
                        <tbody>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Tarih:</td><td class="py-2">${formatDate(log.date)}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Araç:</td><td class="py-2">${vehicle?.plate || '-'}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Bakım Tipi:</td><td class="py-2">${log.type}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Tutar:</td><td class="py-2 font-bold">${formatCurrency(log.amount, log.currency)}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Açıklama:</td><td class="py-2">${log.description}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Referans No:</td><td class="py-2">${log.referenceNumber || '-'}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Tedarikçi:</td><td class="py-2">${supplier?.name || '-'}</td></tr>
                        </tbody>
                    </table>
                </section>
                <section>
                    <h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Gözlemler / Notlar</h3>
                    <div class="p-4 border rounded-lg min-h-[200px] whitespace-pre-wrap bg-gray-50">
                        ${log.observationNotes || 'Bu bakım için özel bir gözlem notu girilmemiştir.'}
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

const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file);
    });
};

const MaintenancePage: React.FC = () => {
    const { data: logs, create, update } = useLocalStorage<MaintenanceLog>('maintenance_logs', defaultMaintenanceLogs);
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { data: suppliers } = useLocalStorage<Supplier>('suppliers');
    const { data: transactions, upsert: upsertTransaction, remove: removeTransaction } = useLocalStorage<Transaction>('transactions');
    const { showToast, settings } = useContext(AppContext);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedLog, setSelectedLog] = useState<MaintenanceLog | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [filters, setFilters] = useState({ vehicleId: '', supplierId: '', type: '', startDate: '', endDate: '', status: '' });
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' } | null>({ key: 'date', direction: 'descending' });
    const [isObservationModalOpen, setIsObservationModalOpen] = useState(false);
    const [logForObservation, setLogForObservation] = useState<MaintenanceLog | null>(null);

    const displayedLogs = useMemo(() => {
        let filteredData = [...logs];

        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            filteredData = filteredData.filter(log => {
                const vehicle = vehicles.find(v => v.id === log.vehicleId);
                return (
                    (vehicle?.plate || '').toLowerCase().includes(lowerSearch) ||
                    log.description.toLowerCase().includes(lowerSearch)
                );
            });
        }

        filteredData = filteredData.filter(log => {
            if (filters.vehicleId && log.vehicleId !== filters.vehicleId) return false;
            if (filters.supplierId && log.supplierId !== filters.supplierId) return false;
            if (filters.type && log.type !== filters.type) return false;
            if (filters.status && log.status !== filters.status) return false;
            if (filters.startDate && new Date(log.date) < new Date(filters.startDate)) return false;
            if (filters.endDate && new Date(log.date) > new Date(filters.endDate)) return false;
            return true;
        });

        if (sortConfig !== null) {
            filteredData.sort((a, b) => {
                let aValue: any = a[sortConfig.key];
                let bValue: any = b[sortConfig.key];
                
                if (sortConfig.key === 'vehicleId') {
                    aValue = vehicles.find(v => v.id === a.vehicleId)?.plate || '';
                    bValue = vehicles.find(v => v.id === b.vehicleId)?.plate || '';
                }

                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        
        return filteredData;
    }, [logs, vehicles, searchTerm, filters, sortConfig]);

    const openModal = (log: MaintenanceLog | null = null) => {
        setSelectedLog(log);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedLog(null);
    };
    
    const handleOpenObservationModal = (log: MaintenanceLog) => {
        setLogForObservation(log);
        setIsObservationModalOpen(true);
    };

    const handleSaveObservation = (logId: string, notes: string) => {
        update(logId, { observationNotes: notes });
        showToast('Gözlem notları kaydedildi.', 'success');
        setLogForObservation(prev => prev ? { ...prev, observationNotes: notes } : null);
    };

    const handleSave = async (data: Partial<MaintenanceLog>, file: File | null) => {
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
        
        let savedLog;
        if (selectedLog) {
            savedLog = update(selectedLog.id, finalData);
            showToast('Bakım kaydı güncellendi.', 'success');
        } else {
            savedLog = create(finalData as Omit<MaintenanceLog, 'id' | 'createdAt'>);
            showToast('Bakım kaydı oluşturuldu.', 'success');
        }

        if (!savedLog) return;

        const existingTransaction = transactions.find(t => t.relatedDocumentId === savedLog!.id && t.contactType === 'supplier');
        const isCancelled = savedLog.status === 'İptal';

        if (isCancelled && existingTransaction) {
            removeTransaction(existingTransaction.id);
        } else if (!isCancelled && savedLog.supplierId && savedLog.amount > 0) {
            const vehicle = vehicles.find(v => v.id === savedLog!.vehicleId);
            const transactionData: Partial<Transaction> & { id?: string } = {
                id: existingTransaction?.id,
                date: savedLog.date,
                type: 'Masraf',
                description: `Bakım: ${vehicle?.plate || ''} - ${savedLog.description}`,
                amount: -savedLog.amount,
                currency: savedLog.currency,
                contactId: savedLog.supplierId,
                contactType: 'supplier',
                relatedDocumentId: savedLog.id,
            };
            upsertTransaction(transactionData);
        }

        closeModal();
    }

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const clearFilters = () => {
        setFilters({ vehicleId: '', supplierId: '', type: '', startDate: '', endDate: '', status: '' });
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
    
        const tableRows = displayedLogs.map(log => {
            const vehicle = vehicles.find(v => v.id === log.vehicleId);
            const supplier = suppliers.find(s => s.id === log.supplierId);
            return `
            <tr>
                <td>${vehicle?.plate || 'N/A'}</td>
                <td>${log.type}</td>
                <td>${supplier?.name || '-'}</td>
                <td>${new Date(log.date).toLocaleDateString('tr-TR')}</td>
                <td>${formatCurrency(Number(log.amount), log.currency)}</td>
                <td>${log.referenceNumber || '-'}</td>
            </tr>
        `}).join('');
    
        const htmlContent = `
            <!DOCTYPE html><html lang="tr"><head><title>Bakım Raporu</title><meta charset="UTF-8">
            <style>body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
                    table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #ddd; padding: 8px; }
                    th { background-color: #f2f2f2; } .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; }
                    .header-info { text-align: right; } h1 { margin: 0; } p { margin: 2px 0; }</style></head>
            <body><div class="header"><div>${logoHtml}</div><div class="header-info"><h1>Bakım Raporu</h1><p>${settings?.companyName || ''}</p><p>Tarih: ${new Date().toLocaleDateString('tr-TR')}</p></div></div>
            <table><thead><tr><th>Araç</th><th>Bakım Tipi</th><th>Tedarikçi</th><th>Tarih</th><th>Tutar</th><th>Referans No</th></tr></thead><tbody>${tableRows}</tbody></table></body></html>
        `;
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(htmlContent);
            win.document.close();
            setTimeout(() => win.print(), 500);
        }
    };
    
    const handleExportExcel = () => {
        const headers = ['Plaka', 'Bakım Tipi', 'Tedarikçi', 'Tarih', 'Tutar', 'Para Birimi', 'Referans No', 'KM', 'Açıklama'];
        const csvRows = [headers.join(',')];
    
        displayedLogs.forEach(log => {
            const vehicle = vehicles.find(v => v.id === log.vehicleId);
            const supplier = suppliers.find(s => s.id === log.supplierId);
            const row = [
                `"${vehicle?.plate || 'N/A'}"`,
                `"${log.type}"`,
                `"${supplier?.name || '-'}"`,
                `"${new Date(log.date).toLocaleDateString('tr-TR')}"`,
                log.amount,
                `"${log.currency}"`,
                `"${log.referenceNumber || ''}"`,
                log.km || '',
                `"${log.description}"`,
            ];
            csvRows.push(row.join(','));
        });
    
        const csvString = csvRows.join('\n');
        const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'bakim_raporu.csv';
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
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Bakım Yönetimi</h1>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Bakım Kaydı
                </Button>
            </div>

            <Card>
                 <CardBody className="!p-0">
                    <div className="p-4">
                        <div className="flex justify-between items-center">
                            <div className="relative w-full max-w-sm">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                                <Input placeholder="Plaka veya açıklamada ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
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
                                <SortableTh sortKey="vehicleId">Araç</SortableTh>
                                <SortableTh sortKey="type">Bakım Tipi</SortableTh>
                                <Th>Tedarikçi</Th>
                                <SortableTh sortKey="date">Tarih</SortableTh>
                                <SortableTh sortKey="amount">Tutar</SortableTh>
                                <Th>Referans No</Th>
                                <SortableTh sortKey="status">Durum</SortableTh>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {displayedLogs.map(log => {
                                const vehicle = vehicles.find(v => v.id === log.vehicleId);
                                const supplier = suppliers.find(s => s.id === log.supplierId);
                                return (
                                <Tr key={log.id}>
                                    <Td>{vehicle?.plate || 'N/A'}</Td>
                                    <Td>{log.type}</Td>
                                    <Td>{supplier?.name || '-'}</Td>
                                    <Td>{new Date(log.date).toLocaleDateString('tr-TR')}</Td>
                                    <Td>{formatCurrency(Number(log.amount), log.currency)}</Td>
                                    <Td>{log.referenceNumber || '-'}</Td>
                                    <Td>
                                        <Badge className={MAINTENANCE_STATUS_COLORS[log.status] || 'bg-gray-100'}>
                                            {log.status}
                                        </Badge>
                                    </Td>
                                    <Td>
                                        <div className="flex space-x-1">
                                            <Button size="icon" variant="ghost" onClick={() => handleOpenObservationModal(log)} title="Gözlemle"><EyeIcon className="h-4 w-4" /></Button>
                                            <Button size="icon" variant="ghost" onClick={() => openModal(log)} title="Düzenle"><EditIcon className="h-4 w-4" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            )})}
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
            
            <MaintenanceForm 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                log={selectedLog}
                vehicles={vehicles}
                suppliers={suppliers}
                onSave={handleSave}
            />

            <ObservationModal 
                isOpen={isObservationModalOpen}
                onClose={() => setIsObservationModalOpen(false)}
                log={logForObservation}
                onSaveNotes={handleSaveObservation}
                vehicles={vehicles}
                suppliers={suppliers}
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
                             <Select label="Araç" name="vehicleId" value={filters.vehicleId} onChange={handleFilterChange}><option value="">Tümü</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}</Select>
                             <Select label="Tedarikçi" name="supplierId" value={filters.supplierId} onChange={handleFilterChange}><option value="">Tümü</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
                             <Select label="Durum" name="status" value={filters.status} onChange={handleFilterChange}>
                                <option value="">Tümü</option>
                                {MAINTENANCE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </Select>
                             <Select label="Bakım Tipi" name="type" value={filters.type} onChange={handleFilterChange}><option value="">Tümü</option><option>Periyodik</option><option>Arıza</option><option>Kaza</option></Select>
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

interface MaintenanceFormProps {
    isOpen: boolean;
    onClose: () => void;
    log: MaintenanceLog | null;
    vehicles: Vehicle[];
    suppliers: Supplier[];
    onSave: (data: any, file: File | null) => void;
}

const MaintenanceForm: React.FC<MaintenanceFormProps> = ({ isOpen, onClose, log, vehicles, suppliers, onSave }) => {
    const [formData, setFormData] = useState<Partial<MaintenanceLog> & { baseAmountForUI?: number | string }>({});
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { showToast } = useContext(AppContext);

    useEffect(() => {
        if (isOpen) {
            if (log) {
                setFormData({ ...log, baseAmountForUI: log.amount });
            } else {
                setFormData({ 
                    date: new Date().toISOString().split('T')[0], 
                    type: 'Periyodik',
                    status: 'Taslak',
                    currency: 'TRY',
                    vatType: 'included',
                    vatRate: 20,
                    baseAmountForUI: ''
                });
            }
            setSelectedFile(null);
        }
    }, [log, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const { baseAmountForUI, ...dataToSave } = formData;
        onSave(dataToSave, selectedFile);
    };

    const handleGrandTotalChange = React.useCallback((total: number) => {
        setFormData(prev => {
            if (prev.amount === total) return prev;
            return { ...prev, amount: total };
        });
    }, []);

    const processFile = (file: File | undefined) => { if (file) { if (file.size > 5 * 1024 * 1024) { showToast('Dosya boyutu 5MB\'dan büyük olamaz.', 'error'); return; } setSelectedFile(file); setFormData(prev => ({ ...prev, fileName: file.name, fileType: file.type })); } };
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { processFile(e.target.files?.[0]); };
    const handleRemoveFile = () => { setSelectedFile(null); setFormData(prev => ({ ...prev, fileName: undefined, fileType: undefined, fileUrl: undefined })); if (fileInputRef.current) fileInputRef.current.value = ""; };
    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); };
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); processFile(e.dataTransfer.files?.[0]); };


    return (
        <Modal isOpen={isOpen} onClose={onClose} title={log ? "Bakım Düzenle" : "Yeni Bakım Kaydı"} size="lg">
            <form onSubmit={handleSubmit} className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Select label="Araç" name="vehicleId" value={formData.vehicleId || ''} onChange={handleChange} required>
                        <option value="">Seçiniz</option>
                        {vehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}
                    </Select>
                     <Select label="Tedarikçi (Servis)" name="supplierId" value={formData.supplierId || ''} onChange={handleChange}>
                        <option value="">(Opsiyonel) Seçiniz</option>
                        {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </Select>
                    <Select label="Bakım Tipi" name="type" value={formData.type || ''} onChange={handleChange}>
                        <option value="Periyodik">Periyodik</option>
                        <option value="Arıza">Arıza</option>
                        <option value="Kaza">Kaza</option>
                    </Select>
                    <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange}>
                        {MAINTENANCE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </Select>
                    <Input label="Tarih" name="date" type="date" value={formData.date || ''} onChange={handleChange} required />
                    <Input label="KM" name="km" type="number" value={formData.km ?? ''} onChange={e => setFormData(p => ({...p, km: Number(e.target.value)}))} />
                    <Input containerClassName="md:col-span-2" label="Referans/Fatura No" name="referenceNumber" value={formData.referenceNumber || ''} onChange={handleChange} />
                </div>
                 <Textarea label="Açıklama" name="description" value={formData.description || ''} onChange={handleChange} rows={3} />
                 <FinancialSummary
                    price={formData.baseAmountForUI ?? ''}
                    currency={formData.currency || 'TRY'}
                    onCurrencyChange={(value) => setFormData(prev => ({...prev, currency: value}))}
                    onPriceChange={(value) => setFormData(prev => ({ ...prev, baseAmountForUI: value }))}
                    vatType={formData.vatType || 'included'}
                    onVatTypeChange={(value) => setFormData(prev => ({ ...prev, vatType: value }))}
                    vatRate={formData.vatRate ?? ''}
                    onVatRateChange={(value) => setFormData(prev => ({ ...prev, vatRate: Number(value) }))}
                    priceLabel="Tutar*"
                    getGrandTotal={handleGrandTotalChange}
                />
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
                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

interface ObservationModalProps {
    isOpen: boolean;
    onClose: () => void;
    log: MaintenanceLog | null;
    onSaveNotes: (logId: string, notes: string) => void;
    vehicles: Vehicle[];
    suppliers: Supplier[];
    settings: Settings | null;
}
const ObservationModal: React.FC<ObservationModalProps> = ({ isOpen, onClose, log, onSaveNotes, vehicles, suppliers, settings }) => {
    const [notes, setNotes] = useState('');
    
    useEffect(() => {
        if (log) {
            setNotes(log.observationNotes || '');
        }
    }, [log]);
    
    if (!log) return null;

    const vehicle = vehicles.find(v => v.id === log.vehicleId);
    const supplier = suppliers.find(s => s.id === log.supplierId);
    
    const handlePrint = () => {
        const html = generateObservationPdfHtml(log, vehicle, supplier, settings);
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(html);
            win.document.close();
            setTimeout(() => win.print(), 500);
        }
    };
    
    const DetailItem: React.FC<{label: string, value?: string}> = ({label, value}) => (
        <div>
            <p className="text-xs text-gray-500">{label}</p>
            <p className="font-medium">{value || '-'}</p>
        </div>
    );
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Bakım Gözlem Raporu" size="xl">
            <div className="space-y-4">
                <Card><CardBody className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <DetailItem label="Tarih" value={new Date(log.date).toLocaleDateString('tr-TR')} />
                    <DetailItem label="Araç" value={vehicle?.plate} />
                    <DetailItem label="Bakım Tipi" value={log.type} />
                    <DetailItem label="Tutar" value={formatCurrency(log.amount, log.currency)} />
                </CardBody></Card>
                <Textarea 
                    label="Gözlemler / Notlar" 
                    value={notes} 
                    onChange={e => setNotes(e.target.value)} 
                    rows={8} 
                    placeholder="Bu bakımla ilgili detaylı gözlemlerinizi, nedenlerini veya alınacak aksiyonları buraya yazın..." 
                />
                 {log.fileUrl && (
                     <Card>
                        <CardHeader><CardTitle>Ekli Dosya</CardTitle></CardHeader>
                        <CardBody>
                            <div className="flex items-center justify-between">
                                <p className="font-medium text-sm flex items-center gap-2"><FileTextIcon className="h-5 w-5 text-gray-500" />{log.fileName}</p>
                                <a href={log.fileUrl} download={log.fileName} target="_blank" rel="noopener noreferrer">
                                    <Button><DownloadIcon className="h-4 w-4 mr-2"/>Görüntüle/İndir</Button>
                                </a>
                            </div>
                        </CardBody>
                    </Card>
                )}
                <div className="flex justify-between items-center pt-4">
                    <Button variant="secondary" onClick={handlePrint}><FileTextIcon className="h-4 w-4 mr-2"/>PDF Yazdır</Button>
                    <div className="flex gap-2">
                        <Button type="button" variant="secondary" onClick={onClose}>Kapat</Button>
                        <Button onClick={() => onSaveNotes(log.id, notes)}>Notları Kaydet</Button>
                    </div>
                </div>
            </div>
        </Modal>
    )
}


export default MaintenancePage;