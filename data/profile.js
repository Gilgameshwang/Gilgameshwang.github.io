/*
 * The one source of truth for sunning.dev: identity, contact, evidence, projects and offers.
 * Sample data for the interactive benches lives in data/samples.js.
 *
 * Rules for this file:
 *   1. Facts only. No invented numbers, stars, testimonials or links.
 *   2. Every text field is bilingual: { en: "...", zh: "..." }.
 *   3. Client work stays anonymous: no company or personal names, no domains, no server IPs.
 *      (Say it by leaving them out. Visitors don't need a sentence about what is withheld.)
 *   4. Media paths are relative to the site root, e.g. "media/motion-reel.mp4".
 *
 * Adding a project
 *   Copy one object in `projects`, give it a new lowercase id, and fill the fields you have.
 *   Its room, gauge entry, portal label, reading-mode section, drawer and index row are generated
 *   from that object, in array order. Only `id`, `title` and `summary` are required. Useful extras:
 *     room.name      short name for the gauge and the portal          (falls back to title)
 *     room.headline  the sentence on the wall, "{…}" keeps words together (falls back to title)
 *     room.tone      "mist" | "paper" | "ink"                         (falls back to paper)
 *     room.side      "right" | "left": which side the bench hangs on  (falls back to right)
 *     room.motif     what the room's portal and walls are built from. Counted ones read the first number in
 *                    `facts`: tests (a lamp per test) | checks (a gate per check) | steps (a step per deploy) |
 *                    points (a point per passage). Others: film | wave | figures | formats | frames | none
 *     window         the drawing this project hangs on the corridor wall and in the atelier (shader-window/scene.js):
 *                      { kind: "video", poster, frames }   a stack of film frames
 *                      { kind: "image", src }              one picture, drawn from its own edges
 *                      { kind: "graph", nodes, links }     blocks joined by conduits
 *                      { kind: "specimen" }                type cut from the title and facts
 *                    plus `ground`, what the board is painted with, and `view`, the camera. Without it the
 *                    specimen is used. After a change run scripts/bake-gallery.mjs to paint the wall pictures again.
 *     bench          an id registered in benches.js; without one the room shows a proof sheet
 *                    built from facts, features and media
 *   Then run `node scripts/portfolio.mjs` to refresh the HTML fallback, JSON-LD and llms.txt.
 *
 * Yearly: `person.study` changes every autumn.
 */
