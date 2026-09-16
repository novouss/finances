import { getHealth } from '../api/transaction';
import { useQuery } from '@tanstack/react-query';

export function HealthIndicator() {
    const { isLoading, isError } = useQuery({
        queryKey: ['health'],
        queryFn: getHealth,
    });

    const color = isLoading ? '#9ca3af' : isError ? '#ef4444' : '#22c55e';
    const label = isLoading
        ? 'Checking...'
        : isError
          ? 'API error'
          : 'API connected';

    return (
        <div
            style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.75rem',
                color,
            }}
        >
            <div
                style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    backgroundColor: color,
                }}
            />
            {label}
        </div>
    );
}
