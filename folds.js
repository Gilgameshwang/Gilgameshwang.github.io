/* How a room comes apart when the camera walks through it.
   A card lies flat in the page while its room is at rest. Once the camera passes the focal plane, the cards swing out
   of its way, and every room does that in its own manner: doors, a drafting table, louvres, a pinwheel, a book, tickets
   dropping off a rail, a canvas lifted off its easel, an overhead door, a fan. Walking back plays the same move in
   reverse, because a pose depends only on where the camera is.

   One string per card and frame, transform and opacity only, so the compositor does all of it. The transform origin of
   every card is the corridor's axis (set once by stack() in app.js), so a card turning in space shares its vanishing
   point with the walls behind it. A pose is
     h   hinge the card turns about, in page pixels from the axis      t   travel        r   turn in degrees
   e runs from 0 on the focal plane to 1 when the camera is through. No turn reaches 90 degrees, and every move swings
   away from the camera, so nothing is ever seen from behind or passes through the lens. */
(function () {
  "use strict";
  var P = { hx: 0, hy: 0, tx: 0, ty: 0, tz: 0, rx: 0, ry: 0, rz: 0 };
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  // the i-th of n parts, each starting a little after the one before
  function part(e, i, n, lag) { lag = n > 1 ? lag : 0; return ease((e - lag * i) / (1 - lag * (n - 1))); }
  function hinge(x, y) { P.hx = x; P.hy = y; }

  /* o: { l, t, w, h } its box from the axis, cx, cy its centre, i and n its place among the room's cards, u the page scale */
  var MOVES = {
    // two leaves on the outer jambs, pushed open from the middle
    doors: function (o, e) { var k = part(e, o.i, o.n, .10), left = o.cx < 0; hinge(left ? o.l : o.l + o.w, 0); P.ry = (left ? 82 : -82) * k; P.tx = (left ? -70 : 70) * k * o.u; },
    // the lower half lies down flat like a table top, the upper half tips up to the ceiling
    table: function (o, e) { var k = part(e, o.i, o.n, .06), up = o.cy < 0; hinge(0, up ? o.t : o.t + o.h); P.rx = (up ? -80 : 82) * k; P.ty = (up ? -130 : 150) * k * o.u; },
    // vertical slats turning edge-on, each the other way from its neighbour
    louvres: function (o, e) { var k = part(e, o.i, o.n, .15), s = o.i % 2 ? -1 : 1; hinge(o.cx + s * o.w * .12, 0); P.ry = s * 85 * k; P.tz = -60 * k * o.u; },
    // four bolts sliding out along their own seams, one per side
    pinwheel: function (o, e) { var k = part(e, o.i, o.n, .05), d = [[-1, 0], [0, -1], [1, 0], [0, 1]][o.i % 4]; hinge(o.cx, o.cy); P.tx = d[0] * 400 * k * o.u; P.ty = d[1] * 330 * k * o.u; P.rz = (d[0] + d[1] < 0 ? -9 : 9) * k; P.ry = -d[0] * 30 * k; P.rx = d[1] * 34 * k; },
    // a book closing away from you: the leaves share a spine and their outer edges fall back
    book: function (o, e) {
      var k = part(e, o.i, o.n, .07), wide = o.w > 560 * o.u;
      if (wide) { hinge(0, o.t + o.h); P.rx = 78 * k; P.ty = -90 * k * o.u; return; }                          // the bar above the book tips over first
      var spine = o.i === 0 || o.i % 2 === 0; hinge(spine ? o.l + o.w : o.l, 0); P.ry = (spine ? -80 : 80) * k; P.tx = (o.i === 0 ? -160 : 0) * k * o.u; P.tz = 24 * k * o.u;
    },
    // order tickets: the rail goes up, the tickets come off it, swing and drop
    tickets: function (o, e) {
      var k = part(e, o.i, o.n, .08); if (o.cy < -90 * o.u) { hinge(0, o.t); P.ty = -330 * k * o.u; P.rx = -38 * k; return; }
      var s = o.i % 2 ? 1 : -1; hinge(s > 0 ? o.l : o.l + o.w, o.t); P.rz = s * 24 * k; P.ty = 620 * k * k * o.u; P.rx = 46 * k * k; P.tx = -s * 60 * k * o.u;
    },
    // the canvas is lifted off its easel and carried past on the right, the title and the tray lie down
    easel: function (o, e) {
      var k = part(e, o.i, o.n, .08); if (o.i !== 1) { hinge(0, o.t + o.h); P.rx = 84 * k; P.ty = (o.i ? 190 : 90) * k * o.u; return; }
      hinge(o.l + o.w, o.cy); P.ry = -58 * k; P.rx = 26 * k; P.rz = 11 * k; P.tx = 210 * k * o.u; P.ty = -70 * k * o.u;
    },
    // one big plate on overhead tracks
    overhead: function (o, e) { var k = ease(e); hinge(0, o.t); P.rx = -84 * k; P.ty = -150 * k * o.u; },
    // three cards fanned like a hand, from a pivot far below, while the heading lifts off
    fan: function (o, e) {
      var k = part(e, o.i, o.n, .05), m = o.i - 2; if (!o.i) { hinge(0, o.t); P.rx = -60 * k; P.ty = -170 * k * o.u; return; }
      hinge(0, o.t + o.h + 620 * o.u); P.rz = m * 23 * k; P.ry = m * -24 * k; if (!m) { P.ty = 300 * k * o.u; P.rx = 54 * k; } else P.ty = -60 * k * o.u;
    },
    // the last room can't be passed, so its letter opens as you arrive
    letter: function (o, e) { var k = part(e, o.i, o.n, .10); if (!o.i) { hinge(o.l + o.w, 0); P.ry = -74 * k; } else { hinge(0, o.t); P.rx = (o.i % 2 ? -72 : 72) * k; P.ty = 40 * k * o.u; } }
  };
  // The six project rooms, then the rooms that follow them. A seventh project starts the list again.
  var PROJECTS = ["doors", "table", "louvres", "pinwheel", "book", "tickets"], KIND = { atelier: "easel", numbers: "overhead", work: "fan", contact: "letter" };
  function plan(rooms) { var n = 0; return rooms.map(function (r) { return r.kind === "project" ? PROJECTS[n++ % PROJECTS.length] : KIND[r.kind] || null; }); }

  var REST = "translate3d(0px,0px,0) rotateX(0deg) rotateY(0deg) scale(1)";
  function flat(x, y, q) { return "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) rotateX(0deg) rotateY(0deg) scale(" + q.toFixed(5) + ")"; }
  // x, y: parallax. q: size at this distance. d: distance to the eye in the card's own pixels
  function folded(name, o, e, x, y, q, d) {
    P.hx = P.hy = P.tx = P.ty = P.tz = P.rx = P.ry = P.rz = 0; MOVES[name](o, e);
    return "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) scale(" + q.toFixed(5) + ") perspective(" + d.toFixed(1) + "px) translate3d(" + (P.hx + P.tx).toFixed(2) + "px," + (P.hy + P.ty).toFixed(2) + "px," + P.tz.toFixed(2) + "px) rotateZ(" + P.rz.toFixed(3) + "deg) rotateY(" + P.ry.toFixed(3) + "deg) rotateX(" + P.rx.toFixed(3) + "deg) translate3d(" + (-P.hx).toFixed(2) + "px," + (-P.hy).toFixed(2) + "px,0)";
  }
  window.SNFolds = { plan: plan, moves: MOVES, rest: REST, flat: flat, folded: folded };
})();
