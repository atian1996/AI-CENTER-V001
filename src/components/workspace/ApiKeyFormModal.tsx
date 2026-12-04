import React, { useEffect, useState } from 'react';
import { ApiKeyItem } from '../../types';
import { X } from 'lucide-react';

const MAX_TOTAL_KEYS = 1000;

export const getUtf8ByteLength = (str: string): number => {
  let bytes = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code <= 0x7f) bytes += 1;
    else if (code <= 0x7ff) bytes += 2;
    else bytes += 3;
  }
  return bytes;
};

const pad2 = (n: number) => String(n).padStart(2, '0');

export const formatDateTimeFull = (d: Date): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(
    d.getHours()
  )}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;

const generateRandomSuffix = (len: number): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
};

export const generateApiKeySecret = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let body = '';
  for (let i = 0; i < 32; i++) {
    body += chars[Math.floor(Math.random() * chars.length)];
  }
  return `sk-${body}`;
};

interface ApiKeyFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialKey: ApiKeyItem | null;
  existingCount: number;
  onClose: () => void;
  onSaveCreate: (newKeys: ApiKeyItem[]) => void;
  onSaveEdit: (updatedKey: ApiKeyItem) => void;
}

export const ApiKeyFormModal: React.FC<ApiKeyFormModalProps> = ({
  open,
  mode,
  initialKey,
  existingCount,
  onClose,
  onSaveCreate,
  onSaveEdit
}) => {
  const [name, setName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (mode === 'edit' && initialKey) {
      setName(initialKey.name);
    } else {
      setName('');
    }
  }, [open, mode, initialKey]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('请输入 API 密钥名称');
      return;
    }
    if (getUtf8ByteLength(trimmedName) > 50) {
      setFormError('密钥名称过长（最长 50 个英文字符或约 16 个汉字）');
      return;
    }

    if (mode === 'edit' && initialKey) {
      onSaveEdit({
        ...initialKey,
        name: trimmedName
      });
      return;
    }

    if (existingCount + 1 > MAX_TOTAL_KEYS) {
      setFormError(`已达到最大密钥数量限制 (${MAX_TOTAL_KEYS})`);
      return;
    }

    const nowStr = formatDateTimeFull(new Date());
    const created: ApiKeyItem = {
      id: `key_${Date.now()}_${generateRandomSuffix(4)}`,
      name: trimmedName,
      keySecret: generateApiKeySecret(),
      status: 'enabled',
      unlimitedQuota: true,
      remainQuota: 0,
      usedQuota: 0,
      group: '',
      models: [],
      ipAllowlist: [],
      allowQueryUserQuota: true,
      createdAt: nowStr,
      lastUsedAt: nowStr,
      expiredAt: null
    };

    onSaveCreate([created]);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] bg-white rounded-md border border-[#EAEAEA] shadow-xl flex flex-col overflow-hidden text-[#1A1A1A]"
        noValidate
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#1A1A1A] leading-snug">
              {mode === 'create' ? '创建 API 密钥' : '编辑 API 密钥'}
            </h3>
            <p className="text-xs text-[#666666] mt-1">
              {mode === 'create'
                ? '为新的 API 密钥设置一个便于识别的名称。'
                : '修改该 API 密钥的显示名称。'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭窗口"
            className="p-1.5 -mr-1.5 rounded-md text-[#666666] hover:text-[#1A1A1A] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="px-6 py-5 space-y-4">
          {formError && (
            <div className="px-3.5 py-2.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium">
              {formError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#333333]">
              名称 <span className="text-[#991B1B]">*</span>
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="请输入名称，如：开发调试密钥"
              className="w-full h-9 px-3 rounded-md bg-white border border-[#E0E0E0] text-xs text-[#1A1A1A] placeholder:text-[#999999] outline-none focus:border-[#1A1A1A] transition"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#EAEAEA] bg-[#FAFAFA] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-md bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-[#555555] text-xs font-medium transition-colors cursor-pointer"
          >
            取消
          </button>
          <button
            type="submit"
            className="h-8 px-4 rounded-md bg-[#1A1A1A] hover:bg-[#333333] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {mode === 'create' ? '确认创建' : '保存更改'}
          </button>
        </div>
      </form>
    </div>
  );
};
