import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateRoi, calculateVehicleResult, currentMonthKey, summarizeVehicleFinances } from '../src/utils/vehicleFinance';

test('cost, realized profit and ROI count each vehicle expense once', () => {
  const result = summarizeVehicleFinances(
    [{ id: 1, purchase_value: 100, sale_value: 160, status: 'Vendido' }],
    [{ id: 10, vehicle_id: 1, sale_price: 150 }],
    [{ vehicle_id: 1, amount: 12 }, { vehicle_id: 1, amount: 8 }],
  );
  assert.deepEqual(result.saleResults.get(10), { cost: 120, profit: 30, roi: 25 });
  assert.equal(result.realizedProfit, 30);
  assert.equal(result.realizedRoi, 25);
  assert.equal(result.projectedProfit, 0);
});

test('projected profit includes costs only for stock vehicles', () => {
  const result = summarizeVehicleFinances(
    [{ id: 2, purchase_value: 200, sale_value: 260, status: 'Em Estoque' }],
    [],
    [{ vehicle_id: 2, amount: 10 }],
  );
  assert.equal(result.projectedCost, 210);
  assert.equal(result.projectedProfit, 50);
  assert.equal(result.projectedRoi, 23.81);
});

test('ROI is unavailable when no investment cost exists', () => {
  assert.equal(calculateRoi(50, 0), null);
  assert.deepEqual(calculateVehicleResult(0, 0, 50), { cost: 0, profit: 50, roi: null });
});
test('stock without an asking price is excluded from projections', () => {
  const result = summarizeVehicleFinances(
    [{ id: 3, purchase_value: 80, sale_value: 0, status: 'Em Estoque' }],
    [],
    [{ vehicle_id: 3, amount: 5 }],
  );
  assert.equal(result.projectedProfit, 0);
  assert.equal(result.projectedRoi, null);
});
test('current month uses local calendar date', () => {
  assert.equal(currentMonthKey(new Date(2026, 0, 1, 0, 30)), '2026-01');
});
test('portfolio ROI is weighted by invested cost', () => {
  const result = summarizeVehicleFinances(
    [
      { id: 4, purchase_value: 100, sale_value: 0, status: 'Vendido' },
      { id: 5, purchase_value: 900, sale_value: 0, status: 'Vendido' },
    ],
    [
      { id: 40, vehicle_id: 4, sale_price: 150 },
      { id: 50, vehicle_id: 5, sale_price: 990 },
    ],
    [],
  );
  assert.equal(result.realizedCost, 1000);
  assert.equal(result.realizedProfit, 140);
  assert.equal(result.realizedRoi, 14);
});