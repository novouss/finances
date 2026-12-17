import type { Transaction } from '../api/transaction';
import type { AccountKey } from './accounts';
import { isTrackedAccount, TRACKED_ACCOUNTS } from './accounts';

export type RangeKey = '7D' | '1M' | '6M' | '1Y' | 'ALL';

export interface RangeOption {
    key: RangeKey;
    label: string;
}

export const RANGE_OPTIONS: RangeOption[] = [
    { key: '7D', label: '7D' },
    { key: '1M', label: '1M' },
    { key: '6M', label: '6M' },
    { key: '1Y', label: '1Y' },
    { key: 'ALL', label: 'All' },
];

export interface BalanceBreakdown {
    balances: Record<AccountKey, number>;
    total: number;
}

export interface PurchasePoint {
    key: string;
    date: Date;
    label: string;
    axisLabel: string;
    value: number;
}

export interface PurchaseSeries {
    points: PurchasePoint[];
    total: number;
    maxValue: number;
    rangeLabel: string;
}

const DAY_MS = 86_400_000;

export function parseTransactionDate(value: string): Date {
    const datePart = value?.slice(0, 10) ?? '';
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
    if (match) {
        return new Date(
            Number(match[1]),
            Number(match[2]) - 1,
            Number(match[3]),
        );
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, months: number): Date {
    return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function dayDiff(from: Date, to: Date): number {
    const fromUtc = Date.UTC(
        from.getFullYear(),
        from.getMonth(),
        from.getDate(),
    );
    const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.floor((toUtc - fromUtc) / DAY_MS);
}

export function computeBalances(
    transactions: Transaction[],
): BalanceBreakdown {
    const balances = Object.fromEntries(
        TRACKED_ACCOUNTS.map((account) => [account.key, 0]),
    ) as Record<AccountKey, number>;

    for (const transaction of transactions) {
        if (isTrackedAccount(transaction.to_account)) {
            balances[transaction.to_account] += transaction.amount;
        }
        if (isTrackedAccount(transaction.from_account)) {
            balances[transaction.from_account] -= transaction.amount;
        }
    }

    const total = TRACKED_ACCOUNTS.reduce(
        (sum, account) => sum + balances[account.key],
        0,
    );
    return { balances, total };
}

export function isPurchase(transaction: Transaction): boolean {
    return (
        isTrackedAccount(transaction.from_account) &&
        !isTrackedAccount(transaction.to_account)
    );
}

export function sortTransactions(transactions: Transaction[]): Transaction[] {
    return [...transactions].sort((a, b) => {
        const dateDiff =
            parseTransactionDate(b.date).getTime() -
            parseTransactionDate(a.date).getTime();
        if (dateDiff !== 0) return dateDiff;
        return b.id - a.id;
    });
}

export function formatTransactionDate(
    date: Date,
    now = new Date(),
): string {
    const options: Intl.DateTimeFormatOptions = {
        month: 'short',
        day: 'numeric',
    };
    if (date.getFullYear() !== now.getFullYear()) {
        options.year = 'numeric';
    }
    return new Intl.DateTimeFormat('en', options).format(date);
}

function formatTooltipDate(date: Date, range: RangeKey): string {
    if (range === '7D') {
        return new Intl.DateTimeFormat('en', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
        }).format(date);
    }
    if (range === '1M') {
        return new Intl.DateTimeFormat('en', {
            month: 'short',
            day: 'numeric',
        }).format(date);
    }
    if (range === '6M') {
        return `Week of ${new Intl.DateTimeFormat('en', {
            month: 'short',
            day: 'numeric',
        }).format(date)}`;
    }
    if (range === '1Y') {
        return new Intl.DateTimeFormat('en', {
            month: 'long',
            year: 'numeric',
        }).format(date);
    }
    return new Intl.DateTimeFormat('en', {
        month: 'short',
        year: 'numeric',
    }).format(date);
}

function formatAxisDate(date: Date, range: RangeKey): string {
    if (range === '7D') {
        return new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date);
    }
    if (range === '1M' || range === '6M') {
        return new Intl.DateTimeFormat('en', {
            month: 'short',
            day: 'numeric',
        }).format(date);
    }
    if (range === '1Y') {
        return new Intl.DateTimeFormat('en', { month: 'short' }).format(date);
    }
    return new Intl.DateTimeFormat('en', {
        month: 'short',
        year: '2-digit',
    }).format(date);
}

