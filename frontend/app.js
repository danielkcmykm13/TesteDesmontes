const DATA_URL = "dados.json";
let records = [];

const $ = (id) => document.getElementById(id);
const pick = (obj, ...keys) => {
  for (const key of keys) if (obj && obj[key] !== null && obj[key] !== undefined && obj[key] !== "") return obj[key];
  return "—";
};
const norm = (v) => String(v ?? "").toLocaleLowerCase("pt-BR");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = (v) => v === "—" ? v : esc(v);

async function loadData() {
  $("status").textContent = "Buscando a última versão publicada…";
  $("refreshBtn").disabled = true;
  try {
    const response = await fetch(`${DATA_URL}?t=${Date.now()}`, {cache:"no-store"});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    records = Array.isArray(payload.registros) ? payload.registros : [];
    $("total").textContent = payload.quantidade ?? records.length;
    $("updated").textContent = payload.atualizado_em_utc ? new Date(payload.atualizado_em_utc).toLocaleString("pt-BR") : "—";
    populateClassifications();
    render();
    $("status").textContent = "Dados carregados.";
  } catch (err) {
    $("status").textContent = `Não foi possível carregar os dados: ${err.message}. Verifique se o workflow já foi executado e publicado.`;
  } finally {
    $("refreshBtn").disabled = false;
  }
}

function populateClassifications() {
  const select = $("classification");
  const current = select.value;
  const values = [...new Set(records.map(r => pick(r,"classificacao")).filter(v => v !== "—"))].sort();
  select.innerHTML = '<option value="">Todas as classificações</option>' + values.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join("");
  select.value = values.includes(current) ? current : "";
}

function render() {
  const term = norm($("search").value);
  const classification = $("classification").value;
  const filtered = records.filter(r => {
    const hay = norm(Object.values(r).join(" "));
    return (!term || hay.includes(term)) && (!classification || pick(r,"classificacao") === classification);
  });
  $("rows").innerHTML = filtered.map((r, i) => {
    const name = pick(r,"agente_regulado","razao_social","nome_fantasia");
    const cnpj = pick(r,"cnpj_formatado","cnpj");
    const cls = pick(r,"classificacao");
    return `<tr>
      <td><div class="name">${fmt(name)}</div><div class="muted">${fmt(pick(r,"razao_social"))}</div></td>
      <td>${fmt(cnpj)}</td><td>${fmt(pick(r,"municipio"))}</td>
      <td>${fmt(pick(r,"google_nome"))}</td><td>${fmt(pick(r,"google_tipo_principal_nome"))}</td>
      <td>${fmt(pick(r,"google_nota"))}</td><td>${fmt(pick(r,"pontuacao_geral"))}</td>
      <td><span class="pill ${esc(norm(cls).replaceAll(" ","-"))}">${fmt(cls)}</span></td>
      <td><button class="linkbtn" data-index="${records.indexOf(r)}">Detalhes</button></td>
    </tr>`;
  }).join("");
  $("count").textContent = `${filtered.length} registro(s) exibido(s)`;
  document.querySelectorAll("[data-index]").forEach(btn => btn.addEventListener("click", () => showDetail(records[Number(btn.dataset.index)])));
}

function showDetail(record) {
  const detail = $("detail");
  const entries = Object.entries(record);
  detail.innerHTML = `<h2>Detalhes do estabelecimento</h2><div class="detail-grid">${
    entries.map(([k,v]) => `<div class="field"><span>${esc(k)}</span><strong>${fmt(v)}</strong></div>`).join("")
  }</div>`;
  detail.classList.remove("hidden");
  detail.scrollIntoView({behavior:"smooth",block:"start"});
}

$("refreshBtn").addEventListener("click", loadData);
$("search").addEventListener("input", render);
$("classification").addEventListener("change", render);
loadData();
setInterval(loadData, 5 * 60 * 1000);
