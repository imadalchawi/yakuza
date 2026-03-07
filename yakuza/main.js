const $=(q,el=document)=>el.querySelector(q);
const $$=(q,el=document)=>Array.from(el.querySelectorAll(q));


// If welcome overlay is visible, Enter should close it immediately
function ifWelcomeSkipEnter(e){
  const w=document.getElementById('welcome');
  if(!w || w.style.display==='none') return false;
  if(e.key==='Enter'){
    e.preventDefault();
    // trigger the same finish path
    try{ w.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true})); }catch(_){ w.click(); }
    return true;
  }
  return false;
}

function bindEnter(containerSel, buttonSel){
  const root = typeof containerSel === "string" ? document.querySelector(containerSel) : containerSel;
  const btn = document.querySelector(buttonSel);
  if(!root || !btn) return;
  root.addEventListener("keydown",(e)=>{
    if(e.key==="Enter"){
      if(ifWelcomeSkipEnter(e)) return;
      const t=e.target;
      if(t && (t.tagName==="TEXTAREA")) return;
      e.preventDefault();
      btn.click();
    }
  });
}


/* Welcome overlay (auto hide after 4s, door-up) */
function initWelcome(){
  const w = document.getElementById("welcome");
  if(!w) return;

  let done = false;
  const finish = ()=>{
    if(done) return;
    done = true;
    // trigger door-up transition
    w.classList.add("hide");
    w.setAttribute("aria-hidden","true");
    document.body.classList.remove("welcomeOn");
    // hard hide after transition
    setTimeout(()=>{
      w.style.display="none";
    }, 900);
  };

  // auto close after 4s
  const t = setTimeout(finish, 4000);

  const closeNow = (e)=>{
    if(done) return;
    if(e && e.cancelable) e.preventDefault();
    clearTimeout(t);
    finish();
  };

  // close on interaction
  w.addEventListener("pointerdown", closeNow, {passive:false});
  w.addEventListener("click", closeNow);

  // close on keys (and make Enter always dismiss welcome)
  window.addEventListener("keydown",(e)=>{
    if(done) return;
    if(e.key==="Enter" || e.key==="Escape"){
      closeNow(e);
    }
  });

  // watchdog: absolute upper bound 6s (covers throttled timers)
  const wdStart = Date.now();
  const wd = setInterval(()=>{
    if(done){ clearInterval(wd); return; }
    if(Date.now() - wdStart >= 6000){
      clearInterval(wd);
      finish();
    }
  }, 250);
}
initWelcome();


