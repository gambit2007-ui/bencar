import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { BarChart3, Camera, Car, ClipboardCheck, DollarSign, Edit, FileText, LayoutDashboard, Menu, Paperclip, Plus, Receipt, RotateCcw, Trash2, Users, X } from 'lucide-react';
import { calculateVehicleResult, summarizeVehicleFinances } from './utils/vehicleFinance';
import { clearDemoFiles, deleteDemoFile, getDemoFile, saveDemoFile } from './demoFiles';
import { createDemoData, deleteDemoClient, deleteDemoSale, deleteDemoVehicle, DEMO_STORAGE_KEY, nextDemoId, type DemoAttachment, type DemoClient, type DemoData, type DemoExpense, type DemoSale, type DemoVehicle, type DemoChecklist } from './demoData';

type EditorKind = 'vehicle' | 'client' | 'expense' | 'sale' | 'checklist';
type Editor = { kind: EditorKind; id?: number };
type Tab = 'Início' | 'Veículos' | 'Clientes' | 'Despesas' | 'Vendas' | 'Checklist' | 'Relatórios';

const tabs: { name: Tab; icon: typeof Car }[] = [
  { name: 'Início', icon: LayoutDashboard },
  { name: 'Veículos', icon: Car },
  { name: 'Clientes', icon: Users },
  { name: 'Despesas', icon: Receipt },
  { name: 'Vendas', icon: DollarSign },
  { name: 'Checklist', icon: ClipboardCheck },
  { name: 'Relatórios', icon: BarChart3 },
];

const mobileTabs: Tab[] = ['Início', 'Veículos', 'Clientes', 'Checklist'];
const REAL_APP_URL = 'https://roberto-autos.vercel.app/';
const titles: Record<EditorKind, string> = {
  vehicle: 'Veículo', client: 'Cliente', expense: 'Despesa', sale: 'Venda', checklist: 'Checklist',
};
const inputClass = 'w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-3 text-base text-white outline-none focus:border-orange-400';
const secondaryButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-zinc-800 px-3 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-900';
const money = (value: number) => `R$ ${Number(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const percent = (value: number | null) => value === null ? '—' : `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
const today = () => {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
};
const numberValue = (form: FormData, key: string) => Number(form.get(key) || 0);
const textValue = (form: FormData, key: string) => String(form.get(key) || '').trim();

function readDemoData(): DemoData {
  try {
    const saved = localStorage.getItem(DEMO_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as DemoData;
      if (parsed.version === 1 && ['vehicles', 'clients', 'expenses', 'sales', 'checklists', 'attachments'].every((key) => Array.isArray(parsed[key as keyof DemoData]))) return parsed;
    }
  } catch { /* A blocked or invalid store starts a fresh demo. */ }
  return createDemoData();
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-2"><span className="text-xs font-bold uppercase tracking-wider text-zinc-400">{label}</span>{children}</label>;
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5"><p className="text-xs font-bold uppercase tracking-wider text-zinc-400">{label}</p><p className="mt-3 text-2xl font-bold text-white">{value}</p>{detail && <p className="mt-1 text-xs text-zinc-400">{detail}</p>}</div>;
}

function RecordCard({ title, subtitle, children, onEdit, onDelete }: { title: string; subtitle: string; children?: ReactNode; onEdit: () => void; onDelete: () => void }) {
  return <article className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-lg">
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate text-lg font-bold text-white">{title}</h3><p className="text-sm text-zinc-400">{subtitle}</p></div><div className="flex shrink-0 gap-1"><button type="button" onClick={onEdit} aria-label={`Editar ${title}`} className="rounded-lg p-2 text-orange-300 hover:bg-zinc-900"><Edit className="h-4 w-4" /></button><button type="button" onClick={onDelete} aria-label={`Excluir ${title}`} className="rounded-lg p-2 text-red-400 hover:bg-zinc-900"><Trash2 className="h-4 w-4" /></button></div></div>
    {children && <div className="mt-4 border-t border-zinc-800 pt-4 text-sm text-zinc-300">{children}</div>}
  </article>;
}

