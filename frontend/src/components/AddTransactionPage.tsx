import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Transaction, TransactionCreate } from '../api/transaction';
import { createTransaction } from '../api/transaction';
import {
    formatAmountInput,
    getAmountCaretPosition,
    parseAmountInput,
} from '../lib/amount';
import { toLocalIsoDate } from '../lib/format';
import { Icon } from './Icon';

interface AddTransactionPageProps {
    onBack: () => void;
    onCreated: (transaction: Transaction) => void;
}

type FieldName = 'date' | 'from' | 'to' | 'amount';
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_IDS: Record<FieldName, string> = {
    date: 'tx-date',
    from: 'tx-from',
    to: 'tx-to',
    amount: 'tx-amount',
};

export function AddTransactionPage({
    onBack,
    onCreated,
}: AddTransactionPageProps) {
    const queryClient = useQueryClient();
    const dateInputRef = useRef<HTMLInputElement>(null);
    const amountInputRef = useRef<HTMLInputElement>(null);
    const [date, setDate] = useState(() => toLocalIsoDate(new Date()));
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [errors, setErrors] = useState<FieldErrors>({});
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

    const clearError = (field: FieldName) => {
        setErrors((current) => {
            if (!current[field]) return current;
            const next = { ...current };
            delete next[field];
            return next;
        });
    };

    const handleAmountChange = (event: ChangeEvent<HTMLInputElement>) => {
        const input = event.currentTarget;
        const rawValue = input.value;
        const rawCaret = input.selectionStart ?? rawValue.length;
        const formatted = formatAmountInput(rawValue);
        setAmount(formatted);
        clearError('amount');

        const nextCaret = getAmountCaretPosition(
            rawValue,
            rawCaret,
            formatted,
        );
        requestAnimationFrame(() => {
            const field = amountInputRef.current;
            if (!field) return;
            field.setSelectionRange(nextCaret, nextCaret);
        });
    };

    const openDatePicker = () => {
        const input = dateInputRef.current;
        if (!input) return;
        if (typeof input.showPicker === 'function') {
            try {
                input.showPicker();
                return;
            } catch {
                // Fall back to focusing the input below.
            }
        }
        input.focus();
    };

    const validate = (): TransactionCreate | null => {
        const nextErrors: FieldErrors = {};
        const trimmedDate = date.trim();
        const fromValue = from.trim();
        const toValue = to.trim();
        const parsedAmount = parseAmountInput(amount);

        if (!trimmedDate) {
            nextErrors.date = 'Choose a date.';
        }
        if (!fromValue) {
            nextErrors.from = 'Enter where the money is coming from.';
        }
        if (!toValue) {
            nextErrors.to = 'Enter where the money is going.';
        }
        if (
            fromValue &&
            toValue &&
            fromValue.toLowerCase() === toValue.toLowerCase()
        ) {
            nextErrors.to = 'To must be different from From.';
        }
        if (
            !amount.trim() ||
            !Number.isFinite(parsedAmount) ||
            parsedAmount <= 0
        ) {
            nextErrors.amount = 'Enter an amount greater than 0.';
        }

        setErrors(nextErrors);

        const firstInvalid = (
            ['date', 'from', 'to', 'amount'] as FieldName[]
        ).find((field) => nextErrors[field]);
        if (firstInvalid) {
            document.getElementById(FIELD_IDS[firstInvalid])?.focus();
            return null;
        }

        return {
            date: trimmedDate,
            from_account: fromValue,
            to_account: toValue,
            amount: parsedAmount,
            description: description.trim() || null,
        };
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (mutation.isPending) return;
        setFormError(null);
        const payload = validate();
        if (!payload) return;
        mutation.mutate(payload);
    };

    return (
        <main className="page">
            <button className="back-link" type="button" onClick={onBack}>
                <Icon name="arrowLeft" size={16} />
                Overview
            </button>

            <div className="page__heading add-heading">
                <h1 id="add-transaction-title">Add transaction</h1>
                <p className="page__date">
                    Record money moving between accounts
                </p>
            </div>

            <form
                className="card transaction-form"
                aria-labelledby="add-transaction-title"
                noValidate
                onSubmit={handleSubmit}
            >
                <div
                    className={`field field--date${date ? ' field--filled' : ''}${errors.date ? ' field--error' : ''}`}
                >
                    <div className="field__control">
                        <input
                            ref={dateInputRef}
                            id="tx-date"
                            className="field__input field__input--with-icon field__input--date"
                            type="date"
                            value={date}
                            onChange={(event) => {
                                setDate(event.target.value);
                                clearError('date');
                            }}
                            aria-invalid={Boolean(errors.date)}
                            aria-describedby={
                                errors.date ? 'tx-date-error' : undefined
                            }
                        />
                        <label className="field__label" htmlFor="tx-date">
                            Date
                        </label>
                        <button
                            className="field__icon-button"
                            type="button"
                            aria-label="Open date picker"
                            onClick={openDatePicker}
                        >
                            <Icon name="calendar" size={18} />
                        </button>
                    </div>
                    {errors.date ? (
                        <p className="field__error" id="tx-date-error">
                            {errors.date}
                        </p>
                    ) : null}
                </div>

                <div className="transaction-fields">
                    <div
                        className={`field${from ? ' field--filled' : ''}${errors.from ? ' field--error' : ''}`}
                    >
                        <div className="field__control">
                            <input
                                id="tx-from"
                                className="field__input"
                                type="text"
                                autoComplete="off"
                                spellCheck={false}
                                value={from}
                                onChange={(event) => {
                                    setFrom(event.target.value);
                                    clearError('from');
                                }}
                                aria-invalid={Boolean(errors.from)}
                                aria-describedby={
                                    errors.from ? 'tx-from-error' : undefined
                                }
                            />
                            <label
                                className="field__label"
                                htmlFor="tx-from"
                            >
                                From
                            </label>
                        </div>
                        {errors.from ? (
                            <p className="field__error" id="tx-from-error">
                                {errors.from}
                            </p>
                        ) : null}
                    </div>

                    <div
                        className={`field${to ? ' field--filled' : ''}${errors.to ? ' field--error' : ''}`}
                    >
                        <div className="field__control">
                            <input
                                id="tx-to"
                                className="field__input"
                                type="text"
                                autoComplete="off"
                                spellCheck={false}
                                value={to}
                                onChange={(event) => {
                                    setTo(event.target.value);
                                    clearError('to');
                                }}
                                aria-invalid={Boolean(errors.to)}
                                aria-describedby={
                                    errors.to ? 'tx-to-error' : undefined
                                }
                            />
                            <label className="field__label" htmlFor="tx-to">
                                To
                            </label>
                        </div>
                        {errors.to ? (
                            <p className="field__error" id="tx-to-error">
                                {errors.to}
                            </p>
                        ) : null}
                    </div>
                </div>

                <div
                    className={`field field--amount${amount ? ' field--filled' : ''}${errors.amount ? ' field--error' : ''}`}
                >
                    <div className="field__control">
                        <span
                            className="field__prefix"
                            aria-hidden="true"
                        >
                            ₱
                        </span>
                        <input
                            ref={amountInputRef}
                            id="tx-amount"
                            className="field__input field__input--amount"
                            type="text"
                            inputMode="decimal"
                            autoComplete="off"
                            value={amount}
                            onChange={handleAmountChange}
                            aria-invalid={Boolean(errors.amount)}
                            aria-describedby={
                                errors.amount ? 'tx-amount-error' : undefined
                            }
                        />
                        <label className="field__label" htmlFor="tx-amount">
                            Amount
                        </label>
                    </div>
                    {errors.amount ? (
                        <p className="field__error" id="tx-amount-error">
                            {errors.amount}
                        </p>
                    ) : null}
                </div>

                <div
                    className={`field${description ? ' field--filled' : ''}`}
                >
                    <div className="field__control">
                        <input
                            id="tx-description"
                            className="field__input"
                            type="text"
                            autoComplete="off"
                            value={description}
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                        />
                        <label
                            className="field__label"
                            htmlFor="tx-description"
                        >
                            Description{' '}
                            <span className="field__label-optional">
                                (optional)
                            </span>
                        </label>
                    </div>
                </div>

                {formError ? (
                    <div className="form-alert" role="alert">
                        <Icon name="alert" size={17} />
                        <span>{formError}</span>
                    </div>
                ) : null}

                <button
                    className="button transaction-form__submit"
                    type="submit"
                    disabled={mutation.isPending}
                >
                    <Icon name="check" size={18} />
                    {mutation.isPending ? 'Saving…' : 'Save transaction'}
                </button>
            </form>
        </main>
    );
}
