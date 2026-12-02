// Configurações públicas do site (nada aqui é segredo).
// Endereço do Worker assinador do ImageKit (Cloudflare):
export const SIGNER_URL = "https://manhwa-assinador.carlosandre-ad1514.workers.dev";
// E-mail do dono: vira administrador automaticamente (precisa confirmar o e-mail).
export const ADMIN_EMAIL = "carlosandre.ad1514@gmail.com";
// Nome do bucket do Firebase Storage (só usado no envio de obras por autores).
// Veja em Firebase > Storage: o endereço aparece como gs://NOME. Troque se for diferente.
export const STORAGE_BUCKET = "manhwatoons-f384c.firebasestorage.app";
// Chave do reCAPTCHA Enterprise para o App Check. Deixe "" para desligar (padrão).
export const APPCHECK_SITE_KEY = "";