const ICONS = {
  kick: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" fill="#53FC18"></rect>
    <path d="M9 7h2v4.1L14.8 7H17l-3.9 4.5L17.2 17h-2.3L11 12.4V17H9V7z" fill="#0b0b0b"></path>
  </svg>`,
  discord: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#5865F2" d="M19.7 6.1c-1.4-.7-2.8-1.2-4.3-1.4l-.5 1c-1.7-.3-3.4-.3-5 0l-.5-1c-1.5.2-2.9.7-4.3 1.4C3 9.4 2.6 12.7 3.1 16c1.8 1.4 3.7 2.4 5.7 3l.7-1.2c-.6-.2-1.2-.5-1.8-.9l.4-.3c1.2.6 2.6 1 3.9 1s2.7-.3 3.9-1l.4.3c-.6.4-1.2.7-1.8.9l.7 1.2c2-.6 3.9-1.6 5.7-3 .6-3.7-.3-7-1.3-9.9z"/>
    <path fill="#fff" d="M9.2 13.2c-.7 0-1.2-.6-1.2-1.3s.5-1.3 1.2-1.3 1.2.6 1.2 1.3-.5 1.3-1.2 1.3zm5.6 0c-.7 0-1.2-.6-1.2-1.3s.5-1.3 1.2-1.3 1.2.6 1.2 1.3-.5 1.3-1.2 1.3z"/>
  </svg>`,
  x: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#111" d="M18.6 3H21l-6.6 7.5L22 21h-6.2l-4.9-6.4L5 21H3l7.1-8.1L2 3h6.3l4.5 5.9L18.6 3zm-1.1 16.1h1.7L6.5 4.8H4.7l12.8 14.3z"></path>
  </svg>`,
  snap: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" fill="#FFFC00"></rect>
    <path d="M12 6.2c1.9 0 3.4 1.6 3.4 3.5 0 1.2.6 1.7 1.2 2 .5.3.9.4.9 1 0 .5-.4.7-.8.9-.6.3-1 .5-1.2 1.1-.2.7-.7 1-1.3 1.1-.4.1-1 .2-2.2.2s-1.8-.1-2.2-.2c-.6-.1-1.1-.4-1.3-1.1-.2-.6-.6-.8-1.2-1.1-.4-.2-.8-.4-.8-.9 0-.6.4-.7.9-1 .6-.3 1.2-.8 1.2-2 0-1.9 1.5-3.5 3.4-3.5z" fill="#111"></path>
  </svg>`,
  insta: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <defs>
      <linearGradient id="ig" x1="0" y1="24" x2="24" y2="0">
        <stop offset="0" stop-color="#feda75"/>
        <stop offset="0.3" stop-color="#fa7e1e"/>
        <stop offset="0.6" stop-color="#d62976"/>
        <stop offset="0.85" stop-color="#962fbf"/>
        <stop offset="1" stop-color="#4f5bd5"/>
      </linearGradient>
    </defs>
    <rect x="3" y="3" width="18" height="18" rx="5" fill="url(#ig)"></rect>
    <rect x="7" y="7" width="10" height="10" rx="3" fill="none" stroke="#fff" stroke-width="1.8"></rect>
    <circle cx="12" cy="12" r="2.7" fill="none" stroke="#fff" stroke-width="1.8"></circle>
    <circle cx="16.6" cy="7.4" r="1" fill="#fff"></circle>
  </svg>`,
  tiktok: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#00f2ea" d="M15.5 3c.6 2.8 2.6 4.8 5.5 5.2v3.1c-2.1-.1-4-.8-5.5-2v6.5c0 3.4-2.7 6.1-6.1 6.1S3.3 19.2 3.3 15.8c0-3.4 2.7-6.1 6.1-6.1.4 0 .8 0 1.2.1v3.2c-.4-.1-.8-.2-1.2-.2-1.6 0-2.9 1.3-2.9 3 0 1.6 1.3 3 2.9 3s2.9-1.3 2.9-3V3h3.3z"></path>
    <path fill="#ff004f" d="M14.4 4.2v14c0 2.9-2.3 5.2-5.1 5.2-2.6 0-4.8-2-5.1-4.7.5 1.7 2.1 3 4 3 2.3 0 4.2-1.9 4.2-4.3V6.1c1.2 1.6 2.7 2.8 4.4 3.4V6.4c-1-.6-1.9-1.4-2.4-2.2z"></path>
    <path fill="#111" d="M12.9 6.1v11.3c0 2.4-1.9 4.3-4.2 4.3-2 0-3.6-1.3-4-3 .3 2.7 2.5 4.7 5.1 4.7 2.8 0 5.1-2.3 5.1-5.2V4.2c.5.8 1.4 1.6 2.4 2.2v3.1c-1.7-.6-3.2-1.8-4.4-3.4z"></path>
  </svg>`
  ,youtube: `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#FF0000" d="M21.6 7.2a3 3 0 0 0-2.1-2.1C17.7 4.6 12 4.6 12 4.6s-5.7 0-7.5.5A3 3 0 0 0 2.4 7.2 31.7 31.7 0 0 0 2 12c0 1.6.1 3.2.4 4.8a3 3 0 0 0 2.1 2.1c1.8.5 7.5.5 7.5.5s5.7 0 7.5-.5a3 3 0 0 0 2.1-2.1c.3-1.6.4-3.2.4-4.8 0-1.6-.1-3.2-.4-4.8z"/>
    <path fill="#fff" d="M10 15.5V8.5L16 12l-6 3.5z"/>
  </svg>`
};

