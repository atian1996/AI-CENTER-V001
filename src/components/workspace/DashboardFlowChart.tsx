import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Filter,
  GitBranch,
  Search,
  X
} from 'lucide-react';
import {
  FlowMetric,
  FlowOverflowMode,
  HourlyModelUsageRecord,
  formatCnyAmount,
  formatCompactNumber,
  getModelColor
} from '../../data/mockDashboardData';

type FlowColumnKey = 'token' | 'group' | 'model';

const ALL_COLUMNS: { key: FlowColumnKey; label: string }[] = [
  { key: 'token', label: '令牌' },
  { key: 'group', label: '分组' },
  { key: 'model', label: '模型' }
];

const TOKEN_COLORS: Record<string, string> = {
  'prod-agent-gateway': '#2563EB',
  test1: '#0D9488',
  test2: '#6366F1',
  'ci-staging-runner': '#D97706',
  其他: '#94A3B8'
};

const GROUP_COLORS: Record<string, string> = {
  vip: '#7C3AED',
  svip: '#DB2777',
  default: '#3B82F6',
  auto: '#10B981',
  其他: '#94A3B8'
};

const getNodeColor = (col: FlowColumnKey, rawName: string, idx: number): string => {
  if (rawName === '其他') return '#94A3B8';
  if (col === 'model') return getModelColor(rawName, idx);
  if (col === 'token') {
    if (TOKEN_COLORS[rawName]) return TOKEN_COLORS[rawName];
    const palette = ['#2563EB', '#0D9488', '#6366F1', '#D97706', '#0284C7', '#4F46E5'];
    return palette[idx % palette.length];
  }
  if (GROUP_COLORS[rawName]) return GROUP_COLORS[rawName];
  const palette = ['#7C3AED', '#3B82F6', '#10B981', '#DB2777', '#F59E0B'];
  return palette[idx % palette.length];
};

const getRecordColumnValue = (r: HourlyModelUsageRecord, col: FlowColumnKey): string => {
  if (col === 'token') return r.tokenName;
  if (col === 'group') return r.group;
  return r.model;
};

const getRecordMetric = (r: HourlyModelUsageRecord, metric: FlowMetric): number => {
  if (metric === 'quota') return r.cost;
  if (metric === 'tokens') return r.inputTokens + r.outputTokens;
  return r.requests;
};

const formatMetricShort = (val: number, metric: FlowMetric): string => {
  if (metric === 'quota') return formatCnyAmount(val, 4);
  if (metric === 'tokens') return `${formatCompactNumber(val)} Token`;
  return `${val.toLocaleString()} 次`;
};