(function () {
  "use strict";

  // Resolve media paths relative to the site root, wherever the page lives.
  var here = document.currentScript && document.currentScript.src;
  var ROOT = here ? new URL("../", here).href : "./";

  var SN = {
    updated: "2026-12",

    person: {
      name: { en: "Sun Ning", zh: "孙柠" },
      nameAlt: { en: "孙柠", zh: "Sun Ning" },
      role: {
        en: "AI-native full-stack · 60fps visual engineering",
        zh: "AI 原生全栈 · 60fps 视觉工程"
      },
      headline: {
        en: "I build apps with AI and make launch videos with code.",
        zh: "我用 AI 开发产品，用代码制作发布视频。"
      },
      hook: {
        en: "Six projects hang in the rooms ahead. Each one has a bench you can work with your own hands.",
        zh: "前面的展厅里挂着六个项目。每一个都配了一张可以亲手操作的工作台。"
      },
      method: {
        en: "I find the real bottleneck, direct AI coding agents through the build, and let automated tests decide what ships.",
        zh: "我先找到真正的瓶颈，再调度 AI 编程智能体完成开发，最后由自动化测试决定能不能上线。"
      },
      study: {
        en: "Second-year undergraduate, Broadcasting & Hosting Arts",
        zh: "本科大二在读，播音与主持艺术专业"
      },
      // Speech training appears only as what it is used for here: judging timing in milliseconds.
      ear: {
        en: "Speech training taught me to judge a pause in milliseconds. I use that on motion timing and synthetic voice.",
        zh: "语言训练让我能以毫秒判断一处停顿。我把它用在动效节奏和合成语音上。"
      },
      status: {
        en: "Open for launch videos, AI-built products & Mandarin localization",
        zh: "开放合作：发布视频 · AI 产品构建 · 中文本地化"
      }
    },

    links: [
      { id: "github", label: "GitHub", handle: "Gilgameshwang", href: "https://github.com/Gilgameshwang" },
      { id: "linkedin", label: "LinkedIn", handle: "ning-sun", href: "https://www.linkedin.com/in/ning-sun-b05a90454" }
    ],

    // Direct contact. Stored in parts and joined at runtime so plain-text scrapers miss them.
    contact: {
      email: ["hi", "sunning.dev"],
      wechat: ["jsc", "wdnm"]
    },

    // How the work gets done. Method statements, not metrics.
    principles: [
      {
        id: "bottleneck",
        title: { en: "Start at the bottleneck", zh: "从瓶颈出发" },
        body: {
          en: "Find the one step that holds everything back, then decide what to build.",
          zh: "先找到真正卡住你的那一步，再决定做什么。"
        }
      },
      {
        id: "rhythm",
        title: { en: "Rhythm is a requirement", zh: "节奏也是需求" },
        body: {
          en: "Motion timing gets reviewed frame by frame, like any other feature.",
          zh: "动效节奏和功能一样，逐帧验收。"
        }
      },
      {
        id: "gates",
        title: { en: "Tests decide what ships", zh: "测试通过才上线" },
        body: {
          en: "A release goes out only when every automated check passes.",
          zh: "所有自动化检查通过，才会发布。"
        }
      },
      {
        id: "async",
        title: { en: "In writing, on record", zh: "白纸黑字，进度可查" },
        body: {
          en: "Scope is agreed in writing. Progress arrives as screen recordings you can watch any time.",
          zh: "需求用文字确认，进度用录屏汇报，你随时可以看。"
        }
      }
    ],

    projects: [
      {
        id: "motion-engine",
        kind: "engine",
        bench: "frames",
        room: {
          name: { en: "Motion engine", zh: "视频引擎" },
          headline: { en: "Video, {written as code.}", zh: "{用代码写出来的视频。}" },
          tone: "ink", side: "right", motif: "film"
        },
        title: { en: "Programmatic Motion & Voice-Sync Engine", zh: "60fps 代码化音视频引擎" },
        short: { en: "One source, three formats, 60fps", zh: "一份源文件，三种画幅，60fps" },
        status: { en: "In daily use", zh: "日常使用中" },
        intro: {
          en: "Titles, transitions and camera moves are React components on Remotion. Voiceover pauses land on the timeline to the millisecond, and one source renders every format.",
          zh: "标题、转场、运镜都是跑在 Remotion 上的 React 组件。配音的停顿以毫秒精度落在时间轴上，一份源文件渲染出所有画幅。"
        },
        summary: {
          en: "A parametric motion component library built on Remotion: motion blur, spring-timed rhythm and a kit of standard camera moves. A cloud speech pipeline aligns voiceover phrasing to the timeline at millisecond resolution. One source renders to 16:9, 1:1 and 9:16, and the engine powers my own AI and tech videos.",
          zh: "基于 Remotion 的参数化动效组件库，包含动态模糊、弹簧节奏和多套镜头标准件，外加一条云端语音管线，把配音的断句与停顿以毫秒级精度对齐到时间轴。同一份源文件可渲染为 16:9、1:1 与 9:16，我自己的 AI 科技视频也由它驱动。"
        },
        facts: [
          {
            value: "60fps", fig: "c", label: { en: "render target for every component", zh: "所有组件的渲染帧率" },
            gist: { en: "Crisp in every frame", zh: "每一帧都清晰" },
            means: { en: "Every frame is rendered from code, so type and interface stay sharp and nothing warps.", zh: "每一帧都由代码渲染，文字和界面始终清晰，没有画面变形。" }
          },
          {
            value: "10+", label: { en: "versions of the motion library", zh: "版动效库迭代" },
            gist: { en: "Tuned for feel", zh: "为手感反复打磨" },
            means: { en: "The motion library has been through more than ten versions, each one tuned for how it feels.", zh: "动效库迭代了 10 多版，每一版都在调手感。" }
          },
          {
            value: "9,198", fig: "h", label: { en: "organic plays on one early explainer", zh: "次自然播放，来自早期一条科普视频" },
            gist: { en: "Made to be watched", zh: "做的视频有人看" },
            means: { en: "One early explainer about knowledge bases reached 9,198 plays with no paid promotion.", zh: "早期一条知识库科普视频，没有付费推广，自然播放 9,198 次。" }
          }
        ],
        features: [
          { en: "Motion blur", zh: "动态模糊" },
          { en: "Spring-timed rhythm", zh: "弹簧时序节奏" },
          { en: "Standard camera moves", zh: "镜头标准件" },
          { en: "Voiceover alignment", zh: "配音对齐" },
          { en: "16:9, 1:1 and 9:16 from one source", zh: "一份源文件输出 16:9、1:1 与 9:16" }
        ],
        stack: ["Remotion", "React", "Cloud speech timing"],
        evidence: {
          level: "public",
          how: {
            en: "The reel on this page is a real 60fps render from the engine.",
            zh: "本页的样片就是引擎真实渲染的 60fps 成片。"
          }
        },
        window: { kind: "video", poster: "media/motion-reel-poster.jpg", frames: 1080, note: "18 s", ground: "prussian", view: { ta: [1.05, 1.35, .85], span: 4.75, az: -34, el: 26 } },
        media: {
          video: "media/motion-reel.mp4",
          poster: "media/motion-reel-poster.jpg",
          // The whole reel in one picture: 1,080 columns, one per frame, taken at 22% (top) and 50% (bottom) of the width.
          strip: "media/reel-slitscan.webp",
          // The same 18 seconds, 1280×720 at 30fps with every frame a keyframe, so a drag seeks instantly.
          scrub: { src: "arsenal/video/motion-reel-scrub.mp4", fps: 30, frames: 540 },
          // Normalised RMS of 152 equal windows from this reel's first audio channel.
          waveform: [29,9,0,0,1,100,6,1,0,42,21,9,28,37,34,61,30,16,0,0,4,32,0,0,0,32,6,0,0,37,11,0,0,43,45,19,9,4,2,0,0,0,0,2,1,50,100,69,14,9,7,78,51,55,60,51,63,48,65,50,49,15,0,36,25,31,0,1,1,28,54,31,7,4,4,3,2,2,1,1,1,1,1,1,72,68,40,11,27,4,1,0,0,0,0,0,1,2,18,81,98,26,24,8,6,5,4,3,2,2,2,1,1,25,43,49,31,3,0,0,0,0,0,0,0,0,33,39,50,27,1,0,0,0,0,0,1,38,43,53,59,15,6,55,41,13,10,8,6,5,3,2],
          // Measured from the rendered file: 1920×1080, 60fps, 1080 frames (18 s).
          reel: {
            fps: 60,
            frames: 1080,
            width: 1920,
            height: 1080,
            chapters: [
              { f: 0, title: { en: "Kinetic type", zh: "动态字体" }, short: { en: "Type", zh: "动态字体" } },
              { f: 360, title: { en: "Live render telemetry", zh: "实时渲染遥测" }, short: { en: "Telemetry", zh: "渲染数据" } },
              { f: 720, title: { en: "Parametric system", zh: "参数化系统" }, short: { en: "System", zh: "参数系统" } },
              { f: 1005, title: { en: "End card", zh: "片尾" }, short: { en: "End", zh: "片尾" } }
            ]
          }
        }
      },
      {
        id: "voice-edu-platform",
        kind: "client",
        bench: "ledger",
        room: {
          name: { en: "Client platform", zh: "客户项目" },
          headline: { en: "Every grade {stays with its take.}", zh: "{每条评语，}{都跟着那一次练习。}" },
          tone: "paper", side: "left", motif: "tests"
        },
        title: { en: "Practice & Feedback Platform", zh: "课后听评平台" },
        short: { en: "Brand site, Mini Program and grading console, live", zh: "官网、小程序、听评后台，已上线" },
        status: { en: "Live in production over HTTPS", zh: "已上线运行，全程 HTTPS" },
        client: { en: "An education studio", zh: "一家教育机构" },
        intro: {
          en: "A teaching studio needed to hear practice between lessons. I built the brand site, the WeChat Mini Program students submit from, and the console teachers grade in.",
          zh: "一家教育机构想在两节课之间听到学生的练习。我做了品牌官网、学生提交练习的微信小程序，以及老师打分的听评后台。"
        },
        summary: {
          en: "A teaching studio needed to hear practice between lessons. I built three surfaces that share one record: the studio’s brand site, a WeChat Mini Program where students submit takes, and a grading console for teachers. All three are live in production over HTTPS. Each grade is bound to one take, so a new submission never hides the feedback on the last one.",
          zh: "一家教育机构想在两节课之间听到学生的练习。我做了共用一份记录的三个端：品牌官网、学生提交练习的微信小程序、老师打分的听评后台，三端都已通过 HTTPS 上线运行。每条评级绑定到某一次练习，新的提交不会盖住上一次的反馈。"
        },
        surfaces: [
          { en: "Brand site", zh: "品牌官网" },
          { en: "WeChat Mini Program", zh: "微信小程序" },
          { en: "Teacher grading console", zh: "教师听评后台" }
        ],
        facts: [
          {
            value: "163/163", fig: "a", label: { en: "automated smoke tests passing", zh: "项自动化冒烟测试全部通过" },
            gist: { en: "Every release clears the same gate", zh: "每次发布都过同一道门禁" },
            means: { en: "163 automated smoke tests cover the workflow from a first submission to a second review. All of them pass.", zh: "163 项自动化冒烟测试，从第一次提交一直走到复练听评，全部通过。" }
          },
          {
            value: "<50 MB", fig: "b", label: { en: "resident memory in production", zh: "生产环境常驻内存" },
            gist: { en: "Cheap to keep running", zh: "跑得轻，养得起" },
            means: { en: "The back end stays under 50 MB of memory, so a low-cost cloud host is enough.", zh: "整个后端常驻内存不到 50MB，一台低配云主机就够用。" }
          },
          {
            value: "3", fig: "d", label: { en: "surfaces live: brand site, Mini Program, console", zh: "个端已上线：官网、小程序、后台" },
            gist: { en: "One person, end to end", zh: "一个人，三个端" },
            means: { en: "Brand site, WeChat Mini Program and teacher console, all live and all built by me.", zh: "品牌官网、微信小程序、教师后台都已上线，全部由我开发。" }
          }
        ],
        window: {
          kind: "graph", ground: "linen", view: { ta: [.15, .95, .25], span: 4.55, az: -32, el: 31 },
          nodes: [
            { id: "app", at: [-4.5, 2.3], size: [1.7, 3.0, 1.2], shape: "screen", pigment: "rose", label: { en: "Mini Program", zh: "小程序" } },
            { id: "site", at: [-4.7, -2.7], size: [4.0, 2.8, 1.3], shape: "screen", pigment: "viridian", label: { en: "Brand site", zh: "官网" } },
            { id: "record", at: [.2, -.3], size: [3.2, 2.4, 3.2], shape: "drum", pigment: "ochre", fact: 0, label: { en: "One record", zh: "同一份记录" } },
            { id: "desk", at: [4.8, -1.7], size: [4.1, 2.9, 1.3], shape: "screen", pigment: "cobalt", label: { en: "Grading console", zh: "听评后台" } }
          ],
          links: [["app", "record"], ["site", "record"], ["record", "desk"]]
        },
        stack: ["Node.js", "SQLite WAL", "WeChat Mini Program", "HTTPS"],
        links: [
          { label: { en: "Visit the brand site", zh: "访问品牌官网" }, href: "https://yueyinshengmei.cn" }
        ],
        evidence: {
          level: "partial",
          how: {
            en: "The Mini Program and console serve the studio’s own students and teachers. The bench in this room runs the same take-to-grade rule on sample data.",
            zh: "小程序与后台服务于机构自己的学员和老师。这个展厅的工作台用示例数据运行同一套“练习与评级绑定”的规则。"
          }
        }
      },
      {
        id: "voice-lab",
        kind: "experiment",
        bench: "prosody",
        room: {
          name: { en: "Prosody lab", zh: "韵律实验" },
          headline: { en: "240 ms {changes the sentence.}", zh: "{多停 240 毫秒，}{这句话就不一样。}" },
          tone: "mist", side: "right", motif: "wave"
        },
        title: { en: "Mandarin Prosody for Synthetic Voice", zh: "普通话韵律 × 合成语音" },
        short: { en: "Pause, pitch and stress, in milliseconds", zh: "停顿、音高、重音，以毫秒计" },
        intro: {
          en: "Left at its defaults, synthetic Mandarin tends to read flat. I mark up pause, pitch and stress for each phrase, then judge the result line by line.",
          zh: "默认参数下，合成普通话往往念得很平。我逐词标注停顿、音高和重音，再一句一句地听，一句一句地改。"
        },
        summary: {
          en: "Directing cloud text-to-speech with a markup sheet instead of hoping for a good take. Each phrase gets a duration and a pause in milliseconds, a pitch shift and a stress mark, so one choice changes at a time and the difference can be heard.",
          zh: "用标注单来导演云端语音合成，而不是反复生成碰运气。每个词组都写明以毫秒计的时长和停顿，再加上音高偏移与重音。每次只改一个选择，差别就听得出来。"
        },
        facts: [
          {
            value: "240 ms", label: { en: "key phrase pause tuned on the sample line", zh: "示例句关键气口停顿" },
            means: { en: "Holding 240 ms after the subject separates the setup from the punchline.", zh: "在主语后留出 240 毫秒停顿，把铺垫和落点拆开。" }
          },
          {
            value: "4", label: { en: "controls per phrase: length, pause, pitch, stress", zh: "项逐词参数：时长、停顿、音高、重音" },
            means: { en: "Duration, pause, pitch shift and stress are marked per phrase so one variable changes at a time.", zh: "每个词组独立标注时长、停顿、音高偏移与重音，每次只改一个变量。" }
          }
        ],
        features: [
          { en: "Pause length per phrase, in ms", zh: "逐词组停顿，精确到毫秒" },
          { en: "Pitch shift per phrase", zh: "逐词组音高偏移" },
          { en: "Stress marks that widen the tone contour", zh: "重音标记，拉开声调起伏" }
        ],
        window: { kind: "specimen", big: "240 ms", wave: true, note: { en: "one pause, moved by hand", zh: "一处停顿，手动调整" }, ground: "plum", view: { ta: [-.1, 1.5, .2], span: 4.42, az: -24, el: 22 } },
        stack: ["Cloud TTS", "Prosody markup"],
        evidence: {
          level: "private",
          how: { en: "The timing on the bench is an illustration. Voice recordings stay private.", zh: "工作台上的时长为示意，人声录音不公开。" }
        }
      },
      {
        id: "resilient-ops",
        kind: "experiment",
        bench: "guard",
        room: {
          name: { en: "Agent guardrails", zh: "智能体护栏" },
          headline: { en: "Same command, {same verdict.}", zh: "{同一条命令，}{永远同一个判定。}" },
          tone: "ink", side: "right", motif: "checks"
        },
        title: { en: "Agent Guardrails & Roaming Workspace", zh: "智能体护栏与工作区漫游" },
        short: { en: "Policy gate, spend breaker, encrypted sync", zh: "策略门禁、支出熔断、加密漫游" },
        status: { en: "Personal infrastructure", zh: "个人基础设施" },
        intro: {
          en: "AI agents run my workspace, so plain rules decide what they may do. A breaker stops cloud spend at a cap, and the whole workspace moves between computers encrypted.",
          zh: "我的工作区由 AI 智能体操作，它们能做什么由写死的规则决定。云支出碰到上限就熔断，整个工作区加密后在电脑之间漫游。"
        },
        summary: {
          en: "Three safeguards around an AI development workspace. A deterministic policy gate checks every agent command against fixed rules, with 34 of 34 checks passing. A circuit breaker cuts cloud spending off at a cap, and I drilled it to confirm it trips. The workspace itself roams between computers through restic, encrypted with AES-256.",
          zh: "围绕 AI 开发工作区的三道保障。确定性的策略门禁用固定规则检查智能体的每条命令，34 项检查全部通过；云支出达到上限会自动熔断，并实际演练确认过；工作区通过 restic 以 AES-256 加密后，在不同电脑之间漫游。"
        },
        facts: [
          {
            value: "34/34", fig: "e", label: { en: "agent policy checks passing", zh: "项智能体策略检查全部通过" },
            gist: { en: "Agents stay inside the lines", zh: "智能体不越线" },
            means: { en: "34 deterministic checks guard what agents can do in my workspace. All of them pass.", zh: "34 项确定性检查，守住智能体在我工作区里的操作边界，全部通过。" }
          },
          {
            value: "AES-256", label: { en: "encryption on every workspace snapshot", zh: "每一份工作区快照都加密" },
            means: { en: "Snapshots are encrypted before they leave the computer. The storage in between only holds ciphertext.", zh: "快照离开电脑之前就已加密，中间的存储里只有密文。" }
          }
        ],
        window: {
          kind: "graph", ground: "moss", view: { ta: [-.1, 1.0, .25], span: 4.65, az: -33, el: 32 },
          nodes: [
            { id: "agent", at: [-5.1, 2.2], size: [2.2, 1.6, 2.2], pigment: "violet", label: { en: "Agent", zh: "智能体" } },
            { id: "gate", at: [-.4, .2], size: [4.1, 3.5, 1.7], shape: "gate", pigment: "vermilion", fact: 0, label: { en: "Policy gate", zh: "策略门禁" } },
            { id: "work", at: [4.5, 1.5], size: [2.8, 1.8, 2.6], shape: "cluster", count: 20, pigment: "cobalt", label: { en: "Workspace", zh: "工作区" } },
            { id: "store", at: [5.0, -3.2], size: [2.4, 2.3, 2.4], shape: "drum", pigment: "ochre", label: { en: "Snapshots", zh: "快照" } },
            { id: "cap", at: [-4.9, -2.9], size: [2.5, 1.2, 1.6], pigment: "titanium", label: { en: "Spend cap", zh: "支出上限" } }
          ],
          links: [["agent", "gate"], ["gate", "work"], ["work", "store"], ["cap", "gate"]]
        },
        stack: ["restic", "AES-256", "Deterministic policy checks"],
        evidence: {
          level: "private",
          how: { en: "Personal infrastructure. The bench runs sample rules in your browser. I drilled the breaker, and have no measured savings to report.", zh: "个人基础设施。工作台在你的浏览器里运行示例规则。熔断做过演练，节省金额没有统计。" }
        }
      },
      {
        id: "dual-rag",
        kind: "experiment",
        bench: "retrieval",
        room: {
          name: { en: "Dual-index RAG", zh: "双库检索" },
          headline: { en: "Style and facts, {kept apart.}", zh: "{文风和事实，}{分开存放。}" },
          note: { en: "Each point behind this bench is one of them.", zh: "工作台后面的每一个点，就是其中一段。" },
          tone: "ink", side: "right", motif: "points"
        },
        title: { en: "Dual-Index Personal RAG", zh: "双库分离个人 RAG" },
        short: { en: "Writing style and facts in separate indexes", zh: "文风与事实分库的 AI 写作" },
        status: { en: "Personal tool", zh: "个人工具" },
        intro: {
          en: "My writing assistant searches two indexes. One holds how I write, from my revision history. The other holds 531 passages of fact.",
          zh: "我的写作助手查两个库：一个存我怎么写，来自改稿记录；另一个存 531 段事实资料。"
        },
        summary: {
          en: "My own AI writing knowledge base, split into two physically separate indexes. One holds my writing style, built from revision history. The other holds 531 passages of fact, embedded with BGE-M3. They are searched separately, so an old draft can lend its phrasing without its outdated facts.",
          zh: "我给自己搭的 AI 写作知识库，拆成两个物理隔离的库：一个存写作风格，来自改稿记录；一个存 531 段事实资料，用 BGE-M3 向量化。两边分开检索，旧稿可以借出句式，但不会带进过时的事实。"
        },
        facts: [
          {
            value: "531", fig: "f", label: { en: "passages of fact in their own index", zh: "段事实资料，单独成库" },
            gist: { en: "Facts kept apart", zh: "事实单独存放" },
            means: { en: "531 passages of fact live in their own index, so an old draft can never pass as a source.", zh: "531 段事实资料单独建库，旧稿不会被当成依据。" }
          },
          { value: "2", label: { en: "physically separate indexes", zh: "个物理隔离的索引" } }
        ],
        indexes: [
          { id: "style", name: { en: "Style index", zh: "风格库" }, holds: { en: "my revision history, how I write", zh: "改稿记录，我怎么写" } },
          { id: "fact", name: { en: "Fact index", zh: "事实库" }, holds: { en: "531 passages, what is true", zh: "531 段资料，什么是真的" } }
        ],
        window: {
          kind: "graph", ground: "honey", view: { ta: [.1, .95, .1], span: 4.65, az: -33, el: 33 },
          nodes: [
            { id: "ask", at: [-5.2, 2.0], size: [2.1, 1.4, 2.1], pigment: "vermilion", label: { en: "Question", zh: "问题" } },
            { id: "facts", at: [.5, 1.7], size: [4.6, 2.5, 3.0], shape: "cluster", count: 531, pigment: "viridian", fact: 0, label: { en: "Fact index", zh: "事实库" } },
            { id: "style", at: [-2.6, -3.2], size: [3.0, 1.7, 2.2], shape: "cluster", count: 12, pigment: "violet", label: { en: "Style index", zh: "风格库" } },
            { id: "draft", at: [5.2, -1.8], size: [2.8, 3.3, 1.3], shape: "screen", pigment: "cobalt", label: { en: "Draft", zh: "草稿" } }
          ],
          links: [["ask", "facts"], ["ask", "style"], ["facts", "draft"], ["style", "draft"]]
        },
        stack: ["Qdrant", "BGE-M3"],
        evidence: {
          level: "private",
          how: { en: "The bench ranks sample notes in your browser with keyword matching. The real indexes stay offline.", zh: "工作台在浏览器里用关键词匹配给示例笔记排序，真实的索引不上线。" }
        }
      },
      {
        id: "campus-meal",
        kind: "shipped",
        bench: "counter",
        room: {
          name: { en: "Field test", zh: "实战复盘" },
          headline: { en: "Seven deploys. {Still one step} {too many.}", zh: "{部署了七次，}{还是多了一步。}" },
          tone: "paper", side: "left", motif: "steps"
        },
        title: { en: "Campus Meal Picker", zh: "校园减脂选餐" },
        short: { en: "A shipped app and an honest retro", zh: "上线工具与诚实复盘" },
        status: { en: "Live", zh: "在线" },
        intro: {
          en: "I built a web app to pick my own canteen meals while losing weight, and deployed it seven times in a week. Then I tried it at the counter.",
          zh: "减脂期我给自己做了个选餐网页，一周部署了七次。然后我站到了食堂窗口前。"
        },
        summary: {
          en: "A lightweight web app I built to choose canteen meals during a fat-loss phase. It shipped, went through seven deploys in one week, and taught me that a tool used at a counter has to answer in one step.",
          zh: "为减脂期的自己做的轻量网页工具，帮我在食堂快速选餐。上线后一周部署七次，也让我明白：站在窗口前用的工具，必须一步给出答案。"
        },
        facts: [
          {
            value: "7", fig: "g", label: { en: "deploys in one week", zh: "次部署，一周之内" },
            gist: { en: "Fast iteration", zh: "改得快" },
            means: { en: "I used it myself and kept fixing what got in the way: seven deploys in one week.", zh: "自己边用边改，哪里别扭改哪里：一周部署 7 次。" }
          }
        ],
        window: { kind: "specimen", ground: "clay", view: { ta: [.35, 1.65, .15], span: 4.35, az: -27, el: 25 } },
        stack: ["Web app", "Vercel"],
        links: [
          { label: { en: "Open the live app", zh: "打开在线版" }, href: "https://my-campus-meal.vercel.app" }
        ],
        evidence: {
          level: "public",
          how: { en: "The app is live. Try it yourself.", zh: "应用在线，可以直接试。" }
        },
        retro: {
          shipped: {
            en: "Live, with seven deploys in a single week.",
            zh: "已上线，一周内部署 7 次。"
          },
          observed: {
            en: "Right before a meal, opening a browser and tapping filters is a step too many. Retention came in below what I expected.",
            zh: "饭前掏出浏览器、再点筛选，多了一步。留存低于我的预期。"
          },
          lesson: {
            en: "A tool you reach for every day has to go from intent to answer in one step.",
            zh: "每天都要用的工具，必须一步直达答案。"
          }
        }
      }
    ],

    offers: [
      {
        id: "video",
        service: { en: "Launch video", zh: "发布视频" },
        message: {
          en: "Hi Sun Ning, I’d like a launch video for [product].\n\nAudience  [who will watch]\nLength  [e.g. 15 seconds]\nFormats  [16:9 / 1:1 / 9:16]\nDue  [date]     Budget  [range]",
          zh: "孙柠你好，我想为「产品名」做一支发布视频。\n\n观众  [主要给谁看]\n时长  [例如 15 秒]\n画幅  [横屏 / 方屏 / 竖屏]\n交付  [日期]    预算  [范围]"
        },
        title: { en: "Programmatic launch & product videos", zh: "代码化产品发布视频" },
        tag: { en: "60fps · landscape, square and vertical", zh: "60fps · 横屏、方屏、竖屏" },
        body: {
          en: "Send me your interface and the one thing you want people to remember. I’ll time the typography and screen transitions to tell that story in each format.",
          zh: "给我产品界面和一句最想让人记住的话。我会把这句话拆成几个镜头，让文字、操作和转场在每种画幅里都踩准节奏。"
        },
        points: [
          { en: "One source → 16:9 · 1:1 · 9:16", zh: "一份源文件 → 16:9 · 1:1 · 9:16" },
          { en: "Crisp UI and typography", zh: "保留界面和文字的清晰细节" },
          { en: "Update copy and colours across formats", zh: "文案和配色可跨画幅同步更新" }
        ]
      },
      {
        id: "build",
        service: { en: "Product", zh: "产品开发" },
        message: {
          en: "Hi Sun Ning, I’d like to build [product].\n\nUsers  [who it’s for]\nProblem  [what slows them down]\nPlatform  [web / WeChat]\nDue  [date]     Budget  [range]",
          zh: "孙柠你好，我想做一个「产品名」。\n\n用户  [主要给谁用]\n问题  [现在最费劲的一步]\n平台  [网页 / 微信小程序]\n交付  [日期]    预算  [范围]"
        },
        title: { en: "Web apps & WeChat Mini Programs", zh: "网页应用与微信小程序" },
        tag: { en: "Prototype · build · test", zh: "原型设计 · 开发 · 测试" },
        body: {
          en: "Tell me which step costs your team the most time. I’ll turn it into a working prototype, then build and test the paths people use every day.",
          zh: "告诉我，团队每天在哪一步上最费时间。我会先把这一步做成能试用的原型，再把每天都要走的流程做完整、测一遍。"
        },
        points: [
          { en: "Scoped from a real bottleneck", zh: "从真实瓶颈出发定义范围" },
          { en: "Every release passes automated tests", zh: "每次上线都过自动化测试" },
          { en: "Runs lean on low-cost hosting", zh: "轻量运行，低成本部署" }
        ]
      },
      {
        id: "localize",
        service: { en: "Mandarin", zh: "中文配音" },
        message: {
          en: "Hi Sun Ning, I’d like a Mandarin version of [video].\n\nSource  [link or description]\nLength  [running time]\nScope  [script / voice / titles]\nDue  [date]     Budget  [range]",
          zh: "孙柠你好，我想为「片名」做中文版。\n\n原片  [链接或简介]\n时长  [原片长度]\n内容  [改编脚本 / 配音 / 字幕]\n交付  [日期]    预算  [范围]"
        },
        addon: true,
        title: { en: "Mandarin trailer localization & voiceover", zh: "中文预告片本地化与配音" },
        tag: { en: "Optional add-on · Simplified Chinese", zh: "可选附加 · 简体中文" },
        body: {
          en: "I adapt scripts for indie games and developer tools. I read the Mandarin lines against the footage, matching emphasis and pauses to the original edits.",
          zh: "我为独立游戏和开发者工具改编中文预告。先对着画面读一遍，调整中文的句长、重音和停顿，让台词和原片剪辑合拍。"
        },
        points: [
          { en: "Mandarin scripts timed to the cut", zh: "按剪辑节奏改写中文脚本" },
          { en: "Voiceover pauses set to the millisecond", zh: "配音停顿精确到毫秒" },
          { en: "Code-rendered Chinese kinetic type", zh: "代码渲染的中文动态字体" }
        ]
      }
    ],

    seeking: {
      en: "Also open to AI builder programs, open-source collaboration and campus ambassador roles.",
      zh: "同时欢迎 AI Builders 计划、开源协作与校园大使机会。"
    },

    mode: { en: "Remote · written briefs · recorded progress updates", zh: "远程合作 · 文字确认需求 · 录屏同步进度" }
  };

  // Helpers shared by every page (tiny on purpose).
  SN.ROOT = ROOT;
  SN.resolve = function (path) { return path ? new URL(path, ROOT).href : ""; };
  SN.project = function (id) {
    for (var i = 0; i < SN.projects.length; i++) if (SN.projects[i].id === id) return SN.projects[i];
    return null;
  };
  SN.link = function (id) {
    for (var i = 0; i < SN.links.length; i++) if (SN.links[i].id === id) return SN.links[i];
    return null;
  };
  // Pick the right language from a { en, zh } object; plain strings pass through.
  SN.t = function (v, lang) {
    if (v == null) return "";
    if (typeof v === "string" || typeof v === "number") return String(v);
    return v[lang] != null ? v[lang] : v.en;
  };
  // Timecode helper for the reel: frame → "SS:FF" at the reel's fps.
  SN.tc = function (frame, fps) {
    fps = fps || 60;
    var f = Math.max(0, Math.floor(frame)), s = Math.floor(f / fps), r = f % fps;
    return (s < 10 ? "0" : "") + s + ":" + (r < 10 ? "0" : "") + r;
  };

  // Language preference is shared by the switcher and every concept.
  SN.LANG_KEY = "sn-lang";
  SN.getLang = function () {
    try {
      var q = new URLSearchParams(location.search).get("lang");
      if (q === "en" || q === "zh") return q;
      var s = localStorage.getItem(SN.LANG_KEY);
      if (s === "en" || s === "zh") return s;
    } catch (e) { /* storage may be blocked; fall through */ }
    return "en";
  };
  SN.saveLang = function (lang) {
    try { localStorage.setItem(SN.LANG_KEY, lang); } catch (e) { /* ignore */ }
  };
  // Calls fn(lang) whenever another page (switcher, iframe, other tab) changes the language.
  SN.onExternalLang = function (fn) {
    window.addEventListener("storage", function (e) {
      if (e.key === SN.LANG_KEY && (e.newValue === "en" || e.newValue === "zh")) fn(e.newValue);
    });
    window.addEventListener("message", function (e) {
      if (e.origin !== location.origin && e.origin !== "null") return; // same-site frames only
      var d = e.data;
      if (d && d.type === "sn:lang" && (d.lang === "en" || d.lang === "zh")) fn(d.lang);
    });
  };
  SN.inFrame = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();

  window.SN = SN;
})();
