/* Case-study copy, always [English, Chinese]. The home page walks SN.projects in
   data/profile.js for the order, facts and stack, and reads the words from here by id.
   A project without a playable bench (site/bench-*.js) still renders as a text case.
   Items with draft:true are hidden. Never put private information in this file. */
window.PORTFOLIO = [
  {
    id:'motion-engine', group:'ai', art:'type', demo:'reel',
    title:['Motion Engine','代码化视频引擎'],
    category:['AI voice timing · Remotion','AI 语音对齐 · Remotion'],
    role:['Personal production tool · Motion & engineering','个人创作工具 · 动效与开发'],
    pitch:['A single edit to a launch script used to mean retiming three different videos.', '产品发布视频要同时出横屏、方屏和竖屏。改一句台词，原来就要对三遍时间轴。'],
    built:['I wrote reusable titles, transitions and camera moves in React and Remotion. My speech pipeline supplies phrase and pause timings for the edit. The same composition can render for three screens.', '我把标题、转场、运镜写成可复用的 React 和 Remotion 组件，再把语音合成给出的分句与停顿时长对到时间轴上。三种画幅共用同一份内容。'],
    evidence:['The 18-second reel is an actual 1920 × 1080 render at 60 fps. The three-format title editor is a browser preview.', '这支 18 秒样片是引擎实际渲染的成片，1920 × 1080，60 fps。三画幅标题编辑器为浏览器内预览。'],
    keywords:'video production TTS AI animation React 60fps 视频 渲染 配音 作品 样片'
  },
  {
    id:'voice-edu-platform', group:'product', art:'phone', demo:'practice',
    title:['Practice Studio','课后听评平台'],
    category:['Client product · WeChat','客户委托 · 微信小程序'],
    role:['Paid client · Product & full-stack development','付费客户 · 产品设计与全栈开发'],
    pitch:['When a student submits a second recording, what happens to the feedback on their first?', '如果学生再交一次录音，上次的评语还能找到吗？'],
    built:['I worked with a teaching studio to map the handoff between students and teachers. I directed AI coding agents across a Mini Program, a teacher console and a website. I tied each review to a specific take so a new upload can’t hide the previous grade.', '我为一家教育机构梳理学生与老师之间的听评流程，借助 AI 编程工具开发了微信小程序、教师后台和官网。我把每条评语绑定到当次录音，让学生在等待复评时依然能查看上次的评级。'],
    evidence:['Live in production: an HTTPS brand site, the WeChat Mini Program and the teacher console. 163 of 163 automated smoke tests pass. The bench uses sample data. A teacher always chooses the grade.', '官网（HTTPS）、微信小程序和教师后台均已上线运行，163 项自动化冒烟测试全部通过。演示使用示例数据，评级始终由老师选定。'],
    keywords:'AI assisted development Node.js SQLite client paid full stack real project 微信 教育 付费 商业 客户 网站 全栈 测试 上线 163'
  },
  {
    id:'voice-lab', group:'lab', art:'signal', demo:'beats',
    title:['Speech Timing Lab','合成语音节奏实验'],
    category:['Speech synthesis · TTS','语音合成 · TTS'],
    role:['Personal experiment · Synthetic speech','个人实验 · 合成语音'],
    pitch:['Can 240 milliseconds change how a sentence lands?', '一句话里多停 240 毫秒，听起来会差多少？'],
    built:['I direct cloud TTS the way an editor marks a script. Every phrase gets a duration, a pause, a pitch contour and a stress, all in milliseconds, so I can change one choice at a time and listen again.', '我像标注脚本一样导演云端 TTS：给每组词标出时长、停顿、音高走向与重音，全部以毫秒计，每次只改一项，再听一遍。'],
    evidence:['The timing sheet is one example line, not a measurement. The voice recordings are private, so playback marks each beat with a recorded click.', '这是一句示例台词的导演单，并非实测数据。原始录音未公开，播放时用实录的机械声标记每一拍。'],
    keywords:'synthesis prosody cloud TTS pause pitch AI 语音 合成 停顿 韵律 实验'
  },
  {
    id:'resilient-ops', group:'ai', art:'blocks',
    title:['Roaming Workspace','AI 工作区漫游'],
    category:['AI infrastructure · Restic','AI 基础设施 · Restic'],
    role:['Personal infrastructure · Automation','个人基础设施 · 自动化'],
    pitch:['How do I move an AI workspace between computers and keep unattended jobs from running up a cloud bill?', '换电脑时，怎样带走 AI 工作环境？无人值守的云任务又该如何控制支出？'],
    built:['I use restic to encrypt and move the state of my development workspace. Deterministic policy guardrails stop risky agent commands before they run. A separate cutoff watches cloud spend, and I ran a drill to check that it triggers.', '我用 restic 加密、迁移开发环境。确定性策略护栏在智能体的高危命令执行之前就把它拦下。另有一套自动熔断盯着云支出，我做过演练，确认它会触发。'],
    evidence:['34 of 34 policy guardrail self-tests pass. The drill checked the cutoff mechanism. I have no measured cost savings to report. The bench runs sample rules and sample spend.', '34 项策略护栏自测全部通过。演练验证了熔断机制，尚未统计节省金额。演示使用示例规则与示例支出。'],
    keywords:'restic AES-256 guardrail policy circuit breaker automation cost infrastructure sync 自动化 备份 工作流 成本 云端'
  },
  {
    id:'dual-rag', group:'ai', art:'field', demo:'retrieval',
    title:['Dual-Index RAG','双库检索系统'],
    category:['AI writing · Retrieval','AI 写作 · 检索增强'],
    role:['Personal tool · System design','个人工具 · 系统设计'],
    pitch:['Can a writing assistant sound like me without mistaking an old turn of phrase for a fact?', 'AI 学会我的文风后，怎么避免把旧稿里的例子当成新文章的事实？'],
    built:['I split my writing archive into two Qdrant indexes. One retrieves phrasing from edits I’ve made. The other searches 531 reference passages with BGE-M3. That lets me change the voice of a draft while keeping its sources in view.', '我用 Qdrant 建了两个独立索引。一个从改稿记录里找措辞和句式，另一个用 BGE-M3 检索 531 段参考资料。改语气时，我可以单独核对内容依据。'],
    evidence:['The interactive example uses public project notes and local keyword matching. My private indexes and source texts stay offline.', '这里用公开项目笔记做本地关键词匹配，演示两路检索的分工。私人索引和原文未接入此页。'],
    keywords:'RAG AI Qdrant BGE M3 vector database search writing embedding 向量 检索 知识库 写作'
  },
  {
    id:'campus-meal', group:'product', art:'meal', demo:'app',
    title:['Campus Meal Picker','校园选餐工具'],
    category:['Web app · Field test','网页应用 · 实践复盘'],
    role:['Personal product · Design & development','个人产品 · 设计与开发'],
    pitch:['Could I take the guesswork out of choosing lunch in the campus canteen?', '站在食堂窗口前，能不能更快决定午饭吃什么？'],
    built:['I built a lightweight web app and deployed seven iterations in a week. Using it at the counter revealed the bigger problem. By the time I opened a browser and chose the filters I could have picked lunch myself.', '我给自己做了个轻量选餐工具，一周里部署了七次。到窗口前一试才发现，等打开网页、选完筛选条件，我自己都能想好吃什么了。'],
    evidence:['Retention fell short of my expectations. If I build the next version, the first screen will open with a recommendation.', '留存低于我的预期。如果再做一版，我会把推荐放在打开应用的第一屏。'],
    keywords:'live app Vercel campus meal lunch product iteration 已上线 食堂 产品 实践 迭代'
  }
];
