#!/usr/bin/env python3
"""Import new Google Scholar records while preserving locally curated metadata."""
import argparse
import json
import re
from datetime import date
from html import unescape
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
PROFILE = "6k_LhSoAAAAJ"
URL = f"https://scholar.google.com/citations?user={PROFILE}&hl=en&cstart=0&pagesize=100&sortby=pubdate"
HEADING = "## Full Paper List"


def text(html):
    return ' '.join(unescape(re.sub(r'<[^>]*>', '', html)).split())


def parse(raw):
    encoding = re.search(rb'charset=["\x27]?([\w-]+)', raw[:1024], re.I)
    html = raw.decode(encoding[1].decode() if encoding else 'utf-8')
    rows = re.findall(r'<tr class="gsc_a_tr"[^>]*>(.*?)</tr>', html, re.S)
    count = re.search(r'id="gsc_a_nn">Articles 1(?:&ndash;|–|-)(\d+)<', html)
    if (not re.search(r'id="gsc_prf_in">Bozitao Zhong<', html)
            or not re.search(r'<button [^>]*id="gsc_bpf_more"[^>]*\bdisabled\b', html)
            or not count or int(count[1]) != len(rows) or not rows):
        raise ValueError("Expected the complete Bozitao Zhong profile with all rows visible.")
    records = {}
    for row in rows:
        ident = re.search(r'citation_for_view=' + PROFILE + r'(?::|%3A)([\w-]+)', row)
        title = re.search(r'class="gsc_a_at"[^>]*>(.*?)</a>', row, re.S)
        fields = re.findall(r'class="gs_gray"[^>]*>(.*?)</div>', row, re.S)
        year = re.search(r'class="gsc_a_y"[^>]*>.*?\b((?:19|20)\d\d)\b', row, re.S)
        if not (ident and title and len(fields) == 2 and year) or ident[1] in records:
            raise ValueError("Missing or duplicate citation data.")
        authors = re.sub(r',?\s*(?:\.\.\.|…)$', ' et al.', text(fields[0]))
        authors = re.sub(r'\bB ZHONG\b', 'B Zhong', authors)
        source = text(fields[1].split('<span')[0])
        if not authors or not source or not text(title[1]):
            raise ValueError("Incomplete publication.")
        records[ident[1]] = (authors, text(title[1]), source, year[1])
    return records


def new_entry(key, record):
    authors, title, source, year = record
    url = f"https://scholar.google.com/citations?view_op=view_citation&citation_for_view={PROFILE}:{key}"
    arxiv = re.search(r'arXiv:(\d{4}\.\d+)', source, re.I)
    venue = re.split(r'\s+\d{1,3}(?:\s*\(|,)|,', source)[0]
    if arxiv:
        url, venue, kind = 'https://arxiv.org/abs/' + arxiv[1], 'arXiv', 'Preprint'
    elif re.match(r'(bio|med)Rxiv', source, re.I):
        kind = 'Preprint'
    elif 'workshop' in source.lower():
        kind = 'Workshop'
    elif re.search(r'NeurIPS|ICLR|ICML|BIBM|conference|proceedings|Neural Information Processing Systems', source, re.I):
        kind = 'Conference'
    else:
        kind = 'Journal'
    tags = [label for pattern, label in [
        ('antibod', 'Antibodies'), ('enzym', 'Enzymes'), ('evolut', 'Evolution'),
        ('dynamics|conformation', 'Dynamics'), ('benchmark', 'Benchmarks'),
        ('design|engineering', 'Protein design'), ('genom', 'Genomics'),
        ('structur', 'Structure'), ('function', 'Function'),
        ('learning|language model', 'Machine learning')
    ] if re.search(pattern, title, re.I)][:2]
    return f'{authors} [{title}]({url}) {venue} ({year}). <!-- {key} | {kind} | {", ".join(tags)} |  -->'


def merge(markdown, records):
    header, heading, old = markdown.partition(HEADING)
    if not heading:
        raise ValueError("Missing bibliography heading.")
    ids = re.findall(r'<!-- ([\w-]+) \|', old)
    if set(ids) - records.keys() or len(ids) != len(set(ids)):
        raise ValueError("A previous Scholar ID is missing or duplicated. Review before importing.")
    # Never assign an existing URL to a different result. Keep every old line,
    # including manual notes, and only add previously unseen IDs and titles.
    normalize = lambda s: re.sub(r'\W+', '', s.casefold())
    seen = {normalize(t) for t in re.findall(r'\[([^\n]+?)\]\(https?://', old)}
    additions = []
    for key, record in records.items():
        title = normalize(record[1])
        if key not in ids and title not in seen:
            additions.append(new_entry(key, record))
            seen.add(title)
    if not additions:
        return markdown
    added = '\n'.join(f'{n}. {row}' for n, row in enumerate(additions, 1))
    rest = re.sub(r'^(\d+)\. ', lambda m: f'{int(m[1]) + len(additions)}. ', old, flags=re.M)
    return header + heading + '\n\n' + added + '\n' + rest.lstrip('\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html', type=Path, help='Use a saved English Scholar profile with all works shown.')
    args = parser.parse_args()
    md = ROOT / 'research.md'
    if args.html:
        raw = args.html.read_bytes()
    else:
        with urlopen(URL, timeout=25) as response:
            raw = response.read()
    records = parse(raw)
    updated = merge(md.read_text(encoding='utf-8'), records)
    snapshot = json.dumps({'updated': date.today().isoformat(), 'markdown': updated}, ensure_ascii=False)
    js = ROOT / 'publications.js'
    for path, data in [(md, updated), (js, f'const publicationSnapshot = {snapshot};\n')]:
        if not path.exists() or path.read_text(encoding='utf-8') != data:
            temp = path.with_suffix(path.suffix + '.tmp')
            temp.write_text(data, encoding='utf-8')
            temp.replace(path)
    print(f'Checked {len(records)} Scholar records. Review research.md and publications.js before publishing.')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError) as err:
        raise SystemExit(f'Could not sync Scholar: {err}')
