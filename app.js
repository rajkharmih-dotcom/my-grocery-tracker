const DEFAULT_CATEGORIES = [
  "Meat, fish & eggs","Cooking essentials","Rice, cereals & breakfast",
  "Household miscellaneous","Vegetables","LPG","Cleaning & laundry",
  "Snacks & fruits","Toiletries","Fruits-Snacks & children's food"
];
const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(n)||0);
const today = new Date();
const monthKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
let selectedMonth = monthKey(today), entries = [], categories = [...DEFAULT_CATEGORIES];
let editingEntryId = null;
let driveToken = null, driveFileId = null, driveReady = false;
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
function loadLocal(){try{const x=JSON.parse(localStorage.getItem("grocery_data")||"{}");entries=x.entries||[];categories=x.categories?.length?x.categories:[...DEFAULT_CATEGORIES]}catch{entries=[];categories=[...DEFAULT_CATEGORIES]}}
function saveLocal(){localStorage.setItem("grocery_data",JSON.stringify({entries,categories}))}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function currentEntries(){return entries.filter(e=>e.date?.slice(0,7)===selectedMonth)}
function render(){
  const list=currentEntries(), total=list.reduce((s,e)=>s+Number(e.amount),0);
  $("monthlyTotal").textContent=money(total);$("purchaseCount").textContent=`${list.length} purchase${list.length===1?"":"s"} recorded`;
  $("onlineTotal").textContent=money(list.filter(e=>e.channel==="Online").reduce((s,e)=>s+Number(e.amount),0));
  $("storeTotal").textContent=money(list.filter(e=>e.channel==="Store").reduce((s,e)=>s+Number(e.amount),0));
  const sums=categories.map(c=>({name:c,value:list.filter(e=>e.category===c).reduce((s,e)=>s+Number(e.amount),0)}));
  const max=Math.max(1,...sums.map(x=>x.value));
  $("categoryList").innerHTML=sums.map(x=>`<div class="category-row"><div class="cat-top"><span>${escapeHtml(x.name)}</span><span class="cat-amount">${money(x.value)}</span></div><div class="bar"><i style="width:${x.value/max*100}%"></i></div></div>`).join("");
  $("recentList").innerHTML=list.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(rowHtml).join("")||'<div class="empty">No purchases recorded for this month yet. Tap “Add purchase” to begin.</div>';
  $("monthButton").textContent=new Date(selectedMonth+"-02").toLocaleDateString("en-IN",{month:"long",year:"numeric"})+" ▾";
  renderCategoryOptions();
}
function rowHtml(e, editable=false){return `<div class="${editable?"history-row":"recent-row"}"><div class="row-main"><div class="item-title">${escapeHtml(e.item)}</div><div class="item-sub">${escapeHtml(e.date)} · ${escapeHtml(e.category)} · ${escapeHtml(e.channel)}${e.source?" · "+escapeHtml(e.source):""}</div><div class="item-sub">${escapeHtml(e.quantity)} ${escapeHtml(e.unit)} × ${money(e.rate)}</div></div><div class="row-actions"><div class="item-amount">${money(e.amount)}</div>${editable?`<button class="edit-button" type="button" data-edit="${escapeHtml(e.id)}" aria-label="Edit ${escapeHtml(e.item)}">Edit</button>`:""}</div></div>`}
function renderCategoryOptions(){const selected=$("category").value;$("category").innerHTML=categories.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");if(categories.includes(selected))$("category").value=selected}
function openPurchase(){$("purchaseForm").reset();editingEntryId=null;$("entryEyebrow").textContent="NEW ENTRY";$("entryTitle").textContent="Record purchase";$("savePurchaseButton").textContent="Save purchase";$("date").value=today.toISOString().slice(0,10);renderCategoryOptions();$("category").value=categories[0]||"";updateAmount();$("purchaseDialog").showModal()}
function openEditPurchase(id){const entry=entries.find(e=>e.id===id);if(!entry)return toast("Purchase could not be found");editingEntryId=id;$("purchaseForm").reset();$("entryEyebrow").textContent="EDIT ENTRY";$("entryTitle").textContent="Edit purchase";$("savePurchaseButton").textContent="Save changes";$("date").value=entry.date;$("item").value=entry.item;renderCategoryOptions();if(!categories.includes(entry.category)){const option=document.createElement("option");option.value=entry.category;option.textContent=entry.category;$("category").append(option)}$("category").value=entry.category;$("quantity").value=entry.quantity;$("unit").value=entry.unit;$("rate").value=entry.rate;$("source").value=entry.source||"";$("notes").value=entry.notes||"";const channel=document.querySelector(`input[name="channel"][value="${entry.channel}"]`);if(channel)channel.checked=true;updateAmount();$("purchaseDialog").showModal()}
function updateAmount(){$("amountPreview").textContent=money((Number($("quantity").value)||0)*(Number($("rate").value)||0))}
async function saveEntry(e){if(editingEntryId){const index=entries.findIndex(x=>x.id===editingEntryId);if(index<0)return toast("Purchase could not be found");entries[index]=e;toast("Purchase updated")}else{entries.unshift(e);toast("Purchase saved")}editingEntryId=null;saveLocal();render();renderHistory();$("purchaseDialog").close();await syncDrive()}
function openHistory(){$("historyMonth").value=selectedMonth;$("historySearch").value="";renderHistory();$("historyDialog").showModal()}
function renderHistory(){const m=$("historyMonth").value,q=$("historySearch").value.toLowerCase();const rows=entries.filter(e=>(!m||e.date.startsWith(m))&&(`${e.item} ${e.category} ${e.source||""} ${e.notes||""}`.toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date));$("historyList").innerHTML=rows.map(e=>rowHtml(e,true)).join("")||'<div class="empty">No matching purchases.</div>'}
function exportCsv(){const rows=[["Date","Item","Category","Quantity","Unit","Rate (INR)","Amount (INR)","Channel","Store / Platform","Notes"],...entries.filter(e=>!$("historyMonth").value||e.date.startsWith($("historyMonth").value)).map(e=>[e.date,e.item,e.category,e.quantity,e.unit,e.rate,e.amount,e.channel,e.source||"",e.notes||""])];const csv=rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="grocery-purchases.csv";a.click();URL.revokeObjectURL(a.href)}
function openCategories(){renderManageCategories();$("categoryDialog").showModal()}
function renderManageCategories(){$("manageCategoryList").innerHTML=categories.map((c,i)=>`<div class="manage-cat-row"><input aria-label="Category name" data-index="${i}" value="${escapeHtml(c)}"><button data-rename="${i}" type="button">Save</button><button data-delete="${i}" type="button">Remove</button></div>`).join("")}
function addCategory(){const name=$("newCategoryName").value.trim();if(!name)return;if(categories.some(c=>c.toLowerCase()===name.toLowerCase()))return toast("That category already exists");categories.push(name);$("newCategoryName").value="";saveLocal();renderManageCategories();renderCategoryOptions();render();syncDrive();toast("Category added")}
function manageCategoryClick(e){const save=e.target.closest("[data-rename]"),del=e.target.closest("[data-delete]");if(save){const i=Number(save.dataset.rename),input=$(`manageCategoryList`).querySelector(`[data-index="${i}"]`),name=input.value.trim();if(!name)return toast("Category name cannot be empty");if(categories.some((c,j)=>j!==i&&c.toLowerCase()===name.toLowerCase()))return toast("Category already exists");const old=categories[i];categories[i]=name;entries.forEach(x=>{if(x.category===old)x.category=name});saveLocal();renderManageCategories();renderCategoryOptions();render();syncDrive();toast("Category renamed")}if(del){const i=Number(del.dataset.delete),name=categories[i];if(!confirm(`Remove "${name}" from the category list? Existing purchases will retain this category label.`))return;categories.splice(i,1);saveLocal();renderManageCategories();renderCategoryOptions();render();syncDrive();toast("Category removed")}}
async function connectDrive(){
  const clientId=window.GROCERY_CONFIG?.GOOGLE_CLIENT_ID;
  if(!clientId){toast("Add your Google OAuth client ID to config.js first");return}
  if(!window.google?.accounts?.oauth2){toast("Google sign-in is still loading. Try again.");return}
  const client=google.accounts.oauth2.initTokenClient({client_id:clientId,scope:DRIVE_SCOPE,callback:async response=>{if(response.error){toast("Google Drive connection failed");return}driveToken=response.access_token;driveReady=true;$("driveButton").textContent="Drive connected";await loadDrive();}});
  client.requestAccessToken({prompt:"consent"});
}
async function driveFetch(url,options={}){const r=await fetch(url,{...options,headers:{Authorization:`Bearer ${driveToken}`,...(options.headers||{})}});if(!r.ok)throw new Error(`Drive API ${r.status}`);return r.status===204?null:r.json()}
async function loadDrive(){
  try{
    const q=encodeURIComponent("name='my-grocery-tracker-data.json' and trashed=false");
    const found=await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType)`);
    if(found.files?.length){driveFileId=found.files[0].id;const data=await driveFetch(`https://www.googleapis.com/drive/v3/files/${driveFileId}?alt=media`);if(data&&Array.isArray(data.entries)){entries=data.entries;categories=data.categories?.length?data.categories:categories;saveLocal();render();toast("Your Google Drive data has been loaded")}}
    else{await syncDrive();toast("Connected. A tracker data file was created in your Drive")}
  }catch(err){console.error(err);toast("Could not read Drive data. Check Drive API setup and permissions")}
}
async function syncDrive(){
  if(!driveReady||!driveToken)return;
  try{
    const body=JSON.stringify({version:1,updatedAt:new Date().toISOString(),entries,categories});
    const metadata={name:"my-grocery-tracker-data.json",mimeType:"application/json"};
    let response;
    if(driveFileId){response=await fetch(`https://www.googleapis.com/upload/drive/v3/files/${driveFileId}?uploadType=media`,{method:"PATCH",headers:{Authorization:`Bearer ${driveToken}`,"Content-Type":"application/json"},body})}
    else{const form=new FormData();form.append("metadata",new Blob([JSON.stringify(metadata)],{type:"application/json"}));form.append("file",new Blob([body],{type:"application/json"}));response=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id",{method:"POST",headers:{Authorization:`Bearer ${driveToken}`},body:form});if(response.ok){const d=await response.json();driveFileId=d.id}}
    if(!response.ok)throw new Error(`Drive upload ${response.status}`);
  }catch(err){console.error(err);toast("Saved on this device; Drive sync failed")}
}
$("addPurchase").onclick=openPurchase;$("closeDialog").onclick=()=>$("purchaseDialog").close();
$("closeHistory").onclick=()=>$("historyDialog").close();$("historyList").onclick=ev=>{const button=ev.target.closest("[data-edit]");if(button)openEditPurchase(button.dataset.edit)};$("historyButton").onclick=openHistory;$("viewAll").onclick=openHistory;
$("quantity").oninput=updateAmount;$("rate").oninput=updateAmount;$("historySearch").oninput=renderHistory;$("historyMonth").onchange=renderHistory;$("exportCsv").onclick=exportCsv;
$("monthButton").onclick=()=>{const v=prompt("Enter month as YYYY-MM",selectedMonth);if(v&&/^\d{4}-\d{2}$/.test(v)){selectedMonth=v;render()}};
$("purchaseForm").onsubmit=async ev=>{ev.preventDefault();const quantity=Number($("quantity").value),rate=Number($("rate").value);if(quantity<=0||rate<0)return toast("Enter a valid quantity and rate");const existing=editingEntryId?entries.find(x=>x.id===editingEntryId):null;const e={id:editingEntryId||(crypto.randomUUID?crypto.randomUUID():String(Date.now())),date:$("date").value,item:$("item").value.trim(),category:$("category").value,quantity,unit:$("unit").value,rate,amount:quantity*rate,channel:document.querySelector('input[name="channel"]:checked').value,source:$("source").value.trim(),notes:$("notes").value.trim()};if(e.item)await saveEntry(e)};
$("manageCategories").onclick=openCategories;$("closeCategories").onclick=$("doneCategories").onclick=()=>$("categoryDialog").close();$("addCategory").onclick=addCategory;$("manageCategoryList").onclick=manageCategoryClick;$("driveButton").onclick=connectDrive;
loadLocal();render();if(driveReady)syncDrive();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
