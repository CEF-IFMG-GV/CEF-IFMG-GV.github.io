// Contas de alunos: o aluno só digita o RA; o Firebase exige formato de e-mail,
// então o código monta um endereço interno (que nunca aparece nas telas).
export const DOMINIO_ALUNO = "ra.gremio-ifmg.com";

export function normalizarRa(texto) {
  return String(texto || "").trim().toLowerCase().replace(/\s+/g, "");
}

export function raValido(ra) {
  return /^[a-z0-9]{3,20}$/.test(ra);
}

export function raParaEmail(ra) {
  return normalizarRa(ra) + "@" + DOMINIO_ALUNO;
}

export function ehContaAluno(usuario) {
  return !!usuario && String(usuario.email || "").endsWith("@" + DOMINIO_ALUNO);
}
