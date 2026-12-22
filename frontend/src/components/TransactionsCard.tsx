import { useEffect, useId, useMemo, useRef, useState } from 'react';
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
    onSelectTransaction: (transaction: Transaction) => void;
    focusAccount?: AccountKey;
    subtitle?: string;
    emptyTitle?: string;
    emptyText?: string;
}

const PAGE_SIZE = 8;

type FlowKind = 'in' | 'out' | 'neutral';
type FlowFilter = 'all' | 'in' | 'out';
type SortKey = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

const FILTER_OPTIONS: { value: FlowFilter; label: string }[] = [
    { value: 'all', label: 'All activity' },
    { value: 'in', label: 'Money in' },
    { value: 'out', label: 'Money out' },
];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
    { value: 'date-desc', label: 'Newest first' },
    { value: 'date-asc', label: 'Oldest first' },
    { value: 'amount-desc', label: 'Amount: high' },
    { value: 'amount-asc', label: 'Amount: low' },
];

function getFlowKind(
    transaction: Transaction,
    focusAccount?: AccountKey,
): FlowKind {
    if (focusAccount) {
        const incoming = transaction.to_account === focusAccount;
        const outgoing = transaction.from_account === focusAccount;
        if (incoming && !outgoing) return 'in';
        if (outgoing && !incoming) return 'out';
        return 'neutral';
    }
    if (
        isTrackedAccount(transaction.to_account) &&
        !isTrackedAccount(transaction.from_account)
    ) {
        return 'in';
    }
    if (
        isTrackedAccount(transaction.from_account) &&
        !isTrackedAccount(transaction.to_account)
    ) {
        return 'out';
    }
    return 'neutral';
}

function sortList(transactions: Transaction[], sort: SortKey): Transaction[] {
    switch (sort) {
        case 'date-asc':
            return [...transactions].sort((a, b) => {
                const diff =
                    parseTransactionDate(a.date).getTime() -
                    parseTransactionDate(b.date).getTime();
                return diff !== 0 ? diff : a.id - b.id;
            });
        case 'amount-desc':
            return [...transactions].sort(
                (a, b) => b.amount - a.amount || b.id - a.id,
            );
        case 'amount-asc':
            return [...transactions].sort(
                (a, b) => a.amount - b.amount || b.id - a.id,
            );
        default:
            return sortTransactions(transactions);
    }
}

function TransactionRow({
    transaction,
    focusAccount,
    onSelect,
}: {
    transaction: Transaction;
    focusAccount?: AccountKey;
    onSelect: () => void;
}) {
    const flow = getFlowKind(transaction, focusAccount);
    const incoming = flow === 'in';
    const outgoing = flow === 'out';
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
        <button
            className="tx-row"
            type="button"
            aria-label={`Edit transaction: ${primary}, ${fromLabel} to ${toLabel}, ${dateLabel}, ${amountLabel}`}
            onClick={onSelect}
        >
            <span className="tx-row__badge" aria-hidden="true">
                {internal ? (
                    <Icon name="swap" size={18} />
                ) : (
                    accountInitials(badgeSeed)
                )}
            </span>
            <span className="tx-row__body">
                <span className="tx-row__primary" title={primary}>
                    {primary}
                </span>
                <span
                    className="tx-row__secondary"
                    title={`${fromLabel} → ${toLabel} · ${dateLabel}`}
                >
                    {fromLabel} → {toLabel} · {dateLabel}
                </span>
            </span>
            <span className={amountClassName}>{amountLabel}</span>
            <span className="tx-row__chevron" aria-hidden="true">
                <Icon name="chevronRight" size={14} />
            </span>
        </button>
    );
}

function TransactionsSkeleton() {
    return (
        <section
            className="card transactions-card"
            aria-busy="true"
            aria-label="Loading transactions"
        >
            <div className="section-header">
                <div>
                    <div className="skeleton skeleton--tx-title" />
                    <div className="skeleton skeleton--tx-sub" />
                </div>
                <div className="skeleton skeleton--tx-search" />
            </div>
            <div className="transactions-list">
                {Array.from({ length: 4 }, (_, index) => (
                    <div className="tx-row" key={index}>
                        <span className="skeleton skeleton--tx-badge" />
                        <div className="tx-row__body">
                            <div className="skeleton skeleton--tx-primary" />
                            <div className="skeleton skeleton--tx-secondary" />
                        </div>
                        <div className="skeleton skeleton--tx-amount" />
                    </div>
                ))}
            </div>
        </section>
    );
}

