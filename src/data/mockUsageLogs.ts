export type UsageLogType =
  | 'consume'
  | 'topup'
  | 'manage'
  | 'system'
  | 'error'
  | 'refund'
  | 'login';

export interface UsageLogBillingDetail {
  mode: string; // 如 "按量计费 (Short context)" | "按量计费 (标准)" | "按次计费"
  inputPricePerM: number; // $/1M tokens
  outputPricePerM: number; // $/1M tokens
  cacheReadPricePerM?: number;
  cacheWritePricePerM?: number;
  groupMultiplier?: number;
  toolSurcharge?: { name: string; count: number; cost: number };
  tierLabel?: string;
}

export interface UsageLogSubscriptionBilling {
  planName: string;
  instanceId: string;
  preConsumed: number;
  settlementDiff: number;
  finalConsumed: number;
  remainingQuota: number;
}

export interface UsageLogUserStats {
  balance: number;
  usedQuota: number;
  requestCount: number;
  email: string;
  role: string;
  status: '正常' | '受限';
}

export interface UsageLogRetryAttempt {
  channelId: number;
  channelName: string;
  status: 'failed' | 'success';
  httpStatus?: number;
  latencyMs: number;
  reason?: string;
}

export interface UsageLogChannelAffinity {
  ruleName: string;
  hitCount: number;
  cacheKey: string;
  ttlRemaining: string;
}

export interface UsageLogPolicyDecision {
  decision: string;
  channelId?: number;
  httpStatus?: number;
  isStopRetry?: boolean;
  attempt?: number;
  elapsedMs?: number;
  ruleName?: string;
  source: string;
  healthAction?: string;
}

export interface UsageLogItem {
  id: string;
  createdAt: string; // YYYY-MM-DD HH:mm:ss
  type: UsageLogType;

  // 管理员视图专属：用户与渠道信息
  userName?: string;
  userId?: string;
  userStats?: UsageLogUserStats;
  channelId?: number;
  channelName?: string;
  retryChain?: UsageLogRetryAttempt[];
  channelAffinity?: UsageLogChannelAffinity;
  requestTransform?: {
    path: string;
    formatFlow: string;
  };
  policyDecisions?: UsageLogPolicyDecision[];
  billingPath?: '本地计费' | '上游返回';
  rejectReason?: string;

  tokenName?: string;
  group?: string;
  groupMultiplier?: number;
  model?: string;
  actualModel?: string; // 站点模型映射后的实际模型
  upstreamModel?: string; // 上游请求模型
  responseModel?: string; // 上游返回的不一致响应模型
  processedPlugins?: string[]; // 经过站点请求处理插件
  streamMode?: '流' | '非流' | '同步' | '异步';
  tokensPerSec?: number; // 输出速度 t/s
  streamError?: {
    status: string;
    finishReason: string;
    softErrors: number;
    detail: string;
  };
  inputTokens?: number;
  outputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  cost?: number; // 扣除或退回金额 ($)
  paymentSource?: 'subscription' | 'wallet';
  hasToolSurcharge?: boolean;
  latencySec?: number; // 总耗时（秒）
  firstTokenSec?: number; // 首字耗时 FRT（秒，流式有值）
  requestId?: string;
  upstreamRequestId?: string;
  ipAddress?: string;
  summary: string;
  extraSummaryCount?: number; // 如 +1 / +2
  content?: string;
  billingDetail?: UsageLogBillingDetail;
  subscriptionBilling?: UsageLogSubscriptionBilling;
  refundDetail?: {
    taskId: string;
    reason: string;
  };
  quotaAdjustDetail?: {
    method: string;
    amount: number;
    beforeQuota: number;
    afterQuota: number;
  };
  loginInfo?: {
    method: string;
    ip: string;
    client: string;
  };
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export const formatFullTimestamp = (d: Date): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(
    d.getHours()
  )}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;

const ago = (msOffset: number): string => formatFullTimestamp(new Date(Date.now() - msOffset));

