import type { ReactNode } from 'react';
import type { IconName } from '../lib/icons';

const paths: Record<IconName, ReactNode> = {
    wallet: (
        <>
            <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H18a2 2 0 0 1 2 2v1" />
            <path d="M4 8.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
            <path d="M20 10h-4a2 2 0 0 0 0 4h4v-4Z" />
        </>
    ),
    shield: (
        <>
            <path d="M12 3 5 6v5c0 4.4 2.9 7.5 7 9 4.1-1.5 7-4.6 7-9V6l-7-3Z" />
            <path d="m9.2 11.7 1.9 1.9 3.7-3.8" />
        </>
    ),
    vault: (
        <>
            <rect x="3" y="5" width="18" height="15" rx="2.5" />
            <path d="M3 9.5h18" />
            <circle cx="12" cy="14.5" r="2.6" />
            <path d="M12 14.5h.01" />
        </>
    ),
    receipt: (
        <>
            <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
            <path d="M9 8h6" />
            <path d="M9 12h6" />
            <path d="M9 16h3.5" />
        </>
    ),
    search: (
        <>
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
        </>
    ),
    swap: (
        <>
            <path d="M4 8h13" />
            <path d="m14 5 3 3-3 3" />
            <path d="M20 16H7" />
            <path d="m10 13-3 3 3 3" />
        </>
    ),
    inbox: (
        <>
            <path d="M4 13h4l1.8 2.8h4.4L16 13h4" />
            <path d="M5.8 5h12.4L21 13v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4L5.8 5Z" />
        </>
    ),
    alert: (
        <>
            <path d="M12 4 3 20h18L12 4Z" />
            <path d="M12 10v4" />
            <path d="M12 17h.01" />
        </>
    ),
    refresh: (
        <>
            <path d="M20 11a8 8 0 1 0-2.3 5.7" />
            <path d="M20 4v7h-7" />
        </>
    ),
    trend: (
        <>
            <path d="M4 17 10 11l4 4 6-7" />
            <path d="M15 8h5v5" />
        </>
    ),
    plus: (
        <>
            <path d="M12 5v14" />
            <path d="M5 12h14" />
        </>
    ),
    arrowLeft: (
        <>
            <path d="M19 12H5" />
            <path d="m11 18-6-6 6-6" />
        </>
    ),
    chevronRight: <path d="m9 6 6 6-6 6" />,
    check: <path d="m5 12 4.5 4.5L19 7" />,
    close: (
        <>
            <path d="m6 6 12 12" />
            <path d="m18 6-12 12" />
        </>
    ),
    calendar: (
        <>
            <rect x="3.5" y="4.5" width="17" height="16" rx="3" />
            <path d="M8 3v3" />
            <path d="M16 3v3" />
            <path d="M3.5 9.5h17" />
        </>
    ),
    sort: (
        <>
            <path d="M7 4v16" />
            <path d="m3 8 4-4 4 4" />
            <path d="M17 20V4" />
            <path d="m13 16 4 4 4-4" />
        </>
    ),
    filter: (
        <>
            <path d="M4 5h16l-6.5 7.5V19l-3 1v-7.5L4 5Z" />
        </>
    ),
    sun: (
        <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.9 4.9 1.4 1.4" />
            <path d="m17.7 17.7 1.4 1.4" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m4.9 19.1 1.4-1.4" />
            <path d="m17.7 6.3 1.4-1.4" />
        </>
    ),
    moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
    arrowUp: (
        <>
            <path d="M12 19V5" />
            <path d="m6 11 6-6 6 6" />
        </>
    ),
    arrowDown: (
        <>
            <path d="M12 5v14" />
            <path d="m18 13-6 6-6-6" />
        </>
    ),
};

interface IconProps {
    name: IconName;
    size?: number;
    className?: string;
}

export function Icon({ name, size = 20, className }: IconProps) {
    return (
        <svg
            className={className}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
        >
            {paths[name]}
        </svg>
    );
}
