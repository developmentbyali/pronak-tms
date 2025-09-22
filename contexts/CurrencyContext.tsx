
import React, { createContext, useState } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';

export type Currency = 'TRY' | 'USD' | 'EUR';

interface CurrencyRates {
    USD: number;
    EUR: number;
}

interface CurrencyContextType {
    rates: CurrencyRates;
    updateRates: (newRates: Partial<CurrencyRates>) => void;
    convertToTRY: (amount: number, fromCurrency: Currency) => number;
    baseCurrency: 'TRY';
}

export const CurrencyContext = createContext<CurrencyContextType>({
    rates: { USD: 32.50, EUR: 35.00 },
    updateRates: () => {},
    convertToTRY: (amount) => amount,
    baseCurrency: 'TRY',
});

const defaultRates: { id: string, rates: CurrencyRates, createdAt: string }[] = [{
    id: 'rates',
    rates: { USD: 32.50, EUR: 35.00 },
    createdAt: new Date().toISOString()
}];


export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { data: storedRates, upsert } = useLocalStorage('currency_rates', defaultRates);
    const [rates, setRates] = useState<CurrencyRates>(storedRates[0]?.rates || { USD: 32.50, EUR: 35.00 });
    
    const updateRates = (newRates: Partial<CurrencyRates>) => {
        const updated = { ...rates, ...newRates };
        setRates(updated);
        upsert({ id: 'rates', rates: updated });
    };

    const convertToTRY = (amount: number, fromCurrency: Currency): number => {
        if (fromCurrency === 'USD') return amount * (rates.USD || 0);
        if (fromCurrency === 'EUR') return amount * (rates.EUR || 0);
        return amount; // It's already TRY
    };

    return (
        <CurrencyContext.Provider value={{ rates, updateRates, convertToTRY, baseCurrency: 'TRY' }}>
            {children}
        </CurrencyContext.Provider>
    );
};
