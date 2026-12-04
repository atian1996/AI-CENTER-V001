export type QuickRangeKey = '1d' | '7d' | '14d' | '29d';
export type TimeGranularity = 'hour' | 'day' | 'week';
export type CostChartMode = 'bar' | 'area';
export type CallChartMode = 'trend' | 'distribution' | 'ranking';
export type FlowMetric = 'quota' | 'tokens' | 'requests';
export type FlowOverflowMode = 'merge' | 'hide';

export interface DashboardPreferences {
  defaultRange: QuickRangeKey;
  defaultGranularity: TimeGranularity;
  defaultCostChart: CostChartMode;
  defaultCallChart: CallChartMode;
}

export const DEFAULT_DASHBOARD_PREFS: DashboardPreferences = {
  defaultRange: '1d',
  defaultGranularity: 'hour',
  defaultCostChart: 'bar',
  defaultCallChart: 'trend'
};

export interface HourlyModelUsageRecord {
  timestampMs: number; // 整点小时毫秒时间戳
  model: string;
  tokenName: string;
  group: string;
  requests: number;
  cost: number; // CNY (¥)
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
}

export const DASHBOARD_MODELS = [
  'glm-5.3-flash',
  'deepseek-v4-flash',
  'deepseek-v4-flash-0731',
  'claude-fable-5',
  'gpt-5.6-sol',
  'gpt-4o-mini',
  'Qwen2.5-72B-Instruct',
  'DeepSeek-R1-Distill-70B'
] as const;

export const MODEL_COLOR_PALETTE: Record<string, string> = {
  'glm-5.3-flash': '#F97316',
  'deepseek-v4-flash': '#2563EB',
  'deepseek-v4-flash-0731': '#06B6D4',
  'claude-fable-5': '#7C3AED',
  'gpt-5.6-sol': '#10B981',
  'gpt-4o-mini': '#EAB308',
  'Qwen2.5-72B-Instruct': '#EC4899',
  'DeepSeek-R1-Distill-70B': '#6366F1',
  其他: '#94A3B8'
};

const FALLBACK_COLORS = [
  '#F97316',
  '#2563EB',
  '#06B6D4',
  '#7C3AED',
  '#10B981',
  '#EAB308',
  '#EC4899',
  '#6366F1',
  '#14B8A6',
  '#F43F5E',
  '#8B5CF6',
  '#0EA5E9'
];

export const getModelColor = (model: string, idx = 0): string => {
  if (MODEL_COLOR_PALETTE[model]) return MODEL_COLOR_PALETTE[model];
  return FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
};