function linkSlot(platform, href, title){
  const svg = ICONS[platform] || "";
  const cls = `socIcon ${platform}` + (href ? "" : " disabled");
  if(href){
    return `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener" title="${esc(title)}" aria-label="${esc(title)}">${svg}</a>`;
  }
  return `<span class="${cls}" title="${esc(title)}" aria-label="${esc(title)}">${svg}</span>`;
}



let state=loadData();

// Optional Cloudflare shared storage (Pages Functions endpoint: /api/data)
const REMOTE_ENABLED = location.protocol === "http:" || location.protocol === "https:";
let remoteOk = false;


async function remoteLoadAdmin(){
  if(!REMOTE_ENABLED) return null;
  try{
    const r = await fetch("/api/admin/data", { cache: "no-store" });
    if(!r.ok) return null;
    const j = await r.json();
    if(j && Array.isArray(j.people)){
      remoteOk = true;
      state.people = j.people;
      return j;
    }
  }catch(_){}
  return null;
}
async function remoteLoad(){
  if(!REMOTE_ENABLED) return null;
  try{
    const r = await fetch("/api/data", { cache: "no-store" });
    if(!r.ok) return null;
    const j = await r.json();
    if(j && Array.isArray(j.people)){
      remoteOk = true;
      return j;
    }
  }catch(_){ }
  return null;
}

