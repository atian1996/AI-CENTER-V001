import {
  ModelBillingRule,
  ModelCategoryType,
  ModelItem,
  ModelPricingDirection,
  ModelPricingModality,
  ModelPricingStrategy,
  ModelPricingUnit,
  ModelPricingUnitType,
  ModelTypeTag
} from '../../../types';

export interface ModelEditorFormState {
  model_id: string;
  display_name: string;
  logo: string;
  description: string;
  provider: string;
  custom_provider: string;
  endpoint: string;
  model_type: ModelCategoryType;
  context_window: number | null;
  max_output_tokens: number | null;
  capabilities: string[];
  input_modalities: ModelPricingModality[];
  output_modalities: ModelPricingModality[];
  visibility: 'public' | 'hidden';
  sort_weight: number;
  tags: string[];
  intro_doc_content: string;
  api_doc_content: string;
}

export interface ValidationTarget {
  type: 'field' | 'pricing-empty' | 'unit' | 'units';
  key?: keyof ModelEditorFormState;
  index?: number;
  indexes?: number[];
}

export interface ValidationIssue {
  msg: string;
  target?: ValidationTarget;
}

export const genPricingUnitId = () =>
  'pu_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const deepClone = <T,>(obj: T): T => JSON.parse(JSON.stringify(obj));

export const fmtPrice = (n: number | null | undefined): string =>
  n === null || n === undefined || Number.isNaN(n) ? '—' : String(n);

export type TokenUnit = 'tokens' | 'K' | 'M';

export const TOKEN_UNIT_OPTIONS: {
  value: TokenUnit;
  label: string;
  multiplier: number;
}[] = [
  { value: 'tokens', label: 'tokens', multiplier: 1 },
  { value: 'K', label: 'K tokens', multiplier: 1_000 },
  { value: 'M', label: 'M tokens', multiplier: 1_000_000 }
];

export const getTokenUnitMultiplier = (unit: TokenUnit): number => {
  if (unit === 'M') return 1_000_000;
  if (unit === 'K') return 1_000;
  return 1;
};

const cleanFloat = (num: number): number => Number(num.toPrecision(12));

/** 编辑回显：按默认单位能整除则用默认单位显示，否则回退到 tokens 显示原始整数 */
export const resolveInitialTokenInput = (
  tokens: number | null | undefined,
  defaultUnit: TokenUnit
): { displayValue: string; unit: TokenUnit } => {
  if (tokens == null || !Number.isFinite(tokens) || tokens <= 0) {
    return { displayValue: '', unit: defaultUnit };
  }
  const intTokens = Math.round(tokens);
  const defaultMul = getTokenUnitMultiplier(defaultUnit);
  if (intTokens % defaultMul === 0) {
    return { displayValue: String(intTokens / defaultMul), unit: defaultUnit };
  }
  return { displayValue: String(intTokens), unit: 'tokens' };
};

/** 切换单位：先按旧单位还原为 tokens，再按新单位重新显示 */
export const convertTokenInputUnit = (
  rawDisplay: string,
  oldUnit: TokenUnit,
  newUnit: TokenUnit
): { displayValue: string; tokens: number | null } => {
  const trimmed = rawDisplay.trim();
  if (!trimmed) {
    return { displayValue: '', tokens: null };
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return { displayValue: rawDisplay, tokens: Number.NaN };
  }
  const tokens = cleanFloat(parsed * getTokenUnitMultiplier(oldUnit));
  const nextDisplayNum = cleanFloat(tokens / getTokenUnitMultiplier(newUnit));
  return { displayValue: String(nextDisplayNum), tokens };
};

/** 解析输入框原始字符串 + 当前单位为 tokens 数值（用于实时回显与校验） */
export const parseTokenInput = (rawDisplay: string, unit: TokenUnit): number | null => {
  const trimmed = rawDisplay.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return Number.NaN;
  return cleanFloat(parsed * getTokenUnitMultiplier(unit));
};

/** 从字符串解析 tokens 整数（兼容 '128K', '1.0M', '128K tokens', '8,192 tokens', '8192'） */
export const parseTokenCount = (raw?: string | null): number | null => {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, '').trim();
  const m = cleaned.match(/^([\d.]+)\s*([kKmM])?(?:\s*tokens?)?$/i);
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n) || n <= 0) return null;
  const u = (m[2] || '').toUpperCase();
  if (u === 'M') return Math.round(cleanFloat(n * 1_000_000));
  if (u === 'K') return Math.round(cleanFloat(n * 1_000));
  return Math.round(n);
};

