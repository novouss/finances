import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Transaction, TransactionCreate } from '../api/transaction';
import { createTransaction } from '../api/transaction';
import { BackLink } from './BackLink';
import { TransactionForm } from './TransactionForm';

interface AddTransactionPageProps {
    initialFrom?: string;
    backLabel?: string;
    onBack: () => void;
    onCreated: (transaction: Transaction) => void;
}

export function AddTransactionPage({
    initialFrom = '',
    backLabel = 'Overview',
    onBack,
    onCreated,
}: AddTransactionPageProps) {
    const queryClient = useQueryClient();
    const [formError, setFormError] = useState<string | null>(null);

    const mutation = useMutation({
        mutationFn: (payload: TransactionCreate) => createTransaction(payload),
        onSuccess: (transaction) => {
            queryClient.setQueryData<Transaction[]>(
                ['transactions'],
                (current) => [transaction, ...(current ?? [])],
            );
            void queryClient.invalidateQueries({ queryKey: ['transactions'] });
            onCreated(transaction);
        },
        onError: () => {
            setFormError(
                'Couldn’t save the transaction. Check that the tracker is running and try again.',
            );
        },
    });

    return (
        <main className="page">
            <BackLink label={backLabel} onClick={onBack} />

            <div className="page__heading add-heading">
                <h1 id="add-transaction-title">Add transaction</h1>
                <p className="page__date">
                    Record money moving between accounts
                </p>
            </div>

            <TransactionForm
                labelledBy="add-transaction-title"
                initialValues={{ from: initialFrom }}
                submitLabel="Save transaction"
                isPending={mutation.isPending}
                submitError={formError}
                onSubmit={(payload) => {
                    setFormError(null);
                    mutation.mutate(payload);
                }}
            />
        </main>
    );
}
