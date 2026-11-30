const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const crypto = require("node:crypto");

test("properties section has Master View, dynamic property tabs, and Annual Breakdown with critical DOM IDs preserved", () => {
  const html = fs.readFileSync("index.html", "utf8");

  // Tab bar container exists
  assert.ok(html.includes('id="propertyTabBar"'), "propertyTabBar container exists");

  // Default active tab is Master View
  assert.ok(html.includes('data-property-tab="master"'), "master tab exists");
  assert.ok(html.includes('class="active" data-property-tab="master"'), "master tab is default active");
  assert.ok(html.includes('data-property-tab="annual"'), "annual breakdown tab exists");

  // Critical IDs preserved for rent statement & expenses
  assert.ok(html.includes('id="propertyIncomeTable"'), "propertyIncomeTable exists");
  assert.ok(html.includes('id="propertyExpenseTable"'), "propertyExpenseTable exists");
  assert.ok(html.includes('id="propertyIncomeFilter"'), "propertyIncomeFilter exists");
  assert.ok(html.includes('id="propertyIncomeDateFilter"'), "propertyIncomeDateFilter exists");
  assert.ok(html.includes('id="propertyExpenseDateFilter"'), "propertyExpenseDateFilter exists");
  assert.ok(html.includes('id="singlePropertyTenancyCard"'), "singlePropertyTenancyCard exists");

  // Edit dialogs for both rent and expenses exist
  assert.ok(html.includes('id="incomeDialog"'), "incomeDialog modal exists");
  assert.ok(html.includes('id="editIncomeDialog"'), "editIncomeDialog modal exists");
  assert.ok(html.includes('id="expenseDialog"'), "expenseDialog modal exists");
  assert.ok(html.includes('id="editExpenseDialog"'), "editExpenseDialog modal exists");

  // Critical IDs preserved for backwards compatibility and tests
  assert.ok(html.includes('id="propertyLedgerMonthControls"'), "propertyLedgerMonthControls exists");
  assert.ok(html.includes('id="arrearsTable"'), "arrearsTable exists");
  assert.ok(html.includes('id="arrearsMetrics"'), "arrearsMetrics exists");
  assert.ok(html.includes('id="arrearsPropertyFilter"'), "arrearsPropertyFilter exists");
  assert.ok(html.includes('id="propertyMetrics"'), "propertyMetrics exists");
  assert.ok(html.includes('id="propertyTable"'), "propertyTable exists");
  assert.ok(html.includes('id="rentHistoryTable"'), "rentHistoryTable exists");

  // Critical IDs preserved in annual panel
  assert.ok(html.includes('id="propertySummaryTable"'), "propertySummaryTable exists");
  assert.ok(html.includes('id="propertySummaryMetrics"'), "propertySummaryMetrics exists");
  assert.ok(html.includes('id="propertySummaryYear"'), "propertySummaryYear exists");
  assert.ok(html.includes('id="propertySummaryFilter"'), "propertySummaryFilter exists");

  // Tenant statement modal exists and is B&W styled
  assert.ok(html.includes('id="tenantStatementDialog"'), "tenantStatementDialog exists");
  const css = fs.readFileSync("styles.css", "utf8");
  assert.ok(css.includes("Tenant Rent Statement - Monochrome B&W Style"), "tenant statement is styled in B&W");
});

test("app.js exports setPropertyTab and generates dynamic tabs for each property in DB", () => {
  const store = {};
  const mockLocalStorage = {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear: () => {}
  };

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
    localStorage: mockLocalStorage,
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
      getElementById: (id) => dummyEl(id),
      querySelector: (s) => dummyEl(s.replace(/^[#.]/, "")),
      querySelectorAll: () => [],
      createElement: (tag) => dummyEl(tag),
      addEventListener: () => {}
    },
    window: {}
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  // Load scripts
  vm.runInNewContext(fs.readFileSync("tax-engine.js", "utf8"), sandbox);
  vm.runInNewContext(fs.readFileSync("financial-controls.js", "utf8"), sandbox);
  vm.runInNewContext(fs.readFileSync("property-records.js", "utf8"), sandbox);
  vm.runInNewContext(fs.readFileSync("abratax-export.js", "utf8"), sandbox);
  vm.runInNewContext(fs.readFileSync("app.js", "utf8"), sandbox);

  assert.equal(typeof sandbox.setPropertyTab, "function", "setPropertyTab is defined");
  assert.equal(typeof sandbox.renderPropertyTables, "function", "renderPropertyTables is defined");

  // Call renderPropertyTables
  sandbox.renderPropertyTables();

  const tabBar = dummyEl("propertyTabBar");
  assert.ok(tabBar.innerHTML.includes("Master View"), "Tab bar includes Master View");
  assert.ok(tabBar.innerHTML.includes("Annual Breakdown"), "Tab bar includes Annual Breakdown");

  // Verify tab created for each property in DB
  const properties = sandbox.state.properties;
  assert.ok(properties.length >= 3, "State has properties in DB");
  for (const p of properties) {
    assert.ok(tabBar.innerHTML.includes(p.property), `Tab bar includes tab for ${p.property}`);
  }

  // Switch to single property tab
  const prop1 = properties[0];
  sandbox.setPropertyTab(`prop-${prop1.id}`);
  sandbox.renderPropertyTables();

  // Annual breakdown includes rents received
  const breakdown = sandbox.getPropertyMonthlyBreakdown("2026-27");
  assert.ok("rentReceived" in breakdown.totals, "Totals includes rentReceived");
  assert.ok("rentDue" in breakdown.totals, "Totals includes rentDue");
  assert.ok(breakdown.rows.length === 12);
  assert.ok("rentReceived" in breakdown.rows[0], "Row includes rentReceived");
  assert.ok("rentDue" in breakdown.rows[0], "Row includes rentDue");
});
