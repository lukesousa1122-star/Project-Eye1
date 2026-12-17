import { invoke } from "@tauri-apps/api/core";
import "./style.css";

type Build = { id: string; name: string; version: string; executable: string; installPath: string; addedAt: string };
type Config = { builds: Build[]; selectedBuild: string | null; backendUrl: string; launchArguments: string };
const fallback: Config = { builds: [], selectedBuild: null, backendUrl: "", launchArguments: "" };
let config: Config = fallback;
let activeTab = "library";

const app = document.querySelector<HTMLDivElement>("#app")!;
const icon = "/eye-emblem.png";
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]!));

function shell() {
  app.innerHTML = `
    <div class="window">
      <aside class="rail">
        <div class="brand"><img src="${icon}" /><span>PROJECT<br><b>EYE</b></span></div>
        <div class="nav-label">WORKSPACE</div>
        <button class="nav active" data-tab="library"><i>▦</i> Build library</button>
        <button class="nav" data-tab="servers"><i>⌁</i> Servers</button>
        <button class="nav" data-tab="settings"><i>⚙</i> Settings</button>
        <div class="rail-bottom"><span class="live-dot"></span> LOCAL CLIENT<br><small>Unofficial community tool</small></div>
      </aside>
      <main>
        <header><div class="crumb">PROJECT EYE <span>/</span> <b id="crumb">BUILD LIBRARY</b></div><div class="window-actions"><button id="min">—</button><button id="close">×</button></div></header>
        <section class="content" id="content"></section>
        <footer><span><i class="live-dot"></i> SYSTEM READY</span><span>PROJECT EYE <b>v1.0.0</b></span></footer>
      </main>
    </div>`;
  document.querySelectorAll<HTMLButtonElement>(".nav").forEach(b => b.onclick = () => {
    activeTab = b.dataset.tab || "library";
    document.querySelectorAll(".nav").forEach(x => x.classList.toggle("active", x === b));
    render();
  });
  document.querySelector("#min")!.addEventListener("click", () => invoke("plugin:window|minimize").catch(()=>{}));
  document.querySelector("#close")!.addEventListener("click", () => invoke("plugin:window|close").catch(()=>{}));
  render();
}

