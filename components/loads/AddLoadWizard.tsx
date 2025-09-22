import React, { useState } from 'react';
import type { Load, Customer, Personnel, Vehicle } from '../../types';
import { CITIES, LOAD_STATUSES } from '../../constants';
import Button from '../ui/Button';
import Card, { CardBody, CardHeader, CardTitle } from '../ui/Card';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';
import { ArrowLeftIcon, ChevronLeftIcon, DollarSignIcon, InfoIcon, MapPinIcon, UserCheckIcon, UploadCloudIcon } from '../icons';
import { formatCurrency, Currency } from '../../utils/currency';
import Switch from '../ui/Switch';


interface AddLoadWizardProps {
    onBackToList: () => void;
    onSave: (data: any) => void;
    customers: Customer[];
    personnel: Personnel[];
    vehicles: Vehicle[];
}

const STEPS = ['Temel Bilgi', 'Güzergah', 'Fiyatlandırma', 'Atamalar', 'Ekler & Notlar', 'Özet'];

const AddLoadWizard: React.FC<AddLoadWizardProps> = ({ onBackToList, onSave, customers, personnel, vehicles }) => {
    const [currentStep, setCurrentStep] = useState(1);
    const [formData, setFormData] = useState<Partial<Load>>(() => {
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        const defaultDate = now.toISOString().slice(0, 16);

        return {
            loadNumber: 'PRN-' + Math.floor(1000 + Math.random() * 9000),
            status: 'Taslak',
            currency: 'TRY',
            vatType: 'included',
            vatRate: 20,
            originDate: defaultDate,
            isRoundTrip: false,
        };
    });

    const availableDrivers = personnel.filter(p => p.position === 'Şoför');
    const availableVehicles = vehicles.filter(v => v.type !== 'Dorse');
    const availableTrailers = vehicles.filter(v => v.type === 'Dorse');

    const handleNext = () => setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
    const handleBack = () => setCurrentStep(prev => Math.max(prev - 1, 1));

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const target = e.target as HTMLInputElement;
        setFormData(prev => ({ 
            ...prev, 
            [name]: target.type === 'number' ? (value ? Number(value) : '') : value 
        }));
    };
    
    const handleDateChange = (name: 'originDate' | 'destinationDate', part: 'date' | 'time', value: string) => {
        const existingValue = formData[name] || '';
        const parts = existingValue.split('T');
        let datePart = parts[0] || '';
        let timePart = parts[1] || '';

        if (part === 'date') {
            datePart = value;
        } else {
            timePart = value;
        }

        let finalValue: string | undefined = undefined;
        if (datePart) {
            finalValue = `${datePart}T${timePart || '00:00'}`;
        }
        
        setFormData(prev => ({ ...prev, [name]: finalValue }));
    };

    const handleSubmit = () => {
        const finalData = { ...formData, status: 'Bekliyor' };
        onSave(finalData);
    };

    const isStepValid = () => {
        switch (currentStep) {
            case 1: return !!formData.customerId;
            case 2: return !!formData.origin && !!formData.destination;
            case 3: return (formData.price || 0) > 0;
            case 4: return !!formData.driverId && !!formData.vehicleId && !!formData.trailerId;
            default: return true;
        }
    };
    
    const FinancialSummaryCard: React.FC = () => {
        const price = Number(formData.price) || 0;
        const vatRate = Number(formData.vatRate) || 0;
        let subtotal = 0, vatAmount = 0, grandTotal = 0;

        if (formData.vatType === 'included') {
            grandTotal = price;
            subtotal = price / (1 + vatRate / 100);
            vatAmount = grandTotal - subtotal;
        } else {
            subtotal = price;
            vatAmount = subtotal * (vatRate / 100);
            grandTotal = subtotal + vatAmount;
        }

        return (
            <Card>
                <CardHeader><CardTitle>Finansal Özet</CardTitle></CardHeader>
                <CardBody className="space-y-3">
                    <div className="flex justify-between text-gray-600 dark:text-gray-400"><span>Ara Toplam:</span> <span>{formatCurrency(subtotal, formData.currency || 'TRY')}</span></div>
                    <div className="flex justify-between text-gray-600 dark:text-gray-400"><span>KDV Tutarı:</span> <span>{formatCurrency(vatAmount, formData.currency || 'TRY')}</span></div>
                    <div className="border-t dark:border-gray-600 my-2"></div>
                    <div className="flex justify-between text-xl font-bold"><span>Genel Toplam:</span> <span>{formatCurrency(grandTotal, formData.currency || 'TRY')}</span></div>
                </CardBody>
            </Card>
        );
    };

    const renderStepContent = () => {
        switch (currentStep) {
            case 1:
                return (
                    <div className="space-y-4 max-w-3xl mx-auto">
                        <div className="grid grid-cols-2 gap-4">
                            <Input label="Yük No" name="loadNumber" value={formData.loadNumber} readOnly className="bg-gray-100 dark:bg-gray-800" />
                            <Select label="Müşteri (Zorunlu)" name="customerId" value={formData.customerId || ''} onChange={handleChange}>
                                <option value="">Müşteri Seçin</option>
                                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </Select>
                            <Input label="Yük Türü" name="cargoType" value={formData.cargoType || ''} onChange={handleChange} placeholder="Örn: Paletli Malzeme"/>
                            <Input label="Referans No" name="referenceNumber" value={formData.referenceNumber || ''} onChange={handleChange} placeholder="Müşteri referans no"/>
                            <Input label="Açıklama" name="description" value={formData.description || ''} onChange={handleChange} placeholder="Örn: Beyaz Eşya"/>
                            <Input label="Ağırlık (kg)" name="weight" type="number" value={formData.weight || ''} onChange={handleChange} placeholder="Örn: 24000"/>
                            <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange}>
                                <option value="Taslak">Taslak</option>{LOAD_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </Select>
                            <div className="pt-7">
                                <Switch
                                    label="2 Yön (Gidiş-Dönüş)"
                                    checked={!!formData.isRoundTrip}
                                    onChange={(checked) => setFormData(prev => ({ ...prev, isRoundTrip: checked }))}
                                />
                            </div>
                        </div>
                    </div>
                );
            case 2:
                return (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 max-w-5xl mx-auto">
                        <Card className="!shadow-none"><CardBody className="space-y-4">
                           <h3 className="font-semibold text-lg">Kalkış Bilgileri</h3>
                           <Select label="Şehir" name="origin" value={formData.origin || ''} onChange={handleChange}><option value="">Şehir Seçin</option>{CITIES.map(c => <option key={c} value={c}>{c}</option>)}</Select>
                           <div className="flex gap-4">
                             <Input label="Tarih" type="date" value={formData.originDate?.split('T')[0] || ''} onChange={(e) => handleDateChange('originDate', 'date', e.target.value)} />
                             <Input label="Saat (Opsiyonel)" type="time" value={formData.originDate?.split('T')[1] || ''} onChange={(e) => handleDateChange('originDate', 'time', e.target.value)} />
                           </div>
                           <Textarea label="Açık Adres" name="originPoint" value={formData.originPoint || ''} onChange={handleChange} rows={4} />
                        </CardBody></Card>
                        <Card className="!shadow-none"><CardBody className="space-y-4">
                           <h3 className="font-semibold text-lg">Varış Bilgileri</h3>
                           <Select label="Şehir" name="destination" value={formData.destination || ''} onChange={handleChange}><option value="">Şehir Seçin</option>{CITIES.map(c => <option key={c} value={c}>{c}</option>)}</Select>
                           <div className="flex gap-4">
                             <Input label="Tarih" type="date" value={formData.destinationDate?.split('T')[0] || ''} onChange={(e) => handleDateChange('destinationDate', 'date', e.target.value)} />
                             <Input label="Saat (Opsiyonel)" type="time" value={formData.destinationDate?.split('T')[1] || ''} onChange={(e) => handleDateChange('destinationDate', 'time', e.target.value)} />
                           </div>
                           <Textarea label="Açık Adres" name="destinationPoint" value={formData.destinationPoint || ''} onChange={handleChange} rows={4} />
                        </CardBody></Card>
                    </div>
                );
            case 3:
                return (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 max-w-5xl mx-auto">
                        <div className="space-y-4">
                            <Input label="Navlun Bedeli" name="price" type="number" value={formData.price || ''} onChange={handleChange} placeholder="Örn: 5000" />
                            <Select label="Para Birimi" name="currency" value={formData.currency} onChange={handleChange}><option value="TRY">TRY</option><option value="USD">USD</option><option value="EUR">EUR</option></Select>
                            <Select label="KDV Tipi" name="vatType" value={formData.vatType} onChange={handleChange}><option value="included">Dahil</option><option value="excluded">Hariç</option></Select>
                            <Input label="Vergi Oranı (%)" name="vatRate" type="number" value={formData.vatRate || ''} onChange={handleChange} placeholder="20" />
                            <Input label="Şoför Primi" name="driverBonus" type="number" value={formData.driverBonus || ''} onChange={handleChange} placeholder="Örn: 500" />
                        </div>
                        <FinancialSummaryCard />
                    </div>
                );
             case 4:
                return (
                    <div className="space-y-4 max-w-2xl mx-auto">
                        <Select label="Şoför" name="driverId" value={formData.driverId || ''} onChange={handleChange}><option value="">Şoför Seçin</option>{availableDrivers.map(d => <option key={d.id} value={d.id}>{d.name} {d.surname}</option>)}</Select>
                        <Select label="Araç" name="vehicleId" value={formData.vehicleId || ''} onChange={handleChange}><option value="">Araç Seçin</option>{availableVehicles.map(v => <option key={v.id} value={v.id}>{v.plate} ({v.type})</option>)}</Select>
                        <Select label="Dorse" name="trailerId" value={formData.trailerId || ''} onChange={handleChange}><option value="">Dorse Seçin</option>{availableTrailers.map(t => <option key={t.id} value={t.id}>{t.plate} ({t.subtype})</option>)}</Select>
                    </div>
                );
             case 5:
                return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 max-w-5xl mx-auto">
                        <div className="space-y-2">
                             <label className="block text-sm font-medium">Belge Yükle</label>
                             <div className="mt-2 flex justify-center items-center h-full rounded-lg border border-dashed border-gray-900/25 dark:border-gray-100/25 px-6 py-10 bg-gray-50 dark:bg-gray-800/50">
                                 <div className="text-center">
                                     <UploadCloudIcon className="mx-auto h-10 w-10 text-gray-400" />
                                     <p className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-400">Yüklemek için tıklayın veya sürükleyip bırakın</p>
                                     <p className="text-xs leading-5 text-gray-600 dark:text-gray-400">CMR, Fatura, vs. (Max. 5MB)</p>
                                 </div>
                             </div>
                        </div>
                         <Textarea label="Notlar" rows={12}/>
                    </div>
                );
             case 6:
                const customer = customers.find(c => c.id === formData.customerId);
                const driver = personnel.find(p => p.id === formData.driverId);
                const vehicle = vehicles.find(v => v.id === formData.vehicleId);
                const trailer = vehicles.find(v => v.id === formData.trailerId);
                return (
                    <div className="space-y-6 max-w-5xl mx-auto">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                            <div className="space-y-2"><h3 className="font-semibold text-lg flex items-center gap-2"><InfoIcon className="w-5 h-5 text-primary-500" />Yük Bilgileri</h3><p><strong>Yük No:</strong> {formData.loadNumber}</p><p><strong>Müşteri:</strong> {customer?.name}</p><p><strong>Yük Tipi:</strong> {formData.description}</p><p><strong>Durum:</strong> {formData.status}</p></div>
                            <div className="space-y-2"><h3 className="font-semibold text-lg flex items-center gap-2"><MapPinIcon className="w-5 h-5 text-primary-500" />Güzergah</h3><p><strong>Kalkış:</strong> {formData.origin}</p><p><strong>Varış:</strong> {formData.destination}</p></div>
                            <div className="space-y-2"><h3 className="font-semibold text-lg flex items-center gap-2"><DollarSignIcon className="w-5 h-5 text-primary-500" />Fiyatlandırma</h3><p><strong>Genel Toplam:</strong> {formatCurrency(formData.price || 0, formData.currency || 'TRY')}</p><p><strong>Prim:</strong> {formatCurrency(formData.driverBonus || 0, 'TRY')}</p></div>
                        </div>
                        <div className="p-4 border rounded-lg dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50"><h3 className="font-semibold text-lg mb-2 flex items-center gap-2"><UserCheckIcon className="w-5 h-5 text-primary-500" />Atamalar</h3><div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm"><p><strong>Şoför:</strong> {driver?.name} {driver?.surname}</p><p><strong>Araç:</strong> {vehicle?.plate}</p><p><strong>Dorse:</strong> {trailer?.plate}</p></div></div>
                    </div>
                );
            default: return null;
        }
    };
    
    return (
         <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Yük Yönetimi</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">Tüm yük operasyonlarımızı tek yerden yönetin.</p>
            </div>
            
            <div className="relative pt-8">
                <ol className="flex items-center w-full">
                    {STEPS.map((step, index) => {
                        const stepNumber = index + 1;
                        const isCompleted = currentStep > stepNumber;
                        const isActive = currentStep === stepNumber;
                        return (
                            <li key={step} className={`flex w-full items-center text-sm font-medium text-center ${stepNumber < STEPS.length ? "after:content-[''] after:w-full after:h-0.5 after:border-b after:border-1 after:inline-block " : ''} ${isCompleted ? 'after:border-primary-500 dark:after:border-primary-400' : 'after:border-gray-200 dark:after:border-gray-700'}`}>
                                <div className="flex flex-col items-center">
                                    <span className={`flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 transition-colors ${isActive ? 'bg-primary-600 text-white' : isCompleted ? 'bg-primary-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}>
                                        {isCompleted ? <svg className="w-3.5 h-3.5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 16 12"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M1 5.917 5.724 10.5 15 1.5"/></svg> : stepNumber}
                                    </span>
                                    <span className={`mt-2 ${isActive ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500 dark:text-gray-400'}`}>{step}</span>
                                </div>
                            </li>
                        );
                    })}
                </ol>
            </div>

            <Card className="min-h-[60vh]">
                <CardBody className="flex flex-col">
                    <div className="flex-grow py-8">{renderStepContent()}</div>
                    <div className="flex justify-between items-center pt-6 mt-auto border-t dark:border-gray-700">
                        <Button type="button" variant="ghost" onClick={onBackToList}>İptal</Button>
                        <div className="flex items-center gap-2">
                             {currentStep > 1 && <Button type="button" variant="secondary" onClick={handleBack}><ChevronLeftIcon className="h-4 w-4 mr-1" /> Geri</Button>}
                             {currentStep < STEPS.length ? <Button type="button" onClick={handleNext} disabled={!isStepValid()}>İleri</Button> : <Button type="button" onClick={handleSubmit}>Kaydet</Button>}
                        </div>
                    </div>
                </CardBody>
            </Card>
        </div>
    );
};

export default AddLoadWizard;
