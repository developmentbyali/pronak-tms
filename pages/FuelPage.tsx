import React, { useState, useContext, useMemo, useEffect, useRef } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { FuelLog, Vehicle, Supplier, Personnel, Transaction, Document, ExpenseCategory, Load } from '../types';
import { AppContext } from '../contexts/AppContext';
import { CurrencyContext } from '../contexts/CurrencyContext';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { formatCurrency } from '../utils/currency';
import { defaultFuelLogs, defaultPersonnel, defaultExpenseCategories } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { PlusIcon, EditIcon, FuelIcon, UploadCloudIcon, FileTextIcon, XIcon, EyeIcon, FilterIcon, DownloadIcon } from '../components/icons';
import StatCard from '../components/ui/StatCard';
import FinancialSummary from '../components/FinancialSummary';
import Badge from '../components/ui/Badge';
import { FUEL_LOG_STATUSES, FUEL_LOG_STATUS_COLORS } from '../constants';
import Popover from '../components/ui/Popover';


type EnrichedFuelLog = FuelLog & { 
    driverName?: string;
    distance?: number; 
    consumption?: number; 
    costPerKm?: number;
};

const FuelPage: React.FC = () => {
    const { data: fuelLogs, create, update } = useLocalStorage<FuelLog>('fuelLogs', defaultFuelLogs);
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { data: suppliers } = useLocalStorage<Supplier>('suppliers');
    const { data: personnel } = useLocalStorage<Personnel>('personnel', defaultPersonnel);
    const { data: allTransactions, upsert: upsertTransaction, remove: removeTransaction } = useLocalStorage<Transaction>('transactions');
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: expenseCategories } = useLocalStorage<ExpenseCategory>('expenseCategories', defaultExpenseCategories);
    const { showToast } = useContext(AppContext);
    const { convertToTRY, baseCurrency } = useContext(CurrencyContext);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedLog, setSelectedLog] = useState<FuelLog | null>(null);
    const [activeTab, setActiveTab] = useState<'logs' | 'performance'>('logs');
    const [logFilters, setLogFilters] = useState({ vehicleId: '', supplierId: '', driverId: '', startDate: '', endDate: '', status: '' });
    const [perfFilters, setPerfFilters] = useState({ vehicleId: '', driverId: '', startDate: '', endDate: '' });
    const [logStatusTab, setLogStatusTab] = useState<'all' | 'draft' | 'approved' | 'archived'>('all');

    const fuelSuppliers = useMemo(() => {
        const fuelCategory = expenseCategories.find(c => c.name.toLowerCase() === 'yakıt');
        if (!fuelCategory) return [];
        return suppliers.filter(s => s.expenseCategoryId === fuelCategory.id);
    }, [suppliers, expenseCategories]);

    const enrichedFuelData: EnrichedFuelLog[] = useMemo(() => {
        const logsByVehicle = new Map<string, FuelLog[]>();
        fuelLogs.forEach(log => {
            if (!logsByVehicle.has(log.vehicleId)) {
                logsByVehicle.set(log.vehicleId, []);
            }
            logsByVehicle.get(log.vehicleId)!.push(log);
        });

        const enrichedLogs: EnrichedFuelLog[] = [];

        for (const vehicleLogs of logsByVehicle.values()) {
            const sortedLogs = vehicleLogs.sort((a, b) => a.odometer - b.odometer);
            for (let i = 0; i < sortedLogs.length; i++) {
                const currentLog = sortedLogs[i];
                const driver = personnel.find(p => p.id === currentLog.driverId);
                const enrichedLog: EnrichedFuelLog = { ...currentLog, driverName: driver ? `${driver.name} ${driver.surname}` : 'Bilinmeyen' };

                if (i > 0) {
                    const prevLog = sortedLogs[i-1];
                    const distance = currentLog.odometer - prevLog.odometer;
                    if (distance > 0 && currentLog.liters > 0) {
                        enrichedLog.distance = distance;
                        enrichedLog.consumption = (currentLog.liters / distance) * 100;
                        enrichedLog.costPerKm = convertToTRY(currentLog.totalAmount, currentLog.currency) / distance;
                    }
                }
                enrichedLogs.push(enrichedLog);
            }
        }
        return enrichedLogs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [fuelLogs, convertToTRY, personnel]);
    
    const filteredLogs = useMemo(() => {
        let data = [...enrichedFuelData];
        switch(logStatusTab) {
            case 'draft': data = data.filter(l => l.status === 'Taslak'); break;
            case 'approved': data = data.filter(l => l.status === 'Onaylandı'); break;
            case 'archived': data = data.filter(l => l.status === 'Arşivlendi'); break;
        }
        return data.filter(log => {
            if (logFilters.vehicleId && log.vehicleId !== logFilters.vehicleId) return false;
            if (logFilters.supplierId && log.supplierId !== logFilters.supplierId) return false;
            if (logFilters.driverId && log.driverId !== logFilters.driverId) return false;
            if (logFilters.startDate && new Date(log.date) < new Date(logFilters.startDate)) return false;
            if (logFilters.endDate) {
                const endDate = new Date(logFilters.endDate);
                endDate.setHours(23, 59, 59, 999);
                if (new Date(log.date) > endDate) return false;
            }
            return true;
        });
    }, [enrichedFuelData, logFilters, logStatusTab]);


    const stats = useMemo(() => {
        const approvedLogs = fuelLogs.filter(l => l.status === 'Onaylandı');
        const totalAmountTRY = approvedLogs.reduce((sum, log) => sum + convertToTRY(log.totalAmount, log.currency), 0);
        const totalLiters = approvedLogs.reduce((sum, log) => sum + log.liters, 0);
        const avgPrice = totalLiters > 0 ? (totalAmountTRY / totalLiters) : 0;
        
        const validConsumptionLogs = enrichedFuelData.filter(log => log.status === 'Onaylandı' && log.consumption && isFinite(log.consumption));
        const totalDistance = validConsumptionLogs.reduce((sum, log) => sum + (log.distance || 0), 0);
        const totalConsumedLiters = validConsumptionLogs.reduce((sum, log) => sum + log.liters, 0);
        const avgConsumption = totalDistance > 0 ? (totalConsumedLiters / totalDistance) * 100 : 0;
        
        const totalCostOfDrivenDistance = validConsumptionLogs.reduce((sum, log) => sum + convertToTRY(log.totalAmount, log.currency), 0);
        const avgCostPerKm = totalDistance > 0 ? totalCostOfDrivenDistance / totalDistance : 0;

        return { totalAmount: totalAmountTRY, totalLiters, avgPrice, avgConsumption, avgCostPerKm };
    }, [fuelLogs, enrichedFuelData, convertToTRY]);
    
    const vehiclePerformanceData = useMemo(() => {
        const performanceByVehicle: { [key: string]: { totalLiters: number, totalDistance: number, totalCost: number, driverIds: Set<string> } } = {};
        
        const filteredData = enrichedFuelData.filter(log => {
            if(log.status !== 'Onaylandı') return false;
            if (perfFilters.vehicleId && log.vehicleId !== perfFilters.vehicleId) return false;
            if (perfFilters.driverId && log.driverId !== perfFilters.driverId) return false;
            if (perfFilters.startDate && new Date(log.date) < new Date(perfFilters.startDate)) return false;
            if (perfFilters.endDate) {
                const endDate = new Date(perfFilters.endDate);
                endDate.setHours(23, 59, 59, 999);
                if (new Date(log.date) > endDate) return false;
            }
            return true;
        })

        filteredData.forEach(log => {
            if (!performanceByVehicle[log.vehicleId]) {
                performanceByVehicle[log.vehicleId] = { totalLiters: 0, totalDistance: 0, totalCost: 0, driverIds: new Set() };
            }
            const perf = performanceByVehicle[log.vehicleId];
            perf.totalLiters += log.liters;
            if (log.driverId) perf.driverIds.add(log.driverId);
            if (log.distance && log.distance > 0) {
                perf.totalDistance += log.distance;
                perf.totalCost += convertToTRY(log.totalAmount, log.currency);
            }
        });

        return Object.entries(performanceByVehicle).map(([vehicleId, data]) => {
            const vehicle = vehicles.find(v => v.id === vehicleId);
            const drivers = Array.from(data.driverIds).map(id => personnel.find(p => p.id === id)?.name).filter(Boolean).join(', ');
            return {
                vehicleId,
                plate: vehicle?.plate || 'Bilinmeyen',
                drivers,
                ...data,
                avgConsumption: data.totalDistance > 0 ? (data.totalLiters / data.totalDistance) * 100 : 0,
                avgCostPerKm: data.totalDistance > 0 ? (data.totalCost / data.totalDistance) : 0
            };
        }).sort((a, b) => b.avgConsumption - a.avgConsumption);

    }, [enrichedFuelData, vehicles, personnel, convertToTRY, perfFilters]);

    const openModal = (log: FuelLog | null = null) => {
        setSelectedLog(log);
        setIsModalOpen(true);
    };
    
    const openDetailsModal = (log: FuelLog) => {
        setSelectedLog(log);
        setIsDetailsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setIsDetailsModalOpen(false);
        setSelectedLog(null);
    };
    
    const readFileAsDataURL = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = (error) => reject(error);
            reader.readAsDataURL(file);
        });
    };

    const handleSave = async (data: Partial<FuelLog>, file: File | null) => {
        const wasArchived = selectedLog?.status === 'Arşivlendi';
        const isArchived = data.status === 'Arşivlendi';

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
            showToast('Yakıt kaydı güncellendi.', 'success');
        } else {
            savedLog = create(finalData as any);
            showToast('Yakıt kaydı oluşturuldu.', 'success');
        }
        
        const existingTransaction = allTransactions.find(t => t.relatedDocumentId === savedLog?.id);
        if (isArchived) {
            if (existingTransaction) removeTransaction(existingTransaction.id);
        } else if (savedLog && savedLog.supplierId && savedLog.totalAmount > 0 && savedLog.status === 'Onaylandı') {
            const vehicle = vehicles.find(v => v.id === savedLog.vehicleId);
            upsertTransaction({ id: existingTransaction?.id, date: savedLog.date, type: 'Masraf', description: `Yakıt: ${vehicle?.plate || ''} - ${savedLog.referenceNumber || ''}`, amount: -savedLog.totalAmount, currency: savedLog.currency, contactId: savedLog.supplierId, contactType: 'supplier', relatedDocumentId: savedLog.id } as any);
        }

        closeModal();
    };
    
    const exportToPDF = (data: any[], headers: {key: string, label: string}[], title: string) => {
        const tableHeaders = headers.map(h => `<th>${h.label}</th>`).join('');
        const body = data.map(row => `
            <tr>
                ${headers.map(header => `<td>${(row as any)[header.key]}</td>`).join('')}
            </tr>
        `).join('');

        const html = `
             <!DOCTYPE html><html lang="tr"><head><title>${title}</title><meta charset="UTF-8">
            <style>body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
            table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #ddd; padding: 8px; }
            th { background-color: #f2f2f2; }</style></head>
            <body><h1>${title}</h1><table><thead><tr>${tableHeaders}</tr></thead><tbody>${body}</tbody></table></body></html>
        `; 
        const win = window.open("", "_blank");
        if(win) {
            win.document.write(html);
            win.document.close();
            win.print();
        }
    }
    
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Yakıt Yönetimi</h1>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Yakıt Kaydı
                </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                <StatCard title="Toplam Yakıt Gideri" value={formatCurrency(stats.totalAmount, baseCurrency)} icon={<FuelIcon />} colorClass="text-red-500" />
                <StatCard title="Toplam Litre" value={`${stats.totalLiters.toLocaleString('tr-TR')} L`} icon={<FuelIcon />} colorClass="text-blue-500" />
                <StatCard title="Ort. Litre Fiyatı" value={formatCurrency(stats.avgPrice, baseCurrency)} icon={<FuelIcon />} colorClass="text-yellow-500" />
                <StatCard title="Ort. Tüketim" value={`${stats.avgConsumption.toFixed(2)} L/100km`} icon={<FuelIcon />} colorClass="text-purple-500" />
                <StatCard title="Ort. KM Maliyeti" value={formatCurrency(stats.avgCostPerKm, baseCurrency)} icon={<FuelIcon />} colorClass="text-green-500" />
            </div>

            <Card>
                 <CardHeader className="!p-0 border-b dark:border-gray-700">
                    <nav className="flex space-x-2 p-2">
                        <button onClick={() => setActiveTab('logs')} className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === 'logs' ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>Yakıt Kayıtları</button>
                        <button onClick={() => setActiveTab('performance')} className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === 'performance' ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>Araç Performansı</button>
                    </nav>
                 </CardHeader>
                <CardBody>
                   {activeTab === 'logs' && (
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <div className="flex items-center gap-2 p-1 bg-gray-100 dark:bg-gray-900 rounded-lg">
                                    <button onClick={() => setLogStatusTab('all')} className={`px-3 py-1.5 text-sm rounded-md ${logStatusTab === 'all' ? 'bg-white dark:bg-gray-700 shadow-sm' : ''}`}>Tümü</button>
                                    <button onClick={() => setLogStatusTab('draft')} className={`px-3 py-1.5 text-sm rounded-md ${logStatusTab === 'draft' ? 'bg-white dark:bg-gray-700 shadow-sm' : ''}`}>Taslak</button>
                                    <button onClick={() => setLogStatusTab('approved')} className={`px-3 py-1.5 text-sm rounded-md ${logStatusTab === 'approved' ? 'bg-white dark:bg-gray-700 shadow-sm' : ''}`}>Onaylandı</button>
                                    <button onClick={() => setLogStatusTab('archived')} className={`px-3 py-1.5 text-sm rounded-md ${logStatusTab === 'archived' ? 'bg-white dark:bg-gray-700 shadow-sm' : ''}`}>Arşivlendi</button>
                                </div>
                                {/* Add filter and export buttons here */}
                            </div>
                            <Table>
                                <Thead><Tr><Th>Tarih</Th><Th>Araç</Th><Th>Tutar</Th><Th>Tüketim (L/100km)</Th><Th>Maliyet/KM</Th><Th>Durum</Th><Th>İşlemler</Th></Tr></Thead>
                                <Tbody>
                                    {filteredLogs.map(log => {
                                        const vehicle = vehicles.find(v => v.id === log.vehicleId);
                                        return (
                                        <Tr key={log.id}>
                                            <Td>{new Date(log.date).toLocaleDateString('tr-TR')}</Td>
                                            <Td>{vehicle?.plate || 'N/A'}</Td>
                                            <Td>{formatCurrency(log.totalAmount, log.currency)}</Td>
                                            <Td>{log.consumption ? `${log.consumption.toFixed(2)}` : '-'}</Td>
                                            <Td>{log.costPerKm ? formatCurrency(log.costPerKm, baseCurrency) : '-'}</Td>
                                            <Td><Badge className={FUEL_LOG_STATUS_COLORS[log.status]}>{log.status}</Badge></Td>
                                            <Td>
                                                <div className="flex space-x-1">
                                                    <Button size="icon" variant="ghost" onClick={() => openDetailsModal(log)} title="Görüntüle"><EyeIcon className="h-4 w-4" /></Button>
                                                    <Button size="icon" variant="ghost" onClick={() => openModal(log)} title="Düzenle"><EditIcon className="h-4 w-4" /></Button>
                                                </div>
                                            </Td>
                                        </Tr>
                                    )})}
                                </Tbody>
                            </Table>
                        </div>
                   )}
                   {activeTab === 'performance' && (
                       <div>
                           <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                <Select value={perfFilters.vehicleId} onChange={e => setPerfFilters(p => ({...p, vehicleId: e.target.value}))}><option value="">Tüm Araçlar</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}</Select>
                                <Select value={perfFilters.driverId} onChange={e => setPerfFilters(p => ({...p, driverId: e.target.value}))}><option value="">Tüm Şoförler</option>{personnel.filter(p=>p.position === 'Şoför').map(d => <option key={d.id} value={d.id}>{d.name} {d.surname}</option>)}</Select>
                                <Input type="date" value={perfFilters.startDate} onChange={e => setPerfFilters(p => ({...p, startDate: e.target.value}))} />
                                <Input type="date" value={perfFilters.endDate} onChange={e => setPerfFilters(p => ({...p, endDate: e.target.value}))} />
                           </div>
                            <Table>
                                <Thead><Tr><Th>Araç</Th><Th>Şoför(ler)</Th><Th>Toplam Mesafe</Th><Th>Toplam Maliyet</Th><Th>Ort. Tüketim</Th><Th>Ort. Maliyet/KM</Th></Tr></Thead>
                                <Tbody>
                                    {vehiclePerformanceData.map(v => (
                                        <Tr key={v.vehicleId}>
                                            <Td className="font-semibold">{v.plate}</Td>
                                            <Td>{v.drivers}</Td>
                                            <Td>{v.totalDistance.toLocaleString('tr-TR')} km</Td>
                                            <Td>{formatCurrency(v.totalCost, baseCurrency)}</Td>
                                            <Td className={`font-bold ${v.avgConsumption > 100 || v.avgConsumption === 0 ? 'text-gray-500' : v.avgConsumption > 35 ? 'text-red-500' : 'text-green-600'}`}>
                                                {v.avgConsumption > 0 ? `${v.avgConsumption.toFixed(2)} L/100km` : 'Hesaplanamadı'}
                                            </Td>
                                            <Td>{formatCurrency(v.avgCostPerKm, baseCurrency)}</Td>
                                        </Tr>
                                    ))}
                                </Tbody>
                            </Table>
                       </div>
                   )}
                </CardBody>
            </Card>
            
            <FuelForm 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                log={selectedLog}
                vehicles={vehicles}
                suppliers={fuelSuppliers}
                personnel={personnel}
                onSave={handleSave}
                allFuelLogs={fuelLogs}
                loads={loads}
            />
            <FuelDetailsModal
                isOpen={isDetailsModalOpen}
                onClose={closeModal}
                log={selectedLog}
                vehicles={vehicles}
                suppliers={suppliers}
            />
        </div>
    );
};

interface FuelFormProps {
    isOpen: boolean; onClose: () => void; log: FuelLog | null; vehicles: Vehicle[]; suppliers: Supplier[];
    personnel: Personnel[]; onSave: (data: Partial<FuelLog>, file: File | null) => void; allFuelLogs: FuelLog[]; loads: Load[];
}
const FuelForm: React.FC<FuelFormProps> = ({ isOpen, onClose, log, vehicles, suppliers, personnel, onSave, allFuelLogs, loads }) => {
    const [formData, setFormData] = useState<any>({});
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { showToast } = useContext(AppContext);

    const toLocalISOString = (date: Date) => {
        const tzoffset = date.getTimezoneOffset() * 60000;
        return (new Date(date.getTime() - tzoffset)).toISOString().slice(0, 16);
    };

    useEffect(() => {
        if (isOpen) {
            if (log) setFormData({ ...log, date: log.date ? toLocalISOString(new Date(log.date)) : '' });
            else setFormData({ date: toLocalISOString(new Date()), currency: 'TRY', vatType: 'included', vatRate: '20', status: 'Taslak' });
            setSelectedFile(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
            setIsDragging(false);
        }
    }, [log, isOpen]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const lastLog = allFuelLogs.filter(l => l.vehicleId === formData.vehicleId && l.id !== log?.id).sort((a,b) => b.odometer - a.odometer)[0];
        
        if (lastLog && formData.odometer && Number(formData.odometer) <= lastLog.odometer) {
            if (!window.confirm(`Girdiğiniz KM (${formData.odometer}) son kayıttan (${lastLog.odometer}) daha düşük. Yine de devam etmek istiyor musunuz?`)) {
                return;
            }
        }
        
        const dataToSave = { ...formData };
        const numericFields: (keyof FuelLog)[] = ['pricePerLiter', 'liters', 'totalAmount', 'vatRate', 'odometer'];
    
        numericFields.forEach(field => {
            const value = dataToSave[field];
            if (value != null && typeof value === 'string') {
                const parsed = parseFloat(value);
                (dataToSave as any)[field] = isNaN(parsed) ? undefined : parsed;
            }
        });

        const pricePerLiter = dataToSave.pricePerLiter || 0;
        const liters = dataToSave.liters || 0;
        const vatRateValue = dataToSave.vatRate || 0;
        const vatType = dataToSave.vatType || 'included';
        let grandTotal = 0;

        if (vatType === 'included') {
            grandTotal = pricePerLiter * liters;
        } else {
            grandTotal = (pricePerLiter * liters) * (1 + vatRateValue / 100);
        }
        dataToSave.totalAmount = Math.round(grandTotal * 100) / 100;
        
        onSave(dataToSave, selectedFile);
    };

    const pricePerLiter = Number(formData.pricePerLiter) || 0;
    const liters = Number(formData.liters) || 0;
    const vatRateValue = Number(formData.vatRate) || 0;
    const vatType = formData.vatType || 'included';
    let subtotal = 0;
    let vatAmount = 0;
    let grandTotal = 0;

    if (vatType === 'included') {
        grandTotal = pricePerLiter * liters;
        subtotal = grandTotal / (1 + vatRateValue / 100);
        vatAmount = grandTotal - subtotal;
    } else { // 'excluded'
        subtotal = pricePerLiter * liters;
        vatAmount = subtotal * (vatRateValue / 100);
        grandTotal = subtotal + vatAmount;
    }

    const processFile = (file: File | undefined) => { if (file) { if (file.size > 5 * 1024 * 1024) { showToast('Dosya boyutu 5MB\'dan büyük olamaz.', 'error'); return; } setSelectedFile(file); setFormData(prev => ({ ...prev, fileName: file.name, fileType: file.type })); } };
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { processFile(e.target.files?.[0]); };
    const handleRemoveFile = () => { setSelectedFile(null); setFormData(prev => ({ ...prev, fileName: undefined, fileType: undefined, fileUrl: undefined })); if (fileInputRef.current) fileInputRef.current.value = ""; };
    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); };
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); processFile(e.dataTransfer.files?.[0]); };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={log ? "Yakıt Kaydını Düzenle" : "Yeni Yakıt Kaydı"} size="xl">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="Tarih" name="date" type="datetime-local" value={formData.date || ''} onChange={handleChange} required />
                    <Select label="Araç" name="vehicleId" value={formData.vehicleId || ''} onChange={handleChange} required>
                        <option value="">Seçiniz...</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}
                    </Select>
                    <Select label="Tedarikçi (İstasyon)" name="supplierId" value={formData.supplierId || ''} onChange={handleChange} required>
                        <option value="">Seçiniz...</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </Select>
                    <Select label="Şoför" name="driverId" value={formData.driverId || ''} onChange={handleChange}>
                        <option value="">(Opsiyonel)</option>{personnel.filter(p=>p.position === 'Şoför').map(d => <option key={d.id} value={d.id}>{d.name} {d.surname}</option>)}
                    </Select>
                     <Input label="KM Göstergesi" name="odometer" type="number" value={formData.odometer || ''} onChange={handleChange} required />
                    <Input label="Referans (Fiş No)" name="referenceNumber" value={formData.referenceNumber || ''} onChange={handleChange}/>
                    <Select label="İlgili Yük (Opsiyonel)" name="loadId" value={formData.loadId || ''} onChange={handleChange}><option value="">Seçiniz</option>{loads.filter(l => l.status !== 'Ödendi' && l.status !== 'İptal').map(l => <option key={l.id} value={l.id}>{l.loadNumber} - {l.destination}</option>)}</Select>
                    <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange}>
                        {FUEL_LOG_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </Select>
                </div>
                 
                <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-700/50 space-y-4 border dark:border-gray-700">
                    <h3 className="font-semibold text-lg text-gray-800 dark:text-gray-200">Finansal Detaylar</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input label="Litre Fiyatı*" name="pricePerLiter" type="text" inputMode="decimal" value={formData.pricePerLiter || ''} onChange={handleChange} />
                        <Input label="Alınan Litre*" name="liters" type="text" inputMode="decimal" value={formData.liters || ''} onChange={handleChange} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <Select label="Para Birimi" name="currency" value={formData.currency || 'TRY'} onChange={handleChange}><option value="TRY">TRY</option><option value="USD">USD</option><option value="EUR">EUR</option></Select>
                        <div></div> {/* Empty div for alignment */}
                        <Select label="KDV Tipi" name="vatType" value={formData.vatType || 'included'} onChange={handleChange}><option value="included">Dahil</option><option value="excluded">Hariç</option></Select>
                        <Input label="KDV Oranı (%)" name="vatRate" type="text" inputMode="decimal" value={formData.vatRate || ''} onChange={handleChange} />
                    </div>
                    <div className="space-y-2 pt-2 border-t dark:border-gray-600">
                        <div className="flex justify-between text-sm"><span className="text-gray-500 dark:text-gray-400">Ara Toplam:</span><span className="font-medium text-gray-700 dark:text-gray-300">{formatCurrency(subtotal, formData.currency || 'TRY')}</span></div>
                        <div className="flex justify-between text-sm"><span className="text-gray-500 dark:text-gray-400">KDV Tutarı:</span><span className="font-medium text-gray-700 dark:text-gray-300">{formatCurrency(vatAmount, formData.currency || 'TRY')}</span></div>
                        <div className="flex justify-between text-lg font-bold text-gray-900 dark:text-white"><span>Genel Toplam:</span><span>{formatCurrency(grandTotal, formData.currency || 'TRY')}</span></div>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-900 dark:text-gray-200 mb-1">Fiş Eki (Opsiyonel)</label>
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

                <div className="flex justify-end space-x-2 pt-4 border-t dark:border-gray-700">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

interface FuelDetailsModalProps {
    isOpen: boolean; onClose: () => void; log: FuelLog | null; vehicles: Vehicle[]; suppliers: Supplier[];
}
const FuelDetailsModal: React.FC<FuelDetailsModalProps> = ({ isOpen, onClose, log, vehicles, suppliers }) => {
    if (!log) return null;
    const vehicle = vehicles.find(v => v.id === log.vehicleId);
    const supplier = suppliers.find(s => s.id === log.supplierId);
    const DetailItem: React.FC<{label: string, value?: string | number | React.ReactNode}> = ({label, value}) => (
        <div><p className="text-xs text-gray-500 uppercase font-semibold">{label}</p><p className="font-medium">{value || '-'}</p></div>
    );
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Yakıt Kaydı Detayı: ${vehicle?.plate}`} size="xl">
            <div className="space-y-4">
                <Card><CardBody className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <DetailItem label="Tarih" value={new Date(log.date).toLocaleString('tr-TR')} />
                    <DetailItem label="Araç" value={vehicle?.plate} />
                    <DetailItem label="Tedarikçi" value={supplier?.name} />
                    <DetailItem label="Durum" value={<Badge className={FUEL_LOG_STATUS_COLORS[log.status]}>{log.status}</Badge>} />
                </CardBody></Card>
                <Card><CardBody className="grid grid-cols-2 md:grid-cols-4 gap-4">
                     <DetailItem label="Toplam Tutar" value={formatCurrency(log.totalAmount, log.currency)} />
                     <DetailItem label="Litre Fiyatı" value={formatCurrency(log.pricePerLiter, log.currency)} />
                     <DetailItem label="Alınan Litre" value={`${log.liters} L`} />
                     <DetailItem label="KM Göstergesi" value={log.odometer.toLocaleString('tr-TR')} />
                </CardBody></Card>
                {log.fileUrl && (
                    <Card>
                        <CardHeader><CardTitle>Ekli Fiş</CardTitle></CardHeader>
                        <CardBody>
                            <div className="flex items-center justify-between">
                                <p className="font-medium text-sm flex items-center gap-2"><FileTextIcon className="h-5 w-5 text-gray-500" />{log.fileName}</p>
                                <Button onClick={() => window.open(log.fileUrl, '_blank')}><DownloadIcon className="h-4 w-4 mr-2"/>Görüntüle/İndir</Button>
                            </div>
                        </CardBody>
                    </Card>
                )}
                 <div className="flex justify-end pt-4"><Button onClick={onClose}>Kapat</Button></div>
            </div>
        </Modal>
    );
};

export default FuelPage;