const USERS_MAP: Record<string, { userId: string; stats: UsageLogUserStats }> = {
  root: {
    userId: 'U-10001',
    stats: {
      balance: 248.65,
      usedQuota: 812.4,
      requestCount: 4821,
      email: 'root@ai-ops.local',
      role: '超级管理员',
      status: '正常'
    }
  },
  chen_dev: {
    userId: 'U-10284',
    stats: {
      balance: 164.2,
      usedQuota: 539.18,
      requestCount: 2914,
      email: 'chen.dev@corp.cn',
      role: '开发者',
      status: '正常'
    }
  },
  li_arch: {
    userId: 'U-10519',
    stats: {
      balance: 420.0,
      usedQuota: 1284.55,
      requestCount: 6410,
      email: 'li.arch@lab.ai',
      role: '企业架构师',
      status: '正常'
    }
  },
  wang_ai: {
    userId: 'U-10732',
    stats: {
      balance: 32.85,
      usedQuota: 189.42,
      requestCount: 1126,
      email: 'wang.ai@studio.io',
      role: '算法工程师',
      status: '正常'
    }
  },
  zhang_ops: {
    userId: 'U-10903',
    stats: {
      balance: 88.5,
      usedQuota: 310.76,
      requestCount: 1752,
      email: 'zhang.ops@cloud.net',
      role: '运维工程师',
      status: '正常'
    }
  }
};

