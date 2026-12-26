/* Case-study copy for the project ids in data/profile.js, English then Chinese.
   data/profile.js decides which projects exist and their order. A row here is optional:
   it adds the opening question (pitch), how it was built, what the evidence covers and
   search keywords. Items with draft:true are left out of llms.txt and the static export,
   but all deployed code is public. Never put private information in this file. */
window.PORTFOLIO = [
  {
    id:'motion-engine', group:'ai',
    title:['Motion Engine','代码化视频引擎'],
    category:['Programmatic video · Remotion','代码化视频 · Remotion'],
    role:['Personal production tool · Motion & engineering','个人创作工具 · 动效与开发'],
    pitch:['One edit to a launch script used to mean retiming three different videos.', '发布视频要同时出横屏、方屏和竖屏。改一句台词，原来就得对三遍时间轴。'],
    built:['I wrote reusable titles, transitions and camera moves in React and Remotion. My speech pipeline supplies phrase and pause timings for the edit, so the same composition renders for three screens.', '我把标题、转场、运镜写成可复用的 React 和 Remotion 组件，再把语音合成给出的分句与停顿时长对到时间轴上。三种画幅共用同一份内容。'],
    evidence:['The 18-second reel is an actual 1920 × 1080 render at 60 fps. Drag the waveform to scrub an every-frame-a-keyframe copy of it. The title rig re-lays out live in your browser with the same spring maths.', '18 秒样片是引擎实际渲染的成片，1920 × 1080，60 fps。拖动波形，会切到每帧都是关键帧的副本逐帧查看。标题装置用同样的弹簧公式，在浏览器里实时重排。'],
    keywords:'video production TTS AI animation React 60fps reel spring aspect ratio 视频 渲染 配音 作品 样片 动效 弹簧 画幅'
  },
  {
    id:'voice-edu-platform', group:'product',
    title:['Practice Studio','课后听评平台'],
    category:['Client product · WeChat','客户委托 · 微信小程序'],
    role:['Paid client · Product & full-stack development','付费客户 · 产品设计与全栈开发'],
    pitch:['When a second take comes in, what happens to the feedback on the first?', '学生又交了一次练习，上次的评语还在吗？'],
    built:['I mapped the handoff between students and teachers with a teaching studio, then directed AI coding agents across the brand site, the Mini Program and the grading console. Each review is tied to one specific take, so a new submission can’t hide or replace the previous grade.', '我和一家教育机构一起梳理学生与老师之间的听评流程，再调度 AI 编程智能体完成官网、小程序和听评后台。每条评语都绑定到具体的一次练习，新提交既盖不住、也改不了上次的评级。'],
    evidence:['Live in production over HTTPS. All 163 automated smoke tests pass and the back end stays under 50 MB of resident memory. The sandbox on this site uses sample data, never opens an audio device, and leaves the grade to the teacher.', '平台已通过 HTTPS 正式上线，163 项自动化冒烟测试全部通过，后端常驻内存不到 50MB。本站沙盒使用示例数据，不会调用任何录音设备，评级由老师选定。'],
    keywords:'AI assisted development Node.js SQLite client paid full stack production WeChat Mini Program 微信 小程序 教育 付费 商业 客户 网站 全栈 测试 上线 163'
  },
  {
    id:'voice-lab', group:'lab',
    title:['Speech Timing Lab','合成语音节奏实验'],
    category:['Cloud TTS · Prosody direction','云端 TTS · 韵律导演'],
    role:['Personal experiment · Voice direction','个人实验 · 声音导演'],
    pitch:['Can 240 milliseconds change how a sentence lands?', '一句话里多停 240 毫秒，听起来会差多少？'],
    built:['For each phrase I mark duration, pause, pitch and emphasis, send it to cloud TTS as prosody markup, and change one value at a time until the line reads the way a presenter would say it.', '我给每组词标注时长、停顿、音高与重音，以韵律标记的形式交给云端 TTS，每次只改一个数值，直到这句话听起来像主持人会说出来的样子。'],
    evidence:['Both versions in the comparator have the same words and the same total length. Only the distribution of time and pitch changes. The timings are an example direction sheet, and the voice recordings are not published.', '对比器里的两个版本用词相同、总时长相同，只是时间和音高的分配不同。数值来自一份示例导演单，语音录音未公开。'],
    keywords:'synthesis prosody TTS SSML AI pause cadence pitch 语音 合成 实验 停顿 韵律 节奏'
  },
  {
    id:'resilient-ops', group:'ai',
    title:['Guardrails & Roaming Workspace','智能体护栏与漫游工作区'],
    category:['AI infrastructure · Policy hooks','AI 基础设施 · 策略钩子'],
    role:['Personal infrastructure · Automation','个人基础设施 · 自动化'],
    pitch:['Who stops an AI agent at 3 a.m. when it reaches for the wrong command?', '凌晨三点，AI 智能体要执行一条不该执行的命令，谁来拦？'],
    built:['Policy hooks judge each tool call before it runs and each claim of “done” before the agent may stop. restic encrypts and moves the workspace between computers. A separate cutoff ends cloud spending at the limit, and I ran drills to check that it triggers.', '策略钩子在每次工具调用前先做判定，智能体说“做完了”时也要再过一道检查。restic 负责加密并迁移工作区。云支出另有自动熔断，我通过演练验证过它确实会触发。'],
    evidence:['The guardrail suite passes 34 of 34 deterministic self-tests. The drills checked the cutoff mechanism, and I have no measured savings to report. The bench on this site runs its own sample policies and sample amounts.', '护栏套件的 34 项确定性自测全部通过。演练验证的是熔断机制，尚未统计节省金额。本站试验台运行的是示例策略和示例金额。'],
    keywords:'restic automation cost infrastructure sync guardrail policy hook agent safety 自动化 备份 工作流 成本 云端 护栏 策略 熔断 加密'
  },
  {
    id:'dual-rag', group:'ai',
    title:['Dual-Index RAG','双库检索系统'],
    category:['AI writing · Retrieval','AI 写作 · 检索增强'],
    role:['Personal tool · System design','个人工具 · 系统设计'],
    pitch:['Can a writing assistant sound like me without mistaking an old turn of phrase for a fact?', 'AI 学会我的文风后，怎么避免把旧稿里的例子当成新文章的事实？'],
    built:['I split my writing archive into two Qdrant indexes. One retrieves phrasing from edits I’ve made. The other searches 531 reference passages with BGE-M3. That lets me change the voice of a draft while keeping its sources in view.', '我用 Qdrant 建了两个独立索引。一个从改稿记录里找措辞和句式，另一个用 BGE-M3 检索 531 段参考资料。改语气时，我可以单独核对内容依据。'],
    evidence:['The inspector searches a small set of public sample notes with local keyword matching. My private indexes and source texts stay offline.', '检视器用本地关键词匹配检索一小组公开的示例笔记。私人索引和原文未接入此页。'],
    keywords:'RAG AI Qdrant BGE M3 vector database search writing embedding 向量 检索 知识库 写作 幻觉'
  },
  {
    id:'campus-meal', group:'product',
    title:['Campus Meal Picker','校园选餐工具'],
    category:['Web app · Field test','网页应用 · 实践复盘'],
    role:['Personal product · Design & development','个人产品 · 设计与开发'],
    pitch:['Could I take the guesswork out of choosing lunch in the campus canteen?', '站在食堂窗口前，能不能更快决定午饭吃什么？'],
    built:['I built a lightweight web app and deployed seven iterations in a week. Using it at the counter revealed the bigger problem: by the time I had opened a browser and chosen the filters, I could have picked lunch myself.', '我给自己做了个轻量选餐工具，一周里部署了七次。到窗口前一试才发现，等打开网页、选完筛选条件，我自己都能想好吃什么了。'],
    evidence:['Retention fell short of my expectations. If I build the next version, the first screen will open with a recommendation.', '留存低于我的预期。如果再做一版，我会把推荐放在打开应用的第一屏。'],
    keywords:'live app Vercel campus meal lunch product iteration retro postmortem 已上线 食堂 产品 实践 迭代 复盘'
  }
];
