import { db } from "./firebase-config.js?v=3";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore-lite.js";
import { escaparHtml, limparConteudo, linkificar, formatarData, fotoLeve } from "./utils.js?v=3";

const parametros = new URLSearchParams(window.location.search);
const id = parametros.get("id");

const container = document.getElementById("noticia-conteudo");

async function carregarNoticia() {
  if (!id) {
    container.innerHTML = '<p class="estado">Notícia não encontrada.</p>';
    return;
  }

  const referencia = doc(db, "noticias", id);
  let snap;
  try {
    snap = await getDoc(referencia);
  } catch (erro) {
    console.error(erro);
    container.innerHTML = '<p class="estado">Não foi possível carregar a notícia. Confira a internet e atualize a página.</p>';
    return;
  }

  if (!snap.exists()) {
    container.innerHTML = '<p class="estado">Notícia não encontrada.</p>';
    return;
  }

  const noticia = snap.data();

  let infoAutoria = `<p class="info-autoria">Publicado em ${formatarData(noticia.criadoEm)}${noticia.autorCriacao ? " por " + escaparHtml(noticia.autorCriacao) : ""}</p>`;

  if (noticia.atualizadoEm) {
    infoAutoria += `<p class="info-autoria">Atualizado em ${formatarData(noticia.atualizadoEm)}${noticia.autorAtualizacao ? " por " + escaparHtml(noticia.autorAtualizacao) : ""}</p>`;
  }

  container.innerHTML = `
    <h2>${escaparHtml(noticia.titulo)}</h2>
    <p class="resumo-destaque">${escaparHtml(noticia.resumo)}</p>
    ${infoAutoria}
    <img src="${escaparHtml(fotoLeve(noticia.capa, 1200))}" alt="" class="noticia-midia">
    <div class="conteudo-rico">${linkificar(limparConteudo(noticia.conteudo))}</div>
  `;
}

carregarNoticia();
