// Coloque nas páginas que exigem login de aluno. Redireciona para entrar.html se não houver login.
import { db } from "./firebase-config.js?v=3";
import { auth } from "./firebase-login.js?v=3";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore-lite.js";
import { escaparHtml } from "./utils.js?v=3";
import { ehContaAluno } from "./aluno.js?v=3";

const principal = document.querySelector("main");
if (principal) principal.style.visibility = "hidden"; // evita mostrar o formulário antes de saber se está logado

let saindo = false;

function irParaEntrar() {
  const arquivo = (window.location.pathname.split("/").pop() || "index.html") + window.location.search;
  window.location.replace("entrar.html?voltar=" + encodeURIComponent(arquivo));
}

onAuthStateChanged(auth, async (usuario) => {
  if (saindo) return;
  if (!ehContaAluno(usuario)) { irParaEntrar(); return; }

  let perfil = null;
  let aviso = "Não encontramos seus dados. Saia e crie a conta de novo.";
  try {
    const snap = await getDoc(doc(db, "alunos", usuario.uid));
    perfil = snap.exists() ? snap.data() : null;
  } catch (erro) {
    console.warn("Não foi possível ler o perfil", erro);
    aviso = "Não foi possível carregar seus dados. Confira a internet e atualize a página.";
  }

  const naPaginaMeus = window.location.pathname.endsWith("meus-agendamentos.html");
  const barra = document.createElement("div");
  barra.className = "barra-aluno";
  barra.innerHTML = `
    <span>${perfil
      ? `Olá, <strong>${escaparHtml(perfil.nome)}</strong> · RA ${escaparHtml(perfil.ra)}`
      : aviso}</span>
    <span>
      ${naPaginaMeus ? "" : '<a href="meus-agendamentos.html" class="botao-suave">Meus agendamentos</a>'}
      <button type="button" class="botao-suave" id="btn-sair-aluno">Sair</button>
    </span>
  `;
  barra.querySelector("#btn-sair-aluno").addEventListener("click", async () => {
    saindo = true;
    await signOut(auth);
    window.location.href = "index.html";
  });

  if (principal) {
    principal.prepend(barra);

    // Preenche e esconde os campos que agora vêm da conta (o agendar.js continua lendo eles)
    const form = principal.querySelector("form[data-atividade]");
    if (form && perfil) {
      ["nome", "ra", "ano", "curso"].forEach((nomeCampo) => {
        const campo = form.querySelector(`[name="${nomeCampo}"]`);
        if (!campo) return;
        campo.value = perfil[nomeCampo];
        campo.style.display = "none";
        const rotulo = campo.id ? form.querySelector(`label[for="${campo.id}"]`) : null;
        if (rotulo) rotulo.style.display = "none";
      });
    }
    if (form && !perfil) form.style.display = "none";
    principal.style.visibility = "visible";
  }
});
