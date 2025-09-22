

export type Currency = 'TRY' | 'USD' | 'EUR';

// FIX: Added an optional `fractionDigits` parameter to allow for customizing the number of decimal places.
export const formatCurrency = (amount: number, currency: Currency, fractionDigits = 2) => {
    // Defensive check to handle cases where currency might be undefined/null at runtime
    // due to issues like old data in localStorage.
    const currencyCode = currency || 'TRY';

    let locale = 'tr-TR';
    if (currencyCode === 'USD') locale = 'en-US';
    if (currencyCode === 'EUR') locale = 'de-DE'; // Good for euro symbol placement

    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currencyCode,
        maximumFractionDigits: fractionDigits,
        minimumFractionDigits: fractionDigits
    }).format(amount);
};