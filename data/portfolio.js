/* Case copy, English and Chinese. The homepage takes its order from SN.projects in data/profile.js. Add a row with a unique id to publish
   another project. Known ids inherit stack and media from data/profile.js.
   An optional cover (local image) takes priority over generated artwork.
   Items with draft:true are hidden. Never put private information in this file. */
window.PORTFOLIO = [
  {
    id:'motion-engine', group:'ai', art:'type', demo:'reel',
    title:['Motion Engine','代码化视频引擎'],
    category:['AI voice timing · Remotion','AI 语音对齐 · Remotion'],
    role:['Personal production tool · Motion & engineering','个人创作工具 · 动效与开发'],
    pitch:['A single edit to a launch script used to mean retiming three different videos.', '产品发布视频要同时出横屏、方屏和竖屏。改一句台词，原来就要对三遍时间轴。'],
    built:['I wrote reusable titles, transitions and camera moves in React and Remotion. My speech pipeline supplies phrase and pause timings for the edit. The same composition can render for three screens.', '我把标题、转场、运镜写成可复用的 React 和 Remotion 组件，再把语音合成给出的分句与停顿时长对到时间轴上。三种画幅共用同一份内容。'],
    evidence:['This 18-second video is an actual 1920 × 1080 render at 60 fps. The three-format title editor is a browser preview.', '这段 18 秒成片由引擎实际渲染，1920 × 1080，60 fps。三画幅标题编辑器是浏览器内的预览。'],
    keywords:'video production TTS AI animation React 60fps 视频 渲染 配音 作品 样片'
  },
  {
    id:'voice-edu-platform', group:'product', art:'phone', demo:'practice',
    title:['Practice Studio','课后听评平台'],
    category:['Client product · WeChat','客户委托 · 微信小程序'],
    role:['Paid client · Product & full-stack development','付费客户 · 产品设计与全栈开发'],
    pitch:['When a student submits a second recording, what happens to the feedback on their first?', '如果学生再交一次录音，上次的评语还能找到吗？'],
    built:['I worked with a teaching studio to map the handoff between students and teachers. I directed AI coding agents across a Mini Program, a teacher console and a website. I tied each review to a specific take so a new upload can’t hide the previous grade.', '我为一家教育机构梳理学生与老师之间的听评流程，借助 AI 编程工具开发了微信小程序、教师后台和官网。我把每条评语绑定到当次录音，让学生在等待复评时依然能查看上次的评级。'],
    evidence:['Live in production: an HTTPS brand site, the Mini Program and the teacher console. 163 of 163 automated smoke tests passed, and the back end stays under 50 MB of memory. The sandbox uses sample data and never asks for a microphone.', '三端已正式上线：HTTPS 品牌官网、微信小程序和教师后台。163 项自动化冒烟测试全部通过，后端常驻内存不到 50MB。沙盒使用示例数据，不会调用麦克风。'],
    keywords:'AI assisted development Node.js SQLite client paid full stack real project 微信 教育 付费 商业 客户 网站 全栈 测试 163'
  },
  {
    id:'voice-lab', group:'lab', art:'signal', demo:'beats',
    title:['Speech Timing Lab','合成语音节奏实验'],
    category:['Speech synthesis · TTS','语音合成 · TTS'],
    role:['Personal study · Cloud TTS direction','个人研究 · 云端 TTS 导演'],
    pitch:['Can 240 milliseconds change how a sentence lands?', '一句话里多停 240 毫秒，听起来会差多少？'],
    built:['I direct cloud TTS the way an editor cuts a scene. For each phrase I write down duration, pause, pitch and emphasis in milliseconds, then change one choice at a time and listen again.', '我像剪片子一样导演云端 TTS：给每组词标注时长、停顿、音高与重音，精确到毫秒，每次只改一处，再听一遍。'],
    evidence:['Compare a flat read with the directed one, and move the pause after 代码. The timings are one worked example. The voice recordings are private.', '对比平读与导演后的版本，再调节“代码”后的停顿。时长取自一句示例台词，原始录音未公开。'],
    keywords:'synthesis prosody TTS cloud timing pause AI 语音 合成 停顿 节奏 实验'
  },
  {
    id:'resilient-ops', group:'ai', art:'blocks',
    title:['Roaming Workspace','AI 工作区漫游'],
    category:['AI infrastructure · Restic','AI 基础设施 · Restic'],
    role:['Personal infrastructure · Automation','个人基础设施 · 自动化'],
    pitch:['How do I move an AI workspace between computers and keep unattended jobs from running up a cloud bill?', '换电脑时，怎样带走 AI 工作环境？无人值守的云任务又该如何控制支出？'],
    built:['I use restic with AES-256 encryption to move my development workspace between machines. Fixed policy rules decide what an agent may run, and a separate breaker cuts cloud jobs off when spending crosses a cap. I ran a drill to check that it triggered.', '我用 restic 以 AES-256 加密迁移开发环境；用确定性策略规则决定智能体能执行什么；另做了云支出自动熔断，超过上限就切断任务，并通过演练验证了触发流程。'],
    evidence:['34 of 34 guardrail self-tests pass. The simulator here runs a small sample rule set and sample prices. I have no measured cost savings to report.', '34 项护栏自测全部通过。这里的模拟器使用一小组示例规则和示例价格。尚未统计节省金额。'],
    keywords:'restic AES guardrail policy automation cost infrastructure sync 自动化 备份 工作流 成本 云端'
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