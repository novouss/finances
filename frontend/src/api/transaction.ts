import { apiGet } from './client';

export const getHealth = () => apiGet('/health');
export const getAccountRating = ({
    account,
    date_from,
    date_to,
}: {
    account: string;
    date_from?: string;
    date_to?: string;
}) =>
    apiGet('/transactions/rating', {
        from_account: account,
        date_from: date_from,
        date_to: date_to,
    });
export const getAccountSummary = ({
    account,
    date_from,
    date_to,
}: {
    account: string;
    date_from?: string;
    date_to?: string;
}) =>
    apiGet('/transactions/summary', {
        from_account: account,
        date_from: date_from,
        date_to: date_to,
    });
export const getTransactions = (id: number) => apiGet(`/transactions/id/${id}`);
