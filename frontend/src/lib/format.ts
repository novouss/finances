const CURRENCY_LOCALE = 'en-PH';
const CURRENCY_CODE = 'PHP';

const currencyFormatter = new Intl.NumberFormat(CURRENCY_LOCALE, {
    style: 'currency',
    currency: CURRENCY_CODE,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const compactCurrencyFormatter = new Intl.NumberFormat(CURRENCY_LOCALE, {
    style: 'currency',
    currency: CURRENCY_CODE,
    notation: 'compact',
    maximumFractionDigits: 1,
});

export function formatCurrency(value: number): string {
    const safeValue = Number.isFinite(value) ? value : 0;
    return currencyFormatter.format(safeValue).replace('-', '−');
}

export function formatCompactCurrency(value: number): string {
    const safeValue = Number.isFinite(value) ? value : 0;
    return compactCurrencyFormatter.format(safeValue).replace('-', '−');
}

export function formatPageDate(date: Date): string {
    return new Intl.DateTimeFormat('en', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    }).format(date);
}
