import { useId, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Transaction } from '../api/transaction';
import type { AccountKey } from '../lib/accounts';
import { accountInitials, isTrackedAccount } from '../lib/accounts';
import {
    formatTransactionDate,
    parseTransactionDate,
    sortTransactions,
} from '../lib/analytics';
import { formatCurrency } from '../lib/format';
import { Icon } from './Icon';

interface TransactionsCardProps {
    transactions: Transaction[];
    isLoading: boolean;
    focusAccount?: AccountKey;
    subtitle?: string;
    emptyTitle?: string;
    emptyText?: string;
}

const PAGE_SIZE = 8;

const BADGE_COLORS: CSSProperties[] = [
    { backgroundColor: '#E8FBDD', color: '#1B5E20' },
    { backgroundColor: '#E0F2FE', color: '#075985' },
    { backgroundColor: '#FEF3C7', color: '#92400E' },
    { backgroundColor: '#FCE7F3', color: '#9D174D' },
    { backgroundColor: '#EDE9FE', color: '#5B21B6' },
    { backgroundColor: '#FFE4E6', color: '#9F1239' },
];

function getBadgeStyle(seed: string): CSSProperties {
    let hash = 0;
    for (let index = 0; index < seed.length; index += 1) {
        hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
    }
    return BADGE_COLORS[hash % BADGE_COLORS.length] ?? BADGE_COLORS[0];
}

function TransactionRow({
    transaction,
    focusAccount,
}: {
    transaction: Transaction;
    focusAccount?: AccountKey;
}) {
    const incoming = focusAccount
        ? transaction.to_account === focusAccount
        : isTrackedAccount(transaction.to_account) &&
          !isTrackedAccount(transaction.from_account);
    const outgoing = focusAccount
        ? transaction.from_account === focusAccount
        : isTrackedAccount(transaction.from_account) &&
          !isTrackedAccount(transaction.to_account);
    const internal =
        isTrackedAccount(transaction.from_account) &&
        isTrackedAccount(transaction.to_account);
    const fromLabel = transaction.from_account ?? 'External';
    const toLabel = transaction.to_account ?? 'External';
    const counterparty = focusAccount
        ? incoming
            ? transaction.from_account
            : transaction.to_account
        : transaction.to_account || transaction.from_account;
    const primary =
        transaction.description?.trim() || counterparty || 'Transaction';
    const badgeSeed = focusAccount
        ? (counterparty ?? 'External')
        : (transaction.to_account ?? transaction.from_account ?? 'external');
    const dateLabel = formatTransactionDate(
        parseTransactionDate(transaction.date),
    );
    const amountClassName = incoming
        ? 'tx-row__amount tx-row__amount--in'
        : outgoing
          ? 'tx-row__amount tx-row__amount--out'
          : 'tx-row__amount tx-row__amount--neutral';
    const amountLabel = incoming
        ? `+${formatCurrency(transaction.amount)}`
        : outgoing
          ? `−${formatCurrency(transaction.amount)}`
          : formatCurrency(transaction.amount);

    return (
        <div className="tx-row">
            <span
                className="tx-row__badge"
                style={internal ? undefined : getBadgeStyle(badgeSeed)}
                aria-hidden="true"
            >
                {internal ? (
                    <Icon name="swap" size={18} />
                ) : (
                    accountInitials(badgeSeed)
                )}
            </span>
            <div className="tx-row__body">
                <div className="tx-row__primary">{primary}</div>
                <div className="tx-row__secondary">
                    {fromLabel} → {toLabel} · {dateLabel}
                </div>
            </div>
            <div className={amountClassName}>{amountLabel}</div>
        </div>
    );
}

function TransactionsSkeleton() {
    return (
        <section
            className="card transactions-card"
            aria-busy="true"
            aria-label="Loading transactions"
        >
            <div className="transactions-card__header">
                <div>
                    <div
                        className="skeleton skeleton--light"
                        style={{ width: 112, height: 16 }}
                    />
                    <div
                        className="skeleton skeleton--light"
                        style={{ width: 150, height: 10, marginTop: 8 }}
                    />
                </div>
                <div
                    className="skeleton skeleton--light"
                    style={{
                        width: '100%',
                        maxWidth: 240,
                        height: 40,
                        borderRadius: 999,
                    }}
                />
            </div>
            <div className="transactions-list">
                {Array.from({ length: 4 }, (_, index) => (
                    <div className="tx-row" key={index}>
                        <span
                            className="skeleton skeleton--light"
                            style={{
                                width: 40,
                                height: 40,
                                borderRadius: 14,
                            }}
                        />
                        <div className="tx-row__body">
                            <div
                                className="skeleton skeleton--light"
                                style={{ width: '45%', height: 10 }}
                            />
                            <div
                                className="skeleton skeleton--light"
                                style={{
                                    width: '65%',
                                    height: 8,
                                    marginTop: 8,
                                }}
                            />
                        </div>
                        <div
                            className="skeleton skeleton--light"
                            style={{ width: 70, height: 12 }}
                        />
                    </div>
                ))}
            </div>
        </section>
    );
}

export function TransactionsCard({
    transactions,
    isLoading,
    focusAccount,
    subtitle = 'Where your money moved',
    emptyTitle = 'No transactions yet',
    emptyText = 'Your transaction history will appear here once you add entries.',
}: TransactionsCardProps) {
    const [query, setQuery] = useState('');
    const titleId = useId();

    const sorted = useMemo(
        () => sortTransactions(transactions),
        [transactions],
    );
    const filtered = useMemo(() => {
        const term = query.trim().toLowerCase();
        if (!term) return sorted;
        return sorted.filter((transaction) =>
            [
                transaction.description,
                transaction.from_account,
                transaction.to_account,
            ]
                .filter((value): value is string => Boolean(value))
                .some((value) => value.toLowerCase().includes(term)),
        );
    }, [query, sorted]);

    if (isLoading) {
        return <TransactionsSkeleton />;
    }

    const visible = filtered.slice(0, PAGE_SIZE);
    const isSearching = query.trim().length > 0;

    return (
        <section className="card transactions-card" aria-labelledby={titleId}>
            <div className="transactions-card__header">
                <div>
                    <h2 className="transactions-card__title" id={titleId}>
                        Transactions
                    </h2>
                    <p className="transactions-card__subtitle">{subtitle}</p>
                </div>
                <label className="search">
                    <Icon name="search" size={17} />
                    <span className="sr-only">Search transactions</span>
                    <input
                        type="search"
                        placeholder="Search transactions"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </label>
            </div>

            <div className="transactions-list">
                {visible.length > 0 ? (
                    visible.map((transaction) => (
                        <TransactionRow
                            key={transaction.id}
                            transaction={transaction}
                            focusAccount={focusAccount}
                        />
                    ))
                ) : (
                    <div className="empty-state">
                        <span className="empty-state__icon">
                            <Icon
                                name={isSearching ? 'search' : 'inbox'}
                                size={20}
                            />
                        </span>
                        <span className="empty-state__title">
                            {isSearching
                                ? 'No matching transactions'
                                : emptyTitle}
                        </span>
                        <span className="empty-state__text">
                            {isSearching
                                ? 'Try a different description or account name.'
                                : emptyText}
                        </span>
                    </div>
                )}
            </div>

            {filtered.length > 0 ? (
                <div className="transactions-card__footer">
                    Showing {visible.length} of {filtered.length}{' '}
                    {isSearching ? 'matches' : 'transactions'}
                </div>
            ) : null}
        </section>
    );
}
