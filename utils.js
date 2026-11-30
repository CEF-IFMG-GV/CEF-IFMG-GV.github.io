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
