export type DemoVehicle = {
  id: number;
  brand: string;
  model: string;
  year: number;
  plate: string;
  purchase_value: number;
  sale_value: number;
  status: string;
  purchase_date: string;
};

export type DemoClient = {
  id: number;
  name: string;
  phone: string;
  email: string;
};

export type DemoExpense = {
  id: number;
  vehicle_id: number;
  description: string;
  amount: number;
  date: string;
};

export type DemoSale = {
  id: number;
  vehicle_id: number;
  client_id: number | null;
  sale_price: number;
  sale_date: string;
};

export type DemoChecklist = {
  id: number;
  vehicle_id: number;
  client_id: number | null;
  observations: string;
  created_at: string;
};

export type DemoAttachment = {
  id: string;
  owner: 'vehicle' | 'client' | 'checklist';
  owner_id: number;
  name: string;
  type: string;
  size: number;
};

export type DemoData = {
  version: 1;
  vehicles: DemoVehicle[];
  clients: DemoClient[];
  expenses: DemoExpense[];
  sales: DemoSale[];
  checklists: DemoChecklist[];
  attachments: DemoAttachment[];
};

export const DEMO_STORAGE_KEY = 'roberto-autos-demo-v1';

const localDate = (daysAgo = 0) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
};

export const createDemoData = (): DemoData => ({
  version: 1,
  vehicles: [
    { id: 1, brand: 'Toyota', model: 'Corolla', year: 2022, plate: 'RBT-2A24', purchase_value: 94000, sale_value: 112000, status: 'Em Estoque', purchase_date: localDate(12) },
    { id: 2, brand: 'Honda', model: 'Civic', year: 2020, plate: 'RBT-8B20', purchase_value: 78000, sale_value: 96500, status: 'Vendido', purchase_date: localDate(35) },
  ],
  clients: [{ id: 1, name: 'Cliente Exemplo', phone: '(11) 99999-0000', email: 'cliente@exemplo.com' }],
  expenses: [{ id: 1, vehicle_id: 2, description: 'Revisão mecânica', amount: 1250, date: localDate(8) }],
  sales: [{ id: 1, vehicle_id: 2, client_id: 1, sale_price: 96500, sale_date: localDate(4) }],
  checklists: [{ id: 1, vehicle_id: 1, client_id: null, observations: 'Pneus e iluminação conferidos.', created_at: localDate(3) }],
  attachments: [],
});

export const nextDemoId = (items: { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1;

export const deleteDemoVehicle = (data: DemoData, id: number): DemoData => ({
  ...data,
  vehicles: data.vehicles.filter((item) => item.id !== id),
  sales: data.sales.filter((item) => item.vehicle_id !== id),
  expenses: data.expenses.filter((item) => item.vehicle_id !== id),
  checklists: data.checklists.filter((item) => item.vehicle_id !== id),
  attachments: data.attachments.filter((item) =>
    !((item.owner === 'vehicle' && item.owner_id === id) ||
      (item.owner === 'checklist' && data.checklists.some((checklist) => checklist.id === item.owner_id && checklist.vehicle_id === id))),
  ),
});

export const deleteDemoClient = (data: DemoData, id: number): DemoData => ({
  ...data,
  clients: data.clients.filter((item) => item.id !== id),
  sales: data.sales.map((item) => item.client_id === id ? { ...item, client_id: null } : item),
  checklists: data.checklists.map((item) => item.client_id === id ? { ...item, client_id: null } : item),
  attachments: data.attachments.filter((item) => !(item.owner === 'client' && item.owner_id === id)),
});

export const deleteDemoSale = (data: DemoData, id: number): DemoData => {
  const sale = data.sales.find((item) => item.id === id);
  if (!sale) return data;
  return {
    ...data,
    sales: data.sales.filter((item) => item.id !== id),
    vehicles: data.vehicles.map((item) => item.id === sale.vehicle_id ? { ...item, status: 'Em Estoque' } : item),
  };
};
