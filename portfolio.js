(() => {
 'use strict';
 const $ = (s,root=document) => root.querySelector(s);
 const $$ = (s,root=document) => Array.from(root.querySelectorAll(s));
 const esc = v => String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const icon = name => '<svg class="i" aria-hidden="true"><use href="#'+name+'"/></svg>';
 const published=PORTFOLIO.filter(p=>!p.draft);
 const requested=(new URL(location.href).searchParams.get('focus')||'').split(',');
 const featured=Array.from(new Set(requested)).map(id=>published.find(p=>p.id===id)).filter(Boolean).slice(0,3);
 const items=[...featured,...published.filter(p=>!featured.includes(p))];
 const groups={all:['All','全部'],ai:['AI systems','AI 系统'],product:['Products','产品'],lab:['Experiments','实验']};
 const detail=$('#detail'), finder=$('#finder'), input=$('#searchbox');
 const idOf=id=>items.find(p=>p.id===id);
 const profile=id=>SN.project(id)||{};
 const contact=SN.contact,mail=contact.email.join('@'),wx=contact.wechat.join('');
 let lang=SN.getLang(),group='all',player=null,timer=0,prev=null;
 try{if(!new URL(location.href).searchParams.has('lang')&&!localStorage.getItem(SN.LANG_KEY)&&navigator.language.startsWith('zh'))lang='zh';}catch(e){}
 const tr=(en,zh)=>lang==='zh'?zh:en;
 const pick=v=>Array.isArray(v)?tr(...v):v;
 const label=(el,text)=>{el.setAttribute('aria-label',text);el.title=text};
 const pad=n=>String(n).padStart(2,'0');
 const publicLink=p=>'https://sunning.dev/?lang='+lang+'#work/'+p.id;
 const page=f=>f+'?lang='+lang;
 const isProject=()=>location.hash.startsWith('#work/');
 function drawProjects(){
   const list=items.filter(p=>group==='all'||p.group===group);
   $('#focus-note').hidden=!featured.length||group!=='all';
   $('#focus-note').textContent=tr('Featured first','优先展示')+'  /  '+featured.map(p=>pick(p.title)).join('   ·   ');
   $('#count').textContent=pad(list.length);
   $('#filters').innerHTML=Object.entries(groups).filter(([key])=>key==='all'||items.some(p=>p.group===key)).map(([key,t])=>'<button data-filter="'+key+'" aria-pressed="'+(key===group)+'">'+pick(t)+'</button>').join('');
   $('#cards').innerHTML=list.map(p=>'<a class="card" href="#work/'+esc(p.id)+'">'+
     '<div class="poster" data-art="'+esc(p.art||'field')+'" aria-hidden="true"><span class="num">'+pad(items.indexOf(p)+1)+' / '+pad(items.length)+'</span>'+(featured.includes(p)?'<span class="featured">'+tr('Featured','重点项目')+'</span>':'')+
     (p.cover?'<img src="'+esc(p.cover)+'" loading="lazy" alt="">':'<canvas width="960" height="658"></canvas>')+
     '<div class="open">'+icon("up")+'</div></div>'+
     '<div class="meta-line"><h3>'+esc(pick(p.title))+'</h3>'+icon('up')+'</div><p class="category">'+esc(pick(p.category))+'</p></a>').join('');
   $$('.poster canvas').forEach(c=>renderCover(c,c.parentElement.dataset.art));
 }
 function pins(){
   if(!$('#pins'))return;$('#pins').innerHTML=items.slice(0,3).map((p,i)=>'<a class="pin" data-layer="'+(2-i)+'" href="#work/'+p.id+'" aria-label="'+esc(pick(p.title))+'"><span>'+pad(i+1)+'</span><b>'+esc(pick(p.title))+'</b></a>').join('');
   $$('.pin').forEach(pin=>{
     ['pointerenter','focus'].forEach(t=>pin.addEventListener(t,()=>highlight(+pin.dataset.layer)));
     ['pointerleave','blur'].forEach(t=>pin.addEventListener(t,()=>highlight(-1)));
   });
 }
 $('#machine')?.addEventListener('inspect',e=>{
    const a=$('.pin[data-layer="'+e.detail+'"]');
    if(!a)return;
    prev=$('#machine');openCase(a.hash);
 });
 function highlight(layer){$('#machine')?.dispatchEvent(new CustomEvent('highlight',{detail:layer}));}
 function setLang(next,persist){
   lang=next;document.documentElement.lang=tr('en','zh-Hans');
   if(persist){
     SN.saveLang(lang);
     const url=new URL(location.href);url.searchParams.set('lang',lang);
     try{history.replaceState(history.state,'',url.href)}catch(e){}
   }
   document.title=tr('Sun Ning — AI Builder','孙柠 Sun Ning — AI 作品集');
   $$('[data-en]').forEach(el=>{el.textContent=el.dataset[lang]});
   $$('[data-page]').forEach(el=>el.href=page(el.dataset.page));
   if($('#machine'))label($('#machine'),tr('Drag to rotate. Click to assemble.','拖动旋转，点击组装或拆解。'));
   label($('#lang'),tr('切换到中文','Switch to English'));
   label($('#menu-btn'),tr('Menu','菜单'));
   label($('#search'),tr('Search projects','搜索项目'));
   label($('#mail-copy'),tr('Copy email','复制邮箱'));
   label($('.close',finder),tr('Close','关闭'));
   $('#mail').href='mailto:'+mail;$('#mail').textContent=mail;
   $('#channels').innerHTML='<button id="wx">'+tr('WeChat','微信')+' · '+esc(wx)+' '+icon('copy')+'</button>'+
     SN.links.map(l=>'<a href="'+esc(l.href)+'" rel="noopener" target="_blank">'+esc(l.label)+' ↗</a>').join('')+
     '<a href="'+page('gallery.html')+'#room-8">'+tr('Draft a brief','写一份需求')+' ↗</a>';
   $('#wx').onclick=()=>copy(wx,tr('WeChat ID copied','微信号已复制'));
   input.placeholder=tr('Find a project or tool…','搜索项目、工具或技术…');input.setAttribute('aria-label',input.placeholder);
   $('#finder').setAttribute('aria-label',input.placeholder);
   if(featured.length){
     const f=featured[0];
     const focusText={
       'dual-rag':['I build AI writing tools that retrieve facts and writing style from separate indexes.','我把文风与事实分开检索，做了一套个人 AI 写作系统。'],
       'voice-edu-platform':['I build software with AI agents. For a teaching studio, I connected practice, reviews and feedback.','我用 AI 辅助开发，把交作业、听评和复练串成一套教学产品。'],
       'motion-engine':['I build video tools that turn speech timing into motion, from one script to three screen formats.','我把语音节奏写进视频引擎，让一份脚本适配三种画幅。'],
       'voice-lab':['I explore how timing, pitch and emphasis shape AI speech and video.','我用代码试验停顿、音高和重音如何改变合成语音的节奏。'],
       'resilient-ops':['I build tools to move AI workspaces between computers and control cloud costs.','我为自己的 AI 工作环境做了跨设备迁移和云成本控制工具。'],
       'campus-meal':['I build small tools for everyday decisions and test them in the places they’ll be used.','我把日常问题做成小工具，再带到真实场景里检验。']
     };
     if(focusText[f.id])$('.lead p').textContent=pick(focusText[f.id]);
     $('.cta a').href='#work/'+f.id;
     $('.cta .primary span').textContent=tr('View project','查看案例');
     $('.cta .primary use').setAttribute('href','#up');
   }
   pins();drawProjects();if(finder.open)results();if(detail.open)route();
 }
 async function copy(value,msg){
   const root=detail.open?detail:document.body;
   const prior=$('.manual',root);if(prior)prior.remove();
   const toast=$('#toast');clearTimeout(timer);
   try{
     await navigator.clipboard.writeText(value);
     root.appendChild(toast);toast.textContent=msg;timer=setTimeout(()=>toast.textContent='',2000);
   }catch(e){
     const field=document.createElement('input');field.readOnly=true;field.value=value;field.className='manual';
     field.setAttribute('aria-label',tr('Select and copy','选中并复制'));
     (detail.open?$('.case-tools'):$('#contact .wrap')).appendChild(field);
     field.focus({preventScroll:true});field.select();field.onblur=()=>field.remove();
   }
 }
 function toggleMenu(on){
   $('.top').classList.toggle('open',on);
   $('#menu-btn').setAttribute('aria-expanded',String(on));
   $('#menu-btn').innerHTML=icon(on?'cross':'menu');
 }
 $('#menu-btn').onclick=()=>toggleMenu(!$('.top').classList.contains('open'));
 document.addEventListener('click',e=>{
   if(!e.target.closest('#menu-btn'))toggleMenu(false);
   const a=e.target.closest('a[href^="#work/"]');
   if(!a||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   e.preventDefault();
   if(!detail.open)prev=finder.open?$('#search'):a;
   if(finder.open)finder.close();
   openCase(a.hash);
 });
 $('#lang').onclick=()=>setLang(tr('zh','en'),true);
 $('#mail-copy').onclick=()=>copy(mail,tr('Email copied','邮箱已复制'));
 $('#filters').onclick=e=>{
    const b=e.target.closest('[data-filter]');if(!b)return;
    group=b.dataset.filter;drawProjects();$('#filters [aria-pressed=true]').focus({preventScroll:true});
 };
 function results(){
   const terms=input.value.trim().toLowerCase().split(/\s+/);
   const rows=items.map(p=>{
     const hay=[p.title,p.category,p.role,p.keywords,profile(p.id).stack,p.pitch,p.built,p.evidence].flat().join(' ').toLowerCase();
     const name=[p.title,p.keywords].flat().join(' ').toLowerCase();
     return {p,score:terms.every(t=>hay.includes(t))?terms.reduce((n,t)=>n+(name.includes(t)?2:1),0):0};
   }).filter(r=>r.score).sort((a,b)=>b.score-a.score);
   $('#results').innerHTML=rows.map(({p})=>'<a href="#work/'+p.id+'"><div>'+esc(pick(p.title))+'<small class="category">'+esc(pick(p.category))+'</small></div>'+icon('up')+'</a>').join('')||
     '<p>'+tr('No matches. Try RAG, React or WeChat.','没有找到，试试「检索」「视频」或「微信」。')+'</p>';
 }
 function search(){
   if(detail.open)return;input.value='';results();finder.showModal();input.focus();
 }
 $('#search').onclick=search;$('.close',finder).onclick=()=>finder.close();
 input.oninput=results;
 finder.addEventListener('keydown',e=>{
   const links=$$('#results a');
   if(e.target===input&&e.key==='Enter'&&links.length){e.preventDefault();links[0].click();}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault();
     const n=links.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1);
     (links[n]||input).focus();
   }
 });
 if(/Mac/.test(navigator.platform))$('kbd').textContent='⌘ K';
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape')toggleMenu(false);
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
     e.preventDefault();if(finder.open)finder.close();else search();
   }
 });
 function stopMedia(){
   if(player){player.stop();player=null;}
   const v=$('video',detail);if(v)v.pause();
   if(detail.contains($('#toast'))){$('#toast').textContent='';document.body.appendChild($('#toast'));}
 }
 function openCase(hash){
   try{
     if(detail.open)history.replaceState(history.state,'',hash);
     else history.pushState({caseFrom:location.hash},'',hash);
     route();
   }catch(e){location.hash=hash;}
 }
 function closeCase(){
   if(history.state?.caseFrom!=null){history.back();return;}
   try{const url=new URL(location.href);url.hash='';history.replaceState(null,'',url.href);route();}
   catch(e){location.hash='projects';}
 }
 function route(){
   if(/^#room-[0-8]$/.test(location.hash)){location.replace('gallery.html'+location.search+location.hash);return;}
   const p=isProject()&&idOf(location.hash.slice(6));stopMedia();
   if(!p){
     if(detail.open){detail.close();detail.innerHTML='';if(prev?.isConnected)prev.focus({preventScroll:true});prev=null;}
     document.title=tr('Sun Ning — AI Builder','孙柠 Sun Ning — AI 作品集');return;
   }
   const i=items.indexOf(p),next=items[(i+1)%items.length];
   document.title=pick(p.title)+' — Sun Ning';
   detail.innerHTML='<div class="case-tools"><span class="k">'+tr('Project','项目')+' / '+pad(i+1)+'</span>'+
      '<button id="share">'+icon('copy')+tr('Copy link','复制链接')+'</button>'+
      '<button class="close" aria-label="'+tr('Close','关闭')+'">'+icon('cross')+'</button></div>'+
      '<div class="case"><div class="category">'+esc(pick(p.role))+'</div><h2 id="case-title">'+esc(pick(p.title))+'</h2>'+
      '<p class="pitch">'+esc(pick(p.pitch))+'</p><p class="story">'+esc(pick(p.built))+'</p>'+
      '<div class="tags">'+(p.stack||profile(p.id).stack||[]).map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>'+
      '<p class="case-note">'+esc(pick(p.evidence))+'</p><div id="experiment"></div>'+
      '<div class="case-tail"><a class="text-link" href="#work/'+next.id+'">'+tr('Next','下一项')+' · '+esc(pick(next.title))+' '+icon('arr')+'</a>'+
      '<a class="text-link" href="'+page('resume.html')+'">'+tr('Résumé','履历')+' ↗</a></div></div>';
   $('#share').onclick=()=>copy(publicLink(p),tr('Project link copied','项目链接已复制'));
   $('.close',detail).onclick=closeCase;
   if(!detail.open)detail.showModal();
   detail.scrollTop=0;$('.close',detail).focus({preventScroll:true});
   renderDemo(p,$('#experiment'));
 }
 detail.oncancel=e=>{e.preventDefault();closeCase();};
 [detail,finder].forEach(box=>box.addEventListener('click',e=>{
    if(e.target!==box)return;const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box===detail?closeCase():finder.close();
 }));
 window.addEventListener('hashchange',route);
 window.addEventListener('pagehide',stopMedia);
 function renderDemo(p,root) {
   if(p.demo==='retrieval')return rag(root);
   if(p.demo==='beats')return beats(root);
   const v=profile(p.id);
   if(p.demo==='reel'){
     root.innerHTML='<video playsinline controls preload="metadata" poster="'+v.media.poster+'" src="'+v.media.video+'" aria-label="'+esc(pick(p.title))+'"></video><a class="pill primary standalone" href="'+page("gallery.html")+'#room-2">'+tr("Try a title in three formats","试试三种画幅")+' '+icon("up")+'</a>';
   }else if(p.demo==='practice'){
     root.innerHTML='<iframe src="'+page('practice-demo.html')+'" title="'+tr('Interactive sample workflow','试用听评流程')+'"></iframe>';
   }else if(p.demo==='app'||p.url){
     const link=p.url||v.links[0].href;
     root.innerHTML='<a class="pill primary standalone" href="'+esc(link)+'" rel="noopener" target="_blank">'+tr("Open project","打开项目")+' '+icon("up")+'</a>';
   }else if(p.id==='resilient-ops'){
     root.innerHTML='<div class="try infra">'+
       [[tr('Workspace','工作区'),'restic','AES-256',tr('Restore','恢复')],[tr('Cloud spend','云支出'),tr('Threshold','阈值检测'),tr('Cutoff','自动熔断'),tr('Drill','演练验证')]].map(row=>'<p>'+row.join('　→　')+'</p>').join('')+'</div>';
   }
 }
 function beats(root){
   const sample=profile('voice-lab').spec.beats.map(b=>({...b}));
   root.innerHTML='<div class="try"><div id="beats">'+sample.map(b=>'<span>'+b.w+'</span>').join('')+'</div><p>'+tr('One set of code, rendered for every screen.','一套代码，渲染到每一块屏幕。')+'</p><div class="picks">'+[0,240,480].map(t=>'<button data-t="'+t+'" aria-pressed="'+(t===240)+'">'+t+' ms</button>').join('')+'</div><button id="play"></button></div>';
   const play=$('#play'),els=$$('#beats span');
   const end=()=>{els.forEach(e=>e.classList.remove('current'));play.textContent=tr('▶ Play tones','▶ 播放音调');player=null;};
   end();
   $$('#experiment [data-t]').forEach(b=>b.onclick=()=>{
     if(player)player.stop();sample[1].gap=Number(b.dataset.t);
     $$('#experiment [data-t]').forEach(k=>k.setAttribute('aria-pressed',String(k===b)));
   });
   play.onclick=()=>{
     if(player){player.stop();return;}
     play.textContent=tr('■ Stop','■ 停止');
     player=SN.playBeats(sample,(time,plan)=>plan.items.forEach(it=>els[it.i].classList.toggle('current',time>=it.t0&&time<it.t1)),end);
   };
 }
 // This small, legible demonstration searches published project facts only.
 // The presentation style never contributes evidence to the selected fact.
 function rag(root) {
   const documents=[
     {id:'motion-engine',keys:'video motion engine reel fps frame duration time rendering 视频 渲染 动效 帧率 时长 样片',fact:tr('18 seconds of video rendered at 60 frames per second','18 秒成片，每秒渲染 60 帧')},
     {id:'dual-rag',keys:'passages database reference facts writing ai rag qdrant sources knowledge 检索 知识库 事实 文风 资料 写作',fact:tr('531 reference passages indexed separately from writing style','531 段参考资料，与写作文风分库检索')},
     {id:'voice-edu-platform',keys:'wechat product education tests checks review recording client grade practice 教育 客户 测试 听评 评级 录音 小程序 练习',fact:tr('149 of 149 checks passed in the local workflow simulation','本地流程模拟通过 149 项检查，共 149 项')},
     {id:'campus-meal',keys:'campus iterations week meal lunch deployment canteen 学校 校园 部署 食堂 迭代 选餐',fact:tr('seven deployments of the meal picker in one week','选餐工具一周部署了七次')}
   ];
   const styles=[[tr('Report','项目记录'),tr('Lead with the result.','直接给出结果。')],[tr('Interview','面试问答'),tr('Start with a question.','先提出问题。')]];
   let style=0;
   root.innerHTML='<div class="try">'+
     '<label class="k" for="query">'+tr('Search four project notes','检索四条项目笔记')+'</label><input id="query" maxlength="70" autocomplete="off" placeholder="'+tr('Try “How long is the video?”','试试“视频帧率是多少？”')+'">'+
     '<div id="topics" class="picks">'+[tr('Video','视频'),tr('RAG','知识库'),tr('Tests','测试'),tr('Campus','食堂')].map(q=>'<button>'+q+'</button>').join('')+'</div>'+
     '<div id="fragments"><div><span class="k">'+tr('01 / Style','01 / 文风')+'</span><div class="picks">'+styles.map((s,i)=>'<button data-v="'+i+'">'+s[0]+'</button>').join('')+'</div><p id="style-line"></p></div>'+
     '<div><span class="k">'+tr('02 / Source','02 / 事实来源')+'</span><p id="source"></p></div></div>'+
     '<div id="result" aria-live="polite"></div></div>';
   const query=$('#query');
   function update(){
     const q=query.value.trim().toLowerCase();
     const terms=q.match(/[a-z0-9]+/g)||[];
     const best=documents.map(d=>{
       const keys=d.keys.split(' ');
       return {d,rank:keys.reduce((s,k)=>s+Number(/[a-z]/.test(k)?terms.includes(k):q.includes(k)),0)};
     }).sort((a,b)=>b.rank-a.rank)[0];
     $$('#topics button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent.toLowerCase()===q)));
     $$('#fragments button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===style)));
     $('#style-line').textContent=styles[style][1];
     $('#source').textContent=best.rank?best.d.fact:tr('No matching note.','没有匹配的笔记。');
     const out=$('#result');
     if(!best.rank){out.textContent=tr('Choose a topic or try another keyword.','请选择上方主题或换一个关键词。');return;}
     const subject=pick(idOf(best.d.id).title);
     const line=style?tr('What did I get from '+subject+'? '+best.d.fact+'.',subject+'的结果如何？'+best.d.fact+'。'):tr(subject+' — '+best.d.fact+'.',subject+'，'+best.d.fact+'。');
     out.innerHTML='<span class="k">'+tr('Template preview','模板预览')+'</span><p>'+esc(line)+'</p>';
   }
   query.oninput=update;
   $$('#topics button').forEach(b=>b.onclick=()=>{query.value=b.textContent;update();});
   $$('#fragments button').forEach((b,i)=>b.onclick=()=>{style=i;update();});
   query.value=tr('Video','视频');update();
 }
 setLang(lang,false);route();
 document.fonts.ready.then(()=>$$('.poster canvas').forEach(c=>renderCover(c,c.parentElement.dataset.art)));
})();