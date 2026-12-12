const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const pad = value => String(value).padStart(2,"0");
const decode = text => Uint8Array.from(atob(text), char => char.charCodeAt(0));
const token = "tohoku-reader:" + location.pathname.replace(/index\.html$/, "");
const gate = $("#gate");
const errorText = $("#err");
let key;
let statusTimer;
function showStatus(message) {
  $("#notice").textContent = message;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => $("#notice").textContent = "", 4200);
}

function forget() {
  for (const store of ["localStorage","sessionStorage"]) {
    try {
      window[store].removeItem("tohoku-family-unlocked-v2");
      window[store].removeItem(token);
    } catch {}
  }
}
function decrypt(bytes) {
  return crypto.subtle.decrypt({name:"AES-GCM", iv:bytes.slice(0,12)}, key, bytes.slice(12));
}
async function unlock(saved) {
  const submit = gate.querySelector(".solid");
  submit.disabled = true;
  errorText.textContent = "正在翻開旅記…";
  let book;
  try {
    let raw;
    if (saved) raw = decode(saved);
    else {
      const material = await crypto.subtle.importKey("raw",new TextEncoder().encode($("#pw").value.trim()),"PBKDF2",false,["deriveBits"]);
      raw = new Uint8Array(await crypto.subtle.deriveBits({
        name:"PBKDF2", salt:Uint8Array.from(release.match(/../g), x => parseInt(x,16)),
        iterations:rounds, hash:"SHA-256"
      }, material, 256));
    }
    key = await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"]);
    book = JSON.parse(new TextDecoder().decode(await decrypt(decode(locked))));
    if (!saved) {
      forget();
      try {
        const storage = $("#remember").checked ? localStorage : sessionStorage;
        storage.setItem(token, btoa(String.fromCharCode(...raw)));
      } catch { showStatus("此瀏覽器無法記住登入狀態。"); }
    }
  } catch {
    forget();
    errorText.textContent = !crypto.subtle ? "請使用 HTTPS 或 localhost 開啟。" :
      saved ? "旅記已更新，請重新輸入密碼。" : "無法解鎖，請確認家人通行密碼。";
    submit.disabled = false;
    return;
  }
  $("#pw").value = "";
  $("#jacket").remove();
  $("#reader").innerHTML = book.pages;
  $("#reader").hidden = false;
  $("#logout").onclick = logout;
  startBook(book);
}

gate.onsubmit = event => {event.preventDefault(); unlock();};
$("#reveal").onclick = event => {
  const visible = $("#pw").type === "text";
  $("#pw").type = visible ? "password" : "text";
  event.currentTarget.setAttribute("aria-label",visible ? "顯示密碼" : "隱藏密碼");
  event.currentTarget.classList.toggle("visible",!visible);
};
function logout(event) {
  event.stopPropagation();
  forget();
  document.body.replaceChildren();
  history.replaceState(null,"",location.pathname);
  location.reload();
}
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).catch(() => showStatus("離線功能暫時無法啟用。"));
  navigator.serviceWorker.addEventListener("controllerchange",async () => {
    if (!(await caches.has("tohoku-ryoei-"+release))) location.reload();
  });
}
let savedKey;
try {
  for (const store of [sessionStorage,localStorage]) store.removeItem("tohoku-family-unlocked-v2");
  savedKey = sessionStorage.getItem(token) || localStorage.getItem(token);
} catch {}
if (savedKey) unlock(savedKey);
