// Coloca nas páginas as fotos das atividades escolhidas no painel ("Imagens do agendamento").
// Vale para toda <img data-foto="sinuca">, "xadrez" ou "pingpong".
import { db } from "./firebase-config.js?v=3";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore-lite.js";
import { fotoLeve } from "./utils.js?v=3";

async function carregarFotos() {
  const snap = await getDoc(doc(db, "configuracoes", "imagens-agendamento"));
  if (!snap.exists()) return;

  const fotos = snap.data();
  document.querySelectorAll("img[data-foto]").forEach((img) => {
    if (fotos[img.dataset.foto]) img.src = fotoLeve(fotos[img.dataset.foto], 800);
  });
}

// Sem as fotos a página continua funcionando, então a falha só vai para o console
carregarFotos().catch((erro) => console.warn("Não foi possível carregar as fotos", erro));