async function remoteSave(payload){
  if(!remoteOk) return;
  await fetch("/api/data", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
}

function persist(){
  try{ saveData(state); }catch(_){ }
  if(remoteOk){ remoteSave({ people: state.people }).catch(()=>{}); }
}

// Ensure stable insertion order for non-leader roles (new cards go to the end)
function ensureCreatedAt(){
  const arr = state.people || [];
  for(let i=0;i<arr.length;i++){
    if(typeof arr[i].createdAt !== "number") arr[i].createdAt = i + 1;
  }
}

function rolePriority(p){
  const t = normalize(p?.title||"");
  if(t.includes("البوس")) return 1;
  if(t.includes("الكوبوس") || t.includes("كو بوس") || t.includes("كو-بوس")) return 2;
  if(t.includes("مسؤول الأعضاء") || t.includes("مسؤول الاعضاء") || t.includes("مسؤول الأعضاء")) return 3;
  return 999;
}

function dedupePeople(){
  const seen=new Set();
  const out=[];
  for(const p of (state.people||[])){
    if(!p) continue;
    if(!p.id) p.id = 'member-'+Math.random().toString(16).slice(2,8);
    if(seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
  }
  state.people = out;
}
dedupePeople();
ensureCreatedAt();

wireModalClose();

let countdownTimer=null;
function renderStats(){
  const total=state.people.length;
  const upcoming=state.people.filter(p=>p.schedule?.nextStreamISO).length;
  const today=state.people.filter(p=>p.schedule?.nextStreamISO && isToday(p.schedule.nextStreamISO)).length;
  $("#stats").innerHTML = `
    <div class="badge next">الأعضاء: <b>${total}</b></div>
    <div class="badge next">مواعيد اليوم: <b>${today}</b></div>
    <div class="badge next">كل المواعيد: <b>${upcoming}</b></div>
  `;
}

function renderPeople(){
  const q=$("#search").value.trim().toLowerCase();
  const list=state.people
    .slice()
    .sort((a,b)=>{
      const pa = rolePriority(a), pb = rolePriority(b);
      if(pa!==pb) return pa-pb;
      const ca = Number(a.createdAt||0), cb = Number(b.createdAt||0);
      if(ca!==cb) return ca-cb;
      return String(a.name||"").localeCompare(String(b.name||""));
    })
    .filter(p=>!q || (p.name||"").toLowerCase().includes(q) || (p.bio||"").toLowerCase().includes(q) || (p.title||"").toLowerCase().includes(q));

  const grid=$("#peopleGrid"); grid.innerHTML="";
  for(const p of list){
    const iso=p.schedule?.nextStreamISO||"";
    let nextText=formatNext(iso);
    let countdown = iso ? formatCountdown(iso) : "";
    if(iso){
      const d=new Date(iso);
      if(!Number.isNaN(d.getTime()) && isToday(iso)){
        nextText = "اليوم — " + d.toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
      }
    }
    const badgeNext = iso ? `<span class="badge next">موعد اللايف: ${esc(nextText)}</span>` : "";
    const badgeCount = iso ? `<span class="badge countdown" data-countdown="1" data-iso="${esc(iso)}">يبدأ اللايف بعد: ${esc(countdown)}</span>` : "";

    
    const links = `
      ${linkSlot("kick", p.links?.kick ? kickLink(p.links.kick) : "", "Kick")}
      ${linkSlot("discord", p.links?.discord || "", "Discord")}
      ${linkSlot("x", p.links?.x ? xLink(p.links.x) : "", "X")}
      ${linkSlot("snap", p.links?.snap ? snapLink(p.links.snap) : "", "Snapchat")}
      ${linkSlot("insta", p.links?.insta ? instagramLink(p.links.insta) : "", "Instagram")}
      ${linkSlot("tiktok", p.links?.tiktok ? tiktokLink(p.links.tiktok) : "", "TikTok")}
      ${linkSlot("youtube", p.links?.youtube ? youtubeLink(p.links.youtube) : "", "YouTube")}
    `;

    const el=document.createElement("div");
    el.className="pCard";
    el.innerHTML=`
      <div class="pTop">
        <img class="avatar" src="${esc(p.avatar||'assets/logo_new.webp')}" onerror="this.onerror=null;this.src='assets/logo_new.webp';" width="56" height="56" loading="lazy" decoding="async" alt="${esc(p.name)}"/>
        <div style="min-width:0">
          <h3 class="pName">${esc(p.name)}</h3>
          <div class="pTitle"><span class="titleFrame">${esc(p.title||"")}</span></div>
        </div>
      </div>
      <div class="metaRow">${badgeNext}${badgeCount}</div>
      <div class="pBio">${esc(p.bio||"")}</div>
      <div class="links">${links}</div>
    `;
    attachShine(el);
    grid.appendChild(el);
  }
}

function renderAdminTable(){
  const t=$("#adminTable");
  t.innerHTML = state.people.map(p=>`
    <tr>
      <td style="width:34%"><b>${esc(p.name)}</b><div class="small">${esc(p.id)}</div></td>
      <td style="width:36%" class="small">${esc(p.auth?.email||"")}</td>
      <td style="width:30%;text-align:left">
        <button class="btn secondary" data-edit="${esc(p.id)}">تعديل</button>
        <button class="btn danger" data-del="${esc(p.id)}">حذف</button>
      </td>
    </tr>
  `).join("") || `<tr><td>لا يوجد أعضاء</td></tr>`;

  $$("[data-del]").forEach(b=>b.addEventListener("click",async()=>{
    const id=b.dataset.del;
    const ok = await confirmUI("حذف العضو؟", "هل تريد حذف العضو نهائيًا؟");
    if(!ok) return;
    state.people=state.people.filter(x=>x.id!==id);
    persist();
    boot();
    toast("تم الحذف");
  }));
  $$("[data-edit]").forEach(b=>b.addEventListener("click",()=> openEdit(b.dataset.edit)));
}

function boot(){
  renderStats();
  renderPeople();
  renderAdminTable();
  if(countdownTimer) clearInterval(countdownTimer);
  countdownTimer=setInterval(()=>{ updateCountdowns(); }, 1000);
}
async function init(){
  const remote = await remoteLoad();
  if(remote){
    state.people = remote.people;
    dedupePeople();
    ensureCreatedAt();
    saveData(state); // keep local cache too
  }
  boot();
}
init();

function updateCountdowns(){
  $$("[data-countdown='1']").forEach(el=>{
    const iso = el.getAttribute('data-iso') || '';
    const txt = formatCountdown(iso);
    if(!txt) return;
    el.textContent = `يبدأ اللايف بعد: ${txt}`;
  });
}
updateCountdowns();

$("#search").addEventListener("input", renderPeople);

const logoutBtn = $("#logoutBtn");
let adminAuthed = sessionStorage.getItem("yakuzagang.admin") === "1";
let memberAuthedId = sessionStorage.getItem("yakuzagang.memberId") || null;
if(memberAuthedId && !state.people.some(p=>p.id===memberAuthedId)) memberAuthedId=null;

function refreshAuthUI(){
  const authNameEl = $("#authName");
  const loginBtn = $("#adminLoginBtn");
  const isAuthed = adminAuthed || !!memberAuthedId;

  if(logoutBtn) logoutBtn.style.display = isAuthed ? "inline-flex" : "none";

  if(isAuthed){
    // Hide the login button; show name instead
    if(loginBtn) loginBtn.style.display = "none";
    if(authNameEl){
      authNameEl.style.display = "inline-flex";
      if(adminAuthed){
        authNameEl.textContent = "أدمن";
      }else{
        const p = state.people.find(x=>x.id===memberAuthedId);
        authNameEl.textContent = p?.name ? p.name : "عضو";
      }
    }
  }else{
    if(loginBtn){
      loginBtn.style.display = "inline-flex";
      loginBtn.textContent = "تسجيل الدخول";
    }
    if(authNameEl){
      authNameEl.style.display = "none";
      authNameEl.textContent = "";
    }
  }
}
refreshAuthUI();


const authNameEl = $("#authName");
if(authNameEl){
  authNameEl.addEventListener("click", ()=>{
    if(adminAuthed){ openModal("adminPanelModal"); }
    else if(memberAuthedId){ openMemberPanel(memberAuthedId); }
  });
}


if(logoutBtn){
  logoutBtn.addEventListener("click", ()=>{
    adminAuthed=false; memberAuthedId=null;
    sessionStorage.removeItem("yakuzagang.admin");
    ["accessModal","adminPanelModal","addMemberModal","memberLoginModal","memberPanelModal","confirmModal"].forEach(closeModal);
    sessionStorage.removeItem("yakuzagang.memberId");
    ["accessModal","adminPanelModal","memberLoginModal","memberPanelModal","addMemberModal","confirmModal"].forEach(closeModal);
    refreshAuthUI();
    toast("تم تسجيل الخروج");
  });
}

$("#adminLoginBtn").addEventListener("click",()=>{
  if(adminAuthed) return openModal("adminPanelModal");
  $("#loginEmail").value = "";
  $("#loginPass").value = "";
  openModal("accessModal");
});

$("#adminLoginDo").addEventListener("click", async ()=>{
  const email = $("#loginEmail").value.trim();
  const pass  = $("#loginPass").value.trim();

  if(!email || !pass){
    toast("أدخل الإيميل وكلمة السر", true);
    return;
  }

  // ✅ Admin only (protected via server session cookie)
  if (email.toLowerCase() === "yakuza") {
    try{
      const res = await fetch("/api/auth/admin-login",{
        method:"POST",
        headers:{"content-type":"application/json"},
        body: JSON.stringify({ email, password: pass })
      });

      if(res.ok){
        adminAuthed = true;
        memberAuthedId = null;
        sessionStorage.setItem("yakuzagang.admin","1");
        sessionStorage.removeItem("yakuzagang.memberId");
        closeModal("accessModal");
        refreshAuthUI();
        openModal("adminPanelModal");
        return;
      }
    }catch(e){}

    toast("بيانات الدخول غير صحيحة", true);
    return;
  }

  // ✅ Member (old/local): /api/data now returns auth, so we can validate locally
  const member = state.people.find(p =>
    (p?.auth?.email || "").toLowerCase() === email.toLowerCase() &&
    (p?.auth?.password || "") === pass
  );

  if(member){
    adminAuthed = false;
    memberAuthedId = member.id;
    sessionStorage.removeItem("yakuzagang.admin");
    sessionStorage.setItem("yakuzagang.memberId", member.id);
    closeModal("accessModal");
    refreshAuthUI();
    openMemberPanel(member.id);
    return;
  }

  toast("بيانات الدخول غير صحيحة", true);
});
if(res.ok){
      adminAuthed = true;
      memberAuthedId = null;
      sessionStorage.setItem("yakuzagang.admin","1");
      sessionStorage.removeItem("yakuzagang.memberId");
      closeModal("accessModal");
      // Load admin-only view (email + hasPassword)
      await remoteLoadAdmin();
      refreshAuthUI();
      openModal("adminPanelModal");
      return;
    }
  }catch(_){}

  // Member login (server-side verification)
  try{
    const res = await fetch("/api/auth/member-login",{
      method:"POST",
      headers:{"content-type":"application/json"},
      body: JSON.stringify({ email, password: pass }),
      cache: "no-store"
    });
    if(res.ok){
      const data = await res.json();
      if(data && data.ok && data.memberId){
        adminAuthed = false;
        memberAuthedId = data.memberId;
        sessionStorage.removeItem("yakuzagang.admin");
        sessionStorage.setItem("yakuzagang.memberId", data.memberId);
        closeModal("accessModal");
        refreshAuthUI();
        openMemberPanel(data.memberId);
        return;
      }
    }
  }catch(_){}

  toast("بيانات الدخول غير صحيحة", true);
});
$("#openAddMember").addEventListener("click",()=>{
  if(!adminAuthed) return;
  startAdd();
  openModal("addMemberModal");
});

