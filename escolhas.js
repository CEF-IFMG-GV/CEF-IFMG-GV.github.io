// Mostra os <select data-escolhas> como botões grandes, mais fáceis de tocar no celular.
// O <select> continua existindo (escondido): o calendario.js e o agendar.js seguem lendo dele.
const grupos = [];

document.querySelectorAll("select[data-escolhas]").forEach((select) => {
  const grupo = document.createElement("div");
  grupo.className = "escolhas";
  grupo.setAttribute("role", "radiogroup");
  const rotulo = document.querySelector(`label[for="${select.id}"]`);
  if (rotulo) grupo.setAttribute("aria-label", rotulo.textContent.replace(":", ""));

  const radios = Array.from(select.options).map((opcao) => {
    const caixa = document.createElement("label");
    caixa.className = "escolha";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "escolha-" + select.id;
    const texto = document.createElement("span");
    // "12:30h-13:10h" aparece como "12:30 às 13:10"
    texto.textContent = opcao.textContent.replace(/^([\d:]+)h-([\d:]+)h$/, "$1 às $2");
    caixa.append(radio, texto);
    radio.addEventListener("change", () => {
      select.value = opcao.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      sincronizarEscolhas();
    });
    grupo.appendChild(caixa);
    return { radio, opcao };
  });

  select.hidden = true;
  select.after(grupo);
  grupos.push({ select, radios });
  if (select.form) select.form.addEventListener("reset", () => setTimeout(sincronizarEscolhas));
});

// Copia para os botões o que está marcado e bloqueado no <select>
export function sincronizarEscolhas() {
  grupos.forEach(({ select, radios }) => {
    radios.forEach(({ radio, opcao }) => {
      radio.disabled = opcao.disabled;
      radio.checked = !opcao.disabled && select.value === opcao.value;
    });
  });
}

sincronizarEscolhas();
