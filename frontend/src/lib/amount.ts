export function formatAmountInput(value: string): string {
    const cleaned = value.replace(/[^\d.]/g, '');
    if (!cleaned) return '';

    const [rawWhole = '', ...decimalParts] = cleaned.split('.');
    const normalizedWhole = rawWhole.replace(/^0+(?=\d)/, '');
    const groupedWhole = normalizedWhole.replace(
        /\B(?=(\d{3})+(?!\d))/g,
        ',',
    );

    if (decimalParts.length === 0) return groupedWhole;

    const decimal = decimalParts.join('').slice(0, 2);
    return `${groupedWhole}.${decimal}`;
}

export function parseAmountInput(value: string): number {
    const cleaned = value.replace(/,/g, '').trim();
    if (!cleaned) return Number.NaN;
    return Number(cleaned);
}

export function getAmountCaretPosition(
    rawValue: string,
    rawCaret: number,
    formattedValue: string,
): number {
    const rawBefore = rawValue.slice(0, rawCaret).replace(/,/g, '');
    let seen = 0;
    let index = 0;

    while (index < formattedValue.length && seen < rawBefore.length) {
        if (formattedValue[index] !== ',') seen += 1;
        index += 1;
    }

    if (rawValue[rawCaret - 1] === ',' && formattedValue[index] === ',') {
        index += 1;
    }

    return index;
}
