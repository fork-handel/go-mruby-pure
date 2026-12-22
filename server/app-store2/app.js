// The regular app's own page, bundled by Metro.
const app = window.__APP__;
const root = document.getElementById("root");
root.innerHTML = `<div style="padding:24px"><h1 style="margin:0 0 8px">${app.name}</h1><p style="opacity:.7;margin:0">A regular app (${app.id}).</p></div>`;
