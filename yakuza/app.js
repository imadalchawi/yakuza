// Utility helpers for Yakuza Gang site (local/offline)
// Loaded via <script src="app.js"></script> and used by inline script in index.html

const STORAGE_KEY = "yakuzagang.local.v3";

const DEFAULT_DATA = {
  "admin": {
    "email": "yakuza",
    "password": "7582"
  },
  "people": [
    {
      "id": "member-1",
      "name": "عضو #1",
      "title": "Streamer",
      "bio": "نبذة قصيرة عن العضو…",
      "avatar": "assets/logo_new.webp",
      "links": {
        "kick": "",
        "discord": "",
        "x": "",
        "snap": "",
        "insta": "",
        "tiktok": ""
      },
      "auth": {
        "email": "member1@yakuza.local",
        "password": "1111"
      },
      "schedule": {
        "nextStreamISO": "",
        "liveNow": false
      }
    }
  ]
};
function esc(s){
  return String(s ?? "")
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#39;");
}
function normalize(s){
  return String(s ?? "")
    .toLowerCase()
    .replace(/\s+/g," ")
    .trim();
}
function iconDot(isOn){
  return `<span class="dot ${isOn ? "on" : ""}"></span>`;
}
function attachShine(el){
  // Lightweight: keep effect minimal for performance
  if(!el) return;
  // If CSS-based shine is used, JS can be a no-op.
}
function openModal(id){
  const m = document.getElementById(id);
  if(!m) return;
  m.classList.add("open");
  m.setAttribute("aria-hidden","false");
}
function closeModal(id){
  const m = document.getElementById(id);
  if(!m) return;
  m.classList.remove("open");
  m.setAttribute("aria-hidden","true");
}
function wireModalClose(){
  document.querySelectorAll("[data-close]").forEach(x=>x.addEventListener("click",()=>{
    // Close any known modals; safe if missing
    ["accessModal","adminPanelModal","addMemberModal","memberLoginModal","memberPanelModal","confirmModal"]
      .forEach(closeModal);
  }));
  document.addEventListener("keydown",(e)=>{
    if(e.key==="Escape") {
      ["accessModal","adminPanelModal","addMemberModal","memberLoginModal","memberPanelModal","confirmModal"]
        .forEach(closeModal);
    }
  });
}
function toDataURL(file){
  return new Promise((resolve,reject)=>{
    if(!file) return resolve("");
    const r = new FileReader();
    r.onerror = () => reject(r.error || new Error("File read error"));
    r.onload = () => resolve(String(r.result || ""));
    r.readAsDataURL(file);
  });
}
function loadData(){
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if(raw) {
      const parsed = JSON.parse(raw);
      // Defensive merge to keep shape stable
      return {
        admin: parsed.admin || DEFAULT_DATA.admin,
        people: Array.isArray(parsed.people) ? parsed.people : DEFAULT_DATA.people
      };
    }
  } catch(_) {}
  // First run: seed from embedded default
  return JSON.parse(JSON.stringify(DEFAULT_DATA));
}
function saveData(data){
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch(_) {}
}
function isToday(iso){
  if(!iso) return false;
  const d = new Date(iso);
  if(Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear()===now.getFullYear() &&
    d.getMonth()===now.getMonth() &&
    d.getDate()===now.getDate();
}
function setTodayTimeToISO(hhmm){
  // hhmm: "HH:MM"
  const m = String(hhmm||"").match(/^(\d{1,2}):(\d{2})$/);
  if(!m) return "";
  const hh = Math.max(0, Math.min(23, parseInt(m[1],10)));
  const mm = Math.max(0, Math.min(59, parseInt(m[2],10)));
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
  return d.toISOString();
}
function formatCountdown(iso){
  if(!iso) return "";
  const t = new Date(iso).getTime();
  if(Number.isNaN(t)) return "";
  const diff = t - Date.now();
  if(diff <= 0) return "يبدأ الآن";
  const totalSec = Math.floor(diff/1000);
  const d = Math.floor(totalSec/86400);
  const h = Math.floor((totalSec%86400)/3600);
  const m = Math.floor((totalSec%3600)/60);
  const s = totalSec%60;
  if(d>0) return `${d}ي ${h}س`;
  if(h>0) return `${h}س ${m}د`;
  if(m>0) return `${m}د ${s}ث`;
  return `${s}ث`;
}
function formatNext(iso){
  if(!iso) return "";
  const d = new Date(iso);
  if(Number.isNaN(d.getTime())) return "";
  const opts = { hour: "2-digit", minute:"2-digit" };
  const time = d.toLocaleTimeString("ar", opts);
  const day = isToday(iso) ? "اليوم" : d.toLocaleDateString("ar", { weekday:"long" });
  return `${day} • ${time}`;
}
function kickLink(handleOrUrl){
  const v = String(handleOrUrl||"").trim();
  if(!v) return "";
  if(/^https?:\/\//i.test(v)) return v;
  // Accept plain handle
  const h = v.replace(/^@/,"");
  return `https://kick.com/${encodeURIComponent(h)}`;
}

function normalizeUrlOrHandle(v, base){
  const s = String(v||"").trim();
  if(!s) return "";
  if(/^https?:\/\//i.test(s)) return s;
  const h = s.replace(/^@/,"");
  return base.replace(/\/$/,"") + "/" + encodeURIComponent(h);
}

function xLink(v){
  return normalizeUrlOrHandle(v, "https://x.com");
}

function instagramLink(v){
  return normalizeUrlOrHandle(v, "https://instagram.com");
}

function tiktokLink(v){
  // Tiktok profile: https://www.tiktok.com/@<user>
  const s = String(v||"").trim();
  if(!s) return "";
  if(/^https?:\/\//i.test(s)) return s;
  const h = s.replace(/^@/,"");
  return `https://www.tiktok.com/@${encodeURIComponent(h)}`;
}

function snapLink(v){
  // Snapchat: https://www.snapchat.com/add/<user>
  return normalizeUrlOrHandle(v, "https://www.snapchat.com/add");
}

function youtubeLink(v){
  // Accept full URL, @handle, or plain handle.
  const s = String(v||"").trim();
  if(!s) return "";
  if(/^https?:\/\//i.test(s)) return s;
  const h = s.replace(/^@/, "");
  return `https://www.youtube.com/@${encodeURIComponent(h)}`;
}
function downloadText(filename, text){
  const blob = new Blob([String(text??"")], {type:"text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "data.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1500);
}
