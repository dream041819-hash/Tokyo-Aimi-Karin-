(()=>{
let db,auth,user=null,items=[],expenses=[],unsubs=[],ready=false,connected=false,err='',rate=.215,editing=false,isAdmin=false,tripEditing=false,signupInProgress=false;
const esc=E, fmt=n=>Number(n||0).toLocaleString('zh-TW'), coll=k=>db.collection(k), stamp=()=>firebase.firestore.FieldValue.serverTimestamp();
const oldRender=render;
function status(){return `<div class="card"><small>${esc(err||(!connected?'尚未完成同步設定':!user?'請登入旅伴帳號':ready?'雲端資料已載入':'連線中…'))}</small></div>`}
function login(){return `<h2>多人共用購物與記帳</h2>${status()}${connected?`<div class="card"><h3>登入旅行空間</h3><p><input id="mail" type="email" placeholder="電子郵件" autocomplete="username"></p><p><input id="pass" type="password" placeholder="密碼" autocomplete="current-password"></p><button class="primary" onclick="cloudLogin()">登入</button><hr><h3>第一次加入？自行註冊</h3><p><input id="signupMail" type="email" placeholder="電子郵件"></p><p><input id="signupPass" type="password" placeholder="設定密碼（至少 6 碼）"></p><p><input id="inviteCode" type="text" placeholder="旅行邀請碼"></p><button onclick="cloudSignup()">註冊並加入旅行</button><small>請向旅行管理者取得邀請碼。註冊後使用相同 Email 和密碼登入。</small></div>`:'<div class="card">尚未設定 Firebase。請依部署說明完成設定；目前下方是本機預覽，不會同步。</div>'+localShop()}` }
const localShop=shop;
shop=function(){if(!user)return login();return `<h2>多人共用購物與記帳</h2>${status()}<div class="card"><small>${esc(user.email)} · ${isAdmin?'管理者':'旅伴'}</small> <button onclick="cloudLogout()">登出</button></div><h2>待買清單</h2><div class="card"><p><input id="cn" placeholder="商品名稱（必填）"></p><p><input id="co" placeholder="購買人／代購對象"></p><p><input id="cp" placeholder="店家／品牌"></p><p><input id="cq" type="number" min="1" value="1"></p><p><input id="ct" placeholder="規格／備註"></p><p><label>商品照片 <input id="cf" type="file" accept="image/*"></label></p><button class="primary" onclick="cloudAdd()" ${ready?'':'disabled'}>＋ 新增待買</button> <button onclick="cloudSeed()" ${ready?'':'disabled'}>加入地瓜抹醬範例</button></div><div id="cloudItems"></div><h2>旅遊記帳</h2><div class="card"><p><input id="en" placeholder="消費項目（必填）"></p><p><input id="ep" placeholder="付款人（必填）"></p><p><input id="ea" type="number" min="1" step="1" placeholder="金額 JPY"></p><p><input id="ed" type="date" value="2026-12-24"></p><p><select id="ec"><option>餐飲</option><option>交通</option><option>購物</option><option>住宿</option><option>票券</option><option>其他</option></select></p><button class="primary" onclick="cloudExpense()" ${ready?'':'disabled'}>＋ 新增開銷</button></div><div class="card"><label>換算匯率（個人顯示） <input type="number" min="0.001" step="0.001" value="${rate}" onchange="cloudRate(this.value)"></label></div><div id="cloudExpenses"></div><button onclick="cloudExport()">匯出共用資料 JSON</button>`};
function draw(){if(page!=='shop'||!user)return;let a=document.getElementById('cloudItems'),b=document.getElementById('cloudExpenses');if(!a||!b)return;const sorted=x=>[...x].sort((a,b)=>(a.created?.seconds||0)-(b.created?.seconds||0)||a.id.localeCompare(b.id));a.innerHTML=`<p>已買 ${items.filter(x=>x.done).length} / ${items.length} 項</p>`+sorted(items).map(x=>`<div class="card"><label class="check"><input type="checkbox" ${x.done?'checked':''} onchange="cloudDone('${x.id}',this.checked)"><div><h3 style="${x.done?'text-decoration:line-through':''}">${esc(x.name)} × ${esc(x.qty)}</h3><small>${esc(x.owner)} · ${esc(x.place)}</small><div>${esc(x.note)}</div></div></label>${typeof x.photo==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.photo)?`<img src="${esc(x.photo)}" style="width:100%;max-height:260px;object-fit:contain;border-radius:12px">`:''}<label>更換照片 <input type="file" accept="image/*" onchange="cloudPhoto('${x.id}',this.files[0])"></label><button onclick="cloudEdit('${x.id}')">編輯</button> <button onclick="cloudRemove('wishes','${x.id}')">刪除</button></div>`).join('');let sums=new Map(),sum=0;expenses.forEach(x=>{let n=Number(x.amount)||0;sum+=n;sums.set(x.payer,(sums.get(x.payer)||0)+n)});b.innerHTML=`<div class="total"><small>全團總支出</small><h3>¥ ${fmt(sum)}</h3>約 NT$ ${fmt(Math.round(sum*rate))}</div><div class="card"><h3>付款人統計</h3>${Array.from(sums,([k,v])=>`<p>${esc(k)}：¥ ${fmt(v)}（NT$ ${fmt(Math.round(v*rate))}）</p>`).join('')||'尚無記帳'}</div>`+sorted(expenses).map(x=>`<div class="card"><small>${esc(x.date)} · ${esc(x.category)} · ${esc(x.payer)}</small><h3>${esc(x.name)}　¥ ${fmt(x.amount)}</h3><button onclick="cloudEditExpense('${x.id}')">編輯</button> <button onclick="cloudRemove('expenses','${x.id}')">刪除</button></div>`).join('')}

const isOwner=()=>!!user&&user.email?.toLowerCase()===(window.TRIP_FIREBASE?.ownerEmail||'').toLowerCase();
function editorPanel(){
 if(!isAdmin||!tripEditing)return '';
 return `<div class="card"><h3>行程管理者編輯模式</h3><p class="muted">修改後儲存到雲端，所有旅伴都會看到更新。</p>
 <label>當日日期 <input id="edDate" value="${esc(D.days[day].date)}"></label>
 ${D.days[day].events.map((x,i)=>`<details class="card"><summary>${esc(x.time)}｜${esc(x.name)}</summary>
 <label>時間 <input id="evtTime${i}" value="${esc(x.time)}"></label>
 <label>行程名稱 <input id="evtName${i}" value="${esc(x.name)}"></label>
 <label>地點／區域 <input id="evtSite${i}" value="${esc(x.site)}"></label>
 <label>詳細說明 <textarea id="evtDetail${i}" rows="4">${esc(x.detail)}</textarea></label>
 <label>備註 <textarea id="evtNote${i}" rows="3">${esc(x.note||'')}</textarea></label>
 <label>地圖連結（每行一個名稱|網址） <textarea id="evtLinks${i}" rows="3">${(x.links||[]).map(l=>l.join('|')).join('\n')}</textarea></label>
 <button class="primary" onclick="saveTripEvent(${i})">儲存這個行程</button>
 <button onclick="deleteTripEvent(${i})">刪除此行程</button></details>`).join('')}
 <h3>新增行程</h3>
 <label>時間 <input id="newTime" placeholder="例如 14:00~15:00"></label><label>行程名稱 <input id="newName" placeholder="行程名稱"></label>
 <label>地點／區域 <input id="newSite" placeholder="地點"></label><label>詳細說明 <textarea id="newDetail" rows="3"></textarea></label>
 <label>備註 <textarea id="newNote" rows="2"></textarea></label>
 <label>地圖連結（每行一個名稱|網址） <textarea id="newLinks" rows="3" placeholder="📍 景點名稱|https://maps.google.com/..."></textarea></label>
 <button onclick="addTripEvent()">＋ 新增行程</button>
 <button class="primary" onclick="saveTripAll()">儲存日期及所有行程到雲端</button></div>`;
}
function readEvent(i){
 const get=id=>document.getElementById(id)?.value||'';
 const lines=get(`evtLinks${i}`).split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{let k=x.indexOf('|');return k<0?[x,'']:[x.slice(0,k).trim(),x.slice(k+1).trim()]});
 return {time:get(`evtTime${i}`),name:get(`evtName${i}`),site:get(`evtSite${i}`),detail:get(`evtDetail${i}`),note:get(`evtNote${i}`),links:lines};
}
async function saveTripAll(){
 if(!isAdmin)return alert('只有管理者可以編輯行程');
 D.days[day].date=document.getElementById('edDate')?.value||D.days[day].date;
 D.days[day].events=D.days[day].events.map((_,i)=>readEvent(i));
 await coll('trip').doc('content').set({days:D.days,updatedAt:stamp(),updatedBy:user.email});
 tripEditing=false;render();
}
window.saveTripEvent=(i)=>act(async()=>{D.days[day].events[i]=readEvent(i);await coll('trip').doc('content').set({days:D.days,updatedAt:stamp(),updatedBy:user.email});render()});
window.deleteTripEvent=(i)=>act(async()=>{if(!confirm('確定刪除這個行程？'))return;D.days[day].events.splice(i,1);await coll('trip').doc('content').set({days:D.days,updatedAt:stamp(),updatedBy:user.email});render()});
window.addTripEvent=()=>act(async()=>{const get=id=>document.getElementById(id)?.value||'';let lines=get('newLinks').split('\\n').map(x=>x.trim()).filter(Boolean).map(x=>{let k=x.indexOf('|');return k<0?[x,'']:[x.slice(0,k).trim(),x.slice(k+1).trim()]});let x={time:get('newTime'),name:get('newName'),site:get('newSite'),detail:get('newDetail'),note:get('newNote'),links:lines};if(!x.name)return alert('請填寫行程名稱');D.days[day].events.push(x);await coll('trip').doc('content').set({days:D.days,updatedAt:stamp(),updatedBy:user.email});render()});
const priorTrip=trip;
trip=function(){let base=priorTrip();return isAdmin?base.replace('<h2>每日行程</h2>',`<h2>每日行程</h2><div class="card"><button class="primary" onclick="toggleTripEditor()">${tripEditing?'關閉行程編輯':'✎ 編輯行程（管理者）'}</button></div>${editorPanel()}`):base};
window.toggleTripEditor=()=>{tripEditing=!tripEditing;render()};

render=function(){oldRender();draw()};
const val=id=>document.getElementById(id).value.trim();
async function act(fn){try{await fn()}catch(e){alert('未能儲存：'+e.message)}}
window.cloudLogin=()=>act(()=>auth.signInWithEmailAndPassword(val('mail'),val('pass')));
window.cloudSignup=()=>act(async()=>{signupInProgress=true;const email=document.getElementById('signupMail').value.trim(),password=document.getElementById('signupPass').value,code=document.getElementById('inviteCode').value.trim();if(!email||password.length<6||!code)return alert('請填寫 Email、至少 6 碼密碼及邀請碼');let cred=await auth.createUserWithEmailAndPassword(email,password);try{await coll('members').doc(cred.user.uid).set({email,role:'member',inviteCode:code,createdAt:stamp()});await coll('members').doc(cred.user.uid).update({inviteCode:firebase.firestore.FieldValue.delete()});signupInProgress=false;alert('註冊成功，已加入旅行空間！');window.location.reload()}catch(e){signupInProgress=false;await cred.user.delete();throw new Error('加入失敗，請確認邀請碼正確。'+e.message)}});window.cloudLogout=()=>act(()=>auth.signOut());window.cloudRate=v=>{if(Number(v)>0)rate=Number(v);draw()};
window.cloudAdd=()=>act(async()=>{let name=val('cn');if(!name)return alert('請輸入商品名稱');let data={name,owner:val('co'),place:val('cp'),qty:Math.max(1,Math.floor(Number(val('cq'))||1)),note:val('ct'),done:false,created:stamp()};let file=document.getElementById('cf').files[0];data.photo=await photoData(file);if(file&&!data.photo)return;if(data.photo.length>700000)return alert('圖片太大');await coll('wishes').add(data);['cn','co','cp','ct','cf'].forEach(id=>{let el=document.getElementById(id);if(el)el.value=''});});
window.cloudDone=(id,done)=>act(()=>coll('wishes').doc(id).update({done}));window.cloudPhoto=(id,f)=>act(async()=>{let photo=await photoData(f);if(photo&&photo.length<700000)await coll('wishes').doc(id).update({photo});else if(photo)alert('圖片太大')});window.cloudRemove=(k,id)=>{if(confirm('確定刪除？所有旅伴都會同步。'))act(()=>coll(k).doc(id).delete())};
window.cloudEdit=id=>act(async()=>{let x=items.find(v=>v.id===id);if(!x)return;let name=prompt('商品名稱',x.name);if(!name?.trim())return;let owner=prompt('購買人',x.owner);if(owner===null)return;let place=prompt('店家',x.place);if(place===null)return;let qty=prompt('數量',x.qty);if(qty===null||!Number.isInteger(Number(qty))||Number(qty)<1)return;let note=prompt('備註',x.note);if(note===null)return;await coll('wishes').doc(id).update({name:name.trim(),owner,place,qty:Number(qty),note})});
window.cloudExpense=()=>act(async()=>{let name=val('en'),payer=val('ep'),amount=Number(val('ea')),date=val('ed'),category=val('ec');if(!name||!payer||!date||!Number.isSafeInteger(amount)||amount<=0)return alert('請填寫項目、付款人、日期及正整數日幣');await coll('expenses').add({name,payer,amount,date,category,created:stamp()});['en','ea'].forEach(id=>{let el=document.getElementById(id);if(el)el.value=''})});
window.cloudEditExpense=id=>act(async()=>{let x=expenses.find(v=>v.id===id);if(!x)return;let name=prompt('項目',x.name),payer=prompt('付款人',x.payer),amount=Number(prompt('日幣金額',x.amount));if(!name?.trim()||!payer?.trim()||!Number.isSafeInteger(amount)||amount<=0)return;await coll('expenses').doc(id).update({name:name.trim(),payer:payer.trim(),amount})});
window.cloudSeed=()=>act(async()=>{let ref=coll('wishes').doc('sweet-potato-spread');await db.runTransaction(async t=>{if(!(await t.get(ref)).exists){let seed=state.wishlist.find(x=>x.name.includes('焼き芋スプレッド'));if(seed)t.set(ref,{name:seed.name,owner:seed.owner,place:seed.place,qty:seed.qty,note:seed.note,photo:seed.photo,done:false,created:stamp()})}})});
window.cloudExport=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({items,expenses},null,2)],{type:'application/json'}));a.download='tokyo-shared-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
try{if(window.firebase&&window.TRIP_FIREBASE&&!TRIP_FIREBASE.projectId.startsWith('YOUR_')){firebase.initializeApp(TRIP_FIREBASE);auth=firebase.auth();db=firebase.firestore();connected=true;auth.onAuthStateChanged(u=>{unsubs.forEach(f=>f());unsubs=[];user=u;isAdmin=!!u&&isOwner();items=[];expenses=[];ready=false;err='';render();if(!u)return;if(signupInProgress)return;
 if(!isAdmin)unsubs.push(coll('members').doc(u.uid).get().then(d=>{if(!d.exists&&!signupInProgress){err='此帳號尚未加入旅行空間，請使用邀請碼註冊。';auth.signOut();render()}}).catch(e=>{err='帳號權限確認失敗：'+e.message;render()}));
 let seen=new Set();for(const k of ['wishes','expenses'])unsubs.push(coll(k).onSnapshot(s=>{let v=s.docs.map(d=>({...d.data(),id:d.id}));if(k==='wishes')items=v;else expenses=v;seen.add(k);if(seen.size===2&&!ready){ready=true;render()}else draw()},e=>{err='同步失敗：'+e.message;ready=false;render()}));
 unsubs.push(coll('trip').doc('content').onSnapshot(s=>{if(s.exists&&Array.isArray(s.data().days)){D.days=s.data().days;render()}},e=>{err='行程同步失敗：'+e.message;render()}));
})}}catch(e){err=e.message}render();
})();
