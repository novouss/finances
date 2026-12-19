import { Icon } from './Icon';

interface BackLinkProps {
    label: string;
    onClick: () => void;
}

export function BackLink({ label, onClick }: BackLinkProps) {
    return (
        <button className="back-link" type="button" onClick={onClick}>
            <Icon name="arrowLeft" size={16} />
            {label}
        </button>
    );
}
