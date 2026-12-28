# Bozitao Zhong

This is a static GitHub Pages site. The four glass cards and the reading view share one page. Fonts, artwork and the résumé are local. No build step or package installation is required.

Open [index.html](index.html) for an offline preview. To test Markdown updates, serve the folder locally with `python3 -m http.server 8000 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8000/).

## Editing

- Edit the profile, affiliation, contact links, featured papers and long research overview in [index.html](index.html). The three short research area descriptions are in [script.js](script.js).
- Replace [_media/resume.pdf](_media/resume.pdf) to update the résumé without changing its address.
- The previous Docsify cover is preserved in [_coverpage.md](_coverpage.md) for reference. GitHub Pages uses [CNAME](CNAME) and `.nojekyll` as before.

## Publications

The publication cards use [research.md](research.md). A local copy in [publications.js](publications.js) makes the bibliography available immediately and offline. On GitHub Pages, the site also reads the Markdown file and uses it if it has changed.

To import new papers from [Bozitao Zhong’s Google Scholar profile](https://scholar.google.com/citations?user=6k_LhSoAAAAJ&hl=en&sortby=pubdate), run `python3 tools/sync_scholar.py` from this folder. This is a manual refresh. If Scholar blocks the request, save the full English profile with all papers shown and run `python3 tools/sync_scholar.py --html profile.html` instead.

The importer checks the profile and stops if it finds an incomplete list or a missing citation ID. It adds unseen records, preserves edited citations and regenerates the offline copy. Check the proposed tags, types and links in [research.md](research.md). If a preprint has since been published, edit its existing record by hand. Run the same command after editing and publish both files together.

Keep one numbered citation per line under **Full Paper List**. The annotation holds the Scholar citation ID, publication type, topics and optional preprint link.

```md
1. Authors [Paper title](https://example.com/article) Venue (2026). <!-- scholarID | Journal | Structure, Dynamics | https://example.com/preprint -->
```

The year filter follows Scholar. Cards identify the Scholar year separately if the conference took place in another year. Topic and type tags toggle the matching filter. Search matches all entered words across the title, authors, venue, year and tags.

## Trp-cage artwork

The glass ribbon on Home and Research depicts the first NMR model of the Trp-cage miniprotein TC5b from [RCSB PDB entry 1L2Y](https://www.rcsb.org/structure/1L2Y) by Neidigh, Fesinmeyer and Andersen. The 3D rendering follows a smoothed trace of the 20 alpha carbons and shows the tryptophan side chain in gold. ImageGen added the final glass highlights. The colors and ribbon thickness are illustrative. The header and favicon use a simplified vector version of the fold.

## Links

The cards use `#home`, `#research`, `#publications` and `#contact`. The long research page preserves `#/research`, `#/research?id=main-projects`, the four project heading links and `#/research?id=full-paper-list`. Share `#/publications` to open the bibliography directly.

The glass surfaces and movement use CSS and the Web Animations API, with a reduced motion mode. The protein mark doubles as the favicon. The six transparent WebP sculptures are in [assets](assets/). Geist and Newsreader are bundled under their respective SIL Open Font Licenses in [assets](assets/).
