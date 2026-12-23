import type { Transaction } from '../api/transaction';
import {
    getRangeStart,
    parseTransactionDate,
    type RangeKey,
} from './analytics';

export const DEFAULT_MAX_FLOW_ACCOUNTS = 6;

export interface CashFlowNode {
    id: string;
    label: string;
    total: number;
    isOther: boolean;
    hiddenCount: number;
}

export interface CashFlowLink {
    id: string;
    sourceId: string;
    targetId: string;
    sourceLabel: string;
    targetLabel: string;
    amount: number;
    transactionCount: number;
}

export interface CashFlowData {
    sources: CashFlowNode[];
    targets: CashFlowNode[];
    links: CashFlowLink[];
    totalMoved: number;
    transactionCount: number;
    hiddenSourceCount: number;
    hiddenTargetCount: number;
}

export interface CashFlowOptions {
    range: RangeKey;
    now?: Date;
    maxAccounts?: number;
}

interface RawFlow {
    sourceKey: string;
    targetKey: string;
    amount: number;
    transactionCount: number;
}

interface AccountIdentity {
    key: string;
    label: string;
}

const EXTERNAL_LABEL = 'External';
const OTHER_SOURCE_ID = 'source:other';
const OTHER_TARGET_ID = 'target:other';

export function normalizeAccount(
    value: string | null | undefined,
): AccountIdentity {
    const cleaned = (value ?? '').replace(/\s+/g, ' ').trim();
    if (!cleaned) {
        return { key: 'external', label: EXTERNAL_LABEL };
    }
    return { key: cleaned.toLowerCase(), label: cleaned };
}

function accountNodeId(side: 'source' | 'target', key: string): string {
    return `${side}:account:${encodeURIComponent(key)}`;
}