export function TransactionsCard({
    transactions,
    isLoading,
    onSelectTransaction,
    focusAccount,
    subtitle = 'Where your money moved',
    emptyTitle = 'No transactions yet',
    emptyText = 'Your transaction history will appear here once you add entries.',
}: TransactionsCardProps) {
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState<FlowFilter>('all');
    const [sort, setSort] = useState<SortKey>('date-desc');
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const [openMenu, setOpenMenu] = useState<'filter' | 'sort' | null>(null);
    const controlsRef = useRef<HTMLDivElement>(null);
    const titleId = useId();

    useEffect(() => {
        if (!openMenu) return;
        const handlePointerDown = (event: MouseEvent) => {
            if (
                controlsRef.current &&
                !controlsRef.current.contains(event.target as Node)
            ) {
                setOpenMenu(null);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpenMenu(null);
        };
        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [openMenu]);

    const filtered = useMemo(() => {
        const term = query.trim().toLowerCase();
        return transactions.filter((transaction) => {
            if (
                filter !== 'all' &&
                getFlowKind(transaction, focusAccount) !== filter
            ) {
                return false;
            }
            if (!term) return true;
            return [
                transaction.description,
                transaction.from_account,
                transaction.to_account,
            ]
                .filter((value): value is string => Boolean(value))
                .some((value) => value.toLowerCase().includes(term));
        });
    }, [filter, focusAccount, query, transactions]);

    const sorted = useMemo(
        () => sortList(filtered, sort),
        [filtered, sort],
    );

    const filterLabel =
        FILTER_OPTIONS.find((option) => option.value === filter)?.label ??
        'All activity';
    const sortLabel =
        SORT_OPTIONS.find((option) => option.value === sort)?.label ??
        'Newest first';

    if (isLoading) {
        return <TransactionsSkeleton />;
    }

    const visible = sorted.slice(0, visibleCount);
    const isSearching = query.trim().length > 0;
    const hasMore = visible.length < sorted.length;
    const controlsActive = isSearching || filter !== 'all';

    return (
        <section className="card transactions-card" aria-labelledby={titleId}>
            <div className="section-header section-header--with-controls">
                <div>
                    <h2 className="section-header__title" id={titleId}>
                        Transactions
                    </h2>
                    <p className="section-header__subtitle">{subtitle}</p>
                </div>
                <div className="list-controls" ref={controlsRef}>
                    <label className="search">
                        <Icon name="search" size={17} />
                        <span className="sr-only">Search transactions</span>
                        <input
                            type="search"
                            placeholder="Search transactions"
                            value={query}
                            onChange={(event) => {
                                setQuery(event.target.value);
                                setVisibleCount(PAGE_SIZE);
                            }}
                        />
                    </label>
                    <div className="control-menu">
                        <button
                            className={`icon-control${filter !== 'all' ? ' icon-control--active' : ''}`}
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={openMenu === 'filter'}
                            aria-label={`Filter transactions: ${filterLabel}`}
                            onClick={() =>
                                setOpenMenu((current) =>
                                    current === 'filter' ? null : 'filter',
                                )
                            }
                        >
                            <Icon name="filter" size={16} />
                            {filter !== 'all' ? (
                                <span className="icon-control__label">
                                    {filterLabel}
                                </span>
                            ) : null}
                        </button>
                        {openMenu === 'filter' ? (
                            <div
                                className="control-popover"
                                role="menu"
                                aria-label="Filter transactions"
                            >
                                {FILTER_OPTIONS.map((option) => (
                                    <button
                                        key={option.value}
                                        className="control-popover__item"
                                        type="button"
                                        role="menuitemradio"
                                        aria-checked={filter === option.value}
                                        onClick={() => {
                                            setFilter(option.value);
                                            setVisibleCount(PAGE_SIZE);
                                            setOpenMenu(null);
                                        }}
                                    >
                                        <span>{option.label}</span>
                                        {filter === option.value ? (
                                            <Icon name="check" size={15} />
                                        ) : null}
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </div>
                    <div className="control-menu">
                        <button
                            className={`icon-control${sort !== 'date-desc' ? ' icon-control--active' : ''}`}
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={openMenu === 'sort'}
                            aria-label={`Sort transactions: ${sortLabel}`}
                            onClick={() =>
                                setOpenMenu((current) =>
                                    current === 'sort' ? null : 'sort',
                                )
                            }
                        >
                            <Icon name="sort" size={16} />
                            {sort !== 'date-desc' ? (
                                <span className="icon-control__label">
                                    {sortLabel}
                                </span>
                            ) : null}
                        </button>
                        {openMenu === 'sort' ? (
                            <div
                                className="control-popover"
                                role="menu"
                                aria-label="Sort transactions"
                            >
                                {SORT_OPTIONS.map((option) => (
                                    <button
                                        key={option.value}
                                        className="control-popover__item"
                                        type="button"
                                        role="menuitemradio"
                                        aria-checked={sort === option.value}
                                        onClick={() => {
                                            setSort(option.value);
                                            setVisibleCount(PAGE_SIZE);
                                            setOpenMenu(null);
                                        }}
                                    >
                                        <span>{option.label}</span>
                                        {sort === option.value ? (
                                            <Icon name="check" size={15} />
                                        ) : null}
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            <div className="transactions-list">
                {visible.length > 0 ? (
                    visible.map((transaction) => (
                        <TransactionRow
                            key={transaction.id}
                            transaction={transaction}
                            focusAccount={focusAccount}
                            onSelect={() => onSelectTransaction(transaction)}
                        />
                    ))
                ) : (
                    <div className="empty-state">
                        <span className="empty-state__icon">
                            <Icon
                                name={controlsActive ? 'search' : 'inbox'}
                                size={20}
                            />
                        </span>
                        <h3 className="empty-state__title">
                            {controlsActive
                                ? 'No matching transactions'
                                : emptyTitle}
                        </h3>
                        <p className="empty-state__text">
                            {controlsActive
                                ? 'Try a different description, account name, or filter.'
                                : emptyText}
                        </p>
                    </div>
                )}
            </div>

            {sorted.length > 0 ? (
                <div className="transactions-card__footer">
                    Showing {visible.length} of {sorted.length}{' '}
                    {controlsActive ? 'matches' : 'transactions'}
                </div>
            ) : null}

            {hasMore ? (
                <button
                    className="button button--ghost load-more"
                    type="button"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                >
                    Load more
                </button>
            ) : null}
        </section>
    );
}
