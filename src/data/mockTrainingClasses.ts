import {
  TrainingClassEnrollmentRecord,
  TrainingClassItem
} from '../types';
import {
  formatClassPrice,
  formatDateTimeMinutes,
  formatDateTimeSeconds
} from '../utils/trainingClassUtils';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 基于当前系统时间偏移天数，生成精确到秒的 "YYYY-MM-DD HH:mm:ss" 字符串，
 * 确保演示环境在任意本地时间下均能准确体现「未开始 / 报名中 / 已停止 / 已结束」4 种状态流转。
 */
const offsetDateTime = (daysOffset: number, timePart: string): string => {
  const d = new Date(Date.now() + daysOffset * DAY_MS);
  const base = formatDateTimeSeconds(d).slice(0, 10);
  return `${base} ${timePart}`;
};

const offsetMinutes = (daysOffset: number, hourOffset: number, minOffset: number): string => {
  const d = new Date(Date.now() + daysOffset * DAY_MS - hourOffset * 3600 * 1000 - minOffset * 60 * 1000);
  return formatDateTimeMinutes(d);
};

export const createInitialTrainingClasses = (): TrainingClassItem[] => [
  {
    id: 'cls-2026-03-llm',
    name: '大模型应用工程实战班（第 12 期）',
    mode: '线上',
    province: '北京市',
    city: '北京市',
    venueDetail: '北京市 · 全程线上同步直播 + 云端实验沙盒',
    registrationStart: offsetDateTime(-10, '09:00:00'),
    registrationEnd: offsetDateTime(15, '23:59:59'),
    trainingStart: offsetDateTime(20, '09:30:00'),
    trainingEnd: offsetDateTime(35, '18:00:00'),
    registrationStatus: '报名中',
    isForceStopped: false,
    isDeleted: false,
    capacity: 30,
    enrolled: 10,
    price: 2999,
    priceDisplay: formatClassPrice(2999),
    feeDescription: '一次性收费，含云端实验环境、全套讲义源码与结业考核',
    courseIds: ['course-fde-l1', 'course-fde-l2', 'course-ade-l1'],
    examContentMarkdown: `### 考核形式与时间安排
- **考核方式**：线上理论测评（40%）+ 云端沙盒实战交付（60%），总分 100 分，达到 75 分及以上视为通过。
- **考核时间**：培训结课后第 3 个自然日统一开启在线考场。

### 核心考察范围
1. **大模型工程基础与 Prompt 结构化设计**：上下文窗口管理、Token 成本核算与 JSON Schema 稳定输出控制。
2. **企业级 RAG 混合检索管线**：文档解析切片、向量检索召回、Rerank 重排与防幻觉引用溯源实现。
3. **工具调用与接口封装实战**：完成一个可在线运行的智能问答后端服务并通过自动化用例校验。

### 证书与补考说明
- 考核通过后 5 个工作日内签发《大模型应用实战班结业与能力认证证书》（支持官网编号核验）。
- 未一次性通过的学员享有 1 次免费补考机会，需在结课后 30 天内预约完成。`,
    registrationInfoMarkdown: `### 报名流程
1. **线上提交申请**：点击右侧「立即报名」确认提交，系统将自动为您锁定当前班次预留席位。
2. **顾问确认与缴费**：平台运营人员将在 1-2 个工作日内与您联系，核对参训信息并发送正式缴费通道及开票指引。
3. **入班与环境开通**：缴费成功后 24 小时内开通专属学习社群、课前预习资料及云端 GPU/API 实训账号。

### 费用与退费政策
- 费用包含全部课程直播与 180 天回放权限、配套实验沙盒额度、讲师答疑服务与首次考核费。
- 开班前 7 个自然日及以上申请退班支持全额退费；开班后支持免费顺延至下一期同等级班次。`,
    otherInfoMarkdown: `### 课前环境准备
- 需自备可稳定联网的电脑（macOS / Windows / Linux 均可），建议提前安装 Python 3.10+、VS Code 与 Git。
- 实训所需大模型 API 额度与云端向量数据库环境由平台统一配发，无需学员自行采购账号。`,
    status: 'public',
    createdAt: offsetDateTime(-15, '10:00:00')
  },
  {
    id: 'cls-2026-04-offline',
    name: 'FDE 前沿部署线下封闭集训班',
    mode: '线下',
    province: '北京市',
    city: '北京市',
    venueDetail: '北京市海淀区中关村 AI 实训中心 3 号楼',
    registrationStart: offsetDateTime(-12, '09:00:00'),
    registrationEnd: offsetDateTime(12, '23:59:59'),
    trainingStart: offsetDateTime(18, '09:00:00'),
    trainingEnd: offsetDateTime(30, '18:00:00'),
    registrationStatus: '报名中',
    isForceStopped: false,
    isDeleted: false,
    capacity: 30,
    enrolled: 27,
    price: 4999,
    priceDisplay: formatClassPrice(4999),
    feeDescription: '一次性收费，含线下实战工位、实验算力环境、纸质教材与考核认证',
    courseIds: ['course-fde-l1', 'course-fde-l2', 'course-fde-l3'],
    examContentMarkdown: `### 考核形式与评分标准
- **现场路演答辩（50%）**：以 2-3 人小组形式完成企业级多智能体系统部署，并在结营日面向评审导师进行架构答辩。
- **独立上机实操（50%）**：120 分钟闭卷上机考核，覆盖混合检索精排优化、MCP 工具安全调用与高并发压测调优。`,
    registrationInfoMarkdown: `### 报名须知
1. 本班次采取**小班制封闭实训**，限额 30 人，按正式缴费先后顺序锁定名额，额满即止。
2. 提交报名后，教务运营人员将在 1-2 个工作日内致电确认您的技术背景与参训需求，并发送入营通知书。
3. 支持企业团报（3 人及以上享受 9 折优惠）及对公转账结算。`,
    otherInfoMarkdown: `### 现场实训保障
- 现场提供千兆独立有线/无线研发网络及专属集群分片算力环境，学员需自备个人笔记本电脑。`,
    status: 'public',
    createdAt: offsetDateTime(-16, '14:20:00')
  },
  {
    id: 'cls-2026-03-aigc-creator',
    name: 'AIGC 商业视觉与智能体创作班',
    mode: '线上',
    province: '上海市',
    city: '上海市',
    venueDetail: '上海市 · 全程线上同步直播 + 云端 ComfyUI 工作流镜像',
    registrationStart: offsetDateTime(-14, '09:00:00'),
    registrationEnd: offsetDateTime(10, '23:59:59'),
    trainingStart: offsetDateTime(16, '19:30:00'),
    trainingEnd: offsetDateTime(30, '21:30:00'),
    registrationStatus: '报名中',
    isForceStopped: false,
    isDeleted: false,
    capacity: 30,
    enrolled: 30,
    price: 1999,
    priceDisplay: formatClassPrice(1999),
    feeDescription: '一次性收费，含云端 ComfyUI 工作流镜像、商业素材模板库与作品点评',
    courseIds: ['course-aigc-l1', 'course-aigc-l2'],
    examContentMarkdown: `### 作品集考核标准
- **商业视觉工作流交付**：提交 1 套可复用的 ComfyUI 节点工作流文件及至少 3 组高一致性商业级视觉成品。
- **效率型智能体搭建**：完成 1 个低代码内容策划与自动化分发智能体搭建演示。`,
    registrationInfoMarkdown: `### 报名指引
1. 零代码基础可学，开班前将发放云端免配置工作流镜像，无需高端本地显卡。
2. 本班次已满员，可关注下一期开放班次。`,
    otherInfoMarkdown: `### 额外学员权益
- 优秀结业作品可直推平台「AIGC 生成赛」精选展区并获得导师定向打磨指导。`,
    status: 'public',
    createdAt: offsetDateTime(-18, '11:00:00')
  },
  {
    id: 'cls-2026-04-llm-finetune',
    name: '大模型微调与架构进阶实训营（杭州站）',
    mode: '线下',
    province: '浙江省',
    city: '杭州市',
    venueDetail: '杭州市未来科技城人工智能产业园 B 座 5 层',
    registrationStart: offsetDateTime(10, '09:00:00'),
    registrationEnd: offsetDateTime(35, '23:59:59'),
    trainingStart: offsetDateTime(42, '09:00:00'),
    trainingEnd: offsetDateTime(54, '18:00:00'),
    registrationStatus: '未开始',
    isForceStopped: false,
    isDeleted: false,
    capacity: 24,
    enrolled: 0,
    price: 5999,
    priceDisplay: formatClassPrice(5999),
    feeDescription: '一次性收费，含多卡 GPU 微调训练算力包、完整训练脚本与认证考试',
    courseIds: ['course-ade-l2', 'course-ade-l3', 'course-fde-l3'],
    examContentMarkdown: `### 考核机制
- **分布式微调实战（70%）**：在指定垂类数据集上完成 LoRA / QLoRA 与 DPO 偏好对齐训练，达到指定评测集准确率指标。
- **推理加速优化报告（30%）**：基于 vLLM / TensorRT-LLM 完成量化部署与吞吐压测，提交性能调优报告。`,
    registrationInfoMarkdown: `### 报名及席位说明
- 为保障多卡 GPU 实训算力充足，本期仅招收 24 名学员。
- 到达报名开始时间后，前台将自动开放报名通道。`,
    otherInfoMarkdown: `### 算力与教材说明
- 每位学员配发专属 80 小时多卡 GPU 实训算力包，结营后 30 天内仍可持续用于个人复现实验。`,
    status: 'public',
    createdAt: offsetDateTime(-5, '09:15:00')
  },
  {
    id: 'cls-2026-05-ai-security-upcoming',
    name: 'AI 安全护栏与红蓝对抗特训班（深圳站）',
    mode: '线下',
    province: '广东省',
    city: '深圳市',
    venueDetail: '深圳市南山区科技园 AI 安全靶场演练基地',
    registrationStart: offsetDateTime(15, '10:00:00'),
    registrationEnd: offsetDateTime(40, '23:59:59'),
    trainingStart: offsetDateTime(48, '09:00:00'),
    trainingEnd: offsetDateTime(58, '18:00:00'),
    registrationStatus: '未开始',
    isForceStopped: false,
    isDeleted: false,
    capacity: 25,
    enrolled: 0,
    price: 4599,
    priceDisplay: formatClassPrice(4599),
    feeDescription: '一次性收费，含 AI 数字孪生靶场演练账号、攻防工具集与红队认证考核',
    courseIds: ['course-sec-l2', 'course-sec-l3'],
    examContentMarkdown: `### 靶场实战攻防考核
- **红队渗透测试（50%）**：在仿真政企大模型靶场中识别并复现提示词注入、越狱绕过与 RAG 数据投毒漏洞。
- **蓝队防护加固（50%）**：部署输入输出安全护栏策略与审计规则，在限定误报率下拦截 95% 以上攻击载荷。`,
    registrationInfoMarkdown: `### 报名要求与流程
- 建议具备基础网络安全或 AI 应用研发经验的从业者报名。
- 报名通道将在开报当日 10:00 准时开启。`,
    otherInfoMarkdown: `### 靶场与合规承诺
- 所有攻防实操均在平台封闭式「AI 数字孪生靶场」内进行，入班前需签署《靶场安全合规演练协议》。`,
    status: 'public',
    createdAt: offsetDateTime(-3, '16:40:00')
  },
  {
    id: 'cls-2026-03-ade-fullstack',
    name: 'AI 原生应用与多模态开发线上班',
    mode: '线上',
    province: '浙江省',
    city: '杭州市',
    venueDetail: '杭州市 · 全程线上同步直播 + 多模态模型调用沙盒',
    registrationStart: offsetDateTime(-8, '09:00:00'),
    registrationEnd: offsetDateTime(18, '23:59:59'),
    trainingStart: offsetDateTime(25, '19:30:00'),
    trainingEnd: offsetDateTime(43, '21:30:00'),
    registrationStatus: '报名中',
    isForceStopped: false,
    isDeleted: false,
    capacity: 40,
    enrolled: 25,
    price: 3499,
    priceDisplay: formatClassPrice(3499),
    feeDescription: '一次性收费，含多模态模型调用额度、云原生实验集群与项目源码',
    courseIds: ['course-ade-l1', 'course-ade-l2'],
    examContentMarkdown: `### 结业考核要求
- **实战项目提交**：独立完成 1 个支持图文语音多模态交互的 Web 智能体应用，并提供完整 Dockerfile 与接口文档。`,
    registrationInfoMarkdown: `### 报名与入班流程
1. 在线点击「立即报名」提交意向，运营人员 1-2 个工作日内联系确认。
2. 本班次支持 365 天课程录播无限次回看。`,
    otherInfoMarkdown: `### 适合人群
- 具备 1 年及以上前端、后端或全栈研发经验，希望系统切入多模态 AI 应用工程化的开发者。`,
    status: 'public',
    createdAt: offsetDateTime(-10, '15:00:00')
  },
  {
    id: 'cls-2026-05-enterprise-rag',
    name: '企业级知识库与 Agent 交付实战班（南京站）',
    mode: '线下',
    province: '江苏省',
    city: '南京市',
    venueDetail: '南京市软件谷人工智能交付实训基地',
    registrationStart: offsetDateTime(-6, '09:00:00'),
    registrationEnd: offsetDateTime(20, '23:59:59'),
    trainingStart: offsetDateTime(28, '09:00:00'),
    trainingEnd: offsetDateTime(40, '18:00:00'),
    registrationStatus: '报名中',
    isForceStopped: false,
    isDeleted: false,
    capacity: 25,
    enrolled: 21,
    price: 3299,
    priceDisplay: formatClassPrice(3299),
    feeDescription: '一次性收费，含企业级 RAG 评测脚本、全链路追踪模板与导师代码评审',
    courseIds: ['course-fde-l2', 'course-fde-l3', 'course-sec-l2'],
    examContentMarkdown: `### 综合交付验收
- 基于真实金融研报与制度文档语料，搭建支持复杂表格解析、混合检索与幻觉评测的生产级知识库系统。`,
    registrationInfoMarkdown: `### 报名与优惠
- 提交报名申请后，运营老师将在 1-2 个工作日内联系确认席位。`,
    otherInfoMarkdown: `### 课程配套
- 配套提供完整可商用的前后端参考工程脚手架。`,
    status: 'public',
    createdAt: offsetDateTime(-9, '10:30:00')
  },
  {
    id: 'cls-2026-04-public-free',
    name: 'AI 开发入门公开体验班（免费公益）',
    mode: '线上',
    province: '江苏省',
    city: '南京市',
    venueDetail: '南京市 · 线上公益直播公开课',
    registrationStart: offsetDateTime(-5, '09:00:00'),
    registrationEnd: offsetDateTime(14, '23:59:59'),
    trainingStart: offsetDateTime(18, '20:00:00'),
    trainingEnd: offsetDateTime(21, '21:30:00'),
    registrationStatus: '报名中',
    isForceStopped: false,
    isDeleted: false,
    capacity: 100,
    enrolled: 64,
    price: 0,
    priceDisplay: formatClassPrice(0),
    feeDescription: '公益免费班次，含 3 晚直播精讲与基础沙盒体验额度',
    courseIds: ['course-fde-l1', 'course-aigc-l1'],
    examContentMarkdown: `### 结课测验
- 完成课后在线随堂练习即可获得学习打卡电子徽章。`,
    registrationInfoMarkdown: `### 公益报名说明
- 面向所有开发者免费开放，名额有限，报满即止。`,
    otherInfoMarkdown: `### 课程回放
- 提供 30 天免费回放服务。`,
    status: 'public',
    createdAt: offsetDateTime(-7, '09:00:00')
  },
  {
    id: 'cls-2026-03-stopped-demo',
    name: '政企 AI 合规治理专项强化班（上海站）',
    mode: '线下',
    province: '上海市',
    city: '上海市',
    venueDetail: '上海市浦东新区张江科学城人工智能实训室',
    registrationStart: offsetDateTime(-9, '09:00:00'),
    registrationEnd: offsetDateTime(12, '23:59:59'),
    trainingStart: offsetDateTime(20, '09:00:00'),
    trainingEnd: offsetDateTime(26, '18:00:00'),
    registrationStatus: '已停止',
    isForceStopped: true,
    isDeleted: false,
    capacity: 20,
    enrolled: 14,
    price: 3899,
    priceDisplay: formatClassPrice(3899),
    feeDescription: '一次性收费，含政企合规评估模板与线下闭门研讨',
    courseIds: ['course-sec-l2', 'course-sec-l3'],
    examContentMarkdown: `### 考核说明
- 因本期转为定向政企内训专场，公开报名通道已提前停止。`,
    registrationInfoMarkdown: `### 报名说明
- 本班次公开报名已终止，如需参训请关注下一期开放计划。`,
    otherInfoMarkdown: `### 联系教务
- 已报名学员不受影响，教务团队将一对一同步入营安排。`,
    status: 'public',
    createdAt: offsetDateTime(-12, '13:00:00')
  },
  {
    id: 'cls-2026-01-fde-winter',
    name: 'FDE 大模型应用冬令营（往期）',
    mode: '线下',
    province: '北京市',
    city: '北京市',
    venueDetail: '北京市海淀区中关村 AI 实训中心',
    registrationStart: offsetDateTime(-75, '09:00:00'),
    registrationEnd: offsetDateTime(-45, '23:59:59'),
    trainingStart: offsetDateTime(-35, '09:00:00'),
    trainingEnd: offsetDateTime(-20, '18:00:00'),
    registrationStatus: '已结束',
    isForceStopped: false,
    isDeleted: false,
    capacity: 30,
    enrolled: 30,
    price: 4699,
    priceDisplay: formatClassPrice(4699),
    feeDescription: '一次性收费，含线下实战工位、实验环境与结业考核',
    courseIds: ['course-fde-l1', 'course-fde-l2'],
    examContentMarkdown: `### 本期考核回顾
- 本期冬令营已完成全部上机实操及架构答辩考核，综合通过率 94.2%。`,
    registrationInfoMarkdown: `### 报名状态说明
- 本期班次报名已截止并顺利结营，请查看最新开放班次。`,
    otherInfoMarkdown: `### 往期资料
- 已报名往期学员可通过个人工作台继续查阅课程回放与实验手册。`,
    status: 'public',
    createdAt: offsetDateTime(-80, '10:00:00')
  },
  {
    id: 'cls-2025-12-aigc-pro',
    name: 'AIGC 办公提效与视觉实战班（往期）',
    mode: '线上',
    province: '广东省',
    city: '深圳市',
    venueDetail: '深圳市 · 线上同步直播',
    registrationStart: offsetDateTime(-90, '09:00:00'),
    registrationEnd: offsetDateTime(-65, '23:59:59'),
    trainingStart: offsetDateTime(-58, '19:30:00'),
    trainingEnd: offsetDateTime(-42, '21:30:00'),
    registrationStatus: '已结束',
    isForceStopped: false,
    isDeleted: false,
    capacity: 35,
    enrolled: 32,
    price: 1899,
    priceDisplay: formatClassPrice(1899),
    feeDescription: '一次性收费，含云端工作流环境与结业点评',
    courseIds: ['course-aigc-l1', 'course-aigc-l2'],
    examContentMarkdown: `### 本期考核说明
- 本期已完成商业视觉作品集提交与导师集中评审，证书已全部签发。`,
    registrationInfoMarkdown: `### 报名状态说明
- 本期班次已结束报名，请关注后续新一期班次。`,
    otherInfoMarkdown: `### 学员服务
- 已参训学员仍享有 180 天内回放与社群交流权益。`,
    status: 'public',
    createdAt: offsetDateTime(-95, '09:30:00')
  }
];

