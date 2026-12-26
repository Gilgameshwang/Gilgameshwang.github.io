/*
 * Shared identity, contact information, projects and evidence: the single source of truth.
 * Longer case-study copy for each project id lives in data/portfolio.js.
 *
 * Rules for this file (keep them — they are the point of the site):
 *   1. Facts only. No invented numbers, stars, testimonials or links.
 *   2. Every text field is bilingual: { en: "...", zh: "..." }.
 *   3. Client work stays anonymous: no company legal names, server IPs or personal names.
 *      (Say it by leaving them out — visitors don't need a sentence about what is withheld.)
 *   4. Media slots are empty strings until a real file exists. Paths are relative to the
 *      site root, e.g. "media/motion-reel.mp4".
 *
 * Positioning (how the copy is weighted):
 *   90% — AI-native full-stack plus 60fps and ray-traced visual engineering: finds the real
 *         bottleneck, directs frontier AI agents, and lets automated gates decide what ships.
 *   10% — a broadcast-trained ear for millisecond timing and Mandarin prosody.
 *   Never lead with "student"; never use microphone, lectern or recording-booth imagery.
 *
 * Writing for visitors: every line should answer one of their questions — who is this,
 * what can they do for me, what have they shipped, why them. A figure may carry `gist`
 * and `means`: what the number means for a client, in plain words, with no jargon.
 *
 * Yearly: `person.age` and `person.study` (the year of study) change every autumn.
 *
 * To add a project, copy one object in `projects`, give it a new `id`, and fill the
 * fields you have. Optional fields can be left out; every concept skips what is missing.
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
        en: "AI-native full-stack & visual engineering",
        zh: "AI 原生全栈与视觉工程"
      },
      headline: {
        en: "I build AI-native products, and the 60fps films that launch them.",
        zh: "我做 AI 原生产品，也用代码渲染它们的 60fps 发布片。"
      },
      hook: {
        en: "Full-stack apps, programmatic video and ray-traced visuals, built with AI agents and gated by tests. A broadcast-trained ear sets the timing, down to the millisecond.",
        zh: "全栈应用、代码化视频、光线追踪视觉，由我调度 AI 智能体完成，用自动化测试把关。节奏精确到毫秒，靠的是一双播音主持训练过的耳朵。"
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

    // Six slots, shown in this order everywhere (ring, reader, search, résumé, llms.txt).
    // Append a seventh object and it gets its own room, ring mark and reader row with no layout code.
    // `proof` names an interactive widget in js/proofs.js; leave it out and the room shows
    // `facts`, `features` and `retro` as an evidence sheet instead.
    projects: [
      {
        id: "motion-engine",
        kind: "engine",
        proof: "motion",
        nav: { en: "Motion engine", zh: "视频引擎" },
        title: { en: "Programmatic Motion & Voice-Sync Engine", zh: "60fps 代码化音视频引擎" },
        short: { en: "Video as code: one edit, every format", zh: "代码写视频：改一处，全画幅更新" },
        status: { en: "In daily use", zh: "高频自用中" },
        summary: {
          en: "A parametric motion library built on Remotion, with motion blur, spring-timed rhythm and a kit of standard camera moves. A cloud speech pipeline aligns voice-over phrasing to the timeline at millisecond resolution. One source renders to 16:9, 1:1 and 9:16.",
          zh: "基于 Remotion 的参数化动效组件库，含动态模糊、弹簧节奏与多套镜头标准件。云端语音管线把配音的断句与停顿以毫秒级精度对齐到时间轴。同一份源文件可渲染 16:9、1:1 与 9:16。"
        },
        facts: [
          {
            value: "60fps", label: { en: "render target for every component", zh: "所有组件的渲染帧率" },
            gist: { en: "Crisp in every frame", zh: "每一帧都清晰" },
            means: { en: "Rendered frame by frame from code, so type and UI stay sharp, with no AI-video warping.", zh: "由代码逐帧渲染，文字和界面始终清晰，没有 AI 视频的变形。" }
          },
          {
            value: "10+", label: { en: "versions of the motion library, iterated on feel", zh: "版动效库迭代，只为手感" },
            gist: { en: "Library versions, tuned for feel", zh: "版动效库，为手感反复打磨" },
            means: { en: "The motion library has been through more than ten versions, each one tuned for how it feels.", zh: "动效库迭代了 10 多版，每一版都只为手感。" }
          },
          {
            value: "9,198", label: { en: "organic plays on one early explainer video about knowledge bases", zh: "次自然播放，来自早期一条知识库科普视频" },
            gist: { en: "Organic plays on one early explainer", zh: "早期一条科普视频的自然播放" },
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
        stack: ["Remotion", "React", { en: "Spring physics", zh: "弹簧物理" }, { en: "Cloud speech timing", zh: "云端语音对时" }],
        evidence: {
          level: "public",
          how: {
            en: "The reel on this page is a real 60fps render from the engine.",
            zh: "本页的样片就是引擎真实渲染的 60fps 成片。"
          }
        },
        media: {
          video: "media/motion-reel.mp4",
          // Same 18 seconds, 1280×720, every frame a keyframe: used only while scrubbing.
          scrub: "arsenal/video/motion-reel-scrub.mp4",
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
              { f: 360, title: { en: "Live telemetry", zh: "实时遥测" } },
              { f: 720, title: { en: "Parametric system", zh: "参数化系统" } },
              { f: 1005, title: { en: "End card", zh: "片尾" } }
            ]
          }
        }
      },
      {
        id: "voice-edu-platform",
        kind: "client",
        proof: "grading",
        nav: { en: "Practice platform", zh: "听评平台" },
        title: { en: "Practice & Feedback Platform", zh: "课后听评平台" },
        short: { en: "In production: brand site + Mini Program + grading console", zh: "已上线：官网 + 小程序 + 听评后台" },
        status: { en: "Live in production", zh: "已正式上线" },
        client: {
          en: "An education studio",
          zh: "一家教育机构"
        },
        summary: {
          en: "A teaching studio needed a way to review practice between lessons. It now runs in production: an official HTTPS brand site, a live WeChat Mini Program where students submit takes, and a console where teachers grade them. Every review is bound to one take.",
          zh: "学生课后练习，老师怎么听到、怎么跟进？我为一家教育机构做了整套平台，现已正式上线：HTTPS 官网、学生提交练习的微信小程序，以及老师听评打分的后台。每条评语都绑定到当次练习。"
        },
        surfaces: [
          { en: "Official HTTPS brand site", zh: "HTTPS 品牌官网" },
          { en: "Live WeChat Mini Program", zh: "已上线的微信小程序" },
          { en: "Teacher grading console", zh: "教师听评后台" }
        ],
        facts: [
          {
            value: "163/163", label: { en: "automated smoke tests passed", zh: "项自动化冒烟测试通过" },
            gist: { en: "Automated smoke tests passed", zh: "自动化冒烟测试全部通过" },
            means: { en: "All 163 automated smoke tests pass. They cover cases such as a new take waiting for review while the previous grade stays visible.", zh: "163 项自动化冒烟测试全部通过。其中一项检查：复练提交后，旧评级仍可查看，新练习单独等待听评。" }
          },
          {
            value: "<50MB", label: { en: "resident memory in production", zh: "生产环境常驻内存" },
            gist: { en: "Resident memory, whole back end", zh: "整个后端的常驻内存" },
            means: { en: "The whole back end stays under 50 MB of resident memory, so a low-cost cloud host is enough.", zh: "整个后端常驻内存不到 50MB，一台低配云主机就够用。" }
          },
          {
            value: "3", label: { en: "live surfaces: brand site · Mini Program · teacher console", zh: "个已上线的端：官网 · 小程序 · 教师后台" },
            gist: { en: "Live surfaces, one builder", zh: "个端同时在线，一人开发" },
            means: { en: "I built the brand site, the WeChat Mini Program and the teacher console.", zh: "品牌官网、微信小程序、教师后台，三个端由我负责开发。" }
          }
        ],
        stack: ["Node.js", "SQLite WAL", { en: "WeChat Mini Program", zh: "微信小程序" }, { en: "HTTPS static site", zh: "HTTPS 静态站" }],
        evidence: {
          level: "partial",
          how: {
            en: "In production with the studio’s own students and teachers. The sandbox here applies the same version-binding rule to sample data.",
            zh: "平台由机构的学员和老师实际使用。这里的沙盒用示例数据演示同一条版本绑定规则。"
          }
        }
      },
      {
        id: "voice-lab",
        kind: "experiment",
        proof: "cadence",
        nav: { en: "Voice timing", zh: "语音节奏" },
        title: { en: "Mandarin Prosody × Synthetic Voice", zh: "普通话韵律 × 合成语音" },
        short: { en: "Directing cloud TTS in milliseconds", zh: "以毫秒为单位导演云端 TTS" },
        summary: {
          en: "I direct cloud TTS the way an editor cuts film: where the pause goes, how long it holds, which word takes the stress. Every value is set in milliseconds, then judged line by line with a broadcast-trained ear.",
          zh: "我像剪片子一样导演云端 TTS：停顿放在哪、停多久、重音落在哪个词。每个数值都精确到毫秒，再用播音主持训练出来的耳朵逐句把关。"
        },
        facts: [
          {
            value: "240ms", label: { en: "the directed pause in the example line", zh: "示例台词里的那一次停顿" },
            gist: { en: "One directed pause, one clear stress", zh: "一次停顿，让重音立住" },
            means: { en: "In the example line, 240 ms of silence after 代码 gives the second half somewhere to land.", zh: "示例台词在“代码”后停 240 毫秒，后半句才有落点。" }
          }
        ],
        stack: [{ en: "Cloud TTS", zh: "云端 TTS" }, { en: "SSML prosody", zh: "SSML 韵律" }, { en: "Millisecond timing", zh: "毫秒级节奏" }],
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
        // An example of how one line is directed before synthesis.
        // Illustrative timing for one line, not a measurement.
        spec: {
          label: { en: "Direction sheet · example line", zh: "导演单 · 示例台词" },
          note: {
            en: "How I direct one Mandarin line before synthesis: stress, pause length and pitch movement, in milliseconds.",
            zh: "合成之前，我如何导演一句普通话台词：重音、停顿时长与音高走向，精确到毫秒。"
          },
          gloss: { en: "“One set of code, rendered for every screen.”", zh: "一套代码，渲染到每一块屏幕。" },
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
        kind: "experiment",
        proof: "guardrail",
        nav: { en: "Guardrails", zh: "护栏与熔断" },
        title: { en: "Agent Guardrails, Roaming Workspace & Cost Breaker", zh: "智能体护栏、工作区漫游与账单熔断" },
        short: { en: "Policy hooks, encrypted roaming, cloud-bill cutoff", zh: "策略护栏 + 加密漫游 + 云账单熔断" },
        status: { en: "Personal infrastructure", zh: "个人基础设施" },
        summary: {
          en: "Three safety layers around my AI agents. Deterministic pre-tool and stop policies judge every command before it runs. restic roams the workspace between computers under AES-256 encryption. A billing cutoff stops runaway cloud spend, and I drill it instead of trusting the config.",
          zh: "给 AI 智能体加的三层保险。工具执行前与任务收尾时，由确定性策略逐条审查命令；restic 以 AES-256 加密，让工作区在几台电脑间漫游；云账单超限自动熔断，并且实际演练过，不只是配置好。"
        },
        facts: [
          {
            value: "34/34", label: { en: "policy guardrail self-tests passed", zh: "项策略护栏自测通过" },
            gist: { en: "Policy guardrail self-tests passed", zh: "策略护栏自测全部通过" },
            means: { en: "34 deterministic self-tests cover the pre-tool and stop policies: same input, same verdict, every run.", zh: "34 项确定性自测覆盖工具执行前与收尾两类策略：同样的输入，每次都得到同样的判定。" }
          },
          {
            value: "AES-256", label: { en: "restic-encrypted workspace snapshots", zh: "restic 加密的工作区快照" },
            gist: { en: "Encrypted workspace roaming", zh: "工作区加密漫游" },
            means: { en: "The development workspace moves between computers as encrypted restic snapshots.", zh: "开发环境以加密的 restic 快照在几台电脑之间迁移。" }
          }
        ],
        stack: [{ en: "Pre-tool and stop hooks", zh: "执行前与收尾钩子" }, "restic", "AES-256", { en: "Billing cutoff", zh: "账单熔断" }],
        evidence: {
          level: "private",
          how: { en: "Personal infrastructure. The bench here runs a sample policy set live in your browser.", zh: "个人基础设施。这里的试验台会在你的浏览器里实时运行一组示例策略。" }
        }
      },
      {
        id: "dual-rag",
        kind: "experiment",
        proof: "retrieval",
        nav: { en: "Dual-index RAG", zh: "双库检索" },
        title: { en: "Dual-Index Personal RAG", zh: "双库分离个人 RAG" },
        short: { en: "AI writing with style and facts kept apart", zh: "文风与事实分库的 AI 写作" },
        status: { en: "Personal writing tool", zh: "个人写作工具" },
        summary: {
          en: "My AI writing knowledge base is split into two physically separate indexes. One holds how I phrase things, built from my revision history. The other holds 531 passages of fact. Each is queried on its own, so an old turn of phrase can’t pass itself off as evidence.",
          zh: "我给自己搭的 AI 写作知识库，拆成两个物理隔离的索引：一个存我的措辞习惯，来自改稿记录；另一个存 531 段事实资料。两边分开检索，旧稿里的句子就没法冒充事实依据。"
        },
        facts: [
          {
            value: "531", label: { en: "passages of fact, in their own index", zh: "段事实资料，单独成库" },
            gist: { en: "Factual passages, in their own index", zh: "段事实资料，单独成库" },
            means: { en: "531 passages of fact live in their own index, apart from writing style, so neither contaminates the other.", zh: "531 段事实资料单独建库，与文风库物理隔离，两者互不污染。" }
          },
          {
            value: "2", label: { en: "physically separate indexes", zh: "个物理隔离的索引" },
            gist: { en: "Indexes, physically separate", zh: "个索引，物理隔离" },
            means: { en: "Style and facts sit in two separate Qdrant indexes and are never searched in one query.", zh: "文风与事实存在两个独立的 Qdrant 索引里，不会混在一次检索中。" }
          }
        ],
        indexes: [
          { id: "style", name: { en: "Style index", zh: "风格库" }, holds: { en: "my revision history: how I write", zh: "改稿记录：我怎么写" } },
          { id: "fact", name: { en: "Fact index", zh: "事实库" }, holds: { en: "531 passages: what is true", zh: "531 段资料：什么是真的" } }
        ],
        stack: ["Qdrant", "bge-m3", { en: "Split retrieval", zh: "分库检索" }],
        evidence: {
          level: "private",
          how: { en: "The private indexes stay offline. The inspector here searches public sample notes in your browser.", zh: "私人索引不上线。这里的检视器在你的浏览器里检索公开的示例笔记。" }
        }
      },
      {
        id: "campus-meal",
        kind: "shipped",
        proof: "postmortem",
        nav: { en: "Meal picker", zh: "选餐工具" },
        title: { en: "Campus Meal Picker", zh: "校园减脂选餐" },
        short: { en: "Shipped web app + honest retro", zh: "上线网页工具 + 诚实复盘" },
        status: { en: "Live", zh: "在线" },
        summary: {
          en: "A lightweight web app I built for myself to choose canteen meals during a fat-loss phase. I deployed it seven times in one week, then took it to the counter and found where the real friction was.",
          zh: "减脂期给自己做的轻量网页工具，帮我在食堂快速选餐。一周里部署了七次，拿到窗口前一试，才发现真正费劲的是打开它。"
        },
        facts: [
          {
            value: "7", label: { en: "deploys in one week", zh: "次部署迭代，一周之内" },
            gist: { en: "Deploys in one week", zh: "次部署，一周之内" },
            means: { en: "Used it myself and kept fixing what got in the way: seven deploys in one week.", zh: "自己边用边改，哪里别扭改哪里：一周部署 7 次。" }
          }
        ],
        stack: [{ en: "Web app", zh: "网页应用" }, "Vercel"],
        links: [
          { label: { en: "Open the live app", zh: "打开在线应用" }, href: "https://my-campus-meal.vercel.app" }
        ],
        evidence: {
          level: "public",
          how: { en: "Live app: try it yourself.", zh: "在线可用，可以直接试。" }
        },
        // Seven deploys, then the field test. Add `note: { en, zh }` to a deploy to describe that release.
        deploys: [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }, { n: 5 }, { n: 6 }, { n: 7 }],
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
          },
          next: {
            en: "If I build the next version, the first screen opens with a recommendation.",
            zh: "如果再做一版，打开的第一屏就是推荐。"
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
  // Run the beats as a silent millisecond clock. onFrame(ms, plan) runs every animation frame
  // and onBeat(item) once per syllable group, so the caller can attach recorded foley.
  SN.playBeats = function (beats, onFrame, onEnd, onBeat) {
    var plan = SN.beatPlan(beats), raf = 0, done = false, next = 0, start = performance.now() + 60;
    function finish() {
      if (done) return;
      done = true; cancelAnimationFrame(raf);
      if (onEnd) onEnd();
    }
    (function step() {
      if (done) return;
      var ms = Math.max(0, performance.now() - start);
      while (next < plan.items.length && plan.items[next].t0 <= ms) { if (onBeat) onBeat(plan.items[next]); next++; }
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
