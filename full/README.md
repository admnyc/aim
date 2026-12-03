# Nexus Lesson Flow · Full with Regents

## Local review

Extract the entire package into its own folder. To review it in a browser, start a local static web server from that folder.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Lesson Presentation opens in a separate browser window. The package includes the lesson archive and illustrations. External services and linked PDFs require their usual network access and permissions.

## AhaBoard pilot

In Algebra 2, open Unit 4, Lesson 1 and select Lesson Overview. Select **AhaBoard** beside the Lesson Overview heading to launch the replay in a separate window. Use **Expand to Pane 3** and **Return to Column 2** to move the panel. **Open AhaBoard window** requests a compact browser window for the replay. **Open in a tab** is also available. The browser controls whether the site address appears.

The replay is a sample for testing panel placement. Add lesson-specific share links to the replay map in `assets/ahaboard.js`. Set `embedUrl` only for a provider-supported URL verified to allow the AIM host.

## File structure

- `index.html` contains the page markup and startup order.
- `assets/lesson-flow.js` runs lesson navigation, presentation, the bell schedule, settings, and main lesson annotation.
- `assets/lesson-catalog.js` and `assets/lesson-content.js` hold the preserved catalog, archive, and lesson data.
- `assets/lesson-framing.js`, `assets/illustrated-lessons.js`, and `assets/animated-lessons.js` manage lesson prompts, visuals, and the Algebra 2 Unit 4 animations.
- `assets/lesson-popouts.js`, `assets/popout-ink.js`, and `assets/prompt-divider.js` manage popout placement, popout ink, and column sizing.
- `visuals/` organizes the source graphs and infographics by course, unit, and lesson.

- `regents/` contains the seven NYSED question data files. The Related Regents Questions button in Practice requests them on first use.
- Keep `assets/regents-browser.js` and `regents/` in their current relative locations.

## GitHub Pages staging

This build uses relative asset paths and works from a repository subdirectory. After deployment is approved, copy the extracted contents into the chosen edition’s publishing folder, including `.nojekyll`. Keep `index.html`, `assets/`, and `visuals/` together. A private repository can still produce a publicly accessible Pages site depending on account configuration. Verify the hosting audience separately. The page’s `noindex` directive is a search instruction.

Keep the existing ILC backup in its current publishing location.
