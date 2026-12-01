import React, { useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Search, X, Bot, Cpu, Database, Briefcase, MessageSquare, Zap } from 'lucide-react';

export const GlobalSearchModal: React.FC = () => {
  const { 
    searchOpen, 
    setSearchOpen, 
    searchQuery, 
    setSearchQuery, 
    agents, 
    models, 
    datasets, 
    tasks, 
    posts,
    skills,
    setActiveTab,
    setMarketplaceTab,
    openAgentDetail,
    openModelDetail,
    openDatasetDetail,
    openSkillDetail,
    setSelectedTaskIdForDetail,
    openPostDetailWithOrigin
  } = useApp();

  useEffect(() => {
    if (!searchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, setSearchOpen]);

  if (!searchOpen) return null;

  const query = searchQuery.trim().toLowerCase();

  // Only include publicly visible / approved assets
  const publicAgents = agents.filter(a => !a.status || a.status === '已上架');
  const publicModels = models.filter(m => !m.status || m.status === '已上架');
  const publicDatasets = datasets.filter(d => !d.status || d.status === '已上架');
  const publicSkills = skills.filter(s => !s.status || s.status === '已上架');
  const publicTasks = tasks.filter(t => t.status === '进行中' || t.status === '已发布' || t.status === '已结束' || t.status === '已验收');
  const publicPosts = posts.filter(p => !p.status || p.status === '已通过' || p.status === '已发布' || p.status === '已锁定');

  const matchedAgents = query
    ? publicAgents.filter(a => (a.name || '').toLowerCase().includes(query) || (a.description || '').toLowerCase().includes(query))
    : publicAgents.slice(0, 4);

  const matchedModels = query
    ? publicModels.filter(m => (m.name || '').toLowerCase().includes(query) || (m.vendor || '').toLowerCase().includes(query) || (m.brief || '').toLowerCase().includes(query))
    : publicModels.slice(0, 3);

  const matchedDatasets = query
    ? publicDatasets.filter(d => {
        const text = [
          d.name,
          d.industry,
          d.theme,
          d.taskType,
          d.brief,
          d.description,
          ...(d.domains || []),
          ...(d.domainTags || [])
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return text.includes(query);
      })
    : publicDatasets.slice(0, 3);

  const matchedTasks = query
    ? publicTasks.filter(t => (t.title || '').toLowerCase().includes(query) || (t.description || '').toLowerCase().includes(query) || (t.domain || '').toLowerCase().includes(query))
    : publicTasks.slice(0, 3);

  const matchedPosts = query
    ? publicPosts.filter(p => (p.title || '').toLowerCase().includes(query) || (p.content || '').toLowerCase().includes(query) || (p.author || '').toLowerCase().includes(query) || (p.board || '').toLowerCase().includes(query))
    : publicPosts.slice(0, 3);

  const matchedSkills = query
    ? publicSkills.filter(s => (s.name || '').toLowerCase().includes(query) || (s.description || '').toLowerCase().includes(query) || (s.category || '').toLowerCase().includes(query))
    : publicSkills.slice(0, 3);

  const totalHits =
    matchedAgents.length +
    matchedModels.length +
    matchedDatasets.length +
    matchedSkills.length +
    matchedTasks.length +
    matchedPosts.length;

  return (
    <div 
      onClick={() => setSearchOpen(false)}
      className="fixed inset-0 z-[120] flex items-start justify-center pt-20 px-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in cursor-pointer select-none"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] cursor-default"
      >
        
        {/* Search Header Input */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center gap-3.5 bg-slate-50/80">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索全站 Agent / 模型 / 数据集 / Skill 插件 / 悬赏任务 / 社区讨论..."
            className="w-full bg-transparent text-slate-800 placeholder-slate-400 text-sm sm:text-base outline-none font-medium"
            autoFocus
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')} 
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 bg-white border border-slate-200 cursor-pointer text-xs"
            >
              清空
            </button>
          )}
          <button
            onClick={() => setSearchOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            title="关闭 (ESC)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {query && totalHits === 0 && (
            <div className="py-12 text-center text-slate-400 text-sm">
              未找到与 “<span className="font-bold text-slate-700">{searchQuery}</span>” 相关的公开内容，请尝试其他关键词。
            </div>
          )}

          {/* Agent Results */}
          {matchedAgents.length > 0 && (
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                <span className="flex items-center gap-1.5 text-indigo-600">
                  <Bot className="w-4 h-4" /> Agent 智能体 ({matchedAgents.length})
                </span>
                <button
                  onClick={() => {
                    setSearchOpen(false);
                    setActiveTab('marketplace');
                    setMarketplaceTab('agent');
                  }}
                  className="hover:text-indigo-600 cursor-pointer"
                >
                  查看全部 →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {matchedAgents.map(ag => (
                  <div
                    key={ag.id}
                    onClick={() => {
                      setSearchOpen(false);
                      openAgentDetail(ag);
                    }}
                    className="p-3.5 rounded-2xl bg-slate-50/70 hover:bg-indigo-50/50 border border-slate-200/70 hover:border-indigo-300 transition flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xl shadow-2xs shrink-0">
                        {ag.avatar}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition truncate">
                          {ag.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[220px]">
                          {ag.description}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 shrink-0">
                      {ag.priceType === 'free' ? '免费' : ag.priceText || `¥${ag.priceValue}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Model & Dataset Results */}
          {(matchedModels.length > 0 || matchedDatasets.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Models */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  <span className="flex items-center gap-1.5 text-cyan-600">
                    <Cpu className="w-4 h-4" /> 大模型底座 ({matchedModels.length})
                  </span>
                  <button
                    onClick={() => {
                      setSearchOpen(false);
                      setActiveTab('marketplace');
                      setMarketplaceTab('model');
                    }}
                    className="hover:text-cyan-600 cursor-pointer"
                  >
                    全部 →
                  </button>
                </div>
                <div className="space-y-2">
                  {matchedModels.map(m => (
                    <div
                      key={m.id}
                      onClick={() => {
                        setSearchOpen(false);
                        openModelDetail(m);
                      }}
                      className="p-3 rounded-2xl bg-slate-50/70 hover:bg-cyan-50/50 border border-slate-200/70 hover:border-cyan-300 transition flex items-center justify-between cursor-pointer group"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-slate-900 group-hover:text-cyan-700 truncate">
                          {m.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          厂商: {m.vendor} · {m.contextLength || '128K'}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-cyan-700 bg-white px-2 py-0.5 rounded border border-slate-200 shrink-0">
                        查看详情
                      </span>
                    </div>
                  ))}
                  {matchedModels.length === 0 && (
                    <div className="text-xs text-slate-400 py-3">无匹配模型</div>
                  )}
                </div>
              </div>

              {/* Datasets */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  <span className="flex items-center gap-1.5 text-blue-600">
                    <Database className="w-4 h-4" /> 数据集广场 ({matchedDatasets.length})
                  </span>
                  <button
                    onClick={() => {
                      setSearchOpen(false);
                      setActiveTab('marketplace');
                      setMarketplaceTab('dataset');
                    }}
                    className="hover:text-blue-600 cursor-pointer"
                  >
                    全部 →
                  </button>
                </div>
                <div className="space-y-2">
                  {matchedDatasets.map(d => (
                    <div
                      key={d.id}
                      onClick={() => {
                        setSearchOpen(false);
                        openDatasetDetail(d);
                      }}
                      className="p-3 rounded-2xl bg-slate-50/70 hover:bg-blue-50/50 border border-slate-200/70 hover:border-blue-300 transition flex items-center justify-between cursor-pointer group"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700 truncate">
                          {d.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {d.domains?.[0] || d.theme || d.industry || '通用领域'} · {d.fileSize || d.size || '数据集'}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-slate-200 shrink-0">
                        查看
                      </span>
                    </div>
                  ))}
                  {matchedDatasets.length === 0 && (
                    <div className="text-xs text-slate-400 py-3">无匹配数据集</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Skills & Tasks & Community */}
          {(matchedSkills.length > 0 || matchedTasks.length > 0 || matchedPosts.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {/* Skills */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  <span className="flex items-center gap-1.5 text-purple-600">
                    <Zap className="w-4 h-4" /> Skill ({matchedSkills.length})
                  </span>
                  <button
                    onClick={() => {
                      setSearchOpen(false);
                      setActiveTab('marketplace');
                      setMarketplaceTab('skill');
                    }}
                    className="hover:text-purple-600 cursor-pointer"
                  >
                    全部 →
                  </button>
                </div>
                <div className="space-y-2">
                  {matchedSkills.map(s => (
                    <div
                      key={s.id}
                      onClick={() => {
                        setSearchOpen(false);
                        openSkillDetail(s);
                      }}
                      className="p-3 rounded-2xl bg-slate-50/70 hover:bg-purple-50/50 border border-slate-200/70 hover:border-purple-300 transition flex items-center justify-between cursor-pointer group"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-slate-900 group-hover:text-purple-700 truncate">
                          {s.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{s.category} · {s.version}</div>
                      </div>
                      <span className="text-[10px] font-bold text-purple-700 bg-white px-2 py-0.5 rounded border border-slate-200 shrink-0">
                        详情
                      </span>
                    </div>
                  ))}
                  {matchedSkills.length === 0 && (
                    <div className="text-xs text-slate-400 py-3">无匹配插件</div>
                  )}
                </div>
              </div>

              {/* Tasks */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  <span className="flex items-center gap-1.5 text-amber-600">
                    <Briefcase className="w-4 h-4" /> 任务 ({matchedTasks.length})
                  </span>
                  <button
                    onClick={() => {
                      setSearchOpen(false);
                      setActiveTab('tasks');
                    }}
                    className="hover:text-amber-600 cursor-pointer"
                  >
                    全部 →
                  </button>
                </div>
                <div className="space-y-2">
                  {matchedTasks.map(t => {
                    const rewardLabel =
                      (t.cashReward || 0) > 0
                        ? `¥${t.cashReward}`
                        : (t.pointsReward || 0) > 0
                        ? `${t.pointsReward}分`
                        : '公益任务';
                    const deadlineText = (t.endTime || t.deadline || '长期有效').slice(0, 10);
                    return (
                      <div
                        key={t.id}
                        onClick={() => {
                          setSearchOpen(false);
                          setActiveTab('tasks');
                          setSelectedTaskIdForDetail(t.id);
                        }}
                        className="p-3 rounded-2xl bg-slate-50/70 hover:bg-amber-50/50 border border-slate-200/70 hover:border-amber-300 transition flex items-center justify-between cursor-pointer"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="text-xs font-bold text-slate-900 truncate">{t.title}</div>
                          <div className="text-[10px] text-slate-400 truncate">{t.domain} · 截止 {deadlineText}</div>
                        </div>
                        <span className="text-xs font-mono font-bold text-rose-600 shrink-0">
                          {rewardLabel}
                        </span>
                      </div>
                    );
                  })}
                  {matchedTasks.length === 0 && (
                    <div className="text-xs text-slate-400 py-3">无匹配任务</div>
                  )}
                </div>
              </div>

              {/* Community */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  <span className="flex items-center gap-1.5 text-emerald-600">
                    <MessageSquare className="w-4 h-4" /> 社区 ({matchedPosts.length})
                  </span>
                  <button
                    onClick={() => {
                      setSearchOpen(false);
                      setActiveTab('community');
                    }}
                    className="hover:text-emerald-600 cursor-pointer"
                  >
                    全部 →
                  </button>
                </div>
                <div className="space-y-2">
                  {matchedPosts.map(p => (
                    <div
                      key={p.id}
                      onClick={() => {
                        setSearchOpen(false);
                        openPostDetailWithOrigin(p.id, 'community');
                      }}
                      className="p-3 rounded-2xl bg-slate-50/70 hover:bg-emerald-50/50 border border-slate-200/70 hover:border-emerald-300 transition flex items-center justify-between cursor-pointer"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-slate-900 truncate">{p.title || p.content}</div>
                        <div className="text-[10px] text-slate-400 truncate">{p.author} · {p.board}</div>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded border border-slate-200 shrink-0">
                        阅读
                      </span>
                    </div>
                  ))}
                  {matchedPosts.length === 0 && (
                    <div className="text-xs text-slate-400 py-3">无匹配讨论</div>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

