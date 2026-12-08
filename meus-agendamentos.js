import { db, auth } from "./firebase-config.js";
import { collection, query, where, getDocs, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { escaparHtml } from "./utils.js";
import { ehContaAluno } from "./aluno.js";

const lista = document.getElementById("lista-meus-agendamentos");
const NOMES = { sinuca: "Mesa de Sinuca", xadrez: "Tabuleiro de Xadrez", pingpong: "Tênis de Mesa" };

async function carregar() {
  await auth.authStateReady();
  const usuario = auth.currentUser;
  if (!ehContaAluno(usuario)) return; // o guarda-aluno.js leva para a tela de login

  let resultado;
  try {
    resultado = await getDocs(query(collection(db, "agendamentos"), where("uid", "==", usuario.uid)));
  } catch (erro) {
    lista.textContent = "Não foi possível carregar seus agendamentos: " + erro.message;
    return;
  }

  const agora = new Date();
  const futuros = [];
  resultado.forEach((docSnap) => {
    const dados = docSnap.data();
    if (dados.expiraEm && dados.expiraEm.toDate() > agora) futuros.push({ id: docSnap.id, ...dados });
  });
  futuros.sort((a, b) => a.expiraEm.toDate() - b.expiraEm.toDate());

  renderizar(futuros);
}

function renderizar(futuros) {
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
      <button type="button" class="btn-cancelar-agendamento">Cancelar agendamento</button>
    `;

    card.querySelector(".btn-cancelar-agendamento").addEventListener("click", async (e) => {
      if (!confirm("Cancelar esse agendamento?")) return;
      e.target.disabled = true;
      try {
        await deleteDoc(doc(db, "agendamentos", ag.id));
        card.remove();
        if (!lista.children.length) lista.innerHTML = "<p>Você não tem agendamentos futuros.</p>";
      } catch (erro) {
        e.target.disabled = false;
        alert("Não foi possível cancelar: " + erro.message);
      }
    });

    lista.appendChild(card);
  });
}

carregar();
