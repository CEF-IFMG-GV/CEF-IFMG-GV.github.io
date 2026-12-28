import { db, firebaseConfig } from "./firebase-config.js?v=3";
import { auth } from "./firebase-login.js?v=3";
import {
  collection, addDoc, getDocs, deleteDoc, doc, updateDoc, getDoc, setDoc,
  query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore-lite.js";
import { initializeApp, deleteApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
  signInWithEmailAndPassword, onAuthStateChanged, signOut, initializeAuth, inMemoryPersistence, createUserWithEmailAndPassword,
  setPersistence, browserLocalPersistence, browserSessionPersistence, sendPasswordResetEmail, updateProfile
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";

import { escaparHtml, limparConteudo, fotoLeve, idDoYoutube, criarPlayerYoutube, ehQuebraOuBloco } from "./utils.js?v=3";
import { ehContaAluno } from "./aluno.js?v=3";
import { avisar as mostrarPopupAdmin, confirmar, perguntar } from "./popup.js?v=3";

const CLOUDINARY_CLOUD_NAME = "bkwfwviq";
const CLOUDINARY_UPLOAD_PRESET = "Site-IFMG";

// Ícones de olho (SVG simples, sem emoji)
const ICONE_OLHO_ABERTO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>';
const ICONE_OLHO_FECHADO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.6 21.6 0 0 1 5.06-6.06M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a21.6 21.6 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

// --- Elementos da tela ---
const loginArea = document.getElementById("login-area");
const menuArea = document.getElementById("menu-area");
const criarArea = document.getElementById("criar-area");
const postadasArea = document.getElementById("postadas-area");
const usuarioArea = document.getElementById("usuario-area");
const perfilArea = document.getElementById("perfil-area");
const imagensArea = document.getElementById("imagens-area");
const agendamentosArea = document.getElementById("agendamentos-area");
const todasAsTelas = [menuArea, criarArea, postadasArea, usuarioArea, perfilArea, imagensArea, agendamentosArea];

const formLogin = document.getElementById("form-login");
const erroLogin = document.getElementById("erro-login");
const btnSair = document.getElementById("btn-sair");

const btnIrCriar = document.getElementById("btn-ir-criar");
const btnIrPostadas = document.getElementById("btn-ir-postadas");
const btnIrUsuario = document.getElementById("btn-ir-usuario");
const btnVoltarCriar = document.getElementById("btn-voltar-criar");
const btnVoltarPostadas = document.getElementById("btn-voltar-postadas");
const btnVoltarUsuario = document.getElementById("btn-voltar-usuario");

const formNoticia = document.getElementById("form-noticia");
const btnSalvar = document.getElementById("btn-salvar");
const tituloTelaCriar = document.getElementById("titulo-tela-criar");

const capaArquivo = document.getElementById("capa-arquivo");
const capaStatus = document.getElementById("capa-status");
const capaPreview = document.getElementById("capa-preview");

const editorConteudo = document.getElementById("editor-conteudo");
const seletorFonte = document.getElementById("seletor-fonte");
const btnFormatoElementos = document.querySelectorAll(".ed-btn[data-comando]");
const seletorBloco = document.getElementById("seletor-bloco");
const seletorTamanho = document.getElementById("seletor-tamanho");
const corTexto = document.getElementById("cor-texto");
const corMarcaTexto = document.getElementById("cor-marca-texto");
const btnInserirLink = document.getElementById("btn-inserir-link");
const btnLimparFormato = document.getElementById("btn-limpar-formato");

const listaPostadas = document.getElementById("lista-postadas");

const formUsuario = document.getElementById("form-usuario");
const usuarioStatus = document.getElementById("usuario-status");

let capaUrlAtual = "";

// --- Navegação entre telas ---
function mostrarTela(tela) {
  todasAsTelas.forEach((secao) => secao.style.display = "none");
  tela.style.display = "block";
  window.scrollTo(0, 0);
}

btnIrCriar.addEventListener("click", () => {
  limparFormulario();
  tituloTelaCriar.textContent = "Criar notícia";
  btnSalvar.textContent = "Publicar";
  mostrarTela(criarArea);
});

btnIrPostadas.addEventListener("click", () => {
  mostrarTela(postadasArea);
  carregarPostadas();
});

btnIrUsuario.addEventListener("click", () => {
  formUsuario.reset();
  usuarioStatus.textContent = "";
  mostrarTela(usuarioArea);
});

btnVoltarCriar.addEventListener("click", () => mostrarTela(menuArea));
btnVoltarPostadas.addEventListener("click", () => mostrarTela(menuArea));
btnVoltarUsuario.addEventListener("click", () => mostrarTela(menuArea));

function limparFormulario() {
  formNoticia.reset();
  document.getElementById("noticia-id").value = "";
  editorConteudo.innerHTML = "";
  capaUrlAtual = "";
  capaPreview.style.display = "none";
  capaStatus.textContent = "";
}

// --- Login ---
onAuthStateChanged(auth, (usuario) => {
  const daEquipe = !!usuario && !ehContaAluno(usuario);
  document.body.classList.toggle("no-painel", daEquipe); // no celular, esconde o menu do site público
  if (daEquipe) {
    loginArea.style.display = "none";
    mostrarTela(menuArea);
  } else {
    loginArea.style.display = "flex";
    todasAsTelas.forEach((secao) => secao.style.display = "none");
  }
});

formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value;
  const senha = document.getElementById("senha").value;
  const manterLogin = document.getElementById("manter-login").checked;

  try {
    await setPersistence(auth, manterLogin ? browserLocalPersistence : browserSessionPersistence);
    await signInWithEmailAndPassword(auth, email, senha);
    erroLogin.textContent = "";
  } catch (erro) {
    erroLogin.textContent = "E-mail ou senha incorretos.";
  }
});

