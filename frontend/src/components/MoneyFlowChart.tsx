import { useId, useMemo, useState } from 'react';
import type {
    MouseEvent as ReactMouseEvent,
    PointerEvent as ReactPointerEvent,
} from 'react';
import type { Transaction } from '../api/transaction';
import { RANGE_OPTIONS, type RangeKey } from '../lib/analytics';
import {
    buildCashFlow,
    type CashFlowData,
    type CashFlowLink,
    type CashFlowNode,
} from '../lib/cashFlow';
import { formatCompactCurrency, formatCurrency } from '../lib/format';
import { Icon } from './Icon';

interface MoneyFlowChartProps {
    transactions: Transaction[];
    isLoading: boolean;
}

interface FlowNodeLayout {
    node: CashFlowNode;
    centerY: number;
    flowHeight: number;
    barHeight: number;
    color: string;
}

interface FlowLinkLayout {
    link: CashFlowLink;
    path: string;
    midY: number;
    color: string;
}

interface FlowGeometry {
    height: number;
    sources: FlowNodeLayout[];
    targets: FlowNodeLayout[];
    links: FlowLinkLayout[];
}

const VIEW_WIDTH = 1000;
const TARGET_HEIGHT = 320;
const STAGE_PADDING_Y = 18;
const NODE_GAP = 20;
const MIN_CENTER_GAP = 34;
const MIN_BAR_HEIGHT = 2;
const COLOR_COUNT = 6;

const RANGE_LABELS: Record<RangeKey, string> = {
    '7D': 'Last 7 days',
    '1M': 'Last 30 days',
    '6M': 'Last 6 months',
    '1Y': 'Last 12 months',
    ALL: 'All time',
};

