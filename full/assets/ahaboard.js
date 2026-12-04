(() => {
  'use strict';

  const pilotEnabled = false;
  if (!pilotEnabled) return;

  const replays = {
    'Algebra 2|4|1': {
      title: 'AhaBoard test replay',
      url: 'https://ahaboard.ai/r/2a22ces1y1'
    }
  };
  const toolbar = document.getElementById('presentation-toolbar');
  const lessonFrame = document.getElementById('material-frame');
  if (!toolbar) return;

  const launch = document.createElement('button');
  launch.type = 'button';
  launch.id = 'open-ahaboard';
  launch.textContent = 'AhaBoard';
  launch.hidden = true;
  launch.setAttribute('aria-controls', 'ahaboard-lesson-popout');
  launch.setAttribute('aria-expanded', 'false');
  toolbar.insertBefore(launch, toolbar.querySelector('#open-face-clock'));
  const launchTab = document.createElement('a');
  launchTab.textContent = 'Open in a tab';
  launchTab.target = '_blank';
  launchTab.rel = 'noopener noreferrer';
  launchTab.hidden = true;
  launch.after(launchTab);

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
    launchTab.hidden = true;
    if (restoreFocus && !launch.hidden) launch.focus();
  }

  let watchedHeadingDocument;
  let placementFrame;
  const headingObserver = new MutationObserver(queueLaunchPlacement);

  function queueLaunchPlacement() {
    if (placementFrame) return;
    placementFrame = requestAnimationFrame(() => {
      placementFrame = null;
      let lessonDocument;
      try {
        if (currentReplay && lessonFrame?.hasAttribute('srcdoc')) {
          lessonDocument = lessonFrame.contentDocument;
        }
      } catch {}
      if (watchedHeadingDocument !== lessonDocument) {
        headingObserver.disconnect();
        watchedHeadingDocument = lessonDocument;
        if (lessonDocument?.body) headingObserver.observe(lessonDocument.body, {
          childList: true,
          subtree: true
        });
      }
      const controls = lessonDocument?.querySelector('.compact-material-title > .heading-controls-menu');
      if (controls) {
        if (launchTab.nextElementSibling === controls) return;
        launch.removeAttribute('aria-controls');
        launch.style.cssText = 'order:2;flex:none;min-height:44px;padding:6px 12px;border:1px solid var(--site-accent,#377fa9);border-radius:6px;background:var(--site-tint,#edf5ff);color:var(--site-ink,#173c5b);font:700 15px Arial,sans-serif;cursor:pointer';
        launchTab.style.cssText = 'order:2;flex:none;font:700 14px Arial,sans-serif;color:var(--site-ink,#173c5b)';
        controls.before(launch, launchTab);
      } else if (launch.parentElement !== toolbar) {
        launch.setAttribute('aria-controls', 'ahaboard-lesson-popout');
        launch.removeAttribute('style');
        launchTab.removeAttribute('style');
        const clock = toolbar.querySelector('#open-face-clock');
        toolbar.insertBefore(launch, clock);
        toolbar.insertBefore(launchTab, clock);
      }
    });
  }

  function syncLesson() {
    const context = window.nexusIllustratedContext();
    const replay = context.section === 'summary' ? replays[context.lessonKey] : undefined;
    if (replay !== currentReplay) dismiss();
    currentReplay = replay;
    launch.hidden = !replay;
    queueLaunchPlacement();
  }

  function openReplayWindow() {
    if (!currentReplay) return;
    const bounds = window.nexusRightColumnBounds();
    const scale = window.outerWidth / window.innerWidth || 1;
    const browserChrome = Math.max(0, window.outerHeight - window.innerHeight * scale);
    const left = Math.round(window.screenX + bounds.left * scale);
    const top = Math.round(window.screenY + browserChrome + bounds.top * scale);
    const width = Math.min(screen.availWidth, Math.max(360, Math.round(bounds.width * scale)));
    const height = Math.min(screen.availHeight, Math.max(320, Math.round(bounds.height * scale - Math.max(64, browserChrome))));
    window.open(currentReplay.url, '_blank', `popup,noopener,noreferrer,left=${left},top=${top},width=${width},height=${height}`);
  }

  launch.addEventListener('click', () => {
    if (!currentReplay) return;
    if (!currentReplay.embedUrl) {
      launchTab.href = currentReplay.url;
      launchTab.hidden = false;
    }
    if (panel.hidden) {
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
    }
    if (!currentReplay.embedUrl) openReplayWindow();
  });
  openReplay.addEventListener('click', openReplayWindow);
  expand.addEventListener('click', () => {
    place(panel.dataset.popoutPlacement !== 'pane3');
    expand.focus({preventScroll: true});
  });
  close.addEventListener('click', () => dismiss(true));
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss(true);
  });
  lessonFrame?.addEventListener('load', queueLaunchPlacement);
  window.addEventListener('nexus-illustrated-context', syncLesson);
  syncLesson();
})();
