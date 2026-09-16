import { getAccountSummary } from './api/transaction';
import './App.css';
import { useQuery } from '@tanstack/react-query';
import { HealthIndicator } from './components/HealthIndicator';

function App() {
    const { data: summaryData, isLoading: isSummaryLoading } = useQuery({
        queryKey: ['summary', 'Allowance'],
        queryFn: () =>
            getAccountSummary({
                account: 'Allowance',
                from_date: '',
                to_date: '',
            }),
    });
    return (
        <div
            style={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            <HealthIndicator />
            <div
                style={{
                    padding: '1.25rem 1.75rem',
                    border: '1px solid gray',
                    borderRadius: '0.5rem',
                }}
            >
                <div style={{ fontSize: '1rem' }}>Your balance</div>
                <div style={{ fontSize: '2rem' }}>
                    {isSummaryLoading
                        ? '...'
                        : (summaryData?.balance ?? '0.00')}
                </div>
                <div style={{ fontSize: '0.75rem' }}>You're doing well!</div>
            </div>
        </div>
    );
}

export default App;
