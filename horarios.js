// Regra de antecedência mínima para agendar (contada a partir do INÍCIO do horário)
export const ANTECEDENCIA_HORAS = 12;

// "12:30h-13:10h" -> 12:30 do dia ; "13h-14h" -> 13:00 do dia
export function inicioDoHorario(diaTexto, horarioTexto) {
  const [dia, mes, ano] = diaTexto.split("/").map(Number);
  const inicio = String(horarioTexto).split("-")[0];
  const partes = inicio.match(/(\d{1,2})(?::(\d{2}))?/);
  const hora = partes ? parseInt(partes[1], 10) : 0;
  const minuto = partes && partes[2] ? parseInt(partes[2], 10) : 0;
  return new Date(ano, mes - 1, dia, hora, minuto, 0);
}

export function temAntecedencia(diaTexto, horarioTexto) {
  const limite = new Date(Date.now() + ANTECEDENCIA_HORAS * 60 * 60 * 1000);
  return inicioDoHorario(diaTexto, horarioTexto) >= limite;
}
