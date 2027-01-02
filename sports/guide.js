// A guide to each mode, a few to a page, reached from a sport's How to play page. list: [[name, what you do]]
const EACH = 7;
export function modeGuide(K, list) {
  let at = 0; const pages = Math.ceil(list.length / EACH);
  K.pages.modes = ui => {
    ui.title('Guide to each mode'); ui.text(`${at + 1} of ${pages}`, ui.MW - 44, 70, 34, '#b6bfd0', 240, 700, 'right');
    list.slice(at * EACH, at * EACH + EACH).forEach(([name, what], i) => { const y = 150 + i * 90; ui.text(name, 44, y, 38, ui.g.strokeStyle = '#ffd76a', 1300, 900); ui.text(what, 44, y + 42, 30, '#e4e9f2', ui.MW - 88); });
    ui.btn('Back', 44, 812, 300, 92, () => K.go('how'));
    if (pages > 1) ui.btn('Next page', ui.MW - 444, 812, 400, 92, () => { at = (at + 1) % pages; K.go('modes'); });
  };
  const how = K.pages.how; K.pages.how = ui => { how(ui); ui.btn('Guide to each mode', ui.MW - 524, 28, 480, 78, () => { at = 0; K.go('modes'); }, { size: 34 }); };
}
