// Funções de segurança compartilhadas (evita HTML malicioso nas páginas)

// Transforma texto em texto seguro para entrar dentro de innerHTML
export function escaparHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Ex.: "28 de dezembro de 2026"
export function formatarData(timestamp) {
  if (!timestamp) return "";
  return timestamp.toDate().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

// Pede ao Cloudinary uma versão mais leve da foto: no máximo com essa largura (em pixels) e
// no formato que o navegador preferir. Endereços de outros sites voltam sem mudança.
export function fotoLeve(url, largura) {
  return String(url ?? "").replace(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/)/,
    `$1f_auto,q_auto,c_limit,w_${largura}/`
  );
}

// Cartão usado no início e na página de notícias. O cartão inteiro é um link para a notícia.
export function criarCartaoNoticia(id, noticia, adiarFoto = false) {
  const card = document.createElement("article");
  card.className = "noticia-card";
  card.innerHTML = `
    <a href="noticia.html?id=${id}">
      <img ${adiarFoto ? 'loading="lazy"' : ""} src="${escaparHtml(fotoLeve(noticia.capa, 800))}" alt="${escaparHtml(noticia.titulo)}">
      <div class="noticia-texto">
        <span class="noticia-data">${formatarData(noticia.criadoEm)}</span>
        <h3>${escaparHtml(noticia.titulo)}</h3>
        <p>${escaparHtml(noticia.resumo)}</p>
      </div>
    </a>
  `;
  return card;
}

// Só deixa passar iframes do YouTube (o DOMPurify é carregado por <script> no HTML)
if (window.DOMPurify) {
  window.DOMPurify.addHook("afterSanitizeAttributes", (no) => {
    if (no.tagName === "IFRAME") {
      const src = no.getAttribute("src") || "";
      if (!src.startsWith("https://www.youtube.com/embed/")) no.remove();
    }
  });
}

// Limpa o conteúdo rico da notícia (mantém negrito, imagens, vídeos etc.)
export function limparConteudo(html) {
  if (!window.DOMPurify) return escaparHtml(html);
  return window.DOMPurify.sanitize(html || "", {
    ADD_TAGS: ["iframe"],
    ADD_ATTR: ["allowfullscreen", "frameborder", "contenteditable"]
  });
}

// Transforma endereços soltos no texto (http://, https:// ou www.) em links clicáveis.
// Use só na hora de EXIBIR a notícia, depois de limparConteudo().
export function linkificar(html) {
  const corpo = new DOMParser().parseFromString(html || "", "text/html").body;
  const regex = /(?:https?:\/\/|www\.)[^\s<]+/gi;

  trocarYoutubeSolitario(corpo);

  // fotos no meio do texto: versão leve, baixada só quando a pessoa chega perto dela
  corpo.querySelectorAll("img[src]").forEach((img) => {
    img.setAttribute("loading", "lazy");
    img.src = fotoLeve(img.getAttribute("src"), 1200);
  });

  // links criados no editor também abrem em outra aba
  corpo.querySelectorAll("a[href]").forEach((a) => {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  });

  const caminhante = document.createTreeWalker(corpo, NodeFilter.SHOW_TEXT);
  const nos = [];
  while (caminhante.nextNode()) nos.push(caminhante.currentNode);

  nos.forEach((no) => {
    if (no.parentElement && no.parentElement.closest("a")) return; // já é link
    const texto = no.nodeValue;
    regex.lastIndex = 0;
    if (!regex.test(texto)) return;

    const pedaco = document.createDocumentFragment();
    let ultimo = 0;
    regex.lastIndex = 0;
    let achado;
    while ((achado = regex.exec(texto)) !== null) {
      let endereco = achado[0];
      // pontuação colada no fim ("...site.com.") não faz parte do link
      const sobra = (endereco.match(/[.,;:!?)\]'"]+$/) || [""])[0];
      endereco = endereco.slice(0, endereco.length - sobra.length);

      pedaco.appendChild(document.createTextNode(texto.slice(ultimo, achado.index)));
      const a = document.createElement("a");
      a.href = endereco.toLowerCase().startsWith("www.") ? "https://" + endereco : endereco;
      a.textContent = endereco;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      pedaco.appendChild(a);

      ultimo = achado.index + endereco.length;
      regex.lastIndex = ultimo;
    }
    pedaco.appendChild(document.createTextNode(texto.slice(ultimo)));
    no.replaceWith(pedaco);
  });

  return corpo.innerHTML;
}

// ---------- YouTube: link sozinho na linha vira player ----------
export function idDoYoutube(endereco) {
  try {
    const url = new URL(/^www\./i.test(endereco) ? "https://" + endereco : endereco);
    const host = url.hostname.replace(/^(www|m)\./, "");
    let id = null;
    if (host === "youtu.be") {
      id = url.pathname.slice(1).split("/")[0];
    } else if (host === "youtube.com") {
      if (url.pathname === "/watch") {
        id = url.searchParams.get("v");
      } else {
        const achado = url.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/);
        if (achado) id = achado[1];
      }
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch (erro) {
    return null;
  }
}

export function criarPlayerYoutube(id) {
  const caixa = document.createElement("div");
  caixa.className = "video-inserido";
  caixa.contentEditable = "false";
  const quadro = document.createElement("iframe");
  quadro.src = "https://www.youtube.com/embed/" + id;
  quadro.setAttribute("width", "100%");
  quadro.setAttribute("height", "315");
  quadro.setAttribute("frameborder", "0");
  quadro.setAttribute("allowfullscreen", "");
  caixa.appendChild(quadro);
  return caixa;
}

export function ehQuebraOuBloco(no) {
  return !no || no.nodeName === "BR" || /^(DIV|P|H2|H3|UL|OL|LI|BLOCKQUOTE)$/.test(no.nodeName);
}

// Na hora de exibir: link do YouTube sozinho numa linha vira player (vale também para notícias antigas)
function trocarYoutubeSolitario(corpo) {
  const regexUrl = /^(?:https?:\/\/|www\.)\S+$/i;
  const candidatos = [];

  corpo.querySelectorAll("a[href]").forEach((a) => {
    if (regexUrl.test(a.textContent.trim())) candidatos.push({ no: a, endereco: a.getAttribute("href") });
  });
  const caminhante = document.createTreeWalker(corpo, NodeFilter.SHOW_TEXT);
  while (caminhante.nextNode()) {
    const no = caminhante.currentNode;
    const texto = no.nodeValue.trim();
    if (regexUrl.test(texto) && !(no.parentElement && no.parentElement.closest("a"))) {
      candidatos.push({ no, endereco: texto });
    }
  }

  candidatos.forEach(({ no, endereco }) => {
    const id = idDoYoutube(endereco);
    if (!id || !no.isConnected) return;

    const pai = no.parentNode;
    let alvo;
    if (pai === corpo) {
      if (!ehQuebraOuBloco(no.previousSibling) || !ehQuebraOuBloco(no.nextSibling)) return;
      alvo = no;
    } else {
      const outros = Array.from(pai.childNodes).filter((n) => n !== no && n.nodeName !== "BR");
      if (!/^(DIV|P)$/.test(pai.nodeName) || outros.length > 0) return;
      alvo = pai;
    }
    alvo.replaceWith(criarPlayerYoutube(id));
  });
}
