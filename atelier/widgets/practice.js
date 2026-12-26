/* voice-edu-platform: a two-sided sandbox over the register on the plate. The point is the race: a new take arrives while the old one is being graded. */
import { t, ta, tt, say, $, $$, sfx, esc } from '../util.js';
const NOTES = [['Hold the pause after the first phrase.', '第一句之后，停顿再稳一点。'], ['Pace is better. Watch the last word.', '节奏好多了，注意最后一个字。'], ['Clean. Ready for the next text.', '很干净，可以练下一篇了。']];

export default function (root, ctx) {
  let takes, open, bound = true, log, grade = 'B';
  root.innerHTML = `<div class="w-head"><h4>${t(['Student and teacher, one shared record', '学生端与教师端，共用一份记录'])}</h4><button type="button" class="link reset">${t(['Start over', '重新开始'])}</button></div>
  <div class="two"><section class="pane"><h5>${t(['Student · Mini Program', '学生 · 小程序'])}</h5><ol class="takes"></ol><button type="button" class="btn submit"></button></section>
  <section class="pane"><h5>${t(['Teacher · Console', '老师 · 后台'])}</h5><p class="opened"></p><div class="grades" role="radiogroup" ${ta('aria-label', ['Grade', '评级'])}>${['A', 'B', 'C'].map((g) => `<label><input type="radio" name="grade" value="${g}"><span>${g}</span></label>`).join('')}</div><button type="button" class="btn send"></button></section></div>
  <label class="switch"><input type="checkbox" role="switch" checked><i></i><span>${t(['Bind every grade to the take it was given for', '把每次评级绑定到对应的那次练习'])}</span></label>
  <p class="verdict" aria-live="polite"></p>`;
  const list = $('.takes', root), sub = $('.submit', root), send = $('.send', root);
  // The plate shows the same rows. A take runs student → register → console, a grade runs back.
  const show = (row) => { ctx.plate({ takes: takes.map(({ n, g, wrong }) => ({ n, g, wrong })), open, bound }); if (row == null) { ctx.plate({ glow: [1, 0, 0, 0, 0, 0] }); return; } const glow = Array(6).fill(0); glow[row] = 1; ctx.plate({ glow }, 500); };
  const fly = (dir) => { if (dir > 0) { ctx.brush(['phone', 'door', 'register'], { ms: 760, r: .085 }); ctx.brush(['register', 'step', 'console'], { ms: 700, r: .085, delay: 640 }); } else { ctx.brush(['console', 'step', 'register'], { ms: 720, r: .095 }); ctx.brush(['register', 'door', 'phone'], { ms: 700, r: .075, delay: 600 }); } };
  function draw() {
    const n = takes.length;
    list.innerHTML = takes.length ? takes.slice(-3).map((k) => `<li class="${k.wrong ? 'bad' : k.g ? 'ok' : ''}"><b>${esc(tt([`Take ${k.n}`, `第 ${k.n} 次`]))}</b><span>${k.g ? `<em>${k.g}</em>${esc(tt(k.note))}` : esc(tt(['Waiting for review', '等待听评']))}</span></li>`).join('') : `<li class="none"><span>${esc(tt(['No takes yet', '还没有提交']))}</span></li>`;
    say(sub, [`Submit take ${n + 1}`, `提交第 ${n + 1} 次练习`]); sub.disabled = n >= 6;
    const k = takes[open - 1]; say($('.opened', root), k ? [`Reviewing take ${open}. The student has submitted ${n}.`, `正在听第 ${open} 次，学生一共交了 ${n} 次。`] : ['Nothing to review yet.', '暂时没有要听评的练习。']);
    send.disabled = !k || (bound && !!k.g); say(send, k ? [`Send ${grade} for take ${open}`, `给第 ${open} 次打 ${grade}`] : ['Send grade', '发送评级']); say($('.verdict', root), log);
    $$('input[name=grade]', root).forEach((i) => { i.checked = i.value === grade; });
  }
  function reset() { takes = [{ n: 1 }]; open = 1; log = ['Take 1 is open on the teacher’s side. Submit take 2 before the grade is sent and see where it lands.', '老师正在听第 1 次。趁评级还没发出，先提交第 2 次，看看评级会落在哪里。']; draw(); show(); }
  sub.addEventListener('click', () => { takes.push({ n: takes.length + 1 }); const o = takes[open - 1]; if (o.g && bound) open = takes.length; sfx('paper'); fly(1); log = open === takes.length ? [`Take ${open} reached the teacher. Earlier grades are still readable.`, `第 ${open} 次已送到老师那边，之前的评级仍然可以查看。`] : [`Take ${takes.length} arrived while take ${open} is still being graded.`, `第 ${open} 次还在批改，第 ${takes.length} 次就到了。`]; draw(); show(takes.length - 1); });
  send.addEventListener('click', () => {
    const to = bound ? takes[open - 1] : takes[takes.length - 1], from = takes[open - 1]; const wrong = to !== from; const note = NOTES[(from.n - 1) % 3]; sfx('lock'); fly(-1); const row = takes.indexOf(to);
    if (bound) { from.g = grade; from.note = note; from.wrong = false; const next = takes.find((x) => !x.g); log = next ? [`Grade ${grade} landed on take ${from.n}. Take ${next.n} is still waiting, and nothing was overwritten.`, `评级 ${grade} 落在第 ${from.n} 次。第 ${next.n} 次继续等待听评，没有任何记录被覆盖。`] : [`Grade ${grade} landed on take ${from.n}, the one the teacher heard.`, `评级 ${grade} 落在第 ${from.n} 次，正是老师听的那一次。`]; if (next) open = next.n; }
    else { to.g = grade; to.note = note; to.wrong = wrong; log = wrong ? [`Without binding, the grade for take ${from.n} landed on take ${to.n}, which nobody has heard yet.`, `没有绑定时，给第 ${from.n} 次的评级落到了还没人听过的第 ${to.n} 次上。`] : ['It landed correctly this time, because only one take was in play. Submit another first and try again.', '这次没出错，因为只有一次练习。先再提交一次，然后重试。']; }
    draw(); show(row); if (wrong) ctx.wave('register', .8);
  });
  $$('input[name=grade]', root).forEach((i) => i.addEventListener('change', () => { grade = i.value; sfx('detent'); draw(); }));
  $('.switch input', root).addEventListener('change', (e) => { bound = e.target.checked; sfx('switch'); log = bound ? ['Grades carry the take number they were given for.', '评级会带上它所对应的练习编号。'] : ['Now the server just updates “the latest take”. Submit a new one, then send a grade.', '现在服务器只会更新“最新一次”。先提交新的练习，再发送评级试试。']; draw(); ctx.plate({ bound }); });
  $('.reset', root).addEventListener('click', () => { sfx('switch'); reset(); }); reset();
  return { lang: draw };
}
