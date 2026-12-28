import { db } from "./firebase-config.js?v=3";
import { collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore-lite.js";
import { criarCartaoNoticia } from "./utils.js?v=3";

const lista = document.getElementById("noticias-lista-todas");
const campoBusca = document.getElementById("busca-noticia");
const campoDataDe = document.getElementById("filtro-data-de");
const campoDataAte = document.getElementById("filtro-data-ate");
const campoOrdem = document.getElementById("filtro-ordem");
const btnLimpar = document.getElementById("btn-limpar-filtros");

let todasAsNoticias = [];

function normalizar(texto) {
  return String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

async function carregarTodas() {
  lista.innerHTML = '<p class="estado">Carregando notícias...</p>';

  const q = query(collection(db, "noticias"), orderBy("criadoEm", "desc"));
  let resultado;
  try {
    resultado = await getDocs(q);
  } catch (erro) {
    console.error(erro);
    lista.innerHTML = '<p class="estado">Não foi possível carregar as notícias. Confira a internet e atualize a página.</p>';
    return;
  }

  todasAsNoticias = [];
  resultado.forEach((docSnap) => {
    todasAsNoticias.push({ id: docSnap.id, ...docSnap.data() });
  });

  aplicarFiltros();
}

function aplicarFiltros() {
  const textoBusca = normalizar(campoBusca.value.trim());
  const dataDe = campoDataDe.value ? new Date(campoDataDe.value + "T00:00:00") : null;
  const dataAte = campoDataAte.value ? new Date(campoDataAte.value + "T23:59:59") : null;

  let filtradas = todasAsNoticias.filter((noticia) => {
    const bateBusca = !textoBusca ||
      normalizar(noticia.titulo).includes(textoBusca) ||
      normalizar(noticia.resumo).includes(textoBusca);

    const dataNoticia = noticia.criadoEm ? noticia.criadoEm.toDate() : null;
    const bateDataDe = !dataDe || (dataNoticia && dataNoticia >= dataDe);
    const bateDataAte = !dataAte || (dataNoticia && dataNoticia <= dataAte);

    return bateBusca && bateDataDe && bateDataAte;
  });

  if (campoOrdem.value === "antigas") {
    filtradas.reverse();
  }

  renderizar(filtradas);
}

function renderizar(noticias) {
  lista.innerHTML = "";

  if (noticias.length === 0) {
    lista.innerHTML = '<p class="estado">Nenhuma notícia encontrada com esses filtros.</p>';
    return;
  }

  noticias.forEach((noticia, posicao) => {
    // da 4ª em diante, a foto só é baixada quando a pessoa rola até perto dela
    lista.appendChild(criarCartaoNoticia(noticia.id, noticia, posicao > 2));
  });
}

campoBusca.addEventListener("input", aplicarFiltros);
campoDataDe.addEventListener("change", aplicarFiltros);
campoDataAte.addEventListener("change", aplicarFiltros);
campoOrdem.addEventListener("change", aplicarFiltros);

btnLimpar.addEventListener("click", () => {
  campoBusca.value = "";
  campoDataDe.value = "";
  campoDataAte.value = "";
  campoOrdem.value = "recentes";
  aplicarFiltros();
});

document.getElementById("btn-toggle-filtros").addEventListener("click", (e) => {
  const painel = document.getElementById("painel-filtros");
  const abrir = painel.style.display === "none";
  painel.style.display = abrir ? "flex" : "none";
  e.currentTarget.setAttribute("aria-expanded", abrir);
});

carregarTodas();
