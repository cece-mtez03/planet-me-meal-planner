import { firebaseConfig } from './firebase-config.js';
const app = window.mealApp;
const account = document.getElementById('account');
const panel = document.getElementById('account-panel');
const status = document.getElementById('sync-status');
const retry = document.getElementById('sync-retry');
const migrate = document.getElementById('import-local');
const menu = document.createElement('div');
menu.className = 'account-menu';
menu.hidden = true;
document.body.appendChild(menu);
let user = null, auth, db, sdk, unsubscribe, current = null, opening = false, currentStatus = 'Modo local', state = 'local';
const key = uid => 'planet-meal-pending-' + uid;
function readPending(uid) { try { return JSON.parse(localStorage.getItem(key(uid))) || {}; } catch { return {}; } }
function savePending(ctx) {
  try { localStorage.setItem(key(ctx.uid), JSON.stringify(ctx.pending)); return true; }
  catch { app.notice('No se pudo almacenar la cola de sincronización. No cierres la página antes de sincronizar.'); return false; }
}
function setStatus(message, kind='local') {
  currentStatus=message;state=kind;status.textContent=message;
  panel.dataset.state=kind;retry.hidden=kind!=='error'||!user;
  if (!menu.hidden) showMenu();
}
function createButton(text, handler) {
  const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=text;b.onclick=handler;return b;
}
function showMenu() {
  menu.hidden=false;account.setAttribute('aria-expanded','true');menu.replaceChildren();
  const who=document.createElement('strong');who.textContent=user?(user.displayName||'Mi cuenta'):'Mi cuenta';
  const email=document.createElement('p');email.textContent=user?.email||'No has iniciado sesión';
  const st=document.createElement('p');st.textContent=currentStatus;
  menu.append(who,email,st);
  if(user){
    if(Object.keys(app.getLocal()).length && current?.synced)menu.append(createButton('Copiar datos locales',importGuest));
    if(state==='error')menu.append(createButton('Reintentar sincronización',reconnect));
    menu.append(createButton('Cerrar sesión',logout));
  } else menu.append(createButton(opening?'Conectando…':'Iniciar sesión con Google',login));
}
function closeMenu(){menu.hidden=true;account.setAttribute('aria-expanded','false')}
account.setAttribute('aria-expanded','false');
account.onclick=()=>menu.hidden?showMenu():closeMenu();
document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!account.contains(e.target))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
function errorText(e){
  const messages={
    'auth/unauthorized-domain':'Este dominio no está autorizado en Firebase Authentication.',
    'auth/popup-blocked':'El navegador bloqueó la ventana de Google. Permite ventanas emergentes y vuelve a intentarlo.',
    'auth/popup-closed-by-user':'Se cerró la ventana de Google.',
    'auth/operation-not-allowed':'Habilita Google como proveedor de inicio de sesión en Firebase.',
    'permission-denied':'Firestore ha denegado el acceso. Revisa las reglas de seguridad.',
    'unavailable':'Sin conexión con Firestore. Tus cambios quedan pendientes en este navegador.'
  };
  return messages[e?.code]||'No se pudo conectar con Firebase. Inténtalo de nuevo.';
}
async function login() {
  if(opening||!auth)return;
  opening=true;setStatus('Conectando con Google…'); 
  try{await sdk.signInWithPopup(auth,new sdk.GoogleAuthProvider());closeMenu()}
  catch(e){setStatus(errorText(e),'error')}
  finally{opening=false;if(!menu.hidden)showMenu()}
}
async function logout(){
  if(!auth)return;
  try{await sdk.signOut(auth);closeMenu()}catch(e){setStatus(errorText(e),'error')}
}
function updateImport(){migrate.hidden=!(user&&current?.synced&&Object.keys(app.getLocal()).length)}
function importGuest(){
  if(!current?.synced)return;
  const local=app.getLocal(),data=app.getData();
  const entries=Object.entries(local).filter(([id])=>!(id in data));
  if(!entries.length){setStatus('No hay documentos locales nuevos. No se han sobrescrito datos.');return}
  if(!confirm('Copiar '+entries.length+' documentos locales a tu cuenta de Google sin sobrescribir los que ya existen?'))return;
  for(const [id,value] of entries){const record={...value,at:Date.now()};app.putRemote(id,record);window.mealCloud.changed(id,record)}
  updateImport();closeMenu();
}
migrate.onclick=importGuest;retry.onclick=reconnect;
window.mealCloud={changed(id,value){
  const ctx=current;if(!ctx)return;
  ctx.pending[id]=value;savePending(ctx);setStatus('Cambios guardados en el dispositivo · sincronizando…');flush(ctx);
}};
async function flush(ctx){
  if(ctx!==current||ctx.flushing||!ctx.synced||!navigator.onLine)return;
  const ids=Object.keys(ctx.pending);if(!ids.length){setStatus('Sincronizado con Firebase','ok');return}
  ctx.flushing=true;
  try{
    while(ctx===current&&Object.keys(ctx.pending).length){
      const [id,value]=Object.entries(ctx.pending)[0];
      const ref=sdk.doc(db,'users',ctx.uid,'planner',id);
      const winner=await sdk.runTransaction(db,async tx=>{
        const old=await tx.get(ref);
        if(!old.exists()||(old.data().at||0)<=(value.at||0)){tx.set(ref,value);return value}
        return old.data();
      });
      if(ctx!==current)return;
      if(ctx.pending[id]?.at===value.at){
        delete ctx.pending[id];savePending(ctx);
        app.putRemote(id,winner);
      }
    }
    if(ctx===current)setStatus('Sincronizado con Firebase','ok');
  }catch(e){if(ctx===current)setStatus(errorText(e)+' Tus cambios siguen guardados localmente.','error')}
  finally{ctx.flushing=false}
}
function listen(ctx){
  unsubscribe?.();
  unsubscribe=sdk.onSnapshot(sdk.collection(db,'users',ctx.uid,'planner'),{includeMetadataChanges:true},snap=>{
    if(ctx!==current)return;
    const data=app.getData();
    for(const doc of snap.docs){
      const remote=doc.data(),local=data[doc.id];
      if(!(doc.id in ctx.pending)&&(!local||(remote.at||0)>=(local.at||0)&&JSON.stringify(remote)!==JSON.stringify(local)))app.putRemote(doc.id,remote)
    }
    if(!snap.metadata.fromCache){
      ctx.synced=true;
      updateImport();flush(ctx);
    }else if(!ctx.synced)setStatus('Conectando con tus datos…');
    if(!navigator.onLine)setStatus('Sin conexión · cambios locales','error');
  },e=>{if(ctx===current){ctx.synced=false;setStatus(errorText(e),'error')}});
}
function reconnect(){if(current){listen(current)}}
window.addEventListener('online',reconnect);
window.addEventListener('offline',()=>{if(current)setStatus('Sin conexión · cambios locales','error')});
const configured=Boolean(firebaseConfig.apiKey&&firebaseConfig.authDomain&&firebaseConfig.projectId&&firebaseConfig.appId);
if(!configured){
  account.textContent='Cuenta Google';
  setStatus('Firebase pendiente de configurar');
  account.onclick=()=>{
    if(!menu.hidden){closeMenu();return}
    menu.hidden=false;account.setAttribute('aria-expanded','true');menu.replaceChildren();
    const p=document.createElement('p');p.textContent='Configura tu proyecto en firebase-config.js. Mientras tanto puedes usar la app en modo local.';menu.append(p)
  };
}else{
  account.textContent='Cargando…';account.disabled=true;
  setStatus('Conectando con Firebase…');
  try{
    const base='https://www.gstatic.com/firebasejs/13.5.1/';
    const [main,a,f]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
    sdk={...a,...f};
    const firebase=main.initializeApp(firebaseConfig);
    auth=a.getAuth(firebase);db=f.getFirestore(firebase);
    a.onAuthStateChanged(auth,u=>{
      unsubscribe?.();unsubscribe=null;current=null;user=u;account.disabled=false;
      if(!u){app.switchAccount(null);account.textContent='Conectar Google';setStatus('Modo local · sin sincronización');updateImport();return}
      account.textContent=u.displayName?.split(' ')[0]||'Mi cuenta';
      current={uid:u.uid,pending:readPending(u.uid),flushing:false,synced:false};
      const data=app.switchAccount(u.uid);
      for(const [id,value] of Object.entries(current.pending))if(!data[id]||(value.at||0)>=(data[id].at||0))app.putRemote(id,value);
      setStatus('Conectando con tus datos…');listen(current);
    },e=>{account.disabled=false;account.textContent='Cuenta Google';setStatus(errorText(e),'error')});
  }catch(e){account.disabled=false;account.textContent='Cuenta Google';setStatus('No se pudo cargar Firebase. Recarga la página cuando tengas conexión.','error')}
}
