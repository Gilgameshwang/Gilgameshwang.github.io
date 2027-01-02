/*
 * The one source of truth for sunning.dev: identity, contact, evidence, projects and offers.
 * Sample data for the interactive benches lives in data/samples.js.
 *
 * Rules for this file:
 *   1. Facts only. No invented numbers, stars, testimonials or links.
 *   2. Every text field is bilingual: { en: "...", zh: "..." }.
 *   3. Client work is described as "an education studio". No personal names, no prices, no server IPs, and no link
 *      except the client's public brand site. (Say it by leaving things out. Visitors don't need a sentence about it.)
 *   4. Media paths are relative to the site root, e.g. "media/motion-reel.mp4".
 *
 * Adding a project
 *   Copy one object in `projects`, give it a new lowercase id, and fill the fields you have.
 *   Its room or its place on a shelf, its wall pictures, directory tile and details are generated
 *   from that object, in array order. Only `id`, `title`, `summary` and `wing` are required. Useful extras:
 *     wing           an id from `wings`. Works of one wing stand next to each other in the array
 *     short, intro   one line for lists, and the two sentences beside the bench       (fall back to summary)
 *     cover          a real picture for the directory, the drawer and the résumé      (falls back to the painted drawing)
 *     room.name      short name for the portal, the shelf and the plaque (falls back to title)
 *     room.headline  the sentence on the wall, "{…}" keeps words together (falls back to title)
 *     room.tone      "mist" | "paper" | "ink"                         (falls back to paper)
 *     room.side      "right" | "left": which side the bench hangs on  (falls back to right, a shared room has its own)
 *     room.motif     what the room's portal and walls are built from. A shared room wears that of the piece on show. Counted ones read the first number in
 *                    `facts`: tests (a lamp per test) | checks (a gate per check) | steps (a step per deploy) |
 *                    points (a point per passage) | stations (a stop on the route). Others: film | wave | strata |
 *                    windows | stitch | bristle | squares | frames | none
 *     room.count     the number a counted motif reads, when it isn't the first fact
 *     window         the drawing this project hangs on the corridor wall and in the atelier (shader-window/scene.js):
 *                      { kind: "video", poster, frames }   a stack of film frames
 *                      { kind: "image", src }              one picture, drawn from its own edges
 *                      { kind: "graph", nodes, links }     blocks joined by conduits
 *                      { kind: "relief" }                  ground, water and blocks in layers
 *                      { kind: "panels", srcs }            several pictures standing side by side
 *                      { kind: "specimen" }                type cut from the title and facts
 *                    plus `ground`, what the board is painted with, and `view`, the camera. Without it the
 *                    specimen is used. After a change run scripts/bake-gallery.mjs to paint the wall pictures again.
 *     bench          an id registered in benches.js; without one the room shows a proof sheet
 *                    built from facts, features and media. Four benches show media instead of an exercise:
 *                      screening   media.screen: a film or a set of stills, its scenes and three notes
 *                      survey      media.light, .flights, .stills, with the map layers in data/survey.js
 *                      passes      media.passes: one shot, scrubbed through its shader passes
 *                      ledger      also reads media.surfaces, the captures of the shipped product
 *     media.screen.slot  paths of a film that isn't published yet. Until one exists in media/ the stills are shown. Once
 *                    it does, run scripts/portfolio.mjs: it lists the file in data/slots.js and the film takes over
 *     provenance     { live, demo }: what is in production, and which data on the bench is simulated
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
    updated: "2027-01",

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
        en: "Thirteen works hang ahead, in a walk of seven stops. At the last one, tell me about your project.",
        zh: "前面挂着十三件作品，一共七站。走到最后一站，聊聊你的项目。"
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

    /* The collection hangs in four wings. Every project names one in `wing`, and projects of one wing sit next to each
       other in `projects`. The corridor, the directory and the résumé all follow this list.
       A project gets a room of its own unless its wing has a `room`: then the whole wing shares that one, with one piece
       out at a time and the rest on a shelf below it. That keeps the walk short however many works there are. */
    wings: [
      { id: "client", name: { en: "Shipped client work", zh: "客户交付" }, short: { en: "Client work", zh: "客户交付" }, line: { en: "In use by a real client today.", zh: "客户正在使用的产品与影片。" } },
      { id: "twin", name: { en: "Real-time 3D and GIS", zh: "实时三维与地理数据" }, short: { en: "3D and GIS", zh: "三维与 GIS" }, line: { en: "A campus you can walk, checked from orbit.", zh: "可以走进去的校园，用公开卫星数据校准。" } },
      { id: "cinema", name: { en: "Procedural and path-traced cinema", zh: "程序化与光追影像" }, short: { en: "Cinema", zh: "影像" }, line: { en: "Shader films, painted light and macro studies.", zh: "着色器短片、光影绘画与微距习作。" },
        room: { name: { en: "Screening room", zh: "放映厅" }, side: "right", tone: "ink" } },
      { id: "bench", name: { en: "Engineering benches", zh: "可交互的工程" }, short: { en: "Engineering", zh: "工程" }, line: { en: "Five systems you can operate with your own hands.", zh: "五套可以亲手操作的系统。" },
        room: { name: { en: "Workbench", zh: "工作台" }, side: "right", tone: "paper" } }
    ],
    // The atelier stands behind this wing.
    easel: "cinema",

    projects: [
      {
        id: "voice-edu-platform",
        wing: "client",
        kind: "client",
        bench: "ledger",
        room: {
          name: { en: "Client platform", zh: "听评平台" },
          headline: { en: "Every grade {stays with its take.}", zh: "{每条评语，}{都跟着那一次练习。}" },
          tone: "paper", side: "left", motif: "tests"
        },
        title: { en: "Practice & Feedback Platform", zh: "课后听评平台" },
        short: { en: "Brand site, Mini Program and grading console, live", zh: "官网、小程序、听评后台，已上线" },
        cover: "media/platform-website.webp",
        status: { en: "In production, used every day over HTTPS", zh: "生产环境每日使用，全程 HTTPS" },
        client: { en: "An education studio", zh: "一家教育机构" },
        intro: {
          en: "A teaching studio needed to hear practice between lessons. I built the brand site, the WeChat Mini Program students submit from, and the console teachers grade in. All three are in use every day.",
          zh: "一家教育机构想在两节课之间听到学生的练习。我做了品牌官网、学生提交练习的微信小程序，以及老师打分的听评后台。三个端每天都在使用。"
        },
        summary: {
          en: "A teaching studio needed to hear practice between lessons. I built three surfaces that share one record: the studio’s brand site, a WeChat Mini Program where students submit takes, and a grading console for teachers. All three are in production over HTTPS: real students submit homework and teachers grade it daily. Each grade is bound to one take, and every recording carries a 9-axis radar that is compared with four weeks earlier.",
          zh: "一家教育机构想在两节课之间听到学生的练习。我做了共用一份记录的三个端：品牌官网、学生提交练习的微信小程序、老师打分的听评后台，三端都已通过 HTTPS 投入正式使用，真实学员提交作业，老师每天听评。每条评级只绑定一次练习，每条录音都附一张 9 维雷达，并和四周前对比。"
        },
        surfaces: [
          { en: "Brand website, public over HTTPS and ICP-registered", zh: "品牌官网，HTTPS 访问，已完成 ICP 备案" },
          { en: "WeChat Mini Program, approved and live", zh: "微信小程序，已过审上线" },
          { en: "Teacher grading console, in daily use", zh: "教师听评后台，每日使用" }
        ],
        facts: [
          {
            value: "164/164", fig: "a", label: { en: "automated smoke and contract checks passing", zh: "项自动化冒烟与契约检查全部通过" },
            gist: { en: "Every release clears the same gate", zh: "每次发布都过同一道门禁" },
            means: { en: "164 automated smoke and contract checks cover the workflow from a first submission to a second review. All of them pass.", zh: "164 项自动化冒烟与契约检查，从第一次提交一直走到复练听评，全部通过。" }
          },
          {
            value: "9", label: { en: "axes on the diagnostic radar for each recording", zh: "个维度的诊断雷达，每条录音一张" },
            means: { en: "Every recording gets a 9-axis diagnostic radar, compared with the same student four weeks earlier.", zh: "每条录音都有一张 9 维诊断雷达，并和同一位学生四周前的表现对比。" }
          },
          {
            value: "54", label: { en: "quick-comment chips across levels S1 to S6", zh: "条结构化快评，覆盖 S1–S6" },
            means: { en: "54 structured quick comments cover levels S1 to S6, so a teacher can give specific feedback without typing it.", zh: "54 条结构化快评覆盖 S1–S6 各个等级，老师点选就能给出具体反馈。" }
          },
          {
            value: "108", label: { en: "graded exercises in the practice bank", zh: "道分级练习组成题库" },
            means: { en: "108 graded exercises in three dimensions, voice, articulation and expression, from S1 to S6.", zh: "108 道分级练习，分发声、发音、表达三个维度，从 S1 到 S6。" }
          },
          {
            value: "<50 MB", fig: "f", label: { en: "resident memory in production", zh: "生产环境常驻内存" },
            gist: { en: "Cheap to keep running", zh: "跑得轻，养得起" },
            means: { en: "The back end, Node.js with SQLite in WAL mode, stays under 50 MB of memory, so a low-cost cloud host is enough.", zh: "后端是 Node.js 加 SQLite WAL，常驻内存不到 50MB，一台低配云主机就够用。" }
          },
          {
            value: "3", fig: "d", label: { en: "surfaces live: brand site, Mini Program, console", zh: "个端已上线：官网、小程序、后台" },
            gist: { en: "One person, end to end", zh: "一个人，三个端" },
            means: { en: "Brand site, WeChat Mini Program and teacher console, all live and all built by me.", zh: "品牌官网、微信小程序、教师后台都已上线，全部由我开发。" }
          }
        ],
        // shown on the bench, in the drawer and on the résumé. Both halves are required wherever the bench appears
        provenance: {
          live: {
            en: "The WeChat Mini Program, brand website and teacher grading console are in active production use over HTTPS. Real students submit homework, and teachers grade it daily.",
            zh: "微信小程序、品牌官网和教师听评后台都已通过 HTTPS 投入正式使用，真实学员提交作业，老师每天听评。"
          },
          demo: {
            en: "Every pre-loaded take, score and ledger entry on this bench is simulated demo data. Real student recordings and evaluations stay strictly private.",
            zh: "工作台里预先放好的练习、评级和记录全部是模拟演示数据。真实学员的录音与评价严格保密。"
          }
        },
        // captures of the real product, with names, phone numbers and figures about money removed
        media: {
          surfaces: {
            site: { clip: "media/platform-website.mp4", poster: "media/platform-website.webp" },
            app: { clip: "media/platform-miniprogram.mp4", poster: "media/platform-miniprogram.webp" },
            desk: { still: "media/platform-console.webp" },
            map: { still: "media/platform-map.webp" },
            tour: { clip: "media/platform-tour.mp4", poster: "media/platform-tour.webp", seconds: 14.4 }
          }
        },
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
            en: "The brand site is public. The Mini Program and the console serve the studio’s own students and teachers, so the bench shows screen captures of the real product next to a simulated workflow.",
            zh: "品牌官网可以直接访问。小程序与后台服务于机构自己的学员和老师，所以工作台把真实产品的录屏和一套模拟流程放在一起。"
          }
        }
      },
      {
        id: "chinatour-promo-v2",
        wing: "client",
        kind: "client",
        bench: "screening",
        cover: "media/tour-map.webp",
        room: {
          name: { en: "Tour film", zh: "巡讲宣传片" },
          headline: { en: "Seven live chants, {one beat.}", zh: "{七地现场齐诵，}{踩在同一拍上。}" },
          tone: "ink", side: "right", motif: "stations", count: 52
        },
        title: { en: "China Outreach Tour Promo Film V2", zh: "中国行宣传片 V2" },
        short: { en: "A 58-second client film, accepted and live", zh: "58 秒客户成片，已验收上线" },
        status: { en: "Accepted by the client, live on their homepage", zh: "客户已验收，正在其官网首页播放" },
        client: { en: "An education studio", zh: "一家教育机构" },
        intro: {
          en: "A 58-second film about a speech-training tour. Footage shot in four provinces plays over a 3D relief map of China and a wall of 32 screens.",
          zh: "一支讲语言公益巡讲的 58 秒短片。四个省份的实拍素材，铺在三维中国地形图和 32 块屏幕组成的影像墙上。"
        },
        summary: {
          en: "A promo film for the same education studio’s outreach tour. Real on-site footage from four provinces is set against a 3D relief map of China and a cathedral-like wall of 32 screens. Seven live chants, recorded in different provinces, are aligned to one beat. The client accepted it and runs it on their homepage.",
          zh: "为同一家教育机构的巡讲活动制作的宣传片。四个省份的现场实拍，放进三维中国地形图和 32 屏环形影像墙。七段在不同省份录下的现场齐诵，全部对齐到同一个节拍。客户已验收，正在官网首页播放。"
        },
        facts: [
          { value: "58.0 s", label: { en: "finished film, 1080p60 master", zh: "成片时长，1080p60 母版" }, means: { en: "The master is 1920×1080 at 60fps, mixed to −14 LUFS.", zh: "母版为 1920×1080、60fps，响度 −14 LUFS。" } },
          { value: "7", label: { en: "live chants aligned to one beat", zh: "段现场齐诵对齐同一节拍" }, means: { en: "Seven chants recorded live in different provinces land on the same beat.", zh: "七段在不同省份录下的齐诵，落在同一个拍点上。" } },
          { value: "32", label: { en: "screens on the video wall", zh: "块屏幕组成影像墙" }, means: { en: "The tour’s own footage fills a wall of 32 screens around the relief map.", zh: "巡讲实拍素材铺满地形图四周的 32 块屏幕。" } },
          { value: "52", label: { en: "tour stops, shown in the film", zh: "站巡讲足迹，片中呈现" }, means: { en: "The tour’s own figures on screen: 52 stops in 12 provinces, 48 schools, 126 training sessions and 21,200+ teachers and students.", zh: "片中呈现的巡讲数据：12 个省份 52 站、48 所学校、126 场培训，惠及师生 21,200 余人。" } }
        ],
        features: [
          { en: "Real footage from four provinces", zh: "四个省份的现场实拍" },
          { en: "3D relief map of China", zh: "三维中国地形图" },
          { en: "Wall of 32 screens", zh: "32 屏环形影像墙" },
          { en: "On-screen figures set in 3D type", zh: "立体字呈现的巡讲数据" }
        ],
        stack: ["3D relief map", "Motion graphics", "Beat-aligned edit", "−14 LUFS master"],
        evidence: {
          level: "public",
          how: {
            en: "The whole film plays here, and it runs on the client’s homepage.",
            zh: "完整成片可以直接播放，客户的官网首页也在用它。"
          }
        },
        window: { kind: "video", poster: "media/tour-map.webp", ground: "brass", view: { ta: [2.0, 1.5, .5], span: 4.95, az: -34, el: 26 } },
        media: {
          screen: {
            tag: { en: "Full film, 58 s", zh: "完整成片，58 秒" },
            clip: "media/tour-film.mp4", poster: "media/tour-map.webp", seconds: 58, sound: true,
            scenes: [
              { t: 2, still: "media/tour-routes.webp", label: { en: "The map opens", zh: "地图展开" } },
              { t: 6, still: "media/tour-hall.webp", label: { en: "Four provinces", zh: "四省实拍" } },
              { t: 20, still: "media/tour-numbers.webp", label: { en: "The figures", zh: "巡讲数据" } },
              { t: 38, still: "media/tour-chants.webp", label: { en: "Seven chants", zh: "七地齐诵" } },
              { t: 48, still: "media/tour-wall.webp", label: { en: "One wall", zh: "汇成一面墙" } }
            ],
            notes: [
              { k: { en: "Footage", zh: "素材" }, v: { en: "Shot on site in four provinces.", zh: "四个省份现场实拍。" } },
              { k: { en: "Sound", zh: "声音" }, v: { en: "Seven chants from different rooms, moved onto one beat.", zh: "七个现场的齐诵，逐段挪到同一个节拍上。" } },
              { k: { en: "Delivery", zh: "交付" }, v: { en: "1080p60 master and a light 720p60 stream for the homepage.", zh: "1080p60 母版，另有给首页用的 720p60 轻量版。" } }
            ]
          }
        }
      },
      {
        id: "campus-twin",
        wing: "twin",
        kind: "engine",
        bench: "survey",
        cover: "media/campus-day.webp",
        room: {
          name: { en: "Campus twin", zh: "校园孪生" },
          headline: { en: "A campus, {checked from orbit.}", zh: "{一座校园，}{用卫星数据校准。}" },
          tone: "mist", side: "left", motif: "strata",
          // ICESat-2 heights along the track on this bench, in decimetres, model-relative, south to north
          profile: [-12,-11,-16,14,30,33,39,44,46,51,54,62,72,30,27,41,57,59,68,71,71,74,77,81,80,85,85,82,84,86,96,102,103,104,106,102,104,107,110,143,141,143,164,164,160,170,183,194,192,192]
        },
        title: { en: "Xinyu University 3D WebGL2 Digital Twin & Multi-Source GIS Calibration (XYU23)", zh: "新余学院三维数字孪生与多源遥感建模校准数据集 (XYU23)" },
        short: { en: "A walkable campus, calibrated with open satellite and laser data", zh: "可以走进去的校园，用公开卫星与激光数据校准" },
        status: { en: "Live demo, version 23", zh: "在线可访问，第 23 版" },
        intro: {
          en: "A whole university campus you can walk through in a browser. Its buildings and terrain are checked against satellite images, open footprints and two laser altimeters.",
          zh: "一整座大学校园，打开浏览器就能走进去。建筑和地形用卫星影像、公开建筑轮廓和两套激光测高数据逐一核对。"
        },
        summary: {
          en: "A digital twin of Xinyu University in WebGL2, taken from V1 to V23 between 25 December 2026 and 2 January 2027. You can walk it in first or third person, or fly over it. The light is baked offline: 85.28 million ambient-occlusion rays packed into 163 KiB. Buildings and terrain are calibrated against five Sentinel-2 scenes, the CMAB, CBRA and GBA footprint sets, the FABDEM terrain model, and ICESat-2 and GEDI laser altimetry, all of it public data.",
          zh: "用 WebGL2 做的新余学院数字孪生，从 2026 年 12 月 25 日到 2027 年 1 月 2 日迭代了 23 版。可以用第一人称、第三人称行走，也可以飞到空中俯瞰。光照离线烘焙：8528 万条环境光遮蔽光线，压缩成 163 KiB。建筑与地形用五景 Sentinel-2 影像、CMAB / CBRA / GBA 建筑轮廓、FABDEM 地形以及 ICESat-2 和 GEDI 激光测高数据校准，全部来自公开数据。"
        },
        facts: [
          {
            value: "85.28M", fig: "b", label: { en: "light rays baked into 163 KiB", zh: "条光线烘焙进 163 KiB" },
            gist: { en: "Heavy work, done beforehand", zh: "重活提前算完" },
            means: { en: "85.28 million ambient-occlusion rays are computed offline and packed into 163 KiB, so the page stays light.", zh: "8528 万条环境光遮蔽光线离线算完，压进 163 KiB，页面依然很轻。" }
          },
          { value: "59.4 fps", label: { en: "sustained on a GTX 1050 Ti", zh: "GTX 1050 Ti 上持续帧率" }, means: { en: "Measured over a ten-second pan on an entry-level GTX 1050 Ti.", zh: "入门级 GTX 1050 Ti 上，连续平移 10 秒实测。" } },
          { value: "2,940", label: { en: "procedural seasonal trees", zh: "棵程序化四季树木" }, means: { en: "2,940 trees change with the season, over 22,540 clusters of fallen leaves on the plazas.", zh: "2,940 棵树随季节变化，广场上还有 22,540 簇落叶。" } },
          { value: "66", label: { en: "doors and plazas you can enter", zh: "处可以走进的门与广场" }, means: { en: "66 building and plaza portals, in first person, third person or from the air.", zh: "66 处建筑与广场入口，可用第一人称、第三人称或飞行视角进入。" } },
          { value: "84", label: { en: "anisotropic 3D Gaussians", zh: "个各向异性三维高斯" }, means: { en: "84 anisotropic 3D Gaussians are placed among the meshes.", zh: "84 个各向异性三维高斯，和网格放在同一个场景里。" } }
        ],
        features: [
          { en: "First person, third person and aerial flight", zh: "第一人称、第三人称与飞行视角" },
          { en: "Day, overcast and night light", zh: "白天、阴天与夜晚三种光照" },
          { en: "Calibration layers you can switch on the bench", zh: "工作台上可以逐层开关的校准数据" }
        ],
        stack: ["WebGL2", "Offline AO baking", "3D Gaussians", "Sentinel-2", "FABDEM", "ICESat-2", "GEDI"],
        links: [
          { label: { en: "Walk the campus", zh: "走进校园" }, href: "https://sunning.dev/campus-webgl-twin/" },
          { label: { en: "Source", zh: "源代码" }, href: "https://github.com/Gilgameshwang/campus-webgl-twin" }
        ],
        evidence: {
          level: "public",
          how: {
            en: "The twin is live and its source is public. The bench shows the calibration layers themselves. They are estimates from public data, not a ground survey.",
            zh: "孪生在线可访问，源代码公开。工作台展示的就是校准用的数据图层，它们是公开数据推得的估计值，不是实地测绘。"
          }
        },
        // FABDEM heights in whole metres, 11 cells by 13 from the north-west, and the centres of the modelled buildings
        window: { kind: "relief", cells: [11, 13], heights: [94,92,93,94,97,96,93,88,86,86,88,103,99,99,99,99,98,95,94,89,86,85,105,99,99,98,96,94,92,90,88,86,84,100,99,97,96,95,93,91,89,87,85,83,97,95,94,95,97,94,90,88,86,85,82,95,93,90,87,91,93,88,87,85,84,82,92,91,90,89,84,88,87,84,83,82,81,90,90,89,88,84,85,85,84,81,81,80,88,88,87,86,85,84,84,82,81,80,79,89,84,82,83,82,82,82,81,79,77,76,87,85,82,81,79,80,80,78,77,76,75,84,84,81,79,78,78,78,77,76,74,72,81,80,79,77,76,75,74,72,72,70,69],
          blocks: [[0.91,0.56],[0.91,0.53],[0.91,0.49],[0.91,0.46],[0.91,0.43],[0.91,0.4],[0.77,0.36],[0.77,0.32],[0.77,0.29],[0.77,0.26],[0.67,0.36],[0.67,0.32],[0.67,0.29],[0.66,0.26],[0.26,0.63],[0.23,0.59],[0.23,0.55],[0.22,0.51],[0.23,0.47],[0.55,0.63],[0.55,0.59],[0.55,0.55],[0.55,0.5],[0.55,0.46],[0.08,0.4],[0.1,0.44],[0.07,0.48],[0.47,0.18],[0.47,0.22],[0.58,0.18],[0.6,0.2]],
          ground: "meadow", view: { ta: [.1, .7, .2], span: 4.7, az: -32, el: 36 } },
        media: {
          // one camera, three states of light
          light: [
            { src: "media/campus-day.webp", label: { en: "Day", zh: "白天" } },
            { src: "media/campus-overcast.webp", label: { en: "Overcast", zh: "阴天" } },
            { src: "media/campus-night.webp", label: { en: "Night", zh: "夜晚" } }
          ],
          flights: [
            { clip: "media/campus-aerial-rise.mp4", poster: "media/campus-aerial-rise.webp", seconds: 8.4, label: { en: "Rise over the main building", zh: "从主楼升起" } },
            { clip: "media/campus-aerial-skybridge.mp4", poster: "media/campus-aerial-skybridge.webp", seconds: 7.6, label: { en: "Through the skybridge", zh: "穿过连廊" } },
            { clip: "media/campus-aerial-lake.mp4", poster: "media/campus-aerial-lake.webp", seconds: 9.6, label: { en: "Lake to clock tower", zh: "从湖面到钟楼" } }
          ],
          stills: [
            { src: "media/campus-columns.webp", label: { en: "Colonnade, in real time", zh: "柱廊，实时渲染" } },
            { src: "media/campus-street.webp", label: { en: "Campus street, in real time", zh: "校园街道，实时渲染" } },
            { src: "media/campus-offline-night.webp", label: { en: "Dormitory avenue, offline render", zh: "宿舍大道，离线渲染" } },
            { src: "media/campus-offline-sunset.webp", label: { en: "Clock tower at sunset, offline render", zh: "落日钟楼，离线渲染" } }
          ]
        }
      },
      {
        id: "naiguang",
        wing: "cinema",
        kind: "engine",
        bench: "screening",
        cover: "media/naiguang-campus-dusk.webp",
        room: {
          name: { en: "And Then, Light", zh: "乃光" },
          headline: { en: "A page burns. {The windows light up.}", zh: "{一页纸烧尽，}{满园的窗亮起来。}" },
          tone: "ink", side: "right", motif: "windows", count: 401
        },
        title: { en: "And Then, Light: Procedural Nightfall Excerpt", zh: "《乃光》 · 暮色点火高光节选" },
        short: { en: "A 12.5-second excerpt, rendered live in WebGL2", zh: "12.5 秒高光节选，WebGL2 实时渲染" },
        status: { en: "Highlight excerpt only", zh: "仅展示高光节选" },
        intro: {
          en: "An old page burns away to a field of solar panels. The sun goes down, and the windows come on with the music.",
          zh: "一页旧书烧开，露出一片光伏板。太阳落山，窗户跟着音乐一扇扇亮起来。"
        },
        summary: {
          en: "A 12.5-second highlight excerpt of a procedural short, rendered in Three.js r188 on WebGL2. A leaf-burn shader eats through a page and opens onto 1,052 instanced rooftop solar panels. Night falls, and 401 procedural windows light up on 171 note onsets. This room shows the excerpt and three stills.",
          zh: "一支程序化短片的 12.5 秒高光节选，用 Three.js r188 在 WebGL2 上渲染。燃烧着色器烧穿一页纸，露出 1,052 块实例化的屋顶光伏板。入夜后，401 扇程序化的窗随着 171 个音符起点依次点亮。这里只展示节选与三张静帧。"
        },
        facts: [
          { value: "12.5 s", label: { en: "highlight excerpt", zh: "高光节选时长" }, means: { en: "A highlight excerpt, shown with three stills.", zh: "高光节选，配三张静帧。" } },
          { value: "1,052", label: { en: "instanced solar panels", zh: "块实例化光伏板" }, means: { en: "1,052 rooftop panels drawn as instances of one mesh.", zh: "1,052 块屋顶光伏板，由同一个网格实例化绘制。" } },
          { value: "401", label: { en: "windows lit by 171 notes", zh: "扇窗，由 171 个音符点亮" }, means: { en: "401 procedural windows are synced to 171 note onsets in the score.", zh: "401 扇程序化的窗，对齐配乐里的 171 个音符起点。" } }
        ],
        features: [
          { en: "Leaf-burn shader", zh: "纸页燃烧着色器" },
          { en: "Instanced panels under a moving sun", zh: "移动日照下的实例化光伏板" },
          { en: "Windows switched on by note onsets", zh: "由音符起点触发的窗灯" }
        ],
        stack: ["Three.js r188", "WebGL2", "GLSL"],
        evidence: {
          level: "partial",
          how: { en: "The highlight excerpt and its stills are all that is public.", zh: "公开的只有这段高光节选和几张静帧。" }
        },
        window: { kind: "image", src: "media/naiguang-burn.webp", ground: "dusk", view: { ta: [-.2, 2.5, 0], span: 3.9, az: -18, el: 15 } },
        media: {
          screen: {
            tag: { en: "Highlight excerpt, 12.5 s", zh: "高光节选，12.5 秒" },
            clip: "media/naiguang-excerpt.mp4", poster: "media/naiguang-campus-dusk.webp", seconds: 12.5, sound: true,
            scenes: [
              { t: 2.3, still: "media/naiguang-burn.webp", label: { en: "The page burns", zh: "纸页烧开" } },
              { t: 4, still: "media/naiguang-solar.webp", label: { en: "1,052 panels", zh: "1,052 块光伏板" } },
              { t: 9.4, still: "media/naiguang-campus-dusk.webp", label: { en: "401 windows", zh: "401 扇窗" } }
            ],
            notes: [
              { k: { en: "Burn", zh: "燃烧" }, v: { en: "A shader burns the page away from its right edge.", zh: "着色器从右侧边缘开始，把纸页一点点烧开。" } },
              { k: { en: "Score", zh: "配乐" }, v: { en: "171 note onsets decide which windows come on, and when.", zh: "171 个音符起点决定哪扇窗在什么时候亮。" } },
              { k: { en: "Scope", zh: "范围" }, v: { en: "A highlight excerpt and three stills.", zh: "高光节选，加三张静帧。" } }
            ]
          }
        }
      },
      {
        id: "homespun",
        wing: "cinema",
        kind: "engine",
        bench: "screening",
        cover: "media/homespun-valley.webp",
        room: {
          name: { en: "HOMESPUN", zh: "手中线" },
          headline: { en: "690,000 stitches, {no thread.}", zh: "{六十九万针，}{没用一根线。}" },
          tone: "paper", side: "left", motif: "stitch"
        },
        title: { en: "HOMESPUN: 690,000-Stitch Procedural Embroidery Cinema", zh: "《手中线》 · 69 万针纯代码刺绣短片" },
        short: { en: "An embroidered film that runs live in one 1.14 MB file", zh: "一个 1.14 MB 的文件，实时演完整支刺绣短片" },
        status: { en: "Live WebGL2 theater, open source", zh: "WebGL2 实时剧场在线，代码开源" },
        intro: {
          en: "Every hill, coat and river here is made of stitches, and every stitch is made by a shader. The film plays live in the browser.",
          zh: "这里的山、衣服和河水都是一针一针绣出来的，而每一针都由着色器生成。整支片子在浏览器里实时演出。"
        },
        summary: {
          en: "A 74.5-second film embroidered entirely in code, 690,000 stitches in all. The live theater is a single 1.14 MB WebGL2 file you can open now. Posted organically, it reached about 15,000 plays, 140 likes and 49 saves within 48 hours.",
          zh: "一支 74.5 秒的短片，全部用代码绣成，一共 69 万针。实时剧场是一个 1.14 MB 的 WebGL2 单文件，现在就能打开。自然发布 48 小时内约 15,000 次播放、140 个赞、49 次收藏。"
        },
        facts: [
          { value: "690,000", label: { en: "stitches, all drawn by shaders", zh: "针，全部由着色器绣出" }, means: { en: "690,000 stitches, all of them procedural.", zh: "69 万针，全部由程序生成。" } },
          { value: "1.14 MB", label: { en: "the whole live film, one file", zh: "整支实时短片，一个文件" }, means: { en: "The live theater is a single 1.14 MB file.", zh: "实时剧场就是一个 1.14 MB 的单文件。" } },
          {
            value: "~15,000", fig: "e", label: { en: "organic plays in 48 hours", zh: "次自然播放，48 小时内" },
            gist: { en: "People watched it", zh: "有人看，也有人收藏" },
            means: { en: "HOMESPUN reached about 15,000 plays, 140 likes and 49 saves within 48 hours of an organic post.", zh: "《手中线》自然发布 48 小时内，约 15,000 次播放、140 个赞、49 次收藏。" }
          },
          { value: "74.5 s", label: { en: "running time", zh: "片长" }, means: { en: "The full film runs 74.5 seconds. The first 24 play in this room.", zh: "完整片长 74.5 秒，这个展厅播放前 24 秒。" } }
        ],
        features: [
          { en: "690,000 procedural stitches", zh: "69 万针程序化针脚" },
          { en: "One file, live in the browser", zh: "单文件，浏览器里实时演出" },
          { en: "Embroidered entirely in code", zh: "全部用代码绣成" }
        ],
        stack: ["WebGL2", "GLSL", "Single-file HTML"],
        links: [
          { label: { en: "Open the live theater", zh: "打开实时剧场" }, href: "https://sunning.dev/procedural-shader-cinema/homespun.html" },
          { label: { en: "Film page", zh: "放映页" }, href: "https://sunning.dev/procedural-shader-cinema/#homespun" },
          { label: { en: "Source", zh: "源代码" }, href: "https://github.com/Gilgameshwang/procedural-shader-cinema" }
        ],
        evidence: {
          level: "public",
          how: { en: "Open the live theater and your own GPU sews the film. The source is public.", zh: "打开实时剧场，你自己的显卡会当场把片子绣出来。源代码公开。" }
        },
        window: { kind: "image", src: "media/homespun-valley.webp", ground: "hemp", view: { ta: [.1, 2.5, 0], span: 3.9, az: -15, el: 14 } },
        media: {
          screen: {
            tag: { en: "First 24 s of 74.5 s", zh: "74.5 秒中的前 24 秒" },
            clip: "media/homespun-excerpt.mp4", poster: "media/homespun-valley.webp", seconds: 24, sound: true,
            scenes: [
              { t: 0, still: "media/homespun-hook.webp", label: { en: "“Not embroidery”", zh: "“这不是刺绣”" } },
              { t: 6, still: "media/homespun-needle.webp", label: { en: "First stitch", zh: "落第一针" } },
              { t: 13, still: "media/homespun-valley.webp", label: { en: "Leaving home", zh: "出门" } },
              { still: "media/homespun-city.webp", label: { en: "The city", zh: "城市" } },
              { still: "media/homespun-tear.webp", label: { en: "The tear", zh: "裂口" } },
              { still: "media/homespun-coat.webp", label: { en: "The coat", zh: "棉衣" } },
              { still: "media/homespun-home.webp", label: { en: "Home", zh: "回家" } }
            ],
            notes: [
              { k: { en: "Stitch", zh: "针脚" }, v: { en: "690,000 of them, all procedural.", zh: "一共 69 万针，全部由程序生成。" } },
              { k: { en: "Weight", zh: "体积" }, v: { en: "The film is code, so the whole theater is 1.14 MB.", zh: "整支片子都是代码，所以剧场只有 1.14 MB。" } },
              { k: { en: "Live", zh: "实时" }, v: { en: "The theater link renders it on your own GPU.", zh: "打开剧场链接，由你的显卡实时渲染。" } }
            ]
          }
        }
      },
      {
        id: "inkbloom",
        wing: "cinema",
        kind: "engine",
        bench: "passes",
        cover: "media/inkbloom-sphere.webp",
        room: {
          name: { en: "InkBloom", zh: "朱砂墨珠" },
          headline: { en: "Thick oil paint {in 0.20 ms.}", zh: "{一层厚油彩，}{只要 0.20 毫秒。}" },
          tone: "ink", side: "right", motif: "bristle"
        },
        title: { en: "InkBloom: Multi-Pass GLSL Impasto Oil Shader Engine", zh: "《朱砂墨珠》 · 多通道 GLSL 厚涂油彩引擎" },
        short: { en: "Graphite, wash, pigment and oil, pass by pass", zh: "铅笔、淡彩、颜料、油彩，一道一道叠上去" },
        status: { en: "Open source", zh: "代码开源" },
        intro: {
          en: "A shader engine that works the way a painter does: a graphite edge, a warm wash, mixed pigment, then bristles that catch the light.",
          zh: "一套照着画家步骤走的着色器引擎：先勾铅笔线，再铺暖色淡彩，调和颜料，最后是能接住光的笔毛。"
        },
        summary: {
          en: "A multi-pass GLSL engine that paints a scene in thick oil. Four passes run in order: graphite edges, a warm paper wash, Kubelka-Munk pigment mixing, and oil bristles lit from a height field. The impasto pass costs 0.20 ms per frame on a GTX 1050 Ti.",
          zh: "一套多通道 GLSL 引擎，把画面画成厚涂油彩。四道工序依次进行：铅笔勾边、暖纸淡彩、Kubelka-Munk 颜料混合，以及由高度场打光的油彩笔触。在 GTX 1050 Ti 上，厚涂这一道每帧只花 0.20 毫秒。"
        },
        facts: [
          { value: "0.20 ms", label: { en: "impasto pass per frame, GTX 1050 Ti", zh: "厚涂通道每帧耗时，GTX 1050 Ti" }, means: { en: "Measured on a GTX 1050 Ti. A 60fps frame has 16.7 ms to spend.", zh: "在 GTX 1050 Ti 上测得。60fps 的一帧总共有 16.7 毫秒。" } },
          { value: "4", label: { en: "passes, in a painter’s order", zh: "道工序，按画家的顺序" }, means: { en: "Graphite edge, paper wash, pigment mixing, lit bristles.", zh: "铅笔勾边、纸面淡彩、颜料混合、打光笔触。" } }
        ],
        features: [
          { en: "Graphite edge pass", zh: "铅笔勾边通道" },
          { en: "Warm paper wash", zh: "暖纸淡彩" },
          { en: "Kubelka-Munk pigment mixing", zh: "Kubelka-Munk 颜料混合" },
          { en: "Bristles lit from a height field", zh: "高度场打光的油彩笔触" }
        ],
        stack: ["GLSL", "WebGL2", "Kubelka-Munk"],
        links: [
          { label: { en: "Film page", zh: "放映页" }, href: "https://sunning.dev/procedural-shader-cinema/#inkbloom" },
          { label: { en: "Source", zh: "源代码" }, href: "https://github.com/Gilgameshwang/procedural-shader-cinema" }
        ],
        evidence: {
          level: "public",
          how: { en: "The shaders are in the public repository. The bench plays frames the engine rendered.", zh: "着色器都在公开仓库里。工作台播放的是引擎渲染出的画面。" }
        },
        window: { kind: "image", src: "media/inkbloom-sphere.webp", ground: "rice", view: { ta: [.2, 2.5, 0], span: 3.9, az: -20, el: 16 } },
        media: {
          // every clip runs from bare graphite to finished oil
          passes: {
            clip: "media/inkbloom-scrub.mp4", poster: "media/inkbloom-canal.webp", ms: .2, frame: 16.7,
            scenes: [
              { from: 0, to: 4.5, still: "media/inkbloom-canal.webp", label: { en: "Canal", zh: "运河" } },
              { from: 4.5, to: 8.1, still: "media/inkbloom-harbour.webp", label: { en: "Harbour", zh: "港口" } },
              { from: 8.1, to: 11.7, still: "media/inkbloom-sphere.webp", label: { en: "Observatory", zh: "天文台" } }
            ],
            steps: [
              { name: { en: "Graphite edge", zh: "铅笔勾边" }, does: { en: "Finds the edges of the scene and draws them as pencil.", zh: "找出画面的边缘，用铅笔线画出来。" } },
              { name: { en: "Paper wash", zh: "纸面淡彩" }, does: { en: "Lays a warm tone over the sheet, so nothing starts from white.", zh: "先给纸铺一层暖色，不从纯白开始。" } },
              { name: { en: "Pigment mixing", zh: "颜料混合" }, does: { en: "Mixes colours as real pigment does, with Kubelka-Munk.", zh: "用 Kubelka-Munk 模型，让颜色像真颜料那样混合。" } },
              { name: { en: "Oil bristles", zh: "油彩笔触" }, does: { en: "Raises the paint into a height field and lights every bristle.", zh: "把颜料堆成高度场，给每一道笔毛打光。" } }
            ]
          }
        }
      },
      {
        id: "ai-atelier",
        wing: "cinema",
        kind: "engine",
        bench: "screening",
        cover: "media/atelier-prism.webp",
        room: {
          name: { en: "Four worlds", zh: "四器" },
          headline: { en: "One orb, {four materials.}", zh: "{一颗圆珠，}{穿过四种材质。}" },
          tone: "paper", side: "left", motif: "squares", count: 4
        },
        title: { en: "AI Atelier: Four Tactile Path-Traced Worlds", zh: "《四器》 · 物理光追四界微距短片" },
        short: { en: "Brass, acrylic, wool and walnut, path-traced", zh: "黄铜、亚克力、毛线、胡桃木，逐帧光追" },
        status: { en: "Path-traced stills on show", zh: "光追静帧展出中" },
        intro: {
          en: "One small orb follows a single path through four worlds: a brass clockwork, a frosted prism, knitted wool, and a walnut desk with a cinnabar seal.",
          zh: "一颗小圆珠沿着一条轨迹穿过四个世界：黄铜机芯、磨砂棱镜、针织毛线，还有放着朱砂印的胡桃木书桌。"
        },
        summary: {
          en: "A path-traced micro-film in Blender 5.3 Cycles with OIDN denoising, 30fps. The orb follows one continuous path through four macro worlds: brass clockwork escapement, frosted acrylic optical prism, knitted wool with fiber optics, walnut desk with a cinnabar seal. Each match cut keeps it within 1.2% of the frame width. The full micro-film runs 28.0 s, the match-cut excerpt 12.0 s.",
          zh: "用 Blender 5.3 Cycles 做的物理光追微距短片，OIDN 降噪，30fps。圆珠沿一条连续轨迹穿过四个微距世界：黄铜擒纵机芯、磨砂亚克力光学棱镜、嵌着光纤的针织毛线、盖着朱砂印的胡桃木书桌。每个匹配剪辑点的位置误差都在画面宽度的 1.2% 以内。完整短片 28.0 秒，匹配剪辑节选 12.0 秒。"
        },
        facts: [
          { value: "4", label: { en: "macro worlds, one camera path", zh: "个微距世界，一条镜头轨迹" }, means: { en: "Brass clockwork, frosted prism, knitted wool, walnut desk and seal.", zh: "黄铜机芯、磨砂棱镜、针织毛线、胡桃木与朱砂印。" } },
          { value: "1.2%", label: { en: "of frame width, largest match-cut offset", zh: "画面宽度，匹配剪辑的最大偏差" }, means: { en: "Across all four worlds the orb stays within 1.2% of the frame width at each cut.", zh: "四个世界之间切换时，圆珠位置误差不超过画面宽度的 1.2%。" } },
          { value: "28.0 s", label: { en: "full micro-film, 30fps", zh: "完整短片，30fps" }, means: { en: "28.0 seconds in full, with a 12.0-second four-world match-cut excerpt.", zh: "完整版 28.0 秒，另有 12.0 秒的四界匹配剪辑节选。" } }
        ],
        features: [
          { en: "Physically based path tracing", zh: "基于物理的光线追踪" },
          { en: "Match cuts on one moving object", zh: "围绕同一物体的匹配剪辑" },
          { en: "Four tactile macro sets", zh: "四组有触感的微距场景" }
        ],
        stack: ["Blender 5.3", "Cycles", "OIDN"],
        evidence: {
          level: "partial",
          how: { en: "One Cycles still from each world is public. Open any of them full screen to check the grain.", zh: "四个世界各公开一张 Cycles 渲染静帧，都可以全屏细看质感。" }
        },
        window: { kind: "panels", srcs: ["media/atelier-clockwork.webp", "media/atelier-prism.webp", "media/atelier-knit.webp", "media/atelier-walnut-seal.webp"], ground: "walnut", view: {} },
        media: {
          screen: {
            tag: { en: "Path-traced stills", zh: "光追静帧" }, clipTag: { en: "Match-cut excerpt", zh: "匹配剪辑节选" },
            slot: ["media/atelier-excerpt.mp4", "media/atelier-full.mp4"],
            scenes: [
              { still: "media/atelier-clockwork.webp", label: { en: "Brass clockwork", zh: "黄铜机芯" } },
              { still: "media/atelier-prism.webp", label: { en: "Frosted prism", zh: "磨砂棱镜" } },
              { still: "media/atelier-knit.webp", label: { en: "Knitted wool", zh: "针织毛线" } },
              { still: "media/atelier-walnut-seal.webp", label: { en: "Walnut and seal", zh: "胡桃木与朱砂印" } }
            ],
            notes: [
              { k: { en: "Light", zh: "光" }, v: { en: "Path-traced in Cycles, cleaned with OIDN.", zh: "Cycles 逐帧光追，OIDN 降噪。" } },
              { k: { en: "Cuts", zh: "剪辑" }, v: { en: "One orb, one trajectory, aligned within 1.2% of the frame width.", zh: "同一颗圆珠、同一条轨迹，误差在画面宽度的 1.2% 以内。" } },
              { k: { en: "Look closer", zh: "凑近看" }, v: { en: "Point at the picture for a magnifier, or open it full screen.", zh: "指向画面会出现放大镜，也可以全屏看。" } }
            ]
          }
        }
      },
      {
        id: "yifang",
        wing: "cinema",
        kind: "engine",
        bench: "screening",
        cover: "media/yifang-type.webp",
        room: {
          name: { en: "ONE SQUARE", zh: "一方" },
          headline: { en: "Three squares, {seen very close.}", zh: "{三个方块，}{凑到最近看。}" },
          tone: "ink", side: "right", motif: "squares", count: 3
        },
        title: { en: "ONE SQUARE: Macro Material Triptych (Excerpt)", zh: "《一方》 · 微距物性三联节选" },
        short: { en: "Lead type, ramie and silicon, as macro studies", zh: "铅活字、夏布、硅片，三幅微距习作" },
        status: { en: "Macro studies only", zh: "仅展示微距习作" },
        intro: {
          en: "Three materials cut to the same square: an inked block of movable type, woven Jiangxi ramie, and a monocrystalline solar wafer.",
          zh: "三种材料，裁成同样大小的方块：上了墨的活字、江西夏布，还有单晶硅光伏片。"
        },
        summary: {
          en: "Three macro material studies, shown as an excerpt. Inked movable lead type, woven Jiangxi ramie fiber and monocrystalline silicon wafers are built entirely from procedural Python geometry with PIL micro-bump textures, then path-traced in Blender 5.3 Cycles. The macro excerpt runs 15.8 s.",
          zh: "三幅微距材质习作，以节选形式展示。上墨的铅活字、江西夏布纤维和单晶硅片，全部由 Python 程序化建模，配合 PIL 生成的微凹凸纹理，再用 Blender 5.3 Cycles 光追。微距节选长 15.8 秒。"
        },
        facts: [
          { value: "3", label: { en: "square macro studies", zh: "幅方形微距习作" }, means: { en: "Lead type, ramie and silicon.", zh: "铅活字、夏布、硅片。" } },
          { value: "100%", label: { en: "procedural geometry, in Python", zh: "程序化建模，由 Python 生成" }, means: { en: "All geometry is procedural Python. The micro-bump textures come from PIL.", zh: "几何全部由 Python 程序生成，微凹凸纹理出自 PIL。" } },
          { value: "15.8 s", label: { en: "length of the excerpt", zh: "微距节选时长" }, means: { en: "The moving version of these three studies runs 15.8 seconds.", zh: "这三幅习作的动态版长 15.8 秒。" } }
        ],
        features: [
          { en: "Inked movable lead type", zh: "上墨的铅活字" },
          { en: "Woven Jiangxi ramie", zh: "江西夏布" },
          { en: "Monocrystalline silicon wafers", zh: "单晶硅光伏片" }
        ],
        stack: ["Python", "PIL", "Blender 5.3", "Cycles"],
        evidence: {
          level: "partial",
          how: { en: "The three studies in this room are an excerpt, and they are what is public.", zh: "这三幅习作是节选，公开的内容就是它们。" }
        },
        window: { kind: "panels", srcs: ["media/yifang-type.webp", "media/yifang-ramie.webp", "media/yifang-cell.webp"], square: true, ground: "lead", view: {} },
        media: {
          screen: {
            tag: { en: "Macro studies, excerpt", zh: "微距习作，节选" }, clipTag: { en: "Macro excerpt, 15.8 s", zh: "微距节选，15.8 秒" },
            slot: ["media/yifang-excerpt.mp4"],
            scenes: [
              { still: "media/yifang-type.webp", label: { en: "Inked lead type", zh: "上墨铅活字" } },
              { still: "media/yifang-ramie.webp", label: { en: "Jiangxi ramie", zh: "江西夏布" } },
              { still: "media/yifang-cell.webp", label: { en: "Silicon wafer", zh: "单晶硅片" } }
            ],
            notes: [
              { k: { en: "Geometry", zh: "几何" }, v: { en: "All of it is procedural, written in Python.", zh: "全部是程序化建模，由 Python 写成。" } },
              { k: { en: "Surface", zh: "表面" }, v: { en: "Micro-bump textures drawn with PIL.", zh: "微凹凸纹理用 PIL 绘制。" } },
              { k: { en: "Scope", zh: "范围" }, v: { en: "Macro studies only, shown as an excerpt.", zh: "只展示微距习作，属于节选。" } }
            ]
          }
        }
      },
      {
        id: "motion-engine",
        wing: "bench",
        kind: "engine",
        bench: "frames",
        room: {
          name: { en: "Motion engine", zh: "视频引擎" },
          headline: { en: "Video, {written as code.}", zh: "{用代码写出来的视频。}" },
          tone: "ink", side: "right", motif: "film"
        },
        title: { en: "Programmatic Motion & Voice-Sync Engine", zh: "60fps 代码化音视频引擎" },
        short: { en: "One source, three formats, 60fps", zh: "一份源文件，三种画幅，60fps" },
        cover: "media/motion-reel-poster.jpg",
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
            value: "9,198", label: { en: "organic plays on one early explainer", zh: "次自然播放，来自早期一条科普视频" },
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
        id: "voice-lab",
        wing: "bench",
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
        wing: "bench",
        kind: "experiment",
        bench: "guard",
        room: {
          name: { en: "Agent guardrails", zh: "智能体护栏" },
          headline: { en: "Same command, {same verdict.}", zh: "{同一条命令，}{永远同一个判定。}" },
          tone: "ink", side: "right", motif: "checks"
        },
        title: { en: "Agent Guardrails & Roaming Workspace", zh: "智能体护栏与工作区漫游" },
        short: { en: "Policy gate, spend breaker, encrypted sync", zh: "策略门禁、支出熔断、加密漫游" },
        status: { en: "Personal infrastructure, engine open-sourced", zh: "个人基础设施，引擎已开源" },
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
            value: "34/34", fig: "g", label: { en: "agent policy checks passing", zh: "项智能体策略检查全部通过" },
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
        links: [
          { label: { en: "Open-source engine", zh: "开源引擎" }, href: "https://github.com/Gilgameshwang/agent-lifecycle-guard" }
        ],
        stack: ["restic", "AES-256", "Deterministic policy checks"],
        evidence: {
          level: "partial",
          how: { en: "The engine is open source on GitHub, and the workspace around it stays private. The bench runs sample rules in your browser. I drilled the breaker, and have no measured savings to report.", zh: "引擎在 GitHub 开源，外围的工作区不公开。工作台在你的浏览器里运行示例规则。熔断做过演练，节省金额没有统计。" }
        }
      },
      {
        id: "dual-rag",
        wing: "bench",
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
            value: "531", fig: "h", label: { en: "passages of fact in their own index", zh: "段事实资料，单独成库" },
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
        wing: "bench",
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
            value: "7", label: { en: "deploys in one week", zh: "次部署，一周之内" },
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
