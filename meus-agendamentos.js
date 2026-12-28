import { db, auth } from "./firebase-config.js";
import { collection, query, where, getDocs, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { escaparHtml } from "./utils.js";
import { ehContaAluno } from "./aluno.js";
import { avisar, confirmar } from "./popup.js";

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

// "02/03/2027" -> "terça-feira, 2 de março"
function diaPorExtenso(dia) {
  const [d, m, a] = String(dia).split("/").map(Number);
  const data = new Date(a, m - 1, d);
  if (isNaN(data)) return dia;
  return data.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
}

const SEM_RESERVAS = '<p class="estado">Você não tem agendamentos futuros. <a href="agendamento.html">Agendar um horário</a></p>';

function renderizar(futuros) {
  if (futuros.length === 0) {
    lista.innerHTML = SEM_RESERVAS;
    return;
  }

  lista.innerHTML = "";
  futuros.forEach((ag) => {
    const card = document.createElement("div");
    card.className = "reserva";
    // Desenho da atividade (só existe para as três conhecidas)
    const figura = NOMES[ag.atividade] ? `<img src="imagens/${ag.atividade}.svg" alt="" width="52" height="52">` : "";
    card.innerHTML = `
      ${figura}
      <div class="reserva-info">
        <h3>${escaparHtml(NOMES[ag.atividade] || ag.atividade)}${ag.tabuleiro ? ", nº " + escaparHtml(ag.tabuleiro) : ""}</h3>
        <p>${escaparHtml(diaPorExtenso(ag.dia))}</p>
        <p>${escaparHtml(ag.horario)}</p>
      </div>
      <button type="button" class="btn-cancelar-agendamento">Cancelar agendamento</button>
    `;

    card.querySelector(".btn-cancelar-agendamento").addEventListener("click", async (e) => {
      const botao = e.currentTarget;
      if (!(await confirmar("Cancelar esse agendamento?", "Cancelar agendamento"))) return;
      botao.disabled = true;
      try {
        await deleteDoc(doc(db, "agendamentos", ag.id));
        card.remove();
        if (!lista.children.length) lista.innerHTML = SEM_RESERVAS;
      } catch (erro) {
        botao.disabled = false;
        avisar("Não foi possível cancelar: " + erro.message);
      }
    });

    lista.appendChild(card);
  });
}

carregar();