function buildGeometry(data: CashFlowData): FlowGeometry {
    if (
        data.totalMoved <= 0 ||
        data.sources.length === 0 ||
        data.targets.length === 0
    ) {
        return { height: TARGET_HEIGHT, sources: [], targets: [], links: [] };
    }

    const maxNodes = Math.max(data.sources.length, data.targets.length);
    const available =
        TARGET_HEIGHT -
        STAGE_PADDING_Y * 2 -
        NODE_GAP * Math.max(0, maxNodes - 1);
    const scale = available > 0 ? available / data.totalMoved : 0;

    const placeRawSide = (nodes: CashFlowNode[]) => {
        const items: Omit<FlowNodeLayout, 'color'>[] = [];
        let previousCenter = 0;
        let previousHeight = 0;

        nodes.forEach((node, index) => {
            const flowHeight = node.total * scale;
            let centerY: number;
            if (index === 0) {
                centerY = flowHeight / 2;
            } else {
                const noOverlapCenter =
                    previousCenter +
                    previousHeight / 2 +
                    NODE_GAP +
                    flowHeight / 2;
                const labelSpacedCenter = previousCenter + MIN_CENTER_GAP;
                centerY = Math.max(noOverlapCenter, labelSpacedCenter);
            }
            items.push({
                node,
                centerY,
                flowHeight,
                barHeight: Math.max(flowHeight, MIN_BAR_HEIGHT),
            });
            previousCenter = centerY;
            previousHeight = flowHeight;
        });

        const last = items.at(-1);
        const contentHeight = last ? last.centerY + last.flowHeight / 2 : 0;
        return { items, contentHeight };
    };

    const sourceMeasure = placeRawSide(data.sources);
    const targetMeasure = placeRawSide(data.targets);
    const contentHeight = Math.max(
        sourceMeasure.contentHeight,
        targetMeasure.contentHeight,
    );
    const height = Math.ceil(contentHeight + STAGE_PADDING_Y * 2);

    const positionSide = (measure: typeof sourceMeasure): FlowNodeLayout[] => {
        const offset =
            STAGE_PADDING_Y + (contentHeight - measure.contentHeight) / 2;
        return measure.items.map((item, index) => ({
            ...item,
            centerY: item.centerY + offset,
            color: item.node.isOther ? 'other' : String(index % COLOR_COUNT),
        }));
    };

    const sources = positionSide(sourceMeasure);
    const targets = positionSide(targetMeasure);
    const sourceById = new Map(sources.map((item) => [item.node.id, item]));
    const targetById = new Map(targets.map((item) => [item.node.id, item]));

    const sourceOffsets = new Map<string, number>();
    for (const source of sources) {
        const outgoing = data.links
            .filter((link) => link.sourceId === source.node.id)
            .sort((a, b) => {
                const targetA = targetById.get(a.targetId);
                const targetB = targetById.get(b.targetId);
                const centerA = targetA?.centerY ?? 0;
                const centerB = targetB?.centerY ?? 0;
                return (
                    centerA - centerB ||
                    b.amount - a.amount ||
                    a.id.localeCompare(b.id)
                );
            });
        let cursor = source.centerY - source.flowHeight / 2;
        for (const link of outgoing) {
            sourceOffsets.set(link.id, cursor);
            cursor += link.amount * scale;
        }
    }

    const targetOffsets = new Map<string, number>();
    for (const target of targets) {
        const incoming = data.links
            .filter((link) => link.targetId === target.node.id)
            .sort((a, b) => {
                const sourceA = sourceById.get(a.sourceId);
                const sourceB = sourceById.get(b.sourceId);
                const centerA = sourceA?.centerY ?? 0;
                const centerB = sourceB?.centerY ?? 0;
                return (
                    centerA - centerB ||
                    b.amount - a.amount ||
                    a.id.localeCompare(b.id)
                );
            });
        let cursor = target.centerY - target.flowHeight / 2;
        for (const link of incoming) {
            targetOffsets.set(link.id, cursor);
            cursor += link.amount * scale;
        }
    }

    const curve = VIEW_WIDTH * 0.42;
    const links = data.links
        .map((link): FlowLinkLayout | null => {
            const source = sourceById.get(link.sourceId);
            const target = targetById.get(link.targetId);
            const sourceY = sourceOffsets.get(link.id);
            const targetY = targetOffsets.get(link.id);
            if (
                !source ||
                !target ||
                sourceY === undefined ||
                targetY === undefined
            ) {
                return null;
            }

            const thickness = link.amount * scale;
            const path = [
                `M 0 ${sourceY}`,
                `C ${curve} ${sourceY}, ${VIEW_WIDTH - curve} ${targetY}, ${VIEW_WIDTH} ${targetY}`,
                `L ${VIEW_WIDTH} ${targetY + thickness}`,
                `C ${VIEW_WIDTH - curve} ${targetY + thickness}, ${curve} ${sourceY + thickness}, 0 ${sourceY + thickness}`,
                'Z',
            ].join(' ');

            return {
                link,
                path,
                midY: (sourceY + targetY + thickness) / 2,
                color: source.color,
            };
        })
        .filter((item): item is FlowLinkLayout => item !== null);

    return { height, sources, targets, links };
}

function FlowSkeleton() {
    return (
        <section
            className="card chart-card money-flow-card"
            aria-busy="true"
            aria-label="Loading money flow"
        >
            <div className="section-header section-header--with-controls">
                <div>
                    <div className="skeleton skeleton--chart-title" />
                    <div className="skeleton skeleton--chart-sub" />
                </div>
                <div className="skeleton skeleton--chart-range" />
            </div>
            <div className="skeleton skeleton--chart-total" />
            <div className="skeleton skeleton--chart-label" />
            <div className="skeleton chart-skeleton money-flow__skeleton" />
        </section>
    );
}

