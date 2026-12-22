import { Icon } from './Icon';

interface ErrorPanelProps {
    onRetry: () => void;
}

export function ErrorPanel({ onRetry }: ErrorPanelProps) {
    return (
        <div className="card error-card" role="alert">
            <span className="error-card__icon">
                <Icon name="alert" size={22} />
            </span>
            <h2 className="error-card__title">Can’t load your transactions</h2>
            <p className="error-card__text">
                The tracker isn’t responding. Make sure it’s running, then try
                again.
            </p>
            <button className="button" type="button" onClick={onRetry}>
                <Icon name="refresh" size={16} />
                Try again
            </button>
        </div>
    );
}
