import { useMemo } from 'react';
import type { Transaction } from '../api/transaction';
import { computeBalances } from '../lib/analytics';
import type { TrackedAccount } from '../lib/accounts';
import { formatCurrency } from '../lib/format';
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
}: AccountPageProps) {
    const { balance, accountTransactions } = useMemo(() => {
        const { balances } = computeBalances(transactions);
        return {
            balance: balances[account.key],
            accountTransactions: transactions.filter(
                (transaction) =>
                    transaction.from_account === account.key ||
                    transaction.to_account === account.key,
            ),
        };
    }, [account.key, transactions]);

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
                        <span className="account-hero__icon">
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
                                    className="skeleton skeleton--dark"
                                    aria-hidden="true"
                                    style={{
                                        width: 190,
                                        maxWidth: '80%',
                                        height: 40,
                                        marginTop: 10,
                                        borderRadius: 12,
                                    }}
                                />
                                <div
                                    className="skeleton skeleton--dark"
                                    aria-hidden="true"
                                    style={{
                                        width: 110,
                                        height: 10,
                                        marginTop: 10,
                                    }}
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
                            </>
                        )}

                        <button
                            className="balance-card__cta account-hero__cta"
                            type="button"
                            onClick={onAdd}
                        >
                            <Icon name="plus" size={18} />
                            Add transaction
                        </button>
                    </section>

                    <TransactionsCard
                        transactions={accountTransactions}
                        isLoading={isLoading}
                        focusAccount={account.key}
                        emptyTitle="No transactions yet"
                        emptyText="Transactions involving this account will appear here once you add them."
                    />

                    <PurchasesChart
                        transactions={transactions}
                        isLoading={isLoading}
                        account={account.key}
                    />
                </div>
            )}
        </main>
    );
}
