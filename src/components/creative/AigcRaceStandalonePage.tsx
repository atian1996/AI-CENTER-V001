import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Scan,
  Upload,
  Folder,
  Eye,
  Clock,
  Hourglass,
  Film,
  Search,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  Maximize2,
  MoreVertical,
  Flame,
  X,
  CheckCircle2,
  Trash2,
  ArrowLeft
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

type RaceTab = 'guide' | 'themes' | 'submit' | 'my-works';
type HallTab = 'all-works' | 'leaderboard';
type SortOption = 'votes' | 'latest' | 'score';
type WorkReviewStatus = '通过' | '待审核' | '不通过';

interface AigcWorkItem {
  id: string;
  theme: string;
  title: string;
  summary: string;
  submitTime: string;
  status: WorkReviewStatus;
  reviewComment: string;
  author: string;
  duration: string;
  views: number;
  votes: number;
  reviewScore: number;
  aiTools: string;
  creativeNote: string;
  coverImage: string;
  videoUrl?: string;
}

interface ThemeSpec {
  code: string;
  title: string;
  sceneDesc: string;
  directions: string[];
  techPoints: string[];
}

const HERO_BANNER_IMAGE =
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1600&auto=format&fit=crop&q=80';

const THEME_SPECS: ThemeSpec[] = [
  {
    code: '命题 01',
    title: '附近消亡史',
    sceneDesc:
      '手机屏幕前的宏大叙事掩盖了脚下真实的泥土。便利的算法推送与即时配送，在重塑生活的同时，也让我们在物理世界中的“附近”逐渐消亡——熟悉的菜市场、街角的报刊亭、树荫下摇扇下棋的邻里、那些没有目的的闲逛。本命题要求创作者把镜头对准被遗忘、正在消逝或已经重构的“附近”空间。',
    directions: [
      '物理附近的挽歌：用AI重构或生动重现街角报刊亭、菜市场等充满市井人烟的逝去空间，探索真实连接的温度。',
      '数字附近的崛起：探讨即时外卖、智能算法和网络群落如何定义并重构数字时代的“附近”生活。',
      '人与附近的情感共鸣：记录或想象创作者与普通人重寻物理附近并产生温情羁绊的瞬间。'
    ],
    techPoints: [
      '写实风格AI画面（日常市井、高质感冷暖自然光影处理）',
      '照片三维重建与多视角场景生成（NeRF/3DGS等技术感画面）',
      '白噪音与环境声效AI合成（市井人声、车水马龙的温情音画契合）'
    ]
  },
  {
    code: '命题 02',
    title: '回声边界',
    sceneDesc:
      '我们的每一次点击、搜索和点赞，都在数字世界里构筑起一堵无形的墙，把我们牢牢包裹在兴趣相投的信息流中。在这个由算法编织的回声室里，我们听到的永远是自己声音的回响，看到的是被层层过滤后的世界。这个命题旨在通过极具视觉张力的象征与隐喻，去探索数字孤岛的形成、困局与打破边界的渴望。',
    directions: [
      '信息茧房的可视化：将抽象的“信息壁垒”、“算法洪流”、“数字囚笼”具象为极具超现实主义和感官冲击的视觉符号。',
      '茧房内外的观点冲突：通过多重平行时空或交错剪辑，展现不同信息场域、观点人群之间的对立、失焦与碰撞。',
      '打破回声壁垒的自我觉醒：描绘数字原住民在察觉茧房虚幻后，勇于击碎回声室屏障、探寻多元外部世界的历程。'
    ],
    techPoints: [
      '超现实与艺术概念视觉风格（流动数据线条、镜面/无限循环空间效果）',
      'AI视频大动态运动控制（推拉摇移、时空拉伸、流体物理粒子特效）',
      'AI音乐与多音效多层交织（机械单调噪音向宏大交响乐音的情感转变）'
    ]
  },
  {
    code: '命题 03',
    title: '时间的褶皱',
    sceneDesc:
      '人工智能不仅在空间上重塑了我们的认知，也在时间维度上带来了奇妙的扭曲。在AI的世界里，两万年的地质变迁可以被压缩在十秒内完成，一个人的童年、青年和老年可以同时呈现在一个镜头中，历史与未来的边界变得前所未有的模糊。本命题邀请创作者展开想象，将时间作为可以拉伸、折叠、交错的实体材料进行视觉雕刻。',
    directions: [
      '微观时间与宏观宇宙变迁：以非凡的AI生长、腐蚀、风化动画，将万物演变或建筑更迭浓缩于数秒之间。',
      '个体生命的时间交错：描绘主角在不同生命纪元（童年、暮年）或不同平行抉择下的相遇、对白与拥抱。',
      '历史尘埃与科幻未来的非线性融合：将历史遗迹、传统非遗与星际探索无缝拼接，呈现打破时间框架的视觉幻想。'
    ],
    techPoints: [
      '高难度AI形变与无缝转场（形变Morphing、过渡融合、遮罩转场等）',
      '角色人脸一致性跨年龄控制（同一主体肖像跨时代生成的精准稳定性）',
      '时间凝结与时空快慢变频动效（子弹时间、局部动态、微距生长等物理质感）'
    ]
  }
];

const INITIAL_WORKS: AigcWorkItem[] = [
  {
    id: 'aigc-work-1',
    theme: '时间的褶皱',
    title: '《折叠纪元：两万年一瞬》',
    summary:
      '以时间为可折叠的视觉介质，通过多段 AI 形变转场与人脸跨年龄一致性控制，将地质变迁与生命记忆编织于同一镜头的时空折叠中。',
    submitTime: '2026-11-28 14:01',
    status: '通过',
    reviewComment: '审核通过，画面美学质量、镜头叙事节奏与 AI 无缝形变转场表现突出，符合命题核心立意。',
    author: 'atian01',
    duration: '04:02',
    views: 128,
    votes: 2,
    reviewScore: 90,
    aiTools: 'Midjourney V6, Kling AI, Suno AI, Topaz Video AI',
    creativeNote:
      '以时间为可折叠的视觉介质，通过多段 AI 形变转场与人脸跨年龄一致性控制，将两万年地质变迁与个体生命记忆编织于同一镜头的时空折叠中。',
    coverImage:
      'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=800&auto=format&fit=crop&q=80'
  },
  {
    id: 'aigc-work-2',
    theme: '回声边界',
    title: '《镜面回声室：破壁计划》',
    summary:
      '将算法信息流具象为无限循环的镜面空间与数据壁垒，通过多重平行剪辑与电子音向交响乐的渐进转折，隐喻打破数字孤岛的精神觉醒。',
    submitTime: '2026-11-28 14:15',
    status: '待审核',
    reviewComment: '作品已进入专家初审队列，正在核验成片分辨率、AI 生成占比与工具链说明，预计 24 小时内反馈结果。',
    author: 'atian01',
    duration: '11:34',
    views: 94,
    votes: 2,
    reviewScore: 87.75,
    aiTools: 'Midjourney V6, Runway Gen-3, Luma Dream Machine, Udio',
    creativeNote:
      '将算法信息流具象为镜面循环空间与流动数据壁垒，通过多重平行剪辑与电子音向交响乐的渐进转折，隐喻打破数字孤岛的精神觉醒。',
    coverImage:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80'
  },
  {
    id: 'aigc-work-3',
    theme: '附近消亡史',
    title: '《老街报刊亭的最后一个清晨》',
    summary:
      '以写实冷暖光影与三维重建技术复刻正在消失的街角报刊亭与清晨菜场，融合环境白噪音合成，唤醒数字时代人们对“物理附近”的温度记忆。',
    submitTime: '2026-11-28 13:58',
    status: '不通过',
    reviewComment: '审核不通过：附加信息中缺少核心分镜生成工具链说明，且片尾 15 秒存在非 AI 实拍素材占比超限情况，请补充说明并修改后重新提交。',
    author: 'atian01',
    duration: '00:20',
    views: 63,
    votes: 1,
    reviewScore: 85.8,
    aiTools: 'Flux.1, 3DGS Reconstruction, Kling AI, ElevenLabs SFX',
    creativeNote:
      '以冷暖自然光影重建老城街角报刊亭与清晨菜市场的温情烟火气，融合环境白噪音合成，唤起数字时代人们对“物理附近”的情感连接。',
    coverImage:
      'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=800&auto=format&fit=crop&q=80'
  },
  {
    id: 'aigc-work-4',
    theme: '时间的褶皱',
    title: '《白昼尽头的钟表匠》',
    summary:
      '运用微距延时与子弹时间 AI 动效，呈现古老机械钟楼在百年风化与未来光年跃迁之间的诗意交错。',
    submitTime: '2026-11-28 11:20',
    status: '通过',
    reviewComment: '审核通过，光影质感与时间凝结节奏掌控精准，音画契合度高。',
    author: 'lin_studio',
    duration: '03:18',
    views: 81,
    votes: 2,
    reviewScore: 86.5,
    aiTools: 'Flux.1, Runway Gen-3, Suno AI',
    creativeNote:
      '通过微距生长与逆向腐蚀动效，将机械齿轮的微观刻度与城市百年变迁压缩进三分钟的沉浸影像。',
    coverImage:
      'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80'
  },
  {
    id: 'aigc-work-5',
    theme: '回声边界',
    title: '《算法之外的第七扇窗》',
    summary:
      '以极简建筑几何与超现实流体粒子勾勒信息茧房的透明边界，记录主角穿透数据矩阵重新看见真实天空的瞬间。',
    submitTime: '2026-11-28 09:42',
    status: '通过',
    reviewComment: '审核通过，视觉符号高度统一，艺术概念与主题契合紧密。',
    author: 'echo_lab',
    duration: '02:54',
    views: 72,
    votes: 1,
    reviewScore: 84.2,
    aiTools: 'Midjourney V6, Luma Dream Machine, Udio',
    creativeNote:
      '用单色几何空间象征算法推荐的重复回响，在尾声引入自然光谱打破封闭视域。',
    coverImage:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80'
  }
];

