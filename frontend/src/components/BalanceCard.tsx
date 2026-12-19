import { useMemo } from 'react';
import type { Transaction } from '../api/transaction';
import { computeBalances } from '../lib/analytics';
import type { AccountKey } from '../lib/accounts';
import { TRACKED_ACCOUNTS } from '../lib/accounts';
import { formatCurrency } from '../lib/format';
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

    if (isLoading) {
        return (
            <section
                className="balance-card"
                aria-busy="true"
                aria-label="Loading balance"
            >
                <div
                    className="skeleton skeleton--dark"
                    style={{ width: 96, height: 12 }}
                />
                <div
                    className="skeleton skeleton--dark"
                    style={{
                        width: 230,
                        maxWidth: '78%',
                        height: 48,
                        marginTop: 14,
                        borderRadius: 12,
                    }}
                />
                <div
                    className="skeleton skeleton--dark"
                    style={{ width: 130, height: 10, marginTop: 12 }}
                />
                <div className="balance-card__rows">
                    {TRACKED_ACCOUNTS.map((account) => (
                        <div className="account-row" key={account.key}>
                            <span
                                className="skeleton skeleton--dark"
                                style={{
                                    width: 34,
                                    height: 34,
                                    borderRadius: 10,
                                }}
                            />
                            <div className="account-row__meta">
                                <div
                                    className="skeleton skeleton--dark"
                                    style={{ width: '55%', height: 10 }}
                                />
                                <div
                                    className="skeleton skeleton--dark"
                                    style={{
                                        width: '35%',
                                        height: 8,
                                        marginTop: 7,
                                    }}
                                />
                            </div>
                            <div
                                className="skeleton skeleton--dark"
                                style={{ width: 76, height: 12 }}
                            />
                        </div>
                    ))}
                </div>
            </section>
        );
    }

    return (
        <section className="balance-card" aria-label="Total balance">
            <div className="balance-card__eyebrow">Total balance</div>
            <div className="balance-card__total">{formatCurrency(total)}</div>
            <div className="balance-card__sub">
                Across {TRACKED_ACCOUNTS.length} accounts
            </div>
            <div className="balance-card__rows">
                {TRACKED_ACCOUNTS.map((account) => {
                    const value = balances[account.key];
                    let shareLabel = 'No balance';
                    if (value < 0) {
                        shareLabel = 'Overspent';
                    } else if (total > 0 && value > 0) {
                        shareLabel = `${Math.round((value / total) * 100)}% of total`;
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
            <button className="balance-card__cta" type="button" onClick={onAdd}>
                <Icon name="plus" size={18} />
                Add transaction
            </button>
        </section>
    );
}