/** 前后台列表页/详情页统一格式化为 128K tokens、4K tokens、8,192 tokens、1M tokens */
export const formatTokenCount = (tokens: number | null | undefined): string => {
  if (tokens == null || !Number.isFinite(tokens) || tokens <= 0) return '—';
  const intVal = Math.round(tokens);
  if (intVal >= 1_000_000 && intVal % 100_000 === 0) {
    return `${cleanFloat(intVal / 1_000_000).toLocaleString('en-US')}M tokens`;
  }
  if (intVal >= 1_000 && intVal % 1_000 === 0) {
    return `${(intVal / 1_000).toLocaleString('en-US')}K tokens`;
  }
  return `${intVal.toLocaleString('en-US')} tokens`;
};

export const MODALITY_LABELS: Record<ModelPricingModality, string> = {
  text: '文本',
  image: '图片',
  audio: '音频',
  video: '视频',
  embedding: '向量',
  file: '文件',
  request: '请求'
};

export const INPUT_MODALITY_OPTIONS: { value: ModelPricingModality; label: string }[] = [
  { value: 'text', label: '文本' },
  { value: 'image', label: '图片' },
  { value: 'audio', label: '音频' },
  { value: 'video', label: '视频' },
  { value: 'embedding', label: '向量' },
  { value: 'file', label: '文件' }
];

export const OUTPUT_MODALITY_OPTIONS: { value: ModelPricingModality; label: string }[] = [
  { value: 'text', label: '文本' },
  { value: 'image', label: '图片' },
  { value: 'audio', label: '音频' },
  { value: 'video', label: '视频' },
  { value: 'embedding', label: '向量' }
];

export const PROVIDER_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: '请选择' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'google', label: 'Google' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'aliyun', label: '阿里云' },
  { value: 'bytedance', label: '字节跳动' },
  { value: 'volcengine', label: '火山方舟' },
  { value: 'moonshot', label: '月之暗面' },
  { value: 'baidu', label: '百度' },
  { value: 'minimax', label: 'MiniMax' },
  { value: 'custom', label: '自定义' }
];

export const MODEL_TYPE_OPTIONS: { value: ModelCategoryType; label: string }[] = [
  { value: 'chat', label: '对话/补全' },
  { value: 'embedding', label: 'Embedding' },
  { value: 'image', label: '图像生成' },
  { value: 'tts', label: '语音合成' },
  { value: 'asr', label: '语音识别' },
  { value: 'video', label: '视频生成' },
  { value: 'rerank', label: '重排序' },
  { value: 'other', label: '其他' }
];

export const MODEL_TYPE_LABELS: Record<ModelCategoryType, string> = {
  chat: '对话/补全',
  embedding: 'Embedding',
  image: '图像生成',
  tts: '语音合成',
  asr: '语音识别',
  video: '视频生成',
  rerank: '重排序',
  other: '其他'
};

export const CAPABILITY_OPTIONS: { value: string; label: string }[] = [
  { value: 'stream', label: '流式输出' },
  { value: 'function_call', label: '函数调用' },
  { value: 'json_mode', label: 'JSON 模式' },
  { value: 'vision', label: '视觉输入' },
  { value: 'audio_input', label: '音频输入' },
  { value: 'video_input', label: '视频输入' },
  { value: 'cache', label: '上下文缓存' },
  { value: 'batch', label: '批量推理' }
];

export const CAPABILITY_LABELS: Record<string, string> = CAPABILITY_OPTIONS.reduce(
  (acc, item) => {
    acc[item.value] = item.label;
    return acc;
  },
  {} as Record<string, string>
);

export const VISIBILITY_OPTIONS: { value: 'public' | 'hidden'; label: string; desc: string }[] = [
  { value: 'public', label: '公开', desc: '对所有前台用户展示并可调用' },
  { value: 'hidden', label: '隐藏', desc: '仅后台可见，不在前台模型广场展示' }
];

export const UNIT_MATRIX: Record<
  ModelPricingDirection,
  Partial<Record<ModelPricingModality, ModelPricingUnitType[]>>
> = {
  input: {
    text: ['token', 'character'],
    image: ['image', 'megapixel', 'token'],
    audio: ['second', 'character', 'token'],
    video: ['second', 'token'],
    embedding: ['token'],
    file: ['character', 'image']
  },
  output: {
    text: ['token', 'character'],
    image: ['image', 'megapixel', 'token'],
    audio: ['second', 'character', 'token'],
    video: ['second', 'token'],
    embedding: ['token']
  },
  request: {
    request: ['request']
  }
};

