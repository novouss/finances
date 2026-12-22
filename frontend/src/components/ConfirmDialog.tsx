import { useEffect, useId, useRef } from 'react';
import { Icon } from './Icon';

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    pendingLabel: string;
    isPending: boolean;
    error?: string | null;
    onCancel: () => void;
    onConfirm: () => void;
}

export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel,
    pendingLabel,
    isPending,
    error,
    onCancel,
    onConfirm,
}: ConfirmDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open) {
            if (!dialog.open) dialog.showModal();
            cancelRef.current?.focus();
        } else if (dialog.open) {
            dialog.close();
        }
    }, [open]);

    return (
        <dialog
            ref={dialogRef}
            className="modal"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onCancel={(event) => {
                event.preventDefault();
                if (!isPending) onCancel();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget && !isPending) {
                    onCancel();
                }
            }}
        >
            <div className="modal__body">
                <span className="modal__icon" aria-hidden="true">
                    <Icon name="alert" size={20} />
                </span>
                <h2 className="modal__title" id={titleId}>
                    {title}
                </h2>
                <p className="modal__text" id={descriptionId}>
                    {description}
                </p>
                {error ? (
                    <div className="form-alert" role="alert">
                        <Icon name="alert" size={17} />
                        <span>{error}</span>
                    </div>
                ) : null}
                <div className="modal__actions">
                    <button
                        ref={cancelRef}
                        className="button button--ghost"
                        type="button"
                        disabled={isPending}
                        onClick={onCancel}
                    >
                        Cancel
                    </button>
                    <button
                        className="button button--danger"
                        type="button"
                        disabled={isPending}
                        onClick={onConfirm}
                    >
                        {isPending ? pendingLabel : confirmLabel}
                    </button>
                </div>
            </div>
        </dialog>
    );
}
