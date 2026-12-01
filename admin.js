// Prototype admin gate: credentials live in this browser only. Not production authentication.
const adminBtn=$("adminOpen"),modal=$("modal"),content=$("modalContent");
const getAdmin=()=>JSON.parse(localStorage.getItem("taniro_admin")||"null");
async function digest(text){if(!crypto.subtle)return btoa(text);let b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("")}
function missions(){return JSON.parse(localStorage.getItem("taniro_missions")||"[]")}
function showModal(){modal.classList.remove("hidden")}
function hideModal(){modal.classList.add("hidden")}
$("modalClose").onclick=hideModal;modal.onclick=e=>{if(e.target===modal)hideModal()};
adminBtn.onclick=async()=>{let adm=getAdmin();if(!adm){content.innerHTML=`<h2>راه‌اندازی مدیر</h2><p class="hint">برای این مرورگر یک نام کاربری و رمز مدیر تعیین کن. این نسخه فقط نمونه محلی است؛ برای انتشار عمومی، احراز هویت سمت سرور لازم است.</p><input id="setupUser" placeholder="نام کاربری مدیر"><input id="setupPass" type="password" placeholder="رمز قوی (حداقل 12 کاراکتر)"><input id="setupPass2" type="password" placeholder="تکرار رمز"><button class="primary" id="setupSave">ایجاد مدیر</button>`;showModal();$("setupSave").onclick=async()=>{let u=$("setupUser").value.trim(),p=$("setupPass").value;if(!u||p.length<12||p!==$("setupPass2").value)return toast("نام کاربری و رمز ۱۲ کاراکتری یکسان وارد کنید");localStorage.setItem("taniro_admin",JSON.stringify({user:u,hash:await digest(p)}));toast("مدیر محلی ساخته شد");adminBtn.onclick();};return}
content.innerHTML=`<h2>ورود مدیریت</h2><p class="hint">ورود به پنل مدیریت مأموریت‌ها</p><input id="adminUser" placeholder="نام کاربری"><input id="adminPass" type="password" placeholder="رمز عبور"><button class="primary" id="adminLogin">ورود</button>`;showModal();$("adminLogin").onclick=async()=>{if($("adminUser").value===adm.user&&await digest($("adminPass").value)===adm.hash){renderAdmin();toast("ورود موفق")}else toast("نام کاربری یا رمز اشتباه است")}}
function renderAdmin(){let ms=missions();content.innerHTML=`<h2>پنل مدیریت Taniro</h2><p class="hint">مأموریت‌ها در حافظه همین مرورگر ذخیره می‌شوند. هنوز به سیستم کاربران یا سرمایه وصل نیستند.</p><div><label>عنوان مأموریت</label><input id="missionTitle" placeholder="مثلاً ۳ معامله تمرینی انجام بده"><label>توضیحات</label><input id="missionDesc" placeholder="شرح کار"><label>پاداش مجازی (USDT)</label><input id="missionReward" type="number" value="500"><button class="primary" id="missionAdd">افزودن مأموریت</button></div><h3>مأموریت‌های تعریف‌شده (${ms.length})</h3><div id="missionList">${ms.map((m,i)=>`<div class="admin-item"><div style="flex:1"><b>${m.title}</b><small style="display:block;color:#9aa8bb">${m.desc} · ${m.reward} مجازی</small></div><button data-delete="${i}">حذف</button></div>`).join("")||'<p class="hint">هنوز مأموریتی ثبت نشده.</p>'}<hr><button class="primary" id="adminLogout" style="background:#29394d;color:#e5edf7">خروج از پنل</button>`;$("missionAdd").onclick=()=>{let title=$("missionTitle").value.trim(),desc=$("missionDesc").value.trim(),reward=+$("missionReward").value;if(!title||reward<0)return toast("عنوان و پاداش معتبر وارد کنید");ms.push({title,desc,reward,created:Date.now()});localStorage.setItem("taniro_missions",JSON.stringify(ms));renderAdmin();toast("مأموریت ذخیره شد")};content.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>{ms.splice(+b.dataset.delete,1);localStorage.setItem("taniro_missions",JSON.stringify(ms));renderAdmin()});$("adminLogout").onclick=()=>{content.innerHTML="<h2>از پنل خارج شدید</h2>";setTimeout(hideModal,600)}}

// Secret admin access: tap the T logo five times quickly.
(() => {
  const trigger = document.getElementById("secretAdminTrigger");
  const gate = document.getElementById("adminOpen");
  if (!trigger || !gate) return;
  let taps = 0, timer;
  trigger.style.cursor = "pointer";
  trigger.addEventListener("click", () => {
    taps++; clearTimeout(timer);
    timer = setTimeout(() => taps = 0, 1800);
    if (taps >= 5) { taps = 0; clearTimeout(timer); gate.click(); }
  });
})();
