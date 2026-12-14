(function (root) {
  function resumen(rows, year, peaje) {
    const certificados = rows.filter(c => String(c.estado).toUpperCase() === 'APROBADO' && (!peaje || c.peaje === peaje));
    const meses = Array.from({length: 12}, () => ({total: 0, cantidad: 0}));
    const seleccionados = certificados.filter(c => {
      const fecha = String(c.fechaHasta || c.fechaRecaudo || c.fechaDesde || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number(fecha.slice(0, 4)) !== Number(year)) return false;
      const mes = Number(fecha.slice(5, 7)) - 1;
      if (mes < 0 || mes > 11) return false;
      const valor = Number(c.totalRecaudoTransbank);
      if (!Number.isFinite(valor)) return false;
      meses[mes].total += valor;
      meses[mes].cantidad++;
      return true;
    });
    return {meses, certificados: seleccionados, total: meses.reduce((s, m) => s + m.total, 0)};
  }
  function variacion(actual, anterior) {
    return {diferencia: actual - anterior, porcentaje: anterior === 0 ? null : (actual - anterior) / Math.abs(anterior) * 100};
  }
  const api = {resumen, variacion};
  if (typeof module !== 'undefined') module.exports = api;
  else root.DashboardCertificados = api;
})(typeof window === 'undefined' ? globalThis : window);
