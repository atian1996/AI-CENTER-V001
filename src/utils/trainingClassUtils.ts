import {
  TrainingClassAdminStatus,
  TrainingClassFrontendStatus,
  TrainingClassItem
} from '../types';

/**
 * 解析 "YYYY-MM-DD HH:mm:ss" 或 "YYYY.MM.DD" 为毫秒时间戳
 */
export const parseClassDateTimeMs = (value?: string): number => {
  if (!value) return NaN;
  const trimmed = value.trim();
  // 兼容 "YYYY.MM.DD"
  if (/^\d{4}\.\d{2}\.\d{2}$/.test(trimmed)) {
    const iso = trimmed.replace(/\./g, '-') + 'T00:00:00';
    return new Date(iso).getTime();
  }
  // 兼容 "YYYY-MM-DD HH:mm:ss" 或 "YYYY-MM-DDTHH:mm:ss"
  const normalized = trimmed.replace(' ', 'T');
  return new Date(normalized).getTime();
};

/**
 * 格式化 Date 为精确到秒的存储字符串 "YYYY-MM-DD HH:mm:ss"
 */
export const formatDateTimeSeconds = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

/**
 * 格式化 Date 为 "YYYY-MM-DD HH:mm"（用于报名记录时间）
 */
export const formatDateTimeMinutes = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

/**
 * 将存储级精确到秒的时间裁剪为前台/表格展示的日期 "YYYY.MM.DD"
 */
export const formatDateToDayDot = (dateTimeStr?: string): string => {
  if (!dateTimeStr) return '-';
  const match = dateTimeStr.trim().match(/^(\d{4})[-./](\d{2})[-./](\d{2})/);
  if (!match) return dateTimeStr;
  return `${match[1]}.${match[2]}.${match[3]}`;
};

/**
 * 将 "YYYY-MM-DD HH:mm:ss" 转为 <input type="datetime-local" step="1"> 所需的 "YYYY-MM-DDTHH:mm:ss"
 */
export const toDateTimeLocalInputValue = (dateTimeStr?: string): string => {
  if (!dateTimeStr) return '';
  const trimmed = dateTimeStr.trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed.replace(' ', 'T');
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}:00`;
  }
  return '';
};

/**
 * 将 <input type="datetime-local" step="1"> 值规整为 "YYYY-MM-DD HH:mm:ss"
 */
export const fromDateTimeLocalInputValue = (inputVal: string): string => {
  const trimmed = inputVal.trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed.replace('T', ' ')}:00`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed.replace('T', ' ');
  }
  return trimmed.replace('T', ' ');
};

/**
 * 格式化培训费用（保留两位小数，千分位展示，如 "¥ 2,999.00"）
 */
export const formatClassPrice = (price: number): string => {
  const safe = Number.isFinite(price) && price >= 0 ? price : 0;
  return `¥ ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

/**
 * 后台 4 状态自动流转计算（模拟定时任务 + 强停干预优先级）：
 * - 若管理员强停（isForceStopped === true）=> 已停止（不再受定时任务影响）
 * - 当前时间 < 报名开始时间 => 未开始
 * - 报名开始时间 <= 当前时间 <= 报名截止时间 => 报名中（名额满不会变状态）
 * - 当前时间 > 报名截止时间 => 已结束
 */
export const getAdminClassStatus = (
  cls: TrainingClassItem,
  nowMs: number = Date.now()
): TrainingClassAdminStatus => {
  if (cls.isForceStopped || cls.registrationStatus === '已停止') {
    return '已停止';
  }
  const startMs = parseClassDateTimeMs(cls.registrationStart);
  const endMs = parseClassDateTimeMs(cls.registrationEnd);
  if (Number.isFinite(startMs) && Number.isFinite(endMs)) {
    if (nowMs < startMs) return '未开始';
    if (nowMs > endMs) return '已结束';
    return '报名中';
  }
  return cls.registrationStatus || '报名中';
};

/**
 * 前台 3 状态映射规则：
 * - 后台 未开始 => 前台 未开始
 * - 后台 报名中 => 前台 报名中
 * - 后台 已停止 / 已结束 => 前台统一归类为 已结束
 */
export const getFrontendClassStatus = (
  cls: TrainingClassItem,
  nowMs: number = Date.now()
): TrainingClassFrontendStatus => {
  const adminStatus = getAdminClassStatus(cls, nowMs);
  if (adminStatus === '未开始') return '未开始';
  if (adminStatus === '报名中') return '报名中';
  return '已结束';
};

/**
 * 手机号脱敏显示（如 138****5678）
 */
export const maskPhoneNumber = (phone: string): string => {
  const cleaned = (phone || '').trim();
  if (/^\d{11}$/.test(cleaned)) {
    return `${cleaned.slice(0, 3)}****${cleaned.slice(7)}`;
  }
  if (cleaned.length >= 7) {
    return `${cleaned.slice(0, 3)}****${cleaned.slice(-4)}`;
  }
  return cleaned || '-';
};

/**
 * 富文本 Markdown 防 XSS 注入过滤（防御 <script> / <iframe> / 事件属性 / javascript: 协议）
 */
export const sanitizeMarkdown = (raw: string): string => {
  if (!raw) return '';
  return raw
    .replace(/<\s*(script|iframe|object|embed|style|form|meta|link)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|iframe|object|embed|style|form|meta|link)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(?:"\s*(?:javascript|vbscript|data:text\/html)[^"]*"|'\s*(?:javascript|vbscript|data:text\/html)[^']*')/gi, '$1="#"')
    .replace(/\]\(\s*(?:javascript|vbscript|data:text\/html):[^)]*\)/gi, '](#)');
};