export const DIRECTION_LABELS: Record<ModelPricingDirection, string> = {
  input: '输入',
  output: '输出',
  request: '按次'
};

export const UNIT_LABELS: Record<ModelPricingUnitType, string> = {
  token: 'Token',
  image: '张',
  megapixel: '百万像素',
  second: '秒',
  character: '字符',
  request: '次'
};

export const STRATEGY_LABELS: Record<ModelPricingStrategy, string> = {
  fixed: '含缓存定价',
  tiered: '阶梯价',
  lookup: '按参数查找',
  cache: '含缓存定价'
};

export const TTL_LABELS: Record<string, string> = {
  '5m': '5 分钟',
  '1h': '1 小时',
  custom: '自定义'
};

export const priceUnitLabel = (unit: ModelPricingUnitType): string => {
  const map: Record<ModelPricingUnitType, string> = {
    token: '$ / 1M tokens',
    image: '$ / 张',
    megapixel: '$ / 1M MP',
    second: '$ / 秒',
    character: '$ / 千字符',
    request: '$ / 次'
  };
  return map[unit] || '$ / 单位';
};

export const unitShort = (unit: ModelPricingUnitType): string => {
  const map: Record<ModelPricingUnitType, string> = {
    token: 'tokens',
    image: '张',
    megapixel: 'MP',
    second: '秒',
    character: '字符',
    request: '次'
  };
  return map[unit] || '';
};

export const createDefaultPricingUnit = (
  overrides?: Partial<ModelPricingUnit>
): ModelPricingUnit => {
  const base: ModelPricingUnit = {
    id: genPricingUnitId(),
    enabled: true,
    direction: 'input',
    modality: 'text',
    unit: 'token',
    granularity: 1,
    strategy: 'cache',
    price: null,
    tierMode: 'volume',
    tiers: [{ upTo: null, price: null }],
    lookupKey: '',
    lookupTable: [{ key: '', price: null }],
    fallbackBehavior: 'use_fallback',
    fallbackPrice: null,
    cache: { readPrice: null, writePrice: null, writeTtlPricing: [] },
    conditions_enabled: false,
    conditions: [],
    conditionLogic: 'AND',
    note: ''
  };
  if (!overrides) return base;
  return {
    ...base,
    ...overrides,
    strategy: 'cache',
    id: overrides.id || genPricingUnitId(),
    cache: {
      readPrice: overrides.cache?.readPrice ?? null,
      writePrice: overrides.cache?.writePrice ?? null,
      writeTtlPricing: overrides.cache?.writeTtlPricing
        ? deepClone(overrides.cache.writeTtlPricing)
        : []
    },
    tiers: overrides.tiers ? deepClone(overrides.tiers) : base.tiers,
    lookupTable: overrides.lookupTable ? deepClone(overrides.lookupTable) : base.lookupTable,
    conditions_enabled: false,
    conditions: []
  };
};

export const renderUnitPreview = (u: ModelPricingUnit): string => {
  const pl = priceUnitLabel(u.unit);
  if (u.direction === 'request') {
    return `每次请求：$${fmtPrice(u.price)} ${pl}`;
  }

  const prefix = `${MODALITY_LABELS[u.modality] || ''}${u.direction === 'input' ? '输入' : '输出'}`;

  const parts: string[] = [`普通 $${fmtPrice(u.price)}`];
  if (u.cache?.readPrice != null) {
    parts.push(`缓存读取 $${fmtPrice(u.cache.readPrice)}`);
  }
  if (u.cache?.writePrice != null) {
    parts.push(`缓存写入 $${fmtPrice(u.cache.writePrice)}`);
  }
  if (u.cache?.writeTtlPricing && u.cache.writeTtlPricing.length > 0) {
    const ttlParts = u.cache.writeTtlPricing
      .filter((t) => t.price != null)
      .map((t) => `${TTL_LABELS[t.ttl] || t.ttl} $${fmtPrice(t.price)}`);
    if (ttlParts.length > 0) {
      parts.push(`按时长写入(${ttlParts.join('/')})`);
    }
  }

  return `${prefix}：${parts.join('；')} ${pl}`;
};

