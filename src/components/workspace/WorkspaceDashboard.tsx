import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart2,
  BarChart3,
  Coins,
  Download,
  Eye,
  EyeOff,
  Filter,
  Flame,
  Gauge,
  Hash,
  Layers,
  PieChart as PieChartIcon,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  Upload,
  Zap
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useApp } from '../../context/AppContext';
import {
  CallChartMode,
  CostChartMode,
  DEFAULT_DASHBOARD_PREFS,
  DashboardPreferences,
  HourlyModelUsageRecord,
  TimeGranularity,
  createDashboardHourlyData,
  formatCnyAmount,
  formatCompactNumber,
  getModelColor,
  pad2
} from '../../data/mockDashboardData';
import {
  DashboardFilterModal,
  DashboardFilterState,
  DashboardPreferenceModal,
  createFilterFromRange,
  resolveFilterBounds
} from './DashboardModals';
import { DashboardFlowChart } from './DashboardFlowChart';

const PREFS_STORAGE_KEY = 'xctf_dashboard_prefs_v1';

const loadStoredPreferences = (): DashboardPreferences => {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_DASHBOARD_PREFS;
    const parsed = JSON.parse(raw);
    return {
      defaultRange: parsed.defaultRange ?? DEFAULT_DASHBOARD_PREFS.defaultRange,
      defaultGranularity: parsed.defaultGranularity ?? DEFAULT_DASHBOARD_PREFS.defaultGranularity,
      defaultCostChart: parsed.defaultCostChart ?? DEFAULT_DASHBOARD_PREFS.defaultCostChart,
      defaultCallChart: parsed.defaultCallChart ?? DEFAULT_DASHBOARD_PREFS.defaultCallChart
    };
  } catch {
    return DEFAULT_DASHBOARD_PREFS;
  }
};

const GRANULARITY_LABEL: Record<TimeGranularity, string> = {
  hour: '按小时',
  day: '按天',
  week: '按周'
};