const ContestantAvatarSvg: React.FC = () => (
  <svg viewBox="0 0 40 40" className="w-8 h-8 shrink-0 rounded-[4px]" aria-hidden="true">
    <rect width="40" height="40" rx="4" fill="#F4F4F3" />
    <path d="M9 19 C9 11 13.5 7 20 7 C26.5 7 31 11 31 19 Z" fill="#2A2A2A" />
    <path d="M12 13.5 C15 11.5 25 11.5 28 13.5 L29 17.5 L11 17.5 Z" fill="#666666" />
    <rect x="13.5" y="13.5" width="5" height="2.2" rx="1" fill="#EAEAEA" />
    <rect x="21.5" y="13.5" width="5" height="2.2" rx="1" fill="#EAEAEA" />
    <path d="M11 18.5 H29 V23 C29 28 25 31 20 31 C15 31 11 28 11 23 Z" fill="#E5E5E5" />
    <circle cx="16.2" cy="22.5" r="1.3" fill="#1A1A1A" />
    <circle cx="23.8" cy="22.5" r="1.3" fill="#1A1A1A" />
    <path d="M17.5 26.2 Q20 27.8 22.5 26.2" stroke="#444444" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    <path d="M13 31.5 Q20 34 27 31.5 L29 37 H11 Z" fill="#1A1A1A" />
  </svg>
);

const formatDurationSeconds = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

const parseDurationToSeconds = (str: string): number => {
  const parts = str.split(':').map((n) => parseInt(n, 10) || 0);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 242;
};

const roundScore = (val: number): number => Math.round(val * 100) / 100;

const getReviewStatusBadgeClass = (status: WorkReviewStatus): string => {
  switch (status) {
    case '通过':
      return 'bg-[#F0F7F4] text-[#2E7D32]';
    case '不通过':
      return 'bg-[#FDF2F2] text-[#C0392B]';
    case '待审核':
      return 'bg-[#FEFCE8] text-[#B7791F]';
  }
};