export function MoneyFlowChart({
    transactions,
    isLoading,
}: MoneyFlowChartProps) {
    const [range, setRange] = useState<RangeKey>('ALL');
    const [activeLinkId, setActiveLinkId] = useState<string | null>(null);
    const titleId = useId();

    const data = useMemo(
        () => buildCashFlow(transactions, { range }),
        [transactions, range],
    );
    const geometry = useMemo(() => buildGeometry(data), [data]);
    const activeLinkLayout = activeLinkId
        ? (geometry.links.find((item) => item.link.id === activeLinkId) ?? null)
        : null;

    if (isLoading) {
        return <FlowSkeleton />;
    }

    const isEmpty = geometry.links.length === 0;
    const rangeLabel = RANGE_LABELS[range];
    const hasGroupedAccounts =
        data.hiddenSourceCount > 0 || data.hiddenTargetCount > 0;
    const hasOtherRangeActivity = range !== 'ALL' && transactions.length > 0;
    const tooltipBelow =
        activeLinkLayout !== null &&
        activeLinkLayout.midY < geometry.height * 0.28;

    const selectRange = (nextRange: RangeKey) => {
        setRange(nextRange);
        setActiveLinkId(null);
    };

    const handleLinkPointerEnter = (
        event: ReactPointerEvent<SVGPathElement>,
        linkId: string,
    ) => {
        if (event.pointerType === 'mouse') {
            setActiveLinkId(linkId);
        }
    };

    const handleLinkPointerLeave = (
        event: ReactPointerEvent<SVGPathElement>,
    ) => {
        if (event.pointerType === 'mouse') {
            setActiveLinkId(null);
        }
    };

    const handleLinkClick = (
        event: ReactMouseEvent<SVGPathElement>,
        linkId: string,
    ) => {
        event.stopPropagation();
        setActiveLinkId(linkId);
    };

    const renderNode = (entry: FlowNodeLayout, side: 'source' | 'target') => (
        <div
            className={`money-flow__node money-flow__node--${side}`}
            key={entry.node.id}
            style={{ top: entry.centerY }}
        >
            <span className="money-flow__node-label">
                <span className="money-flow__node-name">
                    {entry.node.label}
                </span>
                <span className="money-flow__node-amount">
                    {formatCompactCurrency(entry.node.total)}
                </span>
            </span>
            <span
                className={
                    side === 'source'
                        ? `money-flow__bar money-flow__bar--${entry.color}`
                        : 'money-flow__bar money-flow__bar--target'
                }
                style={{
                    top: -entry.barHeight / 2,
                    height: entry.barHeight,
                }}
            />
        </div>
    );

    const renderAccountList = (title: string, nodes: CashFlowNode[]) => (
        <div className="money-flow__data-group">
            <h3>{title}</h3>
            <ul className="money-flow__data-list">
                {nodes.map((node) => (
                    <li key={node.id}>
                        <span>
                            {node.label}
                            {node.isOther
                                ? ` (${node.hiddenCount} accounts)`
                                : ''}
                        </span>
                        <span>{formatCurrency(node.total)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );

    return (
        <section
            className="card chart-card money-flow-card"
            aria-labelledby={titleId}
        >
            <div className="section-header section-header--with-controls">
                <div>
                    <h2 className="section-header__title" id={titleId}>
                        Money Flow
                    </h2>
                    <p className="section-header__subtitle">
                        Where money comes from and where it goes
                    </p>
                </div>
                <div
                    className="range"
                    role="group"
                    aria-label="Money flow range"
                >
                    {RANGE_OPTIONS.map((option) => (
                        <button
                            key={option.key}
                            type="button"
                            className="range__button"
                            aria-pressed={range === option.key}
                            onClick={() => selectRange(option.key)}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="chart-card__total-row is-neutral">
                <div className="chart-card__total">
                    {formatCurrency(data.totalMoved)}
                </div>
            </div>
            <div className="chart-card__total-label">
                Total moved · {rangeLabel}
            </div>

            {isEmpty ? (
                <div className="money-flow__empty">
                    <span className="chart__empty-icon">
                        <Icon name="swap" size={18} />
                    </span>
                    <span className="chart__empty-title">
                        {range === 'ALL'
                            ? 'No money movement yet'
                            : 'No money movement in this range'}
                    </span>
                    <span className="chart__empty-text">
                        {hasOtherRangeActivity
                            ? 'Try another range to see earlier activity.'
                            : 'Add a transaction and its flow will show up here.'}
                    </span>
                </div>
            ) : (
                <div
                    className="money-flow__stage"
                    style={{ height: geometry.height }}
                    aria-hidden="true"
                    onClick={() => setActiveLinkId(null)}
                >
                    <div className="money-flow__side money-flow__side--sources">
                        {geometry.sources.map((entry) =>
                            renderNode(entry, 'source'),
                        )}
                    </div>

                    <div className="money-flow__canvas">
                        <svg
                            className={`money-flow__svg${activeLinkLayout ? ' is-highlighting' : ''}`}
                            viewBox={`0 0 ${VIEW_WIDTH} ${geometry.height}`}
                            preserveAspectRatio="none"
                        >
                            {geometry.links.map((entry) => {
                                const active =
                                    activeLinkLayout?.link.id === entry.link.id;
                                return (
                                    <path
                                        key={entry.link.id}
                                        className={`money-flow__link money-flow__link--${entry.color}${active ? ' is-active' : ''}`}
                                        d={entry.path}
                                        onPointerEnter={(event) =>
                                            handleLinkPointerEnter(
                                                event,
                                                entry.link.id,
                                            )
                                        }
                                        onPointerLeave={handleLinkPointerLeave}
                                        onClick={(event) =>
                                            handleLinkClick(
                                                event,
                                                entry.link.id,
                                            )
                                        }
                                    />
                                );
                            })}
                        </svg>

                        {activeLinkLayout ? (
                            <div
                                className={`chart__tooltip money-flow__tooltip${tooltipBelow ? ' money-flow__tooltip--below' : ''}`}
                                style={{ top: activeLinkLayout.midY }}
                            >
                                <span className="money-flow__tooltip-route">
                                    {activeLinkLayout.link.sourceLabel} →{' '}
                                    {activeLinkLayout.link.targetLabel}
                                </span>
                                <strong>
                                    {formatCurrency(
                                        activeLinkLayout.link.amount,
                                    )}
                                </strong>
                                <span>
                                    {activeLinkLayout.link.transactionCount}{' '}
                                    {activeLinkLayout.link.transactionCount ===
                                    1
                                        ? 'transaction'
                                        : 'transactions'}
                                </span>
                            </div>
                        ) : null}
                    </div>

                    <div className="money-flow__side money-flow__side--targets">
                        {geometry.targets.map((entry) =>
                            renderNode(entry, 'target'),
                        )}
                    </div>
                </div>
            )}

            {!isEmpty ? (
                <details className="money-flow__details">
                    <summary className="money-flow__summary">
                        <span
                            className="money-flow__summary-icon"
                            aria-hidden="true"
                        >
                            <Icon name="chevronRight" size={16} />
                        </span>
                        View flow data
                    </summary>
                    <div className="money-flow__data-columns">
                        {renderAccountList('From accounts', data.sources)}
                        {renderAccountList('To accounts', data.targets)}
                    </div>
                    <div className="money-flow__table-wrap">
                        <table className="money-flow__table">
                            <caption className="sr-only">
                                Aggregated money flows for {rangeLabel}
                            </caption>
                            <thead>
                                <tr>
                                    <th scope="col">From</th>
                                    <th scope="col">To</th>
                                    <th scope="col">Amount</th>
                                    <th scope="col">Transactions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {geometry.links.map(({ link }) => (
                                    <tr key={link.id}>
                                        <th scope="row">{link.sourceLabel}</th>
                                        <td data-label="To">
                                            {link.targetLabel}
                                        </td>
                                        <td data-label="Amount">
                                            {formatCurrency(link.amount)}
                                        </td>
                                        <td data-label="Transactions">
                                            {link.transactionCount}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>
            ) : null}

            <p className="chart-card__note">
                {hasGroupedAccounts
                    ? 'Smaller accounts are grouped into Other. '
                    : ''}
                Includes transfers between your accounts. Totals show money
                moved, not net income or spending.
            </p>
        </section>
    );
}
