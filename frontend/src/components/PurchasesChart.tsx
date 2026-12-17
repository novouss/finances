import { useMemo, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Transaction } from '../api/transaction';
import type { PurchasePoint, RangeKey } from '../lib/analytics';
import {
    buildPurchaseSeries,
    RANGE_OPTIONS,
} from '../lib/analytics';
import { formatCompactCurrency, formatCurrency } from '../lib/format';
import { Icon } from './Icon';

interface PurchasesChartProps {
    transactions: Transaction[];
    isLoading: boolean;
}

const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 260;
const PLOT_TOP = 16;
const PLOT_BOTTOM = 16;
const PLOT_HEIGHT = VIEW_HEIGHT - PLOT_TOP - PLOT_BOTTOM;

interface ChartCoordinate {
    x: number;
    y: number;
    point: PurchasePoint;
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function niceStep(value: number): number {
    if (!Number.isFinite(value) || value <= 0) return 1;
    const exponent = Math.floor(Math.log10(value));
    const fraction = value / 10 ** exponent;
    let niceFraction = 10;
    if (fraction <= 1) niceFraction = 1;
    else if (fraction <= 2) niceFraction = 2;
    else if (fraction <= 2.5) niceFraction = 2.5;
    else if (fraction <= 5) niceFraction = 5;
    return niceFraction * 10 ** exponent;
}

function getLabelIndices(length: number, maxLabels: number): number[] {
    if (length <= maxLabels) {
        return Array.from({ length }, (_, index) => index);
    }
    const step = Math.ceil((length - 1) / (maxLabels - 1));
    const indices: number[] = [];
    for (let index = 0; index < length; index += step) {
        indices.push(index);
    }
    if (indices[indices.length - 1] !== length - 1) {
        indices.push(length - 1);
    }
    return indices;
}

function buildLinePath(coordinates: ChartCoordinate[]): string {
    if (coordinates.length === 0) return '';
    if (coordinates.length === 1) {
        const only = coordinates[0];
        return `M ${only.x} ${only.y}`;
    }

    let path = `M ${coordinates[0].x} ${coordinates[0].y}`;
    for (let index = 0; index < coordinates.length - 1; index += 1) {
        const previous = coordinates[index - 1] ?? coordinates[index];
        const current = coordinates[index];
        const next = coordinates[index + 1];
        const afterNext = coordinates[index + 2] ?? next;
        const control1X = current.x + (next.x - previous.x) / 6;
        const control1Y = clamp(
            current.y + (next.y - previous.y) / 6,
            PLOT_TOP,
            PLOT_TOP + PLOT_HEIGHT,
        );
        const control2X = next.x - (afterNext.x - current.x) / 6;
        const control2Y = clamp(
            next.y - (afterNext.y - current.y) / 6,
            PLOT_TOP,
            PLOT_TOP + PLOT_HEIGHT,
        );
        path += ` C ${control1X} ${control1Y}, ${control2X} ${control2Y}, ${next.x} ${next.y}`;
    }
    return path;
}

function ChartSkeleton() {
    return (
        <section
            className="card chart-card"
            aria-busy="true"
            aria-label="Loading purchases chart"
        >
            <div className="chart-card__header">
                <div>
                    <div
                        className="skeleton skeleton--light"
                        style={{ width: 96, height: 16 }}
                    />
                    <div
                        className="skeleton skeleton--light"
                        style={{ width: 150, height: 10, marginTop: 8 }}
                    />
                </div>
                <div
                    className="skeleton skeleton--light"
                    style={{
                        width: '100%',
                        maxWidth: 280,
                        height: 38,
                        borderRadius: 999,
                    }}
                />
            </div>
            <div
                className="skeleton skeleton--light"
                style={{ width: 128, height: 28, marginTop: 18 }}
            />
            <div
                className="skeleton skeleton--light"
                style={{ width: 170, height: 10, marginTop: 8 }}
            />
            <div className="skeleton skeleton--light chart-skeleton" />
        </section>
    );
}

export function PurchasesChart({
    transactions,
    isLoading,
}: PurchasesChartProps) {
    const [range, setRange] = useState<RangeKey>('1M');
    const [activeIndex, setActiveIndex] = useState<number | null>(null);

    const series = useMemo(
        () => buildPurchaseSeries(transactions, range),
        [transactions, range],
    );

    const geometry = useMemo(() => {
        const pointCount = series.points.length;
        const step = niceStep(series.maxValue > 0 ? series.maxValue / 4 : 1);
        const tickCount = Math.max(1, Math.ceil(series.maxValue / step));
        const yMax = step * tickCount;
        const baseY = PLOT_TOP + PLOT_HEIGHT;
        const xFor = (index: number) =>
            pointCount <= 1
                ? VIEW_WIDTH / 2
                : (index / (pointCount - 1)) * VIEW_WIDTH;
        const yFor = (value: number) =>
            baseY - (value / yMax) * PLOT_HEIGHT;

        const ticks = Array.from({ length: tickCount + 1 }, (_, index) => {
            const value = index * step;
            const y = yFor(value);
            return { value, y, percent: (y / VIEW_HEIGHT) * 100 };
        });

        const coordinates: ChartCoordinate[] = series.points.map(
            (point, index) => ({
                x: xFor(index),
                y: yFor(point.value),
                point,
            }),
        );
        const linePath = buildLinePath(coordinates);
        const first = coordinates[0];
        const last = coordinates.at(-1);
        const areaPath =
            coordinates.length > 1 && first && last
                ? `${linePath} L ${last.x} ${baseY} L ${first.x} ${baseY} Z`
                : '';

        return { ticks, coordinates, linePath, areaPath };
    }, [series]);

    const maxLabels = range === '7D' ? 7 : range === '1Y' ? 6 : 5;
    const labelIndices = useMemo(
        () => getLabelIndices(series.points.length, maxLabels),
        [series.points.length, maxLabels],
    );

    if (isLoading) {
        return <ChartSkeleton />;
    }

    const isEmpty = series.total <= 0;
    const activeCoordinate =
        activeIndex !== null
            ? (geometry.coordinates[activeIndex] ?? null)
            : null;
    const activePoint =
        activeIndex !== null ? (series.points[activeIndex] ?? null) : null;
    const lastCoordinate = geometry.coordinates.at(-1);
    const activeXPercent = activeCoordinate
        ? (activeCoordinate.x / VIEW_WIDTH) * 100
        : 0;
    const activeYPercent = activeCoordinate
        ? (activeCoordinate.y / VIEW_HEIGHT) * 100
        : 0;
    const tooltipX = activeCoordinate
        ? clamp((activeCoordinate.x / VIEW_WIDTH) * 100, 12, 88)
        : 0;
    const tooltipBelow = activeYPercent < 28;

    const handlePointer = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (isEmpty || series.points.length === 0) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width === 0) return;
        const ratio = clamp((event.clientX - rect.left) / rect.width, 0, 1);
        const index = Math.round(ratio * (series.points.length - 1));
        setActiveIndex(index);
    };

    const selectRange = (nextRange: RangeKey) => {
        setRange(nextRange);
        setActiveIndex(null);
    };

    return (
        <section className="card chart-card" aria-labelledby="purchases-title">
            <div className="chart-card__header">
                <div>
                    <h2 className="chart-card__title" id="purchases-title">
                        Purchases
                    </h2>
                    <p className="chart-card__subtitle">
                        Money spent over time
                    </p>
                </div>
                <div
                    className="range"
                    role="group"
                    aria-label="Purchase range"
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

            <div className="chart-card__total">
                {formatCurrency(series.total)}
            </div>
            <div className="chart-card__total-label">{series.rangeLabel}</div>

            <div
                className="chart"
                role="img"
                aria-label={`Purchases. ${series.rangeLabel}: ${formatCurrency(series.total)}.`}
            >
                <div className="chart__body">
                    <div className="chart__y-axis" aria-hidden="true">
                        {geometry.ticks.map((tick) => (
                            <span
                                className="chart__y-label"
                                key={tick.value}
                                style={{ top: `${tick.percent}%` }}
                            >
                                {formatCompactCurrency(tick.value)}
                            </span>
                        ))}
                    </div>
                    <div className="chart__plot">
                        <svg
                            className="chart__svg"
                            viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
                            preserveAspectRatio="none"
                            aria-hidden="true"
                        >
                            <defs>
                                <linearGradient
                                    id="purchases-area"
                                    x1="0"
                                    x2="0"
                                    y1="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="#9FE870"
                                        stopOpacity="0.42"
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor="#9FE870"
                                        stopOpacity="0"
                                    />
                                </linearGradient>
                            </defs>
                            {geometry.ticks.map((tick) => (
                                <line
                                    key={tick.value}
                                    x1="0"
                                    x2={VIEW_WIDTH}
                                    y1={tick.y}
                                    y2={tick.y}
                                    stroke="#E6E9DF"
                                    strokeDasharray="4 6"
                                    vectorEffect="non-scaling-stroke"
                                />
                            ))}
                            {geometry.areaPath ? (
                                <path
                                    d={geometry.areaPath}
                                    fill="url(#purchases-area)"
                                />
                            ) : null}
                            {geometry.linePath ? (
                                <path
                                    d={geometry.linePath}
                                    fill="none"
                                    stroke="#163300"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    vectorEffect="non-scaling-stroke"
                                />
                            ) : null}
                        </svg>

                        {!isEmpty &&
                        lastCoordinate &&
                        activeCoordinate === null ? (
                            <span
                                className="chart__dot chart__dot--last"
                                style={{
                                    left: `${(lastCoordinate.x / VIEW_WIDTH) * 100}%`,
                                    top: `${(lastCoordinate.y / VIEW_HEIGHT) * 100}%`,
                                }}
                            />
                        ) : null}

                        {activeCoordinate ? (
                            <>
                                <span
                                    className="chart__crosshair"
                                    style={{ left: `${activeXPercent}%` }}
                                />
                                <span
                                    className="chart__dot"
                                    style={{
                                        left: `${activeXPercent}%`,
                                        top: `${activeYPercent}%`,
                                    }}
                                />
                                {activePoint ? (
                                    <div
                                        className="chart__tooltip"
                                        style={{
                                            left: `${tooltipX}%`,
                                            top: tooltipBelow
                                                ? `calc(${activeYPercent}% + 14px)`
                                                : `calc(${activeYPercent}% - 10px)`,
                                            transform: tooltipBelow
                                                ? 'translate(-50%, 0)'
                                                : 'translate(-50%, -100%)',
                                        }}
                                    >
                                        <span>{activePoint.label}</span>
                                        <strong>
                                            {formatCurrency(activePoint.value)}
                                        </strong>
                                    </div>
                                ) : null}
                            </>
                        ) : null}

                        {isEmpty ? (
                            <div className="chart__empty">
                                <span className="chart__empty-icon">
                                    <Icon name="trend" size={18} />
                                </span>
                                <span className="chart__empty-title">
                                    No purchases in this period
                                </span>
                                <span className="chart__empty-text">
                                    Spending will show up here.
                                </span>
                            </div>
                        ) : null}

                        <div
                            className={`chart__overlay${isEmpty ? ' chart__overlay--empty' : ''}`}
                            onPointerMove={handlePointer}
                            onPointerDown={handlePointer}
                            onPointerLeave={() => setActiveIndex(null)}
                        />
                    </div>
                </div>

                <div className="chart__x-axis" aria-hidden="true">
                    {labelIndices.map((index) => {
                        const point = series.points[index];
                        if (!point) return null;
                        const left =
                            series.points.length <= 1
                                ? 50
                                : (index / (series.points.length - 1)) * 100;
                        const transform =
                            index === 0
                                ? 'translateX(0)'
                                : index === series.points.length - 1
                                  ? 'translateX(-100%)'
                                  : 'translateX(-50%)';
                        return (
                            <span
                                className="chart__x-label"
                                key={point.key}
                                style={{ left: `${left}%`, transform }}
                            >
                                {point.axisLabel}
                            </span>
                        );
                    })}
                </div>
            </div>

            <p className="chart-card__note">
                Internal transfers between your accounts are excluded.
            </p>
        </section>
    );
}