export const AigcRaceStandalonePage: React.FC = () => {
  const { showToast } = useApp();

  const initialView = useMemo<'race' | 'hall'>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('view') === 'hall' ? 'hall' : 'race';
  }, []);

  const [pageView, setPageView] = useState<'race' | 'hall'>(initialView);
  const [raceTab, setRaceTab] = useState<RaceTab>('guide');
  const [hallTab, setHallTab] = useState<HallTab>('all-works');

  // 作品数据集（在「我的作品」「全部作品」「排行榜」之间实时联动）
  const [works, setWorks] = useState<AigcWorkItem[]>(INITIAL_WORKS);
  const [remainingVotes, setRemainingVotes] = useState<number>(5);

  // 倒计时（分钟级展示，去掉秒）
  const [countdownMinutes, setCountdownMinutes] = useState<number>(23 * 60 + 58);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownMinutes((prev) => (prev > 0 ? prev - 1 : 0));
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  const formattedCountdown = useMemo(() => {
    const hh = String(Math.floor(countdownMinutes / 60)).padStart(2, '0');
    const mm = String(countdownMinutes % 60).padStart(2, '0');
    return `2026-12-30 ${hh}:${mm}`;
  }, [countdownMinutes]);

  // 作品提交/重新修改表单状态
  const [editingWorkId, setEditingWorkId] = useState<string | null>(null);
  const [formTheme, setFormTheme] = useState<string>('');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formSummary, setFormSummary] = useState<string>('');
  const [formAiTools, setFormAiTools] = useState<string>('');
  const [formCreativeNote, setFormCreativeNote] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedFileSize, setUploadedFileSize] = useState<string>('');
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 作品阅览大厅筛选状态
  const [searchInput, setSearchInput] = useState<string>('');
  const [appliedSearch, setAppliedSearch] = useState<string>('');
  const [filterTheme, setFilterTheme] = useState<string>('全部命题');
  const [sortBy, setSortBy] = useState<SortOption>('votes');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  // 作品详情弹窗状态（区分：作品阅览大厅预览 / 我的作品审核查看 / 提交草稿预览）
  const [previewWorkId, setPreviewWorkId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<'hall' | 'my-work' | 'draft'>('hall');
  const [draftPreviewWork, setDraftPreviewWork] = useState<AigcWorkItem | null>(null);
  const [isPlayingMock, setIsPlayingMock] = useState<boolean>(false);
  const [mockPlayTime, setMockPlayTime] = useState<number>(0);

  const computedWorks = useMemo(() => {
    const maxVotes = Math.max(1, ...works.map((w) => w.votes));
    return works.map((w) => {
      const voteScore = w.votes > 0 ? roundScore((w.votes / maxVotes) * 100) : 0;
      const totalScore = roundScore(w.reviewScore * 0.7 + voteScore * 0.3);
      return {
        ...w,
        voteScore,
        totalScore
      };
    });
  }, [works]);

  const leaderboardWorks = useMemo(() => {
    return [...computedWorks].sort((a, b) => b.totalScore - a.totalScore || b.votes - a.votes);
  }, [computedWorks]);

  const filteredHallWorks = useMemo(() => {
    const kw = appliedSearch.trim().toLowerCase();
    const list = computedWorks.filter((w) => {
      const matchTheme = filterTheme === '全部命题' || w.theme === filterTheme;
      const matchKw =
        !kw ||
        w.title.toLowerCase().includes(kw) ||
        w.summary.toLowerCase().includes(kw) ||
        w.theme.toLowerCase().includes(kw);
      return matchTheme && matchKw;
    });

    if (sortBy === 'votes') {
      return [...list].sort((a, b) => b.votes - a.votes || b.submitTime.localeCompare(a.submitTime));
    }
    if (sortBy === 'latest') {
      return [...list].sort((a, b) => b.submitTime.localeCompare(a.submitTime));
    }
    return [...list].sort((a, b) => b.totalScore - a.totalScore);
  }, [computedWorks, appliedSearch, filterTheme, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredHallWorks.length / pageSize));
  const pagedHallWorks = filteredHallWorks.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const activeModalWork = useMemo(() => {
    if (draftPreviewWork) {
      return { ...draftPreviewWork, voteScore: 0, totalScore: 0 };
    }
    if (!previewWorkId) return null;
    return computedWorks.find((w) => w.id === previewWorkId) || null;
  }, [draftPreviewWork, previewWorkId, computedWorks]);

  useEffect(() => {
    if (!activeModalWork || !isPlayingMock || activeModalWork.videoUrl) return;
    const totalSec = parseDurationToSeconds(activeModalWork.duration);
    const id = window.setInterval(() => {
      setMockPlayTime((prev) => {
        if (prev + 1 >= totalSec) {
          setIsPlayingMock(false);
          return totalSec;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeModalWork, isPlayingMock]);

  useEffect(() => {
    if (!activeModalWork) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewWorkId(null);
        setDraftPreviewWork(null);
        setIsPlayingMock(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModalWork]);

  const openWorkModal = (workId: string, mode: 'hall' | 'my-work' = 'hall') => {
    setDraftPreviewWork(null);
    setModalMode(mode);
    setPreviewWorkId(workId);
    setMockPlayTime(0);
    setIsPlayingMock(false);
    if (mode === 'hall') {
      setWorks((prev) => prev.map((w) => (w.id === workId ? { ...w, views: w.views + 1 } : w)));
    }
  };

  const handleVote = (workId: string) => {
    if (draftPreviewWork) {
      showToast('预览草稿暂不支持投票，请先确认提交作品');
      return;
    }
    if (remainingVotes <= 0) {
      showToast('今日投票次数已用完（0 / 5 票），明天再来支持心仪作品吧！');
      return;
    }
    setWorks((prev) => prev.map((w) => (w.id === workId ? { ...w, votes: w.votes + 1 } : w)));
    setRemainingVotes((prev) => Math.max(0, prev - 1));
    showToast('投票成功，作品得票数已更新');
  };

  const handleEditWork = (work: AigcWorkItem) => {
    setEditingWorkId(work.id);
    setFormTheme(work.theme);
    setFormTitle(work.title);
    setFormSummary(work.summary);
    setFormAiTools(work.aiTools);
    setFormCreativeNote(work.creativeNote);
    setUploadedVideoUrl(work.videoUrl || '');
    setUploadedFileName(work.videoUrl ? '已上传成片视频.mp4' : '');
    setUploadedFileSize('');
    setRaceTab('submit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`已载入「${work.title}」，可修改后重新提交`);
  };

  const handleWithdrawWork = (work: AigcWorkItem) => {
    setWorks((prev) => prev.filter((w) => w.id !== work.id));
    showToast(`已撤回作品「${work.title}」`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeMB = file.size / (1024 * 1024);
    if (sizeMB > 500) {
      showToast('单个视频文件不能超过 500MB');
      return;
    }
    if (uploadedVideoUrl) {
      URL.revokeObjectURL(uploadedVideoUrl);
    }
    const blobUrl = URL.createObjectURL(file);
    setUploadedFileName(file.name);
    setUploadedFileSize(`${sizeMB < 0.1 ? '<0.1' : sizeMB.toFixed(1)} MB`);
    setUploadedVideoUrl(blobUrl);
    showToast(`已选择视频文件：${file.name}`);
  };

  const handleSaveDraft = () => {
    showToast('作品草稿已暂存');
  };

  const handlePreviewDraft = () => {
    setPreviewWorkId(null);
    setModalMode('draft');
    setMockPlayTime(0);
    setIsPlayingMock(false);
    setDraftPreviewWork({
      id: 'draft-preview',
      theme: formTheme || '时间的褶皱',
      title: formTitle.trim() || '未命名作品预览',
      summary: formSummary.trim() || '暂未填写作品简介',
      submitTime: '草稿预览',
      status: '待审核',
      reviewComment: '草稿尚未正式提交，确认提交后将进入评审审核队列。',
      author: 'atian01',
      duration: '03:20',
      views: 0,
      votes: 0,
      reviewScore: 0,
      aiTools: formAiTools.trim() || '未填写',
      creativeNote: formCreativeNote.trim() || '暂未填写作品创意说明',
      coverImage: HERO_BANNER_IMAGE,
      videoUrl: uploadedVideoUrl || undefined
    });
  };

  const handleSubmitWork = () => {
    if (!formTheme) {
      showToast('请选择比赛命题');
      return;
    }
    if (!formTitle.trim()) {
      showToast('请输入作品名称');
      return;
    }
    if (!formSummary.trim()) {
      showToast('请输入作品简介');
      return;
    }
    if (!formAiTools.trim()) {
      showToast('请填写使用的AI工具');
      return;
    }
    if (!formCreativeNote.trim()) {
      showToast('请填写作品创意说明');
      return;
    }

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const submitTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

    if (editingWorkId) {
      setWorks((prev) =>
        prev.map((w) =>
          w.id === editingWorkId
            ? {
                ...w,
                theme: formTheme,
                title: formTitle.trim(),
                summary: formSummary.trim(),
                submitTime,
                status: '待审核',
                reviewComment: '作品修改已重新提交，正在等待评审团队重新审核。',
                aiTools: formAiTools.trim(),
                creativeNote: formCreativeNote.trim(),
                videoUrl: uploadedVideoUrl || w.videoUrl
              }
            : w
        )
      );
      setEditingWorkId(null);
      showToast('作品修改已重新提交，当前状态为「待审核」');
    } else {
      const newWork: AigcWorkItem = {
        id: `aigc-work-${Date.now()}`,
        theme: formTheme,
        title: formTitle.trim(),
        summary: formSummary.trim(),
        submitTime,
        status: '待审核',
        reviewComment: '作品已提交至初审队列，预计 24 小时内反馈审核意见。',
        author: 'atian01',
        duration: '02:45',
        views: 0,
        votes: 0,
        reviewScore: 88,
        aiTools: formAiTools.trim(),
        creativeNote: formCreativeNote.trim(),
        coverImage: HERO_BANNER_IMAGE,
        videoUrl: uploadedVideoUrl || undefined
      };
      setWorks((prev) => [newWork, ...prev]);
      showToast('作品提交成功，已进入审核队列');
    }

    setFormTheme('');
    setFormTitle('');
    setFormSummary('');
    setFormAiTools('');
    setFormCreativeNote('');
    setUploadedFileName('');
    setUploadedFileSize('');
    setUploadedVideoUrl('');
    setRaceTab('my-works');
  };

  const switchToHall = () => {
    setPageView('hall');
    setHallTab('all-works');
    const url = new URL(window.location.href);
    url.searchParams.set('view', 'hall');
    window.history.replaceState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const switchToRace = () => {
    setPageView('race');
    const url = new URL(window.location.href);
    url.searchParams.delete('view');
    window.history.replaceState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <div className="min-h-screen w-full bg-[#F9F9F8] text-[#1A1A1A] font-sans antialiased">
      {/* =====================================================================
          模式一：AIGC内容创作赛主页面（参赛指南 / 比赛命题 / 作品提交 / 我的作品）
         ===================================================================== */}
      {pageView === 'race' ? (
        <>
          {/* 1. 顶部去色灰度头图区（低干扰、极简白框时间面板、低饱和状态签） */}
          <header className="w-full bg-[#111111] text-[#FFFFFF] relative overflow-hidden">
            {/* 去色背景头图：grayscale(100%) + opacity: 0.6 */}
            <img
              src={HERO_BANNER_IMAGE}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-center [filter:grayscale(100%)] opacity-60 pointer-events-none select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#111111]/85 via-[#111111]/65 to-[#111111]/75 pointer-events-none" />

            <div className="relative z-10 max-w-[1160px] mx-auto px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              {/* 左侧状态标签 + 赛事标题 */}
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] bg-[#F0F7F4] text-[#2E7D32] text-[12px] font-medium leading-tight">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D32]" />
                  <span>进行中</span>
                </span>
                <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[#FFFFFF] leading-snug">
                  “灵境杯” AIGC内容创作赛
                </h1>
              </div>

              {/* 右侧透明底 + 极细白边框时间面板（去掉秒） */}
              <div className="rounded-[4px] bg-transparent border border-white/30 px-5 py-3.5 space-y-2 text-[13px] text-[#FFFFFF] shrink-0">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-3.5 h-3.5 text-white/80 shrink-0" strokeWidth={1.6} />
                  <span className="text-white/75">比赛时间</span>
                  <span className="font-mono text-[#FFFFFF] tabular-nums">
                    2026-11-27 00:00 ~ 2026-12-31 00:00
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Hourglass className="w-3.5 h-3.5 text-white/80 shrink-0" strokeWidth={1.6} />
                  <span className="text-white/75">距提交截止</span>
                  <span className="font-mono text-[#FFFFFF] font-medium tabular-nums">
                    {formattedCountdown}
                  </span>
                </div>
              </div>
            </div>
          </header>

          {/* 2. 纯白极简下划线导航栏 + 右侧「作品预览大厅」入口 */}
          <div className="w-full bg-[#FFFFFF] border-b border-[#EAEAEA]">
            <div className="max-w-[1160px] mx-auto px-6 flex flex-wrap items-center justify-between gap-4">
              <nav className="flex flex-wrap items-center gap-7" aria-label="比赛页面导航">
                {[
                  { id: 'guide' as RaceTab, label: '参赛指南', icon: BookOpen },
                  { id: 'themes' as RaceTab, label: '比赛命题', icon: Scan },
                  { id: 'submit' as RaceTab, label: '作品提交', icon: Upload },
                  { id: 'my-works' as RaceTab, label: '我的作品', icon: Folder }
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = raceTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRaceTab(tab.id)}
                      className={`relative py-3.5 -mb-px text-[14px] border-b-2 transition-colors inline-flex items-center gap-1.5 cursor-pointer bg-transparent ${
                        active
                          ? 'border-[#1A1A1A] text-[#1A1A1A] font-semibold'
                          : 'border-transparent text-[#666666] font-normal hover:text-[#1A1A1A]'
                      }`}
                    >
                      <Icon className="w-4 h-4" strokeWidth={1.6} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={switchToHall}
                className="my-2 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[4px] bg-[#1A1A1A] hover:bg-[#333333] text-[#FFFFFF] text-[13px] font-medium transition-colors cursor-pointer shrink-0"
              >
                <Eye className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>作品预览大厅</span>
              </button>
            </div>
          </div>

          {/* 3. 主内容区 */}
          <main className="max-w-[1160px] mx-auto px-6 py-8 pb-16">
            {/* ==================== TAB 1: 参赛指南 ==================== */}
            {raceTab === 'guide' && (
              <div className="bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] px-8 py-8 space-y-6">
                {/* 赛事简介 */}
                <section className="space-y-3">
                  <div>
                    <h2 className="text-[16px] font-bold text-[#1A1A1A] leading-snug">赛事简介</h2>
                    <div className="text-[12px] text-[#666666] mt-0.5">Introduction</div>
                  </div>
                  <div className="text-[14px] text-[#1A1A1A] leading-[1.75] space-y-2">
                    <p>
                      本届“灵境杯 AIGC内容创作赛”旨在探索“人机协同”创作的新可能，发掘AIGC领域优秀影视/视频创作人才与先锋作品，推动AI影像生成技术在文化与内容产业的深度应用与美学拓展。
                    </p>
                    <p className="text-[#666666] text-[13px]">
                      The LingJing Cup AIGC Creation Competition aims to explore human-AI collaborative creation.
                    </p>
                  </div>
                </section>

                {/* 比赛详情 / 竞赛时间 */}
                <section className="space-y-3 pt-2 border-t border-[#EAEAEA]">
                  <div>
                    <h2 className="text-[16px] font-bold text-[#1A1A1A] leading-snug">比赛详情与竞赛时间</h2>
                    <div className="text-[12px] text-[#666666] mt-0.5">Competition Details &amp; Time</div>
                  </div>
                  <ul className="space-y-2 text-[14px] text-[#1A1A1A] leading-[1.7]">
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span>开始：2026-04-01 09:00 (北京时间)</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span>结束：2026-09-30 18:00 (北京时间)</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span className="text-[#666666]">比赛时长为 48 小时 / The competition lasts 48 hours.</span>
                    </li>
                  </ul>
                </section>

                {/* 奖金设置 */}
                <section className="space-y-3 pt-2 border-t border-[#EAEAEA]">
                  <div>
                    <h2 className="text-[16px] font-bold text-[#1A1A1A] leading-snug">奖金设置</h2>
                    <div className="text-[12px] text-[#666666] mt-0.5">Prizes</div>
                  </div>
                  <div className="border-t border-[#EAEAEA] divide-y divide-[#EAEAEA] text-[14px]">
                    <div className="grid grid-cols-12 py-2.5 text-[12px] text-[#666666] bg-[#F9F9F8] px-3">
                      <span className="col-span-3">名次</span>
                      <span className="col-span-3">奖金（人民币）</span>
                      <span className="col-span-6">备注</span>
                    </div>
                    {[
                      { rank: '特等奖（1队）', amount: '¥30,000', note: '获奖证书 + 灵境AI算力卡 + 行业展播' },
                      { rank: '一等奖（2队）', amount: '¥15,000', note: '获奖证书 + 灵境AI算力卡' },
                      { rank: '二等奖（3队）', amount: '¥8,000', note: '获奖证书' },
                      { rank: '三等奖（5队）', amount: '¥3,000', note: '获奖证书' }
                    ].map((row) => (
                      <div key={row.rank} className="grid grid-cols-12 py-3 px-3 items-center">
                        <span className="col-span-3 font-medium text-[#1A1A1A]">{row.rank}</span>
                        <span className="col-span-3 font-semibold text-[#1A1A1A] tabular-nums">{row.amount}</span>
                        <span className="col-span-6 text-[#666666] text-[13px]">{row.note}</span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 题目类别 */}
                <section className="space-y-3 pt-2 border-t border-[#EAEAEA]">
                  <div>
                    <h2 className="text-[16px] font-bold text-[#1A1A1A] leading-snug">题目类别</h2>
                    <div className="text-[12px] text-[#666666] mt-0.5">Challenge Categories</div>
                  </div>
                  <ul className="space-y-2.5 text-[14px] leading-[1.7]">
                    {[
                      { title: '生成质量与叙事深度', desc: '画面美学质量、镜头感与故事叙事完整度' },
                      { title: 'AI工具链应用深度', desc: '多AIGC工具的串联与深度融合调优能力' },
                      { title: '审美风格与先锋表达', desc: '视觉独特性、艺术感染力与叙事创新' }
                    ].map((c) => (
                      <li key={c.title} className="flex items-start gap-2.5">
                        <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                        <span>
                          <strong className="font-semibold text-[#1A1A1A]">{c.title}</strong>
                          <span className="text-[#666666] ml-2">（{c.desc}）</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                {/* 得分与排名 */}
                <section className="space-y-3 pt-2 border-t border-[#EAEAEA]">
                  <div>
                    <h2 className="text-[16px] font-bold text-[#1A1A1A] leading-snug">得分与排名</h2>
                    <div className="text-[12px] text-[#666666] mt-0.5">Scoring &amp; Ranking</div>
                  </div>
                  <ul className="space-y-2 text-[14px] text-[#1A1A1A] leading-[1.7]">
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span>
                        专业评委评审 70%：叙事与艺术表现 (30%) + AI技术完成度 (25%) + 创意独特性 (25%) + 工作流规范度 (20%)
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span>网络人气热度 30%：作品在线点赞与播放热度折算</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span className="font-medium">最终得分 = 专业评委均分 × 0.7 + 网络人气得分 × 0.3</span>
                    </li>
                  </ul>
                </section>

                {/* 竞赛规则 */}
                <section className="space-y-3 pt-2 border-t border-[#EAEAEA]">
                  <div>
                    <h2 className="text-[16px] font-bold text-[#1A1A1A] leading-snug">竞赛规则</h2>
                    <div className="text-[12px] text-[#666666] mt-0.5">Competition Rules</div>
                  </div>
                  <ul className="space-y-2 text-[14px] text-[#1A1A1A] leading-[1.7]">
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span>允许个人参赛或团队组队参赛（团队不超过 4 人）。</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span>必须使用 AIGC 工具参与主体内容创作，AI 生成画面时长占比不低于 90%。</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span>参赛作品须为原创作品，严禁抄袭盗用。</span>
                    </li>
                  </ul>
                </section>

                {/* 竞赛网址与联系方式 */}
                <section className="space-y-3 pt-2 border-t border-[#EAEAEA]">
                  <div>
                    <h2 className="text-[16px] font-bold text-[#1A1A1A] leading-snug">竞赛网址与联系方式</h2>
                    <div className="text-[12px] text-[#666666] mt-0.5">URL &amp; Contact</div>
                  </div>
                  <ul className="space-y-2 text-[14px] text-[#1A1A1A] leading-[1.7]">
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span>
                        <span className="text-[#666666]">官方网址：</span>https://www.lingjing-aigc.com
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span>
                        <span className="text-[#666666]">Discord：</span>https://www.lingjing-aigc.com
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                      <span>
                        <span className="text-[#666666]">邮箱 / 微信：</span>contact@lingjing-aigc.com / LingjingAI2026
                      </span>
                    </li>
                  </ul>
                </section>
              </div>
            )}

            {/* ==================== TAB 2: 比赛命题 ==================== */}
            {raceTab === 'themes' && (
              <div className="space-y-5">
                {THEME_SPECS.map((item) => (
                  <article
                    key={item.code}
                    className="bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] px-8 py-7"
                  >
                    {/* 左侧 2px 纯黑短竖线 + 14px 纯黑加粗命题标签 */}
                    <div className="flex items-center gap-3 pb-4 mb-5 border-b border-[#EAEAEA]">
                      <span className="inline-flex items-center gap-2 text-[14px] font-bold text-[#1A1A1A]">
                        <span className="w-[2px] h-3.5 bg-[#1A1A1A] shrink-0" />
                        <span>{item.code}</span>
                      </span>
                      <span className="text-[#EAEAEA]">/</span>
                      <h2 className="text-[16px] font-bold text-[#1A1A1A]">{item.title}</h2>
                    </div>

                    {/* 命题内容：小标题加粗变黑，正文用中灰，行高 1.6 */}
                    <div className="space-y-5 text-[14px] leading-[1.6]">
                      <div className="space-y-1.5">
                        <h3 className="text-[14px] font-bold text-[#1A1A1A]">场景描述</h3>
                        <p className="text-[#666666]">{item.sceneDesc}</p>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-[14px] font-bold text-[#1A1A1A]">创作方向</h3>
                        <ul className="space-y-1.5 text-[#666666]">
                          {item.directions.map((dir, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                              <span>{dir}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-[14px] font-bold text-[#1A1A1A]">技术考察点</h3>
                        <ul className="space-y-1.5 text-[#666666]">
                          {item.techPoints.map((pt, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="text-[#CCCCCC] select-none shrink-0">—</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* ==================== TAB 3: 作品提交 ==================== */}
            {raceTab === 'submit' && (
              <div className="space-y-5">
                {editingWorkId && (
                  <div className="bg-[#FFFFFF] border border-[#EAEAEA] rounded-[6px] px-6 py-3.5 flex items-center justify-between text-[13px]">
                    <span className="text-[#1A1A1A]">
                      正在重新修改已提交作品，保存提交后将重新进入审核队列。
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWorkId(null);
                        setFormTheme('');
                        setFormTitle('');
                        setFormSummary('');
                        setFormAiTools('');
                        setFormCreativeNote('');
                        setUploadedFileName('');
                        setUploadedFileSize('');
                        setUploadedVideoUrl('');
                      }}
                      className="text-[#666666] hover:text-[#1A1A1A] underline cursor-pointer"
                    >
                      取消修改
                    </button>
                  </div>
                )}

                {/* 卡片 1：作品基本信息 */}
                <section className="bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] px-7 py-6 space-y-5">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-[#EAEAEA]">
                    <span className="w-[2px] h-3.5 bg-[#1A1A1A]" />
                    <h2 className="text-[15px] font-bold text-[#1A1A1A]">作品基本信息</h2>
                  </div>

                  {/* 比赛命题 */}
                  <div className="space-y-2">
                    <label className="block text-[13px] font-medium text-[#1A1A1A]">
                      <span className="text-[#C0392B] mr-1">*</span>比赛命题
                    </label>
                    <select
                      value={formTheme}
                      onChange={(e) => setFormTheme(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] focus:outline-none text-[13px] text-[#1A1A1A] transition-colors"
                    >
                      <option value="">请选择比赛命题</option>
                      {THEME_SPECS.map((t) => (
                        <option key={t.code} value={t.title}>
                          {t.code} · {t.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 作品名称 */}
                  <div className="space-y-2">
                    <label className="block text-[13px] font-medium text-[#1A1A1A]">
                      <span className="text-[#C0392B] mr-1">*</span>作品名称
                    </label>
                    <input
                      type="text"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="请输入作品名称"
                      className="w-full h-10 px-3.5 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] focus:outline-none text-[13px] text-[#1A1A1A] placeholder:text-[#999999] transition-colors"
                    />
                  </div>

                  {/* 作品简介 */}
                  <div className="space-y-2">
                    <label className="block text-[13px] font-medium text-[#1A1A1A]">
                      <span className="text-[#C0392B] mr-1">*</span>作品简介
                    </label>
                    <div className="relative">
                      <textarea
                        rows={4}
                        maxLength={200}
                        value={formSummary}
                        onChange={(e) => setFormSummary(e.target.value)}
                        placeholder="请输入作品简介"
                        className="w-full px-3.5 py-2.5 pb-7 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] focus:outline-none text-[13px] text-[#1A1A1A] placeholder:text-[#999999] resize-y transition-colors"
                      />
                      <span className="absolute bottom-2.5 right-3.5 text-[12px] text-[#999999] font-mono tabular-nums">
                        {formSummary.length} / 200
                      </span>
                    </div>
                  </div>
                </section>

                {/* 卡片 2：视频成片上传（纯白底 + 1px dashed #EAEAEA） */}
                <section className="bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] px-7 py-6 space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-[#EAEAEA]">
                    <span className="w-[2px] h-3.5 bg-[#1A1A1A]" />
                    <h2 className="text-[15px] font-bold text-[#1A1A1A]">视频成片上传</h2>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/quicktime,.mp4,.mov"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <div className="w-full rounded-[6px] bg-[#FFFFFF] border border-dashed border-[#EAEAEA] hover:border-[#CCCCCC] transition-colors py-14 px-6 flex flex-col items-center justify-center text-center gap-3">
                    {uploadedFileName ? (
                      <>
                        <CheckCircle2 className="w-7 h-7 text-[#2E7D32]" strokeWidth={1.5} />
                        <div className="text-[14px] font-medium text-[#1A1A1A]">
                          {uploadedFileName}
                          {uploadedFileSize && (
                            <span className="ml-2 text-[12px] text-[#666666]">
                              ({uploadedFileSize})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-4 py-1.5 rounded-[4px] bg-[#1A1A1A] hover:bg-[#333333] text-[#FFFFFF] text-[12px] font-medium transition-colors cursor-pointer"
                          >
                            重新上传
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
                              setUploadedFileName('');
                              setUploadedFileSize('');
                              setUploadedVideoUrl('');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] hover:border-[#1A1A1A] text-[#666666] hover:text-[#1A1A1A] text-[12px] cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            移除
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <Film className="w-7 h-7 text-[#666666]" strokeWidth={1.3} />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-5 py-2 rounded-[4px] bg-[#1A1A1A] hover:bg-[#333333] text-[#FFFFFF] text-[13px] font-medium transition-colors cursor-pointer"
                        >
                          点击上传
                        </button>
                        <p className="text-[12px] text-[#666666]">
                          支持 MP4 / MOV 格式，单个文件不超过 500MB
                        </p>
                      </>
                    )}
                  </div>
                </section>

                {/* 卡片 3：附加信息 */}
                <section className="bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] px-7 py-6 space-y-5">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-[#EAEAEA]">
                    <span className="w-[2px] h-3.5 bg-[#1A1A1A]" />
                    <h2 className="text-[15px] font-bold text-[#1A1A1A]">附加信息</h2>
                  </div>

                  {/* 使用的AI工具 */}
                  <div className="space-y-2">
                    <label className="block text-[13px] font-medium text-[#1A1A1A]">
                      <span className="text-[#C0392B] mr-1">*</span>使用的AI工具
                    </label>
                    <input
                      type="text"
                      value={formAiTools}
                      onChange={(e) => setFormAiTools(e.target.value)}
                      placeholder="例如: Midjourney V6, Kling AI, Luma Dream Machine, Suno AI, Topaz Video AI"
                      className="w-full h-10 px-3.5 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] focus:outline-none text-[13px] text-[#1A1A1A] placeholder:text-[#999999] transition-colors"
                    />
                  </div>

                  {/* 作品创意说明 */}
                  <div className="space-y-2">
                    <label className="block text-[13px] font-medium text-[#1A1A1A]">
                      <span className="text-[#C0392B] mr-1">*</span>作品创意说明
                    </label>
                    <textarea
                      rows={4}
                      value={formCreativeNote}
                      onChange={(e) => setFormCreativeNote(e.target.value)}
                      placeholder="请填写作品核心创意说明、叙事逻辑及主题立意..."
                      className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] focus:outline-none text-[13px] text-[#1A1A1A] placeholder:text-[#999999] resize-y transition-colors"
                    />
                  </div>
                </section>

                {/* 卡片 4：底部操作栏 */}
                <div className="bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] px-7 py-4 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="px-4 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] hover:border-[#1A1A1A] text-[#1A1A1A] text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    暂存草稿
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handlePreviewDraft}
                      className="px-4 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] hover:border-[#1A1A1A] text-[#1A1A1A] text-[13px] font-medium transition-colors cursor-pointer"
                    >
                      预览作品
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitWork}
                      className="px-5 py-2 rounded-[4px] bg-[#1A1A1A] hover:bg-[#333333] text-[#FFFFFF] text-[13px] font-medium transition-colors cursor-pointer"
                    >
                      确认提交
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 4: 我的作品 ==================== */}
            {raceTab === 'my-works' && (
              <div className="bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[880px]">
                    <thead>
                      <tr className="bg-[#F9F9F8] border-b border-[#EAEAEA] text-[13px] font-semibold text-[#1A1A1A]">
                        <th className="py-3.5 px-5">命题</th>
                        <th className="py-3.5 px-5">作品名称</th>
                        <th className="py-3.5 px-5">提交时间</th>
                        <th className="py-3.5 px-4">状态</th>
                        <th className="py-3.5 px-3 text-center">大众得票数</th>
                        <th className="py-3.5 px-3 text-center">投票得分</th>
                        <th className="py-3.5 px-3 text-center">评审得分</th>
                        <th className="py-3.5 px-3 text-center">综合总分</th>
                        <th className="py-3.5 px-5 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEAEA] text-[13px] text-[#1A1A1A]">
                      {computedWorks.length > 0 ? (
                        computedWorks.map((w) => (
                          <tr key={w.id} className="hover:bg-[#F9F9F8]/70 transition-colors">
                            <td className="py-4 px-5 text-[#666666]">{w.theme}</td>
                            <td className="py-4 px-5 text-[#1A1A1A] font-medium">{w.title}</td>
                            <td className="py-4 px-5 text-[#666666] font-mono text-[12px] tabular-nums">
                              {w.submitTime}
                            </td>
                            <td className="py-4 px-4">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-[2px] text-[12px] font-medium ${getReviewStatusBadgeClass(
                                  w.status
                                )}`}
                              >
                                {w.status}
                              </span>
                            </td>
                            <td className="py-4 px-3 text-center text-[#666666] tabular-nums">
                              {w.votes}
                            </td>
                            <td className="py-4 px-3 text-center text-[#666666] tabular-nums">
                              {w.voteScore}
                            </td>
                            <td className="py-4 px-3 text-center text-[#666666] tabular-nums">
                              {w.reviewScore}
                            </td>
                            <td className="py-4 px-3 text-center font-semibold text-[#1A1A1A] tabular-nums">
                              {w.totalScore}
                            </td>
                            <td className="py-4 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-4 text-[13px]">
                                <button
                                  type="button"
                                  onClick={() => openWorkModal(w.id, 'my-work')}
                                  className="text-[#1A1A1A] hover:underline font-medium cursor-pointer"
                                >
                                  查看
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEditWork(w)}
                                  className="text-[#666666] hover:text-[#1A1A1A] hover:underline cursor-pointer"
                                >
                                  重新修改
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleWithdrawWork(w)}
                                  className="text-[#C0392B] hover:underline cursor-pointer"
                                >
                                  撤回
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={9} className="py-16 text-center text-[13px] text-[#666666]">
                            暂无已提交作品，请前往「作品提交」上传参赛成片。
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </main>
        </>
      ) : (
        /* =====================================================================
           模式二：作品阅览大厅（纯白极简头部 + 全部作品 / 排行榜）
           ===================================================================== */
        <>
          <header className="w-full bg-[#FFFFFF] border-b border-[#EAEAEA]">
            <div className="max-w-[1360px] mx-auto px-6 pt-6">
              {/* 顶部轻说明与返回比赛页 */}
              <div className="flex items-center justify-between gap-4">
                <div className="text-[12px] text-[#666666]">作品展播与观众投票</div>
                <button
                  type="button"
                  onClick={switchToRace}
                  className="inline-flex items-center gap-1.5 text-[13px] text-[#666666] hover:text-[#1A1A1A] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>返回比赛页</span>
                </button>
              </div>

              <h1 className="mt-2 text-[24px] sm:text-[28px] font-bold tracking-tight text-[#1A1A1A]">
                “灵境杯” AIGC内容创作赛 · 作品阅览大厅
              </h1>

              {/* 下划线 Tab 切换 + 投票规则与剩余票数（有票低饱和绿，没票低饱和红） */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-7">
                  <button
                    type="button"
                    onClick={() => setHallTab('all-works')}
                    className={`relative pb-3 pt-1 -mb-px text-[14px] border-b-2 transition-colors cursor-pointer bg-transparent ${
                      hallTab === 'all-works'
                        ? 'border-[#1A1A1A] text-[#1A1A1A] font-semibold'
                        : 'border-transparent text-[#666666] font-normal hover:text-[#1A1A1A]'
                    }`}
                  >
                    全部作品
                  </button>
                  <button
                    type="button"
                    onClick={() => setHallTab('leaderboard')}
                    className={`relative pb-3 pt-1 -mb-px text-[14px] border-b-2 transition-colors cursor-pointer bg-transparent ${
                      hallTab === 'leaderboard'
                        ? 'border-[#1A1A1A] text-[#1A1A1A] font-semibold'
                        : 'border-transparent text-[#666666] font-normal hover:text-[#1A1A1A]'
                    }`}
                  >
                    排行榜
                  </button>
                </div>

                <div className="pb-2.5 flex items-center gap-3 text-[12px]">
                  <span className="text-[#666666]">投票规则：可重复投票</span>
                  <span className="text-[#EAEAEA]">|</span>
                  <span
                    className={`px-2 py-0.5 rounded-[2px] font-medium tabular-nums ${
                      remainingVotes > 0
                        ? 'bg-[#F0F7F4] text-[#2E7D32]'
                        : 'bg-[#FDF2F2] text-[#C0392B]'
                    }`}
                  >
                    今日剩余票数：{remainingVotes} / 5 票
                  </span>
                </div>
              </div>
            </div>
          </header>

          <main className="max-w-[1360px] mx-auto px-6 py-7 pb-16">
            {/* ==================== 子页签 1：全部作品 ==================== */}
            {hallTab === 'all-works' && (
              <div className="space-y-6">
                {/* 搜索与筛选栏 */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#999999] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setAppliedSearch(searchInput);
                            setCurrentPage(1);
                          }
                        }}
                        placeholder="搜索作品名称"
                        className="w-60 sm:w-72 h-9 pl-9 pr-3 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] focus:outline-none text-[13px] text-[#1A1A1A] placeholder:text-[#999999]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedSearch(searchInput);
                        setCurrentPage(1);
                      }}
                      className="h-9 px-4 rounded-[4px] bg-[#1A1A1A] hover:bg-[#333333] text-[#FFFFFF] text-[13px] font-medium transition-colors cursor-pointer"
                    >
                      搜索
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <select
                      value={filterTheme}
                      onChange={(e) => {
                        setFilterTheme(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="h-9 px-3 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] focus:outline-none text-[13px] text-[#1A1A1A] min-w-[132px]"
                    >
                      <option value="全部命题">全部命题</option>
                      {THEME_SPECS.map((t) => (
                        <option key={t.code} value={t.title}>
                          {t.title}
                        </option>
                      ))}
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) => {
                        setSortBy(e.target.value as SortOption);
                        setCurrentPage(1);
                      }}
                      className="h-9 px-3 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] focus:outline-none text-[13px] text-[#1A1A1A] min-w-[116px]"
                    >
                      <option value="votes">票数最多</option>
                      <option value="latest">最新提交</option>
                      <option value="score">综合分最高</option>
                    </select>
                  </div>
                </div>

                {/* 作品卡片网格（一行 5 个卡片、6px 圆角、1px #EAEAEA 边框、去阴影、保留原始彩色封面） */}
                {pagedHallWorks.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {pagedHallWorks.map((work) => (
                      <div
                        key={work.id}
                        onClick={() => openWorkModal(work.id, 'hall')}
                        className="group bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] hover:border-[#CCCCCC] overflow-hidden cursor-pointer transition-colors flex flex-col"
                      >
                        {/* 封面图：始终保持原始彩色展示 */}
                        <div className="relative aspect-video bg-[#111111] overflow-hidden">
                          <img
                            src={work.coverImage}
                            alt={work.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/15 group-hover:bg-black/5 transition-colors" />

                          {/* 左上角时长 */}
                          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-[2px] bg-black/65 text-[#FFFFFF] text-[10.5px] font-mono tabular-nums">
                            {work.duration}
                          </span>

                          {/* 右上角命题 */}
                          <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-[2px] bg-black/65 text-[#FFFFFF] text-[10.5px]">
                            {work.theme}
                          </span>

                          {/* 中央极简播放图标 */}
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-9 h-9 rounded-[4px] bg-black/55 border border-white/30 flex items-center justify-center group-hover:bg-[#1A1A1A] transition-colors">
                              <Play className="w-3.5 h-3.5 text-[#FFFFFF] fill-[#FFFFFF] ml-0.5" />
                            </div>
                          </div>
                        </div>

                        {/* 卡片正文与底部克制数据栏 */}
                        <div className="p-3.5 flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className="text-[13px] font-bold text-[#1A1A1A] truncate">
                              {work.title}
                            </h3>
                            <p className="mt-1.5 text-[12px] text-[#666666] leading-[1.55] line-clamp-2">
                              {work.summary}
                            </p>
                          </div>

                          <div className="mt-4 pt-3 border-t border-[#EAEAEA] flex items-center justify-between text-[12px] text-[#666666]">
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Play className="w-3.5 h-3.5 text-[#999999]" strokeWidth={1.6} />
                              <span>{work.views} 次</span>
                            </span>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleVote(work.id);
                              }}
                              title="点击投票"
                              className="inline-flex items-center gap-1 text-[#666666] hover:text-[#1A1A1A] tabular-nums transition-colors cursor-pointer bg-transparent"
                            >
                              <Flame className="w-3.5 h-3.5 text-[#C0392B]" strokeWidth={1.7} />
                              <span>{work.votes} 票</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] py-16 text-center text-[13px] text-[#666666]">
                    暂无符合筛选条件的参赛作品
                  </div>
                )}

                {/* 分页器 */}
                <div className="flex justify-end pt-2">
                  <div className="inline-flex items-center gap-1.5 bg-[#FFFFFF] border border-[#EAEAEA] rounded-[6px] p-1">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#666666] hover:text-[#1A1A1A] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      aria-label="上一页"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`w-7 h-7 rounded-[4px] text-[12px] font-medium cursor-pointer ${
                          page === currentPage
                            ? 'bg-[#1A1A1A] text-[#FFFFFF]'
                            : 'bg-transparent text-[#666666] hover:bg-[#F9F9F8]'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#666666] hover:text-[#1A1A1A] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      aria-label="下一页"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== 子页签 2：排行榜 ==================== */}
            {hallTab === 'leaderboard' && (
              <div className="bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[780px]">
                    <thead>
                      <tr className="bg-[#F9F9F8] border-b border-[#EAEAEA] text-[13px] font-semibold text-[#1A1A1A]">
                        <th className="py-3.5 px-6 w-24">排名</th>
                        <th className="py-3.5 px-4 w-24">头像</th>
                        <th className="py-3.5 px-4 w-36">参赛者</th>
                        <th className="py-3.5 px-4">参赛作品名称</th>
                        <th className="py-3.5 px-4 text-center">专家评审得分</th>
                        <th className="py-3.5 px-4 text-center">作品投票得分</th>
                        <th className="py-3.5 px-6 text-right">综合得分</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEAEA] text-[13px] text-[#1A1A1A]">
                      {leaderboardWorks.map((w, idx) => {
                        const rank = idx + 1;
                        const rankText = String(rank).padStart(2, '0');
                        const isTop3 = rank <= 3;

                        return (
                          <tr key={w.id} className="hover:bg-[#F9F9F8]/70 transition-colors">
                            {/* 排名：去掉彩色圆底，前三名超大号 24px 纯黑加粗 01/02/03，4名之后中灰 */}
                            <td className="py-4 px-6">
                              <span
                                className={`font-mono tabular-nums leading-none ${
                                  isTop3
                                    ? 'text-[24px] font-bold text-[#1A1A1A]'
                                    : 'text-[15px] font-medium text-[#666666]'
                                }`}
                              >
                                {rankText}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <ContestantAvatarSvg />
                            </td>
                            <td className="py-4 px-4 text-[#666666]">{w.author}</td>
                            {/* 作品名称列：去黑底胶囊，纯黑加粗文字 + 下划线 */}
                            <td className="py-4 px-4">
                              <button
                                type="button"
                                onClick={() => openWorkModal(w.id)}
                                className="text-[#1A1A1A] font-semibold underline decoration-[#CCCCCC] underline-offset-4 hover:decoration-[#1A1A1A] transition-colors cursor-pointer bg-transparent text-left"
                              >
                                {w.title}
                              </button>
                            </td>
                            <td className="py-4 px-4 text-center tabular-nums text-[#1A1A1A]">
                              {w.reviewScore}
                              <span className="text-[12px] text-[#666666] ml-0.5">分</span>
                            </td>
                            <td className="py-4 px-4 text-center">
                              <div className="tabular-nums text-[#1A1A1A] leading-snug">
                                {w.voteScore}
                                <span className="text-[12px] text-[#666666] ml-0.5">分</span>
                              </div>
                              <div className="text-[12px] text-[#C0392B] tabular-nums mt-0.5">
                                ({w.votes} 票)
                              </div>
                            </td>
                            {/* 综合得分：去浅黄底块，直接纯黑数字 + 小字“分” */}
                            <td className="py-4 px-6 text-right">
                              <span className="text-[16px] font-bold text-[#1A1A1A] tabular-nums">
                                {w.totalScore}
                              </span>
                              <span className="text-[12px] text-[#666666] ml-1">分</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="px-6 py-4 border-t border-[#EAEAEA] flex justify-end">
                  <div className="inline-flex items-center gap-1.5 bg-[#FFFFFF] border border-[#EAEAEA] rounded-[6px] p-1">
                    <button
                      type="button"
                      disabled
                      className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#999999] opacity-40 cursor-not-allowed"
                      aria-label="上一页"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      className="w-7 h-7 rounded-[4px] bg-[#1A1A1A] text-[#FFFFFF] text-[12px] font-medium cursor-pointer"
                    >
                      1
                    </button>
                    <button
                      type="button"
                      disabled
                      className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#999999] opacity-40 cursor-not-allowed"
                      aria-label="下一页"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>
        </>
      )}

      {/* =====================================================================
          作品详情视频播放与投票弹窗（纯白极简框架 + 纯黑投票按钮 + 细线纯文本信息表）
         ===================================================================== */}
      {activeModalWork && (
        <div
          className="fixed inset-0 z-[120] bg-black/50 flex items-center justify-center p-4"
          onClick={() => {
            setPreviewWorkId(null);
            setDraftPreviewWork(null);
            setIsPlayingMock(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={`作品预览：${activeModalWork.title}`}
        >
          <div
            className="w-full max-w-[780px] bg-[#FFFFFF] rounded-[6px] border border-[#EAEAEA] overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 纯白极简头部（去深灰顶条，右上角灰色 × 关闭） */}
            <div className="px-6 pt-5 pb-4 border-b border-[#EAEAEA] flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <h2 className="text-[18px] font-bold text-[#1A1A1A] truncate">
                  {modalMode === 'my-work'
                    ? `查看 - ${activeModalWork.title}`
                    : activeModalWork.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreviewWorkId(null);
                  setDraftPreviewWork(null);
                  setIsPlayingMock(false);
                }}
                aria-label="关闭弹窗"
                className="p-1 rounded-[4px] text-[#999999] hover:text-[#1A1A1A] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            {/* 弹窗正文 */}
            <div className="px-6 py-5 space-y-5 overflow-y-auto">
              {/* 顶部信息区：区分「我的作品审核查看（状态 + 审核意见）」与「作品阅览大厅预览（播放量 + 得票数 + 投票）」 */}
              {modalMode === 'my-work' ? (
                <div className="rounded-[6px] border border-[#EAEAEA] bg-[#F9F9F8] px-4 py-3.5 space-y-2.5 text-[13px]">
                  <div className="flex items-center gap-6">
                    <span className="w-20 shrink-0 text-[12px] text-[#666666]">状态</span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-[2px] text-[12px] font-medium ${getReviewStatusBadgeClass(
                        activeModalWork.status
                      )}`}
                    >
                      {activeModalWork.status}
                    </span>
                  </div>
                  <div className="flex items-start gap-6">
                    <span className="w-20 shrink-0 text-[12px] text-[#666666] pt-0.5">审核意见</span>
                    <span className="flex-1 text-[13px] text-[#1A1A1A] leading-[1.6]">
                      {activeModalWork.reviewComment}
                    </span>
                  </div>
                </div>
              ) : modalMode === 'draft' ? (
                <div className="rounded-[6px] border border-[#EAEAEA] bg-[#F9F9F8] px-4 py-2.5 text-[12px] text-[#666666]">
                  当前为提交前作品预览，确认提交后将进入评审审核流程。
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-6 text-[13px] text-[#666666]">
                    <span className="inline-flex items-center gap-1.5">
                      <Play className="w-3.5 h-3.5 text-[#999999]" strokeWidth={1.6} />
                      <span>播放量</span>
                      <strong className="font-semibold text-[#1A1A1A] tabular-nums">
                        {activeModalWork.views}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-[#C0392B]" strokeWidth={1.7} />
                      <span>得票数</span>
                      <strong className="font-semibold text-[#1A1A1A] tabular-nums">
                        {activeModalWork.votes}
                      </strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleVote(activeModalWork.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[4px] bg-[#1A1A1A] hover:bg-[#333333] text-[#FFFFFF] text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5" strokeWidth={1.7} />
                    <span>为作品投一票</span>
                  </button>
                </div>
              )}

              {/* 16:9 视频播放画布 */}
              <div className="w-full aspect-video bg-[#111111] rounded-[6px] overflow-hidden relative flex flex-col justify-between">
                {activeModalWork.videoUrl ? (
                  <video
                    src={activeModalWork.videoUrl}
                    controls
                    className="w-full h-full object-contain bg-[#111111]"
                  />
                ) : (
                  <>
                    <div
                      onClick={() => setIsPlayingMock((p) => !p)}
                      className="flex-1 relative flex items-center justify-center cursor-pointer"
                    >
                      <img
                        src={activeModalWork.coverImage}
                        alt={activeModalWork.title}
                        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                          isPlayingMock ? 'opacity-90' : 'opacity-60'
                        }`}
                      />
                      <div className="relative z-10 text-center space-y-2 select-none">
                        {!isPlayingMock ? (
                          <div className="w-12 h-12 mx-auto rounded-[4px] bg-black/70 border border-white/30 flex items-center justify-center">
                            <Play className="w-5 h-5 text-[#FFFFFF] fill-[#FFFFFF] ml-0.5" />
                          </div>
                        ) : (
                          <div className="px-3 py-1 rounded-[2px] bg-black/70 text-[12px] font-mono text-[#FFFFFF] tracking-wider">
                            PLAYING · {activeModalWork.theme}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 底部播放控制条 */}
                    <div className="relative z-10 px-4 pb-3 pt-2 bg-gradient-to-t from-black/90 to-transparent space-y-2">
                      <div className="flex items-center justify-between text-[#FFFFFF] text-[12px]">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setIsPlayingMock((p) => !p)}
                            className="hover:opacity-80 cursor-pointer"
                            aria-label={isPlayingMock ? '暂停' : '播放'}
                          >
                            {isPlayingMock ? (
                              <Pause className="w-4 h-4 fill-white" />
                            ) : (
                              <Play className="w-4 h-4 fill-white" />
                            )}
                          </button>
                          <span className="font-mono tabular-nums text-[12px]">
                            {formatDurationSeconds(mockPlayTime)} / {activeModalWork.duration}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-white/85">
                          <Volume2 className="w-4 h-4" />
                          <Maximize2 className="w-3.5 h-3.5" />
                          <MoreVertical className="w-4 h-4" />
                        </div>
                      </div>

                      <div
                        className="w-full h-1 bg-white/30 rounded-[2px] overflow-hidden cursor-pointer"
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                          setMockPlayTime(
                            Math.floor(ratio * parseDurationToSeconds(activeModalWork.duration))
                          );
                        }}
                      >
                        <div
                          className="h-full bg-[#FFFFFF] transition-all"
                          style={{
                            width: `${
                              (mockPlayTime /
                                Math.max(1, parseDurationToSeconds(activeModalWork.duration))) *
                              100
                            }%`
                          }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* 底部纯文本信息列表（彻底去灰底，1px #EAEAEA 极细横线分隔） */}
              <div className="border-t border-b border-[#EAEAEA] divide-y divide-[#EAEAEA]">
                {[
                  { label: '比赛命题', value: activeModalWork.theme },
                  { label: '作品名称', value: activeModalWork.title },
                  { label: '作品简介', value: activeModalWork.summary },
                  { label: '使用的AI工具', value: activeModalWork.aiTools },
                  { label: '作品创意说明', value: activeModalWork.creativeNote }
                ].map((row) => (
                  <div key={row.label} className="py-3.5 flex items-start gap-6">
                    <span className="w-24 shrink-0 text-[12px] text-[#666666] pt-0.5">
                      {row.label}
                    </span>
                    <span className="flex-1 text-[14px] text-[#1A1A1A] leading-[1.6]">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
