export const currentMonthKey = (date = new Date()) =>
  String(date.getFullYear()) + '-' + String(date.getMonth() + 1).padStart(2, '0');

export const roundMoney = (value: number) =>
  Number((Number.isFinite(value) ? value : 0).toFixed(2));

export type FinanceVehicle = {
  id: number;
  purchase_value: number | null;
  sale_value: number | null;
  status: string;
};

export type FinanceSale = {
  id: number;
  vehicle_id: number;
  sale_price: number;
};

export type FinanceExpense = {
  vehicle_id: number;
  amount: number;
};

export type VehicleResult = {
  cost: number;
  profit: number;
  roi: number | null;
};

export const calculateRoi = (profit: number, cost: number): number | null =>
  cost > 0 ? roundMoney((profit / cost) * 100) : null;

export const calculateVehicleResult = (
  purchaseValue: number,
  expenseValue: number,
  saleValue: number,
): VehicleResult => {
  const cost = roundMoney(purchaseValue + expenseValue);
  const profit = roundMoney(saleValue - cost);
  return { cost, profit, roi: calculateRoi(profit, cost) };
};

export const summarizeVehicleFinances = (
  vehicles: FinanceVehicle[],
  sales: FinanceSale[],
  expenses: FinanceExpense[],
) => {
  const expensesByVehicle = new Map<number, number>();
  for (const expense of expenses) {
    expensesByVehicle.set(
      expense.vehicle_id,
      roundMoney((expensesByVehicle.get(expense.vehicle_id) || 0) + Number(expense.amount || 0)),
    );
  }

  const vehiclesById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const saleResults = new Map<number, VehicleResult>();
  let realizedCost = 0;
  let realizedProfit = 0;
  let projectedCost = 0;
  let projectedProfit = 0;

  for (const sale of sales) {
    const vehicle = vehiclesById.get(sale.vehicle_id);
    if (!vehicle) continue;
    const result = calculateVehicleResult(
      Number(vehicle.purchase_value || 0),
      expensesByVehicle.get(vehicle.id) || 0,
      Number(sale.sale_price || 0),
    );
    saleResults.set(sale.id, result);
    realizedCost += result.cost;
    realizedProfit += result.profit;
  }

  for (const vehicle of vehicles) {
    if (vehicle.status === 'Vendido' || Number(vehicle.sale_value || 0) <= 0) continue;
    const result = calculateVehicleResult(
      Number(vehicle.purchase_value || 0),
      expensesByVehicle.get(vehicle.id) || 0,
      Number(vehicle.sale_value || 0),
    );
    projectedCost += result.cost;
    projectedProfit += result.profit;
  }

  realizedCost = roundMoney(realizedCost);
  realizedProfit = roundMoney(realizedProfit);
  projectedCost = roundMoney(projectedCost);
  projectedProfit = roundMoney(projectedProfit);
  return {
    expensesByVehicle,
    saleResults,
    realizedCost,
    realizedProfit,
    realizedRoi: calculateRoi(realizedProfit, realizedCost),
    projectedCost,
    projectedProfit,
    projectedRoi: calculateRoi(projectedProfit, projectedCost),
  };
};