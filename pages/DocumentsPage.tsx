import React, { useState, useContext, useRef, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Document, Load, Invoice, Expense, Transaction } from '../types';
import { AppContext } from '../contexts/AppContext';
import { defaultDocuments } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Textarea from '../components/ui/Textarea';
import { PlusIcon, EditIcon, EyeIcon, UploadCloudIcon, FileTextIcon, XIcon, SearchIcon, FilterIcon, ArrowUpIcon, ArrowDownIcon, ChevronsUpDownIcon, DownloadIcon, InfoIcon } from '../components/icons';
import StatCard from '../components/ui/StatCard';
import { DOCUMENT_STATUSES, DOCUMENT_STATUS_COLORS } from '../constants';
import Popover from '../components/ui/Popover';

const DOCUMENT_TYPES = ['Ruhsat', 'Sigorta', 'Muayene', 'İzin', 'Fatura', 'Masraf Fişi', 'Ödeme Dekontu', 'İrsaliye', 'Diğer'];
type SortableKeys = 'name' | 'type' | 'date' | 'status';

const DocumentsPage: React.FC = () => {
    const { data: documents, create, update } = useLocalStorage<Document>('documents', defaultDocuments);
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: invoices } = useLocalStorage<Invoice>('invoices');
    const { data: expenses } = useLocalStorage<Expense>('expenses');
    const { data: transactions } = useLocalStorage<Transaction>('transactions');
    const { showToast } = useContext(AppContext);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
    const [documentForDetails, setDocumentForDetails] = useState<Document | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [filters, setFilters] = useState({ type: '', relatedTo: '', startDate: '', endDate: '' });
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys; direction: 'ascending' | 'descending' }>({ key: 'date', direction: 'descending' });
    const [activeTab, setActiveTab] = useState<'Aktif' | 'Arşivlenmiş' | 'İptal Edilmiş'>('Aktif');

    const relatedItemsMap = useMemo(() => {
        const map = new Map<string, { type: string, label: string }>();
        loads.forEach(l => map.set(l.id, { type: 'Yük', label: l.loadNumber }));
        invoices.forEach(i => map.set(i.id, { type: 'Fatura', label: i.invoiceNumber }));
        expenses.forEach(e => map.set(e.id, { type: 'Masraf', label: e.description }));
        transactions.forEach(t => map.set(t.id, { type: 'İşlem', label: t.description }));
        return map;
    }, [loads, invoices, expenses, transactions]);

    const dashboardStats = useMemo(() => {
        const typeCounts = documents.reduce((acc, doc) => {
            acc[doc.type] = (acc[doc.type] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const topType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
        
        return {
            aktif: documents.filter(d => d.status === 'Aktif').length,
            arsivlenmis: documents.filter(d => d.status === 'Arşivlenmiş').length,
            iptal: documents.filter(d => d.status === 'İptal Edilmiş').length,
            topType,
        };
    }, [documents]);

    const displayedDocuments = useMemo(() => {
        let filteredData = documents.filter(d => d.status === activeTab);

        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            filteredData = filteredData.filter(doc =>
                doc.name.toLowerCase().includes(lowerSearch) ||
                (doc.description || '').toLowerCase().includes(lowerSearch) ||
                (doc.fileName || '').toLowerCase().includes(lowerSearch)
            );
        }

        filteredData = filteredData.filter(doc => {
            if (filters.type && doc.type !== filters.type) return false;
            if (filters.relatedTo && doc.relatedTo !== filters.relatedTo) return false;
            if (filters.startDate && new Date(doc.date) < new Date(filters.startDate)) return false;
            if (filters.endDate) {
                const endDate = new Date(filters.endDate);
                endDate.setHours(23, 59, 59, 999);
                if (new Date(doc.date) > endDate) return false;
            }
            return true;
        });
        
        if (sortConfig) {
            filteredData.sort((a, b) => {
                const aValue = a[sortConfig.key] || '';
                const bValue = b[sortConfig.key] || '';
                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        
        return filteredData;
    }, [documents, searchTerm, filters, sortConfig, activeTab]);

    const openModal = (doc: Document | null = null) => {
        setSelectedDocument(doc);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedDocument(null);
    };
    
    const openDetailsModal = (doc: Document) => {
        setDocumentForDetails(doc);
        setIsDetailsModalOpen(true);
    };

    const handleStatusChange = (doc: Document, newStatus: Document['status']) => {
        update(doc.id, { ...doc, status: newStatus });
        showToast(`Evrak durumu güncellendi: ${newStatus}`, 'success');
    };

    const requestSort = (key: SortableKeys) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const SortableTh: React.FC<{ children: React.ReactNode, sortKey: SortableKeys }> = ({ children, sortKey }) => {
        const isSorted = sortConfig.key === sortKey;
        return (
            <Th>
                <button onClick={() => requestSort(sortKey)} className="flex items-center gap-2 group">
                    {children}
                    <span className="opacity-50 group-hover:opacity-100">
                        {isSorted ? (sortConfig.direction === 'ascending' ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />) : <ChevronsUpDownIcon className="h-4 w-4" />}
                    </span>
                </button>
            </Th>
        );
    };

    const TabButton: React.FC<{ status: Document['status'], count: number }> = ({ status, count }) => (
        <button
            onClick={() => setActiveTab(status)}
            className={`whitespace-nowrap py-3 px-4 border-b-2 font-medium text-sm ${
                activeTab === status
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
        >
            {status} ({count})
        </button>
    );
    
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Evrak Yönetimi</h1>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Evrak
                </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Aktif Evraklar" value={dashboardStats.aktif} icon={<FileTextIcon />} colorClass="text-green-500" />
                <StatCard title="Arşivlenmiş Evraklar" value={dashboardStats.arsivlenmis} icon={<FileTextIcon />} colorClass="text-gray-500" />
                <StatCard title="İptal Edilmiş Evraklar" value={dashboardStats.iptal} icon={<FileTextIcon />} colorClass="text-red-500" />
                <StatCard title="En Sık Tip" value={dashboardStats.topType} icon={<FileTextIcon />} colorClass="text-purple-500" />
            </div>

            <Card>
                <CardHeader className="!p-0 border-b dark:border-gray-700">
                     <nav className="flex space-x-2 px-2">
                        <TabButton status="Aktif" count={dashboardStats.aktif} />
                        <TabButton status="Arşivlenmiş" count={dashboardStats.arsivlenmis} />
                        <TabButton status="İptal Edilmiş" count={dashboardStats.iptal} />
                    </nav>
                </CardHeader>
                <CardBody className="!p-0">
                    <div className="p-4 flex justify-between items-center">
                        <div className="relative w-full max-w-sm">
                            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                            <Input placeholder="Evrak adı, açıklaması, dosya adı ara..." className="pl-10" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                        </div>
                        <Button variant="secondary" onClick={() => setIsFilterPanelOpen(true)}>
                            <FilterIcon className="h-4 w-4 mr-2"/>
                            Filtrele
                        </Button>
                    </div>
                    <Table>
                        <Thead>
                            <Tr>
                                <SortableTh sortKey="name">Evrak Adı</SortableTh>
                                <SortableTh sortKey="type">Tip</SortableTh>
                                <SortableTh sortKey="date">Tarih</SortableTh>
                                <SortableTh sortKey="status">Durum</SortableTh>
                                <Th>İlişkili Kayıt</Th>
                                <Th>Dosya Adı</Th>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {displayedDocuments.map(doc => {
                                const relatedInfo = doc.relatedId ? relatedItemsMap.get(doc.relatedId) : null;
                                return (
                                <Tr key={doc.id}>
                                    <Td className="font-medium">{doc.name}</Td>
                                    <Td>
                                        <Badge className="bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300">
                                            {doc.type}
                                        </Badge>
                                    </Td>
                                    <Td>{new Date(doc.date).toLocaleDateString('tr-TR')}</Td>
                                    <Td>
                                         <Popover trigger={
                                            <Badge className={`${DOCUMENT_STATUS_COLORS[doc.status] || 'bg-gray-100 text-gray-800'} cursor-pointer`}>{doc.status}</Badge>
                                        } contentClassName="w-40">
                                            <div className="p-1">
                                                {DOCUMENT_STATUSES.map(status => (
                                                    <button key={status} onClick={() => handleStatusChange(doc, status)} className="w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
                                                        {status}
                                                    </button>
                                                ))}
                                            </div>
                                        </Popover>
                                    </Td>
                                    <Td className="text-xs max-w-xs truncate">
                                        {relatedInfo ? `${relatedInfo.type}: ${relatedInfo.label}` : (doc.relatedTo && doc.relatedTo !== 'other' ? 'İlişkili Kayıt Silinmiş' : '-')}
                                    </Td>
                                    <Td className="max-w-xs truncate">{doc.fileName || '-'}</Td>
                                    <Td>
                                        <div className="flex space-x-1">
                                            <Button onClick={() => openDetailsModal(doc)} size="icon" variant="ghost" aria-label="Gözlemle">
                                                 <EyeIcon className="h-4 w-4" />
                                            </Button>
                                            <Button size="icon" variant="ghost" onClick={() => openModal(doc)} aria-label="Düzenle"><EditIcon className="h-4 w-4" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            )})}
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
            
            <DocumentForm 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                document={selectedDocument}
                onSave={(data) => {
                    if (selectedDocument) {
                        update(selectedDocument.id, data);
                        showToast('Evrak güncellendi.', 'success');
                    } else {
                        create(data);
                        showToast('Evrak oluşturuldu.', 'success');
                    }
                    closeModal();
                }}
            />

            <DocumentDetailsModal
                isOpen={isDetailsModalOpen}
                onClose={() => setIsDetailsModalOpen(false)}
                doc={documentForDetails}
                relatedItemsMap={relatedItemsMap}
            />

             {isFilterPanelOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setIsFilterPanelOpen(false)}>
                    <div className="absolute right-0 top-0 h-full w-full max-w-sm bg-white dark:bg-gray-800 shadow-xl flex flex-col" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center p-4 border-b dark:border-gray-700">
                            <h3 className="text-xl font-semibold">Filtrele</h3>
                            <Button variant="ghost" size="icon" onClick={() => setIsFilterPanelOpen(false)}><XIcon className="h-5 w-5" /></Button>
                        </div>
                        <div className="p-6 space-y-4 overflow-y-auto flex-grow">
                            <Input label="Başlangıç Tarihi" name="startDate" type="date" value={filters.startDate} onChange={e => setFilters(p => ({...p, startDate: e.target.value}))} />
                            <Input label="Bitiş Tarihi" name="endDate" type="date" value={filters.endDate} onChange={e => setFilters(p => ({...p, endDate: e.target.value}))} />
                            <Select label="Evrak Tipi" name="type" value={filters.type} onChange={e => setFilters(p => ({...p, type: e.target.value}))}>
                                <option value="">Tümü</option>{DOCUMENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                            </Select>
                            <Select label="İlişkili Kayıt Tipi" name="relatedTo" value={filters.relatedTo} onChange={e => setFilters(p => ({...p, relatedTo: e.target.value}))}>
                                <option value="">Tümü</option><option value="other">Diğer</option><option value="load">Yük</option><option value="invoice">Fatura</option><option value="expense">Masraf</option><option value="transaction">Finansal İşlem</option>
                            </Select>
                        </div>
                        <div className="flex justify-end gap-2 p-4 border-t dark:border-gray-700">
                            <Button variant="secondary" onClick={() => setFilters({ type: '', relatedTo: '', startDate: '', endDate: '' })}>Temizle</Button>
                            <Button onClick={() => setIsFilterPanelOpen(false)}>Uygula</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// ... (Other components like DocumentForm remain the same)

const DocumentDetailsModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    doc: Document | null;
    relatedItemsMap: Map<string, { type: string; label: string; }>;
}> = ({ isOpen, onClose, doc, relatedItemsMap }) => {
    if (!doc) return null;

    const relatedInfo = doc.relatedId ? relatedItemsMap.get(doc.relatedId) : null;
    const DetailItem: React.FC<{label: string, value?: React.ReactNode}> = ({ label, value }) => (
        <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">{label}</p>
            <p className="text-gray-800 dark:text-gray-200">{value || '-'}</p>
        </div>
    );

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Evrak Detayı: ${doc.name}`} size="lg">
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <InfoIcon className="w-5 h-5 text-primary-500" />
                            <span>Genel Bilgiler</span>
                        </CardTitle>
                        <Badge className={DOCUMENT_STATUS_COLORS[doc.status] || 'bg-gray-100'}>{doc.status}</Badge>
                    </CardHeader>
                    <CardBody className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <DetailItem label="Evrak Adı" value={doc.name} />
                        <DetailItem label="Evrak Tipi" value={doc.type} />
                        <DetailItem label="Tarih" value={new Date(doc.date).toLocaleDateString('tr-TR')} />
                        <DetailItem label="İlişkili Kayıt" value={relatedInfo ? `${relatedInfo.type}: ${relatedInfo.label}` : 'Yok'} />
                        <div className="md:col-span-2">
                            <DetailItem label="Açıklama" value={doc.description} />
                        </div>
                    </CardBody>
                </Card>
                
                <Card>
                    <CardHeader>
                         <CardTitle className="flex items-center gap-2">
                            <FileTextIcon className="w-5 h-5 text-primary-500" />
                            <span>Ekli Dosya</span>
                        </CardTitle>
                    </CardHeader>
                    <CardBody>
                        {doc.fileUrl ? (
                             <div className="space-y-4">
                                <DetailItem label="Dosya Adı" value={doc.fileName} />
                                <DetailItem label="Dosya Tipi" value={doc.fileType} />
                                <Button 
                                    onClick={() => window.open(doc.fileUrl, '_blank', 'noopener,noreferrer')} 
                                    className="w-full mt-2"
                                >
                                    <DownloadIcon className="h-5 w-5 mr-2" />
                                    Evrakı Görüntüle / İndir
                                </Button>
                            </div>
                        ) : (
                            <p className="text-center text-gray-500 dark:text-gray-400">Bu evraka bir dosya eklenmemiş.</p>
                        )}
                    </CardBody>
                </Card>

                <div className="flex justify-end pt-4">
                    <Button onClick={onClose}>Kapat</Button>
                </div>
            </div>
        </Modal>
    );
};


interface DocumentFormProps {
    isOpen: boolean;
    onClose: () => void;
    document: Document | null;
    onSave: (data: any) => void;
}

const DocumentForm: React.FC<DocumentFormProps> = ({ isOpen, onClose, document, onSave }) => {
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: invoices } = useLocalStorage<Invoice>('invoices');
    const { data: expenses } = useLocalStorage<Expense>('expenses');
    const { data: transactions } = useLocalStorage<Transaction>('transactions');
    
    const [formData, setFormData] = useState<Partial<Document>>({});
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { showToast } = useContext(AppContext);

    const relatedOptions = useMemo(() => {
        switch (formData.relatedTo) {
            case 'load':
                return loads.map(l => ({ value: l.id, label: `${l.loadNumber} (${l.origin} → ${l.destination})` }));
            case 'invoice':
                return invoices.map(i => ({ value: i.id, label: `${i.invoiceNumber} (${i.totalAmount} ${i.currency})` }));
            case 'expense':
                return expenses.map(e => ({ value: e.id, label: `${e.description} (${e.amount} TL)` }));
            case 'transaction':
                 return transactions.map(t => ({ value: t.id, label: `${t.description} (${t.amount} TL)` }));
            default:
                return [];
        }
    }, [formData.relatedTo, loads, invoices, expenses, transactions]);

    React.useEffect(() => {
        if (isOpen) {
            if (document) {
                setFormData(document);
            } else {
                setFormData({
                    date: new Date().toISOString().split('T')[0],
                    type: 'Diğer',
                    relatedTo: 'other',
                    status: 'Aktif',
                });
            }
            setSelectedFile(null);
            setIsDragging(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    }, [document, isOpen]);

    const processFile = (file: File | undefined) => {
        if (file) {
            if (file.size > 5 * 1024 * 1024) { // 5MB limit
                showToast('Dosya boyutu 5MB\'dan büyük olamaz.', 'error');
                return;
            }
            setSelectedFile(file);
            setFormData(prev => ({ ...prev, fileName: file.name, fileType: file.type }));
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        processFile(e.target.files?.[0]);
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value, ...(name === 'relatedTo' && { relatedId: '' }) }));
    };

    const handleRemoveFile = () => {
        setSelectedFile(null);
        setFormData(prev => ({ ...prev, fileName: undefined, fileType: undefined, fileUrl: undefined }));
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        processFile(e.dataTransfer.files?.[0]);
    };
    
    const readFileAsDataURL = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = (error) => reject(error);
            reader.readAsDataURL(file);
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        let finalData = { ...formData };
        
        if (selectedFile) {
            try {
                const dataUrl = await readFileAsDataURL(selectedFile);
                finalData.fileUrl = dataUrl;
                finalData.fileName = selectedFile.name;
                finalData.fileType = selectedFile.type;
            } catch (error) {
                console.error("Error reading file:", error);
                showToast('Dosya okunurken bir hata oluştu.', 'error');
                return;
            }
        }
        onSave(finalData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={document ? "Evrak Düzenle" : "Yeni Evrak Ekle"} size="lg">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input containerClassName="md:col-span-2" label="Evrak Adı" name="name" value={formData.name || ''} onChange={handleChange} required />
                    <Select label="Tip" name="type" value={formData.type || ''} onChange={handleChange}>
                        {DOCUMENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </Select>
                    <Input label="Tarih" name="date" type="date" value={formData.date || ''} onChange={handleChange} required/>
                </div>
                 <Textarea label="Açıklama" name="description" value={formData.description || ''} onChange={handleChange} rows={3}/>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Select label="İlişkili Kayıt Tipi" name="relatedTo" value={formData.relatedTo || ''} onChange={handleChange}>
                        <option value="other">Diğer</option>
                        <option value="load">Yük</option>
                        <option value="invoice">Fatura</option>
                        <option value="expense">Masraf</option>
                        <option value="transaction">Finansal İşlem</option>
                    </Select>
                     {formData.relatedTo !== 'other' && (
                        <Select label="İlişkili Kayıt" name="relatedId" value={formData.relatedId || ''} onChange={handleChange} disabled={relatedOptions.length === 0}>
                            <option value="">Seçiniz...</option>
                            {relatedOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </Select>
                     )}
                </div>

                 <div>
                    <label className="block text-sm font-medium text-gray-900 dark:text-gray-200 mb-1">Dosya Yükle</label>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept=".pdf,.jpg,.jpeg,.png"
                    />
                    <div
                        className={`mt-2 flex justify-center rounded-lg border border-dashed px-6 py-10 cursor-pointer hover:border-primary-500 transition-colors ${
                            isDragging
                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                            : 'border-gray-900/25 dark:border-gray-100/25'
                        }`}
                        onClick={() => fileInputRef.current?.click()}
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                    >
                        <div className="text-center">
                            <UploadCloudIcon className="mx-auto h-10 w-10 text-gray-400 dark:text-gray-500" aria-hidden="true" />
                            <p className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-400">
                                <span className="font-semibold text-primary-600 dark:text-primary-400">Dosya yüklemek için tıklayın</span> ya da sürükleyip bırakın
                            </p>
                            <p className="text-xs leading-5 text-gray-600 dark:text-gray-400">PDF, PNG, JPG (Maks. 5MB)</p>
                        </div>
                    </div>
                    {formData.fileName && (
                        <div className="mt-3 text-sm text-gray-700 dark:text-gray-300 flex items-center justify-between bg-gray-50 dark:bg-gray-700/50 p-2 rounded-md border dark:border-gray-600">
                            <div className="flex items-center gap-2 truncate">
                                <FileTextIcon className="h-5 w-5 text-gray-500 flex-shrink-0" />
                                <span className="font-medium truncate">{formData.fileName}</span>
                            </div>
                            <Button type="button" variant="ghost" size="icon" onClick={handleRemoveFile}>
                                <XIcon className="h-4 w-4" />
                            </Button>
                        </div>
                    )}
                </div>

                <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange}>
                    {DOCUMENT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </Select>

                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

export default DocumentsPage;