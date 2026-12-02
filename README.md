# Manhwa Toons

Site de leitura de manhwas e webtoons (HTML, CSS e JavaScript puro) com Firebase, ImageKit (imagens) e um Worker da Cloudflare (assina os envios).

## Estrutura

| Pasta/arquivo | Para que serve |
|---|---|
| `index.html`, `css/`, `js/` | Site dos leitores (home, obra, leitor, biblioteca, chat, jornada, perfil) |
| `js/config.js` | Configurações públicas: Worker, e-mail do dono, bucket do Storage, chave do App Check |
| `admin/` | **Painel ADM** (obras, capítulos, MangaDex, tickets, usuários, home, revisão, denúncias, autores). Endereço: `seusite/admin/` |
| `signer/worker.js` | Código do Worker (Cloudflare). Não é publicado no site; é colado no painel da Cloudflare |
| `functions/` | Cloud Functions (cadastro de autor, denúncia, papel de autor). Opcional, exige plano Blaze |
| `firestore.rules`, `storage.rules` | Regras de segurança. **Sempre publique o arquivo inteiro** |
| `sw.js` | Service worker (site continua abrindo sem internet quando já foi visitado) |

## Como o acesso de administrador funciona

É admin quem: (1) usa o e-mail do dono (`js/config.js` e `firestore.rules`) **com e-mail confirmado**, ou (2) tem `role = admin` no documento dele em `users`, ou (3) tem o claim `admin` (opcional, `scripts/dar-admin.js`). O próprio usuário **não consegue** mudar o próprio `role`: as regras bloqueiam.
Para promover alguém: painel ADM > Usuários > "Tornar admin".

## Configuração (uma vez só)

1. **Firebase > Authentication:** ative E-mail/senha. Em Configurações, política de senha com mínimo de 10 e domínios autorizados (o domínio do site, ex.: `seuusuario.github.io`).
2. **Firestore:** crie o banco e cole `firestore.rules` inteiro em Regras > Publicar. Os índices de `firestore.indexes.json` só são necessários com as Functions.
3. **ImageKit + Cloudflare:** crie o Worker com `signer/worker.js` e as variáveis `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY` (Secret), `FIREBASE_PROJECT`, `ADMIN_EMAIL` e, de preferência, `ALLOWED_ORIGIN` (ex.: `https://seuusuario.github.io`). O endereço do Worker vai em `SIGNER_URL` no `js/config.js`.
4. **Cadastro de autores (opcional):** precisa do plano Blaze, de `firebase deploy --only functions,storage` e do bucket correto em `STORAGE_BUCKET` (`js/config.js`).
5. **App Check (opcional):** crie uma chave reCAPTCHA Enterprise, cole em `APPCHECK_SITE_KEY` (`js/config.js`) e troque `ENFORCE_APPCHECK=true` em `functions/.env`.

## Publicar

- **GitHub Pages:** envie a pasta inteira ao repositório. (Os cabeçalhos de segurança de `firebase.json` só valem no Firebase Hosting.)
- **Firebase Hosting:** `firebase deploy --only hosting,firestore:rules`.
- Abra sempre por `https://` (ou `localhost`). Pelo `file://` os módulos do Firebase não carregam.

## Links

`#obra=ID` abre uma obra e `#leitor=ID/CAPÍTULO` abre um capítulo. A obra tem os botões **Compartilhar** e **Denunciar**. A denúncia procura o `ID` do link; "Ocultar agora" no painel esconde a obra (ou o capítulo do MangaDex) do site na hora.

## Coleções do Firestore

`obras/{id}` (+ `capitulos/{n}` + `comentarios`), `users`, `perfis`, `tickets`, `chat`, `banners`, `trilhos`, `ocultas`, `niveis`, `marcas`, `jornada`, `leituras`, `favs`, `leitores`, `submissoes`, `autores`, `aceites`, `denuncias`.

## Limitações conhecidas

- **XP e rankings:** as regras limitam o ganho (até 50 por evento, cada evento só conta uma vez), mas quem conhece o código ainda consegue inventar eventos. Para proteção total, mover o XP para uma Cloud Function.
- Excluir uma obra apaga os capítulos, mas não as imagens do ImageKit.
- Cada imagem enviada pelo painel tem até 5 MB. O site pede ao ImageKit versões reduzidas (capas 400 px, páginas 1000 px).
- O Worker assina qualquer pasta do ImageKit: se quiser mais proteção, limite pasta e tamanho no painel do ImageKit.
- Conteúdo do MangaDex/scanlation: o site só mostra as páginas a partir do MangaDex e dá o crédito, mas confirme com um profissional as regras de direitos autorais e revise os termos antes de divulgar.
