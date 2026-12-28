// Pega a conexão com o banco de dados
import { db } from "./firebase-config.js?v=3";
import { collection, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore-lite.js";
import { criarCartaoNoticia } from "./utils.js?v=3";

async function carregarDestaques() {
  const grid = document.getElementById("noticias-grid-home");
  grid.innerHTML = '<p class="estado">Carregando notícias...</p>';

  // Busca só as 3 notícias mais recentes (limit(3))
  const q = query(collection(db, "noticias"), orderBy("criadoEm", "desc"), limit(3));
  let resultado;
  try {
    resultado = await getDocs(q);
  } catch (erro) {
    console.error(erro);
    grid.innerHTML = '<p class="estado">Não foi possível carregar as notícias. Confira a internet e atualize a página.</p>';
    return;
  }

  grid.innerHTML = "";

  resultado.forEach((docSnap) => grid.appendChild(criarCartaoNoticia(docSnap.id, docSnap.data())));
}

carregarDestaques();
