import { db } from "./firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

async function carregarImagens() {
  const referencia = doc(db, "configuracoes", "imagens-agendamento");
  const snap = await getDoc(referencia);

  if (!snap.exists()) return;

  const dados = snap.data();
  ["sinuca", "xadrez", "pingpong"].forEach((atividade) => {
    if (!dados[atividade]) return;
    // Só troca o desenho pela foto quando ela terminar de carregar
    const foto = new Image();
    foto.onload = () => {
      const img = document.getElementById("img-" + atividade);
      img.src = foto.src;
      img.classList.remove("figura");
    };
    foto.src = dados[atividade];
  });
}

carregarImagens();
