import React, { useState, useContext, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Load, Customer, Personnel, Vehicle, Shipper, Settings } from '../types';
import { AppContext } from '../contexts/AppContext';
import { CITIES, LOAD_STATUSES, STATUS_COLORS } from '../constants';
import { defaultLoads, defaultPersonnel, defaultShippers } from '../demoData';
import { formatCurrency } from '../utils/currency';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Textarea from '../components/ui/Textarea';
import { PlusIcon, EditIcon, FastForwardIcon, CheckSquareIcon, SearchIcon, FilterIcon, EyeIcon, AlertTriangleIcon, UploadCloudIcon, XIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon, TruckIcon, MapPinIcon, DollarSignIcon, UserIcon } from '../components/icons';
import FinancialSummary from '../components/FinancialSummary';
import AddLoadWizard from '../components/loads/AddLoadWizard';
import Popover from '../components/ui/Popover';
import Switch from '../components/ui/Switch';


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


// FIX: Moved formatDateTime to the module scope to be accessible by all components in the file.
const formatDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    try {
        const date = new Date(isoString);
        return date.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
    } catch {
        return 'Geçersiz Tarih';
    }
};


type SortableKeys = 'loadNumber' | 'originDate' | 'destination' | 'destinationDate' | 'customerId' | 'price' | 'status';

const LoadsPage: React.FC = () => {
    const { data: loads, create, update } = useLocalStorage<Load>('loads', defaultLoads);
    const { data: customers } = useLocalStorage<Customer>('customers');
    const { data: personnel } = useLocalStorage<Personnel>('personnel', defaultPersonnel);
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { data: shippers } = useLocalStorage<Shipper>('shippers', defaultShippers);
    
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


    const displayedLoads = useMemo(() => {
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
            data.sort((a,