import { db } from "./firebase-config.js?v=3";
import { auth } from "./firebase-login.js?v=3";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile,
  setPersistence, browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore-lite.js";
import { normalizarRa, raValido, raParaEmail, ehContaAluno } from "./aluno.js?v=3";

// Para onde voltar depois do login (só aceita nome de página do próprio site)
const parametros = new URLSearchParams(window.location.search);
let destino = parametros.get("voltar") || "agendamento.html";
if (!/^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(destino)) destino = "agendamento.html";

const formEntrar = document.getElementById("form-entrar");
const formCadastro = document.getElementById("form-cadastro");
const erro = document.getElementById("erro-entrar");
const titulo = document.getElementById("titulo-entrar");
const textoAlternar = document.getElementById("texto-alternar");
const btnAlternar = document.getElementById("btn-alternar");

let modoCadastro = false;
btnAlternar.addEventListener("click", () => {
  modoCadastro = !modoCadastro;
  formEntrar.style.display = modoCadastro ? "none" : "flex";
  formCadastro.style.display = modoCadastro ? "flex" : "none";
  titulo.textContent = modoCadastro ? "Criar conta" : "Entrar";
  textoAlternar.textContent = modoCadastro ? "Já tem conta?" : "Ainda não tem conta?";
  btnAlternar.textContent = modoCadastro ? "Entrar" : "Criar conta";
  erro.textContent = "";
});

// Quem já está logado como aluno segue direto
auth.authStateReady().then(() => {
  if (ehContaAluno(auth.currentUser)) window.location.replace(destino);
});

function mensagemDeErro(err, acao) {
  switch (err.code) {
    case "auth/email-already-in-use": return "Esse RA já tem conta. Use a opção Entrar.";
    case "auth/weak-password": return "A senha precisa ter pelo menos 6 caracteres.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password": return "RA ou senha incorretos.";
    case "auth/too-many-requests": return "Muitas tentativas. Tente de novo daqui a pouco.";
    case "auth/network-request-failed": return "Sem conexão. Verifique a internet e tente de novo.";
    case "auth/operation-not-allowed": return "O login por e-mail/senha não está ativado no Firebase.";
    default: return "Não foi possível " + acao + ": " + (err.code || err.message);
  }
}

formEntrar.addEventListener("submit", async (e) => {
  e.preventDefault();
  erro.textContent = "";
  const botao = formEntrar.querySelector("button[type=submit]");
  const ra = normalizarRa(document.getElementById("entrar-ra").value);
  const senha = document.getElementById("entrar-senha").value;

  botao.disabled = true;
  try {
    await setPersistence(auth, browserLocalPersistence);
    await signInWithEmailAndPassword(auth, raParaEmail(ra), senha);
    window.location.href = destino;
  } catch (err) {
    erro.textContent = mensagemDeErro(err, "entrar");
    botao.disabled = false;
  }
});

formCadastro.addEventListener("submit", async (e) => {
  e.preventDefault();
  erro.textContent = "";
  const botao = formCadastro.querySelector("button[type=submit]");

  const nome = document.getElementById("cad-nome").value.trim();
  const ra = normalizarRa(document.getElementById("cad-ra").value);
  const ano = document.getElementById("cad-ano").value;
  const curso = document.getElementById("cad-curso").value;
  const senha = document.getElementById("cad-senha").value;
  const senha2 = document.getElementById("cad-senha2").value;

  if (!nome) { erro.textContent = "Digite seu nome."; return; }
  if (!raValido(ra)) { erro.textContent = "O RA deve ter de 3 a 20 letras ou números, sem espaços."; return; }
  if (senha.length < 6) { erro.textContent = "A senha precisa ter pelo menos 6 caracteres."; return; }
  if (senha !== senha2) { erro.textContent = "As senhas não são iguais."; return; }

  botao.disabled = true;
  let usuario = null;
  try {
    await setPersistence(auth, browserLocalPersistence);
    const credencial = await createUserWithEmailAndPassword(auth, raParaEmail(ra), senha);
    usuario = credencial.user;
    await updateProfile(usuario, { displayName: nome });
    await setDoc(doc(db, "alunos", usuario.uid), { nome, ra, ano, curso, criadoEm: serverTimestamp() });
    window.location.href = destino;
  } catch (err) {
    // Se a conta foi criada mas os dados não gravaram, desfaz para o aluno poder tentar de novo
    if (usuario) { try { await usuario.delete(); } catch (_) {} }
    erro.textContent = mensagemDeErro(err, "criar a conta");
    botao.disabled = false;
  }
});
