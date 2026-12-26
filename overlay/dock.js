// 보조창을 게임 창 옆 어디에 둘지 계산한다. 단위는 DIP.
// g: 게임 바깥 틀, a: 작업 영역, z: 화면 배율, css: 기준 크기. 자리가 없으면 null.
function dock(g, a, z, base, min = 300) {
  const right = a.x + a.width - (g.x + g.width), left = g.x - a.x, need = min * z, want = base.width * z, gap = 4;
  const side = right - gap >= need && (right >= Math.min(left, want) || left - gap < need) ? 'right' : left - gap >= need ? 'left' : null;
  if (!side) return null;
  const width = Math.round(Math.min(want, (side === 'right' ? right : left) - gap));
  const height = Math.round(Math.min(a.height, Math.max(base.fit ? g.height : base.height * z, 300 * z)));
  const y = Math.round(Math.min(Math.max(g.y, a.y), a.y + a.height - height));
  return { x: Math.round(side === 'right' ? g.x + g.width + gap : g.x - gap - width), y, width, height, side };
}
module.exports = dock;
