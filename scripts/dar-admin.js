/* Uso (no seu PC, com a chave de serviço): GOOGLE_APPLICATION_CREDENTIALS=chave.json node scripts/dar-admin.js email@dominio.com
   Nunca coloque a chave de serviço no site nem no repositório. */
const a=require("../functions/node_modules/firebase-admin");a.initializeApp();
(async()=>{const u=await a.auth().getUserByEmail(process.argv[2]);
await a.auth().setCustomUserClaims(u.uid,{...(u.customClaims||{}),admin:true});console.log("admin ok:",u.uid,"(faça logout/login)")})();