// Mostrar/esconder a senha digitada, trocando o ícone junto
const iconeOlho = document.getElementById("icone-olho");
iconeOlho.innerHTML = ICONE_OLHO_ABERTO;

document.getElementById("btn-mostrar-senha").addEventListener("click", () => {
  const campoSenha = document.getElementById("senha");
  const mostrando = campoSenha.type === "password";
  campoSenha.type = mostrando ? "text" : "password";
  iconeOlho.innerHTML = mostrando ? ICONE_OLHO_FECHADO : ICONE_OLHO_ABERTO;
});

// Esqueceu a senha
document.getElementById("link-esqueceu-senha").addEventListener("click", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value;
  if (!email) {
    erroLogin.textContent = "Digite seu e-mail no campo acima primeiro.";
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    erroLogin.textContent = "";
    mostrarPopupAdmin("E-mail de redefinição enviado! Confira sua caixa de entrada (e o spam).");
  } catch (erro) {
    erroLogin.textContent = "Não foi possível enviar o e-mail: " + erro.message;
  }
});

btnSair.addEventListener("click", () => signOut(auth));

// --- Upload no Cloudinary (tipo: "image" ou "video"; PDF entra como "image") ---
async function enviarParaCloudinary(arquivo, tipo) {
  const dadosForm = new FormData();
  dadosForm.append("file", arquivo);
  dadosForm.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  let resposta;
  try {
    resposta = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${tipo}/upload`,
      { method: "POST", body: dadosForm }
    );
  } catch (erro) {
    throw new Error("Sem conexão com o Cloudinary. Confira a internet.");
  }
  const dados = await resposta.json().catch(() => ({}));
  if (!dados.secure_url) throw new Error((dados.error && dados.error.message) || "O envio falhou.");
  return dados.secure_url;
}

// O plano gratuito do Cloudinary aceita PDFs de até 10 MB
const LIMITE_PDF_MB = 10;

async function enviarPdfParaCloudinary(arquivo) {
  if (arquivo.size > LIMITE_PDF_MB * 1024 * 1024) {
    throw new Error("O PDF passa do limite de " + LIMITE_PDF_MB + " MB.");
  }

  const url = await enviarParaCloudinary(arquivo, "image");

  // Confere se o arquivo abre: o Cloudinary pode bloquear PDFs até a opção ser liberada na conta
  let bloqueado = false;
  try {
    const teste = await fetch(url);
    bloqueado = teste.status === 401 || teste.status === 403;
  } catch (erro) {
    // sem resposta para conferir: segue em frente
  }
  if (bloqueado) {
    throw new Error("O Cloudinary está bloqueando PDFs. Libere a entrega de PDF nas configurações de segurança (Security) da conta.");
  }
  return url;
}

// Cartão que aparece na notícia e abre o PDF em outra aba
function criarCartaoPdf(url, arquivo) {
  const caixa = document.createElement("div");
  caixa.className = "pdf-inserido";
  caixa.contentEditable = "false";
  const tamanho = arquivo.size >= 1024 * 1024
    ? (arquivo.size / 1024 / 1024).toFixed(1).replace(".", ",") + " MB"
    : Math.max(1, Math.round(arquivo.size / 1024)) + " KB";
  caixa.innerHTML = `<a class="anexo-pdf" href="${escaparHtml(url)}" target="_blank" rel="noopener noreferrer"><span><strong>${escaparHtml(arquivo.name.replace(/\.pdf$/i, ""))}</strong><small>Abrir arquivo (${tamanho})</small></span></a>`;
  return caixa;
}

// --- Upload da capa ---
capaArquivo.addEventListener("change", async () => {
  const arquivo = capaArquivo.files[0];
  if (!arquivo) return;

  capaStatus.textContent = "Enviando imagem...";
  btnSalvar.disabled = true; // não deixa publicar com a capa pela metade
  try {
    capaUrlAtual = await enviarParaCloudinary(arquivo, "image");
    capaPreview.src = capaUrlAtual;
    capaPreview.style.display = "block";
    capaStatus.textContent = "Imagem enviada!";
  } catch (erro) {
    capaArquivo.value = "";
    capaStatus.textContent = "A imagem não foi enviada: " + erro.message;
  } finally {
    btnSalvar.disabled = false;
  }
});

// --- Inserir conteúdo no editor rico, na posição do cursor ---
let ultimaSelecaoRange = null;

function salvarSelecao() {
  const selecao = window.getSelection();
  if (selecao.rangeCount > 0 && editorConteudo.contains(selecao.anchorNode)) {
    ultimaSelecaoRange = selecao.getRangeAt(0).cloneRange();
  }
}

function atualizarEstadoBotoes() {
  btnFormatoElementos.forEach((botao) => {
    let ativo = false;
    try { ativo = document.queryCommandState(botao.dataset.comando); } catch (erro) {}
    botao.classList.toggle("formato-ativo", ativo);
  });

  const fonteAtual = document.queryCommandValue("fontName").replace(/['"]/g, "");
  const opcaoExistente = Array.from(seletorFonte.options).find((op) => op.value === fonteAtual);
  seletorFonte.value = opcaoExistente ? fonteAtual : "";

  const bloco = (document.queryCommandValue("formatBlock") || "").toLowerCase();
  seletorBloco.value = (bloco === "h2" || bloco === "h3") ? bloco : "p";

  const tamanhoAtual = document.queryCommandValue("fontSize");
  const opcaoTamanho = Array.from(seletorTamanho.options).find((op) => op.value === tamanhoAtual);
  seletorTamanho.value = opcaoTamanho ? tamanhoAtual : "";
}

function aoMexerNoEditor() {
  salvarSelecao();
  atualizarEstadoBotoes();
}

editorConteudo.addEventListener("keyup", aoMexerNoEditor);
editorConteudo.addEventListener("mouseup", aoMexerNoEditor);
editorConteudo.addEventListener("click", aoMexerNoEditor);

function inserirNoEditor(node) {
  editorConteudo.focus();
  const selecao = window.getSelection();
  selecao.removeAllRanges();

  let range;
  if (ultimaSelecaoRange) {
    range = ultimaSelecaoRange;
  } else {
    range = document.createRange();
    range.selectNodeContents(editorConteudo);
    range.collapse(false);
  }
  selecao.addRange(range);

  range.deleteContents();
  range.insertNode(node);

  range.setStartAfter(node);
  range.setEndAfter(node);
  selecao.removeAllRanges();
  selecao.addRange(range);

  salvarSelecao();
}

// --- Anexar imagem, vídeo ou PDF ---
const btnAnexar = document.getElementById("btn-anexar");
const inputAnexo = document.getElementById("input-anexo");
const anexoStatus = document.getElementById("anexo-status");

btnAnexar.addEventListener("click", () => {
  salvarSelecao();
  inputAnexo.click();
});

inputAnexo.addEventListener("change", async () => {
  const arquivos = Array.from(inputAnexo.files);
  inputAnexo.value = "";

  for (let i = 0; i < arquivos.length; i++) {
    const arquivo = arquivos[i];
    const ehVideo = arquivo.type.startsWith("video/");
    const ehImagem = arquivo.type.startsWith("image/");

    const ehPdf = arquivo.type === "application/pdf" || /\.pdf$/i.test(arquivo.name);

    if (!ehVideo && !ehImagem && !ehPdf) {
      mostrarPopupAdmin("Só é possível anexar imagens, vídeos e PDFs (" + arquivo.name + " foi ignorado).");
      continue;
    }

    anexoStatus.textContent = "Enviando " + (i + 1) + " de " + arquivos.length + "...";
    try {
      if (ehPdf) {
        inserirNoEditor(criarCartaoPdf(await enviarPdfParaCloudinary(arquivo), arquivo));
        // Linha vazia depois do cartão, para continuar escrevendo
        const novaLinha = document.createElement("div");
        novaLinha.appendChild(document.createElement("br"));
        inserirNoEditor(novaLinha);
        window.getSelection().collapse(novaLinha, 0);
        salvarSelecao();
        continue;
      }

      const url = await enviarParaCloudinary(arquivo, ehVideo ? "video" : "image");

      let elemento;
      if (ehVideo) {
        elemento = document.createElement("div");
        elemento.className = "video-inserido";
        elemento.contentEditable = "false";
        elemento.innerHTML = `<video controls width="100%" src="${escaparHtml(url)}"></video>`;
      } else {
        elemento = document.createElement("img");
        elemento.src = url;
        elemento.className = "imagem-inserida";
      }
      inserirNoEditor(elemento);
    } catch (erro) {
      mostrarPopupAdmin("Não foi possível enviar " + arquivo.name + ". " + erro.message);
    }
  }

  anexoStatus.textContent = "";
});

// --- Botões de negrito, itálico e sublinhado ---
btnFormatoElementos.forEach((botao) => {
  botao.addEventListener("mousedown", (e) => {
    e.preventDefault();
    document.execCommand(botao.dataset.comando, false, null);
    atualizarEstadoBotoes();
  });
});

// --- Trocar a fonte do trecho selecionado ---
seletorFonte.addEventListener("mousedown", () => salvarSelecao());
seletorFonte.addEventListener("change", (e) => {
  const fonte = e.target.value;
  if (!fonte) return;

  editorConteudo.focus();
  if (ultimaSelecaoRange) {
    const selecao = window.getSelection();
    selecao.removeAllRanges();
    selecao.addRange(ultimaSelecaoRange);
  }
  document.execCommand("fontName", false, fonte);
  salvarSelecao();
  atualizarEstadoBotoes();
});

// --- Mais opções de edição: título, tamanho, cores, link e limpar formatação ---
function aplicarComandoNoEditor(comando, valor) {
  editorConteudo.focus();
  if (ultimaSelecaoRange) {
    const selecao = window.getSelection();
    selecao.removeAllRanges();
    selecao.addRange(ultimaSelecaoRange);
  }
  document.execCommand(comando, false, valor);
  salvarSelecao();
  atualizarEstadoBotoes();
}

[seletorBloco, seletorTamanho, corTexto, corMarcaTexto].forEach((campo) => {
  campo.addEventListener("mousedown", () => salvarSelecao());
});

seletorBloco.addEventListener("change", (e) => {
  aplicarComandoNoEditor("formatBlock", "<" + e.target.value + ">");
});

seletorTamanho.addEventListener("change", (e) => {
  if (!e.target.value) return;
  aplicarComandoNoEditor("fontSize", e.target.value);
});

corTexto.addEventListener("change", (e) => aplicarComandoNoEditor("foreColor", e.target.value));
corMarcaTexto.addEventListener("change", (e) => aplicarComandoNoEditor("hiliteColor", e.target.value));

btnLimparFormato.addEventListener("mousedown", (e) => {
  e.preventDefault();
  document.execCommand("removeFormat", false, null);
  document.execCommand("unlink", false, null);
  atualizarEstadoBotoes();
});

btnInserirLink.addEventListener("mousedown", (e) => {
  e.preventDefault();
  salvarSelecao();
});

btnInserirLink.addEventListener("click", async () => {
  let endereco = await perguntar("Cole o endereço do link", "https://site.com");
  if (!endereco) return;
  endereco = endereco.trim();
  if (!/^https?:\/\//i.test(endereco)) endereco = "https://" + endereco;

  try {
    new URL(endereco);
  } catch (erro) {
    mostrarPopupAdmin("Esse endereço não parece válido.");
    return;
  }

  if (ultimaSelecaoRange && !ultimaSelecaoRange.collapsed) {
    aplicarComandoNoEditor("createLink", endereco);
  } else {
    const link = document.createElement("a");
    link.href = endereco;
    link.textContent = endereco;
    inserirNoEditor(link);
  }
});

// --- Publicar ou editar notícia (com autor e data de atualização) ---
formNoticia.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!capaUrlAtual) {
    mostrarPopupAdmin("Escolha uma imagem de capa antes de publicar.");
    return;
  }

  const id = document.getElementById("noticia-id").value;

  const dadosNoticia = {
    titulo: document.getElementById("titulo").value,
    resumo: document.getElementById("resumo").value,
    capa: capaUrlAtual,
    conteudo: (linkificarEditorExceto(null), editorConteudo.innerHTML)
  };

  // Botão travado enquanto salva, para dois cliques não criarem a notícia duas vezes
  const textoDoBotao = btnSalvar.textContent;
  btnSalvar.disabled = true;
  btnSalvar.textContent = "Salvando...";
  try {
    const autor = auth.currentUser.displayName || auth.currentUser.email;
    if (id) {
      dadosNoticia.atualizadoEm = serverTimestamp();
      dadosNoticia.autorAtualizacao = autor;
      await updateDoc(doc(db, "noticias", id), dadosNoticia);
    } else {
      dadosNoticia.criadoEm = serverTimestamp();
      dadosNoticia.autorCriacao = autor;
      await addDoc(collection(db, "noticias"), dadosNoticia);
    }
  } catch (erro) {
    mostrarPopupAdmin("A notícia não foi salva: " + erro.message + " O texto continua aqui; tente de novo.");
    return;
  } finally {
    btnSalvar.disabled = false;
    btnSalvar.textContent = textoDoBotao;
  }

  mostrarPopupAdmin("Notícia salva com sucesso!");
  mostrarTela(menuArea);
});

// --- Notícias Postadas ---
async function carregarPostadas() {
  listaPostadas.innerHTML = '<p class="estado">Carregando...</p>';

  const q = query(collection(db, "noticias"), orderBy("criadoEm", "desc"));
  let resultado;
  try {
    resultado = await getDocs(q);
  } catch (erro) {
    listaPostadas.textContent = "Erro ao carregar: " + erro.message;
    return;
  }

  listaPostadas.innerHTML = "";

  resultado.forEach((docSnap) => {
    const noticia = docSnap.data();
    const id = docSnap.id;

    const card = document.createElement("article");
    card.className = "postada";
    card.innerHTML = `
      <img src="${escaparHtml(fotoLeve(noticia.capa, 300))}" alt="" loading="lazy">
      <div class="postada-texto">
        <h3>${escaparHtml(noticia.titulo)}</h3>
        <span class="noticia-data">${formatarData(noticia.criadoEm)}</span>
      </div>
      <div class="card-postada-botoes">
        <button type="button" class="btn-editar-postada botao-suave">Editar</button>
        <button type="button" class="btn-excluir-postada botao-excluir">Excluir</button>
      </div>
    `;

    card.querySelector(".btn-editar-postada").addEventListener("click", () => {
      document.getElementById("noticia-id").value = id;
      document.getElementById("titulo").value = noticia.titulo;
      document.getElementById("resumo").value = noticia.resumo;
      capaUrlAtual = noticia.capa;
      capaPreview.src = noticia.capa;
      capaPreview.style.display = "block";
      capaStatus.textContent = "";
      editorConteudo.innerHTML = limparConteudo(noticia.conteudo);
      tituloTelaCriar.textContent = "Editar notícia";
      btnSalvar.textContent = "Salvar alterações";
      mostrarTela(criarArea);
    });

    card.querySelector(".btn-excluir-postada").addEventListener("click", async () => {
      if (await confirmar("Excluir a notícia \"" + noticia.titulo.trim() + "\"? Não dá para desfazer.", "Excluir")) {
        try {
          await deleteDoc(doc(db, "noticias", id));
          carregarPostadas();
        } catch (erro) {
          mostrarPopupAdmin("Não foi possível excluir: " + erro.message);
        }
      }
    });

    listaPostadas.appendChild(card);
  });
}

function formatarData(timestamp) {
  if (!timestamp) return "publicando...";
  const data = timestamp.toDate();
  const dataFormatada = data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const horaFormatada = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `${dataFormatada} às ${horaFormatada}`;
}

// --- Criar Usuário (sem perder a própria sessão) ---
formUsuario.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nome = document.getElementById("novo-nome").value;
  const email = document.getElementById("novo-email").value;
  const senha = document.getElementById("nova-senha").value;

  usuarioStatus.textContent = "Criando conta...";

  const appSecundario = initializeApp(firebaseConfig, "secundario-" + Date.now());
  const authSecundario = initializeAuth(appSecundario, { persistence: inMemoryPersistence });

  try {
    const credencial = await createUserWithEmailAndPassword(authSecundario, email, senha);
    await updateProfile(credencial.user, { displayName: nome });
    usuarioStatus.textContent = "Usuário criado com sucesso!";
    formUsuario.reset();
  } catch (erro) {
    usuarioStatus.textContent = "Erro ao criar usuário: " + erro.message;
  } finally {
    await deleteApp(appSecundario);
  }
});
// --- Meu Perfil ---
const btnIrPerfil = document.getElementById("btn-ir-perfil");
const btnVoltarPerfil = document.getElementById("btn-voltar-perfil");
const formPerfil = document.getElementById("form-perfil");
const perfilNome = document.getElementById("perfil-nome");
const perfilStatus = document.getElementById("perfil-status");

btnIrPerfil.addEventListener("click", () => {
  perfilNome.value = auth.currentUser.displayName || "";
  perfilStatus.textContent = "";
  mostrarTela(document.getElementById("perfil-area"));
});

btnVoltarPerfil.addEventListener("click", () => mostrarTela(menuArea));

formPerfil.addEventListener("submit", async (e) => {
  e.preventDefault();
  perfilStatus.textContent = "Salvando...";
  try {
    await updateProfile(auth.currentUser, { displayName: perfilNome.value });
    perfilStatus.textContent = "Nome atualizado com sucesso!";
  } catch (erro) {
    perfilStatus.textContent = "Erro: " + erro.message;
  }
});
// --- Imagens do Agendamento ---
const btnIrImagens = document.getElementById("btn-ir-imagens");
const btnVoltarImagens = document.getElementById("btn-voltar-imagens");
const btnSalvarImagens = document.getElementById("btn-salvar-imagens");
const imagensStatus = document.getElementById("imagens-status");

const atividadesImagem = ["sinuca", "xadrez", "pingpong"];
const urlsImagensAtuais = {};

btnIrImagens.addEventListener("click", async () => {
  imagensStatus.textContent = "Carregando...";
  mostrarTela(document.getElementById("imagens-area"));

  let dados;
  try {
    const snap = await getDoc(doc(db, "configuracoes", "imagens-agendamento"));
    dados = snap.exists() ? snap.data() : {};
  } catch (erro) {
    imagensStatus.textContent = "Erro ao carregar: " + erro.message;
    return;
  }

  atividadesImagem.forEach((atividade) => {
    const url = dados[atividade];
    urlsImagensAtuais[atividade] = url || "";
    const preview = document.getElementById(`imagem-${atividade}-preview`);
    if (url) {
      preview.src = url;
      preview.style.display = "block";
    }
  });

  imagensStatus.textContent = "";
});

btnVoltarImagens.addEventListener("click", () => mostrarTela(menuArea));

atividadesImagem.forEach((atividade) => {
  document.getElementById(`imagem-${atividade}-arquivo`).addEventListener("change", async (e) => {
    const arquivo = e.target.files[0];
    if (!arquivo) return;

    imagensStatus.textContent = `Enviando imagem (${atividade})...`;
    let url;
    try {
      url = await enviarParaCloudinary(arquivo, "image");
    } catch (erro) {
      e.target.value = "";
      imagensStatus.textContent = "A imagem não foi enviada: " + erro.message;
      return;
    }
    urlsImagensAtuais[atividade] = url;

    const preview = document.getElementById(`imagem-${atividade}-preview`);
    preview.src = url;
    preview.style.display = "block";
    imagensStatus.textContent = "Imagem pronta (não esqueça de clicar em Salvar).";
  });
});

btnSalvarImagens.addEventListener("click", async () => {
  imagensStatus.textContent = "Salvando...";
  try {
    await setDoc(doc(db, "configuracoes", "imagens-agendamento"), urlsImagensAtuais, { merge: true });
    imagensStatus.textContent = "Imagens salvas com sucesso!";
  } catch (erro) {
    imagensStatus.textContent = "As imagens não foram salvas: " + erro.message;
  }
});

// --- Agendamentos (visão do admin) ---
const btnIrAgendamentos = document.getElementById("btn-ir-agendamentos");
const btnVoltarAgendamentos = document.getElementById("btn-voltar-agendamentos");
const listaAgendamentos = document.getElementById("lista-agendamentos");
const filtroAtividadeAdmin = document.getElementById("filtro-atividade-admin");
const mostrarPassados = document.getElementById("mostrar-passados");

const NOMES_ATIVIDADES = { sinuca: "Mesa de Sinuca", xadrez: "Tabuleiro de Xadrez", pingpong: "Tênis de Mesa" };
let todosAgendamentos = [];

function dataDoTexto(dia) {
  const [d, m, a] = dia.split("/").map(Number);
  return new Date(a, m - 1, d);
}

async function carregarAgendamentos() {
  listaAgendamentos.innerHTML = '<p class="estado">Carregando...</p>';
  try {
    const resultado = await getDocs(collection(db, "agendamentos"));
    todosAgendamentos = [];
    resultado.forEach((docSnap) => todosAgendamentos.push({ id: docSnap.id, ...docSnap.data() }));
    mostrarAgendamentos();
  } catch (erro) {
    listaAgendamentos.textContent = "Erro ao carregar: " + erro.message;
  }
}

function mostrarAgendamentos() {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const filtrados = todosAgendamentos.filter((ag) => {
    if (!ag.dia) return false;
    if (filtroAtividadeAdmin.value && ag.atividade !== filtroAtividadeAdmin.value) return false;
    return mostrarPassados.checked || dataDoTexto(ag.dia) >= hoje;
  });

  if (filtrados.length === 0) {
    listaAgendamentos.innerHTML = '<p class="estado">Nenhum agendamento encontrado.</p>';
    return;
  }

  const porDia = {};
  filtrados.forEach((ag) => {
    if (!porDia[ag.dia]) porDia[ag.dia] = [];
    porDia[ag.dia].push(ag);
  });

  const dias = Object.keys(porDia).sort((a, b) => dataDoTexto(a) - dataDoTexto(b));

  listaAgendamentos.innerHTML = "";
  dias.forEach((dia) => {
    const grupo = document.createElement("div");
    grupo.className = "dia-grupo";

    const cabecalho = document.createElement("h3");
    cabecalho.textContent = dataDoTexto(dia).toLocaleDateString("pt-BR", {
      weekday: "long", day: "2-digit", month: "long", year: "numeric"
    });
    grupo.appendChild(cabecalho);

    porDia[dia]
      .sort((a, b) => (a.horario || "").localeCompare(b.horario || "") || (a.atividade || "").localeCompare(b.atividade || ""))
      .forEach((ag) => {
        const linha = document.createElement("div");
        linha.className = "agendamento-linha";
        linha.innerHTML = `
          <div class="agendamento-info">
            <span class="agendamento-hora">${escaparHtml(ag.horario)}</span>
            <strong>${escaparHtml(NOMES_ATIVIDADES[ag.atividade] || ag.atividade)}${ag.tabuleiro ? ", nº " + escaparHtml(ag.tabuleiro) : ""}</strong>
            <span>${escaparHtml(ag.nome)}</span>
            <span class="agendamento-aluno">RA ${escaparHtml(ag.ra)}, ${escaparHtml(ag.ano)}º ano, ${escaparHtml(ag.curso)}</span>
          </div>
          <button type="button" class="btn-excluir-agendamento botao-excluir">Excluir</button>
        `;

        linha.querySelector(".btn-excluir-agendamento").addEventListener("click", async () => {
          if (!(await confirmar("Excluir o agendamento de " + ag.nome + "?", "Excluir"))) return;
          try {
            await deleteDoc(doc(db, "agendamentos", ag.id));
            todosAgendamentos = todosAgendamentos.filter((outro) => outro.id !== ag.id);
            mostrarAgendamentos();
          } catch (erro) {
            mostrarPopupAdmin("Não foi possível excluir: " + erro.message);
          }
        });

        grupo.appendChild(linha);
      });

    listaAgendamentos.appendChild(grupo);
  });
}

btnIrAgendamentos.addEventListener("click", () => {
  mostrarTela(agendamentosArea);
  carregarAgendamentos();
});
btnVoltarAgendamentos.addEventListener("click", () => mostrarTela(menuArea));
filtroAtividadeAdmin.addEventListener("change", mostrarAgendamentos);
mostrarPassados.addEventListener("change", mostrarAgendamentos);

// --- Barra do editor: barrinha de cor atual e foco preservado ao clicar nos botões ---
corTexto.addEventListener("input", (e) => {
  document.getElementById("barra-cor-texto").style.background = e.target.value;
});
corMarcaTexto.addEventListener("input", (e) => {
  document.getElementById("barra-marca-texto").style.background = e.target.value;
});
const btnMaisOpcoes = document.getElementById("btn-mais-opcoes");
btnMaisOpcoes.addEventListener("click", () => {
  const aberto = document.getElementById("ed-extras").classList.toggle("aberto");
  btnMaisOpcoes.setAttribute("aria-expanded", aberto);
  btnMaisOpcoes.textContent = aberto ? "Menos" : "Mais";
});
document.querySelectorAll(".editor-barra button").forEach((botao) => {
  botao.addEventListener("mousedown", (e) => e.preventDefault());
});

// --- Links automáticos no editor: basta colar ou digitar o endereço ---
function limparFimDaUrl(url) {
  const sobra = (url.match(/[.,;:!?)\]'"]+$/) || [""])[0];
  return url.slice(0, url.length - sobra.length);
}

function criarLinkAutomatico(endereco) {
  const a = document.createElement("a");
  a.href = /^www\./i.test(endereco) ? "https://" + endereco : endereco;
  a.textContent = endereco;
  return a;
}

// Transforma o endereço que acabou de ser digitado/colado, logo antes do cursor
function linkificarAntesDoCursor(exigirEspaco) {
  const selecao = window.getSelection();
  if (!selecao.rangeCount || !selecao.isCollapsed) return;
  const no = selecao.anchorNode;
  if (!no || no.nodeType !== Node.TEXT_NODE || !editorConteudo.contains(no)) return;
  if (no.parentElement.closest("a")) return;

  const posicao = selecao.anchorOffset;
  const antes = no.nodeValue.slice(0, posicao);
  const regex = exigirEspaco
    ? /(^|\s)((?:https?:\/\/|www\.)\S+)\s$/i
    : /(^|\s)((?:https?:\/\/|www\.)\S+)$/i;
  const achado = antes.match(regex);
  if (!achado) return;

  const inicio = achado.index + achado[1].length;
  const url = limparFimDaUrl(achado[2]);

  // Link do YouTube sozinho na linha vira player
  const idVideo = idDoYoutube(url);
  if (idVideo && no.nodeValue.trim() === url && ehSozinhoNaLinha(no)) {
    trocarPorPlayer(no, idVideo, true);
    return;
  }

  let resto = no.nodeValue.slice(inicio + url.length);
  let novaPosicao = posicao - (inicio + url.length);

  // Ao colar, deixa um espaço depois do link para o texto seguinte não entrar nele
  if (!exigirEspaco && !/^\s/.test(resto)) {
    resto = "\u00a0" + resto;
    novaPosicao += 1;
  }

  const antesDoLink = document.createTextNode(no.nodeValue.slice(0, inicio));
  const link = criarLinkAutomatico(url);
  const depoisDoLink = document.createTextNode(resto);
  const pai = no.parentNode;
  pai.insertBefore(antesDoLink, no);
  pai.insertBefore(link, no);
  pai.insertBefore(depoisDoLink, no);
  pai.removeChild(no);

  selecao.collapse(depoisDoLink, Math.max(0, Math.min(novaPosicao, depoisDoLink.nodeValue.length)));
}

// Transforma todos os endereços soltos do editor (menos no trecho onde está o cursor)
function linkificarEditorExceto(noIgnorado) {
  const caminhante = document.createTreeWalker(editorConteudo, NodeFilter.SHOW_TEXT);
  const nos = [];
  while (caminhante.nextNode()) nos.push(caminhante.currentNode);

  nos.forEach((no) => {
    if (no === noIgnorado) return;
    if (no.parentElement.closest("a") || no.parentElement.closest(".video-inserido")) return;

    const texto = no.nodeValue;

    const textoLimpo = texto.trim();
    if (/^(?:https?:\/\/|www\.)\S+$/i.test(textoLimpo) && idDoYoutube(textoLimpo) && ehSozinhoNaLinha(no)) {
      trocarPorPlayer(no, idDoYoutube(textoLimpo), false);
      return;
    }

    const regex = /(^|\s)((?:https?:\/\/|www\.)\S+)/gi;
    const fragmento = document.createDocumentFragment();
    let ultimo = 0;
    let mudou = false;
    let achado;

    while ((achado = regex.exec(texto)) !== null) {
      const inicio = achado.index + achado[1].length;
      const url = limparFimDaUrl(achado[2]);
      fragmento.appendChild(document.createTextNode(texto.slice(ultimo, inicio)));
      fragmento.appendChild(criarLinkAutomatico(url));
      ultimo = inicio + url.length;
      mudou = true;
    }

    if (!mudou) return;
    fragmento.appendChild(document.createTextNode(texto.slice(ultimo)));
    no.replaceWith(fragmento);
  });
}

editorConteudo.addEventListener("input", (e) => {
  if (e.inputType === "insertText" && /^\s$/.test(e.data || "")) {
    linkificarAntesDoCursor(true);
  } else if (e.inputType === "insertParagraph" || e.inputType === "insertLineBreak") {
    linkificarEditorExceto(window.getSelection().anchorNode);
  } else if (e.inputType === "insertFromPaste") {
    linkificarAntesDoCursor(false);
    linkificarEditorExceto(window.getSelection().anchorNode);
  }
});

// --- Player do YouTube no editor ---
function ehSozinhoNaLinha(no) {
  const pai = no.parentNode;
  if (pai === editorConteudo) {
    return ehQuebraOuBloco(no.previousSibling) && ehQuebraOuBloco(no.nextSibling);
  }
  const outros = Array.from(pai.childNodes).filter((n) => n !== no && n.nodeName !== "BR");
  return /^(DIV|P)$/.test(pai.nodeName) && outros.length === 0;
}

function trocarPorPlayer(no, id, comNovaLinha) {
  const player = criarPlayerYoutube(id);
  const alvo = no.parentNode === editorConteudo ? no : no.parentNode;

  if (comNovaLinha) {
    const novaLinha = document.createElement("div");
    novaLinha.appendChild(document.createElement("br"));
    alvo.replaceWith(player, novaLinha);
    window.getSelection().collapse(novaLinha, 0);
  } else {
    alvo.replaceWith(player);
  }
}