interface SampleStudentSeed {
  username: string;
  realName: string;
  phone: string;
  email: string;
  identity: TrainingClassEnrollmentRecord['identity'];
  organization: string;
  education: NonNullable<TrainingClassEnrollmentRecord['education']>;
  majorOrRole: string;
  goals: string[];
}

const SAMPLE_STUDENTS: SampleStudentSeed[] = [
  {
    username: '张明远_AI',
    realName: '张明远',
    phone: '13810294512',
    email: 'zhangmingyuan@tsinghua-lab.cn',
    identity: '企业员工',
    organization: '北京智谱华章科技有限公司',
    education: '硕士',
    majorOrRole: 'AI算法工程师',
    goals: ['学习前沿技术', '考取认证证书']
  },
  {
    username: '林知夏',
    realName: '林知夏',
    phone: '13951827364',
    email: 'linzhixia@zju.edu.cn',
    identity: '学生',
    organization: '浙江大学计算机科学与技术学院',
    education: '本科',
    majorOrRole: '计算机科学与技术',
    goals: ['学习前沿技术', '寻找接单机会']
  },
  {
    username: '极客老陈',
    realName: '陈志强',
    phone: '18601928374',
    email: 'chenzq.dev@gmail.com',
    identity: '个人开发者',
    organization: '独立 AI 应用工作室',
    education: '本科',
    majorOrRole: '全栈研发工程师',
    goals: ['寻找接单机会', '学习前沿技术']
  },
  {
    username: '苏沐白_Dev',
    realName: '苏沐白',
    phone: '13770918263',
    email: 'sumubai@nju.edu.cn',
    identity: '高校教师',
    organization: '南京大学人工智能与软件工程系',
    education: '博士及以上',
    majorOrRole: '人工智能方向副教授',
    goals: ['学习前沿技术', '考取认证证书']
  },
  {
    username: '王思远',
    realName: '王思远',
    phone: '15821903847',
    email: 'wangsiyuan@alibaba-inc.com',
    identity: '企业员工',
    organization: '杭州阿里云智能集团政企交付部',
    education: '硕士',
    majorOrRole: '解决方案架构师',
    goals: ['公司安排培训', '考取认证证书']
  },
  {
    username: '顾清欢',
    realName: '顾清欢',
    phone: '15000837462',
    email: 'guqinghuan@sjtu.edu.cn',
    identity: '学生',
    organization: '上海交通大学电子信息与电气工程学院',
    education: '硕士',
    majorOrRole: '软件工程',
    goals: ['学习前沿技术', '考取认证证书']
  },
  {
    username: '赵子昂_ML',
    realName: '赵子昂',
    phone: '13588492019',
    email: 'zhaoziang@tencent.com',
    identity: '企业员工',
    organization: '深圳市腾讯计算机系统有限公司',
    education: '硕士',
    majorOrRole: '机器学习平台工程师',
    goals: ['学习前沿技术', '公司安排培训']
  },
  {
    username: '周星辰',
    realName: '周星辰',
    phone: '18817263549',
    email: 'zhouxc@hust.edu.cn',
    identity: '学生',
    organization: '华中科技大学人工智能与自动化学院',
    education: '本科',
    majorOrRole: '数据科学与大数据技术',
    goals: ['考取认证证书', '寻找接单机会']
  },
  {
    username: '吴彦祖分祖',
    realName: '吴承泽',
    phone: '13661928350',
    email: 'wucz.indie@outlook.com',
    identity: '个人开发者',
    organization: '',
    education: '专科',
    majorOrRole: 'AIGC 视觉设计师',
    goals: ['寻找接单机会']
  },
  {
    username: '郑嘉豪',
    realName: '郑嘉豪',
    phone: '17710293846',
    email: 'zhengjh@huawei.com',
    identity: '企业员工',
    organization: '华为技术有限公司云计算产品线',
    education: '本科',
    majorOrRole: '大模型推理部署工程师',
    goals: ['公司安排培训', '学习前沿技术']
  },
  {
    username: '孙小川_RAG',
    realName: '孙小川',
    phone: '18911223344',
    email: 'sunxiaochuan@pku.edu.cn',
    identity: '高校教师',
    organization: '北京大学信息科学技术学院实训中心',
    education: '博士及以上',
    majorOrRole: '大模型安全与教学讲师',
    goals: ['学习前沿技术', '其他']
  },
  {
    username: '钱语嫣',
    realName: '钱语嫣',
    phone: '15901234567',
    email: 'qianyuyan@bytedance.com',
    identity: '企业员工',
    organization: '北京字节跳动科技有限公司 AI Lab',
    education: '硕士',
    majorOrRole: '多模态应用产品经理',
    goals: ['学习前沿技术', '考取认证证书']
  },
  {
    username: '许景行',
    realName: '许景行',
    phone: '18510928371',
    email: 'xujingxing@seu.edu.cn',
    identity: '学生',
    organization: '东南大学网络空间安全学院',
    education: '硕士',
    majorOrRole: '网络空间安全',
    goals: ['学习前沿技术', '考取认证证书', '寻找接单机会']
  },
  {
    username: '何以笙',
    realName: '何以笙',
    phone: '13122334455',
    email: 'heyisheng@foxmail.com',
    identity: '其他',
    organization: '南京数安科技产业创新研究院',
    education: '本科',
    majorOrRole: '技术咨询顾问',
    goals: ['公司安排培训', '其他']
  },
  {
    username: '高启盛_Sec',
    realName: '高启盛',
    phone: '13398765432',
    email: 'gaoqisheng@cyberpeace.cn',
    identity: '企业员工',
    organization: '江苏赛宁信息技术有限公司安全攻防实验室',
    education: '本科',
    majorOrRole: 'AI 安全红队工程师',
    goals: ['学习前沿技术', '考取认证证书', '公司安排培训']
  }
];

export const createInitialTrainingEnrollments = (
  classes: TrainingClassItem[]
): TrainingClassEnrollmentRecord[] => {
  const records: TrainingClassEnrollmentRecord[] = [];
  classes.forEach((cls, clsIdx) => {
    // 为已报名的班次生成真实可读的学员名单（最多生成 15 条展示记录，确保分页与导出功能完整可测）
    const sampleCount = Math.min(cls.enrolled, SAMPLE_STUDENTS.length);
    for (let i = 0; i < sampleCount; i++) {
      const student = SAMPLE_STUDENTS[(i + clsIdx * 3) % SAMPLE_STUDENTS.length];
      records.push({
        id: `enr-${cls.id}-${i + 1}`,
        classId: cls.id,
        username: student.username,
        realName: student.realName,
        phone: student.phone,
        email: student.email,
        identity: student.identity,
        organization: student.organization,
        education: student.education,
        majorOrRole: student.majorOrRole,
        goals: student.goals,
        enrolledAt: offsetMinutes(-(sampleCount - i), (i * 2) % 12, (i * 13) % 60)
      });
    }
  });
  return records;
};

export const MOCK_TRAINING_CLASSES: TrainingClassItem[] = createInitialTrainingClasses();
