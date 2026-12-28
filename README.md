# Bozitao Zhong

This is a static GitHub Pages site. The four glass cards and the reading view share one page. Fonts, artwork and the résumé are local. No build step or package installation is required.

Open [index.html](index.html) for an offline preview. To test Markdown updates, serve the folder locally with `python3 -m http.server 8000 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8000/).

## Editing

- Edit the profile, affiliation, contact links, featured papers and long research overview in [index.html](index.html). The three short research area descriptions are in [script.js](script.js).
- Keep the full bibliography under **Full Paper List** in [research.md](research.md). Use one numbered Markdown link per line, optionally adding authors before the link and a citation after it. The hosted page reads this list in order and updates the count and search results. The HTML includes a snapshot for offline use or when Markdown is unavailable.
- Replace [_media/resume.pdf](_media/resume.pdf) to update the résumé without changing its address.
- The previous Docsify cover is preserved in [_coverpage.md](_coverpage.md) for reference. GitHub Pages uses [CNAME](CNAME) and `.nojekyll` as before.

## Links

The cards use `#home`, `#research`, `#publications` and `#contact`. The long research page preserves `#/research`, `#/research?id=main-projects`, the four project heading links and `#/research?id=full-paper-list`. Share `#/publications` to open the bibliography directly.

The glass surfaces and movement use CSS and the Web Animations API, with a reduced motion mode. The images and SVG artwork come from the glass portfolio template. Geist and Newsreader are bundled under their respective SIL Open Font Licenses in [assets](assets/).
