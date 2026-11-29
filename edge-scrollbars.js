// Persistent edge rails, independent of the operating system's auto-hiding scrollbars.
const regions = new Map();
let pending = false;
const observer = new ResizeObserver(schedule);
function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; update(); });
}
function register(target) {
  if (regions.has(target)) return;
  const page = target === document.scrollingElement;
  const rail = document.createElement('div');
  rail.className = 'edge-scrollbar';
  rail.hidden = true;
  rail.tabIndex = 0;
  rail.setAttribute('role', 'scrollbar');
  rail.setAttribute('aria-orientation', 'vertical');
  rail.setAttribute('aria-label', page ? 'Page scroll' : 'Content scroll');
  if (!target.id) target.id = `edge-scroll-region-${regions.size}`;
  rail.setAttribute('aria-controls', target.id);
  const thumb = document.createElement('div');
  thumb.className = 'edge-scrollbar-thumb';
  rail.append(thumb);
  document.body.append(rail);
  target.classList.add('edge-scroll-host');
  const state = {rail, thumb, page, max:0, travel:0, height:0};
  regions.set(target, state);
  observer.observe(target);
  if (target.firstElementChild) observer.observe(target.firstElementChild);
  target.addEventListener('scroll', schedule, {passive:true});
  function move(value) { target.scrollTop = Math.max(0, Math.min(state.max, value)); schedule(); }
  rail.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    rail.focus({preventScroll:true});
    const rect = rail.getBoundingClientRect();
    const offset = event.clientY - rect.top;
    const thumbTop = target.scrollTop / state.max * state.travel;
    const grabbing = event.target === thumb;
    if (!grabbing) move((offset - state.height / 2) / state.travel * state.max);
    const startY = event.clientY, startScroll = target.scrollTop;
    rail.setPointerCapture(event.pointerId);
    const drag = e => move(startScroll + (e.clientY - startY) / state.travel * state.max);
    const end = () => { rail.removeEventListener('pointermove', drag); rail.removeEventListener('pointerup', end); rail.removeEventListener('pointercancel', end); };
    rail.addEventListener('pointermove', drag);
    rail.addEventListener('pointerup', end);
    rail.addEventListener('pointercancel', end);
  });
  rail.addEventListener('wheel', event => {
    event.preventDefault();
    const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? target.clientHeight : 1;
    move(target.scrollTop + event.deltaY * multiplier);
  }, {passive:false});
  rail.addEventListener('keydown', event => {
    const amount = {ArrowDown:40,ArrowUp:-40,PageDown:target.clientHeight,PageUp:-target.clientHeight}[event.key];
    if (amount !== undefined || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      move(event.key === 'Home' ? 0 : event.key === 'End' ? state.max : target.scrollTop + amount);
    }
  });
}
function update() {
  register(document.scrollingElement);
  document.querySelectorAll('.land-detail, .map-story, #sidebar').forEach(register);
  const active = [...document.querySelectorAll('button[data-land]')].find(button => button.getAttribute('aria-expanded') === 'true');
  for (const [target, state] of regions) {
    if (!target.isConnected) { state.rail.remove(); observer.unobserve(target); regions.delete(target); continue; }
    const {rail, thumb, page} = state;
    const style = getComputedStyle(target);
    const visible = page || (target.getClientRects().length && style.visibility !== 'hidden' && /auto|scroll/.test(style.overflowY));
    const viewport = page ? innerHeight : target.clientHeight;
    const max = target.scrollHeight - viewport;
    const button = target.dataset.detail ? [...document.querySelectorAll('button[data-land]')].find(item => item.dataset.land === target.dataset.detail) : null;
    const anchor = button || target;
    const rect = page ? {top:0,bottom:innerHeight,right:innerWidth} : anchor.getBoundingClientRect();
    const top = Math.max(0, rect.top), bottom = Math.min(innerHeight, rect.bottom);
    rail.hidden = !visible || max <= 1 || bottom <= top;
    if (rail.hidden) continue;
    const color = button ? getComputedStyle(button).getPropertyValue('--color') : target.classList.contains('map-story') ? style.getPropertyValue('--story-color') : active ? getComputedStyle(active).getPropertyValue('--color') : '#999';
    const width = innerWidth <= 700 ? 8 : 12;
    const trackHeight = bottom - top;
    state.max = max;
    state.height = Math.min(trackHeight, Math.max(28, trackHeight * viewport / target.scrollHeight));
    state.travel = Math.max(1, trackHeight - state.height);
    rail.style.cssText = `top:${top}px;left:${rect.right-width}px;height:${trackHeight}px;--edge-color:${color.trim() || '#999'}`;
    thumb.style.height = `${state.height}px`;
    thumb.style.transform = `translateY(${Math.min(1,target.scrollTop/max)*state.travel}px)`;
    rail.setAttribute('aria-valuemin', '0');
    rail.setAttribute('aria-valuemax', String(Math.round(max)));
    rail.setAttribute('aria-valuenow', String(Math.round(target.scrollTop)));
  }
}
new MutationObserver(records => {
  if (records.some(record => !record.target.closest?.('.edge-scrollbar'))) schedule();
}).observe(document.body, {subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','style','data-expanded']});
window.addEventListener('resize', schedule);
window.addEventListener('scroll', schedule, {passive:true});
document.fonts.ready.then(schedule);
schedule();
