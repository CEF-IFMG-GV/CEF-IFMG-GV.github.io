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
