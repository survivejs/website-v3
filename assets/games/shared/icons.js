const paths = {
  mic: '<rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 10v1a7 7 0 0014 0v-1M12 18v4M9 22h6"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none"/>',
  harp: '<path d="M3 19 5 5q0-3 3-1l13 12q2 3-2 3ZM7 7v9m3-6v6m3-4v4m3-1.6V16" stroke-width="1.7"/>',
  forge: '<path d="M2 9h20l-4 5h-3l1 4h3v2H6v-2h3l1-4H7L2 9ZM9 6 7 3m6 3 2-3m3 4 3-2" stroke-width="1.8"/>',
  water:
    '<path d="M3 8q3.5-2.8 6.5 0t6 0q3-2.6 6 0M3 13q3.5-2.8 6.5 0t6 0q3-2.6 6 0M3 18q3.5-2.8 6.5 0t6 0q3-2.6 6 0"/>',
  emblem:
    '<path d="M12 1l2.7 5.7L20 4l-2.7 5.3L23 12l-5.7 2.7L20 20l-5.3-2.7L12 23l-2.7-5.7L4 20l2.7-5.3L1 12l5.7-2.7L4 4l5.3 2.7Z" stroke-width="1.5"/><path d="m12 7 4 5-4 5-4-5Z" fill="currentColor" stroke="none"/>',
  book: '<path d="M12 6C8.4 3.5 4.9 3.7 2 4.5v14c3-.9 6.4-1.1 10 1.4 3.6-2.5 7-2.3 10-1.4v-14c-2.9-.8-6.4-1-10 1.5Zm0 0v13"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5L2 9Zm4 2.5V17q6 5 12 0v-5.5M22 9v7"/>',
  chev: '<path d="m5 9 7 7 7-7" stroke-width="3"/>',
  play: '<path d="M5 4a2 2 0 0 1 3-1.7L21 10a2.3 2.3 0 0 1 0 4L8 21.7A2 2 0 0 1 5 20Z" fill="currentColor" stroke="none"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4.29 2.3C12.2 12.1 12 12.6 12 13.7M12 17h.01"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3ZM16 8.5a5 5 0 0 1 0 7M19 5.5a9.3 9.3 0 0 1 0 13"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m-6 0 6-6"/>',
  settings:
    '<circle cx="12" cy="12" r="3.3"/><path d="m9.3 4.4.64-2.2h4.12l.64 2.2 2.4 1.39 2.32-.46 2.05 3.6-1.52 1.74v2.66l1.52 1.74-2.05 3.6-2.32-.46-2.4 1.39-.64 2.2H9.94l-.64-2.2-2.4-1.39-2.32.46-2.05-3.6 1.52-1.74v-2.66L2.53 8.93l2.05-3.6 2.32.46Z"/>',
  trophy:
    '<path d="M7 4H3v2c0 3.7 1.6 6 6 6.5M17 4h4v2c0 3.7-1.6 6-6 6.5M12 15v4M8 21h8" stroke-width="2.2"/><path d="M6.5 3h11v4.3c0 5.1-2.6 8.3-5.5 8.3s-5.5-3.2-5.5-8.3Z" fill="currentColor"/><path d="M9 5.3q0 4.2 1.4 5.5" stroke="#fff5c3" stroke-width="1.5"/>',
  pause:
    '<rect x="5.5" y="4" width="4.4" height="16" rx="1.45" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4.4" height="16" rx="1.45" fill="currentColor" stroke="none"/>',
  x: '<path d="M6 6l12 12m0-12L6 18"/>',
  heart:
    '<path d="M12 21C9 18 2 13.7 2 8.5A5.4 5.4 0 0 1 12 5.4a5.4 5.4 0 0 1 10 3.1C22 13.7 15 18 12 21Z" fill="currentColor"/><path d="M5.5 8q.4-1.8 2-1.9" stroke="#ffcbc6"/>',
  keyboard:
    '<rect x="1" y="5" width="22" height="14" rx="3"/><path d="M5 9h.1M8.5 9h.1M12 9h.1M15.5 9h.1M19 9h.1M5 12h.1M8.5 12h.1M12 12h.1M15.5 12h.1M19 12h.1M8 15.5h8"/>',
  erase: '<path d="M8 5h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-6-7ZM12 9l6 6m0-6-6 6"/>',
  bulb: '<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4"/>',
  check: '<path d="m5 12 4 4L20 5" stroke-width="3"/>',
  repeat: '<path d="M4 10a8 8 0 1 1 .6 6M4 4v6h6"/>',
  brain:
    '<path d="M12 6a3 3 0 0 0-6 .1A4 4 0 0 0 4 13a4 4 0 0 0 1.9 6A3.5 3.5 0 0 0 12 18V6a3 3 0 0 1 6 .1 4 4 0 0 1 2 6.9 4 4 0 0 1-1.9 6 3.5 3.5 0 0 1-6.1-1M7 10q5 1 5 6m5-6q-5 1-5 6"/>',
};
export function svg(icon) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[icon] +
    '</svg>'
  );
}
export const icon = (name) => '<i data-icon="' + name + '">' + svg(name) + '</i>';
document.querySelectorAll('i[data-icon]').forEach((i) => (i.innerHTML = svg(i.dataset.icon)));