function render() {
  const area = document.querySelector<HTMLDivElement>("#content")!;
  document.querySelector("#crumb")!.textContent = activeTab.toUpperCase().replace("LIBRARY", "BUILD LIBRARY");
  if (activeTab === "library") {
    const selected = config.builds.find(b => b.id === config.selectedBuild) || config.builds[0];
    area.innerHTML = `
      <div class="eyebrow">YOUR COLLECTION <span> / </span> ${config.builds.length.toString().padStart(2,"0")} BUILDS</div>
      <div class="hero">
        <div class="hero-copy"><div class="tag"><span class="live-dot"></span> READY WHEN YOU ARE</div>
          <h1>Return to<br><em>the beginning.</em></h1>
          <p>Your builds. Your era. One place to launch your local Fortnite client.</p>
          <button class="primary" id="launch" ${selected ? "" : "disabled"}>▶ &nbsp; LAUNCH GAME <span>↗</span></button>
          <div class="hint">Only launches a build you have installed locally.</div>
        </div>
        <div class="hero-art"><div class="orbit o1"></div><div class="orbit o2"></div><img src="${icon}" /></div>
        <div class="hero-index">EYE / 001</div>
      </div>
      <div class="section-head"><div><div class="eyebrow">LOCAL INSTALLATIONS</div><h2>Build library</h2></div><button class="outline" id="add">＋ ADD BUILD</button></div>
      ${config.builds.length ? `<div class="build-grid">${config.builds.map(b => `<article class="build-card ${selected?.id===b.id?"selected":""}" data-id="${esc(b.id)}"><div class="build-top"><span class="build-icon">◈</span><span class="version">${esc(b.version || "VERSION UNKNOWN")}</span></div><h3>${esc(b.name)}</h3><p>${esc(b.installPath)}</p><div class="card-bottom"><span>${selected?.id===b.id?"● SELECTED":"LOCAL BUILD"}</span><button class="remove" data-remove="${esc(b.id)}">REMOVE</button></div></article>`).join("")}</div>` : `<div class="empty"><div class="empty-mark">◈</div><h3>No builds added yet</h3><p>Add a local Fortnite installation to begin. Project Eye does not download or distribute game files.</p><button class="outline" id="empty-add">＋ IMPORT LOCAL BUILD</button></div>`}`;
    document.querySelector("#add")?.addEventListener("click", addBuild);
    document.querySelector("#empty-add")?.addEventListener("click", addBuild);
    document.querySelector("#launch")?.addEventListener("click", launch);
    document.querySelectorAll<HTMLElement>(".build-card").forEach(card => card.onclick = async e => {
      if ((e.target as HTMLElement).closest("[data-remove]")) return;
      config.selectedBuild = card.dataset.id || null; await persist(); render();
    });
    document.querySelectorAll<HTMLButtonElement>("[data-remove]").forEach(b => b.onclick = async e => {
      e.stopPropagation();
      config = await invoke<Config>("remove_build", { buildId: b.dataset.remove });
      render();
    });
  } else if (activeTab === "servers") {
    area.innerHTML = `<div class="eyebrow">CONNECTION</div><h1 class="page-title">Server <em>configuration.</em></h1>
      <div class="panel"><div class="panel-title">BACKEND ENDPOINT</div><p class="muted">Set the community backend URL you intend to use. Project Eye does not provide a backend or authenticate with Epic Games.</p>
      <label>BACKEND URL</label><input id="backend" placeholder="https://your-community-backend.example" value="${esc(config.backendUrl)}">
      <div class="actions"><button class="primary" id="save-backend">SAVE ENDPOINT</button></div>
      <div class="notice">Connection status is not verified in this starter build. Use only a backend you trust.</div></div>`;
    document.querySelector("#save-backend")!.addEventListener("click", async () => {
      config.backendUrl = (document.querySelector<HTMLInputElement>("#backend")!.value).trim();
      await persist(); toast("Backend URL saved.");
    });
  } else {
    area.innerHTML = `<div class="eyebrow">PREFERENCES</div><h1 class="page-title">Fine-tune your <em>setup.</em></h1>
      <div class="panel"><div class="panel-title">LAUNCH OPTIONS</div><label>ADDITIONAL GAME ARGUMENTS</label>
      <input id="args" value="${esc(config.launchArguments)}" placeholder="-windowed">
      <p class="muted">Arguments are passed to the selected local executable. Avoid placing passwords, tokens, or other secrets here.</p>
      <div class="actions"><button class="primary" id="save-settings">SAVE SETTINGS</button></div></div>
      <div class="panel legal"><div class="panel-title">ABOUT PROJECT EYE</div><p>Project Eye is an unofficial community launcher. It is not affiliated with or endorsed by Epic Games. Fortnite is a trademark of Epic Games. You must provide your own legally obtained game files and follow applicable terms and laws.</p></div>`;
    document.querySelector("#save-settings")!.addEventListener("click", async () => {
      config.launchArguments = document.querySelector<HTMLInputElement>("#args")!.value.trim();
      await persist(); toast("Settings saved.");
    });
  }
}

async function addBuild() {
  const executable = prompt("Paste the full path to FortniteClient-Win64-Shipping.exe:");
  if (!executable) return;
  const name = prompt("Give this build a name:", "Fortnite OG") || "Fortnite OG";
  const version = prompt("Game version (optional):", "") || "";
  try {
    config = await invoke<Config>("add_build", { name, version, executable: executable.trim().replace(/^"|"$/g, "") });
    render(); toast("Build imported successfully.");
  } catch (e) { toast(String(e)); }
}
async function launch() {
  if (!config.selectedBuild && config.builds[0]) config.selectedBuild = config.builds[0].id;
  if (!config.selectedBuild) return;
  try { toast(await invoke<string>("launch_build", { buildId: config.selectedBuild })); }
  catch (e) { toast(String(e)); }
}
async function persist() { await invoke("save_config_command", { config }); }
function toast(message: string) {
  let el = document.querySelector<HTMLDivElement>(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; document.body.append(el); }
  el.textContent = message; el.classList.add("show");
  setTimeout(() => el?.classList.remove("show"), 3200);
}
async function init() {
  try { config = await invoke<Config>("get_config"); } catch { config = fallback; }
  shell();
}
init();
