// Pop-ups no estilo do site (substituem o alert, o confirm e o prompt do navegador).
// Uso:  await avisar("Salvo!");
//       if (await confirmar("Excluir?", "Excluir")) { ... }
//       const texto = await perguntar("Cole o link:", "https://...");

function abrir({ mensagem, botaoOk = "OK", botaoCancelar = null, perigo = false, campo = null }) {
  return new Promise((resolve) => {
    const focoAnterior = document.activeElement;

    const overlay = document.createElement("div");
    overlay.className = "popup-overlay";
    overlay.innerHTML = `
      <form class="popup-caixa" role="dialog" aria-modal="true" aria-labelledby="popup-texto">
        <p id="popup-texto"></p>
        <div class="popup-botoes"></div>
      </form>`;
    const caixa = overlay.querySelector("form");
    const botoes = overlay.querySelector(".popup-botoes");
    overlay.querySelector("#popup-texto").textContent = mensagem;

    let entrada = null;
    if (campo) {
      entrada = document.createElement("input");
      entrada.type = "text";
      entrada.inputMode = "url";
      entrada.autocapitalize = "none";
      entrada.placeholder = campo.exemplo || "";
      entrada.setAttribute("aria-labelledby", "popup-texto");
      caixa.insertBefore(entrada, botoes);
    }

    // Fecha o pop-up e devolve a resposta para quem chamou
    function fechar(resposta) {
      document.removeEventListener("keydown", aoTeclar);
      overlay.remove();
      if (focoAnterior && focoAnterior.focus) focoAnterior.focus({ preventScroll: true });
      resolve(resposta);
    }
    const cancelar = () => fechar(campo ? null : false);

    if (botaoCancelar) {
      const nao = document.createElement("button");
      nao.type = "button";
      nao.className = "botao-suave";
      nao.textContent = botaoCancelar;
      nao.addEventListener("click", cancelar);
      botoes.appendChild(nao);
    }
    const sim = document.createElement("button");
    sim.type = "submit";
    sim.className = perigo ? "botao-perigo" : "botao-principal";
    sim.textContent = botaoOk;
    botoes.appendChild(sim);

    caixa.addEventListener("submit", (e) => {
      e.preventDefault();
      fechar(campo ? entrada.value : true);
    });

    function aoTeclar(e) {
      if (e.key === "Escape") { cancelar(); return; }
      if (e.key !== "Tab") return;
      // Mantém o Tab dentro do pop-up
      const itens = Array.from(caixa.querySelectorAll("input, button"));
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    }
    document.addEventListener("keydown", aoTeclar);

    document.body.appendChild(overlay);
    // Em perguntas perigosas o foco começa no botão que não apaga nada
    (entrada || (perigo ? botoes.firstChild : sim)).focus();
  });
}

export function avisar(mensagem) {
  return abrir({ mensagem });
}

export function confirmar(mensagem, botaoOk, botaoCancelar = "Voltar") {
  return abrir({ mensagem, botaoOk, botaoCancelar, perigo: true });
}

export function perguntar(mensagem, exemplo) {
  return abrir({ mensagem, botaoOk: "Inserir", botaoCancelar: "Voltar", campo: { exemplo } });
}
