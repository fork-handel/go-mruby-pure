#!/usr/bin/env -S bash -c 'set -e;d=$(mktemp -d);trap "rm -rf $d" EXIT;tail -n+2 "$0">"$d/t.js";node "$(dirname "$0")/list-routes.mjs">"$d/r.json";nix run github:n-at-han-k/deno.nix#table -- "$d/t.js" "$d/r.json"'

const {state, load, subscribe} = window.table;

const table = document.querySelector('regular-table');
const file = document.querySelector('#file');

// A filter box above the table, plus the visible/total row count.
const bar = document.createElement('div');
bar.style.cssText = 'display:flex;gap:8px;align-items:center';
const filter = document.createElement('input');
filter.placeholder = 'filter';
filter.style.cssText = 'font:inherit;padding:2px 6px;width:320px';
const count = document.createElement('span');
bar.append(filter, count);
document.body.prepend(bar);

const style = document.createElement('style');
style.textContent = `
  regular-table td, regular-table th { font-family: ui-monospace, monospace; white-space: nowrap; }
  regular-table tbody th { color: #888; }
`;
document.head.append(style);

const visible = () => {
    const q = filter.value.toLowerCase();
    return q ? state.body.filter((row) => row.some((cell) => String(cell).toLowerCase().includes(q))) : state.body;
};

table.setDataListener((x0, y0, x1, y1) => {
    const rows = visible();
    return {
        num_rows: rows.length,
        num_columns: state.header.length,
        row_headers: rows.slice(y0, y1).map((_, i) => [y0 + i]),
        column_headers: state.header.slice(x0, x1).map((name) => [name]),
        data: state.header.slice(x0, x1).map((_, c) => rows.slice(y0, y1).map((row) => row[c])),
    };
});

filter.addEventListener('input', () => table.draw());

subscribe(() => {
    count.textContent = `${visible().length} / ${state.body.length} rows`;
    table.draw();
});

// The open-file button in table.html.
document.querySelector('#open').addEventListener('click', () => file.click());
file.addEventListener('change', async () => {
    load(JSON.parse(await file.files[0].text()));
    file.value = '';
});
