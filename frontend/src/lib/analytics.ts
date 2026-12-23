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

export interface AccountBalancePoint {
    key: string;
    date: Date;
    label: string;
    axisLabel: string;
    balance: number;
}

export interface AccountBalanceSeries {
    points: AccountBalancePoint[];
    openingBalance: number;
    closingBalance: number;
    netChange: number;
    rangeLabel: string;
    transactionCount: number;
}

interface SeriesBucket {
    key: string;
    date: Date;
    label: string;
    axisLabel: string;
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
    const next = new Date(date);
    next.setMonth(next.getMonth() + months);
    return next;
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

export function computeBalances(transactions: Transaction[]): BalanceBreakdown {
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

export function sortTransactions(transactions: Transaction[]): Transaction[] {
    return [...transactions].sort((a, b) => {
        const dateDiff =
            parseTransactionDate(b.date).getTime() -
            parseTransactionDate(a.date).getTime();
        if (dateDiff !== 0) return dateDiff;
        return b.id - a.id;
    });
}

export function formatTransactionDate(date: Date, now = new Date()): string {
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
        year: '2-digit',
    }).format(date);
}

function formatAxisDate(date: Date, range: RangeKey): string {
    if (range === '7D') {
        return new Intl.DateTimeFormat('en', {
            weekday: 'short',
        }).format(date);
    }
    if (range === '1M' || range === '6M') {
        return new Intl.DateTimeFormat('en', {
            month: 'short',
            day: 'numeric',
        }).format(date);
    }
    if (range === '1Y') {
        return new Intl.DateTimeFormat('en', {
            month: 'short',
        }).format(date);
    }
    return new Intl.DateTimeFormat('en', {
        month: 'short',
        year: '2-digit',
    }).format(date);
}

function getNetChangeRangeLabel(range: RangeKey): string {
    switch (range) {
        case '7D':
            return 'Net change over the last 7 days';
        case '1M':
            return 'Net change over the last 30 days';
        case '6M':
            return 'Net change over the last 6 months';
        case '1Y':
            return 'Net change over the last 12 months';
        case 'ALL':
            return 'Net change all time';
    }
}

export function getRangeStart(
    range: RangeKey,
    transactions: Transaction[],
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
            const earliest = transactions.reduce((min, transaction) => {
                const date = parseTransactionDate(transaction.date);
                return date < min ? date : min;
            }, startOfMonth(now));
            return startOfMonth(earliest);
        }
    }
}

function createSeriesBuckets(
    transactions: Transaction[],
    range: RangeKey,
    now: Date,
): { buckets: SeriesBucket[]; indexFor: (date: Date) => number } {
    const start = getRangeStart(range, transactions, now);
    const end = startOfDay(now);

    if (range === '7D' || range === '1M') {
        const days = dayDiff(start, end) + 1;
        const buckets: SeriesBucket[] = Array.from(
            { length: Math.max(1, days) },
            (_, index) => {
                const date = addDays(start, index);
                return {
                    key: `day-${index}`,
                    date,
                    label: formatTooltipDate(date, range),
                    axisLabel: formatAxisDate(date, range),
                };
            },
        );
        return {
            buckets,
            indexFor: (date) => {
                const index = dayDiff(start, date);
                return index >= 0 && index < buckets.length ? index : -1;
            },
        };
    }

    if (range === '6M') {
        const totalDays = dayDiff(start, end) + 1;
        const bucketCount = Math.max(1, Math.ceil(totalDays / 7));
        const buckets: SeriesBucket[] = Array.from(
            { length: bucketCount },
            (_, index) => {
                const date = addDays(start, index * 7);
                return {
                    key: `week-${index}`,
                    date,
                    label: formatTooltipDate(date, range),
                    axisLabel: formatAxisDate(date, range),
                };
            },
        );
        return {
            buckets,
            indexFor: (date) => {
                const index = Math.floor(dayDiff(start, date) / 7);
                return index >= 0 && index < buckets.length ? index : -1;
            },
        };
    }

    const startMonth = startOfMonth(start);
    const endMonth = startOfMonth(end);
    const buckets: SeriesBucket[] = [];
    let cursor = startMonth;
    let index = 0;
    while (cursor <= endMonth && index < 600) {
        buckets.push({
            key: `month-${cursor.getFullYear()}-${cursor.getMonth()}`,
            date: new Date(cursor),
            label: formatTooltipDate(cursor, range),
            axisLabel: formatAxisDate(cursor, range),
        });
        cursor = addMonths(cursor, 1);
        index += 1;
    }
    if (buckets.length === 0) {
        buckets.push({
            key: `month-${endMonth.getFullYear()}-${endMonth.getMonth()}`,
            date: endMonth,
            label: formatTooltipDate(endMonth, range),
            axisLabel: formatAxisDate(endMonth, range),
        });
    }
    return {
        buckets,
        indexFor: (date) => {
            const indexFromStart =
                (date.getFullYear() - startMonth.getFullYear()) * 12 +
                (date.getMonth() - startMonth.getMonth());
            return indexFromStart >= 0 && indexFromStart < buckets.length
                ? indexFromStart
                : -1;
        },
    };
}

