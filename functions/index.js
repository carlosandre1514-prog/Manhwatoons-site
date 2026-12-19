const {onCall,HttpsError}=require("firebase-functions/v2/https");
const admin=require("firebase-admin");admin.initializeApp();
const db=admin.firestore(),TS=admin.firestore.FieldValue.serverTimestamp,R="southamerica-east1";
/* App Check só é exigido se ENFORCE_APPCHECK=true em functions/.env (e o site precisa ter a chave em js/config.js) */
const O={region:R,enforceAppCheck:process.env.ENFORCE_APPCHECK==="true"};
const dono=t=>!!t&&(t.email||"").toLowerCase()===(process.env.OWNER_EMAIL||"").toLowerCase()&&t.email_verified===true;
const ip=r=>(r.rawRequest.headers["x-forwarded-for"]||"").split(",")[0].trim()||r.rawRequest.ip||"";
const bad=m=>new HttpsError("invalid-argument",m);
const s=(v,n)=>String(v||"").slice(0,n);
/* grava o aceite com data/hora do SERVIDOR, IP e versão do termo (o cliente não consegue forjar) */
exports.registrarAceite=onCall(O,async r=>{
  if(!r.auth)throw new HttpsError("unauthenticated","login");
  const {tipo,termo,ref,nome}=r.data||{};
  if(!["autor","envio"].includes(tipo)||!/^[\w.-]{3,40}$/.test(termo||""))throw bad("dados");
  await db.collection("aceites").add({uid:r.auth.uid,tipo,termo,ref:s(ref,40)||null,ip:ip(r),ua:s(r.rawRequest.headers["user-agent"],200),em:TS()});
  if(tipo==="autor")await db.doc("autores/"+r.auth.uid).set({nome:s(nome,60),status:"pendente",termo,pedidoEm:TS()},{merge:true});
  return {ok:true};
});
/* denúncia pública: cria o ticket para o ADM revisar. NÃO oculta sozinha: uma denúncia sem
   verificação nenhuma não pode derrubar conteúdo sozinha, ou vira arma contra qualquer obra.
   O ADM vê as denúncias de direitos autorais primeiro e oculta com 1 clique no painel (rápido,
   mas com uma pessoa olhando antes). Limite por IP é só uma primeira barreira (X-Forwarded-For
   pode ser forjado por quem chama a função direto); o limite por alvo é o que realmente impede
   que um mesmo título seja inundado de denúncias para forçar prioridade/ocultação. */
exports.denunciar=onCall(O,async r=>{
  const d=r.data||{};if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email||"")||s(d.detalhes,2000).length<10)throw bad("dados");
  const alvo=s(d.alvo,300),meu=ip(r),h1=new Date(Date.now()-3600e3),h24=new Date(Date.now()-86400e3);
  const [porIp,porAlvo]=await Promise.all([
    db.collection("denuncias").where("ip","==",meu).where("criado",">",h1).count().get(),
    db.collection("denuncias").where("alvo","==",alvo).where("criado",">",h24).count().get()]);
  if(porIp.data().count>=5)throw new HttpsError("resource-exhausted","limite_ip");
  if(porAlvo.data().count>=10)throw new HttpsError("resource-exhausted","limite_alvo");
  const motivo=["autoral","ilegal","dados","outro"].includes(d.motivo)?d.motivo:"outro";
  await db.collection("denuncias").add({alvo,motivo,email:s(d.email,254),detalhes:s(d.detalhes,2000),ip:meu,status:"aberta",prioridade:motivo==="autoral"||motivo==="ilegal",criado:TS()});
  return {ok:true};
});
/* só admin define quem é autor (claims ficam no token e são checadas pelas regras) */
exports.definirPapel=onCall(O,async r=>{
  if(!r.auth)throw new HttpsError("permission-denied","negado");
  if(!(r.auth.token.admin===true||dono(r.auth.token))){
    const u=await db.doc("users/"+r.auth.uid).get();
    if(!u.exists||u.get("role")!=="admin")throw new HttpsError("permission-denied","negado");
  }
  const {uid,autor}=r.data||{};if(!/^[\w-]{10,40}$/.test(uid||""))throw bad("uid");
  const u=await admin.auth().getUser(uid);
  await admin.auth().setCustomUserClaims(uid,{...(u.customClaims||{}),autor:autor===true});
  await db.doc("autores/"+uid).set({status:autor===true?"aprovado":"recusado",revisadoEm:TS()},{merge:true});
  return {ok:true};
});
