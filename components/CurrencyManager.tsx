
import React, { useContext, useState, useEffect } from 'react';
import { CurrencyContext } from '../contexts/CurrencyContext';
import Button from './ui/Button';
import Input from './ui/Input';
import Popover from './ui/Popover';
import { DollarSignIcon } from './icons';

const CurrencyManager: React.FC = () => {
    const { rates, updateRates } = useContext(CurrencyContext);
    const [localRates, setLocalRates] = useState(rates);

    useEffect(() => {
        setLocalRates(rates);
    }, [rates]);

    const handleSave = () => {
        updateRates(localRates);
        // The popover will close on click outside, which is intuitive enough after saving.
    };

    return (
        <Popover
            trigger={<Button variant="ghost" size="icon"><DollarSignIcon className="h-5 w-5" /></Button>}
        >
            <div className="p-4 space-y-4">
                <h4 className="font-semibold text-gray-800 dark:text-gray-200">Kur Ayarları</h4>
                <Input
                    label="1 USD = ..... TRY"
                    type="number"
                    step="0.01"
                    value={localRates.USD}
                    onChange={(e) => setLocalRates(prev => ({...prev, USD: Number(e.target.value)}))}
                    containerClassName="flex items-center gap-2"
                />
                <Input
                    label="1 EUR = ..... TRY"
                    type="number"
                    step="0.01"
                    value={localRates.EUR}
                    onChange={(e) => setLocalRates(prev => ({...prev, EUR: Number(e.target.value)}))}
                    containerClassName="flex items-center gap-2"
                />
                 <Button onClick={handleSave} className="w-full">Kaydet</Button>
            </div>
        </Popover>
    );
};

export default CurrencyManager;