export const validatePricingUnit = (
  u: ModelPricingUnit
): { errors: string[]; warnings: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (u.price == null || u.price <= 0) {
    errors.push(
      u.direction === 'request'
        ? '请填写有效的按次单价'
        : u.direction === 'output'
        ? '请填写有效的普通输出单价'
        : '请填写有效的普通输入单价'
    );
  }

  if (u.direction === 'request') {
    return { errors, warnings };
  }

  if (u.cache.readPrice != null && u.cache.readPrice < 0) {
    errors.push('缓存读取单价不能为负');
  }
  if (u.cache.writePrice != null && u.cache.writePrice < 0) {
    errors.push('缓存写入单价不能为负');
  }
  if (u.cache.readPrice != null && u.price != null && u.cache.readPrice >= u.price) {
    warnings.push('缓存读取单价不低于普通单价，请确认');
  }

  if (u.cache.writeTtlPricing && u.cache.writeTtlPricing.length > 0) {
    u.cache.writeTtlPricing.forEach((row, idx) => {
      if (row.price == null || row.price < 0) {
        errors.push(`按时长写入第 ${idx + 1} 档单价无效`);
      }
    });
  }

  return { errors, warnings };
};

export const validateModelEditorForm = (
  model: ModelEditorFormState,
  pricingUnits: ModelPricingUnit[],
  existingModelIds: string[],
  isEditMode: boolean
): { errors: ValidationIssue[]; warnings: ValidationIssue[] } => {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (!model.model_id.trim()) {
    errors.push({ msg: '请填写模型 ID', target: { type: 'field', key: 'model_id' } });
  } else if (!/^[a-zA-Z0-9._-]{2,64}$/.test(model.model_id.trim())) {
    errors.push({
      msg: '模型 ID 格式不正确（字母、数字、点、下划线或连字符，2–64 位）',
      target: { type: 'field', key: 'model_id' }
    });
  } else if (!isEditMode && existingModelIds.includes(model.model_id.trim())) {
    errors.push({
      msg: `模型 ID "${model.model_id.trim()}" 已存在，请使用唯一标识`,
      target: { type: 'field', key: 'model_id' }
    });
  }

  if (!model.display_name.trim()) {
    errors.push({ msg: '请填写显示名称', target: { type: 'field', key: 'display_name' } });
  }
  if (!model.provider) {
    errors.push({ msg: '请选择供应商', target: { type: 'field', key: 'provider' } });
  } else if (model.provider === 'custom' && !model.custom_provider.trim()) {
    errors.push({
      msg: '请输入自定义供应商名称',
      target: { type: 'field', key: 'custom_provider' }
    });
  }

  if (!model.endpoint.trim()) {
    errors.push({ msg: '请填写 API Endpoint', target: { type: 'field', key: 'endpoint' } });
  } else if (!/^https?:\/\/.+/.test(model.endpoint.trim())) {
    errors.push({
      msg: 'API Endpoint 必须是合法 URL（以 http:// 或 https:// 开头）',
      target: { type: 'field', key: 'endpoint' }
    });
  }
  if (!model.input_modalities.length) {
    errors.push({
      msg: '请至少选择一种输入模态',
      target: { type: 'field', key: 'input_modalities' }
    });
  }
  if (!model.output_modalities.length) {
    errors.push({
      msg: '请至少选择一种输出模态',
      target: { type: 'field', key: 'output_modalities' }
    });
  }

  // 上下文窗口与最大输出长度校验：必须为正整数，且最大输出长度 ≤ 上下文窗口（统一按 tokens 比较）
  const ctxVal = model.context_window;
  const maxOutVal = model.max_output_tokens;
  const ctxValid = ctxVal != null && Number.isInteger(ctxVal) && ctxVal > 0;
  const maxOutValid = maxOutVal != null && Number.isInteger(maxOutVal) && maxOutVal > 0;

  if (ctxVal !== null && !ctxValid) {
    errors.push({
      msg: '上下文窗口必须为正整数 tokens',
      target: { type: 'field', key: 'context_window' }
    });
  }
  if (maxOutVal !== null && !maxOutValid) {
    errors.push({
      msg: '最大输出长度必须为正整数 tokens',
      target: { type: 'field', key: 'max_output_tokens' }
    });
  }
  if (ctxValid && maxOutValid && maxOutVal > ctxVal) {
    errors.push({
      msg: `最大输出长度（${maxOutVal.toLocaleString('en-US')} tokens）不能大于上下文窗口（${ctxVal.toLocaleString('en-US')} tokens）`,
      target: { type: 'field', key: 'max_output_tokens' }
    });
  }

  if (pricingUnits.length === 0) {
    errors.push({ msg: '请至少添加一条计价单元', target: { type: 'pricing-empty' } });
  }

  pricingUnits.forEach((u, i) => {
    const v = validatePricingUnit(u);
    v.errors.forEach((e) =>
      errors.push({ msg: `第 ${i + 1} 条计价单元：${e}`, target: { type: 'unit', index: i } })
    );
    v.warnings.forEach((w) => warnings.push({ msg: `第 ${i + 1} 条计价单元：${w}` }));
  });

  // Duplicate check on (direction, modality, unit)
  const seen = new Map<string, number>();
  pricingUnits.forEach((u, i) => {
    const key = [u.direction, u.modality, u.unit].join('|');
    if (seen.has(key)) {
      errors.push({
        msg: `第 ${i + 1} 条与第 ${(seen.get(key) ?? 0) + 1} 条计价单元维度重复`,
        target: { type: 'unit', index: i }
      });
    } else {
      seen.set(key, i);
    }
  });

  return { errors, warnings };
};

// ===== Bidirectional conversion with ModelItem =====

export const cnModalityToKey = (label: string): ModelPricingModality => {
  if (label.includes('图')) return 'image';
  if (label.includes('音')) return 'audio';
  if (label.includes('视')) return 'video';
  if (label.includes('向量') || label.toLowerCase().includes('embed')) return 'embedding';
  if (label.includes('文件')) return 'file';
  return 'text';
};

export const keyToCnModality = (key: ModelPricingModality): string => {
  const map: Record<ModelPricingModality, string> = {
    text: '文本',
    image: '图片',
    audio: '音频',
    video: '视频',
    embedding: '向量',
    file: '文件',
    request: '请求'
  };
  return map[key] || '文本';
};

export const normalizeVendorDisplay = (vendor?: string): string => {
  if (!vendor) return '自定义';
  const v = vendor.toLowerCase();
  if (v === 'alibaba' || v === 'qwen' || v === '阿里' || v === '阿里云百炼') return '阿里云';
  if (v === 'bytedance' || v === '字节') return '字节跳动';
  if (v === 'moonshotai' || v === 'moonshot' || v === 'kimi') return '月之暗面';
  if (v === 'baidu' || v === '百度智能云' || v === '百度千帆') return '百度';
  if (v === 'minimax') return 'MiniMax';
  if (v === 'deepseek' || v === '深度求索') return 'DeepSeek';
  if (v === 'google') return 'Google';
  if (v === 'openai') return 'OpenAI';
  if (v === 'anthropic') return 'Anthropic';
  if (v === 'volcengine' || v === '火山引擎') return '火山方舟';
  return vendor;
};

const vendorToProviderKey = (vendor?: string): { provider: string; customProvider: string } => {
  if (!vendor) return { provider: '', customProvider: '' };
  const v = vendor.toLowerCase();
  if (v.includes('openai')) return { provider: 'openai', customProvider: '' };
  if (v.includes('anthropic') || v.includes('claude')) return { provider: 'anthropic', customProvider: '' };
  if (v.includes('google') || v.includes('gemini')) return { provider: 'google', customProvider: '' };
  if (v.includes('deepseek') || v.includes('深度求索')) return { provider: 'deepseek', customProvider: '' };
  if (v.includes('阿里') || v.includes('qwen') || v.includes('通义') || v.includes('alibaba')) {
    return { provider: 'aliyun', customProvider: '' };
  }
  if (v.includes('火山')) return { provider: 'volcengine', customProvider: '' };
  if (v.includes('字节') || v.includes('bytedance') || v.includes('豆包') || v.includes('doubao')) {
    return { provider: 'bytedance', customProvider: '' };
  }
  if (v.includes('月之暗面') || v.includes('moonshot') || v.includes('kimi')) {
    return { provider: 'moonshot', customProvider: '' };
  }
  if (v.includes('百度') || v.includes('baidu') || v.includes('文心')) {
    return { provider: 'baidu', customProvider: '' };
  }
  if (v.includes('minimax')) return { provider: 'minimax', customProvider: '' };
  return { provider: 'custom', customProvider: vendor };
};

const providerKeyToVendor = (provider: string, customProvider: string): string => {
  if (provider === 'custom') return customProvider.trim() || '自定义';
  const found = PROVIDER_OPTIONS.find((o) => o.value === provider);
  return found && found.value ? found.label : customProvider.trim() || '自定义';
};

