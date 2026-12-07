import { db } from "./firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { escaparHtml, limparConteudo, linkificar } from "./utils.js";

const parametros = new URLSearchParams(window.location.search);
const id = parametros.get("id");

const container = document.getElementById("noticia-conteudo");

async function carregarNoticia() {
  if (!id) {
    container.innerHTML = "<p>Notícia não encontrada.</p>";
    return;
  }

  const referencia = doc(db, "noticias", id);
  const snap = await getDoc(referencia);

  if (!snap.exists()) {
    container.innerHTML = "<p>Notícia não encontrada.</p>";
    return;
  }

  const noticia = snap.data();

  let infoAutoria = `<p class="info-autoria">Postado em: ${formatarData(noticia.criadoEm)}${noticia.autorCriacao ? " por " + escaparHtml(noticia.autorCriacao) : ""}</p>`;

  if (noticia.atualizadoEm) {
    infoAutoria += `<p class="info-autoria">Atualizado em: ${formatarData(noticia.atualizadoEm)}${noticia.autorAtualizacao ? " por " + escaparHtml(noticia.autorAtualizacao) : ""}</p>`;
  }

  container.innerHTML = `
    <h2>${escaparHtml(noticia.titulo)}</h2>
    ${infoAutoria}
    <img src="${escaparHtml(noticia.capa)}" alt="${escaparHtml(noticia.titulo)}" class="noticia-midia">
    <p class="resumo-destaque">${escaparHtml(noticia.resumo)}</p>
    <div class="conteudo-rico">${linkificar(limparConteudo(noticia.conteudo))}</div>
  `;
}

function formatarData(timestamp) {
  if (!timestamp) return "";
  const data = timestamp.toDate();
  return data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

carregarNoticia();