let editingId=null;
function startAdd(){
  editingId=null;
  $("#addTitle").textContent="إضافة عضو";
  $("#memberHint").textContent="";
  $("#mName").value=""; $("#mTitle").value=""; $("#mBio").value="";
  $("#mKick").value=""; $("#mDiscord").value="";
  $("#mX").value=""; $("#mSnap").value=""; $("#mInsta").value=""; $("#mTikTok").value=""; $("#mYouTube").value="";
  $("#mEmail").value=""; $("#mPassword").value="";
  $("#mHasToday").checked=false; $("#mTodayTime").value=""; $("#mTodayTime").disabled=true;
  $("#mAvatarUrl").value="";
}

function openEdit(id){
  const p=state.people.find(x=>x.id===id); if(!p) return;
  editingId=id;
  $("#addTitle").textContent="تعديل عضو";
  $("#memberHint").textContent="";
  $("#mName").value=p.name||""; $("#mTitle").value=p.title||""; $("#mBio").value=p.bio||"";
  $("#mKick").value=p.links?.kick||""; $("#mDiscord").value=p.links?.discord||"";
  $("#mX").value=p.links?.x||""; $("#mSnap").value=p.links?.snap||""; $("#mInsta").value=p.links?.insta||""; $("#mTikTok").value=p.links?.tiktok||""; $("#mYouTube").value=p.links?.youtube||"";
  $("#mEmail").value=p.auth?.email||""; $("#mPassword").value=p.auth?.password||"";

  const iso=p.schedule?.nextStreamISO||"";
  if(iso){
    const d=new Date(iso);
    if(!Number.isNaN(d.getTime()) && isToday(d)){
      $("#mHasToday").checked=true;
      $("#mTodayTime").disabled=false;
      $("#mTodayTime").value=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
    }else{
      $("#mHasToday").checked=false;
      $("#mTodayTime").disabled=true;
      $("#mTodayTime").value="";
    }
  }else{
    $("#mHasToday").checked=false; $("#mTodayTime").disabled=true; $("#mTodayTime").value="";
  }

  $("#mAvatarUrl").value=(p.avatar||"");
  openModal("addMemberModal");
}

