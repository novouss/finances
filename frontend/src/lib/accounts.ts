import type { IconName } from './icons';

export type AccountKey = 'Emergency Funds' | 'Savings' | 'Allowance' | 'Bills';

export interface TrackedAccount {
    key: AccountKey;
    label: string;
    icon: IconName;
}

export const TRACKED_ACCOUNTS: TrackedAccount[] = [
    { key: 'Emergency Funds', label: 'Emergency Funds', icon: 'shield' },
    { key: 'Savings', label: 'Savings', icon: 'vault' },
    { key: 'Allowance', label: 'Allowance', icon: 'wallet' },
    { key: 'Bills', label: 'Bills', icon: 'receipt' },
];

const TRACKED_ACCOUNT_SET = new Set<string>(
    TRACKED_ACCOUNTS.map((account) => account.key),
);

export function isTrackedAccount(
    account: string | null | undefined,
): account is AccountKey {
    return typeof account === 'string' && TRACKED_ACCOUNT_SET.has(account);
}

export function accountInitials(account: string | null | undefined): string {
    if (!account) return '?';
    const words = account.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '?';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
