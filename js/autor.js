/* Cadastro de autor, envio de obra e denúncia. Usa o app Firebase já iniciado em js/firebase.js
   (use a MESMA versão do SDK que o firebase.js importa; troque o número abaixo se for diferente). */
import {getApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,createUserWithEmailAndPassword,sendEmailVerification,updateProfile} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFunctions,httpsCallable} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import {getFirestore,collection,doc,setDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {getStorage,ref,uploadBytes} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";
const TERMO="autor-2026-11-28",REGIAO="southamerica-east1",MAXB=5*1048576;
const q=s=>document.querySelector(s),EM=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const app=()=>getApp(),fn=n=>httpsCallable(getFunctions(app(),REGIAO),n);
const msg=(id,t)=>{q(id).textContent=t};
/* aceite só depois de rolar o termo até o fim */
const T=q("#termo");if(T){const c=()=>{if(T.scrollTop+T.clientHeight>=T.scrollHeight-4){q("#at").disabled=false;q("#th").textContent="Termo lido. Você já pode aceitar."}};T.addEventListener("scroll",c);c()}
q("#fa")?.addEventListener("submit",async e=>{e.preventDefault();if(q("#ahp").value)return;
["#ane","#aee","#ape","#afe"].forEach(i=>msg(i,""));
const n=q("#an").value.trim(),m=q("#ae").value.trim(),p=q("#ap").value;
if(n.length<3)return msg("#ane","Informe seu nome artístico (mínimo 3 letras).");
if(!EM.test(m))return msg("#aee","Informe um e-mail válido.");
if(p.length<10)return msg("#ape","A senha precisa ter pelo menos 10 caracteres.");
if(!q("#a18").checked)return msg("#afe","É preciso ter 18 anos ou mais para publicar.");
if(q("#at").disabled||!q("#at").checked)return msg("#afe","Leia o termo até o fim e marque o aceite.");
const b=e.submitter;b.disabled=true;
try{const u=(await createUserWithEmailAndPassword(getAuth(app()),m,p)).user;
await updateProfile(u,{displayName:n});await sendEmailVerification(u);
await fn("registrarAceite")({tipo:"autor",termo:TERMO,nome:n});/* IP e hora são gravados no servidor */
q("#aok").hidden=false;q("#aok").textContent="Conta criada. Confirme seu e-mail. Depois disso, a equipe analisa seu cadastro antes de liberar o envio de obras."}
catch(x){msg("#afe","Não foi possível criar a conta. Confira os dados ou tente outro e-mail.")}
finally{b.disabled=false}});
/* envio de obra (só autores aprovados; as regras do servidor conferem tudo de novo) */
async function tipoOk(f){if(f.size>MAXB)return false;const a=new Uint8Array(await f.slice(0,12).arrayBuffer()),s=String.fromCharCode(...a);
return(a[0]==255&&a[1]==216&&a[2]==255)||s.slice(1,4)=="PNG"||(s.slice(0,4)=="RIFF"&&s.slice(8,12)=="WEBP")}
q("#fe")?.addEventListener("submit",async e=>{e.preventDefault();msg("#eer","");q("#eok").hidden=true;
const t=q("#et").value.trim(),c=q("#ec").files[0],ps=[...q("#ep").files].slice(0,20);
if(t.length<2)return msg("#eer","Informe o título.");if(!c||!ps.length)return msg("#eer","Envie a capa e ao menos uma página.");
if(!q("#eo").value)return msg("#eer","Diga de onde vêm os direitos da obra.");
if(!q("#ed").checked)return msg("#eer","Sem a declaração de responsabilidade, não dá para enviar.");
for(const f of [c,...ps])if(!await tipoOk(f))return msg("#eer","Arquivo inválido ou maior que 5 MB: "+f.name.slice(0,40));
const b=e.submitter;b.disabled=true;
try{const au=getAuth(app()),uid=au.currentUser?.uid;if(!uid)throw 0;
const d=doc(collection(getFirestore(app()),"submissoes")),st=getStorage(app()),base="pendentes/"+uid+"/"+d.id+"/";
const ext=f=>f.type==="image/png"?"png":f.type==="image/webp"?"webp":"jpg";
await uploadBytes(ref(st,base+"capa."+ext(c)),c,{contentType:c.type});
for(let i=0;i<ps.length;i++)await uploadBytes(ref(st,base+String(i+1).padStart(3,"0")+"."+ext(ps[i])),ps[i],{contentType:ps[i].type});
await setDoc(d,{uid,titulo:t,origem:q("#eo").value,declaracao:true,termo:TERMO,paginas:ps.length,status:"pendente",criado:serverTimestamp()});
await fn("registrarAceite")({tipo:"envio",termo:TERMO,ref:d.id});
q("#eok").hidden=false;q("#eok").textContent="Obra recebida e em revisão. Registramos sua declaração com data, hora e versão do termo."}
catch(x){msg("#eer","Não foi possível enviar. Seu cadastro de autor precisa estar aprovado.")}
finally{b.disabled=false}});
/* denúncia / pedido de remoção (qualquer pessoa) */
q("#fd")?.addEventListener("submit",async e=>{e.preventDefault();if(q("#dhp").value)return;msg("#der","");
const l=q("#dl").value.trim(),m=q("#dem").value.trim(),d=q("#dd").value.trim();
if(l.length<3)return msg("#der","Informe o link ou o título da obra.");if(!EM.test(m))return msg("#der","Informe um e-mail válido.");
if(d.length<10)return msg("#der","Explique o motivo com um pouco mais de detalhe.");if(!q("#dv").checked)return msg("#der","Confirme que as informações são verdadeiras.");
const b=e.submitter;b.disabled=true;
try{await fn("denunciar")({alvo:l,motivo:q("#dm").value,email:m,detalhes:d});q("#dok").hidden=false;q("#dok").textContent="Denúncia recebida. A obra será ocultada enquanto analisamos e você receberá resposta por e-mail."}
catch(x){msg("#der","Não foi possível enviar agora. Tente de novo em alguns minutos.")}
finally{b.disabled=false}});
