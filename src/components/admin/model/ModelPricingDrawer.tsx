import React from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Plus, X } from 'lucide-react';
import {
  ModelPricingDirection,
  ModelPricingModality,
  ModelPricingUnit,
  ModelPricingUnitType
} from '../../../types';
import {
  INPUT_MODALITY_OPTIONS,
  OUTPUT_MODALITY_OPTIONS,
  UNIT_LABELS,
  UNIT_MATRIX,
  priceUnitLabel,
  unitShort,
  validatePricingUnit
} from './modelPricingUtils';

// ==========================================
// 1. 计价单元抽屉（新增 / 编辑，默认含缓存定价策略）
// ==========================================
interface ModelPricingDrawerProps {
  open: boolean;
  isEdit: boolean;
  modelSubtitle: string;
  unit: ModelPricingUnit | null;
  onChange: (nextUnit: ModelPricingUnit) => void;
  onClose: () => void;
  onSave: (closeAfterSave: boolean) => void;
}

export const ModelPricingDrawer: React.FC<ModelPricingDrawerProps> = ({
  open,
  isEdit,
  modelSubtitle,
  unit,
  onChange,
  onClose,
  onSave
}) => {
  if (!open || !unit || typeof document === 'undefined') return null;

  const validation = validatePricingUnit(unit);
  const errorCount = validation.errors.length;

  const update = (patch: Partial<ModelPricingUnit>) => {
    onChange({ ...unit, strategy: 'cache', ...patch });
  };

  const handleSetDirection = (dir: ModelPricingDirection) => {
    if (dir === 'request') {
      onChange({
        ...unit,
        direction: 'request',
        modality: 'request',
        unit: 'request',
        strategy: 'cache'
      });
      return;
    }

    const matrixForDir = UNIT_MATRIX[dir];
    const nextModality: ModelPricingModality = matrixForDir[unit.modality] ? unit.modality : 'text';
    const allowedUnits = matrixForDir[nextModality] || ['token'];
    const nextUnitType: ModelPricingUnitType = allowedUnits.includes(unit.unit)
      ? unit.unit
      : allowedUnits[0];

    onChange({
      ...unit,
      direction: dir,
      modality: nextModality,
      unit: nextUnitType,
      strategy: 'cache'
    });
  };

  const handleSetModality = (mod: ModelPricingModality) => {
    const allowedUnits = UNIT_MATRIX[unit.direction][mod] || ['token'];
    const nextUnitType = allowedUnits.includes(unit.unit) ? unit.unit : allowedUnits[0];
    onChange({
      ...unit,
      modality: mod,
      unit: nextUnitType,
      strategy: 'cache'
    });
  };

  const handleSetUnitType = (uType: ModelPricingUnitType) => {
    onChange({
      ...unit,
      unit: uType,
      strategy: 'cache'
    });
  };

  const modalityOptions =
    unit.direction === 'input' ? INPUT_MODALITY_OPTIONS : OUTPUT_MODALITY_OPTIONS;
  const availableUnits = UNIT_MATRIX[unit.direction][unit.modality] || [];
  const unitLabelText = priceUnitLabel(unit.unit);
  const regularPriceLabel =
    unit.direction === 'request'
      ? '每次请求单价'
      : unit.direction === 'output'
      ? '普通输出单价'
      : '普通输入单价';

  const inputCls =
    'w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 outline-none transition disabled:opacity-50';

  return createPortal(
    <div className="fixed inset-0 z-[110] flex justify-end">
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-full max-w-[640px] bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-800 shrink-0">
          <div>
            <h2 className="text-base font-bold text-white">
              {isEdit ? '编辑计价单元' : '添加计价单元'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{modelSubtitle || '未命名模型'}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="关闭抽屉"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Group 1: 计费维度 */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 space-y-4">
            <div className="text-xs font-bold text-slate-200">计费维度</div>

            {/* 方向 */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                方向 <span className="text-rose-400">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { key: 'input', label: '输入' },
                    { key: 'output', label: '输出' },
                    { key: 'request', label: '按次' }
                  ] as { key: ModelPricingDirection; label: string }[]
                ).map((item) => {
                  const active = unit.direction === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSetDirection(item.key)}
                      className={`py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-indigo-500/15 border-indigo-500 text-indigo-300 shadow-xs'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {unit.direction !== 'request' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 模态 */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    模态 <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={unit.modality}
                    onChange={(e) => handleSetModality(e.target.value as ModelPricingModality)}
                    className={inputCls}
                  >
                    {modalityOptions.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 单位 */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    单位 <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={unit.unit}
                    disabled={availableUnits.length <= 1}
                    onChange={(e) => handleSetUnitType(e.target.value as ModelPricingUnitType)}
                    className={inputCls}
                  >
                    {availableUnits.map((un) => (
                      <option key={un} value={un}>
                        {UNIT_LABELS[un]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* 计费粒度 */}
            {unit.direction !== 'request' &&
              ['second', 'character', 'megapixel'].includes(unit.unit) && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">计费粒度</label>
                  <div className="relative flex items-center">
                    <input
                      type="number"
                      min={1}
                      value={unit.granularity ?? ''}
                      onChange={(e) =>
                        update({
                          granularity: e.target.value === '' ? null : Number(e.target.value)
                        })
                      }
                      className={`${inputCls} pr-16 font-mono`}
                    />
                    <span className="absolute right-3 text-[11px] text-slate-500 pointer-events-none">
                      {unitShort(unit.unit)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">不足一个粒度按一个粒度计算，默认 1</p>
                </div>
              )}
          </div>

          {/* Group 2: 策略参数（默认含缓存定价） */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">策略参数</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 border border-amber-500/30 text-amber-300">
                含缓存定价
              </span>
            </div>

            {/* 普通单价 */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                {regularPriceLabel} <span className="text-rose-400">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs text-slate-500 font-mono">$</span>
                <input
                  type="number"
                  step="0.000001"
                  placeholder="如 2.5"
                  value={unit.price ?? ''}
                  onChange={(e) =>
                    update({ price: e.target.value === '' ? null : Number(e.target.value) })
                  }
                  className={`${inputCls} pl-7 pr-28 font-mono`}
                />
                <span className="absolute right-3 text-[11px] text-slate-500">{unitLabelText}</span>
              </div>
              {unit.unit === 'token' && (
                <p className="text-[11px] text-slate-500">
                  按每百万 Token 填写时，输入 2.5 表示 $2.5 / 1M tokens
                </p>
              )}
            </div>

            {/* 缓存读取单价 */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">缓存读取单价</label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs text-slate-500 font-mono">$</span>
                <input
                  type="number"
                  step="0.000001"
                  placeholder="如 0.25（无缓存命中优惠可留空）"
                  value={unit.cache.readPrice ?? ''}
                  onChange={(e) =>
                    update({
                      cache: {
                        ...unit.cache,
                        readPrice: e.target.value === '' ? null : Number(e.target.value)
                      }
                    })
                  }
                  className={`${inputCls} pl-7 pr-28 font-mono`}
                />
                <span className="absolute right-3 text-[11px] text-slate-500">{unitLabelText}</span>
              </div>
            </div>

            {/* 缓存写入单价 */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">缓存写入单价</label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs text-slate-500 font-mono">$</span>
                <input
                  type="number"
                  step="0.000001"
                  placeholder="留空则与普通单价相同"
                  value={unit.cache.writePrice ?? ''}
                  onChange={(e) =>
                    update({
                      cache: {
                        ...unit.cache,
                        writePrice: e.target.value === '' ? null : Number(e.target.value)
                      }
                    })
                  }
                  className={`${inputCls} pl-7 pr-28 font-mono`}
                />
                <span className="absolute right-3 text-[11px] text-slate-500">{unitLabelText}</span>
              </div>
            </div>

            {/* 按时长写入定价 */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">按时长写入定价</label>
              <div className="space-y-2">
                {unit.cache.writeTtlPricing.map((t, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2">
                    <select
                      value={t.ttl}
                      onChange={(e) => {
                        const next = unit.cache.writeTtlPricing.map((row, i) =>
                          i === idx ? { ...row, ttl: e.target.value } : row
                        );
                        update({ cache: { ...unit.cache, writeTtlPricing: next } });
                      }}
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 outline-none"
                    >
                      <option value="5m">5 分钟</option>
                      <option value="1h">1 小时</option>
                      <option value="custom">自定义</option>
                    </select>
                    <span className="text-xs text-slate-400">单价 $</span>
                    <input
                      type="number"
                      step="0.000001"
                      placeholder="单价"
                      value={t.price ?? ''}
                      onChange={(e) => {
                        const next = unit.cache.writeTtlPricing.map((row, i) =>
                          i === idx
                            ? {
                                ...row,
                                price: e.target.value === '' ? null : Number(e.target.value)
                              }
                            : row
                        );
                        update({ cache: { ...unit.cache, writeTtlPricing: next } });
                      }}
                      className="w-28 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 outline-none"
                    />
                    <span className="text-[11px] text-slate-500">{unitLabelText}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = unit.cache.writeTtlPricing.filter((_, i) => i !== idx);
                        update({ cache: { ...unit.cache, writeTtlPricing: next } });
                      }}
                      className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                      title="删除时长档位"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  update({
                    cache: {
                      ...unit.cache,
                      writeTtlPricing: [
                        ...unit.cache.writeTtlPricing,
                        { ttl: '5m', price: null }
                      ]
                    }
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-indigo-400 hover:bg-indigo-500/10 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>添加时长档位</span>
              </button>
            </div>

            {validation.warnings.length > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{validation.warnings[0]}</span>
              </div>
            )}
          </div>

          {/* Group 3: 备注 */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 space-y-2">
            <div className="text-xs font-bold text-slate-200">备注</div>
            <label className="block text-xs font-medium text-slate-400">内部备注</label>
            <textarea
              rows={2}
              value={unit.note}
              onChange={(e) => update({ note: e.target.value })}
              placeholder="仅后台可见，用于说明定价依据或来源"
              className={`${inputCls} resize-y`}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={unit.enabled}
              onChange={(e) => update({ enabled: e.target.checked })}
              className="accent-indigo-500 rounded"
            />
            <span>启用此计价单元</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {errorCount > 0 && (
              <span
                className="text-xs text-rose-400 mr-1"
                title={validation.errors.join('；')}
              >
                有 {errorCount} 项需要修正
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
            >
              取消
            </button>
            {!isEdit && (
              <button
                type="button"
                disabled={errorCount > 0}
                onClick={() => onSave(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-indigo-500/40 text-indigo-300 text-xs font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                保存并继续添加
              </button>
            )}
            <button
              type="button"
              disabled={errorCount > 0}
              onClick={() => onSave(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              保存
            </button>
          </div>
        </div>
      </aside>
    </div>,
    document.body
  );
};

// ==========================================
// 2. 通用二次确认弹窗
// ==========================================
interface AdminConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const AdminConfirmDialog: React.FC<AdminConfirmDialogProps> = ({
  open,
  title,
  body,
  confirmLabel = '确认',
  onCancel,
  onConfirm
}) => {
  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[130] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 text-amber-400">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <h3 className="font-bold text-sm text-white">{title}</h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">{body}</p>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md shadow-rose-600/25 transition cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
