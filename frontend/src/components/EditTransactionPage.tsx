import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Transaction, TransactionCreate } from '../api/transaction';
import { deleteTransaction, updateTransaction } from '../api/transaction';
import { formatAmountInput } from '../lib/amount';
import { BackLink } from './BackLink';
import { ConfirmDialog } from './ConfirmDialog';
import { ErrorPanel } from './ErrorPanel';
import { Icon } from './Icon';
import { TransactionForm } from './TransactionForm';
import type { TransactionFormValues } from './TransactionForm';

interface EditTransactionPageProps {
    transaction: Transaction | null;
    isLoading: boolean;
    loadError: boolean;
    backLabel: string;
    onBack: () => void;
    onRetry: () => void;
    onSaved: (transaction: Transaction) => void;
    onDeleted: (id: number) => void;
}

function EditTransactionSkeleton() {
    return (
        <>
            <div className="page__heading add-heading">
                <div className="skeleton skeleton--edit-title" />
                <div className="skeleton skeleton--edit-sub" />
            </div>
            <section
                className="card transaction-form"
                aria-busy="true"
                aria-label="Loading transaction"
            >
                {Array.from({ length: 5 }, (_, index) => (
                    <div
                        className={`skeleton skeleton--form-row${index === 2 ? ' skeleton--form-row--amount' : ''}`}
                        key={index}
                    />
                ))}
            </section>
        </>
    );
}

export function EditTransactionPage({
    transaction,
    isLoading,
    loadError,
    backLabel,
    onBack,
    onRetry,
    onSaved,
    onDeleted,
}: EditTransactionPageProps) {
    const queryClient = useQueryClient();
    const [formError, setFormError] = useState<string | null>(null);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const deleteTriggerRef = useRef<HTMLButtonElement>(null);
    const restoreDeleteFocusRef = useRef(false);

    useEffect(() => {
        if (!confirmingDelete && restoreDeleteFocusRef.current) {
            restoreDeleteFocusRef.current = false;
            deleteTriggerRef.current?.focus();
        }
    }, [confirmingDelete]);

    const closeDeleteConfirm = () => {
        restoreDeleteFocusRef.current = true;
        setConfirmingDelete(false);
        setDeleteError(null);
    };

    const initialValues = useMemo<Partial<TransactionFormValues>>(() => {
        if (!transaction) return {};
        return {
            date: transaction.date.slice(0, 10),
            from: transaction.from_account ?? '',
            to: transaction.to_account ?? '',
            amount: formatAmountInput(transaction.amount.toFixed(2)),
            description: transaction.description ?? '',
        };
    }, [transaction]);

    const updateMutation = useMutation({
        mutationFn: (payload: TransactionCreate) =>
            updateTransaction(transaction?.id ?? 0, payload),
        onSuccess: (updated) => {
            queryClient.setQueryData<Transaction[]>(
                ['transactions'],
                (current) =>
                    current?.map((item) =>
                        item.id === updated.id ? updated : item,
                    ) ?? [updated],
            );
            void queryClient.invalidateQueries({ queryKey: ['transactions'] });
            onSaved(updated);
        },
        onError: () => {
            setFormError(
                'Couldn’t save your changes. Check that the tracker is running and try again.',
            );
        },
    });

    const deleteMutation = useMutation({
        mutationFn: () => deleteTransaction(transaction?.id ?? 0),
        onMutate: async () => {
            setDeleteError(null);
            await queryClient.cancelQueries({ queryKey: ['transactions'] });
            const previous = queryClient.getQueryData<Transaction[]>([
                'transactions',
            ]);
            const deletedId = transaction?.id;
            if (deletedId !== undefined) {
                queryClient.setQueryData<Transaction[]>(
                    ['transactions'],
                    (current) =>
                        current?.filter((item) => item.id !== deletedId) ?? [],
                );
            }
            return { previous };
        },
        onError: (_error, _variables, context) => {
            if (context?.previous) {
                queryClient.setQueryData(
                    ['transactions'],
                    context.previous,
                );
            }
            setDeleteError(
                'Couldn’t delete this transaction. Please try again.',
            );
        },
        onSuccess: () => {
            const deletedId = transaction?.id;
            onDeleted(deletedId ?? 0);
        },
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: ['transactions'] });
        },
    });

    const isBusy = updateMutation.isPending || deleteMutation.isPending;

    return (
        <main className="page">
            <BackLink label={backLabel} onClick={onBack} />

            {loadError ? (
                <ErrorPanel onRetry={onRetry} />
            ) : isLoading ? (
                <EditTransactionSkeleton />
            ) : !transaction ? (
                <div className="card empty-state" role="status">
                    <span className="empty-state__icon">
                        <Icon name="inbox" size={20} />
                    </span>
                    <h1 className="empty-state__title">
                        Transaction not found
                    </h1>
                    <p className="empty-state__text">
                        It may have been deleted, or this link is out of date.
                    </p>
                    <button className="button" type="button" onClick={onBack}>
                        {`Back to ${backLabel}`}
                    </button>
                </div>
            ) : (
                <>
                    <div className="page__heading add-heading">
                        <h1 id="edit-transaction-title">Edit transaction</h1>
                        <p className="page__date">
                            Update money moving between accounts
                        </p>
                    </div>

                    <TransactionForm
                        labelledBy="edit-transaction-title"
                        initialValues={initialValues}
                        submitLabel="Save changes"
                        isPending={isBusy}
                        submitError={formError}
                        onSubmit={(payload) => {
                            setFormError(null);
                            setDeleteError(null);
                            updateMutation.mutate(payload);
                        }}
                        footer={
                            <div className="form-delete">
                                <button
                                    ref={deleteTriggerRef}
                                    className="button button--danger-ghost"
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                        setDeleteError(null);
                                        setConfirmingDelete(true);
                                    }}
                                >
                                    Delete transaction
                                </button>
                            </div>
                        }
                    />

                    <ConfirmDialog
                        open={confirmingDelete}
                        title="Delete transaction?"
                        description="This permanently removes the transaction from your history. This can’t be undone."
                        confirmLabel="Delete transaction"
                        pendingLabel="Deleting…"
                        isPending={deleteMutation.isPending}
                        error={deleteError}
                        onCancel={closeDeleteConfirm}
                        onConfirm={() => deleteMutation.mutate()}
                    />
                </>
            )}
        </main>
    );
}