// 确定性伪随机生成器，确保每次刷新数据稳定可复现
const mulberry32 = (seed: number) => {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

interface ModelProfile {
  model: string;
  weight: number;
  costPerReq: number;
  tokensPerReq: number;
  cacheReadRatio: number;
  cacheWriteRatio: number;
  preferredTokens: string[];
  preferredGroups: string[];
}

const MODEL_PROFILES: ModelProfile[] = [
  {
    model: 'glm-5.3-flash',
    weight: 0.34,
    costPerReq: 0.0145,
    tokensPerReq: 48000,
    cacheReadRatio: 0.88,
    cacheWriteRatio: 0.02,
    preferredTokens: ['prod-agent-gateway', 'test1'],
    preferredGroups: ['vip', 'default']
  },
  {
    model: 'deepseek-v4-flash',
    weight: 0.22,
    costPerReq: 0.0092,
    tokensPerReq: 26000,
    cacheReadRatio: 0.65,
    cacheWriteRatio: 0.05,
    preferredTokens: ['test1', 'ci-staging-runner', 'test2'],
    preferredGroups: ['vip', 'default']
  },
  {
    model: 'deepseek-v4-flash-0731',
    weight: 0.1,
    costPerReq: 0.0078,
    tokensPerReq: 18500,
    cacheReadRatio: 0.55,
    cacheWriteRatio: 0.03,
    preferredTokens: ['test1', 'test2'],
    preferredGroups: ['default', 'vip']
  },
  {
    model: 'claude-fable-5',
    weight: 0.11,
    costPerReq: 0.046,
    tokensPerReq: 16000,
    cacheReadRatio: 0.42,
    cacheWriteRatio: 0.08,
    preferredTokens: ['prod-agent-gateway'],
    preferredGroups: ['svip', 'vip']
  },
  {
    model: 'gpt-5.6-sol',
    weight: 0.09,
    costPerReq: 0.032,
    tokensPerReq: 22000,
    cacheReadRatio: 0.72,
    cacheWriteRatio: 0.04,
    preferredTokens: ['prod-agent-gateway', 'test2'],
    preferredGroups: ['vip', 'auto']
  },
  {
    model: 'gpt-4o-mini',
    weight: 0.06,
    costPerReq: 0.0045,
    tokensPerReq: 9200,
    cacheReadRatio: 0.3,
    cacheWriteRatio: 0.0,
    preferredTokens: ['test2', 'test1'],
    preferredGroups: ['default']
  },
  {
    model: 'Qwen2.5-72B-Instruct',
    weight: 0.05,
    costPerReq: 0.011,
    tokensPerReq: 14500,
    cacheReadRatio: 0.25,
    cacheWriteRatio: 0.02,
    preferredTokens: ['ci-staging-runner', 'test2'],
    preferredGroups: ['default', 'auto']
  },
  {
    model: 'DeepSeek-R1-Distill-70B',
    weight: 0.03,
    costPerReq: 0.0185,
    tokensPerReq: 19800,
    cacheReadRatio: 0.2,
    cacheWriteRatio: 0.03,
    preferredTokens: ['ci-staging-runner'],
    preferredGroups: ['auto', 'default']
  }
];

/**
 * 生成最近 30 天按整点小时聚合的本账户模型调用统计数据。
 * 所有图表、统计卡、概览指标和分流图均由此单一权威数据源计算，确保口径严格一致。
 */
export const createDashboardHourlyData = (): HourlyModelUsageRecord[] => {
  const rand = mulberry32(20261203);
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const latestHourMs = now.getTime();
  const totalHours = 30 * 24; // 30 天
  const records: HourlyModelUsageRecord[] = [];

  for (let h = totalHours - 1; h >= 0; h--) {
    const ts = latestHourMs - h * 3600 * 1000;
    const d = new Date(ts);
    const hourOfDay = d.getHours();

    // 模拟日内工作时段波峰与夜间低谷
    const diurnalFactor =
      hourOfDay >= 9 && hourOfDay <= 22
        ? 0.8 + Math.sin(((hourOfDay - 9) / 13) * Math.PI) * 1.15
        : 0.18 + rand() * 0.25;

    // 最近 24 小时数据适当丰满，突出实时活跃效果
    const recencyBoost = h < 24 ? 1.25 : 0.9;

    for (const profile of MODEL_PROFILES) {
      // 稀疏度控制，避免每小时每个模型都满值，让图表有真实起伏
      const activeProb = Math.min(0.95, profile.weight * 2.2 * diurnalFactor + 0.12);
      if (rand() > activeProb) continue;

      const rawReq = Math.max(
        1,
        Math.round(profile.weight * 32 * diurnalFactor * recencyBoost * (0.45 + rand() * 1.15))
      );

      // 拆分为 1-2 个（令牌, 分组）组合以丰富分流图路径
      const splitCount = rawReq >= 4 && profile.preferredTokens.length > 1 && rand() > 0.45 ? 2 : 1;
      let remainingReq = rawReq;

      for (let s = 0; s < splitCount; s++) {
        const reqPart =
          s === splitCount - 1 ? remainingReq : Math.max(1, Math.round(remainingReq * (0.55 + rand() * 0.25)));
        remainingReq -= reqPart;
        if (reqPart <= 0) continue;

        const tokenName =
          profile.preferredTokens[(s + Math.floor(rand() * profile.preferredTokens.length)) % profile.preferredTokens.length];
        const group =
          profile.preferredGroups[(s + Math.floor(rand() * profile.preferredGroups.length)) % profile.preferredGroups.length];

        const jitter = 0.75 + rand() * 0.55;
        const totalTokens = Math.round(reqPart * profile.tokensPerReq * jitter);
        const inputTokens = Math.round(totalTokens * 0.76);
        const outputTokens = Math.max(1, totalTokens - inputTokens);
        const cacheReadTokens = Math.round(inputTokens * profile.cacheReadRatio * (0.7 + rand() * 0.4));
        const cacheWriteTokens = Math.round(inputTokens * profile.cacheWriteRatio * (0.5 + rand() * 0.9));
        const cost = Number((reqPart * profile.costPerReq * jitter).toFixed(5));

        records.push({
          timestampMs: ts,
          model: profile.model,
          tokenName,
          group,
          requests: reqPart,
          cost,
          inputTokens,
          outputTokens,
          cacheReadTokens,
          cacheWriteTokens
        });
      }
    }
  }

  return records;
};

export const formatCompactNumber = (num: number): string => {
  if (!Number.isFinite(num)) return '0';
  if (num >= 100_000_000) return `${(num / 100_000_000).toFixed(2)}亿`;
  if (num >= 10_000) return `${(num / 10_000).toFixed(1)}万`;
  return Math.round(num).toLocaleString();
};

export const formatCnyAmount = (val: number, decimals = 4): string => {
  if (!Number.isFinite(val)) return '¥0';
  if (val === 0) return '¥0';
  if (val >= 100) return `¥${val.toFixed(2)}`;
  if (val >= 1) return `¥${val.toFixed(decimals).replace(/0+$/, '').replace(/\.$/, '')}`;
  return `¥${val.toFixed(decimals)}`;
};

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const formatDatePart = (d: Date): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const formatTimePart = (d: Date): string =>
  `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;

export const computeRangeBounds = (
  rangeKey: QuickRangeKey,
  anchorMs = Date.now()
): { startMs: number; endMs: number } => {
  const daysMap: Record<QuickRangeKey, number> = {
    '1d': 1,
    '7d': 7,
    '14d': 14,
    '29d': 29
  };
  const days = daysMap[rangeKey];
  return {
    startMs: anchorMs - days * 24 * 3600 * 1000,
    endMs: anchorMs
  };
};

export const getDefaultGranularityForRange = (rangeKey: QuickRangeKey): TimeGranularity => {
  if (rangeKey === '1d') return 'hour';
  if (rangeKey === '29d') return 'week';
  return 'day';
};

export const getDefaultRangeForGranularity = (gran: TimeGranularity): QuickRangeKey => {
  if (gran === 'hour') return '1d';
  if (gran === 'week') return '29d';
  return '7d';
};
