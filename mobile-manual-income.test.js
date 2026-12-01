const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const crypto = require("node:crypto");

function loadQuickSpendHelpers(initialStorage = {}) {
  const code = fs.readFileSync("quick-spend.js", "utf8");
  const storage = { ...initialStorage };

  const context = {
    crypto,
    localStorage: {
      getItem: (k) => (k in storage ? storage[k] : null),
      setItem: (k, v) => { storage[k] = String(v); },
      removeItem: (k) => { delete storage[k]; }
    },
    currentMonth: "2026-12",
    CASHFLOW_KEY_PREFIX: "tax-engine-cashflow-",
    TAX_WORKSPACE_MONTH: "2026-04",
    DEFAULT_BANK_ACCOUNT: "lloyds",
    num: (v) => Math.max(0, Number(v) || 0),
    uid: () => crypto.randomUUID(),
    todayIso: () => "2026-12-01",
    JSON,
    Date,
    String,
    Number,
    Math,
    Array,
    Object
  };
  vm.createContext(context);

  const fns = [
    code.match(/function cashflowKey\(month\)[^\r\n]*/)[0],
    code.match(/function emptyCashflow\(month\)[^\r\n]*/)[0],
    code.match(/function formatCashDate[\s\S]*?return s;\s*\}/)[0],
    code.match(/function loadCashflow\(month\)[\s\S]*?return base;\s*\}/)[0],
    code.match(/function saveCashflow\(x\)[\s\S]*?JSON\.stringify\(x\)\);\s*\}/)[0],
    code.match(/function addMobileManualIncome[\s\S]*?return \{ cashflow: x, item \};\s*\}/)[0]
  ];

  vm.runInContext(fns.join("\n"), context);
  return { context, storage };
}

test("mobile cashflow UI exposes manual income tab and form controls", () => {
  const html = fs.readFileSync("quick-spend.html", "utf8");
  assert.ok(html.includes('id="btnTabIncome"'), "Income tab button must exist");
  assert.ok(html.includes('id="mobileIncomeForm"'), "Manual income form must exist");
  assert.ok(html.includes('id="incomeDescription"'), "Income description input must exist");
  assert.ok(html.includes('id="incomeAmount"'), "Income amount input must exist");
  assert.ok(html.includes('id="incomeDay"'), "Income date input must exist");
  assert.ok(html.includes('id="incomeStatus"'), "Income status select must exist");
  assert.ok(html.includes('id="incomeCategory"'), "Income category select must exist");
  assert.ok(html.includes('id="btnSubmitIncome"'), "Income submit button must exist");

  const js = fs.readFileSync("quick-spend.js", "utf8");
  assert.ok(js.includes('all("[data-type-filter]")'), "Pending filter pill listener must be scoped to [data-type-filter]");
  assert.ok(js.includes('by("#mobileIncomeForm")'), "quick-spend.js must bind #mobileIncomeForm");
});

test("mobile manual income: Received income adds ledger entry and credits Lloyds balance", () => {
  const { context, storage } = loadQuickSpendHelpers({
    "tax-engine-cashflow-2026-12": JSON.stringify({
      month: "2026-12",
      bank: 1000,
      bankAccounts: { zempler: 0, lloyds: 1000 },
      fixed: [],
      spending: [],
      income: []
    })
  });

  const result = context.addMobileManualIncome("2026-12", {
    description: "Uber weekly payout",
    amount: 425.5,
    date: "2026-12-01",
    status: "Received",
    category: "Uber",
    notes: "Week 48"
  });

  assert.ok(result && result.item, "Should return created income item");
  assert.equal(result.item.description, "Uber weekly payout");
  assert.equal(result.item.date, "1 Dec");
  assert.equal(result.item.expected, 425.5);
  assert.equal(result.item.actual, 425.5);
  assert.equal(result.item.status, "Received");
  assert.equal(result.item.category, "Uber");
  assert.equal(result.item.treatment, "cashflow");
  assert.equal(result.item.section, "ledger");
  assert.equal(result.item.account, "lloyds");
  assert.equal(result.item.notes, "Week 48");

  const saved = JSON.parse(storage["tax-engine-cashflow-2026-12"]);
  assert.equal(saved.income.length, 1);
  assert.equal(saved.bankAccounts.lloyds, 1425.5);
  assert.equal(saved.bank, 1425.5);
  assert.equal(saved.sourceDevice, "mobile");
});

test("mobile manual income: Expected income adds pending entry without changing bank balance", () => {
  const { context, storage } = loadQuickSpendHelpers({
    "tax-engine-cashflow-2026-12": JSON.stringify({
      month: "2026-12",
      bank: 1000,
      bankAccounts: { zempler: 0, lloyds: 1000 },
      fixed: [],
      spending: [],
      income: []
    })
  });

  const result = context.addMobileManualIncome("2026-12", {
    description: "BT Pension",
    amount: 691.2,
    date: "2026-12-15",
    status: "Expected",
    category: "Pension",
    notes: "Monthly pension"
  });

  assert.ok(result && result.item);
  assert.equal(result.item.date, "15 Dec");
  assert.equal(result.item.expected, 691.2);
  assert.equal(result.item.actual, null);
  assert.equal(result.item.status, "Expected");
  assert.equal(result.item.treatment, "pension_income");

  const saved = JSON.parse(storage["tax-engine-cashflow-2026-12"]);
  assert.equal(saved.income.length, 1);
  assert.equal(saved.bankAccounts.lloyds, 1000);
  assert.equal(saved.bank, 1000);
});

test("mobile manual income: maps Room Rent and Transfer treatments and rejects invalid input", () => {
  const { context, storage } = loadQuickSpendHelpers({
    "tax-engine-cashflow-2026-12": JSON.stringify({
      month: "2026-12",
      bank: 500,
      bankAccounts: { zempler: 0, lloyds: 500 },
      fixed: [],
      spending: [],
      income: []
    })
  });

  const invalid1 = context.addMobileManualIncome("2026-12", { description: "   ", amount: 50 });
  const invalid2 = context.addMobileManualIncome("2026-12", { description: "Refund", amount: 0 });
  assert.equal(invalid1, null);
  assert.equal(invalid2, null);

  const roomRes = context.addMobileManualIncome("2026-12", {
    description: "Front room",
    amount: 400,
    date: "2026-12-03",
    status: "Received",
    category: "Room Rent"
  });
  assert.equal(roomRes.item.treatment, "room_rent");

  const transferRes = context.addMobileManualIncome("2026-12", {
    description: "Savings top-up",
    amount: 200,
    date: "2026-12-04",
    status: "Received",
    category: "Transfer"
  });
  assert.equal(transferRes.item.treatment, "transfer");

  const saved = JSON.parse(storage["tax-engine-cashflow-2026-12"]);
  assert.equal(saved.income.length, 2);
  assert.equal(saved.bankAccounts.lloyds, 1100);
});
