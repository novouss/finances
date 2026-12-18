import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Transaction } from './api/transaction';
import { listTransactions } from './api/transaction';
import './App.css';
import { AddTransactionPage } from './components/AddTransactionPage';
import { BalanceCard } from './components/BalanceCard';
import { Icon } from './components/Icon';
import { PurchasesChart } from './components/PurchasesChart';
import { TransactionsCard } from './components/TransactionsCard';
import { formatCurrency, formatPageDate } from './lib/format';

const EMPTY_TRANSACTIONS: Transaction[] = [];

type View = 'overview' | 'add';

function getViewFromHash(): View {
    return window.location.hash === '#add' ? 'add' : 'overview';
}

function App() {
    const [view, setView] = useState<View>(() => getViewFromHash());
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
        const syncView = () => setView(getViewFromHash());
        window.addEventListener('hashchange', syncView);
        window.addEventListener('popstate', syncView);
        return () => {
            window.removeEventListener('hashchange', syncView);
            window.removeEventListener('popstate', syncView);
        };
    }, []);

    const navigate = (nextView: View) => {
        if (nextView === 'add') {
            setNotice(null);
        }
        const nextHash = nextView === 'add' ? '#add' : '#/';
        if (window.location.hash !== nextHash) {
            window.location.hash = nextHash;
        }
        setView(nextView);
    };

    const handleCreated = (transaction: Transaction) => {
        setNotice(
            `Transaction recorded — ${formatCurrency(transaction.amount)} from ${transaction.from_account ?? 'External'} to ${transaction.to_account ?? 'External'}.`,
        );
        navigate('overview');
    };

    const transactions = data ?? EMPTY_TRANSACTIONS;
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

            {view === 'add' ? (
                <AddTransactionPage
                    onBack={() => navigate('overview')}
                    onCreated={handleCreated}
                />
            ) : (
                <main className="page">
                    <div className="page__heading">
                        <h1>Overview</h1>
                        <p className="page__date">{formatPageDate(today)}</p>
                    </div>

                    {notice ? (
                        <div className="notice" role="status">
                            <span className="notice__icon">
                                <Icon name="check" size={16} />
                            </span>
                            <span className="notice__text">{notice}</span>
                            <button
                                className="notice__close"
                                type="button"
                                aria-label="Dismiss notification"
                                onClick={() => setNotice(null)}
                            >
                                <Icon name="close" size={16} />
                            </button>
                        </div>
                    ) : null}

                    {isError && !data ? (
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
                                onAdd={() => navigate('add')}
                            />
                            <PurchasesChart
                                transactions={transactions}
                                isLoading={isLoading}
                            />
                            <TransactionsCard
                                transactions={transactions}
                                isLoading={isLoading}
                            />
                        </div>
                    )}
                </main>
            )}

            <footer className="footer">
                Your data stays on this device.
            </footer>
        </div>
    );
}

function ErrorPanel({ onRetry }: { onRetry: () => void }) {
    return (
        <div className="card error-card" role="alert">
            <span className="error-card__icon">
                <Icon name="alert" size={22} />
            </span>
            <h2 className="error-card__title">Can’t reach your tracker</h2>
            <p className="error-card__text">
                Make sure the local backend is running on port 8000, then try
                again.
            </p>
            <button className="button" type="button" onClick={onRetry}>
                <Icon name="refresh" size={16} />
                Try again
            </button>
        </div>
    );
}

export default App;