$("#mHasToday").addEventListener("change",()=> $("#mTodayTime").disabled = !$("#mHasToday").checked);

$("#cancelEdit").addEventListener("click",()=>{
  startAdd();
  closeModal("addMemberModal");
});

$("#saveMemberBtn").addEventListener("click", async()=>{
  if(!adminAuthed){ toast("سجّل دخول الأدمن", true); return; }
  const name=$("#mName").value.trim();
  if(!name){ toast("الاسم مطلوب", true); return; }

  let avatar=$("#mAvatarUrl").value.trim() || "assets/logo_new.webp";

  const nextISO = ($("#mHasToday").checked && $("#mTodayTime").value) ? setTodayTimeToISO($("#mTodayTime").value) : "";

  const obj={
    id: editingId || ("member-"+Math.random().toString(16).slice(2,8)),
    createdAt: Date.now(),
    name,
    title: $("#mTitle").value.trim(),
    bio: $("#mBio").value.trim(),
    avatar,
    links:{
      kick: $("#mKick").value.trim(),
      discord: $("#mDiscord").value.trim(),
      x: $("#mX").value.trim(),
      snap: $("#mSnap").value.trim(),
      insta: $("#mInsta").value.trim(),
      tiktok: $("#mTikTok").value.trim(),
      youtube: $("#mYouTube").value.trim(),
    },
    auth:{
      email: $("#mEmail").value.trim(),
      password: $("#mPassword").value,
    },
    schedule:{
      nextStreamISO: nextISO,
      liveNow: false,
    }
  };

  if(editingId){
    const i=state.people.findIndex(p=>p.id===editingId);
    if(i>=0){
      obj.createdAt = Number(state.people[i].createdAt||obj.createdAt);
      state.people[i]=obj;
    }
  }else{
    // prevent duplicates: if email exists, update that member instead of adding a new card
    const em = String(obj.auth?.email||"").trim().toLowerCase();
    if(em){
      const j=state.people.findIndex(p=>String(p.auth?.email||"").trim().toLowerCase()===em);
      if(j>=0){
        obj.id = state.people[j].id; // keep same id
        obj.createdAt = Number(state.people[j].createdAt||obj.createdAt);
        state.people[j]=obj;
      }else{
        state.people.push(obj);
      }
    }else{
      state.people.push(obj);
    }
  }
  dedupePeople();
  ensureCreatedAt();

  persist();
  // ensure new/edited card is visible on main page
  const sEl=document.getElementById('search');
  if(sEl) sEl.value='';
  boot();
  startAdd();
  closeModal("addMemberModal");
  window.scrollTo({top:0, behavior:'smooth'});
  toast("تم الحفظ");
});

