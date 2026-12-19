/* Painel ADM (separado do site). O código pode ser público: quem protege é o servidor (regras do Firestore/Storage).
   O painel só aparece depois de confirmar que a conta é admin (dono com e-mail confirmado, claim admin ou role=admin). */
import {initializeApp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check.js";
import {getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {getFirestore,collection,query,where,orderBy,limit,getDocs,getDoc,doc,updateDoc,setDoc,addDoc,deleteDoc,writeBatch,serverTimestamp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {getFunctions,httpsCallable} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";
import {getStorage,ref as sref,listAll,getDownloadURL} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js";
import cfg,{SIGNER_URL,ADMIN_EMAIL,APPCHECK_SITE_KEY} from "./config.js";

const app=initializeApp(cfg);
if(APPCHECK_SITE_KEY){try{initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(APPCHECK_SITE_KEY),isTokenAutoRefreshEnabled:true})}catch(e){}}
const au=getAuth(app),db=getFirestore(app),fx=n=>httpsCallable(getFunctions(app,"southamerica-east1"),n);
const $=s=>document.querySelector(s);
/* só textContent: nunca innerHTML */
const E=(t,p={},...k)=>{const e=document.createElement(t);Object.assign(e,p);k.flat().forEach(c=>e.append(c));return e};
const P=()=>{const p=$("#pn");p.replaceChildren();return p};
const mu=t=>E("span",{className:"mu",textContent:t});
const btn=(t,f,g)=>E("button",{textContent:t,className:g?"g":"",onclick:f});
const num=v=>Number(String(v).trim().replace(",","."));

/* ---------- login e verificação de admin ---------- */
$("#lg").onsubmit=async e=>{e.preventDefault();$("#le").textContent="";try{await signInWithEmailAndPassword(au,$("#em").value.trim(),$("#pw").value)}catch{$("#le").textContent="Acesso negado."}};
$("#so").onclick=()=>signOut(au);
async function eAdmin(u){
  await u.reload().catch(()=>{});
  const t=await u.getIdTokenResult(true);
  if(t.claims.admin===true)return true;
  if((u.email||"").toLowerCase()===ADMIN_EMAIL&&u.emailVerified)return true;
  const s=await getDoc(doc(db,"users",u.uid)).catch(()=>null);
  return !!(s&&s.exists()&&s.data().role==="admin");
}
onAuthStateChanged(au,async u=>{
  $("#app").hidden=true;$("#lg").hidden=false;if(!u)return;
  if(!await eAdmin(u)){await signOut(au);$("#le").textContent="Acesso negado.";return}
  $("#lg").hidden=true;$("#app").hidden=false;menu()});

const TABS={Obras:obras,"Capítulos":capitulos,MangaDex:mangadex,Tickets:tickets,"Usuários":usuarios,Home:home,"Revisão":revisao,"Denúncias":denuncias,Autores:autores};
function menu(){const n=$("#nv");n.replaceChildren();Object.keys(TABS).forEach((k,i)=>{const b=E("button",{textContent:k,className:"g"});b.onclick=()=>{n.querySelectorAll("button").forEach(x=>x.setAttribute("aria-selected",x===b));run(TABS[k])};n.append(b);if(!i)b.click()})}
async function run(f,...a){try{await f(...a)}catch(x){const p=$("#pn");p.append(E("p",{className:"er",textContent:"Erro: "+(x.code||x.message||x)}))}}

/* ---------- envio de imagem (ImageKit, via Worker assinador) ---------- */
async function up(folder,name,f){
  if(!/^image\//.test(f.type))throw new Error("só imagens");
  if(f.size>5*1048576)throw new Error("máximo 5 MB: "+f.name);
  const t=await au.currentUser.getIdToken();
  const a=await fetch(SIGNER_URL,{headers:{Authorization:"Bearer "+t},signal:AbortSignal.timeout(30000)});
  const k=await a.json().catch(()=>({}));
  if(!a.ok||!k.signature)throw new Error(k.error||"assinatura_"+a.status);
  const fd=new FormData();fd.append("file",f);fd.append("fileName",name);fd.append("folder","/"+folder);fd.append("useUniqueFileName","false");
  fd.append("publicKey",k.publicKey);fd.append("signature",k.signature);fd.append("expire",k.expire);fd.append("token",k.token);
  const r=await fetch("https://upload.imagekit.io/api/v1/files/upload",{method:"POST",body:fd,signal:AbortSignal.timeout(90000)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.url)throw new Error(j.message||"upload_"+r.status);
  return j.url;
}

/* ---------- OBRAS ---------- */
const GENEROS=["Fantasia","Ação","Aventura","Drama","Romance","Terror","Isekai"],STATUS=["Em lançamento","Completo","Hiato"];
async function listaObras(){const s=await getDocs(query(collection(db,"obras"),orderBy("updatedAt","desc"),limit(300)));return s.docs}
async function obras(){
  const p=P();p.append(btn("+ Nova obra",()=>run(formObra)));
  const L=await listaObras();if(!L.length)p.append(mu("Nenhuma obra ainda."));
  L.forEach(d=>{const o=d.data();
    p.append(E("div",{className:"it"},E("b",{textContent:o.title||"Sem título"}),mu((o.genre||"")+" · "+(o.status||"")+" · "+(o.chapters||0)+" cap."+(o.mdId?" · MangaDex":"")),
      E("div",{className:"row"},btn("Editar",()=>run(formObra,d.id,o),1),btn("Excluir",()=>run(excluirObra,d.id,o.title),1))))});
}
function opts(a,v){return a.map(x=>E("option",{value:x,textContent:x,selected:x===v}))}
async function formObra(id,o={}){
  const p=P(),st=E("span",{className:"er"}),t=E("input",{placeholder:"Título",value:o.title||"",maxLength:100}),
    g=E("select",{},opts(GENEROS,o.genre)),s=E("select",{},opts(STATUS,o.status)),
    sy=E("textarea",{rows:4,placeholder:"Sinopse",maxLength:600,value:o.synopsis||""}),cv=E("input",{type:"file",accept:"image/*"});
  p.append(E("b",{textContent:id?"Editar obra":"Nova obra"}),t,g,s,sy,mu("Capa (opcional, até 5 MB)"),cv,
    E("div",{className:"row"},btn("Salvar",async e=>{
      const b=e.target;st.textContent="";if(t.value.trim().length<2)return st.textContent="Digite o título.";
      b.disabled=true;try{
        const oid=id||doc(collection(db,"obras")).id,d={title:t.value.trim(),genre:g.value,status:s.value,synopsis:sy.value.trim(),updatedAt:serverTimestamp()};
        if(cv.files[0])d.cover=await up("capas",oid+"-"+Date.now(),cv.files[0]);
        if(!id){d.rating="—";d.chapters=0;d.chNums=[];d.createdAt=serverTimestamp()}
        await setDoc(doc(db,"obras",oid),d,{merge:true});obras()}
      catch(x){st.textContent="Não foi possível salvar: "+(x.code||x.message)}finally{b.disabled=false}}),btn("Cancelar",obras,1)),st);
}
async function excluirObra(id,t){
  if(!confirm("Excluir \""+t+"\" e todos os capítulos? Imagens no ImageKit não são apagadas."))return;
  const cs=await getDocs(collection(db,"obras",id,"capitulos"));
  for(let i=0;i<cs.docs.length;i+=400){const w=writeBatch(db);cs.docs.slice(i,i+400).forEach(x=>w.delete(x.ref));await w.commit()}
  await deleteDoc(doc(db,"obras",id));obras();
}

/* ---------- CAPÍTULOS ---------- */
async function capitulos(){
  const p=P(),L=await listaObras();if(!L.length){p.append(mu("Crie uma obra primeiro."));return}
  const sel=E("select",{},L.map(d=>E("option",{value:d.id,textContent:d.data().title||d.id}))),box=E("div",{style:"display:grid;gap:10px"});
  p.append(sel,box);
  const mostrar=()=>{const d=L.find(x=>x.id===sel.value),o=d.data(),nums=(Array.isArray(o.chNums)?o.chNums.slice():[]).sort((a,b)=>b-a);box.replaceChildren();
    const n=E("input",{placeholder:"Número do capítulo (ex.: 1, 1.5, 121)",inputMode:"decimal"}),f=E("input",{type:"file",accept:"image/*",multiple:true}),st=E("span",{className:"er"});
    box.append(E("b",{textContent:"Novo capítulo"}),n,mu("Páginas na ordem de leitura (até 5 MB cada)"),f,
      btn("Enviar capítulo",async e=>{const b=e.target;st.textContent="";const v=num(n.value);
        if(!isFinite(v)||v<0||!n.value.trim())return st.textContent="Digite o número do capítulo.";
        const fs=[...f.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));if(!fs.length)return st.textContent="Escolha pelo menos uma página.";
        b.disabled=true;try{const urls=[];
          for(let k=0;k<fs.length;k++){b.textContent="Enviando "+(k+1)+"/"+fs.length+"…";urls.push(await up("paginas/"+d.id+"/"+String(v).replace(".","_"),String(k).padStart(3,"0")+"-"+Date.now(),fs[k]))}
          await setDoc(doc(db,"obras",d.id,"capitulos",String(v)),{number:v,pages:urls,createdAt:serverTimestamp()});
          const all=[...new Set([...nums,v])].sort((a,b)=>a-b);
          await updateDoc(doc(db,"obras",d.id),{chNums:all,chapters:all.length,updatedAt:serverTimestamp()});capitulos()}
        catch(x){st.textContent="Não foi possível enviar: "+(x.code||x.message)}finally{b.disabled=false;b.textContent="Enviar capítulo"}}),st,
      E("b",{textContent:"Capítulos ("+nums.length+")"}));
    nums.slice(0,60).forEach(c=>box.append(E("div",{className:"it row"},E("b",{textContent:"Cap. "+c}),btn("Excluir",()=>run(async()=>{
      if(!confirm("Excluir o capítulo "+c+"?"))return;await deleteDoc(doc(db,"obras",d.id,"capitulos",String(c)));
      const all=nums.filter(x=>x!==c).sort((a,b)=>a-b);await updateDoc(doc(db,"obras",d.id),{chNums:all,chapters:all.length});capitulos()}),1))));
    if(nums.length>60)box.append(mu("Mostrando os 60 mais recentes."));
  };
  sel.onchange=mostrar;mostrar();
}

/* ---------- MANGADEX (importa para "obras": as páginas NÃO são copiadas, só o id e o crédito) ---------- */
const MD="https://api.mangadex.org",GEN={Fantasy:"Fantasia",Action:"Ação",Adventure:"Aventura",Drama:"Drama",Romance:"Romance",Horror:"Terror"},STA={ongoing:"Em lançamento",completed:"Completo",hiatus:"Hiato",cancelled:"Hiato"};
async function mdGet(path){for(const b of [MD,SIGNER_URL+"/md"]){try{const r=await fetch(b+path);if(r.ok)return await r.json()}catch(e){}}throw new Error("mangadex_indisponivel")}
const mdTit=a=>a.title.en||Object.values(a.title)[0]||"Sem título";
const mdCapa=m=>{const c=m.relationships.find(r=>r.type==="cover_art");return c&&c.attributes&&c.attributes.fileName?"https://uploads.mangadex.org/covers/"+m.id+"/"+c.attributes.fileName:""};
async function mangadex(){
  const p=P(),i=E("input",{placeholder:"Buscar obra no MangaDex",type:"search"}),l=E("select",{},opts(["pt-br","en"])),r=E("div",{style:"display:grid;gap:8px"}),st=mu(""),im=E("div",{style:"display:grid;gap:8px"});
  p.append(E("div",{className:"row"},i,l),st,r,E("b",{textContent:"Já importadas"}),im);
  const ja=async()=>{const s=await getDocs(query(collection(db,"obras"),where("mdId",">","")));im.replaceChildren();
    s.docs.forEach(d=>{const o=d.data();im.append(E("div",{className:"it"},E("b",{textContent:o.title||""}),mu((o.chapters||0)+" capítulos · "+(o.mdLang||"")),btn("Sincronizar capítulos",()=>run(()=>sync(d.id,o.mdId,o.mdLang||"pt-br",st).then(ja)),1)))});
    if(!s.docs.length)im.append(mu("Nada importado ainda."));return new Set(s.docs.map(d=>d.data().mdId))};
  let have=await ja();
  i.onkeydown=async e=>{if(e.key!=="Enter"||i.value.trim().length<2)return;r.replaceChildren();st.textContent="Buscando…";
    try{const q="/manga?title="+encodeURIComponent(i.value.trim())+"&limit=20&includes[]=cover_art&contentRating[]=safe&contentRating[]=suggestive&hasAvailableChapters=true&availableTranslatedLanguage[]="+l.value+"&order[relevance]=desc";
      const d=await mdGet(q);let n=0;have=await ja();
      d.data.forEach(m=>{const c=mdCapa(m);if(!c)return;n++;
        r.append(E("div",{className:"it row"},E("img",{src:c+".256.jpg",alt:""}),E("span",{style:"flex:1"},E("b",{textContent:mdTit(m.attributes)}),E("br"),mu(STA[m.attributes.status]||m.attributes.status||"")),
          have.has(m.id)?mu("Importada"):btn("Importar",async e=>{e.target.disabled=true;await run(async()=>{await importar(m,l.value,st);await mangadex()})},1)))});
      st.textContent=n?n+" obras com capa e capítulos neste idioma.":"Nenhuma obra com capa e capítulos para essa busca/idioma."}
    catch{st.textContent="Falha ao consultar o MangaDex. Tente de novo."}}}
async function importar(m,lang,st){
  const a=m.attributes,id=doc(collection(db,"obras")).id,g=(a.tags||[]).map(t=>GEN[t.attributes.name.en]).filter(Boolean),c=mdCapa(m);
  await setDoc(doc(db,"obras",id),{title:mdTit(a),genre:g[0]||"Fantasia",status:STA[a.status]||"Em lançamento",synopsis:(((a.description||{})["pt-br"]||(a.description||{}).en||"").split(/\n\s*---/)[0]).trim().slice(0,600),cover:c?c+".512.jpg":"",rating:"—",chapters:0,chNums:[],mdId:m.id,mdLang:lang,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
  await sync(id,m.id,lang,st);
}
async function sync(id,mdId,lang,st){
  const ref=doc(db,"obras",id),ex=new Set(((await getDoc(ref)).data()||{}).chNums||[]),mp=new Map();let off=0,total=1;
  while(off<total){st.textContent="Buscando capítulos… "+mp.size;
    const j=await mdGet("/manga/"+mdId+"/feed?translatedLanguage[]="+lang+"&order[chapter]=asc&limit=500&offset="+off+"&includeExternalUrl=0&includes[]=scanlation_group&contentRating[]=safe&contentRating[]=suggestive");
    total=j.total;off+=j.data.length;if(!j.data.length)break;
    for(const c of j.data){const a=c.attributes;if(!a.pages||a.externalUrl)continue;const n=a.chapter==null?0:Number(a.chapter);if(!isFinite(n))continue;
      const g=(c.relationships.find(r=>r.type==="scanlation_group")||{}).attributes,o=mp.get(n);
      if(!o||a.pages>o.pages)mp.set(n,{id:c.id,pages:a.pages,at:a.publishAt,g:g&&g.name?String(g.name).slice(0,80):""})}}
  const novos=[...mp.entries()].filter(([n])=>!ex.has(n));
  for(let i=0;i<novos.length;i+=400){st.textContent="Salvando capítulos "+Math.min(i+400,novos.length)+"/"+novos.length+"…";const b=writeBatch(db);
    novos.slice(i,i+400).forEach(([n,c])=>b.set(doc(db,"obras",id,"capitulos",String(n)),{number:n,md:c.id,mdPages:c.pages,grupo:c.g,createdAt:new Date(c.at)},{merge:true}));await b.commit()}
  const nums=[...new Set([...ex,...mp.keys()])].sort((a,b)=>a-b),ult=[...mp.values()].map(c=>+new Date(c.at)).sort((a,b)=>b-a)[0];
  await updateDoc(ref,{chNums:nums,chapters:nums.length,mdLang:lang,updatedAt:ult?new Date(ult):serverTimestamp()});
  st.textContent=mp.size?"Pronto: "+novos.length+" capítulos novos.":"Nenhum capítulo disponível neste idioma.";
}

/* ---------- TICKETS ---------- */
async function tickets(){
  const p=P(),s=await getDocs(query(collection(db,"tickets"),orderBy("createdAt","desc"),limit(50)));
  if(s.empty)p.append(mu("Nenhum ticket."));
  s.forEach(d=>{const x=d.data(),ab=x.status!=="resolvido";
    p.append(E("div",{className:"it"},E("b",{textContent:(ab?"● ":"✓ ")+(x.subject||"")}),mu((x.name||"")+" · "+(x.email||"")),E("span",{textContent:x.message||""}),
      E("div",{className:"row"},ab?btn("Marcar como resolvido",()=>run(async()=>{await updateDoc(d.ref,{status:"resolvido"});tickets()})):mu("Resolvido"),btn("Excluir",()=>run(async()=>{await deleteDoc(d.ref);tickets()}),1))))});
}

/* ---------- USUÁRIOS ---------- */
async function usuarios(){
  const p=P(),s=await getDocs(query(collection(db,"users"),limit(200)));
  p.append(mu(s.size+" usuários (mostrando até 200). O dono do site é admin automaticamente."));
  s.forEach(d=>{const x=d.data(),a=x.role==="admin",eu=d.id===au.currentUser.uid;
    p.append(E("div",{className:"it row"},E("span",{style:"flex:1"},E("b",{textContent:x.name||"Sem nome"}),E("br"),mu((x.email||"")+" · "+(a?"Admin":"Leitor"))),
      btn(a?"Remover admin":"Tornar admin",()=>run(async()=>{if(a&&eu&&!confirm("Você vai remover seu próprio acesso. Continuar?"))return;
        await updateDoc(d.ref,{role:a?"user":"admin"});usuarios()}),1)))});
}

/* ---------- HOME: banners, trilhos, avisos do chat ---------- */
async function home(){
  const p=P(),[b,t,ob]=await Promise.all([getDocs(query(collection(db,"banners"),orderBy("ordem"))),getDocs(query(collection(db,"trilhos"),orderBy("ordem"))),listaObras()]);
  const prox=d=>d.docs.reduce((a,x)=>Math.max(a,x.data().ordem||0),0)+1,nome=id=>{const d=ob.find(x=>x.id===id);return d?d.data().title:"sem link"};
  const mover=(c,L,i,s)=>run(async()=>{const j=i+s;if(j<0||j>=L.length)return;const w=writeBatch(db);w.update(doc(db,c,L[i].id),{ordem:L[j].data().ordem});w.update(doc(db,c,L[j].id),{ordem:L[i].data().ordem});await w.commit();home()});
  const linha=(c,L,i,txt,ex)=>E("div",{className:"it row"},E("b",{textContent:txt,style:"flex:1"}),btn("↑",()=>mover(c,L,i,-1),1),btn("↓",()=>mover(c,L,i,1),1),ex||"",btn("Excluir",()=>run(async()=>{if(confirm("Excluir?")){await deleteDoc(L[i].ref);home()}}),1));
  p.append(E("h3",{textContent:"Banners do carrossel (máx. 7)"}));
  b.docs.forEach((d,i)=>p.append(linha("banners",b.docs,i,"Banner · "+nome(d.data().obraId)+(d.data().usaCapa?" · capa da obra":" · imagem"))));
  const so=E("select",{},[E("option",{value:"",textContent:"Nenhuma obra"}),...ob.map(d=>E("option",{value:d.id,textContent:d.data().title}))]),bi=E("input",{type:"file",accept:"image/*"}),e1=E("span",{className:"er"});
  p.append(E("div",{className:"it"},so,mu("Imagem do banner (opcional, proporção 2:1, ex.: 1600×800). Sem imagem, usa a capa da obra."),bi,
    btn("Adicionar banner",async e=>{e1.textContent="";if(b.size>=7)return e1.textContent="Máximo de 7 banners.";const f=bi.files[0];if(!f&&!so.value)return e1.textContent="Escolha uma obra ou uma imagem.";
      e.target.disabled=true;try{const img=f?await up("banners","b-"+Date.now(),f):"";await addDoc(collection(db,"banners"),{img,obraId:so.value,usaCapa:!f,ordem:prox(b)});home()}catch(x){e1.textContent="Erro: "+(x.code||x.message);e.target.disabled=false}}),e1));
  p.append(E("h3",{textContent:"Trilhos da home"}));
  const TIPOS={obras:"Obras que eu escolher",populares:"Obras populares da semana",lidas_dia:"Obras mais lidas do dia",favs_semana:"Mais favoritos da semana",leitores_dia:"Ranking de leitores do dia"};
  let edit=null;const nm=E("input",{placeholder:"Nome do trilho (ex.: Em alta hoje)",maxLength:60}),tp=E("select",{},Object.entries(TIPOS).map(([v,x])=>E("option",{value:v,textContent:x}))),
    cks=ob.map(d=>({id:d.id,c:E("input",{type:"checkbox",value:d.id})})),lst=E("div",{style:"max-height:200px;overflow:auto;display:grid;gap:4px"},cks.map(x=>E("label",{className:"row"},x.c,E("span",{textContent:ob.find(d=>d.id===x.id).data().title})))),e2=E("span",{className:"er"}),ts=E("button",{textContent:"Criar trilho"});
  const vis=()=>{lst.style.display=tp.value==="obras"?"":"none"};tp.onchange=vis;vis();
  t.docs.forEach((d,i)=>{const v=d.data();p.append(linha("trilhos",t.docs,i,v.nome+" · "+(TIPOS[v.tipo]||""),btn("Editar",()=>{edit=d.id;nm.value=v.nome;tp.value=TIPOS[v.tipo]?v.tipo:"obras";cks.forEach(x=>x.c.checked=(v.obras||[]).includes(x.id));vis();ts.textContent="Salvar alterações";nm.scrollIntoView({behavior:"smooth",block:"center"})},1)))});
  ts.onclick=async()=>{e2.textContent="";const n=nm.value.trim(),sel=cks.filter(x=>x.c.checked).map(x=>x.id);if(n.length<2)return e2.textContent="Dê um nome ao trilho.";if(tp.value==="obras"&&!sel.length)return e2.textContent="Marque pelo menos uma obra.";
    const d={nome:n,tipo:tp.value,obras:tp.value==="obras"?sel:[]};try{if(edit)await setDoc(doc(db,"trilhos",edit),d,{merge:true});else await addDoc(collection(db,"trilhos"),{...d,ordem:prox(t)});home()}catch(x){e2.textContent="Erro: "+(x.code||x.message)}};
  p.append(E("div",{className:"it"},nm,tp,lst,ts,e2));
  p.append(E("h3",{textContent:"Chat da comunidade"}));
  const av=E("textarea",{rows:3,maxLength:500,placeholder:"Escreva o aviso fixado…"}),e3=E("span",{className:"er"});
  p.append(E("div",{className:"it"},av,btn("Enviar aviso",()=>run(async()=>{e3.textContent="";const x=av.value.trim();if(x.length<2)return e3.textContent="Escreva o aviso.";const u=au.currentUser;
      await addDoc(collection(db,"chat"),{uid:u.uid,nome:(u.displayName||"Administração").slice(0,40),foto:"",texto:x.slice(0,500),tipo:"aviso",criado:serverTimestamp()});av.value="";e3.textContent="Aviso enviado e fixado."})),
    btn("Apagar todas as mensagens do chat",()=>run(async()=>{if(!confirm("Apagar TODAS as mensagens e avisos? Não dá para desfazer."))return;let n=0;
      for(let r=0;r<400;r++){const q=await getDocs(query(collection(db,"chat"),limit(50)));if(!q.docs.length)break;await Promise.all(q.docs.map(d=>deleteDoc(d.ref)));n+=q.docs.length;e3.textContent="Apagando… "+n}e3.textContent="Chat limpo ("+n+" mensagens)."}),1),e3));
}

/* ---------- REVISÃO de envios de autores (aprovar e publicar) ---------- */
async function revisao(){
  const p=P(),s=await getDocs(query(collection(db,"submissoes"),where("status","==","pendente"),limit(50)));
  if(s.empty)p.append(mu("Nada pendente."));
  s.forEach(d0=>{const d=d0.data(),st=mu("");
    p.append(E("div",{className:"it"},E("b",{textContent:d.titulo}),mu("Autor "+d.uid+" · "+d.paginas+" páginas · direitos: "+(d.origem==="a"?"autor/titular":"autorização escrita")),
      mu("Os arquivos ficam em Storage > pendentes/"+d.uid+"/"+d0.id+". Confira antes de aprovar."),
      E("div",{className:"row"},btn("Aprovar e publicar",()=>run(async()=>{st.textContent="Publicando…";
        const lista=await listAll(sref(getStorage(app),"pendentes/"+d.uid+"/"+d0.id)),it=lista.items.slice().sort((a,b)=>a.name.localeCompare(b.name));
        const capa=it.find(x=>x.name.startsWith("capa.")),pgs=it.filter(x=>x!==capa);if(!pgs.length)throw new Error("sem páginas no Storage");
        const urls=await Promise.all(pgs.map(getDownloadURL)),oid=doc(collection(db,"obras")).id;
        await setDoc(doc(db,"obras",oid),{title:d.titulo,genre:"Fantasia",status:"Em lançamento",synopsis:"",cover:capa?await getDownloadURL(capa):"",rating:"—",chapters:1,chNums:[1],autorUid:d.uid,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
        await setDoc(doc(db,"obras",oid,"capitulos","1"),{number:1,pages:urls,createdAt:serverTimestamp()});
        await updateDoc(d0.ref,{status:"aprovada",obraId:oid});revisao()})),
        btn("Recusar",()=>run(async()=>{await updateDoc(d0.ref,{status:"recusada"});revisao()}),1)),st))});
}

/* ---------- DENÚNCIAS ---------- */
async function denuncias(){
  const p=P(),s=await getDocs(query(collection(db,"denuncias"),where("status","==","aberta"),limit(50)));
  const docs=s.docs.slice().sort((a,b)=>(b.data().prioridade?1:0)-(a.data().prioridade?1:0));
  if(!docs.length)p.append(mu("Nada pendente."));
  docs.forEach(x=>{const id=x.id,d=x.data(),r=x.ref,m=String(d.alvo||"").match(/[0-9a-f]{8}-[0-9a-f-]{27}|(?:obra|leitor)=([\w-]{3,60})/i),alvo=m&&(m[1]||m[0]);
    p.append(E("div",{className:"it"},E("b",{textContent:(d.prioridade?"⚠ ":"")+d.motivo+" — "+d.alvo}),mu(d.email),E("span",{textContent:d.detalhes}),
      E("div",{className:"row"},
        alvo?btn("Ocultar agora",()=>run(async()=>{await setDoc(doc(db,"ocultas",alvo),{por:"denuncia",denunciaId:id,em:serverTimestamp()});await updateDoc(r,{status:"em_analise"});denuncias()})):mu("(sem ID reconhecido: ocultar manualmente)"),
        btn("Procedente: manter oculta",()=>run(async()=>{await updateDoc(r,{status:"procedente"});denuncias()}),1),
        btn("Improcedente: restaurar",()=>run(async()=>{if(alvo)await deleteDoc(doc(db,"ocultas",alvo));await updateDoc(r,{status:"improcedente"});denuncias()}),1))))});
}

/* ---------- AUTORES (precisa das Cloud Functions publicadas) ---------- */
async function autores(){
  const p=P(),s=await getDocs(query(collection(db,"autores"),where("status","==","pendente"),limit(50)));
  if(s.empty)p.append(mu("Nada pendente."));
  s.forEach(d=>{const x=d.data();
    p.append(E("div",{className:"it"},E("b",{textContent:x.nome||d.id}),mu("UID "+d.id+" · termo "+x.termo),
      E("div",{className:"row"},btn("Aprovar autor",()=>run(async()=>{await fx("definirPapel")({uid:d.id,autor:true});autores()})),btn("Recusar",()=>run(async()=>{await fx("definirPapel")({uid:d.id,autor:false});autores()}),1))))});
}
