import React, { useState, useContext, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Load, Customer, Personnel, Vehicle, Shipper, Settings, Expense, FuelLog } from '../types';
import { AppContext } from '../contexts/AppContext';
import { CurrencyContext } from '../contexts/CurrencyContext';
import { CITIES, LOAD_STATUSES, STATUS_COLORS } from '../constants';
import { defaultLoads, defaultPersonnel, defaultShippers } from '../demoData';
import { formatCurrency } from '../utils/currency';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody, CardHeader, CardTitle, CardFooter } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Textarea from '../components/ui/Textarea';
import { PlusIcon, EditIcon, FastForwardIcon, CheckSquareIcon, SearchIcon, FilterIcon, EyeIcon, AlertTriangleIcon, UploadCloudIcon, XIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon, TruckIcon, MapPinIcon, DollarSignIcon, UserIcon, FileTextIcon } from '../components/icons';
import FinancialSummary from '../components/FinancialSummary';
import AddLoadWizard from '../components/loads/AddLoadWizard';
import Popover from '../components/ui/Popover';
import Switch from '../components/ui/Switch';

// FIX: Moved formatDateTime to be defined before it is used to prevent hoisting-related errors.
const formatDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    try {
        const date = new Date(isoString);
        return date.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
    } catch {
        return 'Geçersiz Tarih';
    }
};

