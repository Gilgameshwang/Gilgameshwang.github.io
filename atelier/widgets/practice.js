/* voice-edu-platform: the student's phone and the teacher's console, side by side. The point is the race: a new take arrives while the old one is being graded. */
import { t, ta, tt, say, $, $$, S, sfx, esc } from '../util.js';
const NOTES = [['Hold the pause after the first phrase.', '第一句之后，停顿再稳一点。'], ['Pace is better. Watch the last word.', '节奏好多了，注意最后一个字。'], ['Clean. Ready for the next text.', '很干净，可以练下一篇了。']];
// A drawn stand-in for a recording: the same take always gets the same shape.
const shape = (n) => { let d = ''; for (let i = 0; i < 46; i++) { const h = 1.500 + 9 * Math.abs(Math.sin(i * .31 * n + n) * Math.cos(i * .13 + n * 2)) * (.35 + .65 * Math.sin((i + 1) / 47 * Math.PI)); d += `M${i * 4 + 2} ${(12 - h).toFixed(1)}V${(12 + h).toFixed(1)}`; } return `<svg class="take-w" viewBox="0 0 184 24" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`; };

export default function (root) {
  let takes, open, bound = true, log, grade = 'B', hit = 0;
  root.innerHTML = `<div class="consoles">
    <section class="phone"><header><h3>${t(['Student', '学生端'])}</h3><span>${t(['Mini Program', '微信小程序'])}</span></header><ol class="takes"></ol><button type="button" class="btn submit"></button></section>
    <section class="desk sheet"><header><h3>${t(['Teacher', '教师端'])}</h3><span>${t(['Console', '听评后台'])}</span></header>
      <ol class="queue"></ol>
      <div class="grading"><p class="opened"></p><div class="grades" role="radiogroup" ${ta('aria-label', ['Grade', '评级'])}>${['A', 'B', 'C'].map((g) => `<label><input type="radio" name="grade" value="${g}"><span>${g}</span></label>`).join('')}</div><button type="button" class="btn send"></button></div></section></div>
  <div class="rulebar"><label class="switch"><input type="checkbox" role="switch" checked><i></i><span>${t(['Bind every grade to the take it was given for', '把每次评级绑定到对应的那次练习'])}</span></label><button type="button" class="link reset">${t(['Start over', '重新开始'])}</button></div>
  <p class="verdict" aria-live="polite"></p>`;
  const sub = $('.submit', root), send = $('.send', root), name = (n) => esc(tt([`Take ${n}`, `第 ${n} 次`]));
  function draw() {
    const n = takes.length, k = takes[open - 1];
    $('.takes', root).innerHTML = takes.slice(-3).map((x) => `<li class="${x.wrong ? 'bad' : x.g ? 'ok' : ''}${x.n === hit ? ' hit' : ''}"><b>${name(x.n)}</b>${shape(x.n)}<span>${x.g ? `<em>${x.g}</em>${esc(tt(x.note))}` : esc(tt(['Waiting for review', '等待听评']))}</span></li>`).join('');
    $('.queue', root).innerHTML = Array.from({ length: Math.max(3, n) }, (_, i) => takes[i]).slice(-4).map((x) => x ? `<li class="${x.n === open ? 'open ' : ''}${x.wrong ? 'bad' : x.g ? 'ok' : ''}${x.n === hit ? ' hit' : ''}"><b>${name(x.n)}</b><span>${esc(tt(x.wrong ? ['Graded, but nobody has heard it', '有评级，但没人听过'] : x.g ? ['Graded', '已评'] : x.n === open ? ['Open now', '正在听'] : ['In the queue', '排队中']))}</span><em>${x.g || ''}</em></li>` : '<li class="none"></li>').join('');
    say(sub, [`Submit take ${n + 1}`, `提交第 ${n + 1} 次练习`]); sub.disabled = n >= 6;
    say($('.opened', root), k ? [`Reviewing take ${open}. The student has submitted ${n}.`, `正在听第 ${open} 次，学生一共交了 ${n} 次。`] : ['Nothing to review yet.', '暂时没有要听评的练习。']);
    send.disabled = !k || (bound && !!k.g); say(send, k ? [`Send ${grade} for take ${open}`, `给第 ${open} 次打 ${grade}`] : ['Send grade', '发送评级']); say($('.verdict', root), log);
    $$('input[name=grade]', root).forEach((i) => { i.checked = i.value === grade; }); hit = 0;
  }
  function reset() { takes = [{ n: 1 }]; open = 1; log = ['Take 1 is open on the teacher’s side. Submit take 2 before the grade is sent and see where it lands.', '老师正在听第 1 次。趁评级还没发出，先提交第 2 次，看看评级会落在哪里。']; draw(); }
  sub.addEventListener('click', () => { takes.push({ n: takes.length + 1 }); const o = takes[open - 1]; if (o.g && bound) open = takes.length; hit = takes.length; sfx('paper'); log = open === takes.length ? [`Take ${open} reached the teacher. Earlier grades are still readable.`, `第 ${open} 次已送到老师那边，之前的评级仍然可以查看。`] : [`Take ${takes.length} arrived while take ${open} is still being graded.`, `第 ${open} 次还在批改，第 ${takes.length} 次就到了。`]; draw(); });
  send.addEventListener('click', () => {
    const to = bound ? takes[open - 1] : takes[takes.length - 1], from = takes[open - 1]; const wrong = to !== from; const note = NOTES[(from.n - 1) % 3]; sfx('lock'); hit = to.n;
    if (bound) { from.g = grade; from.note = note; from.wrong = false; const next = takes.find((x) => !x.g); log = next ? [`Grade ${grade} landed on take ${from.n}. Take ${next.n} is still waiting, and nothing was overwritten.`, `评级 ${grade} 落在第 ${from.n} 次。第 ${next.n} 次继续等待听评，没有任何记录被覆盖。`] : [`Grade ${grade} landed on take ${from.n}, the one the teacher heard.`, `评级 ${grade} 落在第 ${from.n} 次，正是老师听的那一次。`]; if (next) open = next.n; }
    else { to.g = grade; to.note = note; to.wrong = wrong; log = wrong ? [`Without binding, the grade for take ${from.n} landed on take ${to.n}, which nobody has heard yet.`, `没有绑定时，给第 ${from.n} 次的评级落到了还没人听过的第 ${to.n} 次上。`] : ['It landed correctly this time, because only one take was in play. Submit another first and try again.', '这次没出错，因为只有一次练习。先再提交一次，然后重试。']; }
    draw();
  });
  $$('input[name=grade]', root).forEach((i) => i.addEventListener('change', () => { grade = i.value; sfx('detent'); draw(); }));
  $('.switch input', root).addEventListener('change', (e) => { bound = e.target.checked; sfx('switch'); log = bound ? ['Grades carry the take number they were given for.', '评级会带上它所对应的练习编号。'] : ['Now the server just updates “the latest take”. Submit a new one, then send a grade.', '现在服务器只会更新“最新一次”。先提交新的练习，再发送评级试试。']; draw(); });
  $('.reset', root).addEventListener('click', () => { sfx('switch'); reset(); }); reset();
  return { lang: draw };
}
