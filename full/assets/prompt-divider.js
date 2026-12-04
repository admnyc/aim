(() => {
  const storageKey = 'nexus-prompt-divider-share-v1';
  const viewport = document.getElementById('material-content-viewport');
  if (!viewport) return;

  const divider = document.createElement('div');
  const clamp = value => Math.max(.25, Math.min(.75, value));
  const defaultShare = 1.2 / 2.2;
  const isRevision = () => document.body.dataset.nexusMode === 'revision';
  let share = null;
  let revisionShare = null;
  let drag = null;
  let lastTap = 0;
  let scheduled = false;
  let prompts = null;
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored !== null && Number.isFinite(Number(stored))) share = clamp(Number(stored));
  } catch {}

  divider.id = 'nexus-prompt-divider';
  divider.hidden = true;
  divider.tabIndex = 0;
  divider.setAttribute('role', 'separator');
  divider.setAttribute('aria-label', 'Resize lesson content and learning prompts');
  divider.setAttribute('aria-controls', 'material-frame nexus-overview-framing');
  divider.setAttribute('aria-orientation', 'vertical');
  divider.setAttribute('aria-valuemin', '25');
  divider.setAttribute('aria-valuemax', '75');
  divider.title = 'Drag or use arrow keys to resize. Double-click or press Home to reset.';
  if (getComputedStyle(viewport).position === 'static') viewport.style.position = 'relative';
  viewport.append(divider);

  function apply() {
    const settings = {
      '--lesson-passage-track': share === null ? null : share + 'fr',
      '--lesson-card-track': share === null ? null : (1 - share) + 'fr',
      '--lesson-passage-share': share,
    };
    for (const [property, value] of Object.entries(settings)) {
      if (value === null) viewport.style.removeProperty(property);
      else viewport.style.setProperty(property, value);
    }
  }

  function currentShare() {
    return isRevision() ? (revisionShare ?? .5) : (share ?? defaultShare);
  }

  function setRevisionShare(value) {
    revisionShare = value;
    if (value === null) viewport.style.removeProperty('--revision-split-share');
    else viewport.style.setProperty('--revision-split-share', String(value));
  }

  function resize(value) {
    if (isRevision()) setRevisionShare(value);
    else {
      share = value;
      apply();
    }
    schedule();
  }

  function save() {
    try {
      if (share === null) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, String(share));
    } catch {}
  }

  function reset() {
    resize(null);
    if (!isRevision()) save();
  }

  function sync() {
    const occupied = prompts && !prompts.hidden && [...prompts.children].some(card => {
      if (card.hidden || card.getAttribute('aria-hidden') === 'true' || (card.tagName === 'DIALOG' && !card.open)) return false;
      const style = getComputedStyle(card);
      return style.display !== 'none' && style.position !== 'fixed';
    });
    if ((!occupied || !isRevision()) && revisionShare !== null) setRevisionShare(null);
    const dividerValue = String(Math.round(currentShare() * 100));
    if (divider.getAttribute('aria-valuenow') !== dividerValue) divider.setAttribute('aria-valuenow', dividerValue);
    const controls = isRevision()
      ? 'nexus-unit-revision-page nexus-overview-framing'
      : 'material-frame nexus-overview-framing';
    if (divider.getAttribute('aria-controls') !== controls) divider.setAttribute('aria-controls', controls);
    viewport.classList.toggle('nexus-empty-prompt-column', !occupied);
    const area = viewport.getBoundingClientRect();
    const column = prompts?.getBoundingClientRect();
    const sideBySide = !!occupied && !!column && column.left > area.left + 10 &&
      column.left < area.right - 10 && getComputedStyle(viewport).display === 'grid';
    if (divider.hidden === sideBySide) divider.hidden = !sideBySide;
    if (sideBySide) {
      const left = column.left - area.left + viewport.scrollLeft + 'px';
      if (divider.style.left !== left) divider.style.left = left;
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; sync(); });
  }

  divider.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    divider.focus({preventScroll:true});
    drag = {id:event.pointerId, x:event.clientX, revision:isRevision(), moved:false};
    try { divider.setPointerCapture(event.pointerId); } catch {}
  });
  window.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId || drag.revision !== isRevision() || divider.hidden) return;
    if (Math.abs(event.clientX - drag.x) > 4) drag.moved = true;
    if (!drag.moved) return;
    const area = viewport.getBoundingClientRect();
    const rail = document.getElementById('passage-control-rail');
    const railWidth = viewport.classList.contains('has-passage-control-rail') ? rail?.offsetWidth || 0 : 0;
    resize(clamp((event.clientX - area.left - railWidth) / Math.max(1, area.width - railWidth)));
  });
  function finish(event) {
    if (drag?.id !== event.pointerId) return;
    if (drag.moved) {
      if (!drag.revision) save();
    } else if (event.type === 'pointerup' && event.pointerType === 'touch') {
      const now = Date.now();
      if (now - lastTap < 350) { reset(); lastTap = 0; }
      else lastTap = now;
    }
    drag = null;
  }
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, finish);
  divider.addEventListener('lostpointercapture', finish);
  divider.addEventListener('dblclick', reset);
  divider.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') { reset(); return; }
    resize(clamp(currentShare() + (event.key === 'ArrowLeft' ? -.025 : .025)));
    if (!isRevision()) save();
  });

  const sizeObserver = new ResizeObserver(schedule);
  sizeObserver.observe(viewport);
  function watchPrompts() {
    const current = viewport.querySelector(':scope > #nexus-overview-framing');
    if (current === prompts) return;
    if (prompts) sizeObserver.unobserve(prompts);
    prompts = current;
    if (prompts) sizeObserver.observe(prompts);
  }
  const contentObserver = new MutationObserver(records => {
    if (records.every(record => record.target === divider)) return;
    watchPrompts();
    schedule();
  });
  contentObserver.observe(viewport, {
    childList:true, subtree:true, attributes:true,
    attributeFilter:['hidden', 'class', 'open', 'aria-hidden'],
  });
  window.addEventListener('nexus-mode-change', schedule);
  watchPrompts();
  apply();
  schedule();
})();