const generateShipperConfirmationPdfHtml = (load: Load, shipper: Shipper, ourCompany: Settings | null): string => {
    const formatDate = (isoString?: string) => {
        if (!isoString) return '-';
        return new Date(isoString).toLocaleString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const rulesHtml = (ourCompany?.shipperConfirmationRules || '')
        .split('\n')
        .filter(line => line.trim() !== '')
        .map(line => `<li>${line.trim()}</li>`)
        .join('');

    return `
        <!DOCTYPE html>
        <html lang="tr">
        <head>
            <meta charset="UTF-8">
            <title>Yük Teyit Formu - ${load.loadNumber}</title>
            <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body class="font-sans p-8 bg-white">
            <div class="container mx-auto max-w-4xl">
                <header class="flex justify-between items-start mb-8 pb-4 border-b">
                    <div>
                        ${ourCompany?.companyLogo && ourCompany.companyLogo.startsWith('data:image')
                            ? `<img src="${ourCompany.companyLogo}" alt="Logo" style="max-height: 88px;">`
                            : `<div class="text-5xl">${ourCompany?.companyLogo || '🚚'}</div>`
                        }
                        <h1 class="text-2xl font-bold mt-2">${ourCompany?.companyName || 'TMS Lojistik A.Ş.'}</h1>
                    </div>
                    <div class="text-right">
                        <h2 class="text-3xl font-bold text-gray-700">YÜK TEYİT FORMU</h2>
                        <p class="text-gray-600"><strong>Yük No:</strong> ${load.loadNumber}</p>
                        <p class="text-gray-600"><strong>Tarih:</strong> ${new Date().toLocaleDateString('tr-TR')}</p>
                    </div>
                </header>

                <section class="grid grid-cols-2 gap-8 mb-8">
                    <div>
                        <h3 class="font-bold text-lg mb-2 border-b pb-1">Taşıtan Firma</h3>
                        <p><strong>Firma:</strong> ${ourCompany?.companyName}</p>
                        <p><strong>VKN:</strong> ${ourCompany?.companyVKN}</p>
                        <p><strong>Telefon:</strong> ${ourCompany?.companyPhone}</p>
                        <p><strong>E-posta:</strong> ${ourCompany?.companyEmail}</p>
                    </div>
                    <div>
                        <h3 class="font-bold text-lg mb-2 border-b pb-1">Taşıyıcı Firma</h3>
                        <p><strong>Firma:</strong> ${shipper.name}</p>
                        <p><strong>VKN:</strong> ${shipper.vkn}</p>
                        <p><strong>Telefon:</strong> ${shipper.phone}</p>
                        <p><strong>E-posta:</strong> ${shipper.email}</p>
                        <p><strong>Adres:</strong> ${shipper.address}</p>
                    </div>
                </section>

                <section class="mb-8">
                    <h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Yük Detayları</h3>
                    <table class="w-full text-left">
                        <tbody>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Yükleme Yeri:</td><td class="py-2">${load.origin} - ${load.originPoint || ''}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Yükleme Tarihi:</td><td class="py-2">${formatDate(load.originDate)}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Boşaltma Yeri:</td><td class="py-2">${load.destination} - ${load.destinationPoint || ''}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Boşaltma Tarihi:</td><td class="py-2">${formatDate(load.destinationDate)}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Mal Cinsi:</td><td class="py-2">${load.cargoType || '-'}</td></tr>
                             <tr class="border-b"><td class="py-2 pr-4 font-semibold">Ağırlık:</td><td class="py-2">${load.weight ? `${load.weight} kg` : '-'}</td></tr>
                        </tbody>
                    </table>
                </section>
                
                <section class="mb-8">
                     <h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Navlun Bilgileri</h3>
                     <div class="text-3xl font-bold text-center p-6 border-2 border-gray-800 rounded-lg bg-gray-50">
                        ${formatCurrency(load.subcontractedPrice || 0, load.subcontractedCurrency || 'TRY')} + KDV
                     </div>
                </section>

                <section class="mb-8">
                    <h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Yükleme ve Taşıma Kuralları</h3>
                    <ul class="list-disc list-inside text-sm space-y-1 p-2">
                        ${rulesHtml || '<li>Kural tanımlanmamış.</li>'}
                    </ul>
                </section>
                
                <footer class="mt-16 pt-8 border-t grid grid-cols-2 gap-16 text-center">
                    <div>
                        <p class="font-bold">${ourCompany?.companyName}</p>
                        <div class="mt-16 border-t border-gray-400">Kaşe / İmza</div>
                    </div>
                     <div>
                        <p class="font-bold">${shipper.name}</p>
                        <div class="mt-16 border-t border-gray-400">Kaşe / İmza</div>
                    </div>
                </footer>
            </div>
        </body>
        </html>
    `;
};


const generateDriverConfirmationPdfHtml = (load: Load, driver: Personnel, vehicle: Vehicle, trailer: Vehicle | undefined, ourCompany: Settings | null): string => {
    const formatDate = (isoString?: string) => {
        if (!isoString) return '-';
        return new Date(isoString).toLocaleString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    return `
        <!DOCTYPE html>
        <html lang="tr">
        <head>
            <meta charset="UTF-8">
            <title>Yük Talimat Formu - ${load.loadNumber}</title>
            <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body class="font-sans p-8 bg-white">
            <div class="container mx-auto max-w-4xl">
                <header class="flex justify-between items-start mb-8 pb-4 border-b">
                    <div>
                        ${ourCompany?.companyLogo && ourCompany.companyLogo.startsWith('data:image')
                            ? `<img src="${ourCompany.companyLogo}" alt="Logo" style="max-height: 88px;">`
                            : `<div class="text-5xl">${ourCompany?.companyLogo || '🚚'}</div>`
                        }
                    </div>
                    <div class="text-right">
                        <h2 class="text-3xl font-bold text-gray-700">YÜK TALİMAT FORMU</h2>
                        <p class="text-gray-600"><strong>Yük No:</strong> ${load.loadNumber}</p>
                        <p class="text-gray-600"><strong>Tarih:</strong> ${new Date().toLocaleDateString('tr-TR')}</p>
                    </div>
                </header>
                
                <section class="mb-8">
                    <h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Personel ve Araç Bilgileri</h3>
                    <div class="grid grid-cols-2 gap-4">
                        <p><strong>Şoför:</strong> ${driver.name} ${driver.surname}</p>
                        <p><strong>Telefon:</strong> ${driver.phone}</p>
                        <p><strong>Araç:</strong> ${vehicle.plate}</p>
                        <p><strong>Dorse:</strong> ${trailer?.plate || 'Yok'}</p>
                    </div>
                </section>

                <section class="mb-8">
                    <h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Yük Detayları</h3>
                    <table class="w-full text-left">
                        <tbody>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Referans No:</td><td class="py-2">${load.referenceNumber || '-'}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Yükleme Yeri:</td><td class="py-2"><strong>${load.origin}</strong> - ${load.originPoint || ''}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Yükleme Zamanı:</td><td class="py-2">${formatDate(load.originDate)}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Boşaltma Yeri:</td><td class="py-2"><strong>${load.destination}</strong> - ${load.destinationPoint || ''}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Boşaltma Zamanı:</td><td class="py-2">${formatDate(load.destinationDate)}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Mal Cinsi:</td><td class="py-2">${load.cargoType || '-'}</td></tr>
                            <tr class="border-b"><td class="py-2 pr-4 font-semibold">Ağırlık / Boyut:</td><td class="py-2">${load.weight ? `${load.weight} kg` : ''} ${load.dimensions ? `(${load.dimensions})` : ''}</td></tr>
                        </tbody>
                    </table>
                </section>

                <section>
                    <h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Özel Talimatlar ve Notlar</h3>
                    <p class="p-4 border rounded-lg min-h-[150px] whitespace-pre-wrap">${load.specialInstructions || 'Özel talimat bulunmamaktadır.'}</p>
                </section>
                
                 <footer class="mt-16 pt-8 text-center text-sm text-gray-500">
                    <p>İyi yolculuklar dileriz.</p>
                    <p class="font-bold mt-2">${ourCompany?.companyName}</p>
                </footer>
            </div>
        </body>
        </html>
    `;
};


const generateLoadDetailsPdfHtml = (load: Load, customer: Customer | undefined, driver: Personnel | undefined, vehicle: Vehicle | undefined, trailer: Vehicle | undefined, ourCompany: Settings | null, relatedExpenses: any[], totalExpenses: number, profit: number): string => {
    const expensesHtml = relatedExpenses.map(item => `
        <tr>
            <td>${new Date((item as any).date).toLocaleDateString('tr-TR')}</td>
            <td>${(item as any).description}</td>
            <td>${formatCurrency((item as any).amount || (item as any).totalAmount, (item as any).currency)}</td>
        </tr>
    `).join('');

    return `
        <!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Yük Detay Raporu - ${load.loadNumber}</title><script src="https://cdn.tailwindcss.com"></script></head>
        <body class="font-sans p-8 bg-white"><div class="container mx-auto max-w-4xl">
            <header class="flex justify-between items-start mb-8 pb-4 border-b">
                <div>
                    ${ourCompany?.companyLogo && ourCompany.companyLogo.startsWith('data:image') ? `<img src="${ourCompany.companyLogo}" alt="Logo" style="max-height: 80px;">` : `<div class="text-5xl">${ourCompany?.companyLogo || '🚚'}</div>`}
                </div>
                <div class="text-right">
                    <h2 class="text-2xl font-bold text-gray-700">YÜK DETAY RAPORU</h2>
                    <p class="text-gray-600"><strong>Yük No:</strong> ${load.loadNumber}</p>
                    <p class="text-gray-600"><strong>Müşteri:</strong> ${customer?.name || '-'}</p>
                </div>
            </header>
            <section class="grid grid-cols-2 gap-8 mb-8">
                <div><h3 class="font-bold text-lg mb-2 border-b pb-1">Güzergah</h3>
                    <p><strong>Kalkış:</strong> ${load.origin} (${formatDateTime(load.originDate)})</p>
                    <p><strong>Varış:</strong> ${load.destination} (${formatDateTime(load.destinationDate)})</p>
                </div>
                <div><h3 class="font-bold text-lg mb-2 border-b pb-1">Atamalar</h3>
                    <p><strong>Şoför:</strong> ${driver ? `${driver.name} ${driver.surname}` : '-'}</p>
                    <p><strong>Araç:</strong> ${vehicle?.plate || '-'}</p>
                    <p><strong>Dorse:</strong> ${trailer?.plate || '-'}</p>
                </div>
            </section>
            <section class="mb-8"><h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">Finansal Özet</h3>
                <table class="w-full text-left"><tbody>
                    <tr class="border-b"><td class="py-2 pr-4 font-semibold">Navlun Bedeli:</td><td class="py-2">${formatCurrency(load.price, load.currency)}</td></tr>
                    <tr class="border-b"><td class="py-2 pr-4 font-semibold">İlişkili Masraflar:</td><td class="py-2">${formatCurrency(totalExpenses, 'TRY')}</td></tr>
                    <tr class="border-b font-bold"><td class="py-2 pr-4 font-semibold">Net Kâr/Zarar:</td><td class="py-2 ${profit >= 0 ? 'text-green-600' : 'text-red-600'}">${formatCurrency(profit, 'TRY')}</td></tr>
                </tbody></table>
            </section>
            <section><h3 class="font-bold text-xl mb-4 bg-gray-100 p-2 rounded">İlişkili Masraflar</h3>
                ${expensesHtml ? `<table class="w-full text-left"><thead><tr><th>Tarih</th><th>Açıklama</th><th>Tutar</th></tr></thead><tbody>${expensesHtml}</tbody></table>` : '<p>İlişkili masraf bulunamadı.</p>'}
            </section>
        </div></body></html>`;
};

const PAGE_SIZE = 25;

type SortableKeys = 'loadNumber' | 'originDate' | 'destination' | 'destinationDate' | 'customerId' | 'price' | 'status';

const LoadsPage: React.FC = () => {
    const { data: loads, create, update } = useLocalStorage<Load>('loads', defaultLoads);
    const { data: customers } = useLocalStorage<Customer>('customers');
    const { data: personnel } = useLocalStorage<Personnel>('personnel', defaultPersonnel);
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { data: shippers } = useLocalStorage<Shipper>('shippers', defaultShippers);
    const { data: expenses } = useLocalStorage<Expense>('expenses');
    const { data: fuelLogs } = useLocalStorage<FuelLog>('fuelLogs');
    
    const { showToast, settings } = useContext(AppContext);

    // --- State Management ---
    const [view, setView] = useState<'list' | 'wizard'>('list');
    const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
    const [selectedLoad, setSelectedLoad] = useState<Load | null>(null);
    
    // State for filtering and searching
    const [activeTab, setActiveTab] = useState<'active' | 'completed' | 'cancelled'>('active');
    const [searchTerm, setSearchTerm] = useState('');
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [filters, setFilters] = useState({
        origin: '',
        destination: '',
        driverId: '',
        vehicleId: '',
        trailerId: '',
        status: '',
        minPrice: '',
        maxPrice: '',
        loadNumber: '',
        referenceNumber: '',
        subcontractedToShipperId: '',
        customerId: '',
        startDate: '',
        endDate: '',
    });
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' }>({ key: 'originDate', direction: 'descending' });
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);


    // --- Data Filtering Logic ---
    const { activeLoads, completedLoads, cancelledLoads } = useMemo(() => {
        const activeStatuses = ['Bekliyor', 'Yükleniyor', 'Yolda'];
        const completedStatuses = ['Teslim Edildi', 'Faturalandı', 'Ödendi'];
        const cancelledStatuses = ['İptal/Silinmiş', 'İptal'];
        
        const active: Load[] = [];
        const completed: Load[] = [];
        const cancelled: Load[] = [];

        loads.forEach(load => {
            if (activeStatuses.includes(load.status)) {
                active.push(load);
            } else if (completedStatuses.includes(load.status)) {
                completed.push(load);
            } else if (cancelledStatuses.includes(load.status)) {
                cancelled.push(load);
            }
        });
        return { activeLoads: active, completedLoads: completed, cancelledLoads: cancelled };
    }, [loads]);


    const { displayedLoads, totalLoads } = useMemo(() => {
        let data: Load[];

        switch(activeTab) {
            case 'active':
                data = activeLoads;
                break;
            case 'completed':
                data = completedLoads;
                break;
            case 'cancelled':
                data = cancelledLoads;
                break;
            default:
                data = [];
        }


        // Search logic
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            data = data.filter(load => 
                load.loadNumber.toLowerCase().includes(lowerSearch) ||
                (customers.find(c => c.id === load.customerId)?.name || '').toLowerCase().includes(lowerSearch)
            );
        }

        // Filter logic
        data = data.filter(l => {
            if (filters.loadNumber && !l.loadNumber.toLowerCase().includes(filters.loadNumber.toLowerCase())) return false;
            if (filters.referenceNumber && !(l.referenceNumber || '').toLowerCase().includes(filters.referenceNumber.toLowerCase())) return false;
            if (filters.customerId && l.customerId !== filters.customerId) return false;
            if (filters.subcontractedToShipperId && l.subcontractedToShipperId !== filters.subcontractedToShipperId) return false;
            if (filters.startDate && l.originDate) {
                try { if (new Date(l.originDate) < new Date(filters.startDate)) return false; } catch (e) { /* ignore invalid dates */ }
            }
            if (filters.endDate && l.originDate) {
                try {
                    const endDate = new Date(filters.endDate);
                    endDate.setHours(23, 59, 59, 999);
                    if (new Date(l.originDate) > endDate) return false;
                } catch (e) { /* ignore invalid dates */ }
            }
            if (filters.origin && l.origin !== filters.origin) return false;
            if (filters.destination && l.destination !== filters.destination) return false;
            if (filters.driverId && l.driverId !== filters.driverId) return false;
            if (filters.vehicleId && l.vehicleId !== filters.vehicleId) return false;
            if (filters.trailerId && l.trailerId !== filters.trailerId) return false;
            if (filters.status && l.status !== filters.status) return false;
            if (filters.minPrice && l.price < Number(filters.minPrice)) return false;
            if (filters.maxPrice && l.price > Number(filters.maxPrice)) return false;
            return true;
        });

        // Sorting logic
        if (sortConfig !== null) {
            data.sort((a, b) => {
                let aValue: any;
                let bValue: any;
    
                if (sortConfig.key === 'customerId') {
                    aValue = customers.find(c => c.id === a.customerId)?.name || '';
                    bValue = customers.find(c => c.id === b.customerId)?.name || '';
                } else if (sortConfig.key === 'destination') { // For 'Güzergah'
                    aValue = `${a.origin} → ${a.destination}`;
                    bValue = `${b.origin} → ${b.destination}`;
                } else {
                    aValue = a[sortConfig.key];
                    bValue = b[sortConfig.key];
                }
    
                if (aValue === null || aValue === undefined) aValue = '';
                if (bValue === null || bValue === undefined) bValue = '';
    
                if (typeof aValue === 'string' && typeof bValue === 'string') {
                    const comparison = aValue.localeCompare(bValue, 'tr', { numeric: true });
                    return sortConfig.direction === 'ascending' ? comparison : -comparison;
                } else {
                    if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                    // FIX: Corrected invalid comma operator expression which caused compilation errors.
                    if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        
        return {
            displayedLoads: data.slice(0, visibleCount),
            totalLoads: data.length
        };

    }, [activeTab, activeLoads, completedLoads, cancelledLoads, searchTerm, filters, customers, sortConfig, visibleCount]);
    
    // --- Handlers ---
    const handleAddNew = () => {
        setSelectedLoad(null);
        setIsSelectionModalOpen(true);
    };

    const handleEdit = (load: Load) => {
        setSelectedLoad(load);
        setIsQuickAddModalOpen(true);
    };

    const handleViewDetails = (load: Load) => {
        setSelectedLoad(load);
        setIsDetailsModalOpen(true);
    };

    const handleSave = (data: any) => {
        if (selectedLoad) {
            update(selectedLoad.id, data);
            showToast('Yük güncellendi.', 'success');
        } else {
            create(data);
            showToast('Yük oluşturuldu.', 'success');
        }
        closeAllModalsAndWizards();
    };
    
    const closeAllModalsAndWizards = () => {
        setIsSelectionModalOpen(false);
        setIsQuickAddModalOpen(false);
        setIsDetailsModalOpen(false);
        setSelectedLoad(null);
        setView('list');
    };

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const clearFilters = () => {
        setFilters({ origin: '', destination: '', driverId: '', vehicleId: '', trailerId: '', status: '', minPrice: '', maxPrice: '', loadNumber: '', referenceNumber: '', subcontractedToShipperId: '', customerId: '', startDate: '', endDate: '' });
    };
    
    const requestSort = (key: SortableKeys) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const SortableTh: React.FC<{ children: React.ReactNode, sortKey: SortableKeys }> = ({ children, sortKey }) => {
        const isSorted = sortConfig?.key === sortKey;
        const direction = sortConfig?.direction;
        return (
            <Th>
                <button onClick={() => requestSort(sortKey)} className="flex items-center gap-2 group w-full text-left">
                    {children}
                    <span className="opacity-50 group-hover:opacity-100">
                        {isSorted ? (direction === 'ascending' ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />) : <ChevronsUpDownIcon className="h-4 w-4" />}
                    </span>
                </button>
            </Th>
        );
    };
    
     const handleExportPDF = () => {
        const logoHtml = settings?.companyLogo && settings.companyLogo.startsWith('data:image')
            ? `<img src="${settings.companyLogo}" alt="Logo" style="max-height: 70px; width: auto;">`
            : `<div style="font-size: 48px;">${settings?.companyLogo || '🚚'}</div>`;
    
        const tableRows = displayedLoads.map(load => {
            const customer = customers.find(c => c.id === load.customerId);
            return `
                <tr>
                    <td>${load.loadNumber}</td>
                    <td>${formatDateTime(load.originDate)}</td>
                    <td>${load.origin} → ${load.destination}</td>
                    <td>${customer?.name || 'N/A'}</td>
                    <td>${formatCurrency(Number(load.price), load.currency)}</td>
                    <td>${load.status}</td>
                </tr>
            `;
        }).join('');
    
        const htmlContent = `
            <!DOCTYPE html>
            <html lang="tr">
            <head>
                <title>Yük Listesi Raporu</title>
                <meta charset="UTF-8">
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
                    body { font-family: 'Inter', sans-serif; color: #1f2937; }
                    table { width: 100%; border-collapse: collapse; font-size: 10px; }
                    th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; word-break: break-word; }
                    th { background-color: #f9fafb; font-weight: 600; }
                    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #d1d5db; padding-bottom: 1rem; margin-bottom: 2rem; }
                    .header-info { text-align: right; }
                    .header-info h1 { font-size: 24px; font-weight: 700; margin: 0; }
                    .header-info p { font-size: 12px; margin: 4px 0 0; color: #4b5563; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div>${logoHtml}</div>
                    <div class="header-info">
                        <h1>Yük Raporu</h1>
                        <p>${settings?.companyName || ''}</p>
                        <p>Tarih: ${new Date().toLocaleDateString('tr-TR')}</p>
                    </div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Yük ID</th><th>Alış Tarihi</th><th>Güzergah</th><th>Müşteri</th><th>Tutar</th><th>Durum</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRows}
                    </tbody>
                </table>
            </body>
            </html>
        `;
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(htmlContent);
            win.document.close();
            setTimeout(() => win.print(), 500);
        }
    };
    
    const handleExportExcel = () => {
        const headers = ['Yük ID', 'Alış Tarihi', 'Kalkış', 'Varış', 'Müşteri', 'Tutar', 'Para Birimi', 'Durum', 'Referans No'];
        const csvRows = [headers.join(',')];
    
        displayedLoads.forEach(load => {
            const customer = customers.find(c => c.id === load.customerId);
            const row = [
                `"${load.loadNumber || ''}"`,
                `"${formatDateTime(load.originDate) || ''}"`,
                `"${load.origin || ''}"`,
                `"${load.destination || ''}"`,
                `"${customer?.name || 'N/A'}"`,
                load.price,
                load.currency,
                `"${load.status || ''}"`,
                `"${load.referenceNumber || ''}"`,
            ];
            csvRows.push(row.join(','));
        });
    
        const csvString = csvRows.join('\n');
        const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'yuk_listesi.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // --- Render Logic ---
    if (view === 'wizard') {
        return (
            <AddLoadWizard 
                onSave={handleSave}
                onBackToList={() => setView('list')}
                customers={customers}
                personnel={personnel}
                vehicles={vehicles}
            />
        );
    }
    
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Yük Yönetimi</h1>
                <Button onClick={handleAddNew}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Yük Ekle
                </Button>
            </div>

            <Card>
                <CardBody className="!p-0">
                    <div className="p-4">
                        <div className="flex justify-between items-center">
                            <div className="relative w-full max-w-sm">
                                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                                <Input placeholder="Yük ID veya müşteri ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                            </div>
                             <div className="flex items-center gap-2">
                                <Button variant="secondary" onClick={() => setIsFilterPanelOpen(true)}>
                                    <FilterIcon className="h-4 w-4 mr-2" />
                                    Filtrele
                                </Button>
                                <Popover trigger={
                                    <Button variant="secondary">
                                        <UploadCloudIcon className="h-4 w-4 mr-2" />
                                        Dışa Aktar
                                    </Button>
                                }>
                                    <div className="p-1">
                                        <button onClick={handleExportPDF} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">PDF olarak Aktar</button>
                                        <button onClick={handleExportExcel} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Excel olarak Aktar</button>
                                    </div>
                                </Popover>
                            </div>
                        </div>
                    </div>

                    <div className="border-b border-gray-200 dark:border-gray-700">
                        <nav className="-mb-px flex space-x-8 px-4">
                            <button onClick={() => setActiveTab('active')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'active' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Aktif Yükler ({activeLoads.length})</button>
                            <button onClick={() => setActiveTab('completed')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'completed' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Tamamlanmış Yükler ({completedLoads.length})</button>
                            <button onClick={() => setActiveTab('cancelled')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'cancelled' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>İptal/Silinmiş ({cancelledLoads.length})</button>
                        </nav>
                    </div>

                    <Table>
                        <Thead>
                            <Tr>
                                <SortableTh sortKey="loadNumber">Yük ID</SortableTh>
                                <SortableTh sortKey="originDate">Alış Tarihi</SortableTh>
                                <SortableTh sortKey="destination">Güzergah</SortableTh>
                                <SortableTh sortKey="destinationDate">Teslim Tarihi</SortableTh>
                                <SortableTh sortKey="customerId">Müşteri</SortableTh>
                                <SortableTh sortKey="price">Tutar</SortableTh>
                                <SortableTh sortKey="status">Durum</SortableTh>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {displayedLoads.map(load => {
                                const customer = customers.find(c => c.id === load.customerId);
                                return (
                                <Tr key={load.id}>
                                    <Td>{load.loadNumber}</Td>
                                    <Td>{formatDateTime(load.originDate)}</Td>
                                    <Td>{`${load.origin} → ${load.destination}`}</Td>
                                    <Td>{formatDateTime(load.destinationDate)}</Td>
                                    <Td>{customer?.name || 'N/A'}</Td>
                                    <Td>{formatCurrency(Number(load.price), load.currency)}</Td>
                                    <Td><Badge className={STATUS_COLORS[load.status] || 'bg-gray-100 text-gray-800'}>{load.status}</Badge></Td>
                                    <Td>
                                        <div className="flex space-x-1">
                                            <Button size="icon" variant="ghost" onClick={() => handleViewDetails(load)} title="Görüntüle"><EyeIcon className="h-4 w-4" /></Button>
                                            <Button size="icon" variant="ghost" onClick={() => handleEdit(load)} title="Düzenle"><EditIcon className="h-4 w-4" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            )})}
                        </Tbody>
                    </Table>
                </CardBody>
                {displayedLoads.length < totalLoads && (
                    <CardFooter className="text-center">
                        <Button variant="secondary" onClick={() => setVisibleCount(prev => prev + totalLoads)}>
                            Daha Fazla Yükle ({displayedLoads.length} / {totalLoads})
                        </Button>
                    </CardFooter>
                )}
            </Card>

            <Modal isOpen={isSelectionModalOpen} onClose={closeAllModalsAndWizards} title="Yeni Yük Ekleme Yöntemi">
                <div className="text-center">
                    <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">Nasıl bir yük girişi yapmak istersiniz?</p>
                    <div className="flex flex-col sm:flex-row justify-center items-center gap-6">
                        <button onClick={() => { setIsSelectionModalOpen(false); setIsQuickAddModalOpen(true); }} className="flex flex-col items-center justify-center p-8 rounded-lg border-2 border-transparent hover:border-primary-500 bg-gray-100 dark:bg-gray-700 hover:bg-white dark:hover:bg-gray-800 transition-all duration-300 w-48 h-48 shadow-sm hover:shadow-lg">
                            <FastForwardIcon className="w-12 h-12 mb-4 text-primary-500"/>
                            <span className="text-xl font-semibold text-gray-800 dark:text-gray-200">Hızlı Yük Ekle</span>
                        </button>
                        <button onClick={() => { setIsSelectionModalOpen(false); setView('wizard'); }} className="flex flex-col items-center justify-center p-8 rounded-lg border-2 border-transparent hover:border-primary-500 bg-gray-100 dark:bg-gray-700 hover:bg-white dark:hover:bg-gray-800 transition-all duration-300 w-48 h-48 shadow-sm hover:shadow-lg">
                             <CheckSquareIcon className="w-12 h-12 mb-4 text-primary-500"/>
                            <span className="text-xl font-semibold text-gray-800 dark:text-gray-200">Detaylı Yük Ekle</span>
                        </button>
                    </div>
                </div>
            </Modal>
            
            <LoadForm isOpen={isQuickAddModalOpen} onClose={closeAllModalsAndWizards} load={selectedLoad} customers={customers} personnel={personnel} vehicles={vehicles} shippers={shippers} settings={settings} onSave={handleSave} />
            
            <LoadDetailsModal isOpen={isDetailsModalOpen} onClose={closeAllModalsAndWizards} load={selectedLoad} customers={customers} personnel={personnel} vehicles={vehicles} shippers={shippers} settings={settings} expenses={expenses} fuelLogs={fuelLogs} />

            {isFilterPanelOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setIsFilterPanelOpen(false)}>
                    <div className="absolute right-0 top-0 h-full w-full max-w-sm bg-white dark:bg-gray-800 shadow-xl flex flex-col" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center p-4 border-b dark:border-gray-700">
                            <h3 className="text-xl font-semibold">Detaylı Filtre</h3>
                            <Button variant="ghost" size="icon" onClick={() => setIsFilterPanelOpen(false)}>
                                <XIcon className="h-5 w-5" />
                            </Button>
                        </div>
                        <div className="p-6 space-y-4 overflow-y-auto flex-grow">
                            <Input label="Yük Numarası" name="loadNumber" value={filters.loadNumber} onChange={handleFilterChange} />
                            <Input label="Referans Numarası" name="referenceNumber" value={filters.referenceNumber} onChange={handleFilterChange} />
                            <Select label="Müşteri" name="customerId" value={filters.customerId} onChange={handleFilterChange}><option value="">Tümü</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
                            <Select label="Nakliyeci" name="subcontractedToShipperId" value={filters.subcontractedToShipperId} onChange={handleFilterChange}><option value="">Tümü</option>{shippers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
                            <div className="grid grid-cols-2 gap-4">
                                <Input label="Başlangıç Tarihi" name="startDate" type="date" value={filters.startDate} onChange={handleFilterChange} />
                                <Input label="Bitiş Tarihi" name="endDate" type="date" value={filters.endDate} onChange={handleFilterChange} />
                            </div>
                            <Select label="Kalkış Şehri" name="origin" value={filters.origin} onChange={handleFilterChange}><option value="">Tümü</option>{CITIES.map(c => <option key={c} value={c}>{c}</option>)}</Select>
                            <Select label="Varış Şehri" name="destination" value={filters.destination} onChange={handleFilterChange}><option value="">Tümü</option>{CITIES.map(c => <option key={c} value={c}>{c}</option>)}</Select>
                            <Select label="Şoför" name="driverId" value={filters.driverId} onChange={handleFilterChange}><option value="">Tümü</option>{personnel.filter(p=>p.position==='Şoför').map(d => <option key={d.id} value={d.id}>{d.name} {d.surname}</option>)}</Select>
                            <Select label="Araç" name="vehicleId" value={filters.vehicleId} onChange={handleFilterChange}><option value="">Tümü</option>{vehicles.filter(v=>v.type !== 'Dorse').map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}</Select>
                            <Select label="Dorse" name="trailerId" value={filters.trailerId} onChange={handleFilterChange}><option value="">Tümü</option>{vehicles.filter(v=>v.type === 'Dorse').map(t => <option key={t.id} value={t.id}>{t.plate}</option>)}</Select>
                            <Select label="Durum" name="status" value={filters.status} onChange={handleFilterChange}><option value="">Tümü</option>{LOAD_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}</Select>
                            <div className="grid grid-cols-2 gap-4">
                                <Input label="Min. Fiyat (₺)" name="minPrice" type="number" value={filters.minPrice} onChange={handleFilterChange} placeholder="Örn: 1000" />
                                <Input label="Maks. Fiyat (₺)" name="maxPrice" type="number" value={filters.maxPrice} onChange={handleFilterChange} placeholder="Örn: 5000" />
                            </div>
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

interface LoadFormProps {
    isOpen: boolean;
    onClose: () => void;
    load: Load | null;
    customers: Customer[];
    personnel: Personnel[];
    vehicles: Vehicle[];
    shippers: Shipper[];
    settings: Settings | null;
    onSave: (data: any) => void;
}

const LoadForm: React.FC<LoadFormProps> = ({ isOpen, onClose, load, customers, personnel, vehicles, shippers, settings, onSave }) => {
    const [formData, setFormData] = useState<any>({});
    const [errors, setErrors] = useState<any>({});
    const { showToast } = useContext(AppContext);
    const [isSubcontracted, setIsSubcontracted] = useState(false);
    
    const availableDrivers = personnel.filter(p => p.position === 'Şoför');
    const availableVehicles = vehicles.filter(v => v.type !== 'Dorse');
    const availableTrailers = vehicles.filter(v => v.type === 'Dorse');

    React.useEffect(() => {
        if (isOpen) {
            if (load) {
                setFormData({
                    ...load,
                    originDate: load.originDate ? load.originDate.substring(0, 16) : undefined,
                    destinationDate: load.destinationDate ? load.destinationDate.substring(0, 16) : undefined,
                });
                setIsSubcontracted(!!load.subcontractedToShipperId);
            } else {
                const now = new Date();
                const timezoneOffset = now.getTimezoneOffset() * 60000;
                const localISOTime = new Date(now.getTime() - timezoneOffset).toISOString().slice(0, 16);

                setFormData({
                    loadNumber: 'YK-' + Date.now().toString(36).toUpperCase(),
                    status: 'Bekliyor',
                    currency: 'TRY',
                    vatType: 'included',
                    vatRate: '20',
                    originDate: localISOTime,
                    isRoundTrip: false,
                });
                setIsSubcontracted(false);
            }
            setErrors({});
        }
    }, [load, isOpen]);
    
    const validate = () => {
        const newErrors: any = {};
        if (!formData.customerId) newErrors.customerId = 'Müşteri seçimi zorunludur.';
        if (!formData.origin) newErrors.origin = 'Kalkış şehri zorunludur.';
        if (!formData.destination) newErrors.destination = 'Varış şehri zorunludur.';
        if (!isSubcontracted) {
             if (!formData.vehicleId) newErrors.vehicleId = 'Araç seçimi zorunludur.';
        }
        if (!formData.price || Number(formData.price) <= 0) newErrors.price = 'Navlun bedeli zorunludur.';
        if (isSubcontracted) {
            if (!formData.subcontractedToShipperId) newErrors.subcontractedToShipperId = 'Nakliyeci seçimi zorunludur.';
            if (!formData.subcontractedPrice || Number(formData.subcontractedPrice) <= 0) newErrors.subcontractedPrice = 'Satış fiyatı zorunludur.';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubcontractToggle = (checked: boolean) => {
        setIsSubcontracted(checked);
        if (!checked) {
            const { subcontractedToShipperId, subcontractedPrice, subcontractedCurrency, ...rest } = formData;
            setFormData(rest);
        } else {
            const { driverId, vehicleId, trailerId, driverBonus, ...rest } = formData;
            setFormData({
                ...rest,
                subcontractedCurrency: 'TRY',
            });
        }
    };


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ 
            ...prev, 
            [name]: value 
        }));
    };
    
    const handleDateChange = (name: 'originDate' | 'destinationDate', part: 'date' | 'time', value: string) => {
        const existingValue = formData[name] || '';
        const parts = existingValue.split('T');
        let datePart = parts[0] || new Date().toISOString().split('T')[0];
        let timePart = parts.length > 1 ? parts[1] : '00:00';

        if (part === 'date') {
            datePart = value;
        } else {
            timePart = value;
        }
        
        const finalValue = (datePart && timePart) ? `${datePart}T${timePart}` : undefined;

        setFormData(prev => ({ ...prev, [name]: finalValue }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (validate()) {
            const dataToSave = { ...formData };
            
            const numericFields: (keyof Load)[] = ['price', 'vatRate', 'driverBonus', 'weight', 'subcontractedPrice'];
            numericFields.forEach(field => {
                if (dataToSave[field] != null && typeof dataToSave[field] === 'string') {
                    const parsed = parseFloat(dataToSave[field] as string);
                    (dataToSave as any)[field] = isNaN(parsed) ? undefined : parsed;
                }
            });

            if (!isSubcontracted) {
                delete dataToSave.subcontractedToShipperId;
                delete dataToSave.subcontractedPrice;
                delete dataToSave.subcontractedCurrency;
            } else {
                delete dataToSave.driverId;
                delete dataToSave.vehicleId;
                delete dataToSave.trailerId;
                delete dataToSave.driverBonus;
            }
            onSave(dataToSave);
        }
    };

    const priceValue = Number(formData.price) || 0;
    const vatRateValue = Number(formData.vatRate) || 0;
    let subtotal = 0;
    let vatAmount = 0;
    let grandTotal = 0;

    if (formData.vatType === 'included') {
        grandTotal = priceValue;
        subtotal = priceValue / (1 + vatRateValue / 100);
        vatAmount = grandTotal - subtotal;
    } else { // excluded
        subtotal = priceValue;
        vatAmount = subtotal * (vatRateValue / 100);
        grandTotal = subtotal + vatAmount;
    }
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Hızlı Yük Oluştur" size="6xl">
             <p className="text-sm text-gray-500 dark:text-gray-400 -mt-2 mb-6">Yük kaydı için gerekli bilgileri girin.</p>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Select label="Müşteri*" name="customerId" value={formData.customerId || ''} onChange={handleChange}>
                                    <option value="">Müşteri Seçin</option>
                                    {customers.filter(c => (c.status === 'Aktif' || c.status === 'Beklemede') || c.id === formData.customerId).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </Select>
                                {errors.customerId && <p className="text-red-500 text-xs mt-1">{errors.customerId}</p>}
                            </div>
                            <div>
                                <Select label="Şoför" name="driverId" value={formData.driverId || ''} onChange={handleChange} disabled={isSubcontracted}>
                                    <option value="">Şoför Seçin</option>
                                    {availableDrivers.filter(d => (d.status === 'Aktif' || d.status === 'Beklemede') || d.id === formData.driverId).map(d => <option key={d.id} value={d.id}>{d.name} {d.surname}</option>)}
                                </Select>
                                 {errors.driverId && <p className="text-red-500 text-xs mt-1">{errors.driverId}</p>}
                            </div>
                             <Input label="Yük Türü" name="cargoType" value={formData.cargoType || ''} onChange={handleChange} placeholder="Örn: Paletli Malzeme"/>
                             <Input label="Referans Numara" name="referenceNumber" value={formData.referenceNumber || ''} onChange={handleChange} placeholder="Müşteri Ref. No"/>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                            <div className="md:col-span-3"><hr className="dark:border-gray-700" /></div>
                            <div>
                                <Select label="Kalkış Şehri*" name="origin" value={formData.origin || ''} onChange={handleChange}>
                                    <option value="">İl Seçin</option>
                                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </Select>
                                {errors.origin && <p className="text-red-500 text-xs mt-1">{errors.origin}</p>}
                            </div>
                            <Input label="Kalkış Tarihi" type="date" value={formData.originDate?.split('T')[0] || ''} onChange={(e) => handleDateChange('originDate', 'date', e.target.value)} />
                            <Input label="Kalkış Saati" type="time" value={formData.originDate?.split('T')[1] || ''} onChange={(e) => handleDateChange('originDate', 'time', e.target.value)} />
                            <Input containerClassName="md:col-span-3" label="Kalkış Noktası" name="originPoint" value={formData.originPoint || ''} onChange={handleChange} />

                            <div className="md:col-span-3"><hr className="dark:border-gray-700" /></div>
                             <div>
                                <Select label="Varış Şehri*" name="destination" value={formData.destination || ''} onChange={handleChange}>
                                    <option value="">İl Seçin</option>
                                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </Select>
                                {errors.destination && <p className="text-red-500 text-xs mt-1">{errors.destination}</p>}
                            </div>
                            <Input label="Varış Tarihi" type="date" value={formData.destinationDate?.split('T')[0] || ''} onChange={(e) => handleDateChange('destinationDate', 'date', e.target.value)} />
                            <Input label="Varış Saati" type="time" value={formData.destinationDate?.split('T')[1] || ''} onChange={(e) => handleDateChange('destinationDate', 'time', e.target.value)} />
                            <Input containerClassName="md:col-span-3" label="Varış Noktası" name="destinationPoint" value={formData.destinationPoint || ''} onChange={handleChange} />
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <div>
                                <Select label="Araç*" name="vehicleId" value={formData.vehicleId || ''} onChange={handleChange} disabled={isSubcontracted}>
                                    <option value="">Araç Seçin</option>
                                    {availableVehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}
                                </Select>
                                {errors.vehicleId && <p className="text-red-500 text-xs mt-1">{errors.vehicleId}</p>}
                            </div>
                            <Select label="Dorse" name="trailerId" value={formData.trailerId || ''} onChange={handleChange} disabled={isSubcontracted}>
                                <option value="">Dorse Seçin</option>
                                {availableTrailers.map(t => <option key={t.id} value={t.id}>{t.plate}</option>)}
                            </Select>
                            <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange}>
                                {LOAD_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </Select>
                        </div>
                        <Textarea label="Özel Talimatlar / Notlar" name="specialInstructions" value={formData.specialInstructions || ''} onChange={handleChange} placeholder="Yük ile ilgili ek notlar..." rows={4}/>
                    </div>

                    <div className="space-y-4">
                        <Card>
                            <CardHeader><CardTitle>Finansal Detaylar</CardTitle></CardHeader>
                            <CardBody className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <Input label="Navlun Bedeli*" name="price" type="number" step="0.01" value={formData.price || ''} onChange={handleChange} />
                                    <Select label="Para Birimi" name="currency" value={formData.currency} onChange={handleChange}>
                                        <option value="TRY">TRY</option><option value="USD">USD</option><option value="EUR">EUR</option>
                                    </Select>
                                    {errors.price && <p className="text-red-500 text-xs mt-1 col-span-2">{errors.price}</p>}
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <Select label="KDV Tipi" name="vatType" value={formData.vatType} onChange={(e) => setFormData(p => ({...p, vatType: e.target.value as any}))}>
                                        <option value="included">Dahil</option><option value="excluded">Hariç</option>
                                    </Select>
                                    <Input label="KDV Oranı (%)" name="vatRate" type="number" value={formData.vatRate || ''} onChange={handleChange} />
                                </div>
                                <div className="space-y-2 pt-2 border-t dark:border-gray-600">
                                    <div className="flex justify-between text-sm"><span className="text-gray-500 dark:text-gray-400">Ara Toplam:</span><span className="font-medium text-gray-700 dark:text-gray-300">{formatCurrency(subtotal, formData.currency || 'TRY')}</span></div>
                                    <div className="flex justify-between text-sm"><span className="text-gray-500 dark:text-gray-400">KDV Tutarı:</span><span className="font-medium text-gray-700 dark:text-gray-300">{formatCurrency(vatAmount, formData.currency || 'TRY')}</span></div>
                                    <div className="flex justify-between text-xl font-bold text-gray-900 dark:text-white"><span>Genel Toplam:</span><span>{formatCurrency(grandTotal, formData.currency || 'TRY')}</span></div>
                                </div>
                                <Input label="Şoför Prim (₺)" name="driverBonus" type="number" step="0.01" value={formData.driverBonus || ''} onChange={handleChange} disabled={isSubcontracted} />
                            </CardBody>
                        </Card>
                         <Card>
                             <CardBody className="space-y-4">
                                <Switch label="Yükü Nakliyeciye Sat" checked={isSubcontracted} onChange={handleSubcontractToggle} />
                                {isSubcontracted && (
                                    <div className="grid grid-cols-1 gap-4 pt-4 border-t dark:border-gray-700">
                                        <Select label="Nakliyeci*" name="subcontractedToShipperId" value={formData.subcontractedToShipperId || ''} onChange={handleChange}>
                                            <option value="">Nakliyeci Seçin</option>
                                            {shippers.filter(s => (s.status === 'Aktif' || s.status === 'Beklemede') || s.id === formData.subcontractedToShipperId).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                        </Select>
                                        {errors.subcontractedToShipperId && <p className="text-red-500 text-xs mt-1">{errors.subcontractedToShipperId}</p>}
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <Input label="Satış Fiyatı*" name="subcontractedPrice" type="number" step="0.01" value={formData.subcontractedPrice || ''} onChange={handleChange} />
                                                {errors.subcontractedPrice && <p className="text-red-500 text-xs mt-1">{errors.subcontractedPrice}</p>}
                                            </div>
                                            <Select label="Para Birimi" name="subcontractedCurrency" value={formData.subcontractedCurrency} onChange={handleChange}>
                                                <option value="TRY">TRY</option><option value="USD">USD</option><option value="EUR">EUR</option>
                                            </Select>
                                        </div>
                                    </div>
                                )}
                                <Switch label="2 Yön (Gidiş-Dönüş)" checked={!!formData.isRoundTrip} onChange={(checked) => setFormData(p => ({...p, isRoundTrip: checked}))} />
                             </CardBody>
                         </Card>
                    </div>
                </div>

                 <div className="flex justify-end space-x-2 pt-4 border-t dark:border-gray-700">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};


const LoadDetailsModal: React.FC<{
    isOpen: boolean; onClose: () => void; load: Load | null; customers: Customer[]; personnel: Personnel[]; vehicles: Vehicle[]; shippers: Shipper[]; settings: Settings | null; expenses: Expense[]; fuelLogs: FuelLog[];
}> = ({ isOpen, onClose, load, customers, personnel, vehicles, shippers, settings, expenses, fuelLogs }) => {
    const { showToast } = useContext(AppContext);
    const { convertToTRY, baseCurrency } = useContext(CurrencyContext);
    
    const financialSummary = useMemo(() => {
        if (!load) return { revenue: 0, totalCosts: 0, profit: 0, costItems: [] };

        const relatedExpenses = expenses.filter(e => e.loadId === load.id && e.status === 'Onaylandı');
        const relatedFuelLogs = fuelLogs.filter(f => f.loadId === load.id && f.status === 'Onaylandı');
        
        const priceValue = Number(load.price) || 0;
        const vatRateValue = Number(load.vatRate) || 0;
        const revenue = (load.vatType === 'included' && vatRateValue > 0) ? priceValue / (1 + vatRateValue / 100) : priceValue;
        const revenueTRY = convertToTRY(revenue, load.currency);
        
        let totalCosts = 0;
        const costItems: { description: string, amount: number }[] = [];

        if (load.driverBonus) {
            costItems.push({ description: 'Şoför Prim', amount: load.driverBonus });
            totalCosts += load.driverBonus;
        }
        if (load.subcontractedToShipperId && load.subcontractedPrice) {
            const subcontractCostTRY = convertToTRY(load.subcontractedPrice, load.subcontractedCurrency || 'TRY');
            costItems.push({ description: 'Nakliyeci Gideri', amount: subcontractCostTRY });
            totalCosts += subcontractCostTRY;
        }
        relatedExpenses.forEach(e => {
            const expenseCostTRY = convertToTRY(e.amount, e.currency);
            costItems.push({ description: `Masraf: ${e.description}`, amount: expenseCostTRY });
            totalCosts += expenseCostTRY;
        });
        relatedFuelLogs.forEach(f => {
            const fuelCostTRY = convertToTRY(f.totalAmount, f.currency);
            costItems.push({ description: `Yakıt: ${f.liters.toFixed(2)}L`, amount: fuelCostTRY });
            totalCosts += fuelCostTRY;
        });

        const profit = revenueTRY - totalCosts;
        
        return { revenue: revenueTRY, totalCosts, profit, costItems };

    }, [load, expenses, fuelLogs, convertToTRY]);

    if (!load) return null;

    const customer = customers.find(c => c.id === load.customerId);
    const driver = personnel.find(p => p.id === load.driverId);
    const vehicle = vehicles.find(v => v.id === load.vehicleId);
    const trailer = vehicles.find(v => v.id === load.trailerId);
    const shipper = shippers.find(s => s.id === load.subcontractedToShipperId);

    const handlePrintDriverConfirmation = () => {
        if (driver && vehicle) {
            const html = generateDriverConfirmationPdfHtml(load, driver, vehicle, trailer, settings);
            const win = window.open('', '_blank');
            win?.document.write(html);
            win?.document.close();
            setTimeout(() => win?.print(), 500);
        } else {
            showToast('Sürücü veya araç atanmamış.', 'error');
        }
    };
    
    const handlePrintShipperConfirmation = () => {
        if (shipper) {
            const html = generateShipperConfirmationPdfHtml(load, shipper, settings);
            const win = window.open('', '_blank');
            win?.document.write(html);
            win?.document.close();
            setTimeout(() => win?.print(), 500);
        } else {
            showToast('Nakliyeci atanmamış.', 'error');
        }
    };
    
    const handlePrintDetails = () => {
        const win = window.open('', '_blank');
        if (win) {
            win.document.write(generateLoadDetailsPdfHtml(load, customer, driver, vehicle, trailer, settings, [], financialSummary.totalCosts, financialSummary.profit));
            win.document.close();
            setTimeout(() => win.print(), 500);
        } else {
             showToast('Lütfen pop-up pencerelere izin verin.', 'error');
        }
    };

    const DetailItem: React.FC<{label: string, value?: React.ReactNode}> = ({label, value}) => (
        <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">{label}</p>
            <p className="text-gray-800 dark:text-gray-200">{value || '-'}</p>
        </div>
    );
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Yük Detayı: ${load.loadNumber}`} size="6xl">
            <div className="space-y-6">
                <div className="flex justify-between items-start">
                    <div>
                        <Badge className={STATUS_COLORS[load.status] || 'bg-gray-100'}>{load.status}</Badge>
                        <h2 className="text-2xl font-bold mt-2">{customer?.name}</h2>
                        <p className="text-gray-500">{load.description}</p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="secondary" onClick={handlePrintDetails}><FileTextIcon className="h-4 w-4 mr-2"/> PDF Yazdır</Button>
                        {shipper && <Button variant="secondary" onClick={handlePrintShipperConfirmation}>Nakliyeci Teyit Formu</Button>}
                        {driver && vehicle && <Button variant="secondary" onClick={handlePrintDriverConfirmation}>Şoför Talimat Formu</Button>}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <Card><CardBody><DetailItem label="Müşteri" value={customer?.name} /></CardBody></Card>
                    <Card><CardBody><DetailItem label="Referans No" value={load.referenceNumber} /></CardBody></Card>
                    <Card><CardBody><DetailItem label="Yük Tipi" value={load.cargoType} /></CardBody></Card>
                    <Card><CardBody><DetailItem label="Gidiş-Dönüş" value={load.isRoundTrip ? "Evet" : "Hayır"} /></CardBody></Card>
                </div>
                 
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><MapPinIcon className="w-5 h-5 text-primary-500" />Güzergah</CardTitle></CardHeader>
                        <CardBody className="space-y-4">
                            <DetailItem label="Kalkış" value={<>{load.origin} <span className="text-sm text-gray-500">({formatDateTime(load.originDate)})</span></>} />
                            <p className="text-xs pl-1 text-gray-600 dark:text-gray-300">{load.originPoint}</p>
                            <DetailItem label="Varış" value={<>{load.destination} <span className="text-sm text-gray-500">({formatDateTime(load.destinationDate)})</span></>} />
                             <p className="text-xs pl-1 text-gray-600 dark:text-gray-300">{load.destinationPoint}</p>
                        </CardBody>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><TruckIcon className="w-5 h-5 text-primary-500" />Atamalar</CardTitle></CardHeader>
                        <CardBody className="space-y-4">
                            {shipper ? (
                                <DetailItem label="Nakliyeci" value={shipper.name} />
                            ) : (
                                <>
                                <DetailItem label="Şoför" value={driver ? `${driver.name} ${driver.surname}` : 'Atanmamış'} />
                                <DetailItem label="Araç" value={vehicle?.plate} />
                                <DetailItem label="Dorse" value={trailer?.plate} />
                                </>
                            )}
                        </CardBody>
                    </Card>
                </div>
                
                 <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><DollarSignIcon className="w-5 h-5 text-primary-500" />Finansal Özet</CardTitle></CardHeader>
                    <CardBody className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-2">
                           <div className="flex justify-between text-lg">
                                <span className="font-semibold text-gray-700 dark:text-gray-300">Gelir (KDV Hariç):</span>
                                <span className="font-bold text-green-600">{formatCurrency(financialSummary.revenue, baseCurrency)}</span>
                           </div>
                           <hr className="dark:border-gray-600"/>
                           {financialSummary.costItems.map((item, index) => (
                               <div key={index} className="flex justify-between text-sm">
                                   <span className="text-gray-600 dark:text-gray-400">{item.description}</span>
                                   <span className="font-medium text-red-600">-{formatCurrency(item.amount, baseCurrency)}</span>
                               </div>
                           ))}
                           <hr className="dark:border-gray-600"/>
                           <div className="flex justify-between text-lg">
                                <span className="font-semibold text-gray-700 dark:text-gray-300">Toplam Maliyet:</span>
                                <span className="font-bold text-red-600">-{formatCurrency(financialSummary.totalCosts, baseCurrency)}</span>
                           </div>
                        </div>
                        <div className={`p-6 rounded-lg flex flex-col items-center justify-center ${financialSummary.profit >= 0 ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
                            <p className="text-sm uppercase font-bold text-gray-500">NET KÂR / ZARAR</p>
                            <p className={`text-4xl font-bold ${financialSummary.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(financialSummary.profit, baseCurrency)}</p>
                        </div>
                    </CardBody>
                 </Card>

                 <div className="flex justify-end pt-4">
                    <Button onClick={onClose}>Kapat</Button>
                </div>
            </div>
        </Modal>
    );
};

export default LoadsPage;
