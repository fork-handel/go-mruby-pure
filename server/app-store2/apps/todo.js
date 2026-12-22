// The Todo app: an endpoint of this host (`/todo`) and the page served there, bundled by Metro at /apps/todo.bundle.
// The declaration is what the host reads; the rest runs in the browser.
exports.app = { id: "todo", name: "Todo", icon: "list-todo" };
if (typeof window === "undefined") return;

const app = window.__APP__;
const root = document.getElementById("root");
const KEY = "todo:items";
const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
};
let items = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(items));

root.innerHTML = `<style>
  .todo{max-width:480px;margin:0 auto;padding:24px}
  .todo h1{margin:0 0 16px}
  .todo form{display:flex;gap:8px;margin-bottom:16px}
  .todo input[type=text]{flex:1;padding:8px;border:1px solid #444;border-radius:4px;background:#1b1b1b;color:#eee}
  .todo button{background:#4f8cff;color:#fff;border:0;border-radius:4px;padding:8px 12px;cursor:pointer}
  .todo ul{list-style:none;margin:0;padding:0}
  .todo li{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #333}
  .todo li.done span{text-decoration:line-through;opacity:.5}
  .todo li span{flex:1}
  .todo li button{background:none;color:#aaa;padding:0 6px}
</style>
<div class="todo"><h1>${app.name}</h1>
<form><input type="text" placeholder="What needs doing?" aria-label="New item"><button>Add</button></form>
<ul></ul></div>`;

const list = root.querySelector("ul");
const input = root.querySelector("input");

function render() {
  list.replaceChildren(...items.map((item, i) => {
    const li = document.createElement("li");
    li.className = item.done ? "done" : "";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = item.done;
    box.onchange = () => { item.done = box.checked; save(); render(); };
    const text = document.createElement("span");
    text.textContent = item.text;
    const remove = document.createElement("button");
    remove.textContent = "✕";
    remove.setAttribute("aria-label", `Remove ${item.text}`);
    remove.onclick = () => { items.splice(i, 1); save(); render(); };
    li.append(box, text, remove);
    return li;
  }));
}

root.querySelector("form").onsubmit = (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  items.push({ text, done: false });
  input.value = "";
  save();
  render();
};

render();
