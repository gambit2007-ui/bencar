import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoData, deleteDemoClient, deleteDemoSale, deleteDemoVehicle, nextDemoId } from '../src/demoData';

test('demo starts with fictitious records and independent copies', () => {
  const first = createDemoData();
  const second = createDemoData();
  assert.equal(first.vehicles.length, 2);
  assert.equal(first.clients.length, 1);
  first.vehicles.pop();
  assert.equal(second.vehicles.length, 2);
  assert.equal(nextDemoId(second.vehicles), 3);
});

test('deleting a vehicle removes linked demo records and files', () => {
  const data = createDemoData();
  data.attachments.push({ id: 'a', owner: 'vehicle', owner_id: 2, name: 'a.pdf', type: 'application/pdf', size: 1 });
  data.attachments.push({ id: 'b', owner: 'checklist', owner_id: 1, name: 'b.jpg', type: 'image/jpeg', size: 1 });
  const next = deleteDemoVehicle(data, 2);
  assert.equal(next.vehicles.length, 1);
  assert.equal(next.sales.length, 0);
  assert.equal(next.expenses.length, 0);
  assert.deepEqual(next.attachments.map((file) => file.id), ['b']);
});

test('deleting a client preserves sales but removes personal linkage', () => {
  const data = createDemoData();
  data.attachments.push({ id: 'a', owner: 'client', owner_id: 1, name: 'a.pdf', type: 'application/pdf', size: 1 });
  const next = deleteDemoClient(data, 1);
  assert.equal(next.clients.length, 0);
  assert.equal(next.sales[0].client_id, null);
  assert.equal(next.attachments.length, 0);
});

test('deleting a sale returns the vehicle to stock', () => {
  const next = deleteDemoSale(createDemoData(), 1);
  assert.equal(next.sales.length, 0);
  assert.equal(next.vehicles.find((item) => item.id === 2)?.status, 'Em Estoque');
});