interface SankeyNodeLayout {
  id: string; // `${col}:${name}`
  col: FlowColumnKey;
  colIndex: number;
  name: string;
  color: string;
  value: number;
  quota: number;
  tokens: number;
  requests: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface SankeyLinkLayout {
  id: string;
  sourceId: string;
  targetId: string;
  sourceCol: FlowColumnKey;
  targetCol: FlowColumnKey;
  sourceName: string;
  targetName: string;
  value: number;
  quota: number;
  tokens: number;
  requests: number;
  color: string;
  pathD: string;
}

interface TooltipState {
  x: number;
  y: number;
  kind: 'node' | 'link';
  title: string;
  quota: number;
  tokens: number;
  requests: number;
  sharePct: number;
}

interface DashboardFlowChartProps {
  records: HourlyModelUsageRecord[];
  privacyHidden: boolean;
  spanExceededError?: string | null;
}

export const DashboardFlowChart: React.FC<DashboardFlowChartProps> = ({
  records,
  privacyHidden,
  spanExceededError
}) => {
  const [metric, setMetric] = useState<FlowMetric>('quota');
  const [topN, setTopN] = useState<number>(10);
  const [overflowMode, setOverflowMode] = useState<FlowOverflowMode>('merge');
  const [visibleCols, setVisibleCols] = useState<FlowColumnKey[]>(['token', 'group', 'model']);
  const [selectedFilterKeys, setSelectedFilterKeys] = useState<string[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterSearch, setFilterSearch] = useState('');
  const [colWarning, setColWarning] = useState(false);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const maskLabel = (col: FlowColumnKey, name: string): string => {
    if (!privacyHidden) return name;
    if (col === 'model' || name === '其他') return name;
    return '••••';
  };

  // All available nodes across records for the Node Filter popover
  const availableFilterOptions = useMemo(() => {
    const sets: Record<FlowColumnKey, Set<string>> = {
      token: new Set(),
      group: new Set(),
      model: new Set()
    };
    for (const r of records) {
      sets.token.add(r.tokenName);
      sets.group.add(r.group);
      sets.model.add(r.model);
    }
    return {
      token: Array.from(sets.token).sort(),
      group: Array.from(sets.group).sort(),
      model: Array.from(sets.model).sort()
    };
  }, [records]);

  const toggleColumn = (col: FlowColumnKey) => {
    setSelectedNodeId(null);
    setSelectedLinkId(null);
    if (visibleCols.includes(col)) {
      if (visibleCols.length <= 2) {
        setColWarning(true);
        window.setTimeout(() => setColWarning(false), 2000);
        return;
      }
      setVisibleCols((prev) => prev.filter((c) => c !== col));
    } else {
      const ordered = ALL_COLUMNS.map((c) => c.key).filter(
        (c) => c === col || visibleCols.includes(c)
      );
      setVisibleCols(ordered);
    }
  };

  const toggleFilterKey = (key: string) => {
    setSelectedNodeId(null);
    setSelectedLinkId(null);
    setSelectedFilterKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  // Apply Node Filter to records
  const filteredRecords = useMemo(() => {
    if (selectedFilterKeys.length === 0) return records;
    const byCol: Record<FlowColumnKey, Set<string>> = {
      token: new Set(),
      group: new Set(),
      model: new Set()
    };
    for (const key of selectedFilterKeys) {
      const idx = key.indexOf(':');
      if (idx === -1) continue;
      const col = key.slice(0, idx) as FlowColumnKey;
      const val = key.slice(idx + 1);
      if (byCol[col]) byCol[col].add(val);
    }
    return records.filter((r) => {
      if (byCol.token.size > 0 && !byCol.token.has(r.tokenName)) return false;
      if (byCol.group.size > 0 && !byCol.group.has(r.group)) return false;
      if (byCol.model.size > 0 && !byCol.model.has(r.model)) return false;
      return true;
    });
  }, [records, selectedFilterKeys]);

  // Build Sankey graph layout
  const SVG_WIDTH = 960;
  const SVG_HEIGHT = 430;
  const PAD_X = 140;
  const PAD_TOP = 38;
  const PAD_BOTTOM = 24;
  const NODE_WIDTH = 14;
  const NODE_GAP = 12;

  const sankeyData = useMemo(() => {
    if (filteredRecords.length === 0 || visibleCols.length < 2) {
      return {
        nodes: [] as SankeyNodeLayout[],
        links: [] as SankeyLinkLayout[],
        totalMetric: 0
      };
    }

    // 1. Determine Top-N allowed values per visible column
    const allowedPerCol: Record<FlowColumnKey, Set<string>> = {
      token: new Set(),
      group: new Set(),
      model: new Set()
    };

    for (const col of visibleCols) {
      const totals = new Map<string, number>();
      for (const r of filteredRecords) {
        const name = getRecordColumnValue(r, col);
        totals.set(name, (totals.get(name) ?? 0) + getRecordMetric(r, metric));
      }
      const sorted = Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);
      for (const [name] of sorted.slice(0, topN)) {
        allowedPerCol[col].add(name);
      }
    }

    // 2. Map each record through Top-N / overflow rules
    const normalizedRecords: {
      cols: Record<FlowColumnKey, string>;
      value: number;
      quota: number;
      tokens: number;
      requests: number;
    }[] = [];

    for (const r of filteredRecords) {
      const val = getRecordMetric(r, metric);
      if (val <= 0) continue;

      let dropped = false;
      const mapped: Record<FlowColumnKey, string> = {
        token: r.tokenName,
        group: r.group,
        model: r.model
      };

      for (const col of visibleCols) {
        const raw = getRecordColumnValue(r, col);
        if (!allowedPerCol[col].has(raw)) {
          if (overflowMode === 'hide') {
            dropped = true;
            break;
          }
          mapped[col] = '其他';
        }
      }

      if (!dropped) {
        normalizedRecords.push({
          cols: mapped,
          value: val,
          quota: r.cost,
          tokens: r.inputTokens + r.outputTokens,
          requests: r.requests
        });
      }
    }

    if (normalizedRecords.length === 0) {
      return {
        nodes: [] as SankeyNodeLayout[],
        links: [] as SankeyLinkLayout[],
        totalMetric: 0
      };
    }

    const totalMetric = normalizedRecords.reduce((acc, r) => acc + r.value, 0);

    // 3. Aggregate nodes per column
    const colNodeMap = new Map<
      string,
      {
        id: string;
        col: FlowColumnKey;
        colIndex: number;
        name: string;
        value: number;
        quota: number;
        tokens: number;
        requests: number;
      }
    >();

    visibleCols.forEach((col, colIndex) => {
      for (const nr of normalizedRecords) {
        const name = nr.cols[col];
        const id = `${col}:${name}`;
        const existing = colNodeMap.get(id);
        if (existing) {
          existing.value += nr.value;
          existing.quota += nr.quota;
          existing.tokens += nr.tokens;
          existing.requests += nr.requests;
        } else {
          colNodeMap.set(id, {
            id,
            col,
            colIndex,
            name,
            value: nr.value,
            quota: nr.quota,
            tokens: nr.tokens,
            requests: nr.requests
          });
        }
      }
    });

    // 4. Layout nodes vertically per column
    const drawableHeight = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;
    const colCount = visibleCols.length;
    const colSpacing =
      colCount > 1 ? (SVG_WIDTH - PAD_X * 2 - NODE_WIDTH) / (colCount - 1) : 0;

    const nodes: SankeyNodeLayout[] = [];
    const nodeLookup = new Map<string, SankeyNodeLayout>();

    visibleCols.forEach((col, colIndex) => {
      const list = Array.from(colNodeMap.values())
        .filter((n) => n.col === col)
        .sort((a, b) => {
          if (a.name === '其他') return 1;
          if (b.name === '其他') return -1;
          return b.value - a.value;
        });

      const totalGap = Math.max(0, list.length - 1) * NODE_GAP;
      const availableForBars = Math.max(80, drawableHeight - totalGap);
      const colTotal = list.reduce((acc, n) => acc + n.value, 0) || 1;

      const rawHeights = list.map((n) => Math.max(10, (n.value / colTotal) * availableForBars));
      const sumRaw = rawHeights.reduce((acc, h) => acc + h, 0);
      const scale = sumRaw > availableForBars ? availableForBars / sumRaw : 1;
      const heights = rawHeights.map((h) => h * scale);
      const usedHeight = heights.reduce((acc, h) => acc + h, 0) + totalGap;

      let cursorY = PAD_TOP + Math.max(0, (drawableHeight - usedHeight) / 2);
      const x = PAD_X + colIndex * colSpacing;

      list.forEach((item, idx) => {
        const h = heights[idx];
        const layoutNode: SankeyNodeLayout = {
          ...item,
          color: getNodeColor(col, item.name, idx),
          x,
          y: cursorY,
          width: NODE_WIDTH,
          height: h
        };
        nodes.push(layoutNode);
        nodeLookup.set(layoutNode.id, layoutNode);
        cursorY += h + NODE_GAP;
      });
    });

    // 5. Aggregate links between adjacent visible columns
    const rawLinksMap = new Map<
      string,
      {
        id: string;
        sourceId: string;
        targetId: string;
        sourceCol: FlowColumnKey;
        targetCol: FlowColumnKey;
        sourceName: string;
        targetName: string;
        value: number;
        quota: number;
        tokens: number;
        requests: number;
      }
    >();

    for (let i = 0; i < visibleCols.length - 1; i++) {
      const srcCol = visibleCols[i];
      const tgtCol = visibleCols[i + 1];
      for (const nr of normalizedRecords) {
        const srcName = nr.cols[srcCol];
        const tgtName = nr.cols[tgtCol];
        const sourceId = `${srcCol}:${srcName}`;
        const targetId = `${tgtCol}:${tgtName}`;
        const id = `${sourceId}=>${targetId}`;
        const existing = rawLinksMap.get(id);
        if (existing) {
          existing.value += nr.value;
          existing.quota += nr.quota;
          existing.tokens += nr.tokens;
          existing.requests += nr.requests;
        } else {
          rawLinksMap.set(id, {
            id,
            sourceId,
            targetId,
            sourceCol: srcCol,
            targetCol: tgtCol,
            sourceName: srcName,
            targetName: tgtName,
            value: nr.value,
            quota: nr.quota,
            tokens: nr.tokens,
            requests: nr.requests
          });
        }
      }
    }

    // 6. Compute stacked Y offsets on each node's outgoing & incoming sides
    const sourceOffsets = new Map<string, number>();
    const targetOffsets = new Map<string, number>();

    const sortedLinks = Array.from(rawLinksMap.values()).sort((a, b) => {
      const sa = nodeLookup.get(a.sourceId);
      const sb = nodeLookup.get(b.sourceId);
      const ta = nodeLookup.get(a.targetId);
      const tb = nodeLookup.get(b.targetId);
      if (!sa || !sb || !ta || !tb) return 0;
      if (sa.colIndex !== sb.colIndex) return sa.colIndex - sb.colIndex;
      if (sa.y !== sb.y) return sa.y - sb.y;
      return ta.y - tb.y;
    });

    const links: SankeyLinkLayout[] = [];
    for (const l of sortedLinks) {
      const src = nodeLookup.get(l.sourceId);
      const tgt = nodeLookup.get(l.targetId);
      if (!src || !tgt) continue;

      const srcThick = Math.max(1.5, (l.value / (src.value || 1)) * src.height);
      const tgtThick = Math.max(1.5, (l.value / (tgt.value || 1)) * tgt.height);

      const srcOff = sourceOffsets.get(src.id) ?? 0;
      const tgtOff = targetOffsets.get(tgt.id) ?? 0;

      const y0 = src.y + Math.min(srcOff, Math.max(0, src.height - srcThick));
      const y0b = Math.min(src.y + src.height, y0 + srcThick);
      const y1 = tgt.y + Math.min(tgtOff, Math.max(0, tgt.height - tgtThick));
      const y1b = Math.min(tgt.y + tgt.height, y1 + tgtThick);

      sourceOffsets.set(src.id, srcOff + srcThick);
      targetOffsets.set(tgt.id, tgtOff + tgtThick);

      const x0 = src.x + src.width;
      const x1 = tgt.x;
      const midX = (x0 + x1) / 2;

      const pathD = `M ${x0} ${y0} C ${midX} ${y0}, ${midX} ${y1}, ${x1} ${y1} L ${x1} ${y1b} C ${midX} ${y1b}, ${midX} ${y0b}, ${x0} ${y0b} Z`;

      links.push({
        ...l,
        color: l.targetCol === 'model' ? tgt.color : src.color,
        pathD
      });
    }

    return { nodes, links, totalMetric };
  }, [filteredRecords, visibleCols, metric, topN, overflowMode]);

  // Compute highlighted connected subgraph when a node or link is selected
  const { activeNodeIds, activeLinkIds } = useMemo(() => {
    if (!selectedNodeId && !selectedLinkId) {
      return { activeNodeIds: null as Set<string> | null, activeLinkIds: null as Set<string> | null };
    }

    const nodeSet = new Set<string>();
    const linkSet = new Set<string>();

    if (selectedLinkId) {
      const link = sankeyData.links.find((l) => l.id === selectedLinkId);
      if (link) {
        linkSet.add(link.id);
        nodeSet.add(link.sourceId);
        nodeSet.add(link.targetId);
      }
      return { activeNodeIds: nodeSet, activeLinkIds: linkSet };
    }

    if (selectedNodeId) {
      nodeSet.add(selectedNodeId);

      // Walk downstream
      const downQueue = [selectedNodeId];
      while (downQueue.length > 0) {
        const cur = downQueue.shift()!;
        for (const l of sankeyData.links) {
          if (l.sourceId === cur && !linkSet.has(l.id)) {
            linkSet.add(l.id);
            if (!nodeSet.has(l.targetId)) {
              nodeSet.add(l.targetId);
              downQueue.push(l.targetId);
            }
          }
        }
      }

      // Walk upstream
      const upQueue = [selectedNodeId];
      while (upQueue.length > 0) {
        const cur = upQueue.shift()!;
        for (const l of sankeyData.links) {
          if (l.targetId === cur && !linkSet.has(l.id)) {
            linkSet.add(l.id);
            if (!nodeSet.has(l.sourceId)) {
              nodeSet.add(l.sourceId);
              upQueue.push(l.sourceId);
            }
          }
        }
      }
    }

    return { activeNodeIds: nodeSet, activeLinkIds: linkSet };
  }, [selectedNodeId, selectedLinkId, sankeyData.links]);

  const handleMouseMoveContainer = (
    e: React.MouseEvent,
    info: Omit<TooltipState, 'x' | 'y'>
  ) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setTooltip({
      ...info,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Config Bar */}
      <div className="bg-white border border-[#EAEAEA] rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* 连线粗细 */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666666] whitespace-nowrap">连线粗细</span>
            <select
              value={metric}
              onChange={(e) => {
                setMetric(e.target.value as FlowMetric);
                setSelectedNodeId(null);
                setSelectedLinkId(null);
              }}
              className="px-2.5 py-1.5 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A]"
            >
              <option value="quota">按额度</option>
              <option value="tokens">按 Token</option>
              <option value="requests">按请求数</option>
            </select>
          </div>

          {/* 显示数量 */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666666] whitespace-nowrap">显示数量</span>
            <select
              value={topN}
              onChange={(e) => {
                setTopN(Number(e.target.value));
                setSelectedNodeId(null);
                setSelectedLinkId(null);
              }}
              className="px-2.5 py-1.5 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A]"
            >
              <option value={10}>前 10</option>
              <option value={20}>前 20</option>
              <option value={50}>前 50</option>
              <option value={100}>前 100</option>
            </select>
          </div>

          {/* 超出项 */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666666] whitespace-nowrap">超出项</span>
            <select
              value={overflowMode}
              onChange={(e) => {
                setOverflowMode(e.target.value as FlowOverflowMode);
                setSelectedNodeId(null);
                setSelectedLinkId(null);
              }}
              className="px-2.5 py-1.5 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A]"
            >
              <option value="merge">合并为其他</option>
              <option value="hide">隐藏</option>
            </select>
          </div>
        </div>

        {/* 节点筛选 */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setFilterOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              selectedFilterKeys.length > 0
                ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                : 'bg-white text-[#555555] border-[#EAEAEA] hover:bg-[#F5F5F5]'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>节点筛选</span>
            {selectedFilterKeys.length > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-white/20 text-[10px] tabular-nums">
                {selectedFilterKeys.length}
              </span>
            )}
            <ChevronDown className="w-3.5 h-3.5 opacity-75" />
          </button>

          {filterOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-[#EAEAEA] rounded-md shadow-sm z-30 overflow-hidden">
              <div className="p-2.5 border-b border-[#EAEAEA] flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#999999] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={filterSearch}
                    onChange={(e) => setFilterSearch(e.target.value)}
                    placeholder="搜索节点..."
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#FAFAFA] border border-[#EAEAEA] rounded focus:outline-none focus:border-[#1A1A1A]"
                  />
                </div>
                {selectedFilterKeys.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedFilterKeys([])}
                    className="text-[11px] text-[#666666] hover:text-[#1A1A1A] px-1.5 py-1 cursor-pointer whitespace-nowrap"
                  >
                    清空
                  </button>
                )}
              </div>

              <div className="max-h-64 overflow-y-auto p-2 space-y-3">
                {ALL_COLUMNS.map((colObj) => {
                  const items = availableFilterOptions[colObj.key].filter((item) => {
                    const display = maskLabel(colObj.key, item);
                    if (!filterSearch.trim()) return true;
                    const q = filterSearch.toLowerCase();
                    return item.toLowerCase().includes(q) || display.toLowerCase().includes(q);
                  });
                  if (items.length === 0) return null;
                  return (
                    <div key={colObj.key}>
                      <div className="px-2 py-1 text-[11px] font-semibold text-[#888888]">
                        {colObj.label}
                      </div>
                      <div className="space-y-0.5">
                        {items.map((item) => {
                          const key = `${colObj.key}:${item}`;
                          const checked = selectedFilterKeys.includes(key);
                          return (
                            <label
                              key={key}
                              className="flex items-center gap-2 px-2 py-1.5 text-xs text-[#333333] hover:bg-[#F5F5F5] rounded cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleFilterKey(key)}
                                className="rounded border-[#CCCCCC] accent-[#1A1A1A]"
                              />
                              <span className="truncate font-mono text-[11px]">
                                {maskLabel(colObj.key, item)}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-3 py-2 border-t border-[#EAEAEA] bg-[#FAFAFA] flex justify-end">
                <button
                  type="button"
                  onClick={() => setFilterOpen(false)}
                  className="text-xs font-medium text-[#1A1A1A] hover:underline cursor-pointer"
                >
                  完成
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Sankey Card */}
      <div className="bg-white border border-[#EAEAEA] rounded-md overflow-hidden">
        {/* Header with column switcher */}
        <div className="px-5 py-3.5 border-b border-[#EAEAEA] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-md bg-[#F5F5F5] border border-[#EAEAEA] flex items-center justify-center text-[#1A1A1A]">
              <GitBranch className="w-3.5 h-3.5" />
            </span>
            <span className="text-sm font-semibold text-[#1A1A1A]">分流</span>
            {(selectedNodeId || selectedLinkId) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedNodeId(null);
                  setSelectedLinkId(null);
                }}
                className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 text-[11px] bg-[#F5F5F5] text-[#555555] hover:text-[#1A1A1A] border border-[#EAEAEA] rounded cursor-pointer"
              >
                <X className="w-3 h-3" />
                清除高亮
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {colWarning && (
              <span className="text-[11px] text-amber-700 mr-2">至少保留两列维度</span>
            )}
            <div className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#FAFAFA] border border-[#EAEAEA]">
              {ALL_COLUMNS.map((colObj, idx) => {
                const active = visibleCols.includes(colObj.key);
                return (
                  <React.Fragment key={colObj.key}>
                    {idx > 0 && <ChevronRight className="w-3 h-3 text-[#BBBBBB]" />}
                    <button
                      type="button"
                      onClick={() => toggleColumn(colObj.key)}
                      className={`px-2 py-0.5 text-xs rounded transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1A1A1A] text-white font-medium'
                          : 'text-[#999999] hover:text-[#1A1A1A] line-through'
                      }`}
                    >
                      {colObj.label}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        {/* Diagram Content */}
        <div
          ref={containerRef}
          className="relative p-4 min-h-[440px] flex items-center justify-center select-none"
          onMouseLeave={() => setTooltip(null)}
        >
          {spanExceededError ? (
            <div className="flex flex-col items-center justify-center text-center py-16 space-y-2">
              <AlertCircle className="w-8 h-8 text-red-500" />
              <div className="text-sm font-semibold text-[#1A1A1A]">加载失败</div>
              <div className="text-xs text-[#888888]">{spanExceededError}</div>
            </div>
          ) : sankeyData.nodes.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-16 space-y-1.5">
              <GitBranch className="w-7 h-7 text-[#CCCCCC]" />
              <div className="text-sm font-medium text-[#666666]">暂无分流数据</div>
              <div className="text-xs text-[#999999]">请调整时间范围或节点筛选条件后重试</div>
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
              className="w-full h-auto max-h-[450px] overflow-visible"
              onClick={() => {
                setSelectedNodeId(null);
                setSelectedLinkId(null);
              }}
            >
              {/* Column Headers */}
              {visibleCols.map((col, idx) => {
                const colSpacing =
                  visibleCols.length > 1
                    ? (SVG_WIDTH - PAD_X * 2 - NODE_WIDTH) / (visibleCols.length - 1)
                    : 0;
                const x = PAD_X + idx * colSpacing + NODE_WIDTH / 2;
                const label = ALL_COLUMNS.find((c) => c.key === col)?.label ?? col;
                return (
                  <text
                    key={col}
                    x={x}
                    y={18}
                    textAnchor="middle"
                    className="fill-[#888888] text-[12px] font-semibold"
                  >
                    {label}
                  </text>
                );
              })}

              {/* Links */}
              <g>
                {sankeyData.links.map((link) => {
                  const isHighlighted = !activeLinkIds || activeLinkIds.has(link.id);
                  const opacity = activeLinkIds ? (isHighlighted ? 0.62 : 0.08) : 0.34;
                  const srcDisplay = maskLabel(link.sourceCol, link.sourceName);
                  const tgtDisplay = maskLabel(link.targetCol, link.targetName);
                  const sharePct =
                    sankeyData.totalMetric > 0 ? (link.value / sankeyData.totalMetric) * 100 : 0;

                  return (
                    <path
                      key={link.id}
                      d={link.pathD}
                      fill={link.color}
                      fillOpacity={opacity}
                      className="transition-opacity duration-150 cursor-pointer hover:fill-opacity-70"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedNodeId(null);
                        setSelectedLinkId((prev) => (prev === link.id ? null : link.id));
                      }}
                      onMouseMove={(e) =>
                        handleMouseMoveContainer(e, {
                          kind: 'link',
                          title: `${srcDisplay} → ${tgtDisplay}`,
                          quota: link.quota,
                          tokens: link.tokens,
                          requests: link.requests,
                          sharePct
                        })
                      }
                      onMouseLeave={() => setTooltip(null)}
                    />
                  );
                })}
              </g>

              {/* Nodes & Labels */}
              <g>
                {sankeyData.nodes.map((node) => {
                  const isHighlighted = !activeNodeIds || activeNodeIds.has(node.id);
                  const displayName = maskLabel(node.col, node.name);
                  const isFirstCol = node.colIndex === 0;
                  const isLastCol = node.colIndex === visibleCols.length - 1;
                  const sharePct =
                    sankeyData.totalMetric > 0 ? (node.value / sankeyData.totalMetric) * 100 : 0;

                  const labelX = isFirstCol
                    ? node.x - 10
                    : isLastCol
                    ? node.x + node.width + 10
                    : node.x + node.width + 8;
                  const textAnchor = isFirstCol ? 'end' : 'start';

                  return (
                    <g
                      key={node.id}
                      opacity={isHighlighted ? 1 : 0.22}
                      className="transition-opacity duration-150 cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLinkId(null);
                        setSelectedNodeId((prev) => (prev === node.id ? null : node.id));
                      }}
                      onMouseMove={(e) =>
                        handleMouseMoveContainer(e, {
                          kind: 'node',
                          title: `${ALL_COLUMNS.find((c) => c.key === node.col)?.label} · ${displayName}`,
                          quota: node.quota,
                          tokens: node.tokens,
                          requests: node.requests,
                          sharePct
                        })
                      }
                      onMouseLeave={() => setTooltip(null)}
                    >
                      <rect
                        x={node.x}
                        y={node.y}
                        width={node.width}
                        height={node.height}
                        rx={3}
                        fill={node.color}
                      />
                      <text
                        x={labelX}
                        y={node.y + node.height / 2 - 4}
                        textAnchor={textAnchor}
                        dominantBaseline="middle"
                        className="fill-[#1A1A1A] text-[11px] font-medium"
                      >
                        {displayName.length > 20 ? `${displayName.slice(0, 19)}…` : displayName}
                      </text>
                      <text
                        x={labelX}
                        y={node.y + node.height / 2 + 9}
                        textAnchor={textAnchor}
                        dominantBaseline="middle"
                        className="fill-[#888888] text-[10px] tabular-nums"
                      >
                        {formatMetricShort(node.value, metric)} ({sharePct.toFixed(1)}%)
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          )}

          {/* Floating Tooltip */}
          {tooltip && (
            <div
              className="pointer-events-none absolute z-30 bg-[#1A1A1A] text-white text-xs rounded-md px-3 py-2.5 shadow-md min-w-[200px]"
              style={{
                left: Math.min(
                  tooltip.x + 14,
                  (containerRef.current?.clientWidth ?? 600) - 230
                ),
                top: Math.max(8, tooltip.y - 16)
              }}
            >
              <div className="font-semibold text-white pb-1.5 mb-1.5 border-b border-white/15 break-all">
                {tooltip.title}
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/70">消耗额度</span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatCnyAmount(tooltip.quota, 4)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/70">Token 数</span>
                  <span className="font-mono font-medium tabular-nums">
                    {tooltip.tokens.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/70">请求数</span>
                  <span className="font-mono font-medium tabular-nums">
                    {tooltip.requests.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 pt-1 border-t border-white/10">
                  <span className="text-white/70">占比</span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-300">
                    {tooltip.sharePct.toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-2.5 border-t border-[#EAEAEA] bg-[#FAFAFA] flex items-center justify-between text-[11px] text-[#888888]">
          <span>点击节点或连线可高亮关联路径，再次点击或点击空白处取消高亮。</span>
          <span className="tabular-nums">当前维度：{visibleCols.map((c) => ALL_COLUMNS.find((x) => x.key === c)?.label).join(' → ')}</span>
        </div>
      </div>
    </div>
  );
};