export const parseContextWindowTokens = (
  model: Pick<ModelItem, 'contextLength' | 'contextLengthValue' | 'contextLengthUnit'>
): number | null => {
  const fromStr = parseTokenCount(model.contextLength);
  if (fromStr != null) return fromStr;
  if (model.contextLengthValue && model.contextLengthValue > 0) {
    const unit = model.contextLengthUnit || 'K';
    return unit === 'M'
      ? Math.round(cleanFloat(model.contextLengthValue * 1_000_000))
      : Math.round(cleanFloat(model.contextLengthValue * 1_000));
  }
  return null;
};

/** 统一格式化模型上下文窗口展示（无法解析为 tokens 的特殊形态如 "10秒"、"50素材" 保留原文） */
export const formatModelContextWindow = (
  model: Pick<ModelItem, 'contextLength' | 'contextLengthValue' | 'contextLengthUnit'>
): string => {
  const tokens = parseContextWindowTokens(model);
  if (tokens != null && tokens > 0) {
    return formatTokenCount(tokens);
  }
  return model.contextLength || '—';
};

const formatContextLengthFields = (
  tokens: number | null,
  existingModel: ModelItem | null
): { contextLength: string; contextLengthValue?: number; contextLengthUnit?: 'K' | 'M' } => {
  if (tokens == null || !Number.isFinite(tokens) || tokens <= 0) {
    // 保留非 token 形态（如 "10秒" / "50素材"），其余返回空
    const legacyNonToken =
      existingModel?.contextLength && parseTokenCount(existingModel.contextLength) == null
        ? existingModel.contextLength
        : '';
    return { contextLength: legacyNonToken, contextLengthValue: undefined, contextLengthUnit: undefined };
  }
  const intTokens = Math.round(tokens);
  if (intTokens >= 1_000_000 && intTokens % 100_000 === 0) {
    const val = cleanFloat(intTokens / 1_000_000);
    return { contextLength: formatTokenCount(intTokens), contextLengthValue: val, contextLengthUnit: 'M' };
  }
  const val = cleanFloat(intTokens / 1_000);
  return { contextLength: formatTokenCount(intTokens), contextLengthValue: val, contextLengthUnit: 'K' };
};

export const inferModelType = (model: ModelItem): ModelCategoryType => {
  if (model.modelType) return model.modelType;
  if (model.typeTag === '图像') return 'image';
  if (model.typeTag === '音频') return 'tts';
  if (model.typeTag === '视频') return 'video';
  if (model.typeTag === 'Embedding' || model.typeTag === '向量') return 'embedding';
  if (model.typeTag === '重排') return 'rerank';
  return 'chat';
};

const modelTypeToTypeTag = (mt: ModelCategoryType): ModelTypeTag => {
  if (mt === 'image') return '图像';
  if (mt === 'tts' || mt === 'asr') return '音频';
  if (mt === 'video') return '视频';
  if (mt === 'embedding') return 'Embedding';
  if (mt === 'rerank') return '重排';
  return '文本';
};

const parseNumericPrice = (raw?: string): number | null => {
  if (!raw) return null;
  const m = raw.match(/[\d.]+/);
  return m ? parseFloat(m[0]) : null;
};

