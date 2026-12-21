
import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { User, Equipamento } from '../types';
import {
  Plus, X, Search, RefreshCw, Pencil, Trash2,
  Smartphone, Laptop, Package, CheckCircle2, AlertTriangle,
  Wrench, Archive, Monitor
} from 'lucide-react';

interface InventarioViewProps {
  currentUser: User;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

type CategoriaTab = 'VISAO_GERAL' | 'CELULAR' | 'NOTEBOOK';
type StatusEquip = Equipamento['status'];

const STATUS_LABELS: Record<StatusEquip, string> = {
  ATIVO:       'Ativo',
  INATIVO:     'Disponível',
  MANUTENCAO:  'Manutenção',
  DESCARTADO:  'Descartado',
};

const STATUS_COLORS: Record<StatusEquip, string> = {
  ATIVO:      'bg-green-100 text-green-800',
  INATIVO:    'bg-slate-100 text-slate-600',
  MANUTENCAO: 'bg-yellow-100 text-yellow-800',
  DESCARTADO: 'bg-red-100 text-red-700',
};

const STATUS_ICONS: Record<StatusEquip, React.ElementType> = {
  ATIVO:      CheckCircle2,
  INATIVO:    Archive,
  MANUTENCAO: Wrench,
  DESCARTADO: X,
};

const CATEGORIA_ICONS: Record<string, React.ElementType> = {
  CELULAR:  Smartphone,
  NOTEBOOK: Laptop,
  OUTRO:    Monitor,
};

const emptyForm: Omit<Equipamento, 'id' | 'created_at' | 'updated_at'> = {
  nome: '',
  categoria: 'NOTEBOOK',
  marca: '',
  modelo: '',
  numero_serie: '',
  patrimonio: '',
  status: 'ATIVO',
  responsavel_nome: '',
  setor: '',
  data_aquisicao: '',
  observacao: '',
};

export const InventarioView: React.FC<InventarioViewProps> = ({ currentUser, showToast }) => {
  const isAdmin = currentUser.role === 'ADMIN';

  const [items, setItems] = useState<Equipamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<CategoriaTab>('VISAO_GERAL');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<StatusEquip | 'ALL'>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Equipamento | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Equipamento | null>(null);

  useEffect(() => { fetchItems(); }, []);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('equipamentos')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setItems(data || []);
    } catch (err: any) {
      showToast('Erro ao carregar inventário', 'error');
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      categoria: tab === 'CELULAR' ? 'CELULAR' : tab === 'NOTEBOOK' ? 'NOTEBOOK' : 'NOTEBOOK',
    });
    setShowModal(true);
  };

  const openEdit = (item: Equipamento) => {
    setEditing(item);
    setForm({
      nome:            item.nome,
      categoria:       item.categoria,
      marca:           item.marca || '',
      modelo:          item.modelo || '',
      numero_serie:    item.numero_serie || '',
      patrimonio:      item.patrimonio || '',
      status:          item.status,
      responsavel_nome: item.responsavel_nome || '',
      setor:           item.setor || '',
      data_aquisicao:  item.data_aquisicao || '',
      observacao:      item.observacao || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nome.trim()) return;
    setSubmitting(true);
    // Coluna date rejeita string vazia
    const payload = { ...form, data_aquisicao: form.data_aquisicao || null };
    try {
      if (editing) {
        const { error } = await supabase
          .from('equipamentos')
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq('id', editing.id);
        if (error) throw error;
        showToast('Equipamento atualizado');
      } else {
        const { error } = await supabase
          .from('equipamentos')
          .insert([payload]);
        if (error) throw error;
        showToast('Equipamento adicionado');
      }
      setShowModal(false);
      fetchItems();
    } catch (err: any) {
      showToast(`Erro ao salvar equipamento: ${err.message}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: Equipamento) => {
    try {
      const { error } = await supabase.from('equipamentos').delete().eq('id', item.id);
      if (error) throw error;
      showToast('Equipamento removido');
      setConfirmDelete(null);
      fetchItems();
    } catch {
      showToast('Erro ao remover equipamento', 'error');
    }
  };

  const filtered = items.filter(item => {
    const matchCat = tab === 'VISAO_GERAL' || item.categoria === tab;
    const matchStatus = filterStatus === 'ALL' || item.status === filterStatus;
    const q = search.toLowerCase();
    const matchSearch = !q || [item.nome, item.marca, item.modelo, item.numero_serie, item.patrimonio, item.responsavel_nome, item.setor]
      .some(v => (v || '').toLowerCase().includes(q));
    return matchCat && matchStatus && matchSearch;
  });

  // Stats
  const total      = items.length;
  const celulares  = items.filter(i => i.categoria === 'CELULAR').length;
  const notebooks  = items.filter(i => i.categoria === 'NOTEBOOK').length;
  const ativos     = items.filter(i => i.status === 'ATIVO').length;
  const manutencao = items.filter(i => i.status === 'MANUTENCAO').length;

  const TABS: { id: CategoriaTab; label: string; icon: React.ElementType }[] = [
    { id: 'VISAO_GERAL', label: 'Visão Geral', icon: Package },
    { id: 'CELULAR',     label: 'Celular',      icon: Smartphone },
    { id: 'NOTEBOOK',   label: 'Notebook',     icon: Laptop },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-800">Inventário de Equipamentos</h1>
            <p className="text-sm text-slate-500 mt-0.5">Gestão e controle de ativos de TI</p>
          </div>
          {isAdmin && (
            <button
              onClick={openAdd}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Plus size={16} />
              Novo Equipamento
            </button>
          )}
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total',      value: total,      color: 'text-slate-700', bg: 'bg-white' },
            { label: 'Celulares',  value: celulares,  color: 'text-blue-700',  bg: 'bg-blue-50' },
            { label: 'Notebooks',  value: notebooks,  color: 'text-violet-700',bg: 'bg-violet-50' },
            { label: 'Ativos',     value: ativos,     color: 'text-green-700', bg: 'bg-green-50' },
            { label: 'Manutenção', value: manutencao, color: 'text-yellow-700',bg: 'bg-yellow-50' },
          ].map(card => (
            <div key={card.label} className={`${card.bg} rounded-xl border border-slate-200 px-4 py-3`}>
              <p className="text-xs text-slate-500">{card.label}</p>
              <p className={`text-2xl font-bold mt-0.5 ${card.color}`}>{card.value}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-200">
          <div className="flex gap-1">
            {TABS.map(t => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px
                    ${active
                      ? 'border-primary-600 text-primary-700'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}`}
                >
                  <Icon size={15} />
                  {t.label}
                  {t.id !== 'VISAO_GERAL' && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold
                      ${active ? 'bg-primary-100 text-primary-700' : 'bg-slate-100 text-slate-500'}`}>
                      {t.id === 'CELULAR' ? celulares : notebooks}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nome, modelo, série, responsável..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
          </div>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as StatusEquip | 'ALL')}
            className="text-sm border border-slate-200 rounded-lg bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
          >
            <option value="ALL">Todos os status</option>
            {(Object.keys(STATUS_LABELS) as StatusEquip[]).map(s => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
          <button
            onClick={fetchItems}
            className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            title="Atualizar"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-400">
              <RefreshCw size={20} className="animate-spin mr-2" />
              Carregando...
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Package size={36} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhum equipamento encontrado</p>
              {isAdmin && (
                <button onClick={openAdd} className="mt-3 text-primary-600 text-sm hover:underline">
                  Adicionar primeiro equipamento
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="text-left px-4 py-3 font-medium text-slate-600 text-xs uppercase tracking-wide">Patrimônio</th>
                    {tab === 'VISAO_GERAL' && <th className="text-left px-4 py-3 font-medium text-slate-600 text-xs uppercase tracking-wide">Categoria</th>}
                    <th className="text-left px-4 py-3 font-medium text-slate-600 text-xs uppercase tracking-wide">Equipamento</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600 text-xs uppercase tracking-wide">Nº Série</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600 text-xs uppercase tracking-wide">Responsável</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600 text-xs uppercase tracking-wide">Setor</th>
                    <th className="text-left px-4 py-3 font-medium text-slate-600 text-xs uppercase tracking-wide">Status</th>
                    {isAdmin && <th className="px-4 py-3"></th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map(item => {
                    const Icon = CATEGORIA_ICONS[item.categoria] || Monitor;
                    const StatusIcon = STATUS_ICONS[item.status];
                    return (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{item.patrimonio || '—'}</td>
                        {tab === 'VISAO_GERAL' && (
                          <td className="px-4 py-3">
                            <span className="flex items-center gap-1.5 text-slate-600">
                              <Icon size={14} />
                              <span className="text-xs">{item.categoria}</span>
                            </span>
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-800">{item.nome}</p>
                          {(item.marca || item.modelo) && (
                            <p className="text-xs text-slate-400 mt-0.5">{[item.marca, item.modelo].filter(Boolean).join(' · ')}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">{item.numero_serie || '—'}</td>
                        <td className="px-4 py-3 text-slate-700">{item.responsavel_nome || '—'}</td>
                        <td className="px-4 py-3 text-slate-500 text-xs">{item.setor || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[item.status]}`}>
                            <StatusIcon size={11} />
                            {STATUS_LABELS[item.status]}
                          </span>
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1 justify-end">
                              <button
                                onClick={() => openEdit(item)}
                                className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-md transition-colors"
                                title="Editar"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                onClick={() => setConfirmDelete(item)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                title="Remover"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {filtered.length > 0 && (
            <div className="px-4 py-2.5 border-t border-slate-100 text-xs text-slate-400">
              {filtered.length} equipamento{filtered.length !== 1 ? 's' : ''} exibido{filtered.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-800">
                {editing ? 'Editar Equipamento' : 'Novo Equipamento'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Categoria *</label>
                  <select
                    value={form.categoria}
                    onChange={e => setForm(f => ({ ...f, categoria: e.target.value as Equipamento['categoria'] }))}
                    className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  >
                    <option value="CELULAR">Celular</option>
                    <option value="NOTEBOOK">Notebook</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Status *</label>
                  <select
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value as StatusEquip }))}
                    className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  >
                    {(Object.keys(STATUS_LABELS) as StatusEquip[]).map(s => (
                      <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nome / Descrição *</label>
                <input
                  required
                  type="text"
                  value={form.nome}
                  onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                  placeholder="Ex: iPhone 14 Pro, ThinkPad X1..."
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Marca</label>
                  <input
                    type="text"
                    value={form.marca}
                    onChange={e => setForm(f => ({ ...f, marca: e.target.value }))}
                    placeholder="Apple, Lenovo, Dell..."
                    className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Modelo</label>
                  <input
                    type="text"
                    value={form.modelo}
                    onChange={e => setForm(f => ({ ...f, modelo: e.target.value }))}
                    placeholder="X1 Carbon, MBP 14..."
                    className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nº Patrimônio</label>
                  <input
                    type="text"
                    value={form.patrimonio}
                    onChange={e => setForm(f => ({ ...f, patrimonio: e.target.value }))}
                    placeholder="PAT-0001"
                    className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nº Série</label>
                  <input
                    type="text"
                    value={form.numero_serie}
                    onChange={e => setForm(f => ({ ...f, numero_serie: e.target.value }))}
                    placeholder="SN123456"
                    className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Responsável</label>
                  <input
                    type="text"
                    value={form.responsavel_nome}
                    onChange={e => setForm(f => ({ ...f, responsavel_nome: e.target.value }))}
                    placeholder="Nome do colaborador"
                    className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Setor</label>
                  <input
                    type="text"
                    value={form.setor}
                    onChange={e => setForm(f => ({ ...f, setor: e.target.value }))}
                    placeholder="TI, Comercial, RH..."
                    className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Data de Aquisição</label>
                <input
                  type="date"
                  value={form.data_aquisicao}
                  onChange={e => setForm(f => ({ ...f, data_aquisicao: e.target.value }))}
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Observações</label>
                <textarea
                  rows={2}
                  value={form.observacao}
                  onChange={e => setForm(f => ({ ...f, observacao: e.target.value }))}
                  placeholder="Informações adicionais, acessórios, condições..."
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm bg-primary-600 hover:bg-primary-500 text-white font-medium rounded-lg transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Salvando...' : editing ? 'Salvar alterações' : 'Adicionar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setConfirmDelete(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-lg">
                <Trash2 size={18} className="text-red-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">Remover equipamento?</h3>
                <p className="text-sm text-slate-500 mt-0.5">{confirmDelete.nome}</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 mb-5">Esta ação não pode ser desfeita.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="flex-1 py-2 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                Cancelar
              </button>
              <button onClick={() => handleDelete(confirmDelete)} className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors">
                Remover
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
