import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../../context/AppContext';
import {
  CertificationItem,
  TrainingClassAdminStatus,
  TrainingClassItem,
  TrainingClassMode
} from '../../../types';
import { CHINA_REGIONS } from '../../../data/chinaRegions';
import { MarkdownEditor } from '../../common/MarkdownEditor';
import {
  formatClassPrice,
  formatDateTimeSeconds,
  formatDateToDayDot,
  fromDateTimeLocalInputValue,
  getAdminClassStatus,
  maskPhoneNumber,
  parseClassDateTimeMs,
  toDateTimeLocalInputValue
} from '../../../utils/trainingClassUtils';
import {
  Plus,
  Trash2,
  Search,
  Edit3,
  Users,
  Ban,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  GripVertical,
  X,
  Eye,
  EyeOff,
  Download,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Save,
  BookOpen,
  Check
} from 'lucide-react';

type AdminSubView = 'list' | 'form' | 'enrollments';

interface ClassFormDraft {
  id: string | null;
  name: string;
  mode: TrainingClassMode;
  province: string;
  city: string;
  capacity: string;
  price: string;
  feeDescription: string;
  registrationStart: string; // datetime-local value "YYYY-MM-DDTHH:mm:ss"
  registrationEnd: string;
  trainingStart: string;
  trainingEnd: string;
  courseIds: string[];
  examContentMarkdown: string;
  registrationInfoMarkdown: string;
  otherInfoMarkdown: string;
}

interface FormErrors {
  name?: string;
  location?: string;
  capacity?: string;
  price?: string;
  feeDescription?: string;
  registrationTime?: string;
  trainingTime?: string;
}

const LIST_PAGE_SIZE = 10;
const COURSE_MODAL_PAGE_SIZE = 10;
const ENROLLMENT_PAGE_SIZE = 10;

const createEmptyDraft = (): ClassFormDraft => {
  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;
  const regStart = formatDateTimeSeconds(new Date(now + 1 * DAY)).slice(0, 10) + 'T09:00:00';
  const regEnd = formatDateTimeSeconds(new Date(now + 15 * DAY)).slice(0, 10) + 'T23:59:59';
  const trainStart = formatDateTimeSeconds(new Date(now + 20 * DAY)).slice(0, 10) + 'T09:00:00';
  const trainEnd = formatDateTimeSeconds(new Date(now + 30 * DAY)).slice(0, 10) + 'T18:00:00';

  return {
    id: null,
    name: '',
    mode: '线上',
    province: '',
    city: '',
    capacity: '30',
    price: '2999.00',
    feeDescription: '',
    registrationStart: regStart,
    registrationEnd: regEnd,
    trainingStart: trainStart,
    trainingEnd: trainEnd,
    courseIds: [],
    examContentMarkdown: '',
    registrationInfoMarkdown: '',
    otherInfoMarkdown: ''
  };
};

const buildDraftFromClass = (cls: TrainingClassItem): ClassFormDraft => ({
  id: cls.id,
  name: cls.name,
  mode: cls.mode,
  province: cls.province || '',
  city: cls.city || '',
  capacity: String(cls.capacity),
  price: Number.isFinite(cls.price) ? cls.price.toFixed(2) : '0.00',
  feeDescription: cls.feeDescription || '',
  registrationStart: toDateTimeLocalInputValue(cls.registrationStart),
  registrationEnd: toDateTimeLocalInputValue(cls.registrationEnd),
  trainingStart: toDateTimeLocalInputValue(cls.trainingStart),
  trainingEnd: toDateTimeLocalInputValue(cls.trainingEnd),
  courseIds: [...cls.courseIds],
  examContentMarkdown: cls.examContentMarkdown || '',
  registrationInfoMarkdown: cls.registrationInfoMarkdown || '',
  otherInfoMarkdown: cls.otherInfoMarkdown || ''
});

const STATUS_BADGE_MAP: Record<TrainingClassAdminStatus, string> = {
  未开始: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  报名中: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  已停止: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  已结束: 'bg-slate-800 text-slate-400 border-slate-700'
};

const IDENTITY_BADGE_MAP: Record<string, string> = {
  学生: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  企业员工: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  高校教师: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  个人开发者: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  其他: 'bg-slate-800 text-slate-300 border-slate-700'
};