function getRangeLabel(range: RangeKey): string {
    switch (range) {
        case '7D':
            return 'Spent in the last 7 days';
        case '1M':
            return 'Spent in the last 30 days';
        case '6M':
            return 'Spent in the last 6 months';
        case '1Y':
            return 'Spent in the last 12 months';
        case 'ALL':
            return 'Spent all time';
    }
}

function getSeriesStart(
    range: RangeKey,
    purchases: Transaction[],
    now: Date,
): Date {
    switch (range) {
        case '7D':
            return startOfDay(addDays(now, -6));
        case '1M':
            return startOfDay(addDays(now, -29));
        case '6M':
            return startOfMonth(addMonths(now, -5));
        case '1Y':
            return startOfMonth(addMonths(now, -11));
        case 'ALL': {
            const earliest = purchases.reduce((min, transaction) => {
                const date = parseTransactionDate(transaction.date);
                return date < min ? date : min;
            }, startOfMonth(now));
            return startOfMonth(earliest);
        }
    }
}

export function buildPurchaseSeries(
    transactions: Transaction[],
    range: RangeKey,
    now = new Date(),
): PurchaseSeries {
    const purchases = transactions.filter(isPurchase);
    const start = getSeriesStart(range, purchases, now);
    const end = startOfDay(now);
    const points: PurchasePoint[] = [];

    const addPoint = (key: string, date: Date) => {
        points.push({
            key,
            date,
            label: formatTooltipDate(date, range),
            axisLabel: formatAxisDate(date, range),
            value: 0,
        });
    };

    if (range === '7D' || range === '1M') {
        const days = dayDiff(start, end) + 1;
        for (let index = 0; index < days; index += 1) {
            addPoint(`day-${index}`, addDays(start, index));
        }
        for (const transaction of purchases) {
            const index = dayDiff(
                start,
                parseTransactionDate(transaction.date),
            );
            if (index >= 0 && index < points.length) {
                points[index].value += transaction.amount;
            }
        }
    } else if (range === '6M') {
        const totalDays = dayDiff(start, end) + 1;
        const bucketCount = Math.max(1, Math.ceil(totalDays / 7));
        for (let index = 0; index < bucketCount; index += 1) {
            addPoint(`week-${index}`, addDays(start, index * 7));
        }
        for (const transaction of purchases) {
            const index = Math.floor(
                dayDiff(start, parseTransactionDate(transaction.date)) / 7,
            );
            if (index >= 0 && index < points.length) {
                points[index].value += transaction.amount;
            }
        }
    } else {
        const startMonth = startOfMonth(start);
        const endMonth = startOfMonth(end);
        let cursor = startMonth;
        let index = 0;
        while (cursor <= endMonth && index < 600) {
            addPoint(
                `month-${cursor.getFullYear()}-${cursor.getMonth()}`,
                new Date(cursor),
            );
            cursor = addMonths(cursor, 1);
            index += 1;
        }
        if (points.length === 0) {
            addPoint(
                `month-${endMonth.getFullYear()}-${endMonth.getMonth()}`,
                endMonth,
            );
        }
        for (const transaction of purchases) {
            const date = parseTransactionDate(transaction.date);
            const indexFromStart =
                (date.getFullYear() - startMonth.getFullYear()) * 12 +
                (date.getMonth() - startMonth.getMonth());
            if (indexFromStart >= 0 && indexFromStart < points.length) {
                points[indexFromStart].value += transaction.amount;
            }
        }
    }

    const total = points.reduce((sum, point) => sum + point.value, 0);
    const maxValue = points.reduce(
        (max, point) => Math.max(max, point.value),
        0,
    );
    return { points, total, maxValue, rangeLabel: getRangeLabel(range) };
}
