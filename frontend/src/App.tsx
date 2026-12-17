import { useQuery } from '@tanstack/react-query';
import type { Transaction } from './api/transaction';
import { listTransactions } from './api/transaction';
import './App.css';
import { BalanceCard } from './components/BalanceCard';
import { Icon } from './components/Icon';
import { PurchasesChart } from './components/PurchasesChart';
import { TransactionsCard } from './components/TransactionsCard';
import { formatPageDate } from './lib/format';

const EMPTY_TRANSACTIONS: Transaction[] = [];

function App() {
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

    const transactions = data ?? EMPTY_TRANSACTIONS;
    const today = new Date();

    return (
        <div className="app">
            <header className="topbar">
                <a className="brand" href="/" aria-label="Finances home">
                    <span className="brand__mark">
                        <Icon name="wallet" size={19} />
                    </span>
                    <span className="brand__name">finances</span>
                </a>
                <span className="avatar" aria-hidden="true">
                    N
                </span>
            </header>

            <main className="page">
                <div className="page__heading">
                    <h1>Overview</h1>
                    <p className="page__date">{formatPageDate(today)}</p>
                </div>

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