export const createInitialUsageLogs = (): UsageLogItem[] => [
  // 最近 60 秒内的 3 条消耗记录（确保 RPM / TPM 实时有真实数据）
  {
    id: 'ulog_01',
    createdAt: ago(12 * 1000),
    type: 'consume',
    userName: 'root',
    userId: USERS_MAP.root.userId,
    userStats: USERS_MAP.root.stats,
    channelId: 12,
    channelName: 'DeepSeek 官方直连-北京',
    requestTransform: {
      path: '/v1/chat/completions',
      formatFlow: '原生格式（OpenAI Chat Completions）'
    },
    policyDecisions: [
      {
        decision: '选择渠道',
        channelId: 12,
        attempt: 1,
        elapsedMs: 14,
        source: '渠道选择'
      },
      {
        decision: '请求已完成',
        channelId: 12,
        httpStatus: 200,
        attempt: 1,
        elapsedMs: 5012,
        source: '上游响应',
        healthAction: '不变'
      }
    ],
    billingPath: '本地计费',
    tokenName: 'test1',
    model: 'deepseek-v4-flash',
    streamMode: '非流',
    tokensPerSec: 2,
    inputTokens: 5,
    outputTokens: 10,
    cost: 0.000106,
    paymentSource: 'wallet',
    latencySec: 5.0,
    requestId: 'req_20261203_9f8a1c2e',
    upstreamRequestId: 'up_ds_77182930a1',
    ipAddress: '114.242.18.92',
    summary: '空闲 · $0.25 / $1.00/M',
    extraSummaryCount: 1,
    billingDetail: {
      mode: '按量计费 · 空闲时段',
      inputPricePerM: 0.25,
      outputPricePerM: 1.0,
      tierLabel: '空闲档'
    },
    content: '模型调用成功，按标准 Token 用量完成扣费结算。'
  },
  {
    id: 'ulog_02',
    createdAt: ago(28 * 1000),
    type: 'consume',
    userName: 'chen_dev',
    userId: USERS_MAP.chen_dev.userId,
    userStats: USERS_MAP.chen_dev.stats,
    channelId: 8,
    channelName: 'OpenAI-US-Enterprise-01',
    requestTransform: {
      path: '/v1/chat/completions',
      formatFlow: '原生格式（OpenAI Chat Completions）'
    },
    policyDecisions: [
      {
        decision: '选择渠道',
        channelId: 8,
        attempt: 1,
        elapsedMs: 8,
        source: '渠道选择'
      },
      {
        decision: '请求已完成',
        channelId: 8,
        httpStatus: 200,
        attempt: 1,
        elapsedMs: 412,
        source: '上游响应',
        healthAction: '不变'
      }
    ],
    billingPath: '本地计费',
    tokenName: 'test2',
    model: 'gpt-5.6-luna',
    streamMode: '非流',
    tokensPerSec: 0,
    inputTokens: 7,
    outputTokens: 12,
    cost: 0.000016,
    paymentSource: 'wallet',
    latencySec: 0.4,
    requestId: 'req_20261203_4c2b7d91',
    upstreamRequestId: 'chatcmpl-9Lm8xP2q1R',
    ipAddress: '114.242.18.92',
    summary: 'Short context · $0.5 / $2/M',
    billingDetail: {
      mode: '按量计费 · Short context',
      inputPricePerM: 0.5,
      outputPricePerM: 2.0
    },
    content: 'Short context 快速推理完成，按钱包余额结算。'
  },
  {
    id: 'ulog_03',
    createdAt: ago(45 * 1000),
    type: 'consume',
    userName: 'li_arch',
    userId: USERS_MAP.li_arch.userId,
    userStats: USERS_MAP.li_arch.stats,
    channelId: 15,
    channelName: 'Anthropic-Tokyo-主力通道',
    retryChain: [
      {
        channelId: 14,
        channelName: 'Anthropic-US-West-备用',
        status: 'failed',
        httpStatus: 429,
        latencyMs: 312,
        reason: '上游触发速率限制 (429 Too Many Requests)'
      },
      {
        channelId: 15,
        channelName: 'Anthropic-Tokyo-主力通道',
        status: 'success',
        httpStatus: 200,
        latencyMs: 1688
      }
    ],
    channelAffinity: {
      ruleName: 'Agent-长会话粘性路由',
      hitCount: 19,
      cacheKey: 'aff:li_arch:claude-fable-5',
      ttlRemaining: '24m 18s'
    },
    requestTransform: {
      path: '/v1/chat/completions',
      formatFlow: 'OpenAI Chat → Anthropic Messages API'
    },
    policyDecisions: [
      {
        decision: '选择渠道',
        channelId: 14,
        attempt: 1,
        elapsedMs: 11,
        source: '渠道选择'
      },
      {
        decision: '上游请求失败',
        channelId: 14,
        httpStatus: 429,
        attempt: 1,
        elapsedMs: 323,
        source: '上游响应',
        healthAction: '不变'
      },
      {
        decision: '状态码命中重试规则',
        channelId: 14,
        httpStatus: 429,
        attempt: 1,
        elapsedMs: 325,
        source: '全局与渠道设置'
      },
      {
        decision: '命中会话规则',
        channelId: 15,
        attempt: 2,
        elapsedMs: 332,
        ruleName: 'Agent-长会话粘性路由',
        source: '会话规则'
      },
      {
        decision: '请求已完成',
        channelId: 15,
        httpStatus: 200,
        attempt: 2,
        elapsedMs: 2010,
        source: '上游响应',
        healthAction: '不变'
      }
    ],
    billingPath: '本地计费',
    tokenName: 'prod-agent-gateway',
    model: 'claude-fable-5',
    actualModel: 'claude-fable-5-202610',
    streamMode: '流',
    tokensPerSec: 44,
    inputTokens: 175,
    outputTokens: 87,
    cost: 0.00112,
    paymentSource: 'subscription',
    hasToolSurcharge: true,
    latencySec: 2.0,
    firstTokenSec: 0.38,
    requestId: 'req_20261203_8e1a5f44',
    upstreamRequestId: 'msg_01Xk8mNp2vQ4zL9w',
    ipAddress: '10.0.12.88',
    summary: '标准 · $3 / $15/M · 工具附加费',
    extraSummaryCount: 2,
    billingDetail: {
      mode: '按量计费 · 标准',
      inputPricePerM: 3.0,
      outputPricePerM: 15.0,
      toolSurcharge: { name: 'Web Search 检索', count: 1, cost: 0.0005 }
    },
    subscriptionBilling: {
      planName: 'Pro 开发者月度订阅',
      instanceId: 'sub_inst_202612_01',
      preConsumed: 0.002,
      settlementDiff: -0.00088,
      finalConsumed: 0.00112,
      remainingQuota: 48.87888
    },
    content: '流式调用成功，已通过站点模型映射路由至 claude-fable-5-202610 并包含 1 次网页检索工具调用。'
  },

  // 今天较早时间的记录
  {
    id: 'ulog_04',
    createdAt: ago(4 * 60 * 1000),
    type: 'consume',
    userName: 'wang_ai',
    userId: USERS_MAP.wang_ai.userId,
    userStats: USERS_MAP.wang_ai.stats,
    channelId: 8,
    channelName: 'OpenAI-US-Enterprise-01',
    requestTransform: {
      path: '/v1/chat/completions',
      formatFlow: '原生格式（OpenAI Chat Completions）'
    },
    policyDecisions: [
      {
        decision: '选择渠道',
        channelId: 8,
        attempt: 1,
        elapsedMs: 9,
        source: '渠道选择'
      },
      {
        decision: '请求已完成',
        channelId: 8,
        httpStatus: 200,
        attempt: 1,
        elapsedMs: 2015,
        source: '上游响应',
        healthAction: '不变'
      }
    ],
    billingPath: '本地计费',
    tokenName: 'test1',
    model: 'gpt-4o-mini',
    streamMode: '非流',
    tokensPerSec: 44,
    inputTokens: 175,
    outputTokens: 87,
    cost: 0.000078,
    paymentSource: 'wallet',
    latencySec: 2.0,
    requestId: 'req_20261203_3d7f0b18',
    upstreamRequestId: 'chatcmpl-8Kz4nB6t2V',
    ipAddress: '114.242.18.92',
    summary: '标准 · $0.15 / $0.6/M',
    billingDetail: {
      mode: '按量计费 · 标准',
      inputPricePerM: 0.15,
      outputPricePerM: 0.6
    },
    content: '请求完成，未命中缓存，按标准费率结算。'
  },
  {
    id: 'ulog_05',
    createdAt: ago(9 * 60 * 1000),
    type: 'consume',
    userName: 'root',
    userId: USERS_MAP.root.userId,
    userStats: USERS_MAP.root.stats,
    channelId: 9,
    channelName: 'OpenAI-PromptCache-专线',
    channelAffinity: {
      ruleName: '前缀缓存亲和调度',
      hitCount: 42,
      cacheKey: 'aff:root:gpt-5.6-sol:prefix_8a21',
      ttlRemaining: '51m 04s'
    },
    requestTransform: {
      path: '/v1/responses',
      formatFlow: '原生格式（OpenAI Responses）'
    },
    policyDecisions: [
      {
        decision: '命中会话规则',
        channelId: 9,
        attempt: 1,
        elapsedMs: 6,
        ruleName: '前缀缓存亲和调度',
        source: '会话规则'
      },
      {
        decision: '请求已完成',
        channelId: 9,
        httpStatus: 200,
        attempt: 1,
        elapsedMs: 2044,
        source: '上游响应',
        healthAction: '不变'
      }
    ],
    billingPath: '本地计费',
    tokenName: 'prod-agent-gateway',
    model: 'gpt-5.6-sol',
    streamMode: '流',
    tokensPerSec: 6,
    inputTokens: 22423,
    outputTokens: 12,
    cacheReadTokens: 22420,
    cacheWriteTokens: 0,
    cost: 0.011462,
    paymentSource: 'wallet',
    latencySec: 2.0,
    firstTokenSec: 0.45,
    requestId: 'req_20261203_7a9c3e50',
    upstreamRequestId: 'chatcmpl-7Jw1mR9c4X',
    ipAddress: '10.0.12.88',
    summary: 'Short context · $4 / $20/M',
    extraSummaryCount: 1,
    billingDetail: {
      mode: '按量计费 · Short context',
      inputPricePerM: 4.0,
      outputPricePerM: 20.0,
      cacheReadPricePerM: 0.5
    },
    content: '长上下文前缀命中提示词缓存（读取 22,420 Tokens），显著降低输入计费成本。'
  },
  {
    id: 'ulog_06',
    createdAt: ago(16 * 60 * 1000),
    type: 'consume',
    userName: 'li_arch',
    userId: USERS_MAP.li_arch.userId,
    userStats: USERS_MAP.li_arch.stats,
    channelId: 15,
    channelName: 'Anthropic-Tokyo-主力通道',
    requestTransform: {
      path: '/v1/messages',
      formatFlow: '原生格式（Anthropic Messages）'
    },
    policyDecisions: [
      {
        decision: '选择渠道',
        channelId: 15,
        attempt: 1,
        elapsedMs: 10,
        source: '渠道选择'
      },
      {
        decision: '请求已完成',
        channelId: 15,
        httpStatus: 200,
        attempt: 1,
        elapsedMs: 1040,
        source: '上游响应',
        healthAction: '不变'
      }
    ],
    billingPath: '上游返回',
    tokenName: 'prod-agent-gateway',
    model: 'claude-fable-5-1',
    upstreamModel: 'claude-fable-5-1',
    responseModel: 'claude-fable-5-1-20261101',
    processedPlugins: ['敏感词脱敏过滤', '安全合规审计'],
    streamMode: '流',
    tokensPerSec: 13,
    inputTokens: 647,
    outputTokens: 13,
    cost: 0.00712,
    paymentSource: 'subscription',
    latencySec: 1.0,
    firstTokenSec: 0.29,
    requestId: 'req_20261203_2b5e8a66',
    upstreamRequestId: 'msg_01Yq3tW8nK5rH2mC',
    ipAddress: '10.0.12.88',
    summary: '标准 · $10 / $50/M',
    billingDetail: {
      mode: '按量计费 · 标准',
      inputPricePerM: 10.0,
      outputPricePerM: 50.0
    },
    subscriptionBilling: {
      planName: 'Pro 开发者月度订阅',
      instanceId: 'sub_inst_202612_01',
      preConsumed: 0.01,
      settlementDiff: -0.00288,
      finalConsumed: 0.00712,
      remainingQuota: 48.88
    },
    content: '上游返回带日期版本后缀的模型名称，已通过站点合规插件校验。'
  },
  {
    id: 'ulog_07',
    createdAt: ago(24 * 60 * 1000),
    type: 'error',
    userName: 'chen_dev',
    userId: USERS_MAP.chen_dev.userId,
    userStats: USERS_MAP.chen_dev.stats,
    channelId: 19,
    channelName: 'OpenAI-EU-Fallback-02',
    retryChain: [
      {
        channelId: 8,
        channelName: 'OpenAI-US-Enterprise-01',
        status: 'failed',
        httpStatus: 502,
        latencyMs: 1840,
        reason: 'Bad Gateway (上游网关瞬时抖动)'
      },
      {
        channelId: 19,
        channelName: 'OpenAI-EU-Fallback-02',
        status: 'failed',
        httpStatus: 504,
        latencyMs: 10560,
        reason: '上游流式输出读取超时 (504 Gateway Timeout)'
      }
    ],
    requestTransform: {
      path: '/v1/chat/completions',
      formatFlow: '原生格式（OpenAI Chat Completions）'
    },
    policyDecisions: [
      {
        decision: '选择渠道',
        channelId: 8,
        attempt: 1,
        elapsedMs: 9,
        source: '渠道选择'
      },
      {
        decision: '上游请求失败',
        channelId: 8,
        httpStatus: 502,
        attempt: 1,
        elapsedMs: 1849,
        source: '上游连接',
        healthAction: '不变'
      },
      {
        decision: '状态码命中重试规则',
        channelId: 8,
        httpStatus: 502,
        attempt: 1,
        elapsedMs: 1852,
        source: '全局默认'
      },
      {
        decision: '选择渠道',
        channelId: 19,
        attempt: 2,
        elapsedMs: 1860,
        source: '渠道选择'
      },
      {
        decision: '流式输出未成功完成',
        channelId: 19,
        httpStatus: 504,
        attempt: 2,
        elapsedMs: 12420,
        source: '上游响应',
        healthAction: '已请求停用当前密钥'
      },
      {
        decision: '整次尝试次数已耗尽',
        channelId: 19,
        httpStatus: 504,
        isStopRetry: true,
        attempt: 2,
        elapsedMs: 12422,
        source: '全局与渠道设置'
      }
    ],
    billingPath: '本地计费',
    tokenName: 'test2',
    model: 'gpt-6-astra',
    streamMode: '流',
    tokensPerSec: 0,
    streamError: {
      status: '流中断 (stream_interrupted)',
      finishReason: 'upstream_timeout',
      softErrors: 1,
      detail: '上游流式输出在等待首字响应 12.4s 后触发读取超时，连接被上游主动关闭。'
    },
    inputTokens: 1280,
    outputTokens: 0,
    cost: 0,
    latencySec: 12.4,
    firstTokenSec: 0,
    requestId: 'req_20261203_5f1d9c03',
    upstreamRequestId: 'err_up_504_882104',
    ipAddress: '114.242.18.92',
    summary: 'HTTP 504 · 上游响应超时（不扣费）',
    content:
      '[Upstream Timeout] context deadline exceeded while reading stream response from provider (HTTP 504). 本次错误请求未扣除任何账户余额或令牌额度。'
  },
  {
    id: 'ulog_08',
    createdAt: ago(38 * 60 * 1000),
    type: 'consume',
    userName: 'zhang_ops',
    userId: USERS_MAP.zhang_ops.userId,
    userStats: USERS_MAP.zhang_ops.stats,
    channelId: 9,
    channelName: 'OpenAI-PromptCache-专线',
    requestTransform: {
      path: '/v1/chat/completions',
      formatFlow: '原生格式（OpenAI Chat Completions）'
    },
    policyDecisions: [
      {
        decision: '选择渠道',
        channelId: 9,
        attempt: 1,
        elapsedMs: 7,
        source: '渠道选择'
      },
      {
        decision: '请求已完成',
        channelId: 9,
        httpStatus: 200,
        attempt: 1,
        elapsedMs: 1018,
        source: '上游响应',
        healthAction: '不变'
      }
    ],
    billingPath: '本地计费',
    tokenName: 'prod-agent-gateway',
    model: 'gpt-6-astra',
    streamMode: '非流',
    tokensPerSec: 12,
    inputTokens: 4387,
    outputTokens: 12,
    cacheReadTokens: 4224,
    cacheWriteTokens: 163,
    cost: 0.006454,
    paymentSource: 'wallet',
    latencySec: 1.0,
    requestId: 'req_20261203_1a4c6e77',
    upstreamRequestId: 'chatcmpl-6Hv3kN1p8Q',
    ipAddress: '10.0.12.88',
    summary: 'standard · $10 / $50/M',
    extraSummaryCount: 1,
    billingDetail: {
      mode: '按量计费 · standard',
      inputPricePerM: 10.0,
      outputPricePerM: 50.0,
      cacheReadPricePerM: 1.0,
      cacheWritePricePerM: 12.5
    },
    content: '推理完成，命中缓存读取 4,224 Tokens 并写入 163 Tokens。'
  },
  {
    id: 'ulog_09',
    createdAt: ago(55 * 60 * 1000),
    type: 'refund',
    userName: 'wang_ai',
    userId: USERS_MAP.wang_ai.userId,
    userStats: USERS_MAP.wang_ai.stats,
    channelId: 31,
    channelName: 'Flux 视频渲染集群-华东',
    requestTransform: {
      path: '/v1/videos/generations',
      formatFlow: '异步任务网关 → Flux Video API'
    },
    billingPath: '本地计费',
    tokenName: 'test1',
    model: 'flux-2-pro-video',
    streamMode: '异步',
    inputTokens: 0,
    outputTokens: 0,
    cost: 0.12,
    paymentSource: 'wallet',
    requestId: 'req_20261203_9d3b2a11',
    summary: '异步任务退款',
    refundDetail: {
      taskId: 'task_vid_20261203_0091',
      reason: '视频生成异步任务执行超时（超过 300s 队列上限），系统已自动全额退回预扣额度。'
    },
    content: '异步任务 task_vid_20261203_0091 执行超时，原扣费 $0.120000 已全额退回至账户钱包余额。'
  },
  {
    id: 'ulog_10',
    createdAt: ago(95 * 60 * 1000),
    type: 'topup',
    userName: 'chen_dev',
    userId: USERS_MAP.chen_dev.userId,
    userStats: USERS_MAP.chen_dev.stats,
    cost: 50.0,
    ipAddress: '114.242.18.92',
    requestId: 'req_20261203_topup_0821',
    summary: '在线充值成功 · 额度 +$50.00',
    quotaAdjustDetail: {
      method: '在线充值（微信支付）',
      amount: 50.0,
      beforeQuota: 120.45,
      afterQuota: 170.45
    },
    content: '订单 ORD_202612030821 支付回调成功，账户钱包余额增加 $50.00。'
  },
  {
    id: 'ulog_11',
    createdAt: ago(130 * 60 * 1000),
    type: 'system',
    userName: 'root',
    userId: USERS_MAP.root.userId,
    userStats: USERS_MAP.root.stats,
    cost: 0.5,
    summary: '每日签到奖励 · 赠送 $0.50 额度',
    quotaAdjustDetail: {
      method: '系统自动发放（每日签到奖励）',
      amount: 0.5,
      beforeQuota: 119.95,
      afterQuota: 120.45
    },
    content: '完成每日签到任务，系统自动发放 $0.50 体验额度至账户余额。'
  },

  // 过去 2-12 天的历史记录（用于验证「7 天」「30 天」时间范围及历史「管理 / 登录」类型筛选）
  {
    id: 'ulog_12',
    createdAt: ago(2 * 24 * 60 * 60 * 1000),
    type: 'consume',
    userName: 'zhang_ops',
    userId: USERS_MAP.zhang_ops.userId,
    userStats: USERS_MAP.zhang_ops.stats,
    channelId: 21,
    channelName: '阿里云百炼通道-华东2',
    requestTransform: {
      path: '/v1/chat/completions',
      formatFlow: 'OpenAI Chat → DashScope 兼容模式'
    },
    policyDecisions: [
      {
        decision: '选择渠道',
        channelId: 21,
        attempt: 1,
        elapsedMs: 12,
        source: '渠道选择'
      },
      {
        decision: '请求已完成',
        channelId: 21,
        httpStatus: 200,
        attempt: 1,
        elapsedMs: 4218,
        source: '上游响应',
        healthAction: '不变'
      }
    ],
    billingPath: '本地计费',
    tokenName: 'test2',
    model: 'Qwen2.5-72B-Instruct',
    streamMode: '流',
    tokensPerSec: 68,
    inputTokens: 3120,
    outputTokens: 940,
    cost: 0.00248,
    paymentSource: 'wallet',
    latencySec: 4.2,
    firstTokenSec: 0.62,
    requestId: 'req_20261201_6c8e2a19',
    upstreamRequestId: 'req_qwen_19283746',
    ipAddress: '114.242.18.92',
    summary: '标准 · $0.4 / $1.2/M',
    billingDetail: {
      mode: '按量计费 · 标准',
      inputPricePerM: 0.4,
      outputPricePerM: 1.2
    },
    content: '代码生成任务流式输出完成。'
  },
  {
    id: 'ulog_13',
    createdAt: ago(4 * 24 * 60 * 60 * 1000),
    type: 'consume',
    userName: 'li_arch',
    userId: USERS_MAP.li_arch.userId,
    userStats: USERS_MAP.li_arch.stats,
    channelId: 26,
    channelName: '火山方舟高并发推理池',
    requestTransform: {
      path: '/v1/chat/completions',
      formatFlow: '原生格式（OpenAI Chat Completions）'
    },
    policyDecisions: [
      {
        decision: '选择渠道',
        channelId: 26,
        attempt: 1,
        elapsedMs: 16,
        source: '渠道选择'
      },
      {
        decision: '请求已完成',
        channelId: 26,
        httpStatus: 200,
        attempt: 1,
        elapsedMs: 9604,
        source: '上游响应',
        healthAction: '不变'
      }
    ],
    billingPath: '本地计费',
    tokenName: 'ci-staging-runner',
    model: 'DeepSeek-R1-Distill-70B',
    streamMode: '非流',
    tokensPerSec: 36,
    inputTokens: 5400,
    outputTokens: 1620,
    cost: 0.00585,
    paymentSource: 'wallet',
    latencySec: 9.6,
    requestId: 'req_20261129_1f4b8c30',
    upstreamRequestId: 'up_ds_55412098b3',
    ipAddress: '192.168.1.45',
    summary: '标准 · $0.55 / $2.19/M',
    billingDetail: {
      mode: '按量计费 · 标准',
      inputPricePerM: 0.55,
      outputPricePerM: 2.19
    },
    content: '自动化回归评测批处理请求完成。'
  },
  {
    id: 'ulog_14',
    createdAt: ago(6 * 24 * 60 * 60 * 1000),
    type: 'login',
    userName: 'root',
    userId: USERS_MAP.root.userId,
    userStats: USERS_MAP.root.stats,
    summary: '账号密码登录（历史归档日志）',
    loginInfo: {
      method: '邮箱密码 + 二次验证',
      ip: '114.242.18.92',
      client: 'Chrome 131 / macOS 15.1'
    },
    content: '历史登录归档记录（新的登录与安全事件请前往「审计日志」查看）。'
  },
  {
    id: 'ulog_15',
    createdAt: ago(11 * 24 * 60 * 60 * 1000),
    type: 'manage',
    userName: 'root',
    userId: USERS_MAP.root.userId,
    userStats: USERS_MAP.root.stats,
    summary: '管理员调整模型通道权重配置（历史归档日志）',
    content: '历史管理操作记录（新的管理审计记录请前往「审计日志」查看）。'
  }
];
