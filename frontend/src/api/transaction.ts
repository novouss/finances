import { apiDelete, apiGet, apiPatch, apiPost } from './client';

export interface Transaction {
    id: number;
    date: string;
    created_at: string;
    modified_at: string;
    from_account: string | null;
    to_account: string | null;
    amount: number;
    description: string | null;
}

export interface TransactionCreate {
    date: string;
    from_account: string | null;
    to_account: string | null;
    amount: number;
    description?: string | null;
}

export type TransactionUpdate = Partial<TransactionCreate>;

export interface TransactionFilters {
    from_account?: string;
    to_account?: string;
    date_from?: string;
    date_to?: string;
    sort_by?: 'date' | 'created_at' | 'modified_at';
    sort_order?: 'ASC' | 'DESC';
    offset?: number;
    limit?: number;
}

export interface AccountSummary {
    balance: number;
    sum_income: number;
    avg_income: number;
    min_income: number;
    max_income: number;
    sum_expense: number;
    avg_expense: number;
    min_expense: number;
    max_expense: number;
    date_from: string;
    date_to: string;
}

export const getHealth = () => apiGet<{ status: string }>('/health');

export const getAccountSummary = ({
    account,
    date_from,
    date_to,
}: {
    account: string;
    date_from?: string;
    date_to?: string;
}) =>
    apiGet<AccountSummary>('/transactions/summary', {
        from_account: account,
        date_from,
        date_to,
    });

export const listTransactions = (filters: TransactionFilters = {}) =>
    apiGet<Transaction[]>('/transactions', {
        from_account: filters.from_account,
        to_account: filters.to_account,
        date_from: filters.date_from,
        date_to: filters.date_to,
        sort_by: filters.sort_by,
        sort_order: filters.sort_order,
        offset: filters.offset,
        limit: filters.limit,
    });

export const getTransaction = (id: number) =>
    apiGet<Transaction>(`/transactions/id/${id}`);

export const createTransaction = (data: TransactionCreate) =>
    apiPost<Transaction>('/transactions', {
        date: data.date,
        from_account: data.from_account,
        to_account: data.to_account,
        amount: data.amount,
        description: data.description ?? null,
    });

export const updateTransaction = (id: number, data: TransactionUpdate) => {
    const payload: Record<string, unknown> = {};
    if (data.date !== undefined) payload.date = data.date;
    if (data.from_account !== undefined)
        payload.from_account = data.from_account;
    if (data.to_account !== undefined) payload.to_account = data.to_account;
    if (data.amount !== undefined) payload.amount = data.amount;
    if (data.description !== undefined)
        payload.description = data.description ?? '';
    return apiPatch<Transaction>(`/transactions/id/${id}`, payload);
};

export const deleteTransaction = (id: number) =>
    apiDelete(`/transactions/id/${id}`);
