(() => {
  'use strict';

  const replays = {
    'Algebra 2|4|1': {
      title: 'AhaBoard test replay',
      url: 'https://ahaboard.ai/r/2a22ces1y1'
    }
  };
  const toolbar = document.getElementById('presentation-toolbar');
  if (!toolbar) return;

  const launch = document.createElement('button');
  launch.type = 'button';
  launch.id = 'open-ahaboard';
  launch.textContent = 'AhaBoard';
  launch.hidden = true;
  launch.setAttribute('aria-controls', 'ahaboard-lesson-popout');
  launch.setAttribute('aria-expanded', 'false');
  toolbar.insertBefore(launch, toolbar.querySelector('#open-face-clock'));

  const panel = document.createElement('section');
  panel.id = 'ahaboard-lesson-popout';
  panel.setAttribute('aria-label', 'AhaBoard replay');
  panel.hidden = true;
  panel.innerHTML = `
    <header>
      <strong></strong>
      <button type="button" data-expand>Expand to Pane 3</button>
      <button type="button" aria-label="Close AhaBoard">×</button>
    </header>
    <iframe title="AhaBoard lesson replay" allow="autoplay; fullscreen" allowfullscreen hidden></iframe>
    <p data-replay-note>The replay opens in a separate window.</p>
    <footer>
      <button type="button" data-open-replay>Open AhaBoard window</button>
      <a target="_blank" rel="noopener noreferrer">Open in a tab</a>
    </footer>
  `;
  document.body.append(panel);

  const heading = panel.querySelector('strong');
  const frame = panel.querySelector('iframe');
  const note = panel.querySelector('[data-replay-note]');
  const expand = panel.querySelector('[data-expand]');
  const close = panel.querySelector('[aria-label="Close AhaBoard"]');
  const external = panel.querySelector('a');
  const openReplay = panel.querySelector('[data-open-replay]');
  let currentReplay;

  function place(inPane3) {
    if (inPane3) {
      panel.removeAttribute('data-lesson-dock');
      panel.dataset.popoutPlacement = 'pane3';
      const panes = document.getElementById('lesson-panes');
      let layer = document.getElementById('pane3-tool-layer');
      if (!layer) {
        layer = document.createElement('div');
        layer.id = 'pane3-tool-layer';
        panes.append(layer);
      }
      if (typeof layer.moveBefore === 'function') layer.moveBefore(panel, null);
      else layer.append(panel);
      window.refreshNexusColumnNavigation?.();
    } else {
      delete panel.dataset.popoutPlacement;
      window.dockNexusLessonPopout(panel);
      if (!panel.hidden) window.revealNexusLessonPopout(panel);
    }
    expand.textContent = inPane3 ? 'Return to Column 2' : 'Expand to Pane 3';
    window.syncClassroomToolPanes();
  }

  function dismiss(restoreFocus = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    frame.removeAttribute('src');
    place(false);
    launch.setAttribute('aria-expanded', 'false');
    if (restoreFocus && !launch.hidden) launch.focus();
  }

  function syncLesson() {
    const context = window.nexusIllustratedContext();
    const replay = context.section === 'summary' ? replays[context.lessonKey] : undefined;
    if (replay !== currentReplay) dismiss();
    currentReplay = replay;
    launch.hidden = !replay;
  }

  launch.addEventListener('click', () => {
    if (!panel.hidden) {
      dismiss(true);
      return;
    }
    if (!currentReplay) return;
    heading.textContent = currentReplay.title;
    external.href = currentReplay.url;
    // Only use an official embed URL that allows the Nexus host to frame it.
    const embedUrl = currentReplay.embedUrl;
    frame.hidden = !embedUrl;
    note.hidden = Boolean(embedUrl);
    if (embedUrl) frame.src = embedUrl;
    panel.hidden = false;
    place(false);
    launch.setAttribute('aria-expanded', 'true');
    expand.focus({preventScroll: true});
  });
  openReplay.addEventListener('click', () => {
    if (!currentReplay) return;
    const width = Math.min(1200, screen.availWidth);
    const height = Math.min(850, screen.availHeight);
    window.open(currentReplay.url, '_blank', `popup,noopener,noreferrer,width=${width},height=${height}`);
  });
  expand.addEventListener('click', () => {
    place(panel.dataset.popoutPlacement !== 'pane3');
    expand.focus({preventScroll: true});
  });
  close.addEventListener('click', () => dismiss(true));
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss(true);
  });
  window.addEventListener('nexus-illustrated-context', syncLesson);
  syncLesson();
})();
