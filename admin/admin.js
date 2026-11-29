/* App ADM separado. O código pode ser público: o que protege é o servidor (claim admin + regras + App Check).
   O painel só é montado depois que o token do servidor confirma admin; senão a sessão é encerrada. */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,query,where,limit,getDocs,doc,updateDoc,setDoc,deleteDoc,writeBatch,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {getFunctions,httpsCallable} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import cfg from "./config.js";
const app=initializeApp(cfg),au=getAuth(app),db=getFirestore(app),fx=n=>httpsCallable(getFunctions(app,"southamerica-east1"),n);
const $=s=>document.querySelector(s);
const E=(t,p={},...k)=>{const e=document.createElement(t);Object.assign(e,p);k.flat().forEach(c=>e.append(c));return e};/* só textContent: nunca innerHTML */
$("#lg").onsubmit=async e=>{e.preventDefault();$("#le").textContent="";try{await signInWithEmailAndPassword(au,$("#em").value,$("#pw").value)}catch{$("#le").textContent="Acesso negado."}};
$("#so").onclick=()=>signOut(au);
onAuthStateChanged(au,async u=>{
  $("#app").hidden=true;$("#lg").hidden=false;if(!u)return;
  const t=await u.getIdTokenResult(true);
  if(t.claims.admin!==true){await signOut(au);$("#le").textContent="Acesso negado.";return}
  $("#lg").hidden=true;$("#app").hidden=false;menu()});
const TABS={Revisão:revisao,Denúncias:denuncias,Autores:autores,MangaDex:mangadex};
function menu(){const n=$("#nv");n.replaceChildren();Object.keys(TABS).forEach((k,i)=>{const b=E("button",{textContent:k,className:"g"});b.onclick=()=>{n.querySelectorAll("button").forEach(x=>x.setAttribute("aria-selected",x===b));TABS[k]()};n.append(b);if(!i)b.click()})}
const P=()=>{const p=$("#pn");p.replaceChildren();return p};
async function lista(col,campo,val,render){const p=P();const s=await getDocs(query(collection(db,col),where(campo,"==",val),limit(50)));
  if(s.empty)p.append(E("p",{className:"mu",textContent:"Nada pendente."}));s.forEach(d=>p.append(render(d.id,d.data(),d.ref)));}
function revisao(){lista("submissoes","status","pendente",(id,d,r)=>E("div",{className:"it"},E("b",{textContent:d.titulo}),
  E("span",{className:"mu",textContent:"Autor "+d.uid+" · "+d.paginas+" páginas · direitos: "+(d.origem==="a"?"autor/titular":"autorização escrita")}),
  E("span",{className:"mu",textContent:"Confira capa e páginas no Storage (pendentes/"+d.uid+"/"+id+") antes de aprovar."}),
  E("div",{className:"row"},E("button",{textContent:"Aprovar",onclick:async()=>{await updateDoc(r,{status:"aprovada"});revisao()}}),E("button",{className:"g",textContent:"Recusar",onclick:async()=>{await updateDoc(r,{status:"recusada"});revisao()}}))))}
async function denuncias(){const p=P();const s=await getDocs(query(collection(db,"denuncias"),where("status","==","aberta"),limit(50)));
  const docs=s.docs.slice().sort((a,b)=>(b.data().prioridade?1:0)-(a.data().prioridade?1:0));
  if(!docs.length)p.append(E("p",{className:"mu",textContent:"Nada pendente."}));
  docs.forEach(x=>{const id=x.id,d=x.data(),r=x.ref,m=d.alvo.match(/[0-9a-f]{8}-[0-9a-f-]{27}|obra=([\w-]{3,60})/i);
    p.append(E("div",{className:"it"},E("b",{textContent:(d.prioridade?"⚠ ":"")+d.motivo+" — "+d.alvo}),E("span",{className:"mu",textContent:d.email+": "+d.detalhes}),
      E("div",{className:"row"},
        m?E("button",{textContent:"Ocultar agora",onclick:async()=>{await setDoc(doc(db,"ocultas",m[1]||m[0]),{por:"denuncia",denunciaId:id,em:serverTimestamp()});await updateDoc(r,{status:"em_analise"});denuncias()}}):E("span",{className:"mu",textContent:"(sem ID reconhecido no alvo; ocultar manualmente)"}),
        E("button",{textContent:"Procedente: manter oculta",onclick:async()=>{await updateDoc(r,{status:"procedente"});denuncias()}}),
        E("button",{className:"g",textContent:"Improcedente: restaurar",onclick:async()=>{if(m)await deleteDoc(doc(db,"ocultas",m[1]||m[0]));await updateDoc(r,{status:"improcedente"});denuncias()}}))))})}
function autores(){lista("autores","status","pendente",(id,d)=>E("div",{className:"it"},E("b",{textContent:d.nome||id}),E("span",{className:"mu",textContent:"UID "+id+" · termo "+d.termo}),
  E("div",{className:"row"},E("button",{textContent:"Aprovar autor",onclick:async()=>{await fx("definirPapel")({uid:id,autor:true});autores()}}),E("button",{className:"g",textContent:"Recusar",onclick:async()=>{await fx("definirPapel")({uid:id,autor:false});autores()}}))))}
