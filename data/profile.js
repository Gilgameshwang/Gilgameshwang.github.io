/*
 * Shared identity, contact information, evidence and the original spatial gallery.
 * The AI portfolio’s editorial order and case studies live in data/portfolio.js.
 *
 * Rules for this file (keep them — they are the point of the site):
 *   1. Facts only. No invented numbers, stars, testimonials or links.
 *   2. Every text field is bilingual: { en: "...", zh: "..." }.
 *   3. Client work stays anonymous: no company legal names, server IPs or personal names.
 *      (Say it by leaving them out — visitors don't need a sentence about what is withheld.)
 *   4. Media slots are empty strings until a real file exists. An empty slot never shows a
 *      debug notice: each concept renders a designed fallback (the voice "direction sheet"
 *      below), and switches to the real <video>/<audio> as soon as a path is filled in.
 *      Paths are relative to the site root, e.g. "media/motion-reel.mp4".
 *
 * Positioning (how the copy is weighted):
 *   ~90% — AI-native full-stack and 60fps programmatic / shader visual engineering: finds the
 *          real bottleneck, orchestrates frontier AI agents, holds the bar on feel and gates.
 *   ~10% — the edge: a broadcast-trained ear for millisecond timing and Mandarin prosody.
 *
 * Writing for visitors: every line should answer one of their questions — who is this,
 * what can they do for me, what have they shipped, why them. A figure may carry `gist`
 * and `means`: what the number means for a client, in plain words, with no jargon.
 *
 * Yearly: `person.age` and `person.study` (the year of study) change every autumn.
 *
 * To add a project, copy one object in `projects`, give it a new `id`, and fill the
 * fields you have. Optional fields can be left out; every concept skips what is missing.
 * Longer case copy (pitch / built / evidence) for the same id lives in data/portfolio.js.
 *
 * `stamp` is the one figure shown beside the title in lists.
 * `stage` is what the right-hand sheet shows while a project is on screen. No shader ever needs editing.
 *   image     any picture (add depth for a matching depth map), or
 *   video     any clip (add poster), or
 *   plate     a drawing from atelier/plates by name, or { nodes, links } for a diagram described in data
 *   widget    a demo from atelier/widgets by name — leave out for no demo
 *   caption   one line on what the drawing is showing
 *   optional  paper, accent (text-safe on that paper), pigments (ten oil colours; picked from the picture if missing),
 *             blueprint (dark ground, light pencil), cover (how much is painted on arrival, 0 to 1), fit, at, relief, optics
 * A project without `stage` still works: its own title, figures and tools are drawn as a diagram.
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
      age: 19,
      role: {
        en: "Product development & motion design",
        zh: "产品开发与动效设计"
      },
      headline: {
        en: "I build apps with AI and make launch videos with code.",
        zh: "我用 AI 开发产品，用代码制作发布视频。"
      },
      statement: {
        en: "I build full-stack products with AI agents, and real-time visuals built for 60 frames a second.",
        zh: "我调度 AI 智能体做全栈产品，也做 60 帧的实时视觉。"
      },
      field: {
        en: "AI-native full-stack & shader-driven visual engineering",
        zh: "AI 原生全栈与着色器视觉工程"
      },
      hook: {
        en: "Explore six projects, from a dual-index writing assistant to a client platform for practice and feedback.",
        zh: "从双库检索的写作助手，到为客户开发的课后听评平台，沿着展厅看看我的六个项目。"
      },
      study: {
        en: "Second-year undergraduate · Broadcasting & Hosting Arts",
        zh: "播音与主持艺术专业 · 本科大二在读"
      },
      method: {
        en: "I find the real bottleneck, hold a demanding bar on visual rhythm, product feel and automated engineering gates, and orchestrate frontier AI agents to ship production full-stack apps and 60fps code-driven video.",
        zh: "我先找到真正的瓶颈，对视觉节奏、产品手感与自动化工程门禁保持苛刻标准，再调度前沿 AI 智能体，交付可上线的全栈应用与 60fps 代码驱动视频。"
      },
      notCS: {
        en: "Not a CS major, and I don't hand-write low-level code. I scope the problem, direct the agents, hold the bar and own the release gate.",
        zh: "不是计算机科班，也不手写底层代码。我负责定义问题、调度智能体、守住标准，并对发布门禁负责。"
      },
      edge: {
        title: { en: "Broadcast-trained: I can hear when timing is off", zh: "播音主持科班：听得出节奏哪里不对" },
        short: { en: "Trained ear for timing & Mandarin prosody", zh: "对节奏与普通话韵律的专业听感" },
        body: {
          en: "I study Broadcasting & Hosting Arts, which trains the ear for rhythm, pause and Mandarin prosody. I point that ear at the pacing of 60fps motion and at directing synthetic voiceover.",
          zh: "我的专业是播音与主持艺术，训练的正是对节奏、停顿与普通话韵律的听感。我把这双耳朵用在 60fps 动效的节奏和 AI 配音的导演上。"
        },
        proof: {
          en: "Multiple competition awards · live stage & broadcast productions",
          zh: "多项赛事奖项 · 多场舞台与直播制作"
        }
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
          en: "First find the one problem that is really holding things back, then decide what to build — not a feature list.",
          zh: "先找到真正卡住你的那个问题，再决定做什么——而不是先列一堆功能。"
        }
      },
      {
        id: "rhythm",
        title: { en: "Rhythm is a requirement", zh: "节奏也是需求" },
        body: {
          en: "Timing, pacing and how a product feels are reviewed frame by frame, like any feature.",
          zh: "动效节奏和产品手感，和功能一样逐帧验收。"
        }
      },
      {
        id: "gates",
        title: { en: "Tests decide what ships", zh: "测试通过才上线" },
        body: {
          en: "I test the student and teacher workflows together, from the first submission to feedback on a second attempt.",
          zh: "从学生第一次提交、老师批改，到复练后再次收到反馈，我把两端连起来测试。"
        }
      },
      {
        id: "async",
        title: { en: "In writing, on record", zh: "白纸黑字，进度可查" },
        body: {
          en: "Requirements are agreed in writing and progress comes as screen recordings — check in any time, no meeting to schedule.",
          zh: "需求用文字确认，进度用录屏汇报——你随时可以查看，不必专门约会议。"
        }
      }
    ],

    pillars: [
      {
        id: "motion",
        title: { en: "Programmatic video", zh: "代码化视频" },
        tag: { en: "Remotion · 60fps · 16:9 / 1:1 / 9:16", zh: "Remotion · 60fps · 16:9 / 1:1 / 9:16" },
        body: {
          en: "Type a title and see it adapt to a website, a social feed and a vertical video. All three layouts share the same copy, colours and motion.",
          zh: "同一句标题，放到官网、信息流和竖屏视频里，怎么排才好看？输入一句话，试试三种画幅里的字形、配色和节奏。"
        }
      },
      {
        id: "delivery",
        title: { en: "AI-orchestrated full-stack delivery", zh: "AI 调度的全栈交付" },
        tag: { en: "Agents build · tests gate · I own the outcome", zh: "智能体施工 · 测试把关 · 我对结果负责" },
        body: {
          en: "I use AI to build the website, Mini Program and teacher console, then test how data moves between them.",
          zh: "我用 AI 搭建官网、小程序和教师后台，再用自动化测试检查数据能否在各端正确流转。"
        }
      },
      {
        id: "voice",
        title: { en: "Timing & Mandarin voice", zh: "节奏与普通话人声" },
        tag: { en: "Trained ear · prosody · synthetic speech", zh: "专业听感 · 韵律 · 合成语音" },
        body: {
          en: "A trained ear for pacing, stress and pause — applied to 60fps edits, synthetic speech and Mandarin voiceover.",
          zh: "对节奏、重音与停顿的专业听感——用在 60fps 剪辑、合成语音与普通话配音上。"
        }
      }
    ],

    projects: [
      {
        id: "motion-engine",
        stamp: { en: "60 fps render", zh: "60fps 成片" },
        kind: "engine",
        title: { en: "Programmatic Motion & Voice-Sync Engine", zh: "60fps 代码化音视频引擎" },
        short: { en: "Video as code: one edit, every format", zh: "代码写视频：改一处，全画幅更新" },
        status: { en: "In daily use — my most-used tool", zh: "高频自用中" },
        summary: {
          en: "A parametric motion component library built on Remotion — motion blur, spring-timed rhythm and a kit of standard camera moves — plus a cloud speech pipeline that aligns voice-over phrasing to the timeline at millisecond resolution. One source re-renders to 16:9, 1:1 and 9:16; it also powers my own AI and tech videos.",
          zh: "基于 Remotion 的参数化动效组件库——动态模糊、弹簧节奏与多套镜头标准件——外加一条云端语音管线，把配音的断句与停顿以毫秒级精度对齐到时间轴。同一份源文件可重新渲染为 16:9、1:1 与 9:16；我的个人 AI 科技视频也由它驱动。"
        },
        facts: [
          {
            value: "60fps", label: { en: "render target for every component", zh: "所有组件的渲染帧率" },
            gist: { en: "Crisp in every frame", zh: "每一帧都清晰" },
            means: { en: "Rendered frame by frame from code, so type and UI stay sharp, with no AI-video warping.", zh: "由代码逐帧渲染，文字和界面始终清晰，没有 AI 视频的变形。" }
          },
          {
            value: "10+", label: { en: "versions of the motion library, iterated on feel", zh: "版动效库迭代，只为手感" },
            gist: { en: "Tuned for feel", zh: "为手感反复打磨" },
            means: { en: "The motion library has been through more than ten versions, each one tuned for how it feels.", zh: "动效库迭代了 10 多版，每一版都只为手感。" }
          },
          {
            value: "9,198", label: { en: "organic plays on one early explainer video about knowledge bases", zh: "次自然播放——早期一条知识库科普视频" },
            gist: { en: "Made to be watched", zh: "做的视频有人看" },
            means: { en: "One early explainer about knowledge bases reached 9,198 plays with no paid promotion.", zh: "早期一条知识库科普视频，没有付费推广，自然播放 9,198 次。" }
          }
        ],
        features: [
          { en: "Motion blur", zh: "动态模糊" },
          { en: "Spring-timed rhythm", zh: "弹簧时序节奏" },
          { en: "Standard camera moves", zh: "镜头标准件" },
          { en: "Voice-over alignment", zh: "配音对齐" },
          { en: "16:9 · 1:1 · 9:16 from one source", zh: "一份源文件 → 16:9 · 1:1 · 9:16" }
        ],
        stack: ["Remotion (React)", "Cloud speech timing"],
        stage: {
          plate: "reel", widget: "motion", paper: "#dcdcd6", accent: "#a8280c", cover: .34,
          video: "arsenal/video/motion-reel-scrub.mp4", poster: "media/motion-reel-poster.jpg", strip: "arsenal/plates/reel-strip.jpg",
          pigments: { sky: "#2447a8", haze: "#f6d9a0", light: "#f3d49a", shade: "#2b4aa0", ground: "#e98a3c", groundShade: "#1f2f6e", ribbon: "#e23a17", ribbonShade: "#8a1626", second: "#1d3f9c", secondShade: "#121f52" },
          optics: { disperse: .3 },
          caption: {
            en: "One reel cut for three screens. Scrub it or set the spring, and the bench follows. Brush a frame to see the real picture.",
            zh: "同一支样片，三种画幅。拖动画面或调弹簧，剪辑台会同步变化。用光标刷过屏幕，就能看到真实画面。"
          }
        },
        evidence: {
          level: "public",
          how: {
            en: "The reel on this page is a real 60fps render from the engine.",
            zh: "本页的样片就是引擎真实渲染的 60fps 成片。"
          }
        },
        media: {
          video: "media/motion-reel.mp4",
          poster: "media/motion-reel-poster.jpg",
          // Normalised RMS of 152 equal windows from this reel's first audio channel.
          waveform: [29,9,0,0,1,100,6,1,0,42,21,9,28,37,34,61,30,16,0,0,4,32,0,0,0,32,6,0,0,37,11,0,0,43,45,19,9,4,2,0,0,0,0,2,1,50,100,69,14,9,7,78,51,55,60,51,63,48,65,50,49,15,0,36,25,31,0,1,1,28,54,31,7,4,4,3,2,2,1,1,1,1,1,1,72,68,40,11,27,4,1,0,0,0,0,0,1,2,18,81,98,26,24,8,6,5,4,3,2,2,2,1,1,25,43,49,31,3,0,0,0,0,0,0,0,0,33,39,50,27,1,0,0,0,0,0,1,38,43,53,59,15,6,55,41,13,10,8,6,5,3,2],
          // Measured from the rendered file: 1920×1080, 60fps, 1080 frames (18 s).
          reel: {
            fps: 60,
            frames: 1080,
            width: 1920,
            height: 1080,
            chapters: [
              { f: 0, title: { en: "Kinetic type", zh: "动态字体" } },
              { f: 360, title: { en: "Live render telemetry", zh: "实时渲染遥测" } },
              { f: 720, title: { en: "Parametric system", zh: "参数化系统" } },
              { f: 1005, title: { en: "End card", zh: "片尾" } }
            ]
          }
        }
      },
      {
        id: "voice-edu-platform",
        stamp: { en: "163/163 tests", zh: "163/163 项测试" },
        kind: "client",
        title: { en: "Practice & Feedback Platform", zh: "课后听评平台" },
        short: { en: "Paid: brand site + Mini Program + teacher console", zh: "付费项目：官网 + 小程序 + 教师后台" },
        status: { en: "Live in production", zh: "已正式上线" },
        client: {
          en: "An education studio",
          zh: "一家教育机构"
        },
        summary: {
          en: "A teaching studio needed a way to review practice between lessons. I built a WeChat Mini Program for students, a grading console for teachers and an HTTPS brand site. All three are live in production.",
          zh: "学生课后练习，老师怎么听到、怎么跟进？我为一家教育机构做了微信小程序、听评后台和官网。三端都已正式上线：学生提交录音，老师听评，下一次练习还能回看上次的反馈。"
        },
        surfaces: [
          { en: "Brand website", zh: "品牌官网" },
          { en: "WeChat Mini Program", zh: "微信小程序" },
          { en: "Teacher review console", zh: "教师多维听评后台" }
        ],
        facts: [
          {
            value: "163/163", label: { en: "automated smoke tests passed", zh: "项自动化冒烟测试全部通过" },
            gist: { en: "Feedback stays with the right take", zh: "每条评语都对应那一次练习" },
            means: { en: "All 163 automated smoke tests passed for the production deployment across the brand site, Mini Program and teacher console.", zh: "正式环境的 163 项自动化冒烟测试全部通过，覆盖品牌官网、小程序与教师后台。" }
          },
          {
            value: "<50MB", label: { en: "resident memory on a lightweight cloud host", zh: "轻量云主机上的常驻内存" },
            gist: { en: "Cheap to keep running", zh: "跑得轻，养得起" },
            means: { en: "The whole back end stays under 50 MB of memory, so a low-cost cloud host is enough.", zh: "整个后端常驻内存不到 50MB，一台低配云主机就够用。" }
          },
          {
            value: "3", label: { en: "surfaces: brand site · Mini Program · teacher console", zh: "个端：品牌站 · 小程序 · 教师后台" },
            gist: { en: "One person, end to end", zh: "一个人，三个端" },
            means: { en: "I built the brand site, WeChat Mini Program and teacher console.", zh: "品牌官网、微信小程序、教师后台，三个端由我负责开发。" }
          }
        ],
        stack: ["Node.js (native)", "SQLite · WAL", "WeChat Mini Program", "Static site"],
        stage: {
          plate: "ledger", widget: "practice", paper: "#d5dfd9", accent: "#9c2a0f", cover: .34,
          pigments: { sky: "#6fb6a4", haze: "#f7dcb0", light: "#f1b6a0", shade: "#1f6a5e", ground: "#e8cf8a", groundShade: "#17554f", ribbon: "#dd3b1b", ribbonShade: "#86152b", second: "#f0b429", secondShade: "#8a3d2a" },
          optics: { disperse: .3 },
          caption: {
            en: "Three surfaces around one record. Submit a take or send a grade, and the same row changes on the register.",
            zh: "三个端，共用一本记录。提交一次练习，或发出一个评级，簿子上对应的那一行就会变化。"
          }
        },
        evidence: {
          level: "partial",
          how: {
            en: "Live on HTTPS and in WeChat for the studio's own students and teachers. Client details stay private, so the sandbox here uses sample data.",
            zh: "已在 HTTPS 与微信端正式运行，供机构的学员和老师使用。客户信息不公开，这里的沙盒使用示例数据。"
          }
        }
      },
      {
        id: "voice-lab",
        stamp: { en: "240 ms pause", zh: "240ms 停顿" },
        kind: "experiment",
        title: { en: "Mandarin Prosody × Synthetic Voice", zh: "普通话韵律 × 合成语音" },
        short: { en: "Directing AI voices: pace, stress, pause", zh: "导演 AI 配音：节奏、重音、停顿" },
        summary: {
          en: "Directing cloud text-to-speech with a trained ear: pacing, stress and pause placement, set in milliseconds and judged line by line.",
          zh: "用专业听感导演云端合成语音：节奏、重音与停顿位置精确到毫秒，逐句把关。"
        },
        facts: [
          {
            value: "240ms", label: { en: "the dramatic pause in this example line", zh: "戏剧停顿，取自示例台词" },
            gist: { en: "Silence is directed too", zh: "停顿也要导演" },
            means: { en: "One held beat before the turn of a sentence, set by ear and written down in milliseconds.", zh: "句子转折前屏住的一拍，先用耳朵定，再写成毫秒。" }
          }
        ],
        stack: ["Cloud TTS", "Prosody direction", "Millisecond cue sheets"],
        stage: {
          plate: "score", widget: "cadence", paper: "#dadce5", accent: "#a12818", cover: .34,
          pigments: { sky: "#5b4bb4", haze: "#f6b79a", light: "#f3cdb0", shade: "#4a3fa3", ground: "#e88f79", groundShade: "#37307c", ribbon: "#e0361c", ribbonShade: "#84163a", second: "#f2b632", secondShade: "#8b3a5a" },
          optics: { disperse: .3 },
          caption: {
            en: "Pitch on a five-level staff, energy as terrain, time in milliseconds. Move the pause and the valley opens.",
            zh: "上面是五度标调的音高，下面是能量起伏，横轴是毫秒。拖动停顿，中间的谷地就会变宽。"
          }
        },
        evidence: {
          level: "private",
          how: { en: "Method shown as a direction sheet; recordings are not published.", zh: "以导演单展示方法；录音暂不公开。" }
        },
        media: {
          a: "", // e.g. "media/voice-a-reference.mp3" — my own read
          b: "", // e.g. "media/voice-b-synth.mp3" — the synthesized take
          aLabel: { en: "A · Reference read (human)", zh: "A · 真人参考朗读" },
          bLabel: { en: "B · Synthesized take", zh: "B · 合成版本" }
        },
        // Shown while media.a / media.b are empty: an example of how one line is directed
        // before synthesis. Illustrative timing for one line, not a measurement.
        spec: {
          label: { en: "Direction sheet · example line", zh: "导演单 · 示例台词" },
          note: {
            en: "How I direct one Mandarin line before synthesis: stress, pause length and pitch movement, in milliseconds. Play it to hear the timing as tones.",
            zh: "合成之前，我如何导演一句普通话台词：重音、停顿时长与音高走向，精确到毫秒。点播放，用音调听这句话的节奏。"
          },
          gloss: { en: "“One set of code, rendered for every screen.”", zh: "示例台词" },
          // w: syllable group · d: duration ms · gap: pause after (ms) · s: stressed · p: pitch [start, end] 0–1
          beats: [
            { w: "一套", d: 340, gap: 0, s: false, p: [0.55, 0.62] },
            { w: "代码", d: 430, gap: 240, s: true, p: [0.78, 0.42] },
            { w: "渲染到", d: 470, gap: 0, s: false, p: [0.5, 0.56] },
            { w: "每一块", d: 520, gap: 0, s: true, p: [0.66, 0.84] },
            { w: "屏幕", d: 560, gap: 420, s: false, p: [0.6, 0.18] }
          ]
        }
      },
      {
        id: "resilient-ops",
        stamp: { en: "34/34 guardrails", zh: "34/34 项护栏" },
        kind: "experiment",
        title: { en: "Roaming AI Workspace & Cost Breaker", zh: "AI 工作区漫游与账单熔断" },
        short: { en: "Encrypted workspace sync + cloud-bill breaker", zh: "加密同步的 AI 工作区 + 云账单熔断" },
        summary: {
          en: "A restic kit, AES-256 encrypted, that lets my AI development environment roam between computers, with deterministic guardrails on what agents may run and an automatic circuit breaker for cloud bills that has been drilled.",
          zh: "基于 restic（AES-256 加密）的跨电脑 AI 开发环境漫游套件，加上约束智能体操作的确定性护栏，以及实际演练过的云账单自动熔断。"
        },
        facts: [
          {
            value: "34/34", label: { en: "deterministic policy guardrail self-tests passed", zh: "项确定性策略护栏自测全部通过" },
            gist: { en: "Same command, same verdict", zh: "同一条命令，同一个结论" },
            means: { en: "Every rule that decides what an agent may run is checked by a fixed test. 34 of 34 pass.", zh: "每条决定智能体能否执行的规则，都有固定测试把关，34 项全部通过。" }
          },
          {
            value: "AES-256", label: { en: "encrypted workspace roaming with restic", zh: "加密，由 restic 漫游工作区" },
            gist: { en: "Move machines, keep the workspace", zh: "换电脑，不丢工作区" },
            means: { en: "Workspace snapshots are encrypted before they leave the machine.", zh: "工作区快照在离开本机之前就已加密。" }
          }
        ],
        stack: ["restic", "AES-256", "Policy guardrails"],
        stage: {
          plate: "circuit", widget: "ops", paper: "#d6dce0", accent: "#a12a10", blueprint: "#143049", cover: .34,
          pigments: { sky: "#0f2c4a", haze: "#ffb04a", light: "#5f8fae", shade: "#12283f", ground: "#3f6d8c", groundShade: "#0d1d2e", ribbon: "#ff4a22", ribbonShade: "#8a1626", second: "#ff9a2e", secondShade: "#1d3a56" },
          optics: { disperse: .3 },
          caption: {
            en: "The red line is an unattended job. A matching rule drops its pin across it, and the breaker cuts it at the cap.",
            zh: "红线是一个无人值守的任务。命中规则，对应的锁销就会落下挡住它；花到上限，熔断开关就会断开。"
          }
        },
        evidence: {
          level: "private",
          how: { en: "Personal infrastructure: described, not shown.", zh: "个人基础设施：只描述，不展示。" }
        }
      },
      {
        id: "dual-rag",
        stamp: { en: "531 passages", zh: "531 段资料" },
        kind: "experiment",
        title: { en: "Dual-Index Personal RAG", zh: "双库分离个人 RAG" },
        short: { en: "AI writing with style and facts kept apart", zh: "文风与事实分库的 AI 写作" },
        summary: {
          en: "My own AI writing knowledge base, split into two physically separate indexes: one holds my writing style, built from my revision history; the other holds 531 passages of fact. Style and facts are retrieved separately, so neither contaminates the other.",
          zh: "我给自己搭的 AI 写作知识库，拆成两个物理隔离的库：一个存写作风格（来自我的改稿记录），一个存 531 段事实资料。写作时文风和事实分开检索，互不污染。"
        },
        facts: [
          {
            value: "531", label: { en: "passages of fact, in their own index", zh: "段事实资料，单独成库" },
            gist: { en: "Facts kept apart", zh: "事实单独存放" },
            means: { en: "531 passages of fact live in their own index, apart from writing style, so neither contaminates the other.", zh: "531 段事实资料单独建库，与文风库物理隔离，两者互不污染。" }
          },
          { value: "2", label: { en: "physically separate indexes", zh: "个物理隔离的索引" } }
        ],
        indexes: [
          { id: "style", name: { en: "Style index", zh: "风格库" }, holds: { en: "my revision history — how I write", zh: "改稿记录——我怎么写" } },
          { id: "fact", name: { en: "Fact index", zh: "事实库" }, holds: { en: "531 passages — what is true", zh: "531 段——什么是真的" } }
        ],
        stack: ["Qdrant", "bge-m3"],
        stage: {
          plate: "vaults", widget: "rag", paper: "#dbdcd9", accent: "#a12814", cover: .34,
          pigments: { sky: "#8fd0ea", haze: "#ffd3a6", light: "#e07a72", shade: "#6e1f46", ground: "#e9c9a0", groundShade: "#4b2a4c", ribbon: "#e2361a", ribbonShade: "#84163a", second: "#4aa3cf", secondShade: "#163f73" },
          optics: { disperse: .3 },
          caption: {
            en: "Two vaults, one wall. The right one holds 531 points, one per passage. Merge the indexes and the wall comes down.",
            zh: "两个库，一堵墙。右边正好 531 个点，每段资料一个。把两个索引合并，墙就会降下来。"
          }
        },
        evidence: {
          level: "private",
          how: { en: "Personal system: architecture described, data not shown.", zh: "个人系统：只描述架构，不展示数据。" }
        }
      },
      {
        id: "campus-meal",
        stamp: { en: "7 deploys", zh: "7 次部署" },
        kind: "shipped",
        title: { en: "Campus Meal Picker", zh: "校园减脂选餐" },
        short: { en: "Shipped web app + honest retro", zh: "上线网页工具 + 诚实复盘" },
        status: { en: "Live", zh: "在线" },
        summary: {
          en: "A lightweight web app I built for myself to choose canteen meals during a fat-loss phase.",
          zh: "为减脂期的自己做的轻量网页工具，帮我在食堂快速选餐。"
        },
        facts: [
          {
            value: "7", label: { en: "deploys in one week", zh: "次部署迭代，一周之内" },
            gist: { en: "Fast iteration", zh: "改得快" },
            means: { en: "Used it myself and kept fixing what got in the way: seven deploys in one week.", zh: "自己边用边改，哪里别扭改哪里：一周部署 7 次。" }
          }
        ],
        stack: ["Web app", "Vercel"],
        links: [
          { label: { en: "Live app", zh: "在线体验" }, href: "https://my-campus-meal.vercel.app" }
        ],
        stage: {
          plate: "counter", widget: "meal", paper: "#dbdfd0", accent: "#992c0e", cover: .34,
          pigments: { sky: "#3f9fd0", haze: "#fbe6a8", light: "#f6d98c", shade: "#2f7a68", ground: "#9cc36a", groundShade: "#1f5f58", ribbon: "#e2411c", ribbonShade: "#8a1c26", second: "#f7c948", secondShade: "#c2543a" },
          optics: { disperse: .3 },
          caption: {
            en: "One bay for each deploy. Four red lamps for the four steps before an answer. The lamps never changed.",
            zh: "每个窗口是一次部署，四盏红灯是看到答案前的四步。七次部署，灯一盏没少。"
          }
        },
        evidence: {
          level: "public",
          how: { en: "Live app — try it yourself.", zh: "在线可用——可以直接试。" }
        },
        retro: {
          shipped: {
            en: "Shipped and live, iterated through seven deploys in a single week.",
            zh: "已上线，一周内部署迭代 7 次。"
          },
          observed: {
            en: "In real use, pulling out a browser and tapping filters right before a meal is one step too many. Retention came in below what I expected.",
            zh: "实测发现：饭前掏出浏览器、再点筛选，交互摩擦偏高；留存不如预期。"
          },
          lesson: {
            en: "A high-frequency tool has to be one step from intent to answer.",
            zh: "高频工具必须一步直达。"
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
        tag: { en: "Selective add-on · Simplified Chinese", zh: "精选附加 · 简体中文" },
        body: {
          en: "I adapt scripts for indie games and developer tools. I read the Mandarin lines against the footage, matching emphasis and pauses to the original edits.",
          zh: "我为独立游戏和开发者工具改编中文预告。先对着画面读一遍，调整中文的句长、重音和停顿，让台词和原片剪辑合拍。"
        },
        points: [
          { en: "Mandarin scripts timed to the cut", zh: "按剪辑节奏改写中文脚本" },
          { en: "Broadcast-grade Mandarin voiceover", zh: "广播级普通话配音" },
          { en: "Code-rendered Chinese kinetic type", zh: "代码渲染的中文动态字体" }
        ]
      }
    ],

    // Canvas states for the parts of the page that are not projects (same fields as projects[].stage).
    stage: {
      opening: {
        paper: "#d5dddd", accent: "#a5280f",
        pigments: { sky: "#176a78", haze: "#f4c667", light: "#eda94e", shade: "#3b3566", ground: "#ecc684", groundShade: "#24566a", ribbon: "#de3418", ribbonShade: "#8a1626", second: "#3fa9a6", secondShade: "#1f3566" },
        optics: { disperse: .5 },
        caption: {
          en: "A drafting arcade, computed on your GPU and drawn in graphite. Move the cursor to paint it.",
          zh: "一间制图长廊，由你的显卡现场计算，先用铅笔画出来。移动光标，就能给它上色。"
        }
      },
      closing: {
        image: "arsenal/plates/cycles-85mm-color.jpg", depth: "arsenal/plates/cycles-85mm-depth.jpg", fit: "cover", at: [.43, .60], pin: [.52, .52], relief: 1.6, cover: .34, paper: "#d8dcda", accent: "#992a11",
        pigments: { sky: "#5f7fc4", haze: "#ffd08a", light: "#e6a04a", shade: "#4a2418", ground: "#e9c078", groundShade: "#3a2418", ribbon: "#d8391e", ribbonShade: "#84162a", second: "#f2b04a", secondShade: "#6e2d1a" },
        optics: { focus: .22, aperture: .005, disperse: .4 },
        caption: {
          en: "The workbench: a Blender Cycles 85 mm render, redrawn in pencil and oil. Its depth map gives it relief.",
          zh: "工作台：一张 Blender Cycles 85mm 渲染图，改成了铅笔和油彩，立体感来自它的深度图。"
        }
      }
    },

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
  // The voice A/B pair is "ready" only when both files are set.
  SN.voiceReady = function () {
    var v = SN.project("voice-lab"), m = v && v.media;
    return !!(m && m.a && m.b);
  };
  // Timecode helper for the reel: frame → "SS:FF" at the reel's fps.
  SN.tc = function (frame, fps) {
    fps = fps || 60;
    var f = Math.max(0, Math.floor(frame)), s = Math.floor(f / fps), r = f % fps;
    return (s < 10 ? "0" : "") + s + ":" + (r < 10 ? "0" : "") + r;
  };

  // Direction sheet: lay a spec's beats on a millisecond timeline.
  SN.beatPlan = function (beats) {
    var t = 0, items = [];
    for (var i = 0; i < beats.length; i++) {
      var b = beats[i];
      items.push({ i: i, b: b, t0: t, t1: t + b.d });
      t += b.d + (b.gap || 0);
    }
    return { items: items, total: t };
  };
  // Voice the beats as soft tones (pitch follows each beat's contour, stress is louder).
  // Starts only from a user gesture. onFrame(ms, plan) runs every animation frame.
  SN.playBeats = function (beats, onFrame, onEnd) {
    var plan = SN.beatPlan(beats), AC = window.AudioContext || window.webkitAudioContext;
    var ctx = null, raf = 0, done = false, t0 = 0, start = performance.now() + 60;
    try { ctx = AC ? new AC() : null; } catch (e) { ctx = null; }
    if (ctx) {
      t0 = ctx.currentTime + 0.06;
      var hz = function (p) { return 140 * Math.pow(2, p * 1.5); };
      plan.items.forEach(function (it) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        var s = t0 + it.t0 / 1000, e = t0 + it.t1 / 1000, peak = it.b.s ? 0.2 : 0.1;
        o.type = "triangle";
        o.frequency.setValueAtTime(hz(it.b.p[0]), s);
        o.frequency.linearRampToValueAtTime(hz(it.b.p[1]), e);
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime(peak, s + 0.03);
        g.gain.setValueAtTime(peak, Math.max(s + 0.04, e - 0.07));
        g.gain.exponentialRampToValueAtTime(0.0001, e);
        o.connect(g); g.connect(ctx.destination);
        o.start(s); o.stop(e + 0.03);
      });
    }
    function now() { return ctx ? (ctx.currentTime - t0) * 1000 : performance.now() - start; }
    function finish() {
      if (done) return;
      done = true; cancelAnimationFrame(raf);
      if (ctx && ctx.close) setTimeout(function () { try { ctx.close(); } catch (e) { /* ignore */ } }, 250);
      if (onEnd) onEnd();
    }
    (function step() {
      if (done) return;
      var ms = Math.max(0, now());
      if (onFrame) onFrame(Math.min(ms, plan.total), plan);
      if (ms < plan.total) raf = requestAnimationFrame(step); else finish();
    })();
    return { stop: finish, plan: plan };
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
