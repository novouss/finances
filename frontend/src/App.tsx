import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Transaction } from './api/transaction';
import { listTransactions } from './api/transaction';
import './App.css';
import { AccountPage } from './components/AccountPage';
import { AddTransactionPage } from './components/AddTransactionPage';
import { BalanceCard } from './components/BalanceCard';
import { ErrorPanel } from './components/ErrorPanel';
import { Icon } from './components/Icon';
import { Notice } from './components/Notice';
import { TransactionsCard } from './components/TransactionsCard';
import type { AccountKey } from './lib/accounts';
import { isTrackedAccount, TRACKED_ACCOUNTS } from './lib/accounts';
import { formatCurrency, formatPageDate } from './lib/format';

const EMPTY_TRANSACTIONS: Transaction[] = [];
const OVERVIEW_HASH = '#/';

type View =
    | { name: 'overview' }
    | { name: 'add'; fromAccount: AccountKey | null }
    | { name: 'account'; account: AccountKey };

function getAccountHash(account: AccountKey): string {
    return `#/account/${encodeURIComponent(account)}`;
}

function getAddHash(fromAccount: AccountKey | null = null): string {
    return fromAccount
        ? `#add?from=${encodeURIComponent(fromAccount)}`
        : '#add';
}

function getViewFromHash(hash: string): View {
    if (hash === '#add' || hash.startsWith('#add?')) {
        let fromAccount: AccountKey | null = null;
        const queryIndex = hash.indexOf('?');
        if (queryIndex >= 0) {
            const candidate = new URLSearchParams(
                hash.slice(queryIndex + 1),
            ).get('from');
            if (isTrackedAccount(candidate)) fromAccount = candidate;
        }
        return { name: 'add', fromAccount };
    }

    if (hash.startsWith('#/account/')) {
        try {
            const key = decodeURIComponent(hash.slice('#/account/'.length));
            if (isTrackedAccount(key)) {
                return { name: 'account', account: key };
            }
        } catch {
            // Malformed escape falls back to the overview.
        }
    }

    return { name: 'overview' };
}

function App() {
    const [view, setView] = useState<View>(() =>
        getViewFromHash(window.location.hash),
    );
    const [notice, setNotice] = useState<string | null>(null);

    const { data, isLoading, isError, refetch } = useQuery<Transaction[]>({
        queryKey: ['transactions'],
        queryFn: () =>
            listTransactions({
                sort_by: 'date',
                sort_order: 'DESC',
                limit: -1,
            }),
        staleTime: 30_000,
    });

    useEffect(() => {
        const syncView = () => setView(getViewFromHash(window.location.hash));
        window.addEventListener('hashchange', syncView);
        window.addEventListener('popstate', syncView);
        return () => {
            window.removeEventListener('hashchange', syncView);
            window.removeEventListener('popstate', syncView);
        };
    }, []);

    const navigate = (hash: string) => {
        if (window.location.hash !== hash) {
            window.location.hash = hash;
        }
        setView(getViewFromHash(hash));
    };

    const openAdd = (fromAccount: AccountKey | null = null) => {
        setNotice(null);
        navigate(getAddHash(fromAccount));
    };

    const addFromAccount = view.name === 'add' ? view.fromAccount : null;

    const handleCreated = (transaction: Transaction) => {
        setNotice(
            `Transaction recorded — ${formatCurrency(transaction.amount)} from ${transaction.from_account ?? 'External'} to ${transaction.to_account ?? 'External'}.`,
        );
        navigate(
            addFromAccount ? getAccountHash(addFromAccount) : OVERVIEW_HASH,
        );
    };

    const activeAccount =
        view.name === 'account'
            ? (TRACKED_ACCOUNTS.find(
                  (account) => account.key === view.account,
              ) ?? null)
            : null;

    const transactions = data ?? EMPTY_TRANSACTIONS;
    const loadError = isError && !data;
    const today = new Date();

    return (
        <div className="app">
            <header className="topbar">
                <a className="brand" href="#/" aria-label="Finances home">
                    <span className="brand__mark">
                        <Icon name="wallet" size={19} />
                    </span>
                    <span className="brand__name">finances</span>
                </a>
            </header>

            {view.name === 'add' ? (
                <AddTransactionPage
                    key={addFromAccount ?? 'overview'}
                    initialFrom={addFromAccount ?? undefined}
                    backLabel={addFromAccount ?? 'Overview'}
                    onBack={() =>
                        navigate(
                            addFromAccount
                                ? getAccountHash(addFromAccount)
                                : OVERVIEW_HASH,
                        )
                    }
                    onCreated={handleCreated}
                />
            ) : view.name === 'account' && activeAccount ? (
                <AccountPage
                    account={activeAccount}
                    transactions={transactions}
                    isLoading={isLoading}
                    loadError={loadError}
                    notice={notice}
                    onDismissNotice={() => setNotice(null)}
                    onRetry={() => {
                        void refetch();
                    }}
                    onBack={() => navigate(OVERVIEW_HASH)}
                    onAdd={() => openAdd(activeAccount.key)}
                />
            ) : (
                <main className="page">
                    <div className="page__heading">
                        <h1>Overview</h1>
                        <p className="page__date">{formatPageDate(today)}</p>
                    </div>

                    {notice ? (
                        <Notice
                            message={notice}
                            onDismiss={() => setNotice(null)}
                        />
                    ) : null}

                    {loadError ? (
                        <ErrorPanel
                            onRetry={() => {
                                void refetch();
                            }}
                        />
                    ) : (
                        <div className="stack">
                            <BalanceCard
                                transactions={transactions}
                                isLoading={isLoading}
                                onAdd={() => openAdd(null)}
                                onSelectAccount={(account) =>
                                    navigate(getAccountHash(account))
                                }
                            />
                            <TransactionsCard
                                transactions={transactions}
                                isLoading={isLoading}
                            />
                        </div>
                    )}
                </main>
            )}

            <footer className="footer">Your data stays on this device.</footer>
        </div>
    );
}

export default App;
