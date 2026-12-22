// StoreTwo: an endpoint of this host (`/store-two`) and the page served there, bundled by Metro at /apps/store-two.bundle.
exports.app = { id: "store-two", name: "StoreTwo", icon: "layout-grid" };
if (typeof window === "undefined") return;

const app = window.__APP__;
const root = document.getElementById("root");
root.innerHTML = `<div style="padding:24px"><h1 style="margin:0 0 8px">${app.name}</h1><p style="opacity:.7;margin:0">A regular app (${app.id}).</p></div>`;
