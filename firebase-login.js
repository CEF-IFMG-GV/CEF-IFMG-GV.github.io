// Login do Firebase. Fica separado do firebase-config.js para que as páginas públicas
// (início e notícias) não precisem baixar essa parte.
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { app } from "./firebase-config.js?v=3";

// Mesmo login do getAuth(), sem a parte de "entrar com Google/Facebook", que o site não usa
// e que no celular baixava arquivos extras antes de o login ficar pronto.
export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence]
});
