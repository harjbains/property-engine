const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const crypto = require("node:crypto");

function bootApp(initialStore = {}) {
  const store = { ...initialStore };
  const elements = {};
  const dummyEl = (id = "") => {
    if (id && elements[id]) return elements[id];
    const el = {
      id,
      value: "",
      textContent: "",
      innerHTML: "",
      className: "",
      hidden: false,
      options: [],
      dataset: { panel: "properties" },
      style: { setProperty: () => {}, display: "" },
      classList: { toggle: () => {}, add: () => {}, remove: () => {} },
      querySelector: () => el,
      querySelectorAll: () => [],
      closest: () => null,
      insertBefore: () => {},
      insertAdjacentHTML: () => {},
      addEventListener: () => {},
      scrollIntoView: () => {},
      showModal: () => {},
      close: () => {},
      focus: () => {}
    };
    if (id) elements[id] = el;
    return el;
  };

  const sandbox = {
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
      clear: () => { Object.keys(store).forEach(k => delete store[k]); }
    },
    crypto,
    console,
    Math,
    Date,
    JSON,
    Number,
    String,
    Set,
    Map,
    Array,
    Object,
    Intl,
    document: {
      body: { appendChild: () => {} },
      getElementById: (id) => dummyEl(id),
      querySelector: (s) => dummyEl(s.replace(/^[#.]/, "")),
      querySelectorAll: () => [],
      createElement: (tag) => dummyEl(tag),
      addEventListener: () => {}
    },
    window: {},
    navigator: {}
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync("tax-engine.js", "utf8"), sandbox);
  vm.runInContext(fs.readFileSync("financial-controls.js", "utf8"), sandbox);
  vm.runInContext(fs.readFileSync("property-records.js", "utf8"), sandbox);
  vm.runInContext(fs.readFileSync("abratax-export.js", "utf8"), sandbox);
  vm.runInContext(fs.readFileSync("app.js", "utf8"), sandbox);

  return { sandbox, store };
}

test("bankStatementReconciliationV7 creates all 8 tenancies, verified bank dates, rent changes, and exact arrears as of 04/12/2026", () => {
  const { sandbox } = bootApp();
  const props = sandbox.state.properties;
  const income = sandbox.state.propertyIncome;

  // 4 active + 4 ended tenancies = 8 tenancies across 4 unique property addresses
  assert.equal(props.length, 8, "Should have 8 tenancies (4 active + 4 ended)");
  const uniqueAddresses = new Set(props.map(p => p.property));
  assert.deepEqual([...uniqueAddresses].sort(), [
    "35 Leslie Road",
    "5 Ranelagh Road",
    "524 Penn Road",
    "5a Ranelagh Road"
  ]);

  // 1. 524 Penn Road — Jennifer Powell
  const penn = props.find(p => p.property === "524 Penn Road" && !p.end);
  assert.equal(penn.tenant, "Jennifer Powell");
  assert.equal(penn.start, "2024-01-26");
  const pennStmt = sandbox.getTenantAnnualStatement(penn.id, 2026, "2026-12-04");
  assert.equal(pennStmt.openingBalance, 0, "Penn 2026 opening balance must be £0.00");
  assert.equal(pennStmt.totals.currentOutstanding, 2550, "Penn arrears as of 04/12/2026 must be £2,550 (Jun, Sep, Nov)");
  const unpaidPennMonths = Array.from(pennStmt.rows.filter(r => r.status === "Unpaid").map(r => r.month));
  assert.deepEqual(unpaidPennMonths, ["2026-06", "2026-09", "2026-11"]);
  const pennJan24 = income.find(x => x.propertyId === penn.id && x.period === "2024-01");
  assert.equal(pennJan24.date, "2024-01-23");
  const pennJan26 = income.find(x => x.propertyId === penn.id && x.period === "2026-01");
  assert.equal(pennJan26.date, "2026-01-23");

  // 2. 5 Ranelagh Road — Sava (Active) + C Chiper (Previous)
  const sava = props.find(p => p.property === "5 Ranelagh Road" && !p.end);
  assert.equal(sava.tenant, "Sava");
  assert.equal(sava.rent, 600);
  const savaStmt = sandbox.getTenantAnnualStatement(sava.id, 2026, "2026-12-04");
  assert.equal(savaStmt.openingBalance, 0, "Sava 2026 opening balance must be £0.00");
  assert.equal(savaStmt.totals.currentOutstanding, 0, "Sava must be up to date (£0.00 arrears)");
  assert.equal(income.find(x => x.propertyId === sava.id && x.period === "2026-04").date, "2026-04-13");

  const chiper = props.find(p => p.property === "5 Ranelagh Road" && p.tenant === "C Chiper");
  assert.equal(chiper.end, "2024-04-30");
  const chiperTotal = income.filter(x => x.propertyId === chiper.id).reduce((s, x) => s + x.amount, 0);
  assert.equal(chiperTotal, 5650, "C Chiper exact Zempler receipts total £5,650");

  // 3. 5a Ranelagh Road — M Kaur (Active) + Laone Kotlhao & D Abeynayaka (Previous)
  const mkaur = props.find(p => p.property === "5a Ranelagh Road" && !p.end);
  assert.equal(mkaur.tenant, "M Kaur");
  assert.equal(mkaur.rent, 550);
  const mkaurStmt = sandbox.getTenantAnnualStatement(mkaur.id, 2026, "2026-12-04");
  assert.equal(mkaurStmt.openingBalance, 0, "M Kaur 2026 opening balance must be £0.00");
  assert.equal(mkaurStmt.totals.currentOutstanding, 0, "M Kaur must be up to date (£0.00 arrears)");
  assert.equal(income.find(x => x.propertyId === mkaur.id && x.period === "2026-03").date, "2026-02-28");
  assert.equal(income.find(x => x.propertyId === mkaur.id && x.period === "2026-08").date, "2026-07-31");

  const laone = props.find(p => p.property === "5a Ranelagh Road" && p.tenant === "Laone Kotlhao");
  assert.equal(laone.end, "2025-03-31");
  const abey = props.find(p => p.property === "5a Ranelagh Road" && p.tenant === "D Abeynayaka");
  assert.equal(abey.end, "2023-09-30");

  // 4. 35 Leslie Road — Arias Camuendo / Viniak (Active) + Santosh Rani / G Singh (Previous)
  const leslieCur = props.find(p => p.property === "35 Leslie Road" && !p.end);
  assert.equal(leslieCur.tenant, "Arias Camuendo / Viniak");
  assert.equal(leslieCur.rent, 900);
  assert.equal(leslieCur.start, "2026-05-01");
  const leslieStmt = sandbox.getTenantAnnualStatement(leslieCur.id, 2026, "2026-12-04");
  assert.equal(leslieStmt.totals.currentOutstanding, 900, "Arias Camuendo / Viniak arrears must be £900 (Dec 2026 due 07/12/2026)");
  assert.deepEqual(Array.from(leslieStmt.rows.filter(r => r.status === "Unpaid").map(r => r.month)), ["2026-12"]);
  assert.equal(income.find(x => x.propertyId === leslieCur.id && x.period === "2026-08").date, "2026-08-05");

  const rani = props.find(p => p.property === "35 Leslie Road" && p.tenant === "Santosh Rani / G Singh");
  assert.equal(rani.start, "2023-05-01");
  assert.equal(rani.end, "2025-01-31");
  const raniStmt2025 = sandbox.getTenantAnnualStatement(rani.id, 2025, "2026-12-04");
  assert.equal(raniStmt2025.openingBalance, 0, "Santosh Rani / G Singh opening balance on 1 Jan 2025 must be £0.00 (rent £750->£850 respected)");
  assert.equal(raniStmt2025.totals.currentOutstanding, 0, "Santosh Rani / G Singh ended 31/01/2025 with £0.00 arrears");

  // Total overdue across entire arrearsSchedule as of 04/12/2026: Penn £2,550 + Leslie Dec £900 = £3,450
  const overdueTotal = sandbox.arrearsSchedule("2026-12-04")
    .filter(r => r.status === "Overdue" || r.status === "Part-paid")
    .reduce((s, r) => s + r.outstanding, 0);
  assert.equal(overdueTotal, 3450, "Total portfolio arrears as of 04/12/2026 must be £3,450 (Penn £2,550 + Leslie Dec £900)");
});

test("bankStatementReconciliationV7 upgrades legacy V6 state cleanly and tombstones replaced synthetic rows", () => {
  const legacyV6 = {
    version: 3,
    year: "2026-27",
    migrations: { cashflowRentReconciliationV6: true },
    properties: [
      { id: "old-leslie", property: "35 Leslie Road", tenant: "Santosh Rani", rent: 900, start: "2026-06-01", end: "" },
      { id: "old-penn", property: "524 Penn Road", tenant: "Jennifer Powell", rent: 850, start: "2025-04-26", end: "" },
      { id: "old-5", property: "5 Ranelagh Road", tenant: "Not entered", rent: 600, start: "2025-04-01", end: "" },
      { id: "old-5a", property: "5a Ranelagh Road", tenant: "Not entered", rent: 550, start: "2025-04-01", end: "" }
    ],
    propertyIncome: [
      { id: "stale-penn-jan", propertyId: "old-penn", date: "2026-01-26", amount: 850, period: "2026-01" },
      { id: "stale-leslie-25", propertyId: "old-leslie", date: "2025-05-01", amount: 850, period: "2025-05" }
    ],
    propertyExpenses: [
      { id: "exp-1", propertyId: "old-leslie", date: "2026-06-01", category: "Mortgage interest", amount: 301 }
    ],
    rentChanges: [],
    pension: [],
    payments: []
  };

  const { sandbox } = bootApp({ "tax-engine-v3": JSON.stringify(legacyV6) });

  assert.equal(sandbox.state.migrations.bankStatementReconciliationV7, true);
  assert.ok(sandbox.state.deletedIds["stale-penn-jan"], "Replaced synthetic Penn row must be tombstoned in deletedIds");
  assert.ok(sandbox.state.deletedIds["stale-leslie-25"], "Replaced stale Leslie row must be tombstoned in deletedIds");

  // Active IDs preserved so existing expenses remain attached
  const activeLeslie = sandbox.state.properties.find(p => p.id === "old-leslie");
  assert.equal(activeLeslie.tenant, "Arias Camuendo / Viniak");
  assert.equal(sandbox.state.propertyExpenses.find(e => e.id === "exp-1").propertyId, "old-leslie");
});

test("mergeDuplicateViniakTenancyV8 combines duplicate Viniak and Arias Camuendo / Viniak tenancies into one", () => {
  const dupState = {
    version: 3,
    year: "2026-27",
    migrations: { cashflowRentReconciliationV6: true, bankStatementReconciliationV7: true },
    properties: [
      { id: "leslie-arias", property: "35 Leslie Road", tenant: "Arias Camuendo / Viniak", rent: 900, start: "2026-05-01", end: "" },
      { id: "leslie-viniak-dup", property: "35 Leslie Road", tenant: "Viniak", tenantEmail: "viniak@example.com", deposit: 900, rent: 900, start: "2026-05-01", end: "" },
      { id: "tenancy-leslie-santosh-rani", property: "35 Leslie Road", tenant: "Santosh Rani / G Singh", rent: 850, start: "2023-05-01", end: "2025-01-31", settled: true }
    ],
    propertyIncome: [
      { id: "v7-leslie-cur-2026-06", propertyId: "leslie-arias", date: "2026-06-01", amount: 900, period: "2026-06" },
      { id: "dup-viniak-jun", propertyId: "leslie-viniak-dup", date: "2026-06-01", amount: 900, period: "2026-06" }
    ],
    propertyExpenses: [
      { id: "exp-viniak", propertyId: "leslie-viniak-dup", date: "2026-07-23", category: "Repairs", amount: 670 }
    ],
    rentChanges: [],
    pension: [],
    payments: []
  };

  const { sandbox } = bootApp({ "tax-engine-v3": JSON.stringify(dupState) });

  assert.equal(sandbox.state.migrations.bankStatementReconciliationV8, true);
  const leslieTenancies = sandbox.state.properties.filter(p => p.property === "35 Leslie Road");
  assert.equal(leslieTenancies.length, 2, "35 Leslie Road should have exactly 2 tenancies: combined active + Santosh Rani previous");

  const active = leslieTenancies.find(p => !p.end);
  assert.equal(active.id, "leslie-arias");
  assert.equal(active.tenant, "Arias Camuendo / Viniak");
  assert.equal(active.tenantEmail, "viniak@example.com", "Email copied from duplicate Viniak tenancy");
  assert.equal(active.deposit, 900, "Deposit copied from duplicate Viniak tenancy");

  assert.ok(sandbox.state.deletedIds["leslie-viniak-dup"], "Duplicate Viniak tenancy tombstoned for Supabase sync");
  assert.ok(sandbox.state.deletedIds["dup-viniak-jun"], "Duplicate Viniak receipt tombstoned for Supabase sync");
  assert.equal(sandbox.state.propertyExpenses.find(e => e.id === "exp-viniak").propertyId, "leslie-arias", "Expense re-linked to combined tenancy");
});
