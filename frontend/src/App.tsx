import { getAccountRating, getAccountSummary } from './api/transaction';
import './App.css';
import { useQuery } from '@tanstack/react-query';
import { HealthIndicator } from './components/HealthIndicator';
import { TableRowSmall } from './components/TableRowSmall';

function App() {
    const { data: summaryData, isLoading: isSummaryLoading } = useQuery({
        queryKey: ['summary', 'Allowance'],
        queryFn: () =>
            getAccountSummary({
                account: 'Allowance',
            }),
    });
    const { data: ratingData, isLoading: isRatingLoading } = useQuery({
        queryKey: ['rating', 'Allowance'],
        queryFn: () =>
            getAccountRating({
                account: 'Allowance',
            }),
    });

    const ratingText = [
        "You're doing exceptional!",
        "You're doing great!",
        "You're on track!",
        "You're going to have to save a bit!",
        "You're spending too much!",
    ];
    const ratingColor = ['#ef4444', '#f97316', '#eab308', '#4ade80', '#22c55e'];
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1.75rem',
                padding: '0.50rem 0.75rem',
            }}
        >
            <HealthIndicator />
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        padding: '1.25rem 1.75rem',
                        border: '1px solid gray',
                        borderRadius: '0.5rem',
                    }}
                >
                    <div style={{ fontSize: '1rem' }}>Your balance</div>
                    <div style={{ fontSize: '2.25rem' }}>
                        {isSummaryLoading
                            ? '...'
                            : (summaryData?.balance ?? '0.00')}
                    </div>
                    <div
                        style={{
                            fontSize: '0.75rem',
                            fontWeight: '500',
                            color: ratingColor[ratingData?.rating],
                        }}
                    >
                        {ratingText[ratingData?.rating]}
                    </div>
                </div>
                <div
                    style={{
                        display: 'flex',
                        overflowY: 'auto',
                        flexWrap: 'nowrap',
                        gap: '0.50rem',
                    }}
                >
                    <div
                        style={{
                            flexShrink: '0',
                            minWidth: '50px',
                            padding: '0.75rem 1.25rem',
                            border: '1px solid gray',
                            borderRadius: '2rem',
                            backgroundColor: 'black',
                            color: 'white',
                            display: 'flex',
                            justifyContent: 'center',
                            cursor: 'pointer',
                        }}
                    >
                        Scan
                    </div>
                    <div
                        style={{
                            flexShrink: '0',
                            minWidth: '50px',
                            padding: '0.75rem 1.25rem',
                            border: '1px solid gray',
                            borderRadius: '2rem',
                            backgroundColor: 'white',
                            color: 'black',
                            display: 'flex',
                            justifyContent: 'center',
                            cursor: 'pointer',
                        }}
                    >
                        Send
                    </div>
                    <div
                        style={{
                            flexShrink: '0',
                            minWidth: '50px',
                            padding: '0.75rem 1.25rem',
                            border: '1px solid gray',
                            borderRadius: '2rem',
                            backgroundColor: 'white',
                            color: 'black',
                            display: 'flex',
                            justifyContent: 'center',
                            cursor: 'pointer',
                        }}
                    >
                        Add money
                    </div>
                    <div
                        style={{
                            flexShrink: '0',
                            minWidth: '50px',
                            padding: '0.75rem 1.25rem',
                            border: '1px solid gray',
                            borderRadius: '2rem',
                            backgroundColor: 'white',
                            color: 'black',
                            display: 'flex',
                            justifyContent: 'center',
                            cursor: 'pointer',
                        }}
                    >
                        Request
                    </div>
                </div>
            </div>
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1.50rem',
                }}
            >
                <div style={{ fontSize: '1.25rem' }}>Transactions</div>
                <TableRowSmall />
                <TableRowSmall />
                <TableRowSmall />
            </div>
        </div>
    );
}

export default App;
