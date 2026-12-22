import { useMemo } from 'react';
import type { Transaction } from '../api/transaction';
import { computeBalances, computeRecentChange } from '../lib/analytics';
import type { AccountKey } from '../lib/accounts';
import { TRACKED_ACCOUNTS } from '../lib/accounts';
import { formatCurrency, formatSignedCurrency } from '../lib/format';
import { Icon } from './Icon';

interface BalanceCardProps {
    transactions: Transaction[];
    isLoading: boolean;
    onAdd: () => void;
    onSelectAccount: (account: AccountKey) => void;
}

export function BalanceCard({
    transactions,
    isLoading,
    onAdd,
    onSelectAccount,
}: BalanceCardProps) {
    const { balances, total } = useMemo(
        () => computeBalances(transactions),
        [transactions],
    );
    const recentChange = useMemo(
        () => computeRecentChange(transactions, 30),
        [transactions],
    );

    if (isLoading) {
        return (
            <section
                className="balance-card"
                aria-busy="true"
                aria-label="Loading balance"
            >
                <div className="skeleton skeleton--dark skeleton--b-eyebrow" />
                <div className="skeleton skeleton--dark skeleton--b-total" />
                <div className="skeleton skeleton--dark skeleton--b-sub" />
                <div className="balance-card__rows">
                    {TRACKED_ACCOUNTS.map((account) => (
                        <div className="account-row" key={account.key}>
                            <span className="skeleton skeleton--dark skeleton--acct-icon" />
                            <div className="account-row__meta">
                                <div className="skeleton skeleton--dark skeleton--acct-label" />
                                <div className="skeleton skeleton--dark skeleton--acct-share" />
                            </div>
                            <div className="skeleton skeleton--dark skeleton--acct-amount" />
                        </div>
                    ))}
                </div>
            </section>
        );
    }

    const deltaTone =
        recentChange > 0
            ? 'is-positive'
            : recentChange < 0
              ? 'is-negative'
              : 'is-neutral';

    return (
        <section className="balance-card" aria-label="Total balance">
            <div className="balance-card__eyebrow">Total balance</div>
            <div className="balance-card__total">{formatCurrency(total)}</div>
            <div className="balance-card__sub">
                Across {TRACKED_ACCOUNTS.length} accounts
            </div>
            <p className={`metric-delta metric-delta--on-dark ${deltaTone}`}>
                <Icon
                    name={recentChange < 0 ? 'arrowDown' : 'arrowUp'}
                    size={14}
                />
                <span>{formatSignedCurrency(recentChange)}</span>
                <span className="metric-delta__period">vs 30 days ago</span>
            </p>
            <div className="balance-card__rows">
                {TRACKED_ACCOUNTS.map((account) => {
                    const value = balances[account.key];
                    let shareLabel = 'No balance';
                    if (value < 0) {
                        shareLabel = 'Overspent';
                    } else if (value > 0) {
                        shareLabel =
                            total > 0
                                ? `${Math.round((value / total) * 100)}% of total`
                                : 'Positive balance';
                    }

                    return (
                        <button
                            className="account-row"
                            key={account.key}
                            type="button"
                            onClick={() => onSelectAccount(account.key)}
                        >
                            <span className="account-row__icon">
                                <Icon name={account.icon} size={18} />
                            </span>
                            <span className="account-row__meta">
                                <span className="account-row__label">
                                    {account.label}
                                </span>
                                <span className="account-row__share">
                                    {shareLabel}
                                </span>
                            </span>
                            <span className="account-row__amount">
                                {formatCurrency(value)}
                            </span>
                            <span
                                className="account-row__chevron"
                                aria-hidden="true"
                            >
                                <Icon name="chevronRight" size={16} />
                            </span>
                        </button>
                    );
                })}
            </div>
            <button
                className="button button--on-dark balance-card__cta"
                type="button"
                onClick={onAdd}
            >
                <Icon name="plus" size={18} />
                Add transaction
            </button>
            <p className="cta-note cta-note--on-dark">
                <Icon name="shield" size={14} />
                Saved only on this device.
            </p>
        </section>
    );
}