export const createInitialEditorState = (
  editingModel: ModelItem | null
): { form: ModelEditorFormState; pricingUnits: ModelPricingUnit[] } => {
  if (!editingModel) {
    return {
      form: {
        model_id: '',
        display_name: '',
        logo: '',
        description: '',
        provider: '',
        custom_provider: '',
        endpoint: '',
        model_type: 'chat',
        context_window: null,
        max_output_tokens: null,
        capabilities: [],
        input_modalities: ['text'],
        output_modalities: ['text'],
        visibility: 'public',
        sort_weight: 0,
        tags: [],
        intro_doc_content: '',
        api_doc_content: ''
      },
      pricingUnits: []
    };
  }

  const inputMods: ModelPricingModality[] = (editingModel.inputModalities || ['文本']).map(
    cnModalityToKey
  );
  const outputMods: ModelPricingModality[] = (editingModel.outputModalities || ['文本']).map(
    cnModalityToKey
  );

  let pricingUnits: ModelPricingUnit[] = [];
  if (editingModel.pricingUnits && editingModel.pricingUnits.length > 0) {
    pricingUnits = editingModel.pricingUnits.map((u) =>
      createDefaultPricingUnit({
        ...deepClone(u),
        strategy: 'cache'
      })
    );
  } else if (editingModel.billingRules && editingModel.billingRules.length > 0) {
    const cachedNum = parseNumericPrice(editingModel.cachedPrice);
    pricingUnits = editingModel.billingRules.map((r) => {
      const direction: ModelPricingDirection = r.direction === '输出' ? 'output' : 'input';
      const modality = cnModalityToKey(r.modality || '文本');
      let unit: ModelPricingUnitType = 'token';
      if (r.unit.includes('字符')) unit = 'character';
      else if (r.unit.includes('张')) unit = 'image';
      else if (r.unit.includes('秒')) unit = 'second';
      else if (r.unit.includes('像素')) unit = 'megapixel';
      return createDefaultPricingUnit({
        id: r.id || genPricingUnitId(),
        direction,
        modality,
        unit,
        strategy: 'cache',
        price: r.price != null && r.price > 0 ? r.price : 1,
        cache: {
          readPrice: direction === 'input' ? cachedNum : null,
          writePrice: null,
          writeTtlPricing: []
        }
      });
    });
  } else {
    const inPrice = parseNumericPrice(editingModel.priceInput);
    const outPrice = parseNumericPrice(editingModel.priceOutput);
    const cachedNum = parseNumericPrice(editingModel.cachedPrice);
    if (inPrice != null && inPrice > 0) {
      pricingUnits.push(
        createDefaultPricingUnit({
          direction: 'input',
          modality: inputMods[0] || 'text',
          unit: 'token',
          strategy: 'cache',
          price: inPrice,
          cache: { readPrice: cachedNum, writePrice: null, writeTtlPricing: [] }
        })
      );
    }
    if (outPrice != null && outPrice > 0) {
      pricingUnits.push(
        createDefaultPricingUnit({
          direction: 'output',
          modality: outputMods[0] || 'text',
          unit: 'token',
          strategy: 'cache',
          price: outPrice,
          cache: { readPrice: null, writePrice: null, writeTtlPricing: [] }
        })
      );
    }
  }

  const resolvedProvider = vendorToProviderKey(editingModel.vendor || editingModel.author);
  const resolvedVisibility: 'public' | 'hidden' =
    editingModel.visibility === 'hidden' || editingModel.visibility === 'private'
      ? 'hidden'
      : 'public';

  return {
    form: {
      model_id: editingModel.id,
      display_name: editingModel.name,
      logo: editingModel.logo || '',
      description: editingModel.description || editingModel.brief || '',
      provider: resolvedProvider.provider,
      custom_provider: resolvedProvider.customProvider,
      endpoint: editingModel.apiUrl || editingModel.apiDocsUrl || 'https://api.example.com/v1',
      model_type: inferModelType(editingModel),
      context_window: parseContextWindowTokens(editingModel),
      max_output_tokens: editingModel.maxOutputTokens ?? null,
      capabilities: editingModel.capabilities ? [...editingModel.capabilities] : ['stream'],
      input_modalities: inputMods.length ? Array.from(new Set(inputMods)) : ['text'],
      output_modalities: outputMods.length ? Array.from(new Set(outputMods)) : ['text'],
      visibility: resolvedVisibility,
      sort_weight: editingModel.sortWeight ?? 0,
      tags: editingModel.tags ? [...editingModel.tags] : [],
      intro_doc_content: editingModel.introDocContent || editingModel.description || '',
      api_doc_content: editingModel.apiDocContent || ''
    },
    pricingUnits
  };
};