export function buildCashFlow(
    transactions: Transaction[],
    options: CashFlowOptions,
): CashFlowData {
    const now = options.now ?? new Date();
    const start = getRangeStart(options.range, transactions, now);
    const end = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999,
    );
    const maxAccounts = Math.max(
        1,
        Math.floor(options.maxAccounts ?? DEFAULT_MAX_FLOW_ACCOUNTS),
    );

    const labelVariants = new Map<string, Map<string, number>>();
    const noteLabel = (identity: AccountIdentity) => {
        let variants = labelVariants.get(identity.key);
        if (!variants) {
            variants = new Map<string, number>();
            labelVariants.set(identity.key, variants);
        }
        variants.set(identity.label, (variants.get(identity.label) ?? 0) + 1);
    };

    const flows = new Map<string, RawFlow>();
    const sourceTotals = new Map<string, number>();
    const targetTotals = new Map<string, number>();
    let totalMoved = 0;
    let transactionCount = 0;

    for (const transaction of transactions) {
        if (!Number.isFinite(transaction.amount) || transaction.amount <= 0) {
            continue;
        }
        const date = parseTransactionDate(transaction.date);
        if (date < start || date > end) continue;

        const source = normalizeAccount(transaction.from_account);
        const target = normalizeAccount(transaction.to_account);
        noteLabel(source);
        noteLabel(target);

        if (source.key === target.key) continue;

        const flowKey = JSON.stringify([source.key, target.key]);
        const existing = flows.get(flowKey);
        if (existing) {
            existing.amount += transaction.amount;
            existing.transactionCount += 1;
        } else {
            flows.set(flowKey, {
                sourceKey: source.key,
                targetKey: target.key,
                amount: transaction.amount,
                transactionCount: 1,
            });
        }
        sourceTotals.set(
            source.key,
            (sourceTotals.get(source.key) ?? 0) + transaction.amount,
        );
        targetTotals.set(
            target.key,
            (targetTotals.get(target.key) ?? 0) + transaction.amount,
        );
        totalMoved += transaction.amount;
        transactionCount += 1;
    }

    const displayLabel = (key: string): string => {
        const variants = labelVariants.get(key);
        if (!variants) return key;
        let bestLabel = '';
        let bestCount = -1;
        for (const [label, count] of variants) {
            if (
                count > bestCount ||
                (count === bestCount &&
                    label.localeCompare(bestLabel, undefined, {
                        sensitivity: 'base',
                    }) < 0)
            ) {
                bestLabel = label;
                bestCount = count;
            }
        }
        return bestLabel || key;
    };

    const selectVisible = (
        totals: Map<string, number>,
    ): { visible: Set<string>; hiddenCount: number } => {
        const ordered = [...totals.entries()].sort(
            (a, b) =>
                b[1] - a[1] ||
                displayLabel(a[0]).localeCompare(displayLabel(b[0])),
        );
        const visible = new Set(
            ordered.slice(0, maxAccounts).map(([key]) => key),
        );
        return {
            visible,
            hiddenCount: Math.max(0, ordered.length - visible.size),
        };
    };

    const sourceSelection = selectVisible(sourceTotals);
    const targetSelection = selectVisible(targetTotals);

    const sourceNodeId = (key: string) =>
        sourceSelection.visible.has(key)
            ? accountNodeId('source', key)
            : OTHER_SOURCE_ID;
    const targetNodeId = (key: string) =>
        targetSelection.visible.has(key)
            ? accountNodeId('target', key)
            : OTHER_TARGET_ID;

    const linksById = new Map<string, CashFlowLink>();
    for (const flow of flows.values()) {
        const sourceId = sourceNodeId(flow.sourceKey);
        const targetId = targetNodeId(flow.targetKey);
        const linkId = `${sourceId}|${targetId}`;
        const sourceLabel = sourceSelection.visible.has(flow.sourceKey)
            ? displayLabel(flow.sourceKey)
            : 'Other sources';
        const targetLabel = targetSelection.visible.has(flow.targetKey)
            ? displayLabel(flow.targetKey)
            : 'Other destinations';
        const existing = linksById.get(linkId);
        if (existing) {
            existing.amount += flow.amount;
            existing.transactionCount += flow.transactionCount;
        } else {
            linksById.set(linkId, {
                id: linkId,
                sourceId,
                targetId,
                sourceLabel,
                targetLabel,
                amount: flow.amount,
                transactionCount: flow.transactionCount,
            });
        }
    }

    const buildNodes = (
        side: 'source' | 'target',
        totals: Map<string, number>,
        selection: { visible: Set<string>; hiddenCount: number },
    ): CashFlowNode[] => {
        const nodes: CashFlowNode[] = [];
        let hiddenTotal = 0;

        for (const [key, total] of totals) {
            if (selection.visible.has(key)) {
                nodes.push({
                    id: accountNodeId(side, key),
                    label: displayLabel(key),
                    total,
                    isOther: false,
                    hiddenCount: 0,
                });
            } else {
                hiddenTotal += total;
            }
        }

        if (selection.hiddenCount > 0) {
            nodes.push({
                id: side === 'source' ? OTHER_SOURCE_ID : OTHER_TARGET_ID,
                label:
                    side === 'source' ? 'Other sources' : 'Other destinations',
                total: hiddenTotal,
                isOther: true,
                hiddenCount: selection.hiddenCount,
            });
        }

        nodes.sort((a, b) => {
            if (a.isOther !== b.isOther) return a.isOther ? 1 : -1;
            return b.total - a.total || a.label.localeCompare(b.label);
        });

        return nodes;
    };

    const links = [...linksById.values()].sort(
        (a, b) => b.amount - a.amount || a.id.localeCompare(b.id),
    );

    return {
        sources: buildNodes('source', sourceTotals, sourceSelection),
        targets: buildNodes('target', targetTotals, targetSelection),
        links,
        totalMoved,
        transactionCount,
        hiddenSourceCount: sourceSelection.hiddenCount,
        hiddenTargetCount: targetSelection.hiddenCount,
    };
}