export const TrainingClassAdminView: React.FC = () => {
  const {
    trainingClasses,
    setTrainingClasses,
    trainingCourses,
    trainingSystems,
    trainingClassEnrollments,
    stopTrainingClassRegistration,
    softDeleteTrainingClasses,
    requestConfirm,
    showToast
  } = useApp();

  // 三级视图切换：一级列表 / 新增编辑表单 / 查看报名二级页
  const [subView, setSubView] = useState<AdminSubView>('list');

  // 页面一：列表筛选、勾选与分页
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'全部状态' | TrainingClassAdminStatus>('全部状态');
  const [modeFilter, setModeFilter] = useState<'全部方式' | TrainingClassMode>('全部方式');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [listPage, setListPage] = useState(1);

  // 页面二：新增/编辑表单状态
  const [draft, setDraft] = useState<ClassFormDraft>(createEmptyDraft);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // 关联课程选择弹窗状态
  const [coursePickerOpen, setCoursePickerOpen] = useState(false);
  const [courseSearch, setCourseSearch] = useState('');
  const [courseSystemFilter, setCourseSystemFilter] = useState<string>('all');
  const [coursePickerPage, setCoursePickerPage] = useState(1);
  const [tempSelectedCourseIds, setTempSelectedCourseIds] = useState<string[]>([]);

  // 页面三：查看报名状态
  const [viewingClassId, setViewingClassId] = useState<string | null>(null);
  const [revealedPhoneIds, setRevealedPhoneIds] = useState<Record<string, boolean>>({});
  const [enrollmentPage, setEnrollmentPage] = useState(1);

  // 过滤逻辑删除的班次
  const activeClasses = useMemo(
    () => trainingClasses.filter((cls) => !cls.isDeleted),
    [trainingClasses]
  );

  // 列表筛选
  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeClasses.filter((cls) => {
      if (q && !cls.name.toLowerCase().includes(q)) return false;
      if (modeFilter !== '全部方式' && cls.mode !== modeFilter) return false;
      if (statusFilter !== '全部状态' && getAdminClassStatus(cls) !== statusFilter) return false;
      return true;
    });
  }, [activeClasses, searchQuery, modeFilter, statusFilter]);

  const totalListPages = Math.max(1, Math.ceil(filteredClasses.length / LIST_PAGE_SIZE));
  const safeListPage = Math.min(listPage, totalListPages);
  const paginatedClasses = useMemo(() => {
    const start = (safeListPage - 1) * LIST_PAGE_SIZE;
    return filteredClasses.slice(start, start + LIST_PAGE_SIZE);
  }, [filteredClasses, safeListPage]);

  const pageIds = paginatedClasses.map((c) => c.id);
  const isAllPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllPage = () => {
    if (isAllPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // 批量删除确认弹窗
  const handleBatchDelete = () => {
    if (selectedIds.length === 0) return;
    requestConfirm({
      title: '删除班次确认',
      message: `确认删除选中的 ${selectedIds.length} 个班次？删除后，该班次下的所有用户报名数据将同步清空且不可恢复。`,
      confirmText: '确认删除',
      cancelText: '取消',
      variant: 'danger',
      onConfirm: () => {
        softDeleteTrainingClasses(selectedIds);
        setSelectedIds([]);
      }
    });
  };

  // 强制停止报名确认弹窗
  const handleStopRegistration = (cls: TrainingClassItem) => {
    const liveStatus = getAdminClassStatus(cls);
    if (liveStatus !== '报名中') return;
    requestConfirm({
      title: '停止报名确认',
      message: '确认强制停止该班次的报名？停止后，前台将立即关闭报名入口，且无法撤销。',
      confirmText: '确认停止',
      cancelText: '取消',
      variant: 'warning',
      onConfirm: () => {
        stopTrainingClassRegistration(cls.id);
      }
    });
  };

  // 进入新增表单
  const openCreateForm = () => {
    setDraft(createEmptyDraft());
    setFormErrors({});
    setSubView('form');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  // 进入编辑表单
  const openEditForm = (cls: TrainingClassItem) => {
    setDraft(buildDraftFromClass(cls));
    setFormErrors({});
    setSubView('form');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  // 进入查看报名二级页
  const openEnrollmentsView = (cls: TrainingClassItem) => {
    setViewingClassId(cls.id);
    setRevealedPhoneIds({});
    setEnrollmentPage(1);
    setSubView('enrollments');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  // 省-市级联城市列表
  const availableCities = useMemo(() => {
    const region = CHINA_REGIONS.find((r) => r.province === draft.province);
    return region ? region.cities : [];
  }, [draft.province]);

  // 表单校验（严格落实全部字段规则）
  const validateDraft = (data: ClassFormDraft): FormErrors => {
    const errors: FormErrors = {};

    const trimmedName = data.name.trim();
    if (!trimmedName) {
      errors.name = '请输入班次名称（必填）';
    } else if (trimmedName.length > 50) {
      errors.name = '班次名称不可超过 50 个字符';
    }

    if (!data.province || !data.city) {
      errors.location = '请选择培训地点（省 - 市）';
    }

    const capStr = data.capacity.trim();
    if (!capStr) {
      errors.capacity = '请填写总名额限制（必填）';
    } else if (!/^[1-9]\d*$/.test(capStr)) {
      errors.capacity = '总名额必须为大于 0 的正整数（最小值为 1，禁止填 0 或小数）';
    }

    const priceStr = data.price.trim();
    const priceNum = Number(priceStr);
    if (!priceStr || !Number.isFinite(priceNum) || priceNum < 0) {
      errors.price = '培训费用必须为大于或等于 0 的数字（支持免费班填 0）';
    } else if (!/^\d+(\.\d{1,2})?$/.test(priceStr)) {
      errors.price = '培训费用最多保留两位小数';
    }

    if (data.feeDescription.length > 80) {
      errors.feeDescription = '费用说明不可超过 80 个字符';
    }

    const regStartStr = fromDateTimeLocalInputValue(data.registrationStart);
    const regEndStr = fromDateTimeLocalInputValue(data.registrationEnd);
    const trainStartStr = fromDateTimeLocalInputValue(data.trainingStart);
    const trainEndStr = fromDateTimeLocalInputValue(data.trainingEnd);

    const regStartMs = parseClassDateTimeMs(regStartStr);
    const regEndMs = parseClassDateTimeMs(regEndStr);
    const trainStartMs = parseClassDateTimeMs(trainStartStr);
    const trainEndMs = parseClassDateTimeMs(trainEndStr);

    if (!regStartStr || !regEndStr || !Number.isFinite(regStartMs) || !Number.isFinite(regEndMs)) {
      errors.registrationTime = '请完整选择报名开始与截止时间（精确到秒）';
    } else if (regEndMs <= regStartMs) {
      errors.registrationTime = '报名截止时间必须晚于报名开始时间';
    }

    if (
      !trainStartStr ||
      !trainEndStr ||
      !Number.isFinite(trainStartMs) ||
      !Number.isFinite(trainEndMs)
    ) {
      errors.trainingTime = '请完整选择培训开始与结束时间（精确到秒）';
    } else if (Number.isFinite(regEndMs) && trainStartMs <= regEndMs) {
      errors.trainingTime = '培训开始时间必须晚于报名截止时间';
    } else if (trainEndMs <= trainStartMs) {
      errors.trainingTime = '培训结束时间必须晚于培训开始时间';
    }

    return errors;
  };

  // 保存并发布表单
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateDraft(draft);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      showToast('表单存在校验错误，请修正红字提示后重新提交。');
      return;
    }

    const capacityNum = parseInt(draft.capacity.trim(), 10);
    const priceNum = Number(Number(draft.price.trim()).toFixed(2));
    const regStart = fromDateTimeLocalInputValue(draft.registrationStart);
    const regEnd = fromDateTimeLocalInputValue(draft.registrationEnd);
    const trainStart = fromDateTimeLocalInputValue(draft.trainingStart);
    const trainEnd = fromDateTimeLocalInputValue(draft.trainingEnd);

    if (draft.id) {
      const existing = trainingClasses.find((c) => c.id === draft.id);
      if (existing && capacityNum < existing.enrolled) {
        setFormErrors({
          capacity: `总名额不可小于当前已报名人数（${existing.enrolled} 人）`
        });
        showToast('总名额不可小于当前已报名人数。');
        return;
      }

      setTrainingClasses((prev) =>
        prev.map((cls) => {
          if (cls.id !== draft.id) return cls;
          const updated: TrainingClassItem = {
            ...cls,
            name: draft.name.trim(),
            mode: draft.mode,
            province: draft.province,
            city: draft.city,
            venueDetail:
              draft.mode === '线下'
                ? `${draft.city}线下实训中心`
                : `${draft.city} · 全程线上同步直播授课`,
            capacity: capacityNum,
            price: priceNum,
            priceDisplay: formatClassPrice(priceNum),
            feeDescription: draft.feeDescription.trim(),
            registrationStart: regStart,
            registrationEnd: regEnd,
            trainingStart: trainStart,
            trainingEnd: trainEnd,
            courseIds: [...draft.courseIds],
            examContentMarkdown: draft.examContentMarkdown,
            registrationInfoMarkdown: draft.registrationInfoMarkdown,
            otherInfoMarkdown: draft.otherInfoMarkdown
          };
          return {
            ...updated,
            registrationStatus: getAdminClassStatus(updated)
          };
        })
      );
      showToast('班次配置已更新并同步至前台。');
    } else {
      const newClassBase: TrainingClassItem = {
        id: `cls-${Date.now()}`,
        name: draft.name.trim(),
        mode: draft.mode,
        province: draft.province,
        city: draft.city,
        venueDetail:
          draft.mode === '线下'
            ? `${draft.city}线下实训中心`
            : `${draft.city} · 全程线上同步直播授课`,
        registrationStart: regStart,
        registrationEnd: regEnd,
        trainingStart: trainStart,
        trainingEnd: trainEnd,
        registrationStatus: '未开始',
        isForceStopped: false,
        isDeleted: false,
        capacity: capacityNum,
        enrolled: 0,
        price: priceNum,
        priceDisplay: formatClassPrice(priceNum),
        feeDescription: draft.feeDescription.trim(),
        courseIds: [...draft.courseIds],
        examContentMarkdown: draft.examContentMarkdown,
        registrationInfoMarkdown: draft.registrationInfoMarkdown,
        otherInfoMarkdown: draft.otherInfoMarkdown,
        status: 'public',
        createdAt: formatDateTimeSeconds(new Date())
      };
      newClassBase.registrationStatus = getAdminClassStatus(newClassBase);

      setTrainingClasses((prev) => [newClassBase, ...prev]);
      showToast('新班次已发布并实时同步至前台培训班次列表。');
    }

    setSubView('list');
    setListPage(1);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  // 已选关联课程对象列表（按当前顺序）
  const courseMap = useMemo(
    () => new Map(trainingCourses.map((c) => [c.id, c])),
    [trainingCourses]
  );

  const selectedCourseItems = useMemo<CertificationItem[]>(
    () =>
      draft.courseIds
        .map((id) => courseMap.get(id))
        .filter((c): c is CertificationItem => Boolean(c)),
    [draft.courseIds, courseMap]
  );

  // 关联课程排序：上移 / 下移 / 拖拽 / 移除
  const moveCourse = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= draft.courseIds.length) return;
    setDraft((prev) => {
      const next = [...prev.courseIds];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return { ...prev, courseIds: next };
    });
  };

  const handleDropCourse = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    setDraft((prev) => {
      const next = [...prev.courseIds];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIndex, 0, moved);
      return { ...prev, courseIds: next };
    });
    setDragIndex(null);
  };

  const removeCourseFromDraft = (courseId: string) => {
    setDraft((prev) => ({
      ...prev,
      courseIds: prev.courseIds.filter((id) => id !== courseId)
    }));
  };

  // 打开关联课程选择模态框
  const openCoursePicker = () => {
    setTempSelectedCourseIds([...draft.courseIds]);
    setCourseSearch('');
    setCourseSystemFilter('all');
    setCoursePickerPage(1);
    setCoursePickerOpen(true);
  };

  const filteredModalCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return trainingCourses.filter((course) => {
      if (courseSystemFilter !== 'all' && course.systemId !== courseSystemFilter) return false;
      if (q && !course.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [trainingCourses, courseSearch, courseSystemFilter]);

  const totalCoursePickerPages = Math.max(
    1,
    Math.ceil(filteredModalCourses.length / COURSE_MODAL_PAGE_SIZE)
  );
  const safeCoursePickerPage = Math.min(coursePickerPage, totalCoursePickerPages);
  const paginatedModalCourses = useMemo(() => {
    const start = (safeCoursePickerPage - 1) * COURSE_MODAL_PAGE_SIZE;
    return filteredModalCourses.slice(start, start + COURSE_MODAL_PAGE_SIZE);
  }, [filteredModalCourses, safeCoursePickerPage]);

  const toggleTempCourse = (courseId: string) => {
    setTempSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const confirmCourseImport = () => {
    setDraft((prev) => ({ ...prev, courseIds: [...tempSelectedCourseIds] }));
    setCoursePickerOpen(false);
    showToast(`已关联 ${tempSelectedCourseIds.length} 门课程。`);
  };

  // 页面三：查看报名数据与导出 Excel(CSV)
  const viewingClass = useMemo(
    () => (viewingClassId ? activeClasses.find((c) => c.id === viewingClassId) || null : null),
    [viewingClassId, activeClasses]
  );

  const classEnrollments = useMemo(
    () =>
      viewingClassId
        ? trainingClassEnrollments.filter((r) => r.classId === viewingClassId)
        : [],
    [viewingClassId, trainingClassEnrollments]
  );

  const totalEnrollmentPages = Math.max(
    1,
    Math.ceil(classEnrollments.length / ENROLLMENT_PAGE_SIZE)
  );
  const safeEnrollmentPage = Math.min(enrollmentPage, totalEnrollmentPages);
  const paginatedEnrollments = useMemo(() => {
    const start = (safeEnrollmentPage - 1) * ENROLLMENT_PAGE_SIZE;
    return classEnrollments.slice(start, start + ENROLLMENT_PAGE_SIZE);
  }, [classEnrollments, safeEnrollmentPage]);

  const handleExportEnrollmentsExcel = () => {
    if (!viewingClass) return;
    const headers = [
      '序号',
      '用户名',
      '真实姓名',
      '手机号',
      '邮箱',
      '个人身份',
      '学校/单位',
      '学历',
      '专业/岗位',
      '报名诉求',
      '报名时间',
      '班次名称'
    ];
    const rows = classEnrollments.map((rec, idx) => [
      String(idx + 1),
      rec.username,
      rec.realName || '-',
      rec.phone,
      rec.email || '-',
      rec.identity || '-',
      rec.organization || '-',
      rec.education || '-',
      rec.majorOrRole || '-',
      rec.goals && rec.goals.length > 0 ? rec.goals.join('，') : '-',
      rec.enrolledAt,
      viewingClass.name
    ]);
    const csvLines = [headers, ...rows]
      .map((cols) =>
        cols
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');

    // 添加 UTF-8 BOM 确保 Excel 直接打开无中文乱码
    const blob = new Blob(['\uFEFF' + csvLines], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${viewingClass.name}-报名名单.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`已导出「${viewingClass.name}」报名数据（共 ${classEnrollments.length} 条）。`);
  };

  // =========================================================================
  // 页面三：查看报名（二级用户列表页）
  // =========================================================================
  if (subView === 'enrollments' && viewingClass) {
    const enrolledCount = Math.max(viewingClass.enrolled, classEnrollments.length);
    const progressPct = Math.min(
      100,
      Math.round((enrolledCount / Math.max(1, viewingClass.capacity)) * 100)
    );

    return (
      <div className="space-y-6 animate-fade-in">
        {/* 顶部面包屑与标题区 */}
        <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <button
                  type="button"
                  onClick={() => setSubView('list')}
                  className="hover:text-indigo-400 transition-colors cursor-pointer inline-flex items-center gap-1 font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>班次管理</span>
                </button>
                <span className="text-slate-600">/</span>
                <span className="text-slate-200 font-semibold">查看报名</span>
              </div>

              <h2 className="text-xl font-black text-white tracking-tight">
                {viewingClass.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleExportEnrollmentsExcel}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>导出报名数据 (Excel)</span>
            </button>
          </div>

          {/* 招生进度条 */}
          <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm">
              <span className="text-slate-400">招生进度：</span>
              <span className="font-bold text-white font-mono">
                已报名 <span className="text-indigo-400">{enrolledCount}</span> 人 / 总名额{' '}
                <span>{viewingClass.capacity}</span> 人
              </span>
              {enrolledCount >= viewingClass.capacity && (
                <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[11px] font-bold">
                  已满员
                </span>
              )}
            </div>

            <div className="w-full sm:w-64 h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className={`h-full transition-all ${
                  enrolledCount >= viewingClass.capacity ? 'bg-rose-500' : 'bg-indigo-500'
                }`}
              />
            </div>
          </div>
        </div>

        {/* 报名用户数据列表 */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-slate-400 font-mono border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4 w-14 whitespace-nowrap">序号</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">用户名</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">真实姓名</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">手机号</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">邮箱</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">个人身份</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">学校/单位</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">学历</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">专业/岗位</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">报名诉求</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">报名时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {paginatedEnrollments.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-14 text-center text-slate-500">
                      <Users className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-50" />
                      <span>该班次暂无用户报名记录</span>
                    </td>
                  </tr>
                ) : (
                  paginatedEnrollments.map((rec, idx) => {
                    const isRevealed = Boolean(revealedPhoneIds[rec.id]);
                    const rowNumber = (safeEnrollmentPage - 1) * ENROLLMENT_PAGE_SIZE + idx + 1;
                    const goalsText =
                      rec.goals && rec.goals.length > 0 ? rec.goals.join('，') : '-';
                    const identityBadgeClass =
                      IDENTITY_BADGE_MAP[rec.identity] || IDENTITY_BADGE_MAP['其他'];

                    return (
                      <tr key={rec.id} className="hover:bg-slate-800/40 transition">
                        <td className="py-4 px-4 font-mono text-slate-500 whitespace-nowrap">
                          {String(rowNumber).padStart(2, '0')}
                        </td>
                        <td className="py-4 px-4 text-slate-300 whitespace-nowrap">
                          {rec.username}
                        </td>
                        <td className="py-4 px-4 font-bold text-white whitespace-nowrap">
                          {rec.realName || '-'}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 font-mono text-slate-200">
                            <span>{isRevealed ? rec.phone : maskPhoneNumber(rec.phone)}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedPhoneIds((prev) => ({
                                  ...prev,
                                  [rec.id]: !prev[rec.id]
                                }))
                              }
                              title={isRevealed ? '隐藏明文手机号' : '点击查看明文手机号'}
                              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-indigo-300 transition cursor-pointer"
                            >
                              {isRevealed ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-4 px-4 font-mono text-slate-300 whitespace-nowrap">
                          {rec.email || '-'}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border ${identityBadgeClass}`}
                          >
                            {rec.identity || '其他'}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div
                            title={rec.organization || '-'}
                            className="max-w-[160px] truncate text-slate-300"
                          >
                            {rec.organization || '-'}
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap text-slate-300">
                          {rec.education || '-'}
                        </td>
                        <td className="py-4 px-4">
                          <div
                            title={rec.majorOrRole || '-'}
                            className="max-w-[150px] truncate text-slate-300"
                          >
                            {rec.majorOrRole || '-'}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div
                            title={goalsText}
                            className="max-w-[190px] truncate text-slate-300"
                          >
                            {goalsText}
                          </div>
                        </td>
                        <td className="py-4 px-4 font-mono text-slate-400 whitespace-nowrap">
                          {rec.enrolledAt}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* 底部标准分页 */}
          <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono">
              共 <strong className="text-slate-200">{classEnrollments.length}</strong> 条报名记录，每页{' '}
              {ENROLLMENT_PAGE_SIZE} 条
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeEnrollmentPage <= 1}
                onClick={() => setEnrollmentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:border-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>上一页</span>
              </button>
              <span className="px-2 font-mono text-slate-200">
                {safeEnrollmentPage} / {totalEnrollmentPages}
              </span>
              <button
                type="button"
                disabled={safeEnrollmentPage >= totalEnrollmentPages}
                onClick={() => setEnrollmentPage((p) => Math.min(totalEnrollmentPages, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:border-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
              >
                <span>下一页</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 页面二：新增 / 编辑班次（表单页）
  // =========================================================================
  if (subView === 'form') {
    return (
      <form onSubmit={handleSaveForm} className="space-y-6 animate-fade-in pb-12" noValidate>
        {/* 顶部面包屑 */}
        <div className="flex items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSubView('list')}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500 text-slate-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>返回列表</span>
            </button>
            <div>
              <h2 className="text-base font-bold text-white">
                {draft.id ? '编辑培训班次' : '新增培训班次'}
              </h2>
              <p className="text-[11px] text-slate-400">
                保存并发布后将按照报名起止时间自动流转状态并实时同步至前台「培训班次」频道
              </p>
            </div>
          </div>
        </div>

        {/* 区块 1：基础信息 */}
        <section className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5">
          <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-3">
            区块 1：基础信息
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 班次名称（必填，50 字以内，右下角字数统计） */}
            <div className="lg:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <span>班次名称</span>
                <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  maxLength={50}
                  value={draft.name}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, name: e.target.value }));
                    if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="请输入班次名称，如：2026年6月大模型应用实战班（限 50 字以内）"
                  className={`w-full px-3.5 py-2.5 pr-16 bg-slate-950 border rounded-xl text-sm text-white placeholder:text-slate-600 outline-none transition ${
                    formErrors.name
                      ? 'border-rose-500 focus:border-rose-400'
                      : 'border-slate-800 focus:border-indigo-500'
                  }`}
                />
                <span className="absolute right-3 bottom-2.5 text-[11px] font-mono text-slate-500">
                  {draft.name.length}/50
                </span>
              </div>
              {formErrors.name && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formErrors.name}</span>
                </p>
              )}
            </div>

            {/* 培训方式（单选：线上 / 线下） */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <span>培训方式</span>
                <span className="text-rose-400">*</span>
              </label>
              <div className="flex items-center gap-3 pt-1">
                {(['线上', '线下'] as TrainingClassMode[]).map((modeOpt) => {
                  const checked = draft.mode === modeOpt;
                  return (
                    <label
                      key={modeOpt}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                        checked
                          ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="training-mode"
                        checked={checked}
                        onChange={() => {
                          setDraft((prev) => ({
                            ...prev,
                            mode: modeOpt
                          }));
                        }}
                        className="accent-indigo-500"
                      />
                      <span>{modeOpt}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* 培训地点：省 - 市级联选择器（线上与线下均需配置） */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <span>培训地点（省 - 市）</span>
                <span className="text-rose-400">*</span>
                <span className="text-[11px] font-normal text-slate-500 ml-1">
                  线上与线下均需配置，前台展示市名（如：杭州市）
                </span>
              </label>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={draft.province}
                    onChange={(e) => {
                      const nextProvince = e.target.value;
                      const region = CHINA_REGIONS.find((r) => r.province === nextProvince);
                      setDraft((prev) => ({
                        ...prev,
                        province: nextProvince,
                        city: region && region.cities.length > 0 ? region.cities[0] : ''
                      }));
                      if (formErrors.location) {
                        setFormErrors((prev) => ({ ...prev, location: undefined }));
                      }
                    }}
                    className={`px-3 py-2.5 bg-slate-950 border rounded-xl text-xs text-slate-200 outline-none ${
                      formErrors.location
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  >
                    <option value="">请选择省份 / 直辖市</option>
                    {CHINA_REGIONS.map((r) => (
                      <option key={r.province} value={r.province}>
                        {r.province}
                      </option>
                    ))}
                  </select>

                  <select
                    value={draft.city}
                    disabled={!draft.province}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, city: e.target.value }));
                      if (formErrors.location) {
                        setFormErrors((prev) => ({ ...prev, location: undefined }));
                      }
                    }}
                    className={`px-3 py-2.5 bg-slate-950 border rounded-xl text-xs text-slate-200 outline-none disabled:opacity-50 ${
                      formErrors.location
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  >
                    <option value="">请选择城市</option>
                    {availableCities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              {formErrors.location && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formErrors.location}</span>
                </p>
              )}
            </div>

            {/* 总名额限制（必填，正整数 >= 1） */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <span>总名额限制（人）</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={draft.capacity}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, capacity: e.target.value }));
                  if (formErrors.capacity) {
                    setFormErrors((prev) => ({ ...prev, capacity: undefined }));
                  }
                }}
                placeholder="必填，大于 0 的正整数（如 30）"
                className={`w-full px-3.5 py-2.5 bg-slate-950 border rounded-xl text-sm text-white font-mono placeholder:text-slate-600 outline-none ${
                  formErrors.capacity
                    ? 'border-rose-500 focus:border-rose-400'
                    : 'border-slate-800 focus:border-indigo-500'
                }`}
              />
              {formErrors.capacity && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formErrors.capacity}</span>
                </p>
              )}
            </div>

            {/* 培训费用（必填，>= 0，前置 ¥，保留两位小数） */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <span>培训费用</span>
                <span className="text-rose-400">*</span>
                <span className="text-[11px] font-normal text-slate-500 ml-1">
                  支持免费班填 0，最多两位小数
                </span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                  ¥
                </span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={draft.price}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, price: e.target.value }));
                    if (formErrors.price) setFormErrors((prev) => ({ ...prev, price: undefined }));
                  }}
                  placeholder="0.00"
                  className={`w-full pl-8 pr-3.5 py-2.5 bg-slate-950 border rounded-xl text-sm text-white font-mono placeholder:text-slate-600 outline-none ${
                    formErrors.price
                      ? 'border-rose-500 focus:border-rose-400'
                      : 'border-slate-800 focus:border-indigo-500'
                  }`}
                />
              </div>
              {formErrors.price && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formErrors.price}</span>
                </p>
              )}
            </div>

            {/* 费用说明（非必填，限 80 字，带字数统计） */}
            <div className="lg:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                费用说明 <span className="text-[11px] font-normal text-slate-500">（选填，限 80 字以内）</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  maxLength={80}
                  value={draft.feeDescription}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, feeDescription: e.target.value }));
                    if (formErrors.feeDescription) {
                      setFormErrors((prev) => ({ ...prev, feeDescription: undefined }));
                    }
                  }}
                  placeholder="如：一次性收费，含云端实验环境、讲义资料与首次认证考核"
                  className="w-full px-3.5 py-2.5 pr-16 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-sm text-white placeholder:text-slate-600 outline-none"
                />
                <span className="absolute right-3 bottom-2.5 text-[11px] font-mono text-slate-500">
                  {draft.feeDescription.length}/80
                </span>
              </div>
              {formErrors.feeDescription && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formErrors.feeDescription}</span>
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 区块 2：时间安排（精确到秒） */}
        <section className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5">
          <div className="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">区块 2：时间安排</h3>
            <span className="text-[11px] text-slate-400">
              存储精确到秒（YYYY-MM-DD HH:mm:ss），前台展示自动裁剪到天；培训开始须晚于报名截止
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 报名起止时间 */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <span>报名起止时间</span>
                <span className="text-rose-400">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-500">报名开始时间</span>
                  <input
                    type="datetime-local"
                    step="1"
                    value={draft.registrationStart}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, registrationStart: e.target.value }));
                      setFormErrors((prev) => ({
                        ...prev,
                        registrationTime: undefined,
                        trainingTime: undefined
                      }));
                    }}
                    className={`w-full px-3 py-2 bg-slate-950 border rounded-xl text-xs text-white font-mono outline-none [color-scheme:dark] ${
                      formErrors.registrationTime
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-500">报名截止时间</span>
                  <input
                    type="datetime-local"
                    step="1"
                    value={draft.registrationEnd}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, registrationEnd: e.target.value }));
                      setFormErrors((prev) => ({
                        ...prev,
                        registrationTime: undefined,
                        trainingTime: undefined
                      }));
                    }}
                    className={`w-full px-3 py-2 bg-slate-950 border rounded-xl text-xs text-white font-mono outline-none [color-scheme:dark] ${
                      formErrors.registrationTime
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  />
                </div>
              </div>
              {formErrors.registrationTime && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formErrors.registrationTime}</span>
                </p>
              )}
            </div>

            {/* 培训起止时间 */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <span>培训起止时间</span>
                <span className="text-rose-400">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-500">培训开始时间</span>
                  <input
                    type="datetime-local"
                    step="1"
                    value={draft.trainingStart}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, trainingStart: e.target.value }));
                      setFormErrors((prev) => ({ ...prev, trainingTime: undefined }));
                    }}
                    className={`w-full px-3 py-2 bg-slate-950 border rounded-xl text-xs text-white font-mono outline-none [color-scheme:dark] ${
                      formErrors.trainingTime
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-500">培训结束时间</span>
                  <input
                    type="datetime-local"
                    step="1"
                    value={draft.trainingEnd}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, trainingEnd: e.target.value }));
                      setFormErrors((prev) => ({ ...prev, trainingTime: undefined }));
                    }}
                    className={`w-full px-3 py-2 bg-slate-950 border rounded-xl text-xs text-white font-mono outline-none [color-scheme:dark] ${
                      formErrors.trainingTime
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  />
                </div>
              </div>
              {formErrors.trainingTime && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formErrors.trainingTime}</span>
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 区块 3：内容配置 */}
        <section className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-6">
          <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-3">
            区块 3：内容配置
          </h3>

          {/* 培训内容导入（关联课程 + 拖拽/上下移排序） */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-200">
                  培训内容（关联课程）{' '}
                  <span className="text-[11px] font-normal text-slate-500">
                    （可选 0 门或多门，支持鼠标拖拽或点击上下移调整展示顺序）
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={openCoursePicker}
                className="px-3.5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>关联课程</span>
              </button>
            </div>

            {selectedCourseItems.length > 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 divide-y divide-slate-800/80 overflow-hidden">
                {selectedCourseItems.map((course, idx) => (
                  <div
                    key={course.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropCourse(idx)}
                    onDragEnd={() => setDragIndex(null)}
                    className={`px-4 py-3 flex items-center justify-between gap-4 transition ${
                      dragIndex === idx ? 'bg-indigo-950/40 opacity-60' : 'hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <GripVertical className="w-4 h-4 text-slate-600 cursor-grab shrink-0" />
                      <span className="text-xs font-mono text-slate-500 w-6 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px] font-medium shrink-0">
                        {course.systemName}
                      </span>
                      <span className="text-xs font-bold text-slate-100 truncate">
                        {course.name}
                      </span>
                      <span className="text-[11px] font-mono text-indigo-300 shrink-0">
                        {course.courseHours}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveCourse(idx, -1)}
                        title="上移"
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:border-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === selectedCourseItems.length - 1}
                        onClick={() => moveCourse(idx, 1)}
                        title="下移"
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:border-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCourseFromDraft(course.id)}
                        title="移除"
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-rose-400 hover:bg-rose-500/20 hover:border-rose-500/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 px-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 text-center text-xs text-slate-500">
                暂未关联课程库课程，可点击右上角「+ 关联课程」导入
              </div>
            )}
          </div>

          {/* 三个 Markdown 编辑器：考试内容 / 报名事宜 / 其他信息 */}
          <div className="space-y-5 pt-2">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300">
                考试内容 <span className="text-[11px] font-normal text-slate-500">（Markdown，选填）</span>
              </label>
              <MarkdownEditor
                theme="dark"
                minHeight="180px"
                value={draft.examContentMarkdown}
                onChange={(val) => setDraft((prev) => ({ ...prev, examContentMarkdown: val }))}
                placeholder="填写考核方式、考察重点、通过标准与证书说明（支持 Markdown 语法）..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300">
                报名事宜 <span className="text-[11px] font-normal text-slate-500">（Markdown，选填）</span>
              </label>
              <MarkdownEditor
                theme="dark"
                minHeight="180px"
                value={draft.registrationInfoMarkdown}
                onChange={(val) =>
                  setDraft((prev) => ({ ...prev, registrationInfoMarkdown: val }))
                }
                placeholder="填写报名流程、退费规则、团报优惠与开票说明（支持 Markdown 语法）..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300">
                其他信息 <span className="text-[11px] font-normal text-slate-500">（Markdown，选填）</span>
              </label>
              <MarkdownEditor
                theme="dark"
                minHeight="160px"
                value={draft.otherInfoMarkdown}
                onChange={(val) => setDraft((prev) => ({ ...prev, otherInfoMarkdown: val }))}
                placeholder="填写课前准备、设备网络要求、答疑安排等补充说明（支持 Markdown 语法）..."
              />
            </div>
          </div>
        </section>

        {/* 底部操作区：[ 取消 ] / [ 保存并发布 ] */}
        <div className="sticky bottom-4 z-20 p-4 rounded-2xl bg-slate-900/95 border border-slate-700 backdrop-blur-md flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setSubView('list')}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
          >
            取消
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>保存并发布</span>
          </button>
        </div>

        {/* 关联课程导入模态框（按课程名称、课程体系搜索，10 个/页，支持多选导入） */}
        {coursePickerOpen &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setCoursePickerOpen(false)}
            >
              <div
                className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col max-h-[88vh] text-slate-100"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-bold text-white">从课程库关联课程</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCoursePickerOpen(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Search & System Filter */}
                <div className="px-6 py-3.5 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={courseSearch}
                      onChange={(e) => {
                        setCourseSearch(e.target.value);
                        setCoursePickerPage(1);
                      }}
                      placeholder="按课程名称搜索..."
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:border-indigo-500"
                    />
                  </div>

                  <select
                    value={courseSystemFilter}
                    onChange={(e) => {
                      setCourseSystemFilter(e.target.value);
                      setCoursePickerPage(1);
                    }}
                    className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 outline-none focus:border-indigo-500"
                  >
                    <option value="all">全部课程体系</option>
                    {trainingSystems.map((sys) => (
                      <option key={sys.id} value={sys.id}>
                        {sys.name}
                      </option>
                    ))}
                  </select>

                  <span className="text-xs text-slate-400 font-mono">
                    已选 <strong className="text-indigo-400">{tempSelectedCourseIds.length}</strong> 门
                  </span>
                </div>

                {/* Course List (10/page) */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
                  {paginatedModalCourses.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500">
                      未找到符合条件的课程
                    </div>
                  ) : (
                    paginatedModalCourses.map((course) => {
                      const isChecked = tempSelectedCourseIds.includes(course.id);
                      return (
                        <div
                          key={course.id}
                          onClick={() => toggleTempCourse(course.id)}
                          className={`px-6 py-3.5 flex items-center justify-between gap-4 cursor-pointer transition ${
                            isChecked ? 'bg-indigo-600/10' : 'hover:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                isChecked
                                  ? 'bg-indigo-600 border-indigo-500 text-white'
                                  : 'bg-slate-950 border-slate-700'
                              }`}
                            >
                              {isChecked && <Check className="w-3 h-3" />}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100 truncate">
                                {course.name}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                {course.briefIntro}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 text-[11px]">
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                              {course.systemName}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-indigo-300 font-mono">
                              {course.courseHours}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Modal Pagination + Footer */}
                <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/80 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <button
                      type="button"
                      disabled={safeCoursePickerPage <= 1}
                      onClick={() => setCoursePickerPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-40 cursor-pointer"
                    >
                      上一页
                    </button>
                    <span className="font-mono text-slate-200">
                      {safeCoursePickerPage} / {totalCoursePickerPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeCoursePickerPage >= totalCoursePickerPages}
                      onClick={() =>
                        setCoursePickerPage((p) => Math.min(totalCoursePickerPages, p + 1))
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-40 cursor-pointer"
                    >
                      下一页
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setCoursePickerOpen(false)}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={confirmCourseImport}
                      className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                    >
                      确认导入（{tempSelectedCourseIds.length}）
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )}
      </form>
    );
  }

  // =========================================================================
  // 页面一：班次管理（一级列表页）
  // =========================================================================
  return (
    <div className="space-y-6 animate-fade-in">
      {/* 顶部操作与筛选区 */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* 左侧操作：[ + 新增班次 ] [ 删除 ] */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openCreateForm}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>新增班次</span>
          </button>

          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleBatchDelete}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition border whitespace-nowrap ${
              selectedIds.length > 0
                ? 'bg-rose-600/20 hover:bg-rose-600/30 border-rose-500/40 text-rose-300 cursor-pointer'
                : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>删除{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}</span>
          </button>
        </div>

        {/* 右侧筛选：班次名称搜索 / 4 状态下拉 / 培训方式下拉 */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setListPage(1);
              }}
              placeholder="搜索班次名称..."
              className="w-52 pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as '全部状态' | TrainingClassAdminStatus);
              setListPage(1);
            }}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 outline-none focus:border-indigo-500 font-medium"
          >
            <option value="全部状态">全部状态</option>
            <option value="未开始">未开始</option>
            <option value="报名中">报名中</option>
            <option value="已停止">已停止</option>
            <option value="已结束">已结束</option>
          </select>

          <select
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value as '全部方式' | TrainingClassMode);
              setListPage(1);
            }}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 outline-none focus:border-indigo-500 font-medium"
          >
            <option value="全部方式">全部方式</option>
            <option value="线上">线上</option>
            <option value="线下">线下</option>
          </select>
        </div>
      </div>

      {/* 数据列表（Table） */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 font-mono border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={isAllPageSelected}
                    onChange={toggleSelectAllPage}
                    aria-label="全选当前页班次"
                    className="accent-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-4 min-w-[200px]">班次名称</th>
                <th className="py-3.5 px-3 whitespace-nowrap">培训方式</th>
                <th className="py-3.5 px-3 whitespace-nowrap">培训地点</th>
                <th className="py-3.5 px-3 whitespace-nowrap">报名时间</th>
                <th className="py-3.5 px-3 whitespace-nowrap">培训时间</th>
                <th className="py-3.5 px-3 whitespace-nowrap">费用</th>
                <th className="py-3.5 px-3 whitespace-nowrap">名额状态</th>
                <th className="py-3.5 px-3 whitespace-nowrap">当前状态</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {paginatedClasses.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-14 text-center text-slate-500">
                    暂无符合条件的培训班次，点击左上角「+ 新增班次」创建
                  </td>
                </tr>
              ) : (
                paginatedClasses.map((cls) => {
                  const liveStatus = getAdminClassStatus(cls);
                  const canStop = liveStatus === '报名中';
                  const isFull = cls.enrolled >= cls.capacity;
                  const isChecked = selectedIds.includes(cls.id);

                  return (
                    <tr
                      key={cls.id}
                      className={`hover:bg-slate-800/40 transition ${
                        isChecked ? 'bg-indigo-950/20' : ''
                      }`}
                    >
                      <td className="py-4 px-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(cls.id)}
                          aria-label={`选择班次 ${cls.name}`}
                          className="accent-indigo-500 cursor-pointer"
                        />
                      </td>

                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-100 leading-snug">{cls.name}</div>
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                            cls.mode === '线上'
                              ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25'
                              : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25'
                          }`}
                        >
                          {cls.mode}
                        </span>
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap text-slate-300">
                        {cls.city || '-'}
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap font-mono text-[11px] text-slate-400">
                        {formatDateToDayDot(cls.registrationStart)} -{' '}
                        {formatDateToDayDot(cls.registrationEnd)}
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap font-mono text-[11px] text-slate-400">
                        {formatDateToDayDot(cls.trainingStart)} -{' '}
                        {formatDateToDayDot(cls.trainingEnd)}
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap font-mono font-bold text-slate-100">
                        {formatClassPrice(cls.price)}
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap font-mono">
                        <span
                          className={
                            isFull
                              ? 'font-black text-rose-400'
                              : 'text-slate-300 font-medium'
                          }
                        >
                          已报 {cls.enrolled} / 限 {cls.capacity} 人
                          {isFull && '（满员）'}
                        </span>
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border ${STATUS_BADGE_MAP[liveStatus]}`}
                        >
                          {liveStatus}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openEditForm(cls)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs inline-flex items-center gap-1 transition cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>编辑</span>
                        </button>

                        <button
                          type="button"
                          disabled={!canStop}
                          onClick={() => handleStopRegistration(cls)}
                          title={
                            canStop
                              ? '强制停止该班次报名'
                              : `当前状态为「${liveStatus}」，不可停止报名`
                          }
                          className={`px-2.5 py-1 rounded-lg font-bold text-xs inline-flex items-center gap-1 transition border ${
                            canStop
                              ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/30 cursor-pointer'
                              : 'bg-slate-950 text-slate-600 border-slate-800 cursor-not-allowed'
                          }`}
                        >
                          <Ban className="w-3 h-3" />
                          <span>停止报名</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openEnrollmentsView(cls)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 font-bold text-xs inline-flex items-center gap-1 transition cursor-pointer"
                        >
                          <Users className="w-3 h-3" />
                          <span>查看报名</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部分页 */}
        <div className="px-5 py-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono">
            共 <strong className="text-slate-200">{filteredClasses.length}</strong> 个班次
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeListPage <= 1}
              onClick={() => setListPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:border-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>上一页</span>
            </button>
            <span className="px-2 font-mono text-slate-200">
              {safeListPage} / {totalListPages}
            </span>
            <button
              type="button"
              disabled={safeListPage >= totalListPages}
              onClick={() => setListPage((p) => Math.min(totalListPages, p + 1))}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:border-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
            >
              <span>下一页</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
