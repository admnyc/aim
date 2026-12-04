(() => {
  const highlightName = 'passage-reading-selection';
  const sentenceSegmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(document.documentElement.lang || 'en', { granularity: 'sentence' })
    : null;

  function sentences(text) {
    if (sentenceSegmenter) return Array.from(sentenceSegmenter.segment(text));
    return Array.from(text.matchAll(/[\s\S]+?(?:[.!?]+(?=\s|$)|$)/g), match => ({
      segment: match[0],
      index: match.index,
    }));
  }

  function wordRange(entry) {
    const range = document.createRange();
    if (entry.node.nodeType === Node.TEXT_NODE) {
      range.setStart(entry.node, entry.start);
      range.setEnd(entry.node, entry.finish);
    } else {
      range.selectNode(entry.node);
    }
    return range;
  }

  function wordRects(entry) {
    return Array.from(wordRange(entry).getClientRects()).filter(rect => rect.width && rect.height);
  }

  function renderedLines(mapping) {
    const lines = [];
    let line;
    for (const entry of mapping) {
      // Keep a mathematical expression intact, even if it has several glyphs.
      const rect = wordRects(entry)[0];
      if (!rect) continue;
      const middle = (rect.top + rect.bottom) / 2;
      if (!line || middle < line.top || middle > line.bottom) {
        line = { top: rect.top, bottom: rect.bottom, words: [] };
        lines.push(line);
      }
      line.words.push(entry);
    }
    return lines.map(line => line.words);
  }

  function units(card, mode) {
    const { text, mapping } = window.buildClassroomSpeech(card);
    if (!mapping.length) return [];
    if (mode === 'card') return [{ text, mapping }];
    let groups;
    if (mode === 'paragraph') {
      groups = Array.from(card.querySelectorAll('p'), paragraph =>
        mapping.filter(entry => paragraph.contains(entry.node))
      );
    } else if (mode === 'line') {
      groups = renderedLines(mapping);
    } else {
      groups = sentences(text).map(({ index, segment }) =>
        mapping.filter(entry => entry.at >= index && entry.at < index + segment.length)
      );
    }
    return groups.filter(words => words.length).map(words => {
      const start = words[0].at;
      return {
        text: text.slice(start, words.at(-1).end),
        mapping: words.map(entry => ({ ...entry, at: entry.at - start, end: entry.end - start })),
      };
    }).filter(unit => /[\p{L}\p{N}]/u.test(unit.text));
  }

  function nearestUnit(choices, { clientX, clientY }) {
    let index = 0;
    let best = Infinity;
    choices.forEach((unit, candidate) => {
      for (const rect of unit.mapping.flatMap(wordRects)) {
        const dy = Math.max(rect.top - clientY, clientY - rect.bottom, 0);
        const dx = Math.max(rect.left - clientX, clientX - rect.right, 0);
        const distance = dy * 2 + dx;
        if (distance < best) {
          best = distance;
          index = candidate;
        }
      }
    });
    return index;
  }

  window.nexusPassageSentences = sentences;
  window.installPassageClickReader = (stage, { mode, voice, stop, setStatus, setReading }) => {
    let activeCard;
    let activeIndex = 0;

    function clear() {
      CSS.highlights?.delete(highlightName);
      activeCard?.classList.remove('click-reading-card');
      activeCard = undefined;
      activeIndex = 0;
    }

    function select(card, index, unit) {
      clear();
      activeCard = card;
      activeIndex = index;
      if (mode() === 'card' || !CSS.highlights || !window.Highlight) {
        card.classList.add('click-reading-card');
      } else {
        CSS.highlights.set(highlightName, new Highlight(...unit.mapping.map(wordRange)));
      }
    }

    function read(card, choices, index) {
      const unit = choices[index];
      if (!unit) return;
      stop();
      select(card, index, unit);
      setStatus('Reading ' + mode() + '…');
      setReading(true);
      window.readClassroomText(unit.text, null, {
        voice,
        follow: unit,
        announceEnd: false,
        onComplete: () => {
          setReading(false);
          setStatus('Finished reading.');
        },
        onInterrupted: () => {
          setReading(false);
          setStatus('Reading stopped.');
        },
      });
    }

    stage.addEventListener('click', event => {
      if (mode() === 'auto' || event.target.closest('a,button,input,select,textarea,summary,[contenteditable]')) return;
      const card = event.target.closest('.animation-step');
      if (!card || !document.getSelection()?.isCollapsed) return;
      const choices = units(card, mode());
      read(card, choices, nearestUnit(choices, event));
    });

    stage.addEventListener('keydown', event => {
      const card = event.target;
      if (mode() === 'auto' || !card.matches('.animation-step')) return;
      const keys = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };
      if (!(event.key in keys) && event.key !== 'Enter' && event.key !== ' ') return;
      const choices = units(card, mode());
      if (!choices.length) return;
      event.preventDefault();
      const index = activeCard === card ? Math.min(activeIndex, choices.length - 1) : 0;
      if (!(event.key in keys)) {
        read(card, choices, index);
        return;
      }
      const next = Math.max(0, Math.min(choices.length - 1, index + keys[event.key]));
      select(card, next, choices[next]);
      setStatus(mode().replace(/^./, char => char.toUpperCase()) + ' ' + (next + 1) + ' of ' + choices.length);
    });

    return clear;
  };
})();
