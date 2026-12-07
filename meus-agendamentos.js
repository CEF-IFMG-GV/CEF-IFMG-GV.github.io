import { db } from "./firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { escaparHtml } from "./utils.js";

const CHAVE = "gremio-ifmg:meus-agendamentos";
const lista = document.getElementById("lista-meus-agendamentos");

const NOMES = { sinuca: "Mesa de Sinuca", xadrez: "Tabuleiro de Xadrez", pingpong: "Tênis de Mesa" };

function lerIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(CHAVE) || "[]");
    return Array.isArray(ids) ? ids : [];
  } catch (erro) {
    return [];
  }
}

function salvarIds(ids) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(ids));
  } catch (erro) {
    console.warn("Não foi possível salvar no navegador", erro);
  }
}

async function carregar() {
  const ids = lerIds();
  if (ids.length === 0) {
    lista.innerHTML = "<p>Você ainda não tem agendamentos neste aparelho.</p>";
    return;
  }

  const agora = new Date();
  const resultados = await Promise.all(ids.map(async (id) => {
    try {
      const snap = await getDoc(doc(db, "agendamentos", id));
      return snap.exists() ? { id, ...snap.data() } : null;
    } catch (erro) {
      return { id, erroLeitura: true };
    }
  }));

  // Mantém no navegador só o que ainda existe e não passou (e o que não deu pra ler agora)
  const validos = resultados.filter((r) => r && (r.erroLeitura || r.expiraEm.toDate() > agora));
  salvarIds(validos.map((r) => r.id));

  const futuros = validos
    .filter((r) => !r.erroLeitura)
    .sort((a, b) => a.expiraEm.toDate() - b.expiraEm.toDate());

  if (futuros.length === 0) {
    lista.innerHTML = "<p>Você não tem agendamentos futuros.</p>";
    return;
  }

  lista.innerHTML = "";
  futuros.forEach((ag) => {
    const card = document.createElement("div");
    card.className = "item-agendamento";
    card.innerHTML = `
      <h3>${escaparHtml(NOMES[ag.atividade] || ag.atividade)}</h3>
      <p><strong>Dia:</strong> ${escaparHtml(ag.dia)}</p>
      <p><strong>Horário:</strong> ${escaparHtml(ag.horario)}</p>
      ${ag.tabuleiro ? `<p><strong>Tabuleiro:</strong> ${escaparHtml(ag.tabuleiro)}</p>` : ""}
      <p><strong>Em nome de:</strong> ${escaparHtml(ag.nome)}</p>
    `;
    lista.appendChild(card);
  });
}

carregar();
