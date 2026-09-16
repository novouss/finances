import { apiGet } from './client';

export const getHealth = () => apiGet('/health');
export const getAccountSummary = ({
    account,
    from_date,
    to_date,
}: {
    account: string;
    from_date?: string;
    to_date?: string;
}) =>
    apiGet('/transactions/summary', {
        from_account: account,
        date_from: from_date,
        date_to: to_date,
    });
export const getTransactions = (id: number) => apiGet(`/transactions/id/${id}`);