export const buildModelItemPayload = (
  form: ModelEditorFormState,
  pricingUnits: ModelPricingUnit[],
  existingModel: ModelItem | null
): ModelItem => {
  // 新增默认启用（已上架），编辑保持原有启停状态
  const effectiveStatus: '已上架' | '已下架' | '草稿' = existingModel?.status || '已上架';

  const cnInputs = Array.from(new Set(form.input_modalities.map(keyToCnModality)));
  const cnOutputs = Array.from(new Set(form.output_modalities.map(keyToCnModality)));
  const allModalities = Array.from(new Set([...cnInputs, ...cnOutputs]));

  const ctx = formatContextLengthFields(form.context_window, existingModel);
  const vendorName = providerKeyToVendor(form.provider, form.custom_provider);

  const normalizedUnits = pricingUnits.map((u) => ({
    ...deepClone(u),
    strategy: 'cache' as ModelPricingStrategy,
    conditions_enabled: false,
    conditions: []
  }));

  const derivedBillingRules: ModelBillingRule[] = normalizedUnits
    .filter((u) => u.enabled)
    .map((u) => {
      const unitMap: Record<ModelPricingUnitType, string> = {
        token: 'Token（按M tokens）',
        character: '字符（按千字符）',
        image: '张数',
        megapixel: '百万像素',
        second: '秒数',
        request: '按次'
      };
      return {
        id: u.id,
        modality: keyToCnModality(u.modality),
        direction: u.direction === 'output' ? '输出' : '输入',
        unit: unitMap[u.unit] || 'Token（按M tokens）',
        price: u.price ?? 0
      };
    });

  const firstInputUnit = normalizedUnits.find((u) => u.enabled && u.direction === 'input');
  const firstOutputUnit = normalizedUnits.find((u) => u.enabled && u.direction === 'output');
  const firstRequestUnit = normalizedUnits.find((u) => u.enabled && u.direction === 'request');

  const formatShortPrice = (u?: ModelPricingUnit) => {
    if (!u || u.price == null) return null;
    return `$${u.price} ${priceUnitLabel(u.unit).replace('$ ', '')}`;
  };

  const priceInputStr =
    formatShortPrice(firstInputUnit) ||
    formatShortPrice(firstRequestUnit) ||
    existingModel?.priceInput ||
    '$0 / 1M tokens';
  const priceOutputStr =
    formatShortPrice(firstOutputUnit) ||
    existingModel?.priceOutput ||
    '$0 / 1M tokens';

  const cachedReadStr =
    firstInputUnit?.cache?.readPrice != null
      ? `$${firstInputUnit.cache.readPrice} ${priceUnitLabel(firstInputUnit.unit).replace('$ ', '')}`
      : existingModel?.cachedPrice;

  const summary = normalizedUnits
    .filter((u) => u.enabled)
    .map((u) => renderUnitPreview(u))
    .join('；');

  return {
    ...(existingModel || {}),
    id: form.model_id.trim(),
    name: form.display_name.trim(),
    modelCodeName: form.model_id.trim(),
    vendor: vendorName,
    author: vendorName,
    logo: form.logo || '',
    brief: form.description.trim().slice(0, 80) || existingModel?.brief || '',
    description: form.description.trim() || '暂无模型描述。',
    modelType: form.model_type,
    capabilities: [...form.capabilities],
    visibility: form.visibility,
    sortWeight: Number.isFinite(form.sort_weight) ? form.sort_weight : 0,
    modalities: allModalities.length > 0 ? allModalities : ['文本'],
    inputModalities: cnInputs.length > 0 ? cnInputs : ['文本'],
    outputModalities: cnOutputs.length > 0 ? cnOutputs : ['文本'],
    contextLength: ctx.contextLength,
    contextLengthValue: ctx.contextLengthValue,
    contextLengthUnit: ctx.contextLengthUnit,
    maxOutputTokens:
      form.max_output_tokens != null && Number.isFinite(form.max_output_tokens)
        ? Math.round(form.max_output_tokens)
        : undefined,
    apiUrl: form.endpoint.trim(),
    apiDocsUrl: form.endpoint.trim(),
    billingRules: derivedBillingRules,
    pricingUnits: normalizedUnits,
    billingRuleSummary: summary,
    status: effectiveStatus,
    tags: form.tags.map((t) => t.trim()).filter(Boolean),
    typeTag: modelTypeToTypeTag(form.model_type),
    priceInput: priceInputStr,
    priceOutput: priceOutputStr,
    cachedPrice: cachedReadStr,
    benchmarks: existingModel?.benchmarks || [],
    latencyMs: existingModel?.latencyMs || 280,
    introDocContent: form.intro_doc_content,
    apiDocContent: form.api_doc_content,
    codeCurl:
      existingModel?.codeCurl ||
      `curl ${form.endpoint.trim()}/chat/completions \\\n  -H "Authorization: Bearer YOUR_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"model":"${form.model_id.trim()}","messages":[{"role":"user","content":"Hello"}]}'`,
    codePython:
      existingModel?.codePython ||
      `from openai import OpenAI\n\nclient = OpenAI(\n    api_key="YOUR_API_KEY",\n    base_url="${form.endpoint.trim()}"\n)\n\nresponse = client.chat.completions.create(\n    model="${form.model_id.trim()}",\n    messages=[{"role": "user", "content": "你好"}]\n)`,
    updatedAt: new Date().toISOString().split('T')[0]
  };
};