$("#memLoginDo").addEventListener("click",()=>{
  const email=$("#memEmail").value.trim().toLowerCase();
  const pass=$("#memPass").value;
  const p=state.people.find(x=>String(x.auth?.email||"").trim().toLowerCase()===email && String(x.auth?.password||"")===pass);
  if(!p){ toast("بيانات العضو غير صحيحة", true); return; }
  memberAuthedId=p.id;
  sessionStorage.setItem("yakuzagang.memberId", memberAuthedId);
  refreshAuthUI();
  closeModal("memberLoginModal");
  $("#memberPanelTitle").textContent="لوحة العضو — "+(p.name||"");
  $("#eName").value=p.name||""; $("#eTitle").value=p.title||""; $("#eBio").value=p.bio||"";
  $("#eKick").value=p.links?.kick||""; $("#eDiscord").value=p.links?.discord||"";
  $("#eX").value=p.links?.x||""; $("#eSnap").value=p.links?.snap||""; $("#eInsta").value=p.links?.insta||""; $("#eTikTok").value=p.links?.tiktok||""; $("#eYouTube").value=p.links?.youtube||"";
  $("#eAvatarUrl").value=p.avatar||"";
  const iso=p.schedule?.nextStreamISO||"";
  if(iso){
    const d=new Date(iso);
    if(!Number.isNaN(d.getTime()) && isToday(d)){
      $("#eHasToday").checked=true; $("#eTodayTime").disabled=false;
      $("#eTodayTime").value=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
    }else{
      $("#eHasToday").checked=false; $("#eTodayTime").disabled=true; $("#eTodayTime").value="";
    }
  }else{
    $("#eHasToday").checked=false; $("#eTodayTime").disabled=true; $("#eTodayTime").value="";
  }
  openModal("memberPanelModal");
});
$("#eHasToday").addEventListener("change",()=> $("#eTodayTime").disabled = !$("#eHasToday").checked);

