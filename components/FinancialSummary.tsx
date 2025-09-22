
import React, { useEffect } from 'react';
import Input from './ui/Input';
import Select from './ui/Select';
import { Currency, formatCurrency } from '../utils/currency';


export interface FinancialSummaryProps {
    price: number | string;
    currency: Currency;
    onCurrencyChange?: (value: Currency) => void;
    onPriceChange?: (value: string) => void;
    vatType: 'included' | 'excluded';
    onVatTypeChange: (value: 'included' | 'excluded') => void;
    vatRate: number | string;
    onVatRateChange: (value: string) => void;
    priceLabel?: string;
    priceError?: string;
    isPriceReadOnly?: boolean;
    getGrandTotal?: (total: number) => void;
}

const FinancialSummary: React.FC<FinancialSummaryProps> = ({
    price,
    currency,
    onCurrencyChange,
    onPriceChange,
    vatType,
    onVatTypeChange,
    vatRate,
    onVatRateChange,
    priceLabel = 'Tutar',
    priceError,
    isPriceReadOnly = false,
    getGrandTotal,
}) => {
    const priceValue = Number(price) || 0;
    const vatRateValue = Number(vatRate) || 0;

    let subtotal = 0;
    let vatAmount = 0;
    let grandTotal = 0;

    if (vatType === 'included') {
        grandTotal = priceValue;
        subtotal = priceValue / (1 + vatRateValue / 100);
        vatAmount = grandTotal - subtotal;
    } else { // excluded
        subtotal = priceValue;
        vatAmount = subtotal * (vatRateValue / 100);
        grandTotal = subtotal + vatAmount;
    }
    
    useEffect(() => {
        if (getGrandTotal) {
            getGrandTotal(Math.round(grandTotal * 100) / 100);
        }
    }, [grandTotal, getGrandTotal]);
    
    return (
        <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-700/50 space-y-4 border dark:border-gray-700">
            <h3 className="font-semibold text-lg text-gray-800 dark:text-gray-200">Finansal Detaylar</h3>
            <div className="grid grid-cols-2 gap-4">
                <Input
                    label={priceLabel}
                    name="price"
                    type="number"
                    step="0.01"
                    value={price}
                    onChange={(e) => onPriceChange?.(e.target.value)}
                    readOnly={isPriceReadOnly}
                    className={isPriceReadOnly ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''}
                    containerClassName="col-span-2 sm:col-span-1"
                />
                 <Select 
                    label="Para Birimi" 
                    name="currency" 
                    value={currency} 
                    onChange={(e) => onCurrencyChange?.(e.target.value as Currency)}
                    containerClassName="col-span-2 sm:col-span-1"
                >
                    <option value="TRY">TRY</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                </Select>
                {priceError && <p className="text-red-500 text-xs mt-1 col-span-2">{priceError}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
                <Select label="KDV Tipi" name="vatType" value={vatType} onChange={(e) => onVatTypeChange(e.target.value as 'included' | 'excluded')}>
                    <option value="included">Dahil</option>
                    <option value="excluded">Hariç</option>
                </Select>
                <Input label="KDV Oranı (%)" name="vatRate" type="number" value={vatRate} onChange={(e) => onVatRateChange(e.target.value)} />
            </div>
            <div className="space-y-2 pt-2 border-t dark:border-gray-600">
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Ara Toplam:</span>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{formatCurrency(subtotal, currency)}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">KDV Tutarı:</span>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{formatCurrency(vatAmount, currency)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-gray-900 dark:text-white">
                    <span>Genel Toplam:</span>
                    <span>{formatCurrency(grandTotal, currency)}</span>
                </div>
            </div>
        </div>
    );
};

export default FinancialSummary;
