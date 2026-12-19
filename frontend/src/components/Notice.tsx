import { Icon } from './Icon';

interface NoticeProps {
    message: string;
    onDismiss: () => void;
}

export function Notice({ message, onDismiss }: NoticeProps) {
    return (
        <div className="notice" role="status">
            <span className="notice__icon">
                <Icon name="check" size={16} />
            </span>
            <span className="notice__text">{message}</span>
            <button
                className="notice__close"
                type="button"
                aria-label="Dismiss notification"
                onClick={onDismiss}
            >
                <Icon name="close" size={16} />
            </button>
        </div>
    );
}