/* ---------- MangaDex: busca só obras COM capa e COM capítulos legíveis; ao clicar, lista todos os capítulos ---------- */
const MD="https://api.mangadex.org",IDIOMAS=["pt-br","en"];
const qs=(o)=>{const u=new URLSearchParams();for(const[k,v]of Object.entries(o))(Array.isArray(v)?v:[v]).forEach(x=>u.append(Array.isArray(v)?k+"[]":k,x));return u};
const j=async(path,o)=>{const r=await fetch(MD+path+"?"+qs(o));if(!r.ok)throw new Error(r.status);return r.json()};
const capa=m=>{const c=m.relationships.find(r=>r.type==="cover_art");return c&&c.attributes&&c.attributes.fileName?"https://uploads.mangadex.org/covers/"+m.id+"/"+c.attributes.fileName+".256.jpg":null};
function mangadex(){const p=P();const i=E("input",{placeholder:"Buscar obra no MangaDex",type:"search"}),l=E("select",{},IDIOMAS.map(x=>E("option",{value:x,textContent:x}))),r=E("div",{style:"display:grid;gap:8px"}),st=E("span",{className:"mu"});
  p.append(E("div",{className:"row"},i,l),st,r);
  i.onkeydown=async e=>{if(e.key!=="Enter"||i.value.trim().length<2)return;r.replaceChildren();st.textContent="Buscando…";
    try{const d=await j("/manga",{title:i.value.trim(),limit:30,"includes":["cover_art","author"],contentRating:["safe","suggestive"],hasAvailableChapters:"true",availableTranslatedLanguage:[l.value],"order[relevance]":"desc"});
      let n=0;d.data.forEach(m=>{const c=capa(m);if(!c)return;n++;const t=m.attributes.title.en||Object.values(m.attributes.title)[0]||"Sem título";
        r.append(E("button",{className:"it g",style:"text-align:left;display:flex;gap:10px;align-items:center",onclick:()=>caps(m,t,c,l.value)},E("img",{src:c,alt:""}),E("span",{},E("b",{textContent:t}),E("br"),E("span",{className:"mu",textContent:"Toque para ver os capítulos"}))))});
      st.textContent=n?n+" obras com capa e capítulos neste idioma.":"Nenhuma obra com capa e capítulos para essa busca/idioma."}catch{st.textContent="Falha ao consultar o MangaDex. Tente de novo."}}}
async function todosCaps(id,lang){let off=0,tot=1,out=[];while(off<tot&&off<5000){const d=await j("/manga/"+id+"/feed",{limit:100,offset:off,translatedLanguage:[lang],"order[chapter]":"asc",includes:["scanlation_group"],contentRating:["safe","suggestive"]});tot=d.total;off+=100;out=out.concat(d.data)}
  /* capítulo sem páginas ou só com link externo (editora oficial) não dá para ler aqui: fica de fora */
  const seen=new Set();return out.filter(c=>c.attributes.pages>0&&!c.attributes.externalUrl).filter(c=>{const k=c.attributes.chapter;if(seen.has(k))return false;seen.add(k);return true})}
async function caps(m,t,c,lang){const p=P(),st=E("span",{className:"mu",textContent:"Carregando capítulos…"});
  p.append(E("button",{className:"g",textContent:"← Voltar",onclick:mangadex}),E("div",{className:"row"},E("img",{src:c,alt:""}),E("b",{textContent:t})),st);
  try{const cs=await todosCaps(m.id,lang);st.textContent=cs.length?cs.length+" capítulos legíveis em "+lang+".":"Esta obra não tem capítulos legíveis neste idioma. Não dá para importar.";if(!cs.length)return;
    const ul=E("div",{style:"display:grid;gap:4px;max-height:50vh;overflow:auto"});
    cs.forEach(x=>{const g=(x.relationships.find(r=>r.type==="scanlation_group")||{}).attributes;ul.append(E("div",{className:"mu",textContent:"Cap. "+(x.attributes.chapter||"—")+(x.attributes.title?" · "+x.attributes.title:"")+" · "+x.attributes.pages+" págs · grupo: "+(g?g.name:"sem grupo")}))});
    const b=E("button",{textContent:"Importar obra com "+cs.length+" capítulos"});b.onclick=async()=>{b.disabled=true;
      await setDoc(doc(db,"obras_md",m.id),{titulo:t,mdId:m.id,capa:c,idioma:lang,total:cs.length,fonte:"MangaDex",importadoEm:serverTimestamp()});
      for(let i=0;i<cs.length;i+=400){const w=writeBatch(db);cs.slice(i,i+400).forEach(x=>{const g=(x.relationships.find(r=>r.type==="scanlation_group")||{}).attributes;
        w.set(doc(db,"obras_md",m.id,"caps",x.id),{num:x.attributes.chapter||"",titulo:x.attributes.title||"",paginas:x.attributes.pages,grupo:g?g.name:"",grupoUrl:g&&g.website?g.website:""})});await w.commit()}
      st.textContent="Importado. O leitor deve exibir o crédito ao MangaDex e ao grupo em cada capítulo."};
    p.append(b,ul)}catch{st.textContent="Falha ao carregar os capítulos."}}