export default function DemoApp() {
  const [data, setData] = useState<DemoData>(readDemoData);
  const [tab, setTab] = useState<Tab>('Início');
  const [menuOpen, setMenuOpen] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const finance = useMemo(() => summarizeVehicleFinances(data.vehicles, data.sales, data.expenses), [data]);
  const vehicleById = (id: number) => data.vehicles.find((item) => item.id === id);
  const clientById = (id: number | null) => data.clients.find((item) => item.id === id);

  useEffect(() => {
    try { localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data)); }
    catch { setError('O navegador não conseguiu salvar a demonstração. Libere o armazenamento local e tente novamente.'); }
  }, [data]);

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Demonstração | ROBERTO AUTOS';
    return () => { document.title = previousTitle; };
  }, []);

  const navigate = (next: Tab) => { setTab(next); setMenuOpen(false); };
  const openEditor = (kind: EditorKind, id?: number) => { setEditor({ kind, id }); setPendingFiles([]); setError(''); };
  const closeEditor = () => { if (!busy) { setEditor(null); setPendingFiles([]); setError(''); } };

  const attachments = (owner: DemoAttachment['owner'], ownerId: number) => data.attachments.filter((item) => item.owner === owner && item.owner_id === ownerId);

  async function downloadAttachment(file: DemoAttachment) {
    try {
      const blob = await getDemoFile(file.id);
      if (!blob) throw new Error('Arquivo não encontrado neste dispositivo.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = file.name; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível abrir o arquivo.'); }
  }

  async function removeAttachment(file: DemoAttachment) {
    if (!window.confirm(`Excluir ${file.name} desta demonstração?`)) return;
    try { await deleteDemoFile(file.id); setData((current) => ({ ...current, attachments: current.attachments.filter((item) => item.id !== file.id) })); }
    catch { setError('Não foi possível excluir o arquivo.'); }
  }

  const fileList = (owner: DemoAttachment['owner'], ownerId: number) => {
    const items = attachments(owner, ownerId);
    if (!items.length) return null;
    return <div className="mt-3 space-y-2 border-t border-zinc-800 pt-3">{items.map((file) => <div key={file.id} className="flex min-w-0 items-center gap-2 text-xs"><FileText className="h-4 w-4 shrink-0 text-orange-400" /><button type="button" onClick={() => downloadAttachment(file)} className="min-w-0 flex-1 truncate text-left text-orange-300 hover:underline">{file.name}</button><button type="button" onClick={() => removeAttachment(file)} aria-label={`Excluir ${file.name}`} className="p-2 text-red-400"><X className="h-4 w-4" /></button></div>)}</div>;
  };

  async function removeRecord(kind: EditorKind, id: number) {
    if (!window.confirm(`Excluir ${titles[kind].toLowerCase()} desta demonstração?`)) return;
    let next = data;
    if (kind === 'vehicle') next = deleteDemoVehicle(data, id);
    if (kind === 'client') next = deleteDemoClient(data, id);
    if (kind === 'sale') next = deleteDemoSale(data, id);
    if (kind === 'expense') next = { ...data, expenses: data.expenses.filter((item) => item.id !== id) };
    if (kind === 'checklist') next = { ...data, checklists: data.checklists.filter((item) => item.id !== id), attachments: data.attachments.filter((item) => !(item.owner === 'checklist' && item.owner_id === id)) };
    try {
      for (const file of data.attachments.filter((item) => !next.attachments.some((kept) => kept.id === item.id))) await deleteDemoFile(file.id);
      setData(next);
    } catch { setError('Não foi possível remover todos os anexos. Tente novamente.'); }
  }

  async function resetDemo() {
    if (!window.confirm('Reiniciar a demonstração e apagar todos os cadastros e anexos deste dispositivo?')) return;
    try { await clearDemoFiles(); setData(createDemoData()); setTab('Início'); setMenuOpen(false); setError(''); }
    catch { setError('Não foi possível limpar os anexos da demonstração.'); }
  }

  async function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || busy) return;
    setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    let next: DemoData = data;
    let recordId = editor.id || 0;
    try {
      if (editor.kind === 'vehicle') {
        recordId ||= nextDemoId(data.vehicles);
        const previous = vehicleById(recordId);
        const record: DemoVehicle = { id: recordId, brand: textValue(form, 'brand'), model: textValue(form, 'model'), year: numberValue(form, 'year'), plate: textValue(form, 'plate'), purchase_value: numberValue(form, 'purchase_value'), sale_value: numberValue(form, 'sale_value'), purchase_date: textValue(form, 'purchase_date'), status: previous?.status || 'Em Estoque' };
        next = { ...data, vehicles: [...data.vehicles.filter((item) => item.id !== recordId), record] };
      } else if (editor.kind === 'client') {
        recordId ||= nextDemoId(data.clients);
        const record: DemoClient = { id: recordId, name: textValue(form, 'name'), phone: textValue(form, 'phone'), email: textValue(form, 'email') };
        next = { ...data, clients: [...data.clients.filter((item) => item.id !== recordId), record] };
      } else if (editor.kind === 'expense') {
        recordId ||= nextDemoId(data.expenses);
        const record: DemoExpense = { id: recordId, vehicle_id: numberValue(form, 'vehicle_id'), description: textValue(form, 'description'), amount: numberValue(form, 'amount'), date: textValue(form, 'date') };
        if (!vehicleById(record.vehicle_id)) throw new Error('Cadastre um veículo antes da despesa.');
        next = { ...data, expenses: [...data.expenses.filter((item) => item.id !== recordId), record] };
      } else if (editor.kind === 'sale') {
        recordId ||= nextDemoId(data.sales);
        const record: DemoSale = { id: recordId, vehicle_id: numberValue(form, 'vehicle_id'), client_id: numberValue(form, 'client_id') || null, sale_price: numberValue(form, 'sale_price'), sale_date: textValue(form, 'sale_date') };
        if (!vehicleById(record.vehicle_id)) throw new Error('Cadastre um veículo antes da venda.');
        const oldSale = data.sales.find((item) => item.id === recordId);
        const oldVehicleId = oldSale?.vehicle_id;
        next = { ...data, sales: [...data.sales.filter((item) => item.id !== recordId), record], vehicles: data.vehicles.map((item) => item.id === record.vehicle_id ? { ...item, status: 'Vendido' } : item.id === oldVehicleId ? { ...item, status: 'Em Estoque' } : item) };
      } else {
        recordId ||= nextDemoId(data.checklists);
        const record: DemoChecklist = { id: recordId, vehicle_id: numberValue(form, 'vehicle_id'), client_id: numberValue(form, 'client_id') || null, observations: textValue(form, 'observations'), created_at: textValue(form, 'created_at') };
        if (!vehicleById(record.vehicle_id)) throw new Error('Cadastre um veículo antes do checklist.');
        next = { ...data, checklists: [...data.checklists.filter((item) => item.id !== recordId), record] };
      }

      const owner = editor.kind === 'vehicle' || editor.kind === 'client' || editor.kind === 'checklist' ? editor.kind : null;
      const newFiles: DemoAttachment[] = [];
      try {
        if (owner) for (const file of pendingFiles) {
          if (file.size > 15 * 1024 * 1024) throw new Error(`${file.name} excede 15 MB.`);
          const id = crypto.randomUUID();
          await saveDemoFile(id, file);
          newFiles.push({ id, owner, owner_id: recordId, name: file.name, type: file.type, size: file.size });
        }
      } catch (cause) {
        for (const file of newFiles) await deleteDemoFile(file.id);
        throw cause;
      }
      setData({ ...next, attachments: [...next.attachments, ...newFiles] });
      setEditor(null); setPendingFiles([]);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o cadastro.'); }
    finally { setBusy(false); }
  }

  const current = editor?.kind === 'vehicle' ? data.vehicles.find((item) => item.id === editor.id)
    : editor?.kind === 'client' ? data.clients.find((item) => item.id === editor.id)
    : editor?.kind === 'expense' ? data.expenses.find((item) => item.id === editor.id)
    : editor?.kind === 'sale' ? data.sales.find((item) => item.id === editor.id)
    : editor?.kind === 'checklist' ? data.checklists.find((item) => item.id === editor.id) : undefined;
  const formVehicle = current && 'brand' in current ? current : undefined;
  const formClient = current && 'name' in current ? current : undefined;
  const formExpense = current && 'description' in current ? current : undefined;
  const formSale = current && 'sale_price' in current ? current : undefined;
  const formChecklist = current && 'observations' in current ? current : undefined;
  const saleVehicleOptions = data.vehicles.filter((item) => item.status !== 'Vendido' || item.id === formSale?.vehicle_id);

  const empty = (message: string) => <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950 p-10 text-center text-sm text-zinc-400">{message}</div>;
  const grid = (children: ReactNode) => <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
  const newButton = (kind: EditorKind, label: string) => <button type="button" onClick={() => openEditor(kind)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2 font-bold text-white hover:bg-orange-700"><Plus className="h-4 w-4" />{label}</button>;

  let content: ReactNode;
  if (tab === 'Início') content = <div className="space-y-7">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Veículos em estoque" value={String(data.vehicles.filter((item) => item.status !== 'Vendido').length)} /><Stat label="Vendas" value={String(data.sales.length)} /><Stat label="Lucro realizado" value={money(finance.realizedProfit)} /><Stat label="ROI realizado" value={percent(finance.realizedRoi)} /></div>
    <section><h2 className="mb-3 text-lg font-bold">Ações rápidas</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{newButton('vehicle', 'Novo veículo')}{newButton('client', 'Novo cliente')}{newButton('expense', 'Nova despesa')}{newButton('sale', 'Registrar venda')}</div></section>
    <section><h2 className="mb-3 text-lg font-bold">Exemplos nesta demonstração</h2>{grid(data.vehicles.map((item) => <RecordCard key={item.id} title={`${item.brand} ${item.model}`} subtitle={`${item.year} • ${item.status}`} onEdit={() => openEditor('vehicle', item.id)} onDelete={() => removeRecord('vehicle', item.id)}><p>Compra: {money(item.purchase_value)}</p><p>Venda pretendida: {money(item.sale_value)}</p></RecordCard>))}</section>
  </div>;
  else if (tab === 'Veículos') content = <>{newButton('vehicle', 'Cadastrar veículo')}{data.vehicles.length ? grid(data.vehicles.map((item) => <RecordCard key={item.id} title={`${item.brand} ${item.model}`} subtitle={`${item.year} • ${item.plate || 'Sem placa'} • ${item.status}`} onEdit={() => openEditor('vehicle', item.id)} onDelete={() => removeRecord('vehicle', item.id)}><p>Compra: {money(item.purchase_value)}</p><p>Venda pretendida: {money(item.sale_value)}</p>{fileList('vehicle', item.id)}</RecordCard>)) : empty('Nenhum veículo cadastrado.')}</>;
  else if (tab === 'Clientes') content = <>{newButton('client', 'Cadastrar cliente')}{data.clients.length ? grid(data.clients.map((item) => <RecordCard key={item.id} title={item.name} subtitle={item.phone || 'Sem telefone'} onEdit={() => openEditor('client', item.id)} onDelete={() => removeRecord('client', item.id)}><p className="break-all">{item.email}</p>{fileList('client', item.id)}</RecordCard>)) : empty('Nenhum cliente cadastrado.')}</>;
  else if (tab === 'Despesas') content = <>{newButton('expense', 'Adicionar despesa')}{data.expenses.length ? grid(data.expenses.map((item) => <RecordCard key={item.id} title={item.description} subtitle={`${vehicleById(item.vehicle_id)?.brand || 'Veículo excluído'} ${vehicleById(item.vehicle_id)?.model || ''}`} onEdit={() => openEditor('expense', item.id)} onDelete={() => removeRecord('expense', item.id)}><p>{money(item.amount)} • {item.date}</p></RecordCard>)) : empty('Nenhuma despesa cadastrada.')}</>;
  else if (tab === 'Vendas') content = <>{newButton('sale', 'Registrar venda')}{data.sales.length ? grid(data.sales.map((item) => <RecordCard key={item.id} title={`${vehicleById(item.vehicle_id)?.brand || 'Veículo'} ${vehicleById(item.vehicle_id)?.model || ''}`} subtitle={`${clientById(item.client_id)?.name || 'Sem cliente'} • ${item.sale_date}`} onEdit={() => openEditor('sale', item.id)} onDelete={() => removeRecord('sale', item.id)}><p>Venda: {money(item.sale_price)}</p><p>Lucro: {money(finance.saleResults.get(item.id)?.profit || 0)}</p></RecordCard>)) : empty('Nenhuma venda cadastrada.')}</>;
  else if (tab === 'Checklist') content = <>{newButton('checklist', 'Novo checklist')}{data.checklists.length ? grid(data.checklists.map((item) => <RecordCard key={item.id} title={`${vehicleById(item.vehicle_id)?.brand || 'Veículo'} ${vehicleById(item.vehicle_id)?.model || ''}`} subtitle={`${clientById(item.client_id)?.name || 'Sem cliente'} • ${item.created_at}`} onEdit={() => openEditor('checklist', item.id)} onDelete={() => removeRecord('checklist', item.id)}><p className="whitespace-pre-wrap">{item.observations || 'Sem observações'}</p>{fileList('checklist', item.id)}</RecordCard>)) : empty('Nenhum checklist cadastrado.')}</>;
  else content = <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Lucro realizado" value={money(finance.realizedProfit)} /><Stat label="ROI realizado" value={percent(finance.realizedRoi)} /><Stat label="Lucro projetado" value={money(finance.projectedProfit)} /><Stat label="ROI projetado" value={percent(finance.projectedRoi)} /></div><div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-sm text-zinc-300"><h2 className="mb-2 text-lg font-bold text-white">Como é calculado</h2><p>Lucro = valor de venda − compra − despesas do veículo. ROI = lucro ÷ custo total × 100. Valores projetados usam a venda pretendida dos veículos em estoque.</p></div>{grid(data.vehicles.map((item) => { const sale = data.sales.find((entry) => entry.vehicle_id === item.id); const result = calculateVehicleResult(item.purchase_value, finance.expensesByVehicle.get(item.id) || 0, sale?.sale_price ?? item.sale_value); return <div key={item.id} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5"><h3 className="font-bold">{item.brand} {item.model}</h3><p className="text-xs text-zinc-400">{sale ? 'Resultado realizado' : 'Projeção'}</p><p className="mt-3 text-sm">Custo: {money(result.cost)}</p><p className="text-sm">Lucro: {money(result.profit)}</p><p className="text-sm">ROI: {percent(result.roi)}</p></div>; }))}</div>;

  return <div className="min-h-screen app-shell text-white">
    {menuOpen && <button type="button" aria-label="Fechar menu" className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setMenuOpen(false)} />}
    <aside className={`mobile-sidebar fixed inset-y-0 left-0 z-50 w-[84vw] max-w-72 overflow-y-auto border-r border-zinc-800 bg-zinc-950 transition-transform lg:translate-x-0 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between border-b border-zinc-800 p-6"><div><p className="font-black tracking-wide">ROBERTO AUTOS</p><p className="text-xs font-bold uppercase tracking-widest text-orange-400">Demonstração</p></div><button type="button" className="p-2 lg:hidden" aria-label="Fechar menu" onClick={() => setMenuOpen(false)}><X className="h-5 w-5" /></button></div>
      <nav className="space-y-1 p-4" aria-label="Seções da demonstração">{tabs.map((item) => <button key={item.name} type="button" onClick={() => navigate(item.name)} aria-current={tab === item.name ? 'page' : undefined} className={`flex w-full min-h-11 items-center gap-3 rounded-xl px-4 text-sm font-semibold ${tab === item.name ? 'bg-orange-600 text-white' : 'text-zinc-300 hover:bg-zinc-900'}`}><item.icon className="h-5 w-5" />{item.name}</button>)}</nav>
      <div className="space-y-2 p-4"><button type="button" onClick={resetDemo} className={`${secondaryButton} w-full`}><RotateCcw className="h-4 w-4" />Reiniciar dados</button><a href={REAL_APP_URL} className={`${secondaryButton} w-full`}>Ir ao sistema real</a></div>
    </aside>
    <main className="mobile-main min-h-screen lg:ml-72 lg:pb-0">
      <header className="mobile-header sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800 bg-midnight/95 px-4 py-3 backdrop-blur-md"><button type="button" onClick={() => setMenuOpen(true)} className="rounded-lg p-2 text-zinc-200 lg:hidden" aria-label="Abrir menu"><Menu className="h-6 w-6" /></button><div className="min-w-0 flex-1 pl-2 lg:pl-0"><p className="text-[10px] font-bold uppercase tracking-widest text-orange-400">ROBERTO AUTOS • DEMO</p><h1 className="truncate text-lg font-bold">{tab}</h1></div><a href={REAL_APP_URL} className="hidden rounded-xl border border-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-900 sm:inline-flex">Sistema real</a></header>
      <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6"><div className="rounded-2xl border border-orange-500/30 bg-orange-600/10 px-4 py-3 text-sm text-orange-200"><strong>Demonstração sem login.</strong> Dados fictícios, salvos apenas neste navegador. Nada aqui é enviado à base real.</div>{error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}<div className="space-y-4">{content}</div></div>
    </main>
    <nav className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-zinc-800 bg-zinc-950/95 px-2 pt-2 backdrop-blur-xl lg:hidden" aria-label="Navegação rápida">{mobileTabs.map((name) => { const Icon = tabs.find((item) => item.name === name)!.icon; return <button key={name} type="button" onClick={() => navigate(name)} aria-current={tab === name ? 'page' : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-semibold ${tab === name ? 'bg-orange-600/15 text-orange-300' : 'text-zinc-400'}`}><Icon className="h-5 w-5" />{name}</button>; })}<button type="button" onClick={() => setMenuOpen(true)} className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-semibold text-zinc-400"><Menu className="h-5 w-5" />Mais</button></nav>

    {editor && <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4"><button type="button" aria-label="Fechar formulário" className="absolute inset-0 bg-black/70" onClick={closeEditor} /><section role="dialog" aria-modal="true" aria-label={`${editor.id ? 'Editar' : 'Novo'} ${titles[editor.kind]}`} className="mobile-modal relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-zinc-800 bg-zinc-950 sm:max-w-2xl sm:rounded-3xl"><div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 p-4"><h2 className="text-xl font-bold">{editor.id ? 'Editar' : 'Novo'} {titles[editor.kind]}</h2><button type="button" onClick={closeEditor} aria-label="Fechar" className="p-2 text-zinc-300"><X className="h-5 w-5" /></button></div><form onSubmit={saveRecord} className="space-y-4 overflow-y-auto p-4 sm:p-6">{error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
      {editor.kind === 'vehicle' && <><div className="grid gap-4 sm:grid-cols-2"><Field label="Marca"><input className={inputClass} name="brand" required defaultValue={formVehicle?.brand} /></Field><Field label="Modelo"><input className={inputClass} name="model" required defaultValue={formVehicle?.model} /></Field><Field label="Ano"><input className={inputClass} type="number" name="year" min="1900" max="2100" required defaultValue={formVehicle?.year} /></Field><Field label="Placa"><input className={inputClass} name="plate" defaultValue={formVehicle?.plate} /></Field><Field label="Valor de compra"><input className={inputClass} type="number" name="purchase_value" min="0" step="0.01" required defaultValue={formVehicle?.purchase_value} /></Field><Field label="Venda pretendida"><input className={inputClass} type="number" name="sale_value" min="0" step="0.01" required defaultValue={formVehicle?.sale_value} /></Field><Field label="Data de compra"><input className={inputClass} type="date" name="purchase_date" required defaultValue={formVehicle?.purchase_date || today()} /></Field></div></>}
      {editor.kind === 'client' && <><Field label="Nome"><input className={inputClass} name="name" required defaultValue={formClient?.name} /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Telefone"><input className={inputClass} name="phone" type="tel" defaultValue={formClient?.phone} /></Field><Field label="E-mail"><input className={inputClass} name="email" type="email" defaultValue={formClient?.email} /></Field></div></>}
      {editor.kind === 'expense' && <><Field label="Veículo"><select className={inputClass} name="vehicle_id" required defaultValue={formExpense?.vehicle_id || ''}><option value="" disabled>Selecione</option>{data.vehicles.map((item) => <option key={item.id} value={item.id}>{item.brand} {item.model}</option>)}</select></Field><Field label="Descrição"><input className={inputClass} name="description" required defaultValue={formExpense?.description} /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Valor"><input className={inputClass} type="number" name="amount" min="0.01" step="0.01" required defaultValue={formExpense?.amount} /></Field><Field label="Data"><input className={inputClass} type="date" name="date" required defaultValue={formExpense?.date || today()} /></Field></div></>}
      {editor.kind === 'sale' && <><Field label="Veículo"><select className={inputClass} name="vehicle_id" required defaultValue={formSale?.vehicle_id || ''}><option value="" disabled>Selecione</option>{saleVehicleOptions.map((item) => <option key={item.id} value={item.id}>{item.brand} {item.model}</option>)}</select></Field><Field label="Cliente"><select className={inputClass} name="client_id" defaultValue={formSale?.client_id || ''}><option value="">Sem cliente</option>{data.clients.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Valor da venda"><input className={inputClass} type="number" name="sale_price" min="0.01" step="0.01" required defaultValue={formSale?.sale_price} /></Field><Field label="Data"><input className={inputClass} type="date" name="sale_date" required defaultValue={formSale?.sale_date || today()} /></Field></div></>}
      {editor.kind === 'checklist' && <><Field label="Veículo"><select className={inputClass} name="vehicle_id" required defaultValue={formChecklist?.vehicle_id || ''}><option value="" disabled>Selecione</option>{data.vehicles.map((item) => <option key={item.id} value={item.id}>{item.brand} {item.model}</option>)}</select></Field><Field label="Cliente"><select className={inputClass} name="client_id" defaultValue={formChecklist?.client_id || ''}><option value="">Sem cliente</option>{data.clients.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Data"><input className={inputClass} type="date" name="created_at" required defaultValue={formChecklist?.created_at || today()} /></Field><Field label="Observações"><textarea className={inputClass} name="observations" rows={4} defaultValue={formChecklist?.observations} /></Field></>}
      {(editor.kind === 'vehicle' || editor.kind === 'client' || editor.kind === 'checklist') && <div className="space-y-2"><p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Anexos neste dispositivo</p><div className="grid gap-2 sm:grid-cols-2"><label className={`${secondaryButton} cursor-pointer`}><Paperclip className="h-4 w-4" />Adicionar arquivo<input className="sr-only" type="file" multiple accept="image/*,application/pdf" onChange={(event) => { const selected = Array.from(event.target.files || []); setPendingFiles((files) => [...files, ...selected]); event.target.value = ''; }} /></label><label className={`${secondaryButton} cursor-pointer`}><Camera className="h-4 w-4" />Foto na hora<input className="sr-only" type="file" accept="image/*" capture="environment" onChange={(event) => { const selected = Array.from(event.target.files || []); setPendingFiles((files) => [...files, ...selected]); event.target.value = ''; }} /></label></div>{pendingFiles.length > 0 && <p className="text-xs text-zinc-400">{pendingFiles.length} arquivo(s) selecionado(s): {pendingFiles.map((file) => file.name).join(', ')}</p>}</div>}
      <div className="flex gap-2 border-t border-zinc-800 pt-4"><button type="button" onClick={closeEditor} className={`${secondaryButton} flex-1`}>Cancelar</button><button type="submit" disabled={busy} className="min-h-11 flex-1 rounded-xl bg-orange-600 px-4 font-bold text-white disabled:opacity-50">{busy ? 'Salvando...' : 'Salvar'}</button></div>
    </form></section></div>}
  </div>;
}