$("#saveMemberEdits").addEventListener("click", async()=>{
  if(!memberAuthedId){ toast("جلسة غير صالحة", true); return; }
  const p=state.people.find(x=>x.id===memberAuthedId); if(!p) return;

  let avatar=$("#eAvatarUrl").value.trim() || p.avatar || "assets/logo_new.webp";

  p.name=$("#eName").value.trim();
  p.title=$("#eTitle").value.trim();
  p.bio=$("#eBio").value.trim();
  p.avatar=avatar;
  p.links.kick=$("#eKick").value.trim();
  p.links.discord=$("#eDiscord").value.trim();
  p.links.x=$("#eX").value.trim();
  p.links.snap=$("#eSnap").value.trim();
  p.links.insta=$("#eInsta").value.trim();
  p.links.tiktok=$("#eTikTok").value.trim();
  p.links.youtube=$("#eYouTube").value.trim();
  p.schedule.liveNow=false;
  p.schedule.nextStreamISO = ($("#eHasToday").checked && $("#eTodayTime").value) ? setTodayTimeToISO($("#eTodayTime").value) : "";

  saveData(state);
  boot();
  closeModal("memberPanelModal");
  toast("تم الحفظ");
});

// --- UI helpers: Toast + Confirm (replaces alert/confirm) ---
let toastTimer=null;
function toast(msg, isError=false){
  const t=document.getElementById('toast');
  if(!t) return;
  t.textContent=String(msg||'');
  t.classList.toggle('error', !!isError);
  t.classList.add('show');
  t.setAttribute('aria-hidden','false');
  if(toastTimer) clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{
    t.classList.remove('show');
    t.setAttribute('aria-hidden','true');
  }, 2200);
}

function confirmUI(title, text){
  return new Promise((resolve)=>{
    document.getElementById('confirmTitle').textContent=title||'تأكيد';
    document.getElementById('confirmText').textContent=text||'';
    const yes=document.getElementById('confirmYes');
    const no=document.getElementById('confirmNo');
    const done=(v)=>{
      yes.removeEventListener('click', onYes);
      no.removeEventListener('click', onNo);
      closeModal('confirmModal');
      resolve(v);
    };
    const onYes=()=>done(true);
    const onNo=()=>done(false);
    yes.addEventListener('click', onYes);
    no.addEventListener('click', onNo);
    openModal('confirmModal');
  });
}


// --- Enter key shortcuts ---
bindEnter("#accessModal", "#adminLoginDo");
bindEnter("#memberLoginModal", "#memLoginDo");
bindEnter("#addMemberModal", "#saveMemberBtn");
bindEnter("#memberPanelModal", "#saveMemberEdits");

// --- Card mouse effect (lightweight) ---
document.addEventListener('mousemove',(e)=>{
  const card=e.target.closest?.('.pCard');
  if(!card) return;
  const r=card.getBoundingClientRect();
  const mx=((e.clientX-r.left)/r.width)*100;
  const my=((e.clientY-r.top)/r.height)*100;
  card.style.setProperty('--mx', mx+'%');
  card.style.setProperty('--my', my+'%');
});



// (Music removed)
