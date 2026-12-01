const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const crypto = require("node:crypto");

test("property statement styles prevent Edit/Delete/Stmnt button clipping", () => {
  const css = fs.readFileSync("styles.css", "utf8");
  assert.ok(
    /\.records\s+\.tr\s+span:last-child\s*\{[^}]*overflow:\s*visible/.test(css),
    "Action cell (.records .tr span:last-child) must not clip buttons with overflow:hidden"
  );
  assert.ok(
    css.includes("#propertyIncomeTable .tr") && css.includes("minmax(164px, auto)"),
    "#propertyIncomeTable must allocate sufficient width for Edit/Delete/Stmnt actions"
  );
  assert.ok(
    css.includes("#propertyIncomeTable.is-master .tr"),
    "#propertyIncomeTable.is-master must define wide action column layout"
  );

  const html = fs.readFileSync("index.html", "utf8");
  assert.ok(
    html.includes('id="editIncomePeriodReceipts"'),
    "index.html must include #editIncomePeriodReceipts inside #editIncomeDialog"
  );
});

test("multi-receipt period: 5 Ranelagh Road £1,200 exposes both £600 receipts in Edit modal and deleting removes £600 credit", () => {
  const store = {};
  store["tax-engine-v3"] = JSON.stringify({
    version: 3,
    year: "2026-27",
    migrations: { cashflowRentReconciliationV6: true },
    properties: [
      { id: "prop-ranelagh5", property: "5 Ranelagh Road", tenant: "Tenant A", rent: 600, start: "2026-01-06", end: "" }
    ],
    propertyIncome: [
      { id: "r-jan", propertyId: "prop-ranelagh5", date: "2026-01-06", amount: 600, period: "2026-01", notes: "Jan rent" },
      { id: "r-feb", propertyId: "prop-ranelagh5", date: "2026-02-06", amount: 600, period: "2026-02", notes: "Feb rent" },
      { id: "r-mar-1", propertyId: "prop-ranelagh5", date: "2026-03-06", amount: 600, period: "2026-03", notes: "Mar rent" },
      { id: "r-mar-dup", propertyId: "prop-ranelagh5", date: "2026-03-01", amount: 600, period: "2026-03", notes: "Duplicate Mar rent" },
      { id: "r-apr", propertyId: "prop-ranelagh5", date: "2026-04-06", amount: 600, period: "2026-04", notes: "Apr rent" }
    ],
    propertyExpenses: [],
    rentChanges: [],
    pension: [],
    payments: []
  });

  const elementsById = {};
  const makeEl = (id = "") => ({
    id,
    value: "",
    textContent: "",
    innerHTML: "",
    hidden: true,
    options: [],
    elements: {
      id: { value: "" },
      propertyId: { value: "" },
      date: { value: "" },
      amount: { value: "" },
      period: { value: "" },
      notes: { value: "" }
    },
    insertBefore: () => {},
    dataset: { panel: "properties" },
    style: { setProperty: () => {} },
    classList: { toggle: () => {}, add: () => {}, remove: () => {} },
    querySelector: () => makeEl(),
    querySelectorAll: () => [],
    closest: () => null,
    insertAdjacentHTML: () => {},
    addEventListener: () => {},
    showModal: () => {},
    close: () => {}
  });
  const getEl = (sel) => {
    if (!elementsById[sel]) elementsById[sel] = makeEl(sel);
    return elementsById[sel];
  };

  const sandbox = {
    crypto,
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
      clear: () => {}
    },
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
      querySelector: (sel) => getEl(sel),
      querySelectorAll: () => [],
      addEventListener: () => {},
      createElement: () => ({ href: "", click: () => {}, value: "", textContent: "", remove: () => {} })
    },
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

  const prop = sandbox.state.properties.find(p => p.id === "prop-ranelagh5");
  const schedBefore = sandbox.getPropertyRentScheduleWithArrears(prop);
  const marBefore = schedBefore.find(r => r.period === "2026-03");
  assert.equal(marBefore.amountPaid, 1200, "Before removal, Mar 2026 shows £1,200");
  assert.equal(marBefore.cumulativeArrears, -600, "Before removal, Mar 2026 shows £600 credit");

  // Open Edit modal on first Mar receipt: both receipts must be exposed in #editIncomePeriodReceipts
  const opened = sandbox.populateEditIncomeModal("r-mar-1", "2026-03");
  assert.equal(opened, true);
  const listEl = getEl("#editIncomePeriodReceipts");
  assert.equal(listEl.hidden, false, "Multi-receipt panel must be visible when 2 receipts exist");
  assert.ok(listEl.innerHTML.includes("2 receipts recorded"), "Should announce 2 receipts recorded");
  assert.ok(listEl.innerHTML.includes('data-remove-period-receipt="r-mar-dup"'), "Should provide direct Remove action for duplicate receipt");

  // Delete duplicate receipt and re-check schedule
  sandbox.deleteAppRecord("propertyIncome", "r-mar-dup");
  assert.ok(sandbox.state.deletedIds["r-mar-dup"], "Tombstone must be recorded in state.deletedIds");

  const schedAfter = sandbox.getPropertyRentScheduleWithArrears(prop);
  const marAfter = schedAfter.find(r => r.period === "2026-03");
  const aprAfter = schedAfter.find(r => r.period === "2026-04");
  assert.equal(marAfter.amountPaid, 600, "After removal, Mar 2026 shows £600");
  assert.equal(marAfter.cumulativeArrears, 0, "After removal, Mar 2026 credit is cleared to £0.00");
  assert.equal(aprAfter.cumulativeArrears, 0, "After removal, Apr 2026 credit is cleared to £0.00");

  // Re-opening Edit modal now hides multi-receipt list
  sandbox.populateEditIncomeModal("r-mar-1", "2026-03");
  assert.equal(listEl.hidden, true, "Multi-receipt panel should hide once only 1 receipt remains");
});

test("supabase-sync: mergeAppStatePayload honors deletedIds tombstones and does not resurrect deleted receipts", () => {
  const { mergeAppStatePayload } = require("./supabase-sync.js");

  const local = {
    version: 3,
    savedAt: "2026-12-01T17:30:00Z",
    deletedIds: { "r-mar-dup": "2026-12-01T17:30:00Z" },
    properties: [{ id: "prop-ranelagh5", property: "5 Ranelagh Road" }],
    propertyIncome: [
      { id: "r-mar-1", propertyId: "prop-ranelagh5", date: "2026-03-06", amount: 600, period: "2026-03", createdAt: "2026-03-06T09:00:00Z" }
    ]
  };

  const remote = {
    version: 3,
    savedAt: "2026-12-01T17:00:00Z",
    properties: [{ id: "prop-ranelagh5", property: "5 Ranelagh Road" }],
    propertyIncome: [
      { id: "r-mar-1", propertyId: "prop-ranelagh5", date: "2026-03-06", amount: 600, period: "2026-03", createdAt: "2026-03-06T09:00:00Z" },
      { id: "r-mar-dup", propertyId: "prop-ranelagh5", date: "2026-03-01", amount: 600, period: "2026-03", createdAt: "2026-03-01T09:00:00Z" }
    ]
  };

  const merged = JSON.parse(mergeAppStatePayload(JSON.stringify(local), JSON.stringify(remote)));
  assert.equal(merged.propertyIncome.length, 1, "Deleted duplicate receipt must NOT be resurrected from remote");
  assert.equal(merged.propertyIncome[0].id, "r-mar-1");
  assert.equal(merged.deletedIds["r-mar-dup"], "2026-12-01T17:30:00Z");
});