export function buildAccountBalanceSeries(
    transactions: Transaction[],
    account: AccountKey,
    range: RangeKey,
    now = new Date(),
): AccountBalanceSeries {
    const related = transactions.filter(
        (transaction) =>
            transaction.from_account === account ||
            transaction.to_account === account,
    );
    const { buckets, indexFor } = createSeriesBuckets(related, range, now);
    const start = getRangeStart(range, related, now);

    let openingBalance = 0;
    for (const transaction of related) {
        const date = parseTransactionDate(transaction.date);
        if (date < start) {
            if (transaction.to_account === account) {
                openingBalance += transaction.amount;
            }
            if (transaction.from_account === account) {
                openingBalance -= transaction.amount;
            }
        }
    }

    const netByIndex = new Array(buckets.length).fill(0);
    for (const transaction of related) {
        const index = indexFor(parseTransactionDate(transaction.date));
        if (index < 0 || index >= netByIndex.length) continue;
        if (transaction.to_account === account) {
            netByIndex[index] += transaction.amount;
        }
        if (transaction.from_account === account) {
            netByIndex[index] -= transaction.amount;
        }
    }

    const points: AccountBalancePoint[] = [];
    let runningBalance = openingBalance;
    for (let index = 0; index < buckets.length; index += 1) {
        runningBalance += netByIndex[index] ?? 0;
        const bucket = buckets[index];
        if (!bucket) continue;
        points.push({ ...bucket, balance: runningBalance });
    }

    const closingBalance =
        points.length > 0 ? points[points.length - 1].balance : openingBalance;
    const netChange = closingBalance - openingBalance;

    return {
        points,
        openingBalance,
        closingBalance,
        netChange,
        rangeLabel: getNetChangeRangeLabel(range),
        transactionCount: related.length,
    };
}

export function computeRecentChange(
    transactions: Transaction[],
    days = 30,
    account: AccountKey | null = null,
    now = new Date(),
): number {
    const since = startOfDay(addDays(now, -(days - 1)));
    let change = 0;
    for (const transaction of transactions) {
        const date = parseTransactionDate(transaction.date);
        if (date < since) continue;
        if (account) {
            if (transaction.to_account === account) change += transaction.amount;
            if (transaction.from_account === account)
                change -= transaction.amount;
            continue;
        }
        if (isTrackedAccount(transaction.to_account)) change += transaction.amount;
        if (isTrackedAccount(transaction.from_account))
            change -= transaction.amount;
    }
    return change;
}

/**
 * Returns balances for the equivalent previous range, aligned to the current
 * series' point count so the two can be plotted on the same x positions.
 */
export function buildPreviousBalanceSeries(
    transactions: Transaction[],
    account: AccountKey,
    range: RangeKey,
    pointCount: number,
    now = new Date(),
): number[] {
    if (range === 'ALL' || pointCount === 0) return [];
    let shiftedNow: Date;
    switch (range) {
        case '7D':
            shiftedNow = addDays(now, -7);
            break;
        case '1M':
            shiftedNow = addDays(now, -30);
            break;
        case '6M':
            shiftedNow = addMonths(now, -6);
            break;
        case '1Y':
            shiftedNow = addMonths(now, -12);
            break;
    }
    const previous = buildAccountBalanceSeries(
        transactions,
        account,
        range,
        shiftedNow,
    ).points;
    if (previous.length === 0) return [];
    if (previous.length === pointCount) {
        return previous.map((point) => point.balance);
    }
    return Array.from({ length: pointCount }, (_, index) => {
        const sourceIndex =
            pointCount === 1
                ? previous.length - 1
                : Math.round(
                      (index * (previous.length - 1)) / (pointCount - 1),
                  );
        return previous[sourceIndex]?.balance ?? previous.at(-1)?.balance ?? 0;
    });
}
