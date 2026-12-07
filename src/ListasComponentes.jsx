import axios from "axios";
import React, { useEffect, useState } from "react";
import { FaSpinner, FaLayerGroup, FaTimes, FaCheck, FaPlus, FaPen, FaTrash, FaDownload } from "react-icons/fa";

const rotuloItem = (i) => `${i.nome}${i.estoque?.unit || i.unit ? ` (${i.estoque?.unit || i.unit})` : ""}`;

const ITEM_VAZIO = { valorExtra: "0", consomeQtd: "1", base: false, exclusivo: false };

// Cadastro/edição das listas salvas de componentes (modelos reutilizáveis).
export const ListasComponentesModal = ({ apiUrl, estoque, onClose, onMessage }) => {
  const [listas, setListas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  // null = lista de listas; objeto = formulário (id ausente = nova lista)
  const [form, setForm] = useState(null);
  const [busca, setBusca] = useState("");
  const [itemSel, setItemSel] = useState(null);
  const [cfg, setCfg] = useState(ITEM_VAZIO);

  const carregar = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${apiUrl}/api/lista-componentes`);
      setListas(res.data || []);
    } catch (e) {
      onMessage(e.response?.data?.error || "Erro ao carregar as listas!", "error");
    }
    setLoading(false);
  };

  useEffect(() => {
    carregar();
  }, []);

  const abrirForm = (lista) => {
    setBusca("");
    setItemSel(null);
    setCfg(ITEM_VAZIO);
    setForm(
      lista
        ? {
            id: lista.id,
            nome: lista.nome,
            itens: lista.itens.map((i) => ({
              estoqueId: i.estoqueId,
              nome: i.nome,
              unit: i.estoque?.unit,
              valorExtra: i.valorExtra,
              consomeQtd: i.consomeQtd,
              base: i.base,
              exclusivo: i.exclusivo,
            })),
          }
        : { nome: "", itens: [] }
    );
  };

  const adicionarItem = () => {
    if (!itemSel) return;
    setForm((f) => ({
      ...f,
      itens: [
        ...f.itens,
        {
          estoqueId: itemSel.id,
          nome: itemSel.name,
          unit: itemSel.unit,
          valorExtra: parseFloat(String(cfg.valorExtra).replace(",", ".")) || 0,
          consomeQtd: parseInt(cfg.consomeQtd, 10) || 1,
          base: cfg.base,
          exclusivo: cfg.exclusivo,
        },
      ],
    }));
    setItemSel(null);
    setBusca("");
    setCfg(ITEM_VAZIO);
  };

  const removerItem = (estoqueId) => setForm((f) => ({ ...f, itens: f.itens.filter((i) => i.estoqueId !== estoqueId) }));

  const salvar = async () => {
    if (!form.nome.trim()) return onMessage("Informe o nome da lista!", "error");
    if (form.itens.length === 0) return onMessage("Adicione ao menos um item à lista!", "error");
    setSaving(true);
    try {
      const payload = {
        nome: form.nome.trim(),
        itens: form.itens.map(({ estoqueId, valorExtra, consomeQtd, base, exclusivo }) => ({ estoqueId, valorExtra, consomeQtd, base, exclusivo })),
      };
      if (form.id) await axios.put(`${apiUrl}/api/lista-componentes/${form.id}`, payload);
      else await axios.post(`${apiUrl}/api/lista-componentes`, payload);
      setForm(null);
      await carregar();
    } catch (e) {
      onMessage(e.response?.data?.error || "Erro ao salvar a lista!", "error");
    }
    setSaving(false);
  };

  const excluir = async (lista) => {
    if (!window.confirm(`Excluir a lista "${lista.nome}"? Os componentes já importados não são afetados.`)) return;
    try {
      await axios.delete(`${apiUrl}/api/lista-componentes/${lista.id}`);
      await carregar();
    } catch (e) {
      onMessage(e.response?.data?.error || "Erro ao excluir a lista!", "error");
    }
  };

  const termo = busca.trim().toLowerCase();
  const jaNaLista = new Set((form?.itens || []).map((i) => i.estoqueId));
  const resultados = form
    ? estoque
        .filter((p) => !jaNaLista.has(p.id) && (!termo || `${p.name} ${p.unit}`.toLowerCase().includes(termo)))
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "pt-BR") || String(a.unit).localeCompare(String(b.unit), "pt-BR"))
    : [];

  return (
    <div className="bp-modal">
      <div className="bp-modal-content bp-modal-composicao">
        <div className="bp-comp-header">
          <h3 className="bp-modal-title">
            <FaLayerGroup /> {!form ? "Listas de componentes" : form.id ? "Editar lista" : "Nova lista"}
          </h3>
          <button className="bp-comp-close" onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        {!form ? (
          <>
            <p className="bp-lista-dica">Conjuntos de itens que sempre vão juntos. Importe uma lista em qualquer componente de um produto.</p>
            {loading ? (
              <div className="bp-comp-loading">
                <FaSpinner className="bp-loading" /> Carregando...
              </div>
            ) : listas.length === 0 ? (
              <div className="bp-comp-empty">Nenhuma lista cadastrada.</div>
            ) : (
              listas.map((lista) => (
                <div key={lista.id} className="bp-comp-item">
                  <div className="bp-comp-item-header">
                    <div className="bp-comp-item-info">
                      <strong>{lista.nome}</strong>
                      <span className="bp-comp-descricao">{lista.itens.map(rotuloItem).join(", ")}</span>
                    </div>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button className="bp-comp-btn-delete" onClick={() => abrirForm(lista)} title="Editar lista">
                        <FaPen />
                      </button>
                      <button className="bp-comp-btn-delete" onClick={() => excluir(lista)} title="Excluir lista">
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
            <button className="bp-comp-add-btn" onClick={() => abrirForm(null)}>
              <FaPlus /> Nova Lista
            </button>
          </>
        ) : (
          <div className="bp-comp-nova-form">
            <div className="bp-comp-nova-row">
              <input type="text" placeholder="Nome da lista (ex: Kit drink)" value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} />
            </div>

            <h4>Itens ({form.itens.length})</h4>
            {form.itens.length === 0 && <div className="bp-comp-picker-empty">Nenhum item adicionado.</div>}
            <div className="bp-comp-opcoes">
              {form.itens.map((i) => (
                <div key={i.estoqueId} className="bp-comp-opcao">
                  <span className="bp-comp-opcao-nome">
                    {rotuloItem(i)}
                    {i.base ? " • base" : ""}
                    {i.exclusivo ? " • exclusiva" : ""}
                    {i.consomeQtd > 1 ? ` • ocupa ${i.consomeQtd}` : ""}
                  </span>
                  {i.valorExtra > 0 && <span className="bp-comp-opcao-extra">+R$ {Number(i.valorExtra).toFixed(2)}</span>}
                  <button className="bp-comp-opcao-delete" onClick={() => removerItem(i.estoqueId)}>
                    <FaTimes />
                  </button>
                </div>
              ))}
            </div>

            <div className="bp-comp-picker">
              {!itemSel ? (
                <>
                  <div className="bp-comp-picker-header">
                    <input className="bp-comp-picker-search" type="text" placeholder="Adicionar item: buscar no estoque..." value={busca} onChange={(e) => setBusca(e.target.value)} />
                  </div>
                  <div className="bp-comp-picker-list">
                    {resultados.length === 0 ? (
                      <div className="bp-comp-picker-empty">Nenhum item encontrado.</div>
                    ) : (
                      resultados.slice(0, 30).map((e) => (
                        <button key={e.id} className="bp-comp-picker-item" onClick={() => setItemSel(e)}>
                          <span className="bp-comp-picker-item-name">{e.name}</span>
                          <span className="bp-comp-picker-item-qty">
                            {e.quantity} {e.unit}
                          </span>
                        </button>
                      ))
                    )}
                    {resultados.length > 30 && <div className="bp-comp-picker-empty">Mostrando 30 de {resultados.length}. Refine a busca.</div>}
                  </div>
                </>
              ) : (
                <>
                  <div className="bp-comp-picker-header">
                    <strong style={{ flex: 1 }}>
                      {itemSel.name} ({itemSel.unit})
                    </strong>
                    <button className="bp-comp-picker-close" onClick={() => setItemSel(null)}>
                      <FaTimes />
                    </button>
                  </div>
                  <div className="bp-comp-picker-valor-extra">
                    <label>
                      Valor adicional deste componente (R$):&nbsp;
                      <input type="number" min="0" step="0.01" value={cfg.valorExtra} onChange={(e) => setCfg((c) => ({ ...c, valorExtra: e.target.value }))} />
                    </label>
                    <label>
                      <input type="checkbox" checked={cfg.exclusivo} onChange={(e) => setCfg((c) => ({ ...c, exclusivo: e.target.checked }))} /> Exclusiva (fecha o grupo)
                    </label>
                    <label>
                      <input type="checkbox" checked={cfg.base} onChange={(e) => setCfg((c) => ({ ...c, base: e.target.checked }))} /> Item base (já incluso)
                    </label>
                    <label>
                      Ocupa da quota:&nbsp;
                      <input type="number" min="1" step="1" value={cfg.consomeQtd} onChange={(e) => setCfg((c) => ({ ...c, consomeQtd: e.target.value }))} />
                    </label>
                  </div>
                  <div className="bp-comp-nova-buttons">
                    <button onClick={adicionarItem}>
                      <FaCheck /> Adicionar à lista
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="bp-comp-nova-buttons">
              <button onClick={salvar} disabled={saving}>
                {saving ? <FaSpinner className="bp-loading" /> : <FaCheck />} Salvar Lista
              </button>
              <button onClick={() => setForm(null)} disabled={saving}>
                <FaTimes /> Voltar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Escolha de uma lista salva para preencher as opções de um grupo de componentes.
export const ImportarListaModal = ({ apiUrl, composicaoId, onClose, onImportado, onMessage }) => {
  const [listas, setListas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [importandoId, setImportandoId] = useState(null);

  useEffect(() => {
    axios
      .get(`${apiUrl}/api/lista-componentes`)
      .then((res) => setListas(res.data || []))
      .catch((e) => onMessage(e.response?.data?.error || "Erro ao carregar as listas!", "error"))
      .finally(() => setLoading(false));
  }, []);

  const importar = async (lista) => {
    setImportandoId(lista.id);
    try {
      const { data } = await axios.post(`${apiUrl}/api/composicoes/${composicaoId}/importar-lista`, { listaId: lista.id });
      await onImportado();
      onClose();
      onMessage(
        data.ignorados > 0
          ? `${data.importados} item(ns) adicionado(s). ${data.ignorados} ignorado(s) por já estarem no componente ou sem estoque vinculado.`
          : `${data.importados} item(ns) adicionado(s).`,
        "success"
      );
    } catch (e) {
      onMessage(e.response?.data?.error || "Erro ao importar a lista!", "error");
      setImportandoId(null);
    }
  };

  return (
    <div className="bp-modal">
      <div className="bp-modal-content bp-modal-composicao">
        <div className="bp-comp-header">
          <h3 className="bp-modal-title">
            <FaDownload /> Importar lista
          </h3>
          <button className="bp-comp-close" onClick={onClose}>
            <FaTimes />
          </button>
        </div>
        <p className="bp-lista-dica">Os itens da lista escolhida são adicionados como opções deste componente.</p>
        {loading ? (
          <div className="bp-comp-loading">
            <FaSpinner className="bp-loading" /> Carregando...
          </div>
        ) : listas.length === 0 ? (
          <div className="bp-comp-empty">Nenhuma lista cadastrada. Crie uma em &quot;Listas de Componentes&quot; na tela de estoque.</div>
        ) : (
          listas.map((lista) => (
            <div key={lista.id} className="bp-comp-item">
              <div className="bp-comp-item-header">
                <div className="bp-comp-item-info">
                  <strong>{lista.nome}</strong>
                  <span className="bp-comp-descricao">{lista.itens.map(rotuloItem).join(", ")}</span>
                </div>
                <button className="bp-comp-btn-delete" onClick={() => importar(lista)} disabled={importandoId != null} title="Importar esta lista">
                  {importandoId === lista.id ? <FaSpinner className="bp-loading" /> : <FaDownload />}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
