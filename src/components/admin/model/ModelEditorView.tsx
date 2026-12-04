import React, { useEffect, useMemo, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bold,
  ChevronDown,
  Code,
  Columns2,
  Copy,
  Edit2,
  Eye,
  FileCode2,
  FileText,
  GripVertical,
  Heading2,
  ImagePlus,
  List,
  Package,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import {
  ModelCategoryType,
  ModelItem,
  ModelPricingModality,
  ModelPricingUnit
} from '../../../types';
import {
  CAPABILITY_OPTIONS,
  DIRECTION_LABELS,
  INPUT_MODALITY_OPTIONS,
  MODALITY_LABELS,
  MODEL_TYPE_OPTIONS,
  ModelEditorFormState,
  OUTPUT_MODALITY_OPTIONS,
  PROVIDER_OPTIONS,
  TOKEN_UNIT_OPTIONS,
  TokenUnit,
  UNIT_LABELS,
  VISIBILITY_OPTIONS,
  ValidationIssue,
  ValidationTarget,
  buildModelItemPayload,
  convertTokenInputUnit,
  createDefaultPricingUnit,
  createInitialEditorState,
  deepClone,
  genPricingUnitId,
  parseTokenInput,
  renderUnitPreview,
  resolveInitialTokenInput,
  validateModelEditorForm,
  validatePricingUnit
} from './modelPricingUtils';
import { AdminConfirmDialog, ModelPricingDrawer } from './ModelPricingDrawer';

interface ModelEditorViewProps {
  editingModel: ModelItem | null;
  existingModelIds: string[];
  onCancel: () => void;
  onSaveSuccess: (payload: ModelItem, isEdit: boolean) => void;
}

const ANCHOR_ITEMS = [
  { id: 'section-base', label: '基础信息' },
  { id: 'section-pricing', label: '计价单元' },
  { id: 'section-docs', label: '文档说明' }
];

const MAX_ICON_SIZE_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_ICON_EXTS = ['.png', '.jpg', '.jpeg', '.svg'];
const ALLOWED_ICON_MIMES = ['image/png', 'image/jpeg', 'image/svg+xml'];

const getDirectionBadgeStyle = (dir: ModelPricingUnit['direction']) => {
  if (dir === 'input') return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
  if (dir === 'output') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  return 'bg-orange-500/15 text-orange-300 border-orange-500/30';
};

// ==========================================
// 内置轻量 Markdown 编辑器组件（支持编辑 / 分栏 / 预览与快捷语法插入）
// ==========================================
interface MarkdownEditorFieldProps {
  label: string;
  hint: string;
  value: string;
  placeholder: string;
  onChange: (val: string) => void;
}

const MarkdownEditorField: React.FC<MarkdownEditorFieldProps> = ({
  label,
  hint,
  value,
  placeholder,
  onChange
}) => {
  const [viewMode, setViewMode] = useState<'edit' | 'split' | 'preview'>('split');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const insertSnippet = (before: string, after = '', defaultText = '') => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${value ? '\n' : ''}${before}${defaultText}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || defaultText;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden">
      {/* Header & Toolbar */}
      <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-xs font-bold text-slate-200">{label}</span>
          <span className="text-[11px] text-slate-500 hidden sm:inline">· {hint}</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Formatting buttons */}
          {viewMode !== 'preview' && (
            <div className="flex items-center gap-0.5 pr-2 border-r border-slate-800">
              <button
                type="button"
                onClick={() => insertSnippet('## ', '', '二级标题')}
                title="插入标题"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <Heading2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('**', '**', '加粗文字')}
                title="加粗"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('- ', '', '列表项')}
                title="无序列表"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('`', '`', 'code')}
                title="行内代码"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <Code className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('```python\n', '\n```', '# 代码示例')}
                title="代码块"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Mode switcher */}
          <div className="inline-flex items-center rounded-lg bg-slate-900 border border-slate-800 p-0.5 text-[11px]">
            {(
              [
                { key: 'edit', label: '编辑', icon: Edit2 },
                { key: 'split', label: '分栏', icon: Columns2 },
                { key: 'preview', label: '预览', icon: Eye }
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = viewMode === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setViewMode(m.key)}
                  className={`px-2 py-1 rounded-md inline-flex items-center gap-1 transition cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Editor / Preview Body */}
      <div
        className={`grid ${
          viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-800' : 'grid-cols-1'
        }`}
      >
        {viewMode !== 'preview' && (
          <textarea
            ref={textareaRef}
            rows={10}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full min-h-[240px] bg-slate-950/80 p-4 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none resize-y leading-relaxed"
          />
        )}
        {viewMode !== 'edit' && (
          <div className="min-h-[240px] max-h-[420px] overflow-y-auto p-4 bg-slate-900/40">
            {value.trim() ? (
              <div className="prose prose-invert prose-sm max-w-none text-xs text-slate-200 leading-relaxed space-y-2.5 [&_h1]:text-base [&_h1]:font-bold [&_h1]:text-white [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-white [&_h3]:text-xs [&_h3]:font-bold [&_h3]:text-slate-100 [&_code]:bg-slate-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-indigo-300 [&_pre]:bg-slate-950 [&_pre]:border [&_pre]:border-slate-800 [&_pre]:rounded-xl [&_pre]:p-3 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
                <Markdown>{value}</Markdown>
              </div>
            ) : (
              <div className="h-full min-h-[200px] flex items-center justify-center text-xs text-slate-500">
                暂无 Markdown 内容，在左侧输入后可实时预览渲染效果
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const ModelEditorView: React.FC<ModelEditorViewProps> = ({
  editingModel,
  existingModelIds,
  onCancel,
  onSaveSuccess
}) => {
  const { showToast } = useApp();
  const isEdit = Boolean(editingModel);

  const initial = useMemo(() => createInitialEditorState(editingModel), [editingModel]);

  const [form, setForm] = useState<ModelEditorFormState>(initial.form);
  const [pricingUnits, setPricingUnits] = useState<ModelPricingUnit[]>(initial.pricingUnits);
  const [dirty, setDirty] = useState(false);

  // 上下文窗口（默认 K tokens）与最大输出长度（默认 tokens）前端展示态（仅影响展示与换算，不新增存储字段）
  const initialCtxDisplay = useMemo(
    () => resolveInitialTokenInput(initial.form.context_window, 'K'),
    [initial.form.context_window]
  );
  const initialMaxOutDisplay = useMemo(
    () => resolveInitialTokenInput(initial.form.max_output_tokens, 'tokens'),
    [initial.form.max_output_tokens]
  );
  const [ctxInputVal, setCtxInputVal] = useState<string>(initialCtxDisplay.displayValue);
  const [ctxUnit, setCtxUnit] = useState<TokenUnit>(initialCtxDisplay.unit);
  const [maxOutInputVal, setMaxOutInputVal] = useState<string>(initialMaxOutDisplay.displayValue);
  const [maxOutUnit, setMaxOutUnit] = useState<TokenUnit>(initialMaxOutDisplay.unit);

  useEffect(() => {
    setCtxInputVal(initialCtxDisplay.displayValue);
    setCtxUnit(initialCtxDisplay.unit);
  }, [initialCtxDisplay]);

  useEffect(() => {
    setMaxOutInputVal(initialMaxOutDisplay.displayValue);
    setMaxOutUnit(initialMaxOutDisplay.unit);
  }, [initialMaxOutDisplay]);

  // 实时校验状态（按换算后的 tokens 整数校验与比较）
  const contextTokensError = useMemo(() => {
    if (form.context_window === null) return null;
    if (!Number.isInteger(form.context_window) || form.context_window <= 0) {
      return '上下文窗口必须为正整数 tokens';
    }
    return null;
  }, [form.context_window]);

  const maxOutputTokensError = useMemo(() => {
    if (form.max_output_tokens === null) return null;
    if (!Number.isInteger(form.max_output_tokens) || form.max_output_tokens <= 0) {
      return '最大输出长度必须为正整数 tokens';
    }
    if (
      form.context_window !== null &&
      Number.isInteger(form.context_window) &&
      form.context_window > 0 &&
      form.max_output_tokens > form.context_window
    ) {
      return `最大输出长度（${form.max_output_tokens.toLocaleString('en-US')} tokens）不能大于上下文窗口（${form.context_window.toLocaleString('en-US')} tokens）`;
    }
    return null;
  }, [form.context_window, form.max_output_tokens]);

  // Icon upload ref & error
  const iconInputRef = useRef<HTMLInputElement | null>(null);
  const [iconError, setIconError] = useState<string | null>(null);

  // Tag chip editor state
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');

  // Active anchor nav
  const [activeAnchor, setActiveAnchor] = useState<string>('section-base');
  const [highlightedField, setHighlightedField] = useState<string | null>(null);

  // Error summary banner
  const [errorSummary, setErrorSummary] = useState<{
    errors: ValidationIssue[];
    warnings: ValidationIssue[];
  } | null>(null);
  const [errorSummaryExpanded, setErrorSummaryExpanded] = useState(true);

  // Pricing unit drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerIndex, setDrawerIndex] = useState<number | null>(null);
  const [drawerUnit, setDrawerUnit] = useState<ModelPricingUnit | null>(null);

  // Confirm dialog
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    body: string;
    confirmLabel?: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    body: '',
    onConfirm: () => {}
  });

  // Undo bar for deleted unit
  const [undoDelete, setUndoDelete] = useState<{
    unit: ModelPricingUnit;
    index: number;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  // Drag & drop state
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  // Scroll spy for anchor nav
  useEffect(() => {
    const handleScroll = () => {
      let current = ANCHOR_ITEMS[0].id;
      for (const item of ANCHOR_ITEMS) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top < 160) {
          current = item.id;
        }
      }
      setActiveAnchor(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const updateForm = <K extends keyof ModelEditorFormState>(
    key: K,
    value: ModelEditorFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  // 模型图标上传校验 (.png, .jpg, .jpeg, .svg, <= 2MB)
  const handleIconFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const extValid = ALLOWED_ICON_EXTS.some((ext) => lowerName.endsWith(ext));
    const mimeValid = !file.type || ALLOWED_ICON_MIMES.includes(file.type);
    if (!extValid || !mimeValid) {
      const msg = '仅支持 .png、.jpg、.jpeg、.svg 格式的图片';
      setIconError(msg);
      showToast(msg);
      return;
    }

    if (file.size > MAX_ICON_SIZE_BYTES) {
      const msg = '图片大小不能超过 2MB，请压缩后重新上传';
      setIconError(msg);
      showToast(msg);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIconError(null);
        updateForm('logo', reader.result);
        showToast('模型图标上传成功');
      }
    };
    reader.readAsDataURL(file);
  };

  // 标签添加与删除
  const handleConfirmAddTag = () => {
    const trimmed = newTagInput.trim();
    if (!trimmed) {
      setIsAddingTag(false);
      setNewTagInput('');
      return;
    }
    if (form.tags.includes(trimmed)) {
      showToast(`标签「${trimmed}」已存在`);
      return;
    }
    updateForm('tags', [...form.tags, trimmed]);
    setNewTagInput('');
    setIsAddingTag(false);
  };

  const handleRemoveTag = (tagToRemove: string) => {
    updateForm(
      'tags',
      form.tags.filter((t) => t !== tagToRemove)
    );
  };

  const toggleCapability = (cap: string) => {
    setForm((prev) => {
      const exists = prev.capabilities.includes(cap);
      return {
        ...prev,
        capabilities: exists
          ? prev.capabilities.filter((c) => c !== cap)
          : [...prev.capabilities, cap]
      };
    });
    setDirty(true);
  };

  const toggleModality = (
    key: 'input_modalities' | 'output_modalities',
    mod: ModelPricingModality
  ) => {
    setForm((prev) => {
      const list = prev[key];
      const exists = list.includes(mod);
      return {
        ...prev,
        [key]: exists ? list.filter((m) => m !== mod) : [...list, mod]
      };
    });
    setDirty(true);
  };

  // Drawer helpers
  const openDrawer = (index: number | null) => {
    if (index === null) {
      setDrawerIndex(null);
      setDrawerUnit(createDefaultPricingUnit());
    } else {
      setDrawerIndex(index);
      setDrawerUnit(deepClone(pricingUnits[index]));
    }
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setDrawerIndex(null);
    setDrawerUnit(null);
  };

  const handleSaveDrawer = (closeAfter: boolean) => {
    if (!drawerUnit) return;
    const v = validatePricingUnit(drawerUnit);
    if (v.errors.length > 0) {
      showToast('请先修正抽屉内的校验错误');
      return;
    }

    const normalized: ModelPricingUnit = {
      ...drawerUnit,
      strategy: 'cache',
      ...(drawerUnit.direction === 'request'
        ? { cache: { readPrice: null, writePrice: null, writeTtlPricing: [] } }
        : {})
    };
    if (drawerIndex === null) {
      setPricingUnits((prev) => [...prev, normalized]);
    } else {
      setPricingUnits((prev) => prev.map((u, i) => (i === drawerIndex ? normalized : u)));
    }
    setDirty(true);

    if (closeAfter) {
      closeDrawer();
      showToast('计价单元已保存');
    } else {
      const nextSeed = createDefaultPricingUnit({
        direction: drawerUnit.direction,
        modality: drawerUnit.modality,
        unit: drawerUnit.unit
      });
      setDrawerIndex(null);
      setDrawerUnit(nextSeed);
      showToast('已保存，可继续添加下一条计价单元');
    }
  };

  const handleCopyUnit = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const cloned = deepClone(pricingUnits[idx]);
    cloned.id = genPricingUnitId();
    setPricingUnits((prev) => {
      const next = [...prev];
      next.splice(idx + 1, 0, cloned);
      return next;
    });
    setDirty(true);
    showToast('已复制计价单元');
  };

  const executeDeleteUnit = (idx: number) => {
    const removed = pricingUnits[idx];
    if (!removed) return;
    setPricingUnits((prev) => prev.filter((_, i) => i !== idx));
    setDirty(true);
    setUndoDelete({ unit: removed, index: idx });
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => {
      setUndoDelete(null);
    }, 5000);
  };

  const handleDeleteUnit = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (pricingUnits.length === 1) {
      setConfirmState({
        open: true,
        title: '确认删除计价单元',
        body: '删除后该模型将没有计价单元，将无法正常计费。确定删除吗？',
        confirmLabel: '确认删除',
        onConfirm: () => {
          setConfirmState((prev) => ({ ...prev, open: false }));
          executeDeleteUnit(idx);
        }
      });
    } else {
      executeDeleteUnit(idx);
    }
  };

  const handleUndoDelete = () => {
    if (!undoDelete) return;
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setPricingUnits((prev) => {
      const next = [...prev];
      next.splice(Math.min(undoDelete.index, next.length), 0, undoDelete.unit);
      return next;
    });
    setUndoDelete(null);
    setDirty(true);
    showToast('已撤销删除');
  };

  const handleDropRow = (targetIdx: number) => {
    if (dragIndex !== null && dragIndex !== targetIdx) {
      setPricingUnits((prev) => {
        const next = [...prev];
        const [moved] = next.splice(dragIndex, 1);
        next.splice(targetIdx, 0, moved);
        return next;
      });
      setDirty(true);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const locateTarget = (target?: ValidationTarget) => {
    if (!target) return;
    if (target.type === 'field' && target.key) {
      const el = document.querySelector(`[data-model-field="${target.key}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedField(target.key);
        window.setTimeout(() => setHighlightedField(null), 1600);
      }
    } else if (target.type === 'pricing-empty') {
      document.getElementById('section-pricing')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    } else if (target.type === 'unit' && target.index !== undefined) {
      openDrawer(target.index);
    } else if (target.type === 'units' && target.indexes && target.indexes.length > 0) {
      openDrawer(target.indexes[0]);
    }
  };

  const handleSave = () => {
    const result = validateModelEditorForm(form, pricingUnits, existingModelIds, isEdit);
    if (result.errors.length > 0) {
      setErrorSummary(result);
      setErrorSummaryExpanded(true);
      showToast(`保存失败：有 ${result.errors.length} 项配置需要修正`);
      return;
    }

    setErrorSummary(null);
    setDirty(false);
    const payload = buildModelItemPayload(form, pricingUnits, editingModel);
    onSaveSuccess(payload, isEdit);
  };

  const handleRequestCancel = () => {
    if (!dirty) {
      onCancel();
      return;
    }
    setConfirmState({
      open: true,
      title: '确认离开编辑页',
      body: '当前页面有未保存的更改，离开后将丢失。确定返回模型列表吗？',
      confirmLabel: '确认离开',
      onConfirm: () => {
        setConfirmState((prev) => ({ ...prev, open: false }));
        onCancel();
      }
    });
  };

  const scrollToSection = (id: string) => {
    setActiveAnchor(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const inputCls =
    'w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 outline-none transition disabled:opacity-50';

  const fieldWrapCls = (key: string) =>
    `space-y-1.5 rounded-xl p-1 -m-1 transition-colors ${
      highlightedField === key ? 'bg-amber-500/15 ring-1 ring-amber-500/40' : ''
    }`;

  return (
    <div className="space-y-5 text-slate-100">
      {/* ================= Sticky Topbar ================= */}
      <div className="sticky top-0 z-30 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-slate-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleRequestCancel}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回模型列表</span>
          </button>
          <div className="text-xs text-slate-400 truncate">
            <span>模型管理</span>
            <span className="mx-1.5 text-slate-600">/</span>
            <span>模型列表</span>
            <span className="mx-1.5 text-slate-600">/</span>
            <span className="text-white font-semibold">
              {isEdit ? `编辑模型 · ${editingModel?.name}` : '添加模型'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              dirty ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${dirty ? 'bg-amber-400' : 'bg-emerald-400'}`}
            />
            <span>{dirty ? '有未保存的更改' : '所有更改已保存'}</span>
          </span>
        </div>
      </div>

      {/* ================= Collapsible Error Summary ================= */}
      {errorSummary && errorSummary.errors.length > 0 && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 overflow-hidden">
          <button
            type="button"
            onClick={() => setErrorSummaryExpanded((v) => !v)}
            className="w-full px-5 py-3 flex items-center gap-2.5 text-left text-xs font-semibold text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              保存失败：{errorSummary.errors.length} 个错误，{errorSummary.warnings.length} 个警告
            </span>
            <ChevronDown
              className={`w-4 h-4 ml-auto transition-transform ${
                errorSummaryExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          {errorSummaryExpanded && (
            <div className="px-5 pb-3.5 max-h-56 overflow-y-auto divide-y divide-rose-500/20">
              {errorSummary.errors.map((err, idx) => (
                <div
                  key={`err-${idx}`}
                  className="py-2 flex items-center justify-between gap-3 text-xs text-rose-200"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                    <span className="truncate">{err.msg}</span>
                  </div>
                  {err.target && (
                    <button
                      type="button"
                      onClick={() => locateTarget(err.target)}
                      className="text-indigo-400 hover:text-indigo-300 font-medium whitespace-nowrap cursor-pointer shrink-0"
                    >
                      定位
                    </button>
                  )}
                </div>
              ))}
              {errorSummary.warnings.map((warn, idx) => (
                <div
                  key={`warn-${idx}`}
                  className="py-2 flex items-center gap-2 text-xs text-amber-300"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{warn.msg}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= 2-Column Main Layout ================= */}
      <div className="grid grid-cols-1 xl:grid-cols-[164px_minmax(0,1fr)] gap-5 items-start">
        {/* Left Sticky Anchor Nav */}
        <nav className="hidden xl:flex flex-col gap-1 sticky top-20 rounded-2xl bg-slate-900/70 border border-slate-800 p-2.5">
          {ANCHOR_ITEMS.map((item) => {
            const active = activeAnchor === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium border-l-2 transition cursor-pointer ${
                  active
                    ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500 font-semibold'
                    : 'text-slate-400 border-transparent hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Main Form Column */}
        <div className="min-w-0 space-y-5">
          {/* Card 1: 基础信息 */}
          <section
            id="section-base"
            className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 scroll-mt-20"
          >
            <h2 className="text-sm font-bold text-white pb-3 border-b border-slate-800">
              基础信息
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 模型 ID */}
              <div data-model-field="model_id" className={fieldWrapCls('model_id')}>
                <label className="block text-xs font-semibold text-slate-300">
                  模型 ID <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  disabled={isEdit}
                  placeholder="如 my-model-v1"
                  value={form.model_id}
                  onChange={(e) => updateForm('model_id', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
                <p className="text-[11px] text-slate-500">模型的唯一标识，保存后不可更改。</p>
              </div>

              {/* 显示名称 */}
              <div data-model-field="display_name" className={fieldWrapCls('display_name')}>
                <label className="block text-xs font-semibold text-slate-300">
                  显示名称 <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="如 My Model V1"
                  value={form.display_name}
                  onChange={(e) => updateForm('display_name', e.target.value)}
                  className={inputCls}
                />
              </div>

              {/* 模型图标（位于“描述”上方） */}
              <div data-model-field="logo" className={`md:col-span-2 ${fieldWrapCls('logo')}`}>
                <label className="block text-xs font-semibold text-slate-300">模型图标</label>
                <div className="flex flex-wrap items-center gap-4 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700/80 flex items-center justify-center overflow-hidden shrink-0">
                    {form.logo ? (
                      <img
                        src={form.logo}
                        alt="模型图标预览"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="w-6 h-6 text-slate-600" />
                    )}
                  </div>

                  <div className="space-y-2 flex-1 min-w-[200px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={iconInputRef}
                        type="file"
                        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
                        onChange={handleIconFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => iconInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{form.logo ? '更换图标' : '上传图标'}</span>
                      </button>
                      {form.logo && (
                        <button
                          type="button"
                          onClick={() => {
                            updateForm('logo', '');
                            setIconError(null);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-rose-950/70 border border-slate-800 hover:border-rose-800 text-slate-400 hover:text-rose-300 text-xs font-medium transition cursor-pointer"
                        >
                          移除
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      推荐正方形，80×80 以上；支持 .png、.jpg、.jpeg、.svg 格式，文件大小 ≤ 2MB
                    </p>
                    {iconError && <p className="text-[11px] text-rose-400">{iconError}</p>}
                  </div>
                </div>
              </div>

              {/* 描述 */}
              <div
                data-model-field="description"
                className={`md:col-span-2 ${fieldWrapCls('description')}`}
              >
                <label className="block text-xs font-semibold text-slate-300">描述</label>
                <textarea
                  rows={2}
                  placeholder="简要说明模型能力和适用场景"
                  value={form.description}
                  onChange={(e) => updateForm('description', e.target.value)}
                  className={`${inputCls} resize-y`}
                />
              </div>

              {/* 供应商（选择自定义时展开自定义输入框） */}
              <div data-model-field="provider" className={fieldWrapCls('provider')}>
                <label className="block text-xs font-semibold text-slate-300">
                  供应商 <span className="text-rose-400">*</span>
                </label>
                <select
                  value={form.provider}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    updateForm('provider', nextVal);
                    if (nextVal !== 'custom') {
                      updateForm('custom_provider', '');
                    }
                  }}
                  className={inputCls}
                >
                  {PROVIDER_OPTIONS.map((opt) => (
                    <option key={opt.value || 'empty'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {form.provider === 'custom' && (
                  <div
                    data-model-field="custom_provider"
                    className={`pt-1.5 ${
                      highlightedField === 'custom_provider'
                        ? 'rounded-xl p-1 -m-1 bg-amber-500/15 ring-1 ring-amber-500/40'
                        : ''
                    }`}
                  >
                    <input
                      type="text"
                      placeholder="请输入自定义供应商名称，如：智谱AI"
                      value={form.custom_provider}
                      onChange={(e) => updateForm('custom_provider', e.target.value)}
                      className={inputCls}
                    />
                  </div>
                )}
              </div>

              {/* API Endpoint */}
              <div data-model-field="endpoint" className={fieldWrapCls('endpoint')}>
                <label className="block text-xs font-semibold text-slate-300">
                  API Endpoint <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="https://api.example.com/v1"
                  value={form.endpoint}
                  onChange={(e) => updateForm('endpoint', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>

              {/* 模型类型 */}
              <div data-model-field="model_type" className={fieldWrapCls('model_type')}>
                <label className="block text-xs font-semibold text-slate-300">
                  模型类型 <span className="text-rose-400">*</span>
                </label>
                <select
                  value={form.model_type}
                  onChange={(e) =>
                    updateForm('model_type', e.target.value as ModelCategoryType)
                  }
                  className={inputCls}
                >
                  {MODEL_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 上下文窗口（数值输入框 + 单位下拉框，默认 K tokens） */}
              <div data-model-field="context_window" className={fieldWrapCls('context_window')}>
                <label className="block text-xs font-semibold text-slate-300">上下文窗口</label>
                <div
                  className={`flex items-stretch rounded-xl border bg-slate-950 overflow-hidden transition focus-within:border-indigo-500 ${
                    contextTokensError ? 'border-rose-500/80' : 'border-slate-800'
                  }`}
                >
                  <input
                    type="number"
                    min={0}
                    step="any"
                    placeholder={ctxUnit === 'K' ? '如 128' : ctxUnit === 'M' ? '如 1' : '如 128000'}
                    value={ctxInputVal}
                    onChange={(e) => {
                      const nextRaw = e.target.value;
                      setCtxInputVal(nextRaw);
                      updateForm('context_window', parseTokenInput(nextRaw, ctxUnit));
                    }}
                    className="flex-1 min-w-0 bg-transparent px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-600 outline-none"
                  />
                  <select
                    aria-label="上下文窗口单位"
                    value={ctxUnit}
                    onChange={(e) => {
                      const nextUnit = e.target.value as TokenUnit;
                      const converted = convertTokenInputUnit(ctxInputVal, ctxUnit, nextUnit);
                      setCtxUnit(nextUnit);
                      setCtxInputVal(converted.displayValue);
                      updateForm('context_window', converted.tokens);
                    }}
                    className="shrink-0 bg-slate-900/90 border-l border-slate-800 px-2.5 py-2 text-xs font-mono text-slate-300 focus:outline-none cursor-pointer hover:bg-slate-800/80 transition"
                  >
                    {TOKEN_UNIT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                {contextTokensError ? (
                  <p className="text-[11px] text-rose-400">{contextTokensError}</p>
                ) : form.context_window != null &&
                  Number.isInteger(form.context_window) &&
                  form.context_window > 0 ? (
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                    当前：{form.context_window.toLocaleString('en-US')} tokens
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500">支持 tokens / K / M 切换，保存时统一换算为整数 tokens</p>
                )}
              </div>

              {/* 最大输出长度（数值输入框 + 单位下拉框，默认 tokens） */}
              <div
                data-model-field="max_output_tokens"
                className={fieldWrapCls('max_output_tokens')}
              >
                <label className="block text-xs font-semibold text-slate-300">最大输出长度</label>
                <div
                  className={`flex items-stretch rounded-xl border bg-slate-950 overflow-hidden transition focus-within:border-indigo-500 ${
                    maxOutputTokensError ? 'border-rose-500/80' : 'border-slate-800'
                  }`}
                >
                  <input
                    type="number"
                    min={0}
                    step="any"
                    placeholder={
                      maxOutUnit === 'K' ? '如 4' : maxOutUnit === 'M' ? '如 1' : '如 8192'
                    }
                    value={maxOutInputVal}
                    onChange={(e) => {
                      const nextRaw = e.target.value;
                      setMaxOutInputVal(nextRaw);
                      updateForm('max_output_tokens', parseTokenInput(nextRaw, maxOutUnit));
                    }}
                    className="flex-1 min-w-0 bg-transparent px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-600 outline-none"
                  />
                  <select
                    aria-label="最大输出长度单位"
                    value={maxOutUnit}
                    onChange={(e) => {
                      const nextUnit = e.target.value as TokenUnit;
                      const converted = convertTokenInputUnit(maxOutInputVal, maxOutUnit, nextUnit);
                      setMaxOutUnit(nextUnit);
                      setMaxOutInputVal(converted.displayValue);
                      updateForm('max_output_tokens', converted.tokens);
                    }}
                    className="shrink-0 bg-slate-900/90 border-l border-slate-800 px-2.5 py-2 text-xs font-mono text-slate-300 focus:outline-none cursor-pointer hover:bg-slate-800/80 transition"
                  >
                    {TOKEN_UNIT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                {maxOutputTokensError ? (
                  <p className="text-[11px] text-rose-400">{maxOutputTokensError}</p>
                ) : form.max_output_tokens != null &&
                  Number.isInteger(form.max_output_tokens) &&
                  form.max_output_tokens > 0 ? (
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                    当前：{form.max_output_tokens.toLocaleString('en-US')} tokens
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500">不得超过上下文窗口，保存时统一换算为整数 tokens</p>
                )}
              </div>

              {/* 排序权重 */}
              <div data-model-field="sort_weight" className={fieldWrapCls('sort_weight')}>
                <label className="block text-xs font-semibold text-slate-300">排序权重</label>
                <input
                  type="number"
                  value={form.sort_weight}
                  onChange={(e) =>
                    updateForm('sort_weight', e.target.value === '' ? 0 : Number(e.target.value))
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>

              {/* 能力声明 */}
              <div
                data-model-field="capabilities"
                className={`md:col-span-2 ${fieldWrapCls('capabilities')}`}
              >
                <label className="block text-xs font-semibold text-slate-300">能力声明</label>
                <div className="flex flex-wrap gap-x-5 gap-y-2.5 pt-1">
                  {CAPABILITY_OPTIONS.map((cap) => {
                    const checked = form.capabilities.includes(cap.value);
                    return (
                      <label
                        key={cap.value}
                        className="inline-flex items-center gap-2 text-xs text-slate-300 hover:text-white cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCapability(cap.value)}
                          className="accent-indigo-500 rounded"
                        />
                        <span>{cap.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 输入模态 */}
              <div
                data-model-field="input_modalities"
                className={fieldWrapCls('input_modalities')}
              >
                <label className="block text-xs font-semibold text-slate-300">
                  输入模态 <span className="text-rose-400">*</span>
                </label>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {INPUT_MODALITY_OPTIONS.map((opt) => {
                    const active = form.input_modalities.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleModality('input_modalities', opt.value)}
                        className={`px-3 py-1 rounded-full text-xs border transition cursor-pointer ${
                          active
                            ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300 font-semibold'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 输出模态 */}
              <div
                data-model-field="output_modalities"
                className={fieldWrapCls('output_modalities')}
              >
                <label className="block text-xs font-semibold text-slate-300">
                  输出模态 <span className="text-rose-400">*</span>
                </label>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {OUTPUT_MODALITY_OPTIONS.map((opt) => {
                    const active = form.output_modalities.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleModality('output_modalities', opt.value)}
                        className={`px-3 py-1 rounded-full text-xs border transition cursor-pointer ${
                          active
                            ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300 font-semibold'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 可见性（公开 / 隐藏 单选） */}
              <div data-model-field="visibility" className={fieldWrapCls('visibility')}>
                <label className="block text-xs font-semibold text-slate-300">可见性</label>
                <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                  {VISIBILITY_OPTIONS.map((opt) => {
                    const active = form.visibility === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-indigo-500/15 border-indigo-500 text-indigo-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        <input
                          type="radio"
                          name="model-visibility"
                          value={opt.value}
                          checked={active}
                          onChange={() => updateForm('visibility', opt.value)}
                          className="accent-indigo-500"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold">{opt.label}</div>
                          <div className="text-[10px] text-slate-500 truncate">{opt.desc}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 标签（逐条增删标签形式） */}
              <div data-model-field="tags" className={fieldWrapCls('tags')}>
                <label className="block text-xs font-semibold text-slate-300">标签</label>
                <div className="min-h-[42px] p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center gap-2">
                  {form.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-200 text-xs font-medium"
                    >
                      <Tag className="w-3 h-3 text-indigo-400" />
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="p-0.5 rounded hover:bg-indigo-500/30 text-indigo-300 hover:text-white transition cursor-pointer"
                        title={`删除标签 ${tag}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}

                  {isAddingTag ? (
                    <div className="inline-flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={newTagInput}
                        onChange={(e) => setNewTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleConfirmAddTag();
                          } else if (e.key === 'Escape') {
                            setIsAddingTag(false);
                            setNewTagInput('');
                          }
                        }}
                        placeholder="输入标签名"
                        className="w-28 bg-slate-900 border border-indigo-500 rounded-lg px-2 py-1 text-xs text-slate-100 placeholder:text-slate-600 outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleConfirmAddTag}
                        className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold transition cursor-pointer"
                      >
                        确定
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingTag(false);
                          setNewTagInput('');
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsAddingTag(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-slate-700 hover:border-indigo-500 text-slate-400 hover:text-indigo-300 text-xs font-medium transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>添加标签</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: 计价单元 */}
          <section
            id="section-pricing"
            className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 scroll-mt-20"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white">计价单元</h2>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-mono text-slate-300">
                  {pricingUnits.length}
                </span>
                <span className="text-[11px] text-slate-500">默认采用含缓存定价策略</span>
              </div>

              <button
                type="button"
                onClick={() => openDrawer(null)}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>添加计价单元</span>
              </button>
            </div>

            {pricingUnits.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-xl border border-dashed border-slate-800 bg-slate-950/40 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-slate-800/80 border border-slate-700 text-indigo-400 flex items-center justify-center mx-auto">
                  <Package className="w-5 h-5" />
                </div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  尚未添加计价单元。每个可计费维度需要至少一条计价单元，否则模型无法计费。
                </p>
                <div className="flex items-center justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => openDrawer(null)}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>添加计价单元</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-[11px] font-semibold">
                      <th className="py-2.5 px-1.5 w-7" />
                      <th className="py-2.5 px-2 whitespace-nowrap">启用</th>
                      <th className="py-2.5 px-2 whitespace-nowrap">方向</th>
                      <th className="py-2.5 px-2 whitespace-nowrap">模态</th>
                      <th className="py-2.5 px-2 whitespace-nowrap">单位</th>
                      <th className="py-2.5 px-2">价格摘要（含缓存定价）</th>
                      <th className="py-2.5 px-2 whitespace-nowrap">状态</th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {pricingUnits.map((u, idx) => {
                      const errs = validatePricingUnit(u).errors;
                      const previewStr = renderUnitPreview(u);
                      const isDragging = dragIndex === idx;
                      const isDragOver = dragOverIndex === idx && dragIndex !== idx;

                      return (
                        <tr
                          key={u.id}
                          draggable
                          onDragStart={() => setDragIndex(idx)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragOverIndex(idx);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleDropRow(idx);
                          }}
                          onDragEnd={() => {
                            setDragIndex(null);
                            setDragOverIndex(null);
                          }}
                          onClick={() => openDrawer(idx)}
                          className={`group cursor-pointer transition-colors ${
                            !u.enabled ? 'opacity-55' : ''
                          } ${isDragging ? 'opacity-40' : ''} ${
                            isDragOver
                              ? 'bg-indigo-500/15 ring-1 ring-inset ring-indigo-500/60'
                              : 'hover:bg-slate-800/45'
                          }`}
                        >
                          {/* Drag Handle */}
                          <td
                            className={`py-3 px-1.5 align-middle ${
                              errs.length > 0 ? 'border-l-2 border-rose-500' : ''
                            }`}
                          >
                            <GripVertical
                              className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400 cursor-grab"
                              aria-label="拖动排序"
                            />
                          </td>

                          {/* Enable Switch */}
                          <td
                            className="py-3 px-2 align-middle"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              role="switch"
                              aria-checked={u.enabled}
                              onClick={() => {
                                setPricingUnits((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, enabled: !item.enabled } : item
                                  )
                                );
                                setDirty(true);
                              }}
                              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                u.enabled ? 'bg-indigo-600' : 'bg-slate-700'
                              }`}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                  u.enabled ? 'translate-x-4.5' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </td>

                          {/* Direction */}
                          <td className="py-3 px-2 align-middle whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${getDirectionBadgeStyle(
                                u.direction
                              )}`}
                            >
                              {DIRECTION_LABELS[u.direction]}
                            </span>
                          </td>

                          {/* Modality */}
                          <td className="py-3 px-2 align-middle whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 border border-slate-700 text-slate-300">
                              {u.direction !== 'request' ? MODALITY_LABELS[u.modality] : '—'}
                            </span>
                          </td>

                          {/* Unit */}
                          <td className="py-3 px-2 align-middle whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-500/15 border border-purple-500/30 text-purple-300">
                              {UNIT_LABELS[u.unit]}
                            </span>
                          </td>

                          {/* Price Summary */}
                          <td className="py-3 px-2 align-middle max-w-[320px]">
                            <div
                              className="truncate text-slate-300 font-mono text-[11px]"
                              title={previewStr}
                            >
                              {previewStr}
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-3 px-2 align-middle whitespace-nowrap">
                            {errs.length > 0 ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] text-rose-400 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                校验错误
                              </span>
                            ) : u.enabled ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                有效
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                                已禁用
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td
                            className="py-3 px-2 align-middle text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openDrawer(idx)}
                                title="编辑"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleCopyUnit(idx, e)}
                                title="复制"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleDeleteUnit(idx, e)}
                                title="删除"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/60 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Card 3: 文档说明（模型介绍 + API文档 Markdown 编辑器） */}
          <section
            id="section-docs"
            className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5 scroll-mt-20"
          >
            <div className="pb-3 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white">文档说明</h2>
              <p className="text-[11px] text-slate-500 mt-1">
                下方 Markdown 内容将直接同步展示在前台模型广场详情页的「模型介绍」与「API文档」标签页中。
              </p>
            </div>

            <div className="space-y-5">
              <MarkdownEditorField
                label="模型介绍"
                hint="对应前台模型详情「模型介绍」Tab"
                value={form.intro_doc_content}
                placeholder={'## 模型概述\n\n介绍该模型的核心技术架构、优势能力、典型应用场景与性能表现...'}
                onChange={(val) => updateForm('intro_doc_content', val)}
              />

              <MarkdownEditorField
                label="API 文档"
                hint="对应前台模型详情「API文档」Tab"
                value={form.api_doc_content}
                placeholder={
                  '## 快速调用指南\n\n说明请求方式、核心参数、返回字段结构及鉴权说明...'
                }
                onChange={(val) => updateForm('api_doc_content', val)}
              />
            </div>
          </section>

          {/* Bottom Bar */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleRequestCancel}
              className="px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
            >
              取消
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="px-6 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition cursor-pointer"
            >
              {isEdit ? '保存修改' : '保存并启用'}
            </button>
          </div>
        </div>
      </div>

      {/* Undo Floating Bar */}
      {undoDelete && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[140] px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl flex items-center gap-3 text-xs text-slate-100">
          <span>已删除计价单元</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>撤销</span>
          </button>
        </div>
      )}

      {/* Pricing Unit Slide-Over Drawer */}
      <ModelPricingDrawer
        open={drawerOpen}
        isEdit={drawerIndex !== null}
        modelSubtitle={form.display_name || form.model_id || '未命名模型'}
        unit={drawerUnit}
        onChange={setDrawerUnit}
        onClose={closeDrawer}
        onSave={handleSaveDrawer}
      />

      {/* Generic Confirm Dialog */}
      <AdminConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        body={confirmState.body}
        confirmLabel={confirmState.confirmLabel}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
        onConfirm={confirmState.onConfirm}
      />
    </div>
  );
};
