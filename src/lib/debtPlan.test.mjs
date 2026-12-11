import test from "node:test";
import assert from "node:assert/strict";
import { simulateDebtPlan } from "./debtPlan.mjs";

test("an empty debt list is already paid off", () => {
  assert.deepEqual(simulateDebtPlan([], "avalanche", 0), {
    possible: true,
    months: 0,
    totalInterest: 0,
    items: [],
    horizonExceeded: false,
  });
});

test("zero-balance debts do not create a repayment period", () => {
  const result = simulateDebtPlan([
    { id: "paid", name: "Paid off", current_balance_minor: 0, minimum_payment_minor: 500, apr_basis_points: 1200 },
  ], "avalanche", 0);
  assert.equal(result.possible, true);
  assert.equal(result.months, 0);
  assert.equal(result.totalInterest, 0);
  assert.equal(result.items[0].paidOffMonth, 0);
});

test("invalid debt amounts and extra payments are rejected", () => {
  const debt = [{ id: "a", current_balance_minor: 1000, minimum_payment_minor: 100, apr_basis_points: 1200 }];
  assert.equal(simulateDebtPlan([{ ...debt[0], current_balance_minor: -1 }], "avalanche", 0).invalid, true);
  assert.equal(simulateDebtPlan(debt, "avalanche", -1).invalid, true);
  assert.equal(simulateDebtPlan(debt, "avalanche", 1.5).invalid, true);
});

test("snowball prioritizes the smallest balance while avalanche prioritizes APR", () => {
  const debts = [
    { id: "small-low-apr", name: "Small low APR", current_balance_minor: 10000, minimum_payment_minor: 0, apr_basis_points: 0 },
    { id: "large-high-apr", name: "Large high APR", current_balance_minor: 20000, minimum_payment_minor: 0, apr_basis_points: 2400 },
  ];
  const snowball = simulateDebtPlan(debts, "snowball", 15000);
  const avalanche = simulateDebtPlan(debts, "avalanche", 15000);

  assert.equal(snowball.possible, true);
  assert.equal(avalanche.possible, true);
  assert.equal(snowball.items.find((item) => item.id === "small-low-apr").paidOffMonth, 1);
  assert.notEqual(avalanche.items.find((item) => item.id === "small-low-apr").paidOffMonth, 1);
  assert.equal(avalanche.items.find((item) => item.id === "large-high-apr").paidOffMonth, 1);
});

test("a plan that cannot amortize within the simulation horizon is reported as such", () => {
  const result = simulateDebtPlan([
    { id: "a", name: "No payment", current_balance_minor: 10000, minimum_payment_minor: 0, apr_basis_points: 120000 },
  ], "avalanche", 0);
  assert.equal(result.possible, false);
  assert.equal(result.months, null);
  assert.equal(result.totalInterest, null);
  assert.equal(result.horizonExceeded, true);
});
