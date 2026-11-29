# Manhwa Toons – o que mudou
Deploy: `firebase deploy` (hosting, rules, functions). Antes: 1) cole o firebaseConfig em admin/config.js; 2) ative App Check (reCAPTCHA Enterprise) e confira a versão do SDK em js/autor.js e admin/admin.js (igual à de js/firebase.js);
3) dê admin a você: `GOOGLE_APPLICATION_CREDENTIALS=chave.json node scripts/dar-admin.js seu@email.com`; 4) Authentication > Configurações: política de senha (mínimo 10), proteção contra enumeração de e-mail, domínios autorizados;
5) junte firestore.rules / storage.rules com as regras que você já tinha (as novas coleções estão prontas; o resto fica negado por padrão).
Painel ADM: /admin/ (removido do site principal). Termos e política: revise com profissional antes de publicar.
