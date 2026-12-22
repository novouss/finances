import { useMemo } from 'react';
import type { Transaction } from '../api/transaction';
import { computeBalances, computeRecentChange } from '../lib/analytics';
import type { TrackedAccount } from '../lib/accounts';
import { formatCurrency, formatSignedCurrency } from '../lib/format';
import { BackLink } from './BackLink';
import { ErrorPanel } from './ErrorPanel';
import { Icon } from './Icon';
import { Notice } from './Notice';
import { PurchasesChart } from './PurchasesChart';
import { TransactionsCard } from './TransactionsCard';

interface AccountPageProps {
    account: TrackedAccount;
    transactions: Transaction[];
    isLoading: boolean;
    loadError: boolean;
    notice: string | null;
    onDismissNotice: () => void;
    onRetry: () => void;
    onBack: () => void;
    onAdd: () => void;
    onSelectTransaction: (transaction: Transaction) => void;
}

export function AccountPage({
    account,
    transactions,
    isLoading,
    loadError,
    notice,
    onDismissNotice,
    onRetry,
    onBack,
    onAdd,
    onSelectTransaction,
}: AccountPageProps) {
    const { balance, recentChange, accountTransactions } = useMemo(() => {
        const { balances } = computeBalances(transactions);
        return {
            balance: balances[account.key],
            recentChange: computeRecentChange(
                transactions,
                30,
                account.key,
            ),
            accountTransactions: transactions.filter(
                (transaction) =>
                    transaction.from_account === account.key ||
                    transaction.to_account === account.key,
            ),
        };
    }, [account.key, transactions]);

    const deltaTone =
        recentChange > 0
            ? 'is-positive'
            : recentChange < 0
              ? 'is-negative'
              : 'is-neutral';

    return (
        <main className="page">
            <BackLink label="Overview" onClick={onBack} />

            {notice ? (
                <Notice message={notice} onDismiss={onDismissNotice} />
            ) : null}

            {loadError ? (
                <ErrorPanel onRetry={onRetry} />
            ) : (
                <div className="stack">
                    <section
                        className="balance-card account-hero"
                        aria-labelledby="account-hero-name"
                        aria-busy={isLoading || undefined}
                    >
                        <span className="account-hero__icon" aria-hidden="true">
                            <Icon name={account.icon} size={22} />
                        </span>
                        <h1
                            className="account-hero__name"
                            id="account-hero-name"
                        >
                            {account.label}
                        </h1>

                        {isLoading ? (
                            <>
                                <div
                                    className="skeleton skeleton--dark skeleton--hero-balance"
                                    aria-hidden="true"
                                />
                                <div
                                    className="skeleton skeleton--dark skeleton--hero-caption"
                                    aria-hidden="true"
                                />
                            </>
                        ) : (
                            <>
                                <div className="account-hero__balance">
                                    {formatCurrency(balance)}
                                </div>
                                <div className="account-hero__caption">
                                    Current balance
                                </div>
                                <p
                                    className={`metric-delta metric-delta--on-dark account-hero__delta ${deltaTone}`}
                                >
                                    <Icon
                                        name={
                                            recentChange < 0
                                                ? 'arrowDown'
                                                : 'arrowUp'
                                        }
                                        size={14}
                                    />
                                    <span>
                                        {formatSignedCurrency(recentChange)}
                                    </span>
                                    <span className="metric-delta__period">
                                        vs 30 days ago
                                    </span>
                                </p>
                            </>
                        )}

                        <button
                            className="button button--on-dark balance-card__cta account-hero__cta"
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

                    <div className="account-grid">
                        <PurchasesChart
                            transactions={transactions}
                            isLoading={isLoading}
                            account={account.key}
                        />

                        <TransactionsCard
                            transactions={accountTransactions}
                            isLoading={isLoading}
                            onSelectTransaction={onSelectTransaction}
                            focusAccount={account.key}
                            emptyTitle="No transactions yet"
                            emptyText="Transactions involving this account will appear here once you add them."
                        />
                    </div>
                </div>
            )}
        </main>
    );
}