const getBucketTimestamp = (tsMs: number, granularity: TimeGranularity): number => {
  const d = new Date(tsMs);
  if (granularity === 'hour') {
    d.setMinutes(0, 0, 0);
    return d.getTime();
  }
  if (granularity === 'day') {
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  // week: Monday 00:00:00
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Sun
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d.getTime();
};

const getBucketStepMs = (granularity: TimeGranularity): number => {
  if (granularity === 'hour') return 3600 * 1000;
  if (granularity === 'day') return 24 * 3600 * 1000;
  return 7 * 24 * 3600 * 1000;
};

const formatBucketLabel = (tsMs: number, granularity: TimeGranularity): string => {
  const d = new Date(tsMs);
  if (granularity === 'hour') {
    return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:00`;
  }
  if (granularity === 'day') {
    return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  payload?: Record<string, unknown>;
}

interface CustomChartTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
  mode: 'cost' | 'calls';
}

const CustomChartTooltip: React.FC<CustomChartTooltipProps> = ({
  active,
  payload,
  label,
  mode
}) => {
  if (!active || !payload || payload.length === 0) return null;

  const nonZero = payload
    .filter((item) => typeof item.value === 'number' && item.value > 0)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  const total = nonZero.reduce((sum, item) => sum + (item.value ?? 0), 0);

  return (
    <div className="bg-[#1A1A1A] text-white rounded-md px-3 py-2.5 text-xs shadow-md min-w-[190px] max-w-[280px]">
      <div className="text-[11px] text-white/70 pb-1.5 mb-1.5 border-b border-white/15 font-mono">
        {label}
      </div>
      {nonZero.length === 0 ? (
        <div className="text-[11px] text-white/60">该时段无调用记录</div>
      ) : (
        <>
          <div className="space-y-1 max-h-44 overflow-y-auto">
            {nonZero.map((entry) => (
              <div key={entry.name} className="flex items-center justify-between gap-4 text-[11px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: entry.color || '#94A3B8' }}
                  />
                  <span className="truncate text-white/90">{entry.name}</span>
                </div>
                <span className="font-mono font-medium tabular-nums shrink-0">
                  {mode === 'cost'
                    ? formatCnyAmount(entry.value ?? 0, 4)
                    : `${Math.round(entry.value ?? 0).toLocaleString()} 次`}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-4 pt-1.5 mt-1.5 border-t border-white/15 text-[11px] font-semibold">
            <span className="text-white/70">合计</span>
            <span className="font-mono tabular-nums">
              {mode === 'cost' ? formatCnyAmount(total, 4) : `${Math.round(total).toLocaleString()} 次`}
            </span>
          </div>
        </>
      )}
    </div>
  );
};

export const WorkspaceDashboard: React.FC = () => {
  const { user, setWorkspaceSubTab, showToast } = useApp();

  // Persistent preferences
  const [preferences, setPreferences] = useState<DashboardPreferences>(() => loadStoredPreferences());

  // Shared filter across「模型调用分析」and「分流」
  const [filter, setFilter] = useState<DashboardFilterState>(() => {
    const prefs = loadStoredPreferences();
    return createFilterFromRange(prefs.defaultRange, prefs.defaultGranularity);
  });

  // Sub-tab & chart display states
  const [activeSubTab, setActiveSubTab] = useState<'analytics' | 'flow'>('analytics');
  const [costChartMode, setCostChartMode] = useState<CostChartMode>(() => loadStoredPreferences().defaultCostChart);
  const [callChartMode, setCallChartMode] = useState<CallChartMode>(() => loadStoredPreferences().defaultCallChart);
  const [privacyHidden, setPrivacyHidden] = useState(false);

  // Legend solo selection
  const [soloCostModel, setSoloCostModel] = useState<string | null>(null);
  const [soloCallModel, setSoloCallModel] = useState<string | null>(null);

  // Modals
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [prefModalOpen, setPrefModalOpen] = useState(false);

  // Authoritative 30-day hourly dataset for current account
  const allHourlyRecords: HourlyModelUsageRecord[] = useMemo(() => createDashboardHourlyData(), []);

  // Section 1: Overview metrics (always current user's own account)
  const overviewMetrics = useMemo(() => {
    const nowMs = Date.now();
    const cutoff24h = nowMs - 24 * 3600 * 1000;
    let last24hCost = 0;
    let totalCost = 0;
    let totalRequests = 0;

    for (const r of allHourlyRecords) {
      totalCost += r.cost;
      totalRequests += r.requests;
      if (r.timestampMs >= cutoff24h) {
        last24hCost += r.cost;
      }
    }

    const balance = user?.balance ?? 0;
    let balanceStatus: { label: string; dotClass: string; textClass: string };
    if (balance <= 0) {
      balanceStatus = { label: '已耗尽', dotClass: 'bg-red-500', textClass: 'text-red-600' };
    } else if (balance < 50 || (last24hCost > 0 && balance / last24hCost < 3)) {
      balanceStatus = { label: '余额偏低', dotClass: 'bg-amber-500', textClass: 'text-amber-600' };
    } else {
      balanceStatus = { label: '正常', dotClass: 'bg-emerald-500', textClass: 'text-emerald-600' };
    }

    let availableDuration = '暂无使用记录';
    if (last24hCost > 0) {
      const days = balance / last24hCost;
      if (balance <= 0) {
        availableDuration = '0 小时';
      } else if (days >= 365) {
        availableDuration = '> 365 天';
      } else if (days >= 1) {
        availableDuration = `约 ${Math.round(days)} 天`;
      } else {
        availableDuration = `约 ${Math.max(1, Math.round(days * 24))} 小时`;
      }
    }

    return {
      last24hCost,
      totalCost,
      totalRequests,
      balance,
      balanceStatus,
      availableDuration
    };
  }, [allHourlyRecords, user?.balance]);

  // Resolve active time bounds
  const bounds = useMemo(() => resolveFilterBounds(filter), [filter]);

  // Records filtered by time range (empty when >365 days per specification)
  const scopedRecords = useMemo(() => {
    if (bounds.isSpanExceeded) return [];
    return allHourlyRecords.filter(
      (r) => r.timestampMs >= bounds.startMs && r.timestampMs <= bounds.endMs
    );
  }, [allHourlyRecords, bounds]);

  // 7 KPI summary metrics
  const kpiStats = useMemo(() => {
    if (bounds.isSpanExceeded || scopedRecords.length === 0) {
      return {
        requests: 0,
        cost: 0,
        totalTokens: 0,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        avgRpm: 0,
        avgTpm: 0
      };
    }

    let requests = 0;
    let cost = 0;
    let totalTokens = 0;
    let cacheReadTokens = 0;
    let cacheWriteTokens = 0;

    for (const r of scopedRecords) {
      requests += r.requests;
      cost += r.cost;
      totalTokens += r.inputTokens + r.outputTokens;
      cacheReadTokens += r.cacheReadTokens;
      cacheWriteTokens += r.cacheWriteTokens;
    }

    const spanMinutes = Math.max(1, (bounds.endMs - bounds.startMs) / 60000);
    return {
      requests,
      cost,
      totalTokens,
      cacheReadTokens,
      cacheWriteTokens,
      avgRpm: requests / spanMinutes,
      avgTpm: totalTokens / spanMinutes
    };
  }, [scopedRecords, bounds]);

  // Build time buckets & model series for Cost Distribution (top 15 + 其他) and Call Trend (top 20 + 其他)
  const chartDatasets = useMemo(() => {
    if (scopedRecords.length === 0) {
      return {
        costSeriesKeys: [] as string[],
        costChartData: [] as Record<string, string | number>[],
        callSeriesKeys: [] as string[],
        callTrendData: [] as Record<string, string | number>[],
        distributionData: [] as { name: string; value: number; share: number; color: string }[],
        rankingData: [] as { name: string; value: number; share: number; color: string }[]
      };
    }

    // Aggregate totals by model
    const costByModel = new Map<string, number>();
    const callsByModel = new Map<string, number>();
    let totalCalls = 0;

    for (const r of scopedRecords) {
      costByModel.set(r.model, (costByModel.get(r.model) ?? 0) + r.cost);
      callsByModel.set(r.model, (callsByModel.get(r.model) ?? 0) + r.requests);
      totalCalls += r.requests;
    }

    const sortedByCost = Array.from(costByModel.entries()).sort((a, b) => b[1] - a[1]);
    const top15Cost = sortedByCost.slice(0, 15).map(([m]) => m);
    const hasOtherCost = sortedByCost.length > 15;
    const costSeriesKeys = hasOtherCost ? [...top15Cost, '其他'] : top15Cost;
    const top15CostSet = new Set(top15Cost);

    const sortedByCalls = Array.from(callsByModel.entries()).sort((a, b) => b[1] - a[1]);
    const top20Calls = sortedByCalls.slice(0, 20).map(([m]) => m);
    const hasOtherCalls = sortedByCalls.length > 20;
    const callSeriesKeys = hasOtherCalls ? [...top20Calls, '其他'] : top20Calls;
    const top20CallsSet = new Set(top20Calls);

    // Build continuous bucket timestamps across [startMs, endMs], left-padding to at least 7 buckets
    const stepMs = getBucketStepMs(filter.granularity);
    const endBucket = getBucketTimestamp(bounds.endMs, filter.granularity);
    let startBucket = getBucketTimestamp(bounds.startMs, filter.granularity);

    const bucketTimestamps: number[] = [];
    for (let ts = startBucket; ts <= endBucket; ts += stepMs) {
      bucketTimestamps.push(ts);
      if (bucketTimestamps.length > 400) break;
    }

    while (bucketTimestamps.length < 7) {
      startBucket = (bucketTimestamps[0] ?? endBucket) - stepMs;
      bucketTimestamps.unshift(startBucket);
    }

    const costMap = new Map<number, Record<string, number>>();
    const callsMap = new Map<number, Record<string, number>>();
    for (const ts of bucketTimestamps) {
      costMap.set(ts, {});
      callsMap.set(ts, {});
    }

    for (const r of scopedRecords) {
      const bTs = getBucketTimestamp(r.timestampMs, filter.granularity);
      const cBucket = costMap.get(bTs);
      if (cBucket) {
        const key = top15CostSet.has(r.model) ? r.model : '其他';
        cBucket[key] = (cBucket[key] ?? 0) + r.cost;
      }
      const qBucket = callsMap.get(bTs);
      if (qBucket) {
        const key = top20CallsSet.has(r.model) ? r.model : '其他';
        qBucket[key] = (qBucket[key] ?? 0) + r.requests;
      }
    }

    const costChartData = bucketTimestamps.map((ts) => {
      const row: Record<string, string | number> = {
        label: formatBucketLabel(ts, filter.granularity)
      };
      const bucket = costMap.get(ts) ?? {};
      for (const key of costSeriesKeys) {
        row[key] = Number((bucket[key] ?? 0).toFixed(5));
      }
      return row;
    });

    const callTrendData = bucketTimestamps.map((ts) => {
      const row: Record<string, string | number> = {
        label: formatBucketLabel(ts, filter.granularity)
      };
      const bucket = callsMap.get(ts) ?? {};
      for (const key of callSeriesKeys) {
        row[key] = bucket[key] ?? 0;
      }
      return row;
    });

    const distributionData = sortedByCalls.map(([name, value], idx) => ({
      name,
      value,
      share: totalCalls > 0 ? (value / totalCalls) * 100 : 0,
      color: getModelColor(name, idx)
    }));

    const rankingTop = sortedByCalls.slice(0, 20).map(([name, value], idx) => ({
      name,
      value,
      share: totalCalls > 0 ? (value / totalCalls) * 100 : 0,
      color: getModelColor(name, idx)
    }));
    if (sortedByCalls.length > 20) {
      const otherVal = sortedByCalls.slice(20).reduce((acc, [, v]) => acc + v, 0);
      rankingTop.push({
        name: '其他',
        value: otherVal,
        share: totalCalls > 0 ? (otherVal / totalCalls) * 100 : 0,
        color: getModelColor('其他')
      });
    }

    return {
      costSeriesKeys,
      costChartData,
      callSeriesKeys,
      callTrendData,
      distributionData,
      rankingData: rankingTop
    };
  }, [scopedRecords, filter.granularity, bounds.startMs, bounds.endMs]);

  const handleSavePreferences = (nextPrefs: DashboardPreferences) => {
    setPreferences(nextPrefs);
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(nextPrefs));
    } catch {
      // Ignore storage quota errors
    }
    setFilter(createFilterFromRange(nextPrefs.defaultRange, nextPrefs.defaultGranularity));
    setCostChartMode(nextPrefs.defaultCostChart);
    setCallChartMode(nextPrefs.defaultCallChart);
    setSoloCostModel(null);
    setSoloCallModel(null);
    showToast('偏好设置已保存并立即生效');
  };

  const handleApplyFilter = (nextFilter: DashboardFilterState) => {
    setFilter(nextFilter);
    setSoloCostModel(null);
    setSoloCallModel(null);
  };

  const activeRangeSummary = useMemo(() => {
    const s = new Date(bounds.startMs);
    const e = new Date(bounds.endMs);
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    return `${fmt(s)} ~ ${fmt(e)} · ${GRANULARITY_LABEL[filter.granularity]}`;
  }, [bounds.startMs, bounds.endMs, filter.granularity]);

  const visibleCostKeys = soloCostModel
    ? chartDatasets.costSeriesKeys.filter((k) => k === soloCostModel)
    : chartDatasets.costSeriesKeys;

  const visibleCallKeys = soloCallModel
    ? chartDatasets.callSeriesKeys.filter((k) => k === soloCallModel)
    : chartDatasets.callSeriesKeys;

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-[#1A1A1A]">
      {/* Page Title & Subtitle (Consistent with other Workspace Tabs) */}
      <div className="pb-4 border-b border-[#EAEAEA] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A1A] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#1A1A1A]" />
            数据看板
          </h1>
          <p className="text-xs text-[#888888] mt-1">
            查看当前账户额度概览、模型调用消耗分布与请求分流情况，数据按整点小时汇总。
          </p>
        </div>
        <div className="text-[11px] text-[#888888] font-mono tabular-nums">
          统计范围：{activeRangeSummary}
        </div>
      </div>

      {/* ================= Section 1: 概览 ================= */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1A1A1A]">概览</h2>
          <span className="text-[11px] text-[#888888]">仅统计当前账户数据 · 余额不含订阅额度</span>
        </div>

        <div className="bg-white border border-[#EAEAEA] rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left: 用量概览 */}
          <div className="lg:col-span-8 p-5 border-b lg:border-b-0 lg:border-r border-[#EAEAEA] flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1A1A1A]">用量概览</h3>
              <p className="text-xs text-[#888888] mt-0.5">监控余额、用量和请求量</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-4">
              {/* 近 24 小时消耗 */}
              <div className="border border-[#EAEAEA] rounded-md p-4 bg-white flex flex-col justify-between relative overflow-hidden">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#555555]">
                    <span className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Flame className="w-3.5 h-3.5" />
                    </span>
                    <span>近 24 小时消耗</span>
                  </div>
                  <div
                    className="text-2xl font-bold text-[#1A1A1A] mt-3 tabular-nums tracking-tight"
                    title={`¥${overviewMetrics.last24hCost.toFixed(5)}`}
                  >
                    {formatCnyAmount(overviewMetrics.last24hCost, 2)}
                  </div>
                  <div className="text-[11px] text-[#999999] mt-1">近 24 小时消耗量 (CNY)</div>
                </div>
                <div className="h-[2px] bg-blue-500/80 rounded-full mt-4" />
              </div>

              {/* 历史使用情况 */}
              <div className="border border-[#EAEAEA] rounded-md p-4 bg-white flex flex-col justify-between relative overflow-hidden">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#555555]">
                    <span className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <TrendingUp className="w-3.5 h-3.5" />
                    </span>
                    <span>历史使用情况</span>
                  </div>
                  <div
                    className="text-2xl font-bold text-[#1A1A1A] mt-3 tabular-nums tracking-tight"
                    title={`¥${overviewMetrics.totalCost.toFixed(4)}`}
                  >
                    {formatCnyAmount(overviewMetrics.totalCost, 2)}
                  </div>
                  <div className="text-[11px] text-[#999999] mt-1">总消耗 (CNY)</div>
                </div>
                <div className="h-[2px] bg-emerald-500/80 rounded-full mt-4" />
              </div>

              {/* 请求计数 */}
              <div className="border border-[#EAEAEA] rounded-md p-4 bg-white flex flex-col justify-between relative overflow-hidden">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#555555]">
                    <span className="w-6 h-6 rounded-md bg-violet-50 text-violet-600 flex items-center justify-center">
                      <Activity className="w-3.5 h-3.5" />
                    </span>
                    <span>请求计数</span>
                  </div>
                  <div className="text-2xl font-bold text-[#1A1A1A] mt-3 tabular-nums tracking-tight">
                    {overviewMetrics.totalRequests.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[#999999] mt-1">总请求数</div>
                </div>
                <div className="h-[2px] bg-violet-500/80 rounded-full mt-4" />
              </div>
            </div>
          </div>

          {/* Right: 剩余额度 */}
          <div className="lg:col-span-4 p-5 bg-[#FAFAFA] flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#666666]">剩余额度</span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${overviewMetrics.balanceStatus.textClass}`}
                >
                  <span className={`w-2 h-2 rounded-full ${overviewMetrics.balanceStatus.dotClass}`} />
                  {overviewMetrics.balanceStatus.label}
                </span>
              </div>

              <div className="text-3xl font-bold text-[#1A1A1A] tabular-nums tracking-tight">
                ¥{overviewMetrics.balance.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="bg-white border border-[#EAEAEA] rounded-md p-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-[#888888]">
                    <Flame className="w-3 h-3 text-[#666666]" />
                    <span>近 24 小时消耗</span>
                  </div>
                  <div className="text-sm font-bold text-[#1A1A1A] mt-1 tabular-nums">
                    {formatCnyAmount(overviewMetrics.last24hCost, 2)}
                  </div>
                </div>
                <div className="bg-white border border-[#EAEAEA] rounded-md p-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-[#888888]">
                    <ShieldCheck className="w-3 h-3 text-[#666666]" />
                    <span>可用时长</span>
                  </div>
                  <div className="text-sm font-bold text-[#1A1A1A] mt-1 tabular-nums">
                    {overviewMetrics.availableDuration}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setWorkspaceSubTab('points')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-md bg-[#1A1A1A] hover:bg-[#333333] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>钱包</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ================= Section 2: 模型调用分析 / 分流 ================= */}
      <section className="space-y-4">
        {/* Sub-header: Dynamic Title + Tabs + Right Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-bold text-[#1A1A1A]">
              {activeSubTab === 'analytics' ? '模型调用分析' : '分流'}
            </h2>

            <div className="inline-flex items-center p-0.5 bg-[#F2F2F2] border border-[#EAEAEA] rounded-md">
              <button
                type="button"
                onClick={() => setActiveSubTab('analytics')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  activeSubTab === 'analytics'
                    ? 'bg-[#1A1A1A] text-white'
                    : 'text-[#666666] hover:text-[#1A1A1A]'
                }`}
              >
                模型调用分析
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab('flow')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  activeSubTab === 'flow'
                    ? 'bg-[#1A1A1A] text-white'
                    : 'text-[#666666] hover:text-[#1A1A1A]'
                }`}
              >
                分流
              </button>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {activeSubTab === 'analytics' ? (
              <button
                type="button"
                onClick={() => setPrefModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-[#333333] rounded-md transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>偏好设置</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPrivacyHidden((v) => !v)}
                title={privacyHidden ? '显示敏感数据' : '隐藏敏感数据'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-md transition-colors cursor-pointer ${
                  privacyHidden
                    ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                    : 'bg-white text-[#333333] border-[#EAEAEA] hover:bg-[#F5F5F5]'
                }`}
              >
                {privacyHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{privacyHidden ? '已隐藏敏感数据' : '隐藏敏感数据'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setFilterModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-[#333333] rounded-md transition-colors cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>筛选</span>
            </button>
          </div>
        </div>

        {activeSubTab === 'analytics' ? (
          <div className="space-y-4">
            {/* 7-Column KPI Strip */}
            <div className="bg-white border border-[#EAEAEA] rounded-md grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-[#EAEAEA]">
              {/* 总数 */}
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#666666]">
                  <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Hash className="w-3 h-3" />
                  </span>
                  <span>总数</span>
                </div>
                <div
                  className="text-xl font-bold text-[#1A1A1A] mt-2 tabular-nums"
                  title={`${kpiStats.requests.toLocaleString()} 次`}
                >
                  {formatCompactNumber(kpiStats.requests)}
                </div>
                <div className="text-[11px] text-[#999999] mt-0.5">统计计数</div>
              </div>

              {/* 总额度 */}
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#666666]">
                  <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Coins className="w-3 h-3" />
                  </span>
                  <span>总额度</span>
                </div>
                <div
                  className="text-xl font-bold text-[#1A1A1A] mt-2 tabular-nums"
                  title={`¥${kpiStats.cost.toFixed(5)}`}
                >
                  {formatCnyAmount(kpiStats.cost, 4)}
                </div>
                <div className="text-[11px] text-[#999999] mt-0.5">统计配额</div>
              </div>

              {/* 总 TOKEN 数 */}
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#666666]">
                  <span className="w-5 h-5 rounded-full bg-violet-50 text-violet-600 flex items-center justify-center">
                    <Layers className="w-3 h-3" />
                  </span>
                  <span>总 TOKEN 数</span>
                </div>
                <div
                  className="text-xl font-bold text-[#1A1A1A] mt-2 tabular-nums"
                  title={kpiStats.totalTokens.toLocaleString()}
                >
                  {formatCompactNumber(kpiStats.totalTokens)}
                </div>
                <div className="text-[11px] text-[#999999] mt-0.5">统计 Token 数</div>
              </div>

              {/* 缓存读取 */}
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#666666]">
                  <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Download className="w-3 h-3" />
                  </span>
                  <span>缓存读取</span>
                </div>
                <div
                  className="text-xl font-bold text-[#1A1A1A] mt-2 tabular-nums"
                  title={kpiStats.cacheReadTokens.toLocaleString()}
                >
                  {formatCompactNumber(kpiStats.cacheReadTokens)}
                </div>
                <div className="text-[11px] text-[#999999] mt-0.5">统计 Token 数</div>
              </div>

              {/* 缓存写入 */}
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#666666]">
                  <span className="w-5 h-5 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center">
                    <Upload className="w-3 h-3" />
                  </span>
                  <span>缓存写入</span>
                </div>
                <div
                  className="text-xl font-bold text-[#1A1A1A] mt-2 tabular-nums"
                  title={kpiStats.cacheWriteTokens.toLocaleString()}
                >
                  {formatCompactNumber(kpiStats.cacheWriteTokens)}
                </div>
                <div className="text-[11px] text-[#999999] mt-0.5">统计 Token 数</div>
              </div>

              {/* 平均 RPM */}
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#666666]">
                  <span className="w-5 h-5 rounded-full bg-cyan-50 text-cyan-600 flex items-center justify-center">
                    <Gauge className="w-3 h-3" />
                  </span>
                  <span>平均 RPM</span>
                </div>
                <div
                  className="text-xl font-bold text-[#1A1A1A] mt-2 tabular-nums"
                  title={`${kpiStats.avgRpm.toFixed(4)} req/min`}
                >
                  {kpiStats.avgRpm.toFixed(2)}
                </div>
                <div className="text-[11px] text-[#999999] mt-0.5">每分钟请求数</div>
              </div>

              {/* 平均 TPM */}
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#666666]">
                  <span className="w-5 h-5 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Zap className="w-3 h-3" />
                  </span>
                  <span>平均 TPM</span>
                </div>
                <div
                  className="text-xl font-bold text-[#1A1A1A] mt-2 tabular-nums"
                  title={`${Math.round(kpiStats.avgTpm).toLocaleString()} tok/min`}
                >
                  {kpiStats.avgTpm >= 10000
                    ? formatCompactNumber(kpiStats.avgTpm)
                    : kpiStats.avgTpm.toFixed(1)}
                </div>
                <div className="text-[11px] text-[#999999] mt-0.5">每分钟 Token 数</div>
              </div>
            </div>

            {/* Card 1: 消耗分布 */}
            <div className="bg-white border border-[#EAEAEA] rounded-md overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#EAEAEA] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <BarChart2 className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-semibold text-[#1A1A1A]">消耗分布</span>
                  <span className="text-xs text-[#888888] tabular-nums">
                    总计：{formatCnyAmount(kpiStats.cost, 2)}
                  </span>
                </div>

                <div className="inline-flex items-center p-0.5 bg-[#F5F5F5] border border-[#EAEAEA] rounded-md">
                  <button
                    type="button"
                    onClick={() => setCostChartMode('bar')}
                    className={`px-2.5 py-1 text-xs rounded transition-colors cursor-pointer ${
                      costChartMode === 'bar'
                        ? 'bg-white text-[#1A1A1A] font-semibold shadow-2xs'
                        : 'text-[#666666] hover:text-[#1A1A1A]'
                    }`}
                  >
                    柱状图
                  </button>
                  <button
                    type="button"
                    onClick={() => setCostChartMode('area')}
                    className={`px-2.5 py-1 text-xs rounded transition-colors cursor-pointer ${
                      costChartMode === 'area'
                        ? 'bg-white text-[#1A1A1A] font-semibold shadow-2xs'
                        : 'text-[#666666] hover:text-[#1A1A1A]'
                    }`}
                  >
                    面积图
                  </button>
                </div>
              </div>

              <div className="p-5">
                {chartDatasets.costChartData.length === 0 ? (
                  <div className="h-[260px] flex flex-col items-center justify-center text-center space-y-1">
                    <div className="text-sm font-medium text-[#666666]">暂无消耗分布数据</div>
                    <div className="text-xs text-[#999999]">
                      {bounds.isSpanExceeded
                        ? '时间跨度超过 365 天上限，请缩短筛选范围'
                        : '当前筛选时间范围内暂无模型调用消耗'}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="h-[280px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        {costChartMode === 'bar' ? (
                          <BarChart
                            data={chartDatasets.costChartData}
                            margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEFEF" />
                            <XAxis
                              dataKey="label"
                              tick={{ fontSize: 11, fill: '#888888' }}
                              axisLine={{ stroke: '#EAEAEA' }}
                              tickLine={false}
                              minTickGap={24}
                            />
                            <YAxis
                              tick={{ fontSize: 11, fill: '#888888' }}
                              axisLine={false}
                              tickLine={false}
                              width={52}
                              tickFormatter={(v: number) => (v === 0 ? '0' : `¥${v.toFixed(2)}`)}
                            />
                            <Tooltip
                              content={<CustomChartTooltip mode="cost" />}
                              cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                            />
                            {visibleCostKeys.map((model, idx) => (
                              <Bar
                                key={model}
                                dataKey={model}
                                stackId="cost"
                                fill={getModelColor(model, idx)}
                                radius={
                                  idx === visibleCostKeys.length - 1 ? [2, 2, 0, 0] : [0, 0, 0, 0]
                                }
                                maxBarSize={56}
                              />
                            ))}
                          </BarChart>
                        ) : (
                          <AreaChart
                            data={chartDatasets.costChartData}
                            margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEFEF" />
                            <XAxis
                              dataKey="label"
                              tick={{ fontSize: 11, fill: '#888888' }}
                              axisLine={{ stroke: '#EAEAEA' }}
                              tickLine={false}
                              minTickGap={24}
                            />
                            <YAxis
                              tick={{ fontSize: 11, fill: '#888888' }}
                              axisLine={false}
                              tickLine={false}
                              width={52}
                              tickFormatter={(v: number) => (v === 0 ? '0' : `¥${v.toFixed(2)}`)}
                            />
                            <Tooltip content={<CustomChartTooltip mode="cost" />} />
                            {visibleCostKeys.map((model, idx) => {
                              const color = getModelColor(model, idx);
                              return (
                                <Area
                                  key={model}
                                  type="monotone"
                                  dataKey={model}
                                  stackId="cost"
                                  stroke={color}
                                  fill={color}
                                  fillOpacity={0.35}
                                  strokeWidth={1.75}
                                />
                              );
                            })}
                          </AreaChart>
                        )}
                      </ResponsiveContainer>
                    </div>

                    {/* Interactive Legend */}
                    <div className="mt-4 pt-3 border-t border-[#F2F2F2] flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                      {chartDatasets.costSeriesKeys.map((model, idx) => {
                        const isMuted = soloCostModel !== null && soloCostModel !== model;
                        return (
                          <button
                            key={model}
                            type="button"
                            onClick={() =>
                              setSoloCostModel((prev) => (prev === model ? null : model))
                            }
                            className={`inline-flex items-center gap-1.5 text-xs transition-opacity cursor-pointer ${
                              isMuted ? 'opacity-35 hover:opacity-70' : 'text-[#444444] hover:text-[#1A1A1A]'
                            }`}
                            title="点击仅看该模型，再次点击恢复全部"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: getModelColor(model, idx) }}
                            />
                            <span className="font-mono text-[11px]">{model}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Card 2: 模型调用分析 */}
            <div className="bg-white border border-[#EAEAEA] rounded-md overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#EAEAEA] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-md bg-violet-50 text-violet-600 flex items-center justify-center">
                    <PieChartIcon className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-semibold text-[#1A1A1A]">模型调用分析</span>
                  <span className="text-xs text-[#888888] tabular-nums">
                    总计：{kpiStats.requests.toLocaleString()}
                  </span>
                </div>

                <div className="inline-flex items-center p-0.5 bg-[#F5F5F5] border border-[#EAEAEA] rounded-md">
                  {(
                    [
                      { key: 'trend', label: '调用趋势' },
                      { key: 'distribution', label: '调用次数分布' },
                      { key: 'ranking', label: '调用次数排行' }
                    ] as { key: CallChartMode; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setCallChartMode(item.key)}
                      className={`px-2.5 py-1 text-xs rounded transition-colors cursor-pointer ${
                        callChartMode === item.key
                          ? 'bg-white text-[#1A1A1A] font-semibold shadow-2xs'
                          : 'text-[#666666] hover:text-[#1A1A1A]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5">
                {chartDatasets.callTrendData.length === 0 ? (
                  <div className="h-[260px] flex flex-col items-center justify-center text-center space-y-1">
                    <div className="text-sm font-medium text-[#666666]">暂无调用统计数据</div>
                    <div className="text-xs text-[#999999]">
                      {bounds.isSpanExceeded
                        ? '时间跨度超过 365 天上限，请缩短筛选范围'
                        : '当前筛选时间范围内暂无模型调用记录'}
                    </div>
                  </div>
                ) : callChartMode === 'trend' ? (
                  <>
                    <div className="text-xs font-semibold text-[#1A1A1A] mb-3">调用趋势</div>
                    <div className="h-[270px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={chartDatasets.callTrendData}
                          margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEFEF" />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 11, fill: '#888888' }}
                            axisLine={{ stroke: '#EAEAEA' }}
                            tickLine={false}
                            minTickGap={24}
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: '#888888' }}
                            axisLine={false}
                            tickLine={false}
                            width={42}
                            allowDecimals={false}
                          />
                          <Tooltip content={<CustomChartTooltip mode="calls" />} />
                          {visibleCallKeys.map((model, idx) => {
                            const color = getModelColor(model, idx);
                            return (
                              <Area
                                key={model}
                                type="monotone"
                                dataKey={model}
                                stroke={color}
                                fill={color}
                                fillOpacity={0.12}
                                strokeWidth={1.8}
                                dot={false}
                                activeDot={{ r: 3.5 }}
                              />
                            );
                          })}
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Interactive Legend */}
                    <div className="mt-4 pt-3 border-t border-[#F2F2F2] flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                      {chartDatasets.callSeriesKeys.map((model, idx) => {
                        const isMuted = soloCallModel !== null && soloCallModel !== model;
                        return (
                          <button
                            key={model}
                            type="button"
                            onClick={() =>
                              setSoloCallModel((prev) => (prev === model ? null : model))
                            }
                            className={`inline-flex items-center gap-1.5 text-xs transition-opacity cursor-pointer ${
                              isMuted ? 'opacity-35 hover:opacity-70' : 'text-[#444444] hover:text-[#1A1A1A]'
                            }`}
                            title="点击仅看该模型，再次点击恢复全部"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: getModelColor(model, idx) }}
                            />
                            <span className="font-mono text-[11px]">{model}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : callChartMode === 'distribution' ? (
                  <>
                    <div className="text-xs font-semibold text-[#1A1A1A] mb-3">调用次数分布</div>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                      {/* Donut Chart */}
                      <div className="lg:col-span-5 h-[260px] relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={chartDatasets.distributionData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={62}
                              outerRadius={104}
                              paddingAngle={1.5}
                            >
                              {chartDatasets.distributionData.map((entry) => (
                                <Cell
                                  key={entry.name}
                                  fill={entry.color}
                                  fillOpacity={
                                    soloCallModel && soloCallModel !== entry.name ? 0.25 : 1
                                  }
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(value: unknown, name: unknown) => [
                                `${Number(value).toLocaleString()} 次`,
                                String(name)
                              ]}
                              contentStyle={{
                                backgroundColor: '#1A1A1A',
                                border: 'none',
                                borderRadius: '6px',
                                color: '#FFFFFF',
                                fontSize: '12px'
                              }}
                              itemStyle={{ color: '#FFFFFF' }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-[11px] text-[#888888]">总调用</span>
                          <span className="text-lg font-bold text-[#1A1A1A] tabular-nums">
                            {kpiStats.requests.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Ranked Share Breakdown */}
                      <div className="lg:col-span-7 space-y-2 max-h-[270px] overflow-y-auto pr-1">
                        {chartDatasets.distributionData.map((item) => {
                          const muted = soloCallModel !== null && soloCallModel !== item.name;
                          return (
                            <button
                              key={item.name}
                              type="button"
                              onClick={() =>
                                setSoloCallModel((prev) => (prev === item.name ? null : item.name))
                              }
                              className={`w-full text-left p-2 rounded-md border transition-colors cursor-pointer ${
                                muted
                                  ? 'opacity-40 border-transparent hover:bg-[#FAFAFA]'
                                  : 'border-[#F0F0F0] hover:bg-[#FAFAFA]'
                              }`}
                            >
                              <div className="flex items-center justify-between text-xs mb-1.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                                    style={{ backgroundColor: item.color }}
                                  />
                                  <span className="font-mono text-[#1A1A1A] truncate">
                                    {item.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 shrink-0 tabular-nums">
                                  <span className="font-semibold text-[#1A1A1A]">
                                    {item.value.toLocaleString()} 次
                                  </span>
                                  <span className="text-[#888888] w-12 text-right">
                                    {item.share.toFixed(1)}%
                                  </span>
                                </div>
                              </div>
                              <div className="h-1.5 w-full bg-[#F2F2F2] rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.max(2, item.share)}%`,
                                    backgroundColor: item.color
                                  }}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-xs font-semibold text-[#1A1A1A] mb-3">
                      调用次数排行（按调用量降序，最多展示前 20 个模型）
                    </div>
                    <div className="h-[310px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={chartDatasets.rankingData}
                          layout="vertical"
                          margin={{ top: 4, right: 32, left: 16, bottom: 4 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#EFEFEF" />
                          <XAxis
                            type="number"
                            tick={{ fontSize: 11, fill: '#888888' }}
                            axisLine={{ stroke: '#EAEAEA' }}
                            tickLine={false}
                            allowDecimals={false}
                          />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={150}
                            tick={{ fontSize: 11, fill: '#333333' }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            formatter={(value: unknown) => [`${Number(value).toLocaleString()} 次`, '调用次数']}
                            contentStyle={{
                              backgroundColor: '#1A1A1A',
                              border: 'none',
                              borderRadius: '6px',
                              color: '#FFFFFF',
                              fontSize: '12px'
                            }}
                            itemStyle={{ color: '#FFFFFF' }}
                            cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                          />
                          <Bar dataKey="value" radius={[0, 3, 3, 0]} maxBarSize={24}>
                            {chartDatasets.rankingData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <DashboardFlowChart
            records={scopedRecords}
            privacyHidden={privacyHidden}
            spanExceededError={
              bounds.isSpanExceeded
                ? '查询时间跨度超过 365 天上限，请点击右上角「筛选」缩短时间范围后重试。'
                : null
            }
          />
        )}
      </section>

      {/* Modals */}
      <DashboardFilterModal
        open={filterModalOpen}
        title={activeSubTab === 'flow' ? '分流筛选' : '模型分析筛选'}
        currentFilter={filter}
        preferences={preferences}
        onClose={() => setFilterModalOpen(false)}
        onApply={handleApplyFilter}
      />

      <DashboardPreferenceModal
        open={prefModalOpen}
        preferences={preferences}
        onClose={() => setPrefModalOpen(false)}
        onSave={handleSavePreferences}
      />
    </div>
  );
};
