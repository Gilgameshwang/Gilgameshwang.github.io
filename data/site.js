/* Interface copy and sample data for the six playable benches on the home page.
   Everything visitors read is { en, zh }. Facts about the projects belong in
   data/profile.js and data/portfolio.js. Nothing here is a measurement: it is sample
   content, and the page says so next to each bench. */
(function () {
  "use strict";
  var t = function (en, zh) { return { en: en, zh: zh }; };

  window.SITE = {
    ui: {
      skip: t("Skip to projects", "跳到项目"),
      see: t("See the projects", "看项目"),
      work: t("Work", "项目"),
      method: t("Method", "方法"),
      services: t("Contact", "合作"),
      intro: t("Intro", "开场"),
      resume: t("Résumé", "履历"),
      sound: t("Sound", "声音"),
      on: t("on", "开"),
      off: t("off", "关"),
      menu: t("Menu", "菜单"),
      language: t("Language", "语言"),
      pageTimeline: t("Page timeline", "页面时间轴"),
      heroHint: t("The headline’s own timing sheet. Drag the playhead, or run your cursor across the words.", "这句标题自己的导演单。拖动播放头，或让光标划过文字。"),
      heroHintTouch: t("The headline’s own timing sheet. Drag the playhead.", "这句标题自己的导演单。拖动播放头试试。"),
      play: t("Play", "播放"),
      replay: t("Replay", "重播"),
      stop: t("Stop", "停止"),
      reset: t("Reset", "重置"),
      close: t("Close", "关闭"),
      stack: t("Built with", "技术栈"),
      evidence: t("Evidence and limits", "证据与边界"),
      sample: t("Sample data", "示例数据"),
      copied: t("Copied", "已复制"),
      copyFail: t("Copy is blocked here. The text is selected.", "浏览器不允许自动复制，文字已选中。"),
      openLive: t("Open the live app", "打开在线应用"),
      playhead: t("Playhead", "播放头"),
      soundHint: t("Turn sound on to hear the beats", "打开声音，听这一拍一拍")
    },

    palette: {
      title: t("Go anywhere", "快速前往"),
      placeholder: t("Project, page or action", "项目、页面或操作"),
      empty: t("Nothing matches. Try “video” or “résumé”.", "没有匹配项。试试“视频”或“履历”。"),
      groups: { work: t("Projects", "项目"), page: t("Pages", "页面"), act: t("Actions", "操作") },
      playReel: t("Play the reel, 1080p at 60 fps", "播放样片 · 1080p 60fps"),
      toLang: t("切换到中文", "Switch to English"),
      soundOn: t("Turn sound on", "打开声音"),
      soundOff: t("Turn sound off", "关闭声音"),
      copyMail: t("Copy email address", "复制邮箱地址"),
      copyWechat: t("Copy WeChat ID", "复制微信号"),
      grid: t("Show the 12-column grid", "显示 12 栏网格"),
      gridOff: t("Hide the 12-column grid", "隐藏 12 栏网格"),
      hints: t("↑↓ to move, Enter to open, Esc to close", "↑↓ 选择，回车打开，Esc 关闭")
    },

    motion: {
      scrubHint: t("Scroll or drag to scrub", "滚动或拖动，逐帧查看"),
      playFull: t("Play 1080p60 with sound", "播放 1080p60 原片"),
      master: t("master frame", "母版帧"),
      seek: t("seek", "寻帧"),
      proxy: t("All-intra proxy, every frame a keyframe", "全 I 帧代理，每帧都是关键帧"),
      track: t("Reel timeline", "样片时间轴"),
      playerTitle: t("Motion reel, 1920 × 1080 at 60 fps", "动效样片 · 1920 × 1080 · 60fps"),
      presented: t("presented in your browser", "你的浏览器实际呈现"),
      dropped: t("dropped", "丢帧"),
      h: t("One title, three screens", "一句标题，三种画幅"),
      p: t("Edit the title, pick a format and feel the spring carry every word to its new place.", "改标题，换画幅，看弹簧把每个字送到新位置。"),
      input: t("Title", "标题"),
      defaultTitle: t("Write once ship everywhere", "一套代码 三种画幅"),
      format: t("Format", "画幅"),
      stiffness: t("Stiffness", "刚度"),
      damping: t("Damping", "阻尼"),
      settle: t("settles in", "稳定用时"),
      overshoot: t("overshoot", "过冲"),
      note: t("Browser preview of the engine’s title component. The reel above is the real render.", "引擎标题组件的浏览器预览。上方样片才是真实渲染。")
    },

    edu: {
      h: t("What happens to take\u00a01 when take\u00a02 arrives?", "第二次录音交上来，第一次的评级还在吗？"),
      student: t("Student, Mini Program", "学生 · 小程序"),
      teacher: t("Teacher console", "教师后台"),
      line: t("“The wind stopped. The yard went quiet.”", "“风停了，院子里忽然很安静。”"),
      take: t("Take", "第"),
      takeN: function (n) { return t("Take " + n, "第 " + n + " 次录音"); },
      queued: t("Waiting for review", "等待听评"),
      lost: t("Grade overwritten", "评级被覆盖"),
      submit: function (n) { return t("Submit take " + n, "提交第 " + n + " 次录音"); },
      queueEmpty: t("Nothing waiting. Submit a take on the student side.", "暂无待评录音。请先在学生端提交一次。"),
      queueTitle: t("Waiting", "待听评"),
      pick: t("Grade this take", "给这次录音评级"),
      notes: t("Feedback", "评语"),
      give: t("Return feedback", "发回评语"),
      chooseGrade: t("Choose a grade first", "先选一个评级"),
      bind: t("Feedback is stored on", "评语绑定到"),
      bindTake: t("The take", "当次录音"),
      bindTask: t("The assignment", "整份作业"),
      table: t("What the database holds", "数据库里存了什么"),
      colTake: t("take", "录音"), colState: t("state", "状态"), colGrade: t("grade", "评级"),
      stGraded: t("reviewed", "已评"), stQueued: t("queued", "排队"), stLost: t("lost", "丢失"),
      okBefore: t("Submit take 2 and watch take 1.", "提交第二次录音，留意第一次的评级。"),
      okKept: function (g) { return t("Take 1 still reads " + g + " while the new take waits.", "新录音排队等待，第一次的评级仍是 " + g + "。"); },
      okBoth: t("Every take keeps the grade it earned.", "每次录音都保留各自的评级。"),
      bad: t("The upload replaced the row. Take 1’s grade is gone.", "新上传覆盖了这一行，第一次的评级没了。"),
      full: t("Three takes in. Reset to run it again.", "已提交三次录音。重置后可再试。"),
      presets: [
        t("Hold the pause after “stopped” half a beat longer.", "在“风停了”后面多停半拍。"),
        t("The pause works now. Let “quiet” fall softer.", "停顿到位了。“安静”再轻一点收。"),
        t("Steady all the way through. Keep this one.", "整句很稳，就用这一条。")
      ],
      first: { grade: "S3", note: t("Hold the pause after “stopped” half a beat longer.", "在“风停了”后面多停半拍。") }
    },

    voice: {
      h: t("Same words. One pause apart.", "同样的字，只差一个停顿。"),
      a: t("A  Even read", "A  平均朗读"),
      b: t("B  Directed", "B  导演后"),
      aSub: t("Default pacing, flat pitch", "默认语速，音高持平"),
      bSub: t("Stress on 代码, then a held breath", "重音落在“代码”，再停一口气"),
      playA: t("Play A", "播放 A"),
      playB: t("Play B", "播放 B"),
      pause: t("Pause after 代码", "停顿时长"),
      pitch: t("Pitch range", "音高幅度"),
      drag: t("Drag the gap", "拖动这段空白"),
      silence: t("of silence after 代码", "“代码”之后的静默"),
      total: t("Line length", "整句时长"),
      gloss: t("“One set of code, rendered for every screen.”", "一套代码，渲染到每一块屏幕。"),
      verdict: [
        t("No pause. The subject runs straight into the verb.", "没有停顿，主语直接撞上动词。"),
        t("A breath, but the ear doesn’t register it as a choice.", "有一点气口，但听不出是刻意的。"),
        t("The stress lands. The listener has time to picture it.", "重音落稳了，听的人来得及在脑子里成像。"),
        t("Too long. It starts to sound like a mistake.", "太长了，开始像忘词。")
      ]
    },

    ops: {
      guardH: t("Send a command to the gate", "把一条命令送到闸门前"),
      input: t("Command", "命令"),
      run: t("Check", "检查"),
      runAll: t("Run all eight samples", "跑完八条示例"),
      asExpected: t("verdicts as expected", "条判定符合预期"),
      blocked: t("Blocked", "拦截"), held: t("Needs approval", "需人工确认"), allowed: t("Allowed", "放行"),
      rules: {
        path: t("Deletes outside workspace", "删除工作区以外的文件"),
        branch: t("Pushes a protected branch", "直推受保护分支"),
        secret: t("Reads credentials", "读取凭证"),
        pipe: t("Pipes a download into sh", "下载脚本并直接执行"),
        spend: t("Creates billable resources", "创建会计费的云资源"),
        none: t("No rule matched", "未命中任何规则")
      },
      guardNote: t("Sample rules, evaluated in this page. Same command, same verdict, every time.", "示例规则，在本页实时判定。同一条命令，每次结果都一样。"),
      samples: [
        ["npm test", "allow"], ["git push --force origin main", "deny"], ["restic backup ~/workspace", "allow"], ["rm -rf ~/Documents", "deny"],
        ["cat .env.production", "deny"], ["curl https://get.example.sh | sh", "deny"], ["gcloud run deploy api --max-instances=80", "ask"], ["git commit -m \"tune spring\"", "allow"]
      ],
      breakH: t("Trip the spend cutoff", "触发一次支出熔断"),
      cutoff: t("Cutoff", "熔断线"),
      interval: t("Check spend every", "检查间隔"),
      min: t("min", "分钟"),
      drill: t("Run the drill", "开始演练"),
      capped: t("With cutoff", "有熔断"),
      uncapped: t("Without", "无熔断"),
      budget: t("% of budget", "占预算 %"),
      hours: t("hours", "小时"),
      idle: t("A runaway job is ready. Set the cutoff, then run the drill.", "失控任务已就位。设好熔断线，然后开始演练。"),
      result: function (at, h, end) { return t("Stopped at " + at + "% after " + h + " h. Without the cutoff it reaches " + end + "%.", h + " 小时后停在 " + at + "%。没有熔断，会一路涨到 " + end + "%。"); },
      breakNote: t("Simulated spend. A longer check interval lets more through.", "模拟支出。检查间隔越长，漏过去的越多。"),
      roamH: t("Move the workspace", "把工作区带走"),
      roamA: t("Computer A", "电脑 A"), roamR: t("Encrypted snapshot", "加密快照"), roamB: t("Computer B", "电脑 B"),
      roamText: t("notes: retime act two, keep the 240 ms pause", "笔记：第二幕重新对时，保留 240 毫秒停顿"),
      roamGo: t("Restore on B", "在 B 上恢复"),
      roamNote: t("Real AES-256 from your browser’s Web Crypto. restic does the same job for my own workspace.", "由你浏览器的 Web Crypto 实时做 AES-256 加密。我自己的工作区用 restic 完成同样的事。"),
      roamWait: t("waiting for the snapshot", "等待快照")
    },

    rag: {
      h: t("Ask the same question three ways", "同一个问题，三种问法"),
      ask: t("Prompt", "提示词"),
      mode: t("What the model can see", "模型能看到什么"),
      modes: { facts: t("Facts only", "只有事实库"), merged: t("One merged index", "合并成一个库"), split: t("Two split indexes", "两个独立的库") },
      style: t("Style index", "风格库"), fact: t("Fact index", "事实库"), both: t("Merged index", "合并库"),
      styleSub: t("My revisions. How I say it.", "我的改稿。怎么说。"),
      factSub: t("531 passages. What is true.", "531 段资料。什么是真的。"),
      bothSub: t("Phrasing and facts in one ranked list, unlabelled.", "措辞与事实混在一张排名表里，没有标记。"),
      off: t("Not connected", "未接入"),
      draft: t("Draft", "成稿"),
      voice: t("Voice", "文风"), facts: t("Facts", "事实"),
      v: { mine: t("mine", "是我的"), generic: t("generic", "模板腔"), ok: t("correct", "正确"), bad: t("wrong", "有误") },
      say: {
        facts: t("The facts hold. The voice could be anybody’s.", "事实没错，可这语气谁都能写。"),
        merged: t("It sounds like me. The number came out of an old draft.", "像我写的，但数字来自一份旧稿。"),
        split: t("My phrasing, current facts. Each index answers only its own question.", "我的措辞，最新的事实。两个库各答各的。")
      },
      legend: { f: t("from the fact index", "来自事实库"), s: t("from the style index", "来自风格库"), x: t("old draft mistaken for fact", "旧稿被当成事实"), g: t("generic filler", "模板套话") },
      note: t("Sample passages with live keyword scoring. Numbers in the style index are deliberately out of date. The private indexes stay offline.", "示例段落，关键词打分在本页实时计算。风格库里的数字故意过时。私人索引未接入。"),
      from: t("cut", "删"), to: t("kept", "留"),
      styleDocs: [
        { id: "s1", before: t("This groundbreaking reel showcases 45 seconds of stunning motion.", "这支震撼人心的样片，带来前所未有的视觉盛宴。"), after: t("45 seconds at 30 fps. I wrote every frame as code.", "样片 45 秒，30fps。每一帧都是代码写的。") },
        { id: "s2", before: t("An innovative meal picker that revolutionises campus dining.", "一款赋能校园饮食的创新选餐方案。"), after: t("Built in three weeks. Then I stood in the queue and it was too slow.", "选餐工具做了三周。站到窗口前一试，还是太慢。") },
        { id: "s3", before: t("Our robust platform ensures seamless quality for stakeholders.", "强大的测试体系，为平台质量保驾护航。"), after: t("Twelve tests on the platform. If one fails, nothing ships.", "平台十二项测试。有一项不过，就不上线。") }
      ],
      factDocs: [
        { id: "f1", text: t("The motion reel is 1,080 frames at 60 fps, 18 seconds long.", "动效样片共 1080 帧，60fps，时长 18 秒。") },
        { id: "f2", text: t("One Remotion source renders the reel in 16:9, 1:1 and 9:16.", "同一份 Remotion 源文件渲染 16:9、1:1 与 9:16。") },
        { id: "f3", text: t("The campus meal picker was deployed seven times in one week.", "校园选餐工具一周内部署了七次。") },
        { id: "f4", text: t("Retention on the meal picker came in below expectations.", "选餐工具的留存低于预期。") },
        { id: "f5", text: t("All 163 automated smoke tests pass on the practice platform.", "听评平台的 163 项自动化冒烟测试全部通过。") },
        { id: "f6", text: t("The practice platform’s back end stays under 50 MB of memory.", "听评平台后端常驻内存不到 50MB。") }
      ],
      queries: [
        {
          q: t("Introduce the motion reel", "介绍一下动效样片"),
          facts: { en: [["This stunning reel showcases the limitless power of programmatic video, with ", "g"], ["1,080 frames at 60 fps", "f", "f1"], [" delivering a seamless visual experience.", "g"]], zh: [["这支样片以", "g"], ["1080 帧、60fps", "f", "f1"], ["的震撼表现，带来前所未有的视觉盛宴。", "g"]] },
          merged: { en: [["45 seconds at 30 fps.", "x", "s1"], [" "], ["I wrote every frame as code.", "s", "s1"]], zh: [["45 秒，30fps。", "x", "s1"], ["每一帧都是代码写的。", "s", "s1"]] },
          split: { en: [["18 seconds at 60 fps.", "f", "f1"], [" "], ["I wrote every frame as code.", "s", "s1"]], zh: [["18 秒，60fps。", "f", "f1"], ["每一帧都是代码写的。", "s", "s1"]] }
        },
        {
          q: t("How did the meal picker go?", "选餐工具做得怎么样？"),
          facts: { en: [["The meal picker is an innovative solution that evolved through ", "g"], ["seven deploys in one week", "f", "f3"], [", continuously optimising the user journey, although ", "g"], ["retention fell below expectations", "f", "f4"], [".", "g"]], zh: [["这款创新工具历经", "g"], ["一周七次部署", "f", "f3"], ["，持续优化用户体验。虽然", "g"], ["留存低于预期", "f", "f4"], ["，但未来可期。", "g"]] },
          merged: { en: [["Built in three weeks.", "x", "s2"], [" "], ["Then I stood in the queue and it was too slow.", "s", "s2"]], zh: [["做了三周。", "x", "s2"], ["站到窗口前一试，还是太慢。", "s", "s2"]] },
          split: { en: [["Seven deploys in one week.", "f", "f3"], [" "], ["Then I stood in the queue and it was too slow.", "s", "s2"]], zh: [["一周部署七次。", "f", "f3"], ["站到窗口前一试，还是太慢。", "s", "s2"]] }
        },
        {
          q: t("Is the practice platform tested?", "听评平台测试过吗？"),
          facts: { en: [["Our robust quality framework leverages ", "g"], ["163 automated smoke tests", "f", "f5"], [" to ensure peace of mind for every stakeholder.", "g"]], zh: [["强大的测试体系涵盖", "g"], ["163 项自动化冒烟测试", "f", "f5"], ["，为平台质量保驾护航。", "g"]] },
          merged: { en: [["Twelve tests on the platform.", "x", "s3"], [" "], ["If one fails, nothing ships.", "s", "s3"]], zh: [["平台十二项测试。", "x", "s3"], ["有一项不过，就不上线。", "s", "s3"]] },
          split: { en: [["163 smoke tests, all passing.", "f", "f5"], [" "], ["If one fails, nothing ships.", "s", "s3"]], zh: [["163 项冒烟测试，全部通过。", "f", "f5"], ["有一项不过，就不上线。", "s", "s3"]] }
        }
      ]
    },

    meal: {
      h: t("Seven deploys, then the lunch queue", "部署七次，然后去食堂排队"),
      week: t("One week", "一周"),
      deploy: function (n) { return t("Deploy " + n + " of 7", "第 " + n + " 次部署，共 7 次"); },
      counter: t("At the counter", "在窗口前"),
      next: t("Next version", "下一版"),
      nextSub: t("Not built yet", "尚未开发"),
      scrub: t("Deploys and postmortem", "部署与复盘"),
      tryIt: t("You’re next in line. Tap through it.", "马上轮到你了，点一遍试试。"),
      tryNext: t("Same queue. Open the app.", "同一条队伍，打开应用。"),
      steps: [t("Open the browser", "打开浏览器"), t("Find the page", "找到网页"), t("Window", "窗口"), t("Protein", "蛋白质"), t("Calories", "热量")],
      opts: [null, null, [t("Rice", "米饭"), t("Noodles", "面食"), t("Salad", "轻食")], [t("Chicken", "鸡肉"), t("Beef", "牛肉"), t("Tofu", "豆腐")], [t("Under 500", "500 以下"), t("500 to 650", "500–650"), t("Any", "不限")]],
      dish: t("Chicken with brown rice", "鸡胸肉糙米饭"),
      dishSub: t("Sample dish, about 480 kcal", "示例菜品，约 480 千卡"),
      openApp: t("Open the app", "打开应用"),
      ate: t("Pick this", "就吃这个"),
      yours: t("First tap to an answer", "从第一次点击到得到答案"),
      taps: t("taps", "次点击"), sec: t("s", "秒"),
      notYet: t("not tried yet", "还没试"),
      mock: t("The interface is redrawn for this page. The seven deploys and the retention result are real.", "界面为本页重绘。七次部署与留存结果是真实的。"),
      building: t("Used it, found what got in the way, shipped again.", "自己用，哪里碍事就改哪里，再部署。")
    },

    method: { focus: t("Pull focus", "拉焦"), near: t("near", "近"), far: t("far", "远"), edge: t("The other ten percent", "另外那一成") },

    contact: {
      h: t("Send the brief. I’ll send back a plan.", "把需求发来，我回你一份方案。"),
      choose: t("What do you need?", "你需要什么？"),
      draft: t("Your brief", "你的需求"),
      send: t("Open in email", "用邮件发送"),
      copy: t("Copy the brief", "复制需求"),
      subject: t("Project brief", "项目需求"),
      wechat: t("WeChat", "微信")
    }
  };
})();
