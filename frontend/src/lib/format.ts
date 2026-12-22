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

export function formatLongDate(date: Date): string {
    return new Intl.DateTimeFormat('en', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    }).format(date);
}

export function toLocalIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function parseLocalIsoDate(value: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    return new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
    );
}

export function formatSignedCurrency(value: number): string {
    if (value > 0) return `+${formatCurrency(value)}`;
    return formatCurrency(value);
}
