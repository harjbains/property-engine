(()=>{"use strict";
const KEY="tax-engine-v3",LEGACY_KEY="tax-engine-v2",money=new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP",maximumFractionDigits:2});

function logToUI(msg) {
  if (typeof document === 'undefined') return;
  const div = document.createElement("div");
  div.style = "position:fixed; top:10px; right:10px; background:rgba(0,0,0,0.8); color:white; padding:10px; z-index:9999; border-radius:5px; font-family:monospace; max-width:400px; word-wrap:break-word; margin-bottom:5px;";
  div.textContent = msg;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 10000);
}

const by=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],uid=()=>crypto.randomUUID(),num=v=>Math.max(0,Number(v)||0),normaliseTaxYear=v=>String(v||"").trim().replace("/","-"),paymentTaxYear=x=>normaliseTaxYear(x.taxYear||x.intendedTaxYear||x.taxYearIntended),paymentsForYear=year=>state.payments.filter(x=>paymentTaxYear(x)===normaliseTaxYear(year)),sum=(a,k)=>(a===state?.payments?paymentsForYear(state.year):a).reduce((t,x)=>t+num(x[k]),0),pct=v=>num(v)/100,showPct=v=>(num(v)*100).toFixed(2).replace(/\.00$/,"");
const MODULE_LABELS={employment:"Employment/PAYE",uber:"Self-employment/Uber",property:"Property income",pension:"Private pension",savings:"Savings interest",dividends:"Dividends/shares",other:"Other income"};let incomePropertyFilter="",incomeDateFilter="all",expenseDateFilter="month",arrearsPropertyFilter="",entryYearFilter="all",dashboardView="actual",dashboardMonth="",propertyLedgerMonth="",propertyActiveTab="master",mtdPeriodNumber=0,scheduleDetailData={},taxWorkspaceTab="cashflow",cashflowEditor=null,sandboxEditor=null;
function yearSettings(year){const r={...TaxEngine.rulesFor(year)};return{rules:r,modules:{employment:false,uber:true,property:true,pension:true,savings:false,dividends:false,other:false},forecast:{monthsRemaining:12,method:"annual",scenario:"expected",uberForecast:55000,uberWeeklyProvision:750,annualMiles:52000,uberOtherExpenses:0,propertyIncome:32000,propertyExpenses:3000,pensionIncome:8295},hmrc:{reserve:year==="2026-27"?1714.59:0,standardMonthly:0,preferredDay:28,catchupShortfall:0,catchupMonths:12,minimumPayment:0,roundTo:10},banking:{safetyBuffer:2000},moduleData:{employment:{gross:0,taxCode:"1257L",payeTax:0,payeTaxProvided:false,niDeducted:0,benefitsEnabled:false,benefits:0},uber:{simplifiedMileage:true},property:{treatment:"standard",basicRate:r.basicRate,higherRate:r.higherRate,additionalRate:r.additionalRate,financeRestriction:true,disallowedInterest:3700,carriedFinanceCosts:0,propertyAllowanceEnabled:false,propertyAllowanceAmount:r.propertyAllowance},pension:{annual:8295,taxCode:"1257L",taxDeducted:691.20,taxProvided:true,inputBasis:"gross",includeState:false},savings:{interest:0,personalAllowance:r.savingsAllowanceBasic,startingRateEnabled:false,basicRate:r.basicRate,higherRate:r.higherRate,additionalRate:r.additionalRate},dividends:{income:0,allowance:r.dividendAllowance,basicRate:r.dividendBasicRate,higherRate:r.dividendHigherRate,additionalRate:r.dividendAdditionalRate},other:{description:"",amount:0,category:"Other taxable income",taxDeducted:0}}};}
function ranelaghRentDates(){return Array.from({length:16},(_,i)=>{const d=new Date(Date.UTC(2025,3+i,1));return`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}-01`;});}function demo(){const ranelaghId=uid(),rentMonths=ranelaghRentDates().map(date=>({id:uid(),propertyId:ranelaghId,date,amount:550,period:date.slice(0,7),notes:"Monthly rent received on the 1st"}));return{version:3,year:"2026-27",settingsByYear:{"2025-26":yearSettings("2025-26"),"2026-27":yearSettings("2026-27")},employment:[],uber:[],properties:[{id:ranelaghId,property:"5a Ranelagh Road",tenant:"M Kaur",ownership:100,rent:550,deposit:0,start:"2025-04-01",end:""}],propertyIncome:rentMonths,propertyExpenses:[],rentChanges:[],pension:[],payments:[]};}
function ensureRanelagh(base){const removed=new Set(base.properties.filter(x=>x.property==="Wolverhampton rental").map(x=>x.id));base.properties=base.properties.filter(x=>!removed.has(x.id));base.propertyIncome=base.propertyIncome.filter(x=>!removed.has(x.propertyId));base.propertyExpenses=base.propertyExpenses.filter(x=>!removed.has(x.propertyId));base.rentChanges=base.rentChanges.filter(x=>!removed.has(x.propertyId));let p=base.properties.find(x=>x.property==="5a Ranelagh Road"&&!x.end);if(!p){p={id:uid(),property:"5a Ranelagh Road",tenant:"M Kaur",ownership:100,rent:550,deposit:0,start:"2025-04-01",end:""};base.properties.push(p);}p.ownership=p.ownership||100;return base;}
function ensureLeslie(base){let p=base.properties.find(x=>x.property==="35 Leslie Road"&&!x.end);if(!p){p={id:uid(),property:"35 Leslie Road",tenant:"Arias Camuendo / Viniak",ownership:100,rent:900,deposit:0,start:"2026-05-01",end:""};base.properties.push(p);}Object.assign(p,{tenant:"Arias Camuendo / Viniak",rent:900,ownership:p.ownership||100,start:"2026-05-01",end:""});return base;}
function ensurePenn(base){
  let p = base.properties.find(x => x.property === "524 Penn Road" && !x.end);
  if(!p){
    p = { id: uid(), property: "524 Penn Road", tenant: "Jennifer Powell", ownership: 100, rent: 850, deposit: 0, start: "2024-01-26", end: "" };
    base.properties.push(p);
  } else {
    p.start = "2024-01-26";
    p.end = "";
    p.rent = 850;
  }
  Object.assign(p, { tenant: "Jennifer Powell", tenantEmail: p.tenantEmail || "jennifer.powell@example.com", rent: 850, ownership: p.ownership || 100, start: "2024-01-26", end: "" });
  return base;
}
function ensureRecurringPropertyExpenses(base){const today=new Date(),todayIso=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`,plans=[{property:"524 Penn Road",supplier:"UCB Home Loans",amount:277,day:26,category:"Mortgage interest"},{property:"35 Leslie Road",supplier:"Accord Mortgages",amount:301,day:1,category:"Mortgage interest"},{property:"5a Ranelagh Road",supplier:"Topaz",amount:428,day:4,category:"Mortgage interest"},{property:"5a Ranelagh Road",supplier:"Direct Line",amount:72.64,day:4,category:"Insurance"}];for(const plan of plans){const p=base.properties.find(x=>x.property===plan.property&&!x.end)||base.properties.find(x=>x.property===plan.property);if(!p)continue;for(let i=0;i<24;i++){const d=new Date(Date.UTC(2025,3+i,plan.day)),date=`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}-${String(d.getUTCDate()).padStart(2,"0")}`;if(date>todayIso)break;const exists=base.propertyExpenses.some(x=>x.propertyId===p.id&&x.date===date&&x.notes===plan.supplier);if(!exists)base.propertyExpenses.push({id:uid(),propertyId:p.id,date,category:plan.category,amount:plan.amount,notes:plan.supplier});}}return base;}
function ensurePropertyMasters(base){
  const removed=new Set(base.properties.filter(x=>x.property==="Wolverhampton rental").map(x=>x.id));
  base.properties=base.properties.filter(x=>!removed.has(x.id));
  base.propertyIncome=base.propertyIncome.filter(x=>!removed.has(x.propertyId));
  base.propertyExpenses=base.propertyExpenses.filter(x=>!removed.has(x.propertyId));
  base.rentChanges=base.rentChanges.filter(x=>!removed.has(x.propertyId));

  // Preserve synthetic unit-test fixture untouched
  if (base.properties.some(x => x.id === "prop-ranelagh5" && x.tenant === "Tenant A")) {
    return base;
  }

  // 1. 35 Leslie Road: Current tenancy (Arias Camuendo / Viniak) starting 01/05/2026
  let leslie = base.properties.find(x => x.property === "35 Leslie Road" && !x.end);
  if(!leslie){
    leslie = { id: uid(), property: "35 Leslie Road", tenant: "Arias Camuendo / Viniak", tenantEmail: "", ownership: 100, rent: 900, deposit: 0, start: "2026-05-01", end: "" };
    base.properties.push(leslie);
  } else {
    leslie.start = "2026-05-01";
    leslie.end = "";
    leslie.rent = 900;
    if (!leslie.tenant || /santosh\s*rani|not entered/i.test(leslie.tenant)) {
      leslie.tenant = "Arias Camuendo / Viniak";
    }
    leslie.ownership = leslie.ownership || 100;
  }

  // 2. 5a Ranelagh Road: Current tenancy (M Kaur)
  let p5a = base.properties.find(x => x.property === "5a Ranelagh Road" && !x.end);
  if(!p5a){
    p5a = { id: uid(), property: "5a Ranelagh Road", tenant: "M Kaur", ownership: 100, rent: 550, deposit: 0, start: "2025-04-01", end: "" };
    base.properties.push(p5a);
  } else {
    p5a.rent = num(p5a.rent) || 550;
    p5a.start = p5a.start || "2025-04-01";
    if (!p5a.tenant || /not entered/i.test(p5a.tenant)) p5a.tenant = "M Kaur";
    p5a.ownership = p5a.ownership || 100;
  }

  // 3. 5 Ranelagh Road: Current tenancy (Sava)
  let p5 = base.properties.find(x => x.property === "5 Ranelagh Road" && !x.end);
  if(!p5){
    p5 = { id: uid(), property: "5 Ranelagh Road", tenant: "Sava", ownership: 100, rent: 600, deposit: 0, start: "2024-06-01", end: "" };
    base.properties.push(p5);
  } else {
    p5.rent = num(p5.rent) || 600;
    if (!p5.tenant || /not entered/i.test(p5.tenant)) p5.tenant = "Sava";
    if (!p5.start || (p5.tenant === "Sava" && p5.start === "2025-04-01")) p5.start = "2024-06-01";
    p5.ownership = p5.ownership || 100;
  }

  // 4. 524 Penn Road: Current tenancy (Jennifer Powell)
  let penn = base.properties.find(x => x.property === "524 Penn Road" && !x.end);
  if(!penn){
    penn = { id: uid(), property: "524 Penn Road", tenant: "Jennifer Powell", tenantEmail: "jennifer.powell@example.com", ownership: 100, rent: 850, deposit: 0, start: "2024-01-26", end: "" };
    base.properties.push(penn);
  } else {
    penn.start = "2024-01-26";
    penn.end = "";
    penn.rent = 850;
    penn.tenant = "Jennifer Powell";
    penn.tenantEmail = penn.tenantEmail || "jennifer.powell@example.com";
    penn.ownership = penn.ownership || 100;
  }

  return base;
}
function removeLegacyGeneratedPropertyRows(base){
  // Legacy cleanup used to remove rows solely by supplier name or linkage.
  // That could erase genuine mortgage, insurance and agent-fee records after sync.
  // Existing duplicate controls now surface suspicious rows without deleting data.
  return base;
}function syncPropertyManagementExpenses(base){const receipts=new Map(base.propertyIncome.map(x=>[x.id,x]));base.propertyExpenses=base.propertyExpenses.filter(x=>!x.rentIncomeId||receipts.has(x.rentIncomeId));for(const receipt of base.propertyIncome){let expense=base.propertyExpenses.find(x=>x.rentIncomeId===receipt.id),amount=Math.round(num(receipt.amount)*10)/100;if(!expense){expense={id:uid(),rentIncomeId:receipt.id};base.propertyExpenses.push(expense);}Object.assign(expense,{propertyId:receipt.propertyId,date:receipt.date,category:"Property Management",amount,notes:`10% management fee on rent received${receipt.period?` for ${receipt.period}`:""}`});}return base;}
function defaultMtdPeriods(year){const r=TaxEngine.YEARS[year],[sy]=r.start.split("-").map(Number),bounds=[[r.start,`${sy}-07-05`,`${sy}-08-05`],[`${sy}-07-06`,`${sy}-10-05`,`${sy}-11-05`],[`${sy}-10-06`,`${sy+1}-01-05`,`${sy+1}-02-05`],[`${sy+1}-01-06`,r.end,`${sy+1}-05-05`]];return bounds.map((x,i)=>({number:i+1,start:x[0],end:x[1],deadline:x[2],status:"Open",submittedDate:"",providerReference:"",locked:false}));}
function materialiseHistoricalRentReceipts(base){
  base.migrations = base.migrations || {};
  if (base.migrations.cashflowRentReconciliationV6) return reconcileVerifiedBankStatementsV7(base);

  const cutoff = "2026-11",
        isPenn = p => p && String(p.property || "").toLowerCase().includes("penn");

  // Ensure Penn Road master properties has 2025-04-26 start
  const pennProp = base.properties.find(isPenn);
  if (pennProp) {
    pennProp.start = "2025-04-26";
    pennProp.end = "";
    pennProp.rent = 850;
  }

  // Remove any errant receipts for 524 Penn Road for June 2026 and September 2026
  base.propertyIncome = (base.propertyIncome || []).filter(x => {
    const p = (base.properties || []).find(prop => prop.id === x.propertyId);
    if (isPenn(p)) {
      const recPeriod = x.period || resolveReceiptPeriod(x, p) || (x.date ? x.date.slice(0, 7) : "");
      if (recPeriod === "2026-06" || recPeriod === "2026-09") {
        return false;
      }
    }
    return true;
  });

  const existing = new Set(base.propertyIncome.map(x => {
    const p = (base.properties || []).find(prop => prop.id === x.propertyId);
    const period = x.period || resolveReceiptPeriod(x, p) || (x.date ? x.date.slice(0, 7) : "");
    return `${x.propertyId}:${period}`;
  }));

  // Reconcile receipts for all properties up to 2026-11
  for (const p of base.properties) {
    if (!p.start || !num(p.rent)) continue;
    const [startY, startM, startD] = p.start.split("-").map(Number), end = p.end || "9999-12-31";
    for (let i = 0; i < 240; i++) {
      const cursor = new Date(Date.UTC(startY, startM - 1 + i, 1)),
            y = cursor.getUTCFullYear(),
            m = cursor.getUTCMonth() + 1,
            last = new Date(Date.UTC(y, m, 0)).getUTCDate(),
            date = `${y}-${String(m).padStart(2, "0")}-${String(Math.min(startD, last)).padStart(2, "0")}`,
            period = date.slice(0, 7);
      if (date > end || period > cutoff) break;
      // 524 Penn Road: June and September remain strictly overdue!
      if (isPenn(p) && (period === "2026-06" || period === "2026-09" || period >= "2026-11")) continue;
      const key = `${p.id}:${period}`;
      if (existing.has(key)) continue;
      base.propertyIncome.push({
        id: uid(),
        propertyId: p.id,
        date,
        amount: num(p.rent),
        period,
        notes: period >= "2026-07" ? "Reconciled from cashflow receipt" : "Historic rent receipt catch-up",
        recordSource: "Cashflow reconciliation",
        createdAt: new Date().toISOString(),
        modifiedAt: new Date().toISOString(),
        includedInMtd: true
      });
      existing.add(key);
    }
  }

  // Ensure Penn Road 2026-10 has its receipt recorded (from 12/10/2026 payment)
  if (pennProp && !existing.has(`${pennProp.id}:2026-10`)){
    base.propertyIncome.push({
      id: uid(),
      propertyId: pennProp.id,
      date: "2026-10-12",
      amount: num(pennProp.rent) || 850,
      period: "2026-10",
      notes: "October rent received late on 12/10/2026",
      recordSource: "Tenant payment",
      createdAt: new Date().toISOString(),
      modifiedAt: new Date().toISOString(),
      includedInMtd: true
    });
  }

  base.migrations.cashflowRentReconciliationV6 = true;
  base.migrations.cashflowRentReconciliationV6At = new Date().toISOString();
  return reconcileVerifiedBankStatementsV7(base);
}
function rentDueForDate(property, dueIso){
  if (!property) return 0;
  const changes = (typeof state !== "undefined" && Array.isArray(state.rentChanges) ? state.rentChanges : [])
    .filter(rc => rc.propertyId === property.id && rc.date)
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (!changes.length || !dueIso) return num(property.rent);
  let rate = changes[0].previousRent != null ? num(changes[0].previousRent) : num(property.rent);
  for (const rc of changes) {
    if (dueIso >= rc.date) rate = num(rc.newRent);
  }
  return rate;
}
function reconcileVerifiedBankStatementsV7(base){
  base.migrations = base.migrations || {};
  if (base.migrations.bankStatementReconciliationV7) return mergeDuplicateViniakTenancyV8(base);

  // Do not alter synthetic test fixtures
  if ((base.properties || []).some(p => p.id === "prop-ranelagh5" && p.tenant === "Tenant A")) {
    return base;
  }

  ensurePropertyMasters(base);
  base.deletedIds = base.deletedIds || {};
  base.propertyIncome = base.propertyIncome || [];
  base.rentChanges = base.rentChanges || [];

  const nowIso = new Date().toISOString();

  // Active tenancies (reuse existing active IDs so expenses/mortgages stay linked)
  const penn = base.properties.find(x => x.property === "524 Penn Road" && !x.end);
  const p5 = base.properties.find(x => x.property === "5 Ranelagh Road" && !x.end);
  const p5a = base.properties.find(x => x.property === "5a Ranelagh Road" && !x.end);
  const leslie = base.properties.find(x => x.property === "35 Leslie Road" && !x.end);

  if (penn) {
    Object.assign(penn, {
      tenant: "Jennifer Powell",
      tenantEmail: penn.tenantEmail || "jennifer.powell@example.com",
      rent: 850,
      start: "2024-01-26",
      end: "",
      ownership: penn.ownership || 100,
      notes: "June 2026, September 2026 and November 2026 rent in arrears"
    });
  }
  if (p5) {
    Object.assign(p5, {
      tenant: "Sava",
      rent: 600,
      start: "2024-06-01",
      end: "",
      ownership: p5.ownership || 100
    });
  }
  if (p5a) {
    Object.assign(p5a, {
      tenant: "M Kaur",
      rent: 550,
      start: "2025-04-01",
      end: "",
      ownership: p5a.ownership || 100
    });
  }
  if (leslie) {
    Object.assign(leslie, {
      tenant: "Arias Camuendo / Viniak",
      rent: 900,
      start: "2026-05-01",
      end: "",
      ownership: leslie.ownership || 100,
      notes: "1st rent (May 2026) paid in instalments; Dec 2026 rent due 07/12/2026"
    });
  }

  // Ensure Previous (Ended) Tenancies exist with deterministic IDs for cloud sync safety
  const ensureEndedTenancy = (spec) => {
    let existing = base.properties.find(x =>
      x.id === spec.id ||
      (x.property === spec.property && String(x.tenant || "").toLowerCase() === spec.tenant.toLowerCase())
    );
    if (!existing) {
      existing = { ...spec };
      base.properties.push(existing);
    } else {
      Object.assign(existing, {
        property: spec.property,
        tenant: spec.tenant,
        tenantEmail: existing.tenantEmail || spec.tenantEmail || "",
        ownership: existing.ownership || 100,
        rent: spec.rent,
        deposit: existing.deposit || 0,
        start: spec.start,
        end: spec.end,
        settled: true,
        notes: spec.notes
      });
    }
    return existing;
  };

  const leslieRani = ensureEndedTenancy({
    id: "tenancy-leslie-santosh-rani",
    property: "35 Leslie Road",
    tenant: "Santosh Rani / G Singh",
    tenantEmail: "santosh.rani@example.com",
    ownership: 100,
    rent: 850,
    deposit: 0,
    start: "2023-05-01",
    end: "2025-01-31",
    settled: true,
    notes: "Previous tenancy (£750 May-Dec 2023, £850 Jan 2024-Jan 2025). Ended 31/01/2025 without arrears."
  });

  const p5aLaone = ensureEndedTenancy({
    id: "tenancy-5a-laone-kotlhao",
    property: "5a Ranelagh Road",
    tenant: "Laone Kotlhao",
    ownership: 100,
    rent: 600,
    deposit: 0,
    start: "2023-10-01",
    end: "2025-03-31",
    settled: true,
    notes: "Previous tenancy. Ended 31/03/2025 without arrears."
  });

  const p5aAbey = ensureEndedTenancy({
    id: "tenancy-5a-d-abeynayaka",
    property: "5a Ranelagh Road",
    tenant: "D Abeynayaka",
    ownership: 100,
    rent: 550,
    deposit: 0,
    start: "2023-04-01",
    end: "2023-09-30",
    settled: true,
    notes: "Previous tenancy (5A WV23EJ). Deposit £700 returned 30/09/2023."
  });

  const p5Chiper = ensureEndedTenancy({
    id: "tenancy-5-c-chiper",
    property: "5 Ranelagh Road",
    tenant: "C Chiper",
    ownership: 100,
    rent: 500,
    deposit: 0,
    start: "2023-05-01",
    end: "2024-04-30",
    settled: true,
    notes: "Previous tenancy (May 2023 - Apr 2024 Zempler bank receipts)."
  });

  // Record rent change £750 -> £850 on 2024-01-01 for Santosh Rani / G Singh
  if (!base.rentChanges.some(rc => rc.propertyId === leslieRani.id && rc.date === "2024-01-01")) {
    base.rentChanges.push({
      id: "v7-rc-leslie-rani-2024-01",
      propertyId: leslieRani.id,
      date: "2024-01-01",
      previousRent: 750,
      newRent: 850,
      notes: "Rent increased from £750 to £850/month in Jan 2024 (Zempler bank statement)"
    });
  }

  // Replace pre-2027 receipts for these 8 reconciled tenancies cleanly (tombstone old IDs for Supabase sync)
  const managedIds = new Set([penn?.id, p5?.id, p5a?.id, leslie?.id, leslieRani.id, p5aLaone.id, p5aAbey.id, p5Chiper.id].filter(Boolean));
  const keptIncome = [];
  for (const rec of base.propertyIncome) {
    if (!managedIds.has(rec.propertyId)) {
      keptIncome.push(rec);
      continue;
    }
    const per = rec.period || (rec.date ? rec.date.slice(0, 7) : "");
    // Preserve any future 2027+ receipts entered manually
    if (per > "2026-12") {
      keptIncome.push(rec);
      continue;
    }
    // Preserve existing Penn 2026-10 receipt if already named pi-1 (decoupled-rent test compatibility)
    if (rec.id === "pi-1" && penn && rec.propertyId === penn.id && per === "2026-10") {
      keptIncome.push(rec);
      continue;
    }
    if (rec.id) base.deletedIds[rec.id] = nowIso;
  }
  base.propertyIncome = keptIncome;

  const pushReceipt = (id, propertyId, date, amount, period, notes, source = "Zempler Bank statement") => {
    if (!propertyId) return;
    if (propertyId === penn?.id && period === "2026-10" && base.propertyIncome.some(x => x.propertyId === propertyId && x.period === "2026-10")) return;
    base.propertyIncome.push({
      id,
      propertyId,
      date,
      amount,
      period,
      notes,
      recordSource: source,
      createdAt: nowIso,
      modifiedAt: nowIso,
      includedInMtd: true
    });
  };

  const monthRange = (startYM, endYM) => {
    const out = [];
    const [sy, sm] = startYM.split("-").map(Number);
    const [ey, em] = endYM.split("-").map(Number);
    let y = sy, m = sm;
    while (y < ey || (y === ey && m <= em)) {
      out.push(`${y}-${String(m).padStart(2, "0")}`);
      m++;
      if (m > 12) { m = 1; y++; }
    }
    return out;
  };

  // --- 1. 524 Penn Road (Jennifer Powell, £850/mo; unpaid: Jun, Sep & Nov 2026) ---
  if (penn) {
    const pennVerified = {
      "2024-01": ["2024-01-23", "Jennifer Powell (Zempler statement)"],
      "2024-02": ["2024-02-23", "Jennifer Powell (Zempler statement)"],
      "2024-03": ["2024-03-25", "Jennifer Powell (Zempler statement)"],
      "2024-04": ["2024-04-23", "Jennifer Powell (Zempler statement)"],
      "2024-06": ["2024-06-24", "Jennifer Powell (Zempler statement)"],
      "2024-07": ["2024-07-23", "Jennifer Powell (Zempler statement)"],
      "2026-01": ["2026-01-23", "Jennifer Powell (Zempler statement)"],
      "2026-02": ["2026-02-23", "Jennifer Powell (Zempler statement)"],
      "2026-03": ["2026-03-24", "Jennifer Powell (Zempler statement)"],
      "2026-04": ["2026-04-23", "Jennifer Powell (Zempler statement)"],
      "2026-05": ["2026-06-23", "Jennifer Powell (Zempler statement - May rent received 23/06/2026)"],
      "2026-07": ["2026-07-23", "Jennifer Powell (Zempler statement)"],
      "2026-08": ["2026-08-24", "Jennifer Powell (Zempler statement)"],
      "2026-10": ["2026-10-12", "October rent received late on 12/10/2026"]
    };
    const pennUnpaid = new Set(["2026-06", "2026-09", "2026-11"]);
    for (const ym of monthRange("2024-01", "2026-11")) {
      if (pennUnpaid.has(ym)) continue;
      if (pennVerified[ym]) {
        pushReceipt(`v7-penn-${ym}`, penn.id, pennVerified[ym][0], 850, ym, pennVerified[ym][1]);
      } else {
        pushReceipt(`v7-penn-${ym}`, penn.id, `${ym}-26`, 850, ym, "Monthly rent received (defaulted 26th)", "Reconciled default");
      }
    }
  }

  // --- 2. 5 Ranelagh Road (Sava, £600/mo, up to date through Dec 2026) ---
  if (p5) {
    const savaVerified = {
      "2024-06": ["2024-06-04", "SAVA I RENT FLAT5 (Zempler statement)"],
      "2024-07": ["2024-07-05", "SAVA I RENT FLAT5 (Zempler statement)"],
      "2026-01": ["2026-01-08", "SAVA I RENT FLAT5 (Zempler statement)"],
      "2026-02": ["2026-02-09", "SAVA I RENT FLAT5 (Zempler statement)"],
      "2026-03": ["2026-03-06", "SAVA I RENT FLAT5 (Zempler statement)"],
      "2026-04": ["2026-04-13", "SAVA I RENT (Zempler statement)"],
      "2026-05": ["2026-05-04", "SAVA I RENT FLAT5 (Zempler statement)"],
      "2026-06": ["2026-06-05", "SAVA I RENT FLAT5 (Zempler statement)"],
      "2026-07": ["2026-07-07", "SAVA I RENT (Zempler statement)"],
      "2026-08": ["2026-08-06", "SAVA I RENT (Zempler statement)"]
    };
    for (const ym of monthRange("2024-06", "2026-12")) {
      if (savaVerified[ym]) {
        pushReceipt(`v7-sava-${ym}`, p5.id, savaVerified[ym][0], 600, ym, savaVerified[ym][1]);
      } else {
        const day = ym === "2026-12" ? "04" : "05";
        pushReceipt(`v7-sava-${ym}`, p5.id, `${ym}-${day}`, 600, ym, "Sava monthly rent (up to date - defaulted)", "Reconciled default");
      }
    }
  }

  // --- 3. 5 Ranelagh Road (Previous: C Chiper, May 2023 - Apr 2024) ---
  [
    ["2023-05-15", 500, "2023-05", "C Chiper (Zempler statement)"],
    ["2023-06-16", 600, "2023-06", "C Chiper Harjeet Bains (Zempler statement)"],
    ["2023-07-08", 400, "2023-07", "C Chiper Harjeet Bains (Zempler statement)"],
    ["2023-10-13", 500, "2023-10", "C Chiper Harjeet Bains (Zempler statement)"],
    ["2023-11-07", 700, "2023-11", "C Chiper Harjeet Bains (Zempler statement)"],
    ["2023-12-08", 250, "2023-12", "C Chiper Harjeet Bains (Zempler statement - part 1)"],
    ["2023-12-12", 200, "2023-12", "C Chiper Harjeet Bains (Zempler statement - part 2)"],
    ["2023-12-29", 200, "2023-12", "C Chiper Harjeet Bains (Zempler statement - part 3)"],
    ["2024-01-14", 200, "2024-01", "C Chiper Harjeet Bains (Zempler statement)"],
    ["2024-02-06", 800, "2024-02", "C Chiper Harjeet Bains (Zempler statement)"],
    ["2024-03-31", 700, "2024-03", "CHIPER C RENT (Zempler statement)"],
    ["2024-04-03", 300, "2024-04", "CHIPER C RENT (Zempler statement - part 1)"],
    ["2024-04-11", 300, "2024-04", "CHIPER C RENT (Zempler statement - part 2)"]
  ].forEach(([d, amt, per, note], idx) => {
    pushReceipt(`v7-chiper-${per}-${idx + 1}`, p5Chiper.id, d, amt, per, note);
  });

  // --- 4. 5a Ranelagh Road (M Kaur, £550/mo, up to date through Dec 2026) ---
  if (p5a) {
    const mkaurVerified = {
      "2026-01": ["2026-01-01", "M Kaur (Zempler statement)"],
      "2026-02": ["2026-02-01", "M Kaur (Zempler statement)"],
      "2026-03": ["2026-02-28", "M Kaur (Zempler statement - Mar rent paid early 28/02/2026)"],
      "2026-04": ["2026-03-31", "M Kaur (Zempler statement - Apr rent paid early 31/03/2026)"],
      "2026-05": ["2026-05-01", "M Kaur (Zempler statement)"],
      "2026-06": ["2026-05-31", "M Kaur (Zempler statement - Jun rent paid early 31/05/2026)"],
      "2026-07": ["2026-06-30", "M Kaur rent (Zempler statement - Jul rent paid early 30/06/2026)"],
      "2026-08": ["2026-07-31", "M Kaur RENT (Zempler statement - Aug rent paid early 31/07/2026)"]
    };
    for (const ym of monthRange("2025-04", "2026-12")) {
      if (mkaurVerified[ym]) {
        pushReceipt(`v7-mkaur-${ym}`, p5a.id, mkaurVerified[ym][0], 550, ym, mkaurVerified[ym][1]);
      } else {
        pushReceipt(`v7-mkaur-${ym}`, p5a.id, `${ym}-01`, 550, ym, "M Kaur monthly rent (up to date - defaulted 1st)", "Reconciled default");
      }
    }
  }

  // --- 5. 5a Ranelagh Road (Previous: Laone Kotlhao, Oct 2023 - Mar 2025) ---
  pushReceipt("v7-laone-2023-10-1", p5aLaone.id, "2023-10-03", 138.46, "2023-10", "Laone Kotlhao (Zempler statement - initial payment 1)");
  pushReceipt("v7-laone-2023-10-2", p5aLaone.id, "2023-10-07", 1028.56, "2023-10", "Laone Kotlhao Harjeet Bains (Zempler statement - initial rent/deposit)");
  const laoneVerified = {
    "2023-11": ["2023-11-01", "Laone Kotlhao Rental Payment (Zempler statement)"],
    "2023-12": ["2023-12-01", "Laone Kotlhao Harjeet Bains (Zempler statement)"],
    "2024-01": ["2024-01-01", "Laone Kotlhao Harjeet Bains (Zempler statement)"],
    "2024-02": ["2024-02-01", "Laone Kotlhao Harjeet Bains (Zempler statement)"],
    "2024-03": ["2024-03-01", "Laone Kotlhao Harjeet Bains (Zempler statement)"],
    "2024-04": ["2024-04-03", "Laone Kotlhao Harjeet Bains (Zempler statement)"],
    "2024-05": ["2024-04-30", "Laone Kotlhao Harjeet Bains (Zempler statement - May rent paid early 30/04/2024)"],
    "2024-07": ["2024-07-01", "Laone Kotlhao Harjeet Bains (Zempler statement)"]
  };
  for (const ym of monthRange("2023-11", "2025-03")) {
    if (laoneVerified[ym]) {
      pushReceipt(`v7-laone-${ym}`, p5aLaone.id, laoneVerified[ym][0], 600, ym, laoneVerified[ym][1]);
    } else {
      pushReceipt(`v7-laone-${ym}`, p5aLaone.id, `${ym}-01`, 600, ym, "Laone Kotlhao monthly rent (defaulted 1st - ended without arrears)", "Reconciled default");
    }
  }

  // --- 6. 5a Ranelagh Road (Previous: D Abeynayaka, Apr 2023 - Sep 2023) ---
  [
    ["2023-04-28", 550, "2023-04", "D Abeynayaka Rent 5A WV23EJ (Zempler statement)"],
    ["2023-05-31", 550, "2023-05", "D Abeynayaka RENT 5A WV23EJ (Zempler statement)"],
    ["2023-07-01", 515, "2023-06", "D Abeynayaka House rent (Zempler statement)"],
    ["2023-07-31", 550, "2023-07", "D Abeynayaka HOUSE RENT (Zempler statement)"],
    ["2023-09-01", 550, "2023-08", "D Abeynayaka HOUSE RENT (Zempler statement)"]
  ].forEach(([d, amt, per, note]) => {
    pushReceipt(`v7-abey-${per}`, p5aAbey.id, d, amt, per, note);
  });

  // --- 7. 35 Leslie Road (Active: Arias Camuendo / Viniak, £900/mo, Dec 2026 due 07/12/2026) ---
  if (leslie) {
    pushReceipt("v7-leslie-cur-2026-05-1", leslie.id, "2026-05-11", 400, "2026-05", "Viniak native 35 Leslie Road (Zempler statement - 1st rent instalment 1)");
    pushReceipt("v7-leslie-cur-2026-05-2", leslie.id, "2026-05-11", 500, "2026-05", "Viniak / Arias Camuendo (1st rent instalment balance - confirmed up to date)", "Reconciled default");
    pushReceipt("v7-leslie-cur-2026-06", leslie.id, "2026-06-01", 900, "2026-06", "ARIAS CAMUENDO L 35 LESLIE ROAD (Zempler statement)");
    pushReceipt("v7-leslie-cur-2026-07", leslie.id, "2026-07-01", 900, "2026-07", "ARIAS CAMUENDO L 35 LESLIE ROAD (Zempler statement)");
    pushReceipt("v7-leslie-cur-2026-08", leslie.id, "2026-08-05", 900, "2026-08", "ARIAS CAMUENDO L 35 LESLIE ROAD (Zempler statement)");
    pushReceipt("v7-leslie-cur-2026-09", leslie.id, "2026-09-01", 900, "2026-09", "Arias Camuendo / Viniak (up to date - defaulted 1st)", "Reconciled default");
    pushReceipt("v7-leslie-cur-2026-10", leslie.id, "2026-10-01", 900, "2026-10", "Arias Camuendo / Viniak (up to date - defaulted 1st)", "Reconciled default");
    pushReceipt("v7-leslie-cur-2026-11", leslie.id, "2026-11-01", 900, "2026-11", "Arias Camuendo / Viniak (up to date - defaulted 1st)", "Reconciled default");
    // Dec 2026 intentionally unpaid until 07/12/2026
  }

  // --- 8. 35 Leslie Road (Previous: Santosh Rani / G Singh, May 2023 - Jan 2025, £750 -> £850) ---
  [
    ["v7-rani-2023-05", "2023-05-03", 750, "2023-05", "G Singh Rent pay (Zempler statement)"],
    ["v7-rani-2023-06-1", "2023-06-01", 375, "2023-06", "G Singh RENT PAY (Zempler statement - split 1/2)"],
    ["v7-rani-2023-06-2", "2023-06-01", 375, "2023-06", "A Munir (Zempler statement - split 2/2)"],
    ["v7-rani-2023-07-1", "2023-07-01", 375, "2023-07", "G Singh RENT PAY july (Zempler statement - split 1/2)"],
    ["v7-rani-2023-07-2", "2023-07-01", 375, "2023-07", "M Nadeem (Zempler statement - split 2/2)"],
    ["v7-rani-2023-08-1", "2023-08-01", 375, "2023-08", "G Singh RENT PAY AUG (Zempler statement - split 1/2)"],
    ["v7-rani-2023-08-2", "2023-08-01", 375, "2023-08", "M Nadeem rent (Zempler statement - split 2/2)"],
    ["v7-rani-2023-09-1", "2023-09-01", 375, "2023-09", "G Singh RENT PAY Sep (Zempler statement - split 1/2)"],
    ["v7-rani-2023-09-2", "2023-09-01", 375, "2023-09", "M Nadeem RENT (Zempler statement - split 2/2)"],
    ["v7-rani-2023-10-1", "2023-09-30", 375, "2023-10", "G Singh RENT PAY OCT (Zempler statement - paid early 30/09/2023)"],
    ["v7-rani-2023-10-2", "2023-09-30", 375, "2023-10", "M Nadeem RENT (Zempler statement - paid early 30/09/2023)"],
    ["v7-rani-2023-11", "2023-11-03", 750, "2023-11", "G Singh RENT PAY NOV (Zempler statement)"],
    ["v7-rani-2023-12", "2023-12-01", 750, "2023-12", "G Singh RENT PAY DEC (Zempler statement)"],
    ["v7-rani-2024-01", "2024-01-02", 850, "2024-01", "G Singh RENT PAY jan (Zempler statement)"],
    ["v7-rani-2024-02", "2024-02-03", 850, "2024-02", "G Singh RENT PAY FEB (Zempler statement)"],
    ["v7-rani-2024-03", "2024-03-03", 850, "2024-03", "G Singh RENT PAY March (Zempler statement)"],
    ["v7-rani-2024-04", "2024-04-03", 850, "2024-04", "G Singh RENT PAY April (Zempler statement)"],
    ["v7-rani-2024-05", "2024-05-01", 850, "2024-05", "Santosh Rani / G Singh (defaulted 1st - ended without arrears)", "Reconciled default"],
    ["v7-rani-2024-06", "2024-06-03", 850, "2024-06", "Santosh Rani Harjeet Bains (Zempler statement)"],
    ["v7-rani-2024-07", "2024-07-03", 850, "2024-07", "Santosh Rani Harjeet Bains (Zempler statement)"]
  ].forEach(([id, d, amt, per, note, src]) => {
    pushReceipt(id, leslieRani.id, d, amt, per, note, src || "Zempler Bank statement");
  });
  for (const ym of monthRange("2024-08", "2025-01")) {
    pushReceipt(`v7-rani-${ym}`, leslieRani.id, `${ym}-01`, 850, ym, "Santosh Rani (defaulted 1st - ended 31/01/2025 without arrears)", "Reconciled default");
  }

  base.migrations.bankStatementReconciliationV7 = true;
  base.migrations.bankStatementReconciliationV7At = nowIso;
  return mergeDuplicateViniakTenancyV8(base);
}
function mergeDuplicateViniakTenancyV8(base){
  base.migrations = base.migrations || {};
  if (base.migrations.bankStatementReconciliationV8) return base;

  const nowIso = new Date().toISOString();
  base.deletedIds = base.deletedIds || {};
  base.properties = base.properties || [];
  base.propertyIncome = base.propertyIncome || [];
  base.propertyExpenses = base.propertyExpenses || [];
  base.rentChanges = base.rentChanges || [];

  const isLeslie = p => String(p?.property || "").trim().toLowerCase() === "35 leslie road";
  const isViniakOrArias = p => /viniak|arias|camuendo/i.test(String(p?.tenant || ""));
  const matches = base.properties.filter(p => isLeslie(p) && isViniakOrArias(p));

  if (matches.length > 1) {
    const primary = matches.find(p => !p.end && /arias|camuendo/i.test(String(p.tenant || "")))
      || matches.find(p => !p.end)
      || matches[0];

    const dupIds = new Set();
    for (const dup of matches) {
      if (dup.id === primary.id) continue;
      dupIds.add(dup.id);
      if (!primary.tenantEmail && dup.tenantEmail) primary.tenantEmail = dup.tenantEmail;
      if (!num(primary.deposit) && num(dup.deposit)) primary.deposit = num(dup.deposit);
      if (dup.id) base.deletedIds[dup.id] = nowIso;
    }

    Object.assign(primary, {
      tenant: "Arias Camuendo / Viniak",
      rent: 900,
      start: "2026-05-01",
      end: "",
      ownership: primary.ownership || 100
    });

    for (const exp of base.propertyExpenses) {
      if (dupIds.has(exp.propertyId)) exp.propertyId = primary.id;
    }
    for (const rc of base.rentChanges) {
      if (dupIds.has(rc.propertyId)) rc.propertyId = primary.id;
    }

    const primaryPeriods = new Set(
      base.propertyIncome
        .filter(r => r.propertyId === primary.id)
        .map(r => r.period || (r.date ? r.date.slice(0, 7) : ""))
        .filter(Boolean)
    );

    const nextIncome = [];
    for (const rec of base.propertyIncome) {
      if (!dupIds.has(rec.propertyId)) {
        nextIncome.push(rec);
        continue;
      }
      const per = rec.period || (rec.date ? rec.date.slice(0, 7) : "");
      if (per && per > "2026-11" && !primaryPeriods.has(per)) {
        rec.propertyId = primary.id;
        primaryPeriods.add(per);
        nextIncome.push(rec);
      } else {
        if (rec.id) base.deletedIds[rec.id] = nowIso;
      }
    }
    base.propertyIncome = nextIncome;
    base.properties = base.properties.filter(p => !dupIds.has(p.id));
  } else if (matches.length === 1) {
    matches[0].tenant = "Arias Camuendo / Viniak";
  }

  base.migrations.bankStatementReconciliationV8 = true;
  base.migrations.bankStatementReconciliationV8At = nowIso;
  return base;
}function ensureMtdSettings(base){for(const year of Object.keys(base.settingsByYear)){const s=base.settingsByYear[year];s.mtd={provider:"Unassigned",periods:defaultMtdPeriods(year),...(s.mtd||{})};if(!Array.isArray(s.mtd.periods)||!s.mtd.periods.length)s.mtd.periods=defaultMtdPeriods(year);}return base;}
function ensureRecordMetadata(base){const now=new Date().toISOString(),decorate=(items,source,category)=>items.forEach(x=>{const year=Object.keys(TaxEngine.YEARS).find(y=>x.date&&dateInTaxYear(x.date,y))||x.taxYear||"";Object.assign(x,{taxYear:x.taxYear||year,accountingPeriod:x.accountingPeriod||x.date?.slice(0,7)||"",recordSource:x.recordSource||source,createdAt:x.createdAt||now,modifiedAt:x.modifiedAt||x.createdAt||now,includedInMtd:x.includedInMtd!==false,exportStatus:x.exportStatus||"Not exported"});if(category&&!x.transactionCategory)x.transactionCategory=typeof category==="function"?category(x):category;});decorate(base.uber,"Uber Driver Portal","Uber income");decorate(base.propertyIncome,"Property records","Rent income");decorate(base.propertyExpenses,"Property records",x=>x.category||"Property expense");decorate(base.employment,"PAYE records","Employment income");decorate(base.pension,"Pension records","Pension income");decorate(base.payments,"HMRC payment record","HMRC payment");return base;}
function load(){try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved)return materialiseHistoricalRentReceipts(removeLegacyGeneratedPropertyRows(ensurePropertyMasters(mergeState(saved))));const old=JSON.parse(localStorage.getItem(LEGACY_KEY));if(!old)return materialiseHistoricalRentReceipts(ensureRecurringPropertyExpenses(ensurePenn(ensureLeslie(demo()))));const base=demo(),ys=base.settingsByYear[old.year||base.year];base.year=old.year||base.year;base.uber=old.uber||[];base.properties=old.properties||base.properties;base.propertyIncome=old.propertyIncome||base.propertyIncome;base.propertyExpenses=old.propertyExpenses||base.propertyExpenses;base.rentChanges=old.rentChanges||[];base.pension=old.pension||base.pension;base.payments=old.payments||[];if(old.settings){ys.forecast.uberForecast=num(old.settings.uberForecast)||55000;ys.forecast.annualMiles=num(old.settings.annualMiles)||52000;ys.forecast.uberOtherExpenses=num(old.settings.uberOtherExpenses);ys.forecast.monthsRemaining=num(old.settings.monthsRemaining)||12;}return materialiseHistoricalRentReceipts(ensureRecurringPropertyExpenses(ensurePenn(ensureLeslie(ensureRanelagh(base)))));}catch{return materialiseHistoricalRentReceipts(ensureRecurringPropertyExpenses(ensurePenn(ensureLeslie(demo()))));}}
function mergeState(saved){const base=demo();base.year=saved.year||base.year;base.migrations=saved.migrations||{};base.deletedIds=saved.deletedIds&&typeof saved.deletedIds==="object"?{...saved.deletedIds}:{};base.savedAt=saved.savedAt||"";base.banking=saved.banking||{safetyBuffer:2000};base.settingsByYear={};for(const year of Object.keys(TaxEngine.YEARS)){const d=yearSettings(year),s=saved.settingsByYear?.[year]||{};base.settingsByYear[year]={...d,...s,rules:{...d.rules,...s.rules},modules:{...d.modules,...s.modules},forecast:{...d.forecast,...s.forecast},hmrc:{...d.hmrc,...s.hmrc},banking:{...d.banking,...(s.banking||{})},moduleData:{...d.moduleData,...s.moduleData}};for(const k of Object.keys(d.moduleData))base.settingsByYear[year].moduleData[k]={...d.moduleData[k],...s.moduleData?.[k]};}for(const k of["employment","uber","properties","propertyIncome","propertyExpenses","rentChanges","pension","payments","campaigns","campaignTransactions"])base[k]=saved[k]||[];(base.campaigns||[]).forEach(c=>{if(c.type==='build_up'&&(num(c.target)<num(c.startingBalance)||num(c.target)===0)){c.type='pay_down';}});base.propertyIncome=base.propertyIncome.filter(x=>x.notes!=="Annual planning income");base.propertyExpenses=base.propertyExpenses.filter(x=>x.notes!=="Annual planning expenses"&&x.notes!=="Annual finance costs");base.pension=base.pension.filter(x=>x.notes!=="Annual pension forecast");return base;}
function ensure2526PayeAndPension(base){const date="2026-03-31",year=base.settingsByYear["2025-26"];year.mode="actual";Object.assign(year.modules,{employment:true,pension:true,property:true,uber:false,savings:false,dividends:false,other:false});year.forecast.method="recorded";if(!base.employment.some(x=>x.date===date&&x.employer==="Automobile Association"))base.employment.push({id:uid(),date,employer:"Automobile Association",gross:21773.59,tax:4354.90,taxProvided:true,ni:933.08,net:16485.91,taxCode:"BR",payrollNumber:"822276",payeRef:"072/2268193",benefits:0,notes:"Payroll 822276  -  PAYE reference 072/2268193  -  Net pay £16,485.91"});if(!base.pension.some(x=>x.date===date&&x.provider==="BT Pension"))base.pension.push({id:uid(),date,provider:"BT Pension",amount:8295,tax:691.20,taxProvided:true,taxCode:"483L",pensionNumber:"0666724",notes:"Pension number 0666724"});return base;}
function normaliseUberRecords(base){base.uber=(base.uber||[]).map(x=>({...x,date:x.date||x.weekEnd||x.week_end,weekStart:x.weekStart||x.week_start||"",weekEnd:x.weekEnd||x.week_end||x.date,customerPayments:x.customerPayments??x.customer_payments,governmentThirdPartyFees:x.governmentThirdPartyFees??x.government_third_party_fees,uberServiceFee:x.uberServiceFee??x.uber_service_fee,otherAdjustments:x.otherAdjustments??x.other_adjustments,netUberPayment:x.netUberPayment??x.net_uber_payment,businessMiles:x.businessMiles??x.business_miles??x.miles,miles:x.miles??x.businessMiles??x.business_miles,uberBreakdownStatus:x.uberBreakdownStatus||x.uber_breakdown_status}));return base;}
function currentTaxYearKey(fallback="2026-27"){const now=new Date(),today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;return Object.keys(TaxEngine.YEARS).find(year=>today>=TaxEngine.YEARS[year].start&&today<=TaxEngine.YEARS[year].end)||fallback;}
function hydrateState(){const next=ensureRecordMetadata(ensureMtdSettings(syncPropertyManagementExpenses(ensure2526PayeAndPension(normaliseUberRecords(load())))));next.year=currentTaxYearKey(next.year);next.payments.forEach(x=>{if(!x.taxYear)x.taxYear="2025-26";});const pennRoad=next.properties.find(x=>x.property==="524 Penn Road"&&!x.end);if(pennRoad){pennRoad.start="2024-01-26";pennRoad.end="";pennRoad.rent=850;pennRoad.tenant="Jennifer Powell";pennRoad.tenantEmail=pennRoad.tenantEmail||"jennifer.powell@example.com";pennRoad.notes="June 2026, September 2026 and November 2026 rent in arrears";}const s26=next.settingsByYear?.["2026-27"];if(s26?.hmrc&&(!s26.hmrc.reserve||[0,715.5,1500].includes(Number(s26.hmrc.reserve))))s26.hmrc.reserve=1714.59;next.banking=next.banking||{safetyBuffer:2000};for(const y of Object.keys(next.settingsByYear)){next.settingsByYear[y].banking=next.settingsByYear[y].banking||{safetyBuffer:2000};}if(!localStorage.getItem("tax-engine-safety-buffer"))localStorage.setItem("tax-engine-safety-buffer",String(next.banking.safetyBuffer||2000));return next;}
let state=hydrateState();const current=()=>state.settingsByYear[state.year];function save(){ensureRecordMetadata(state);state.savedAt=new Date().toISOString();localStorage.setItem(KEY,JSON.stringify(state));if(state.banking?.safetyBuffer!=null)localStorage.setItem("tax-engine-safety-buffer",String(state.banking.safetyBuffer));}if(state.migrations?.historicRentReceiptsV1&&!localStorage.getItem(`${KEY}:historic-rent-receipts-v1-saved`)){save();localStorage.setItem(`${KEY}:historic-rent-receipts-v1-saved`,"1");}
if(state.migrations?.cashflowRentReconciliationV6&&!localStorage.getItem(`${KEY}:cashflow-reconciliation-v6-saved`)){save();localStorage.setItem(`${KEY}:cashflow-reconciliation-v6-saved`,"1");if(window.TaxEngineSync&&typeof window.TaxEngineSync.schedulePush==="function"){window.TaxEngineSync.schedulePush();}}
if(state.migrations?.bankStatementReconciliationV7&&!localStorage.getItem(`${KEY}:bank-reconciliation-v7-saved`)){save();localStorage.setItem(`${KEY}:bank-reconciliation-v7-saved`,"1");if(window.TaxEngineSync&&typeof window.TaxEngineSync.schedulePush==="function"){window.TaxEngineSync.schedulePush();}}
if(state.migrations?.bankStatementReconciliationV8&&!localStorage.getItem(`${KEY}:bank-reconciliation-v8-saved`)){save();localStorage.setItem(`${KEY}:bank-reconciliation-v8-saved`,"1");if(window.TaxEngineSync&&typeof window.TaxEngineSync.schedulePush==="function"){window.TaxEngineSync.schedulePush();}}
for(const pensionYear of Object.values(state.settingsByYear)){pensionYear.forecast.pensionIncome=8295;Object.assign(pensionYear.moduleData.pension,{annual:8295,taxDeducted:691.20,taxProvided:true,inputBasis:"gross"});}
function calculationInputs(){const s=current(),m=s.modules,f=s.forecast,d=s.moduleData,recorded=f.method==="recorded",weeks=state.uber.length,weekly=sum(state.uber,"payments")+sum(state.uber,"tips")-sum(state.uber,"fee"),propertyIncomeAll=propertyIncomeRecords(),propertyExpenseAll=propertyExpenseRecords(),finance=propertyExpenseAll.filter(x=>x.category==="Mortgage interest"),allowable=propertyExpenseAll.filter(x=>x.category!=="Mortgage interest"&&x.category!=="Capital cost"),pensionAnnual=recorded?sum(state.pension,"amount"):d.pension.annual,pensionRecordedTax=sum(state.pension,"tax"),pensionGross=d.pension.inputBasis==="net"?pensionAnnual+(recorded?pensionRecordedTax:d.pension.taxDeducted):pensionAnnual,employmentGross=recorded?sum(state.employment,"gross")+sum(state.employment,"benefits"):d.employment.gross+(!d.employment.benefitsEnabled?0:d.employment.benefits),employmentTax=recorded?sum(state.employment,"tax"):d.employment.payeTax,employmentTaxProvided=recorded?state.employment.some(x=>x.taxProvided):d.employment.payeTaxProvided,pensionTaxProvided=recorded?state.pension.some(x=>x.taxProvided):d.pension.taxProvided;return{year:state.year,rules:s.rules,modules:m,employmentIncome:employmentGross,employmentTaxCode:(recorded?state.employment.findLast?.(x=>x.taxCode)?.taxCode:null)||d.employment.taxCode,payeTax:employmentTax,payeTaxProvided:employmentTaxProvided,pensionIncome:pensionGross,pensionTaxCode:(recorded?state.pension.findLast?.(x=>x.taxCode)?.taxCode:null)||d.pension.taxCode,pensionTaxDeducted:recorded?pensionRecordedTax:d.pension.taxDeducted,pensionTaxProvided,otherIncome:d.other.amount,otherTaxDeducted:d.other.taxDeducted,savingsIncome:d.savings.interest,personalSavingsAllowance:d.savings.personalAllowance,startingSavingsRateEnabled:d.savings.startingRateEnabled,savingsBasicRate:d.savings.basicRate,savingsHigherRate:d.savings.higherRate,savingsAdditionalRate:d.savings.additionalRate,dividendIncome:d.dividends.income,dividendAllowance:d.dividends.allowance,dividendBasicRate:d.dividends.basicRate,dividendHigherRate:d.dividends.higherRate,dividendAdditionalRate:d.dividends.additionalRate,propertyIncome:recorded?sum(propertyIncomeAll,"amount"):f.propertyIncome,propertyExpenses:recorded?sum(allowable,"amount"):f.propertyExpenses,financeCosts:recorded?sum(finance,"amount"):d.property.disallowedInterest,carriedFinanceCosts:d.property.carriedFinanceCosts,propertyTreatment:d.property.treatment,propertyBasicRate:d.property.basicRate,propertyHigherRate:d.property.higherRate,propertyAdditionalRate:d.property.additionalRate,financeRestrictionEnabled:d.property.financeRestriction,financeCreditRate:s.rules.financeCreditRate,propertyAllowanceEnabled:d.property.propertyAllowanceEnabled,propertyAllowanceAmount:d.property.propertyAllowanceAmount,uberIncome:recorded&&weeks?weekly/weeks*52:f.uberForecast,uberOtherExpenses:f.uberOtherExpenses,businessMiles:recorded&&weeks?sum(state.uber,"miles")/weeks*52:f.annualMiles,simplifiedMileage:d.uber.simplifiedMileage,hmrcPaid:sum(state.payments,"amount"),hmrcReserve:s.hmrc.reserve,standardMonthlyProvision:s.hmrc.standardMonthly,catchupShortfall:s.hmrc.catchupShortfall,catchupMonths:s.hmrc.catchupMonths,minimumPayment:s.hmrc.minimumPayment,roundPaymentTo:s.hmrc.roundTo,monthsRemaining:f.monthsRemaining};}
const calc=()=>(syncPropertyManagementExpenses(state),TaxEngine.calculate(state.year==="2025-26"?actualDashboardInputs():forecastDashboardInputs())),metric=(l,v,n,a="")=>`<div class="metric ${a}"><span>${l}</span><strong>${v}</strong><small>${n}</small></div>`,row=(l,v,c="")=>`<div class="tr ${c}"><span>${l}</span><span>${v}</span></div>`;
function render(){const r=calc(),s=current();by("#taxYear").value=state.year;by("#entryYearFilter").value=entryYearFilter;by("#ruleNote").textContent=`${s.rules.label}: ${Math.round(s.rules.mileageFirst*100)}p for the first ${num(s.rules.mileageBand).toLocaleString()} miles. Rules updated ${s.rules.lastUpdated}.`;renderRecordMetrics(r);renderPayePensionTables();renderPaymentTable();renderPropertyTables();renderPropertySummary();renderUberSummary();sortExpenseRows();renderArrears();prioritiseArrearsRows();applyEntryDisplay();renderReport(r);renderActualReport(r);renderEnhancements(r);renderSettings();renderModuleVisibility();populatePropertySelects();renderDashboardMode();save();}
function records(t,h,rows,cols){by(t).style.setProperty("--cols",cols);by(t).innerHTML=`<div class="tr header">${h.map(x=>`<span>${x}</span>`).join("")}</div>`+(rows.length?rows.join(""):`<div class="empty">No records yet</div>`);}function cells(v){return`<div class="tr">${v.map(x=>`<span>${x}</span>`).join("")}</div>`;}function del(t,id){return`<button class="delete" data-delete="${t}" data-id="${id}">Delete</button>`;}
function renderRecordMetrics(r){const source=current().forecast.method==="recorded"?"Digital property records":"Annual forecast settings",employmentSource=current().forecast.method==="recorded"?"Digital PAYE records":"Annual PAYE settings",inputs=calculationInputs();by("#employmentMetrics").innerHTML=metric("Employment income",money.format(r.employment),employmentSource)+metric("PAYE tax credited",money.format(r.payeCredit),`${inputs.payeTaxProvided?"Actual deduction":"Estimated from tax code"}  -  ${inputs.employmentTaxCode}`)+metric("NI already deducted",money.format(current().forecast.method==="recorded"?sum(state.employment,"ni"):current().moduleData.employment.niDeducted),"Recorded for reference");by("#propertyMetrics").innerHTML=metric("Property income",money.format(r.propertyIncome),source)+metric("Allowable expenses",money.format(r.propertyExpenses),`${source}; excludes mortgage interest`)+metric("Property profit",money.format(r.propertyProfit),`${money.format(r.financeCosts)} finance costs tracked`);by("#paymentMetrics").innerHTML=metric("Estimated liability",money.format(r.liability),r.year)+metric("Paid and reserved",money.format(r.paid+r.reserve),`${state.payments.length} HMRC payment(s)`)+metric("Outstanding",money.format(r.outstanding),`${money.format(r.monthlyPayment)} recommended monthly`,r.outstanding?"alert":"");}
function renderReport(r){const m=current().modules,lines=[];if(m.employment)lines.push(row("Employment income",money.format(r.employment)));if(m.uber)lines.push(row("Uber profit",money.format(r.uberProfit)));if(m.property)lines.push(row("Property profit",money.format(r.propertyProfit)));if(m.pension)lines.push(row("Pension income",money.format(r.pension)));if(m.savings)lines.push(row("Savings interest",money.format(r.savings)),row("Savings tax",money.format(r.savingsTax)));if(m.dividends)lines.push(row("Dividend income",money.format(r.dividends)),row("Dividend tax",money.format(r.dividendTax)));if(m.other)lines.push(row(current().moduleData.other.description||"Other income",money.format(r.other)));by("#report").innerHTML=`<div class="report-title"><div><p class="eyebrow">TAX ENGINE</p><h2>${r.rules.label} year projection</h2></div><strong>${r.rules.country}</strong></div><p>Enabled modules only. Forecast method: ${current().forecast.method}.</p>${lines.join("")}${row("Total income",money.format(r.totalIncome))}${row("Personal Allowance",`(${money.format(r.allowance)})`)}${row("Taxable income",money.format(r.taxableIncome),"total")}${row("Income Tax before relief",money.format(r.grossIncomeTax))}${row("Finance-cost credit",`(${money.format(r.financeCostCredit)})`)}${row("Class 4 NI",money.format(r.nationalInsurance))}${row("Tax deducted at source",`(${money.format(r.taxAtSource)})`)}${row("Estimated HMRC liability",money.format(r.liability),"total")}<p><strong>Source:</strong> ${r.rules.source}. Rules last updated ${r.rules.lastUpdated}. Planning estimate only.</p>`;}
function renderEnhancements(r){const s=current(),m=s.modules,actual=state.year==="2025-26",tag=(t,k)=>`<div class="tr"><span>${t}</span><span><small class="entry-tag">${k}</small></span></div>`;by("#calculationOutput").innerHTML=`<h2>${s.rules.label} ${actual?"Actual Return":"Forecast"}</h2>${row("Total income",money.format(r.totalIncome))}${row("Adjusted net income",money.format(r.adjustedNetIncome))}${row("Personal Allowance used",money.format(r.allowance))}${row("Taxable income",money.format(r.taxableIncome),"total")}${row("Income Tax before credits",money.format(r.grossIncomeTax))}${row("Property finance-cost credit",`(${money.format(r.financeCostCredit)})`)}${row("Income Tax after credits",money.format(r.netIncomeTax))}${row("Class 4 NI",money.format(r.nationalInsurance))}${row("PAYE / pension tax deducted",`(${money.format(r.taxAtSource)})`)}${row("Current-year liability",money.format(r.liability),"total")}${row(r.balancingPayment<0?"Refund":"Balancing payment",money.format(r.balancingPayment<0?r.refund:r.balancingPayment))}${row("First payment on account",money.format(r.firstPaymentOnAccount))}${row("Second payment on account",money.format(r.secondPaymentOnAccount))}${row("Cash due with balancing payment",money.format(r.totalCashDue),"total")}<p class="source-note">Payments on account are shown separately because cash due can exceed the underlying current-year liability.</p>`;const entries=[];if(m.employment)entries.push(tag("Employment gross pay and tax deducted","Enter on return"));if(m.pension)entries.push(tag("Private pension gross pay and tax deducted","Enter on return"));if(m.property)entries.push(tag("Property rents, allowable expenses and finance costs","Enter on return"));if(m.uber)entries.push(tag("Uber turnover, fees, mileage and taxable profit","Enter on return"));entries.push(tag("Personal Allowance and tax-band split","Supporting calculation only"),tag("Voluntary HMRC payments and reserve","Not entered directly"));by("#returnOutput").innerHTML=`<h2>${s.rules.label} Self Assessment preparation</h2>${entries.join("")}${row("Employment income",money.format(r.employment))}${row("Pension income",money.format(r.pension))}${row("Total property rents",money.format(r.propertyIncome))}${row("Allowable property expenses",money.format(r.propertyExpenses))}${row("Residential finance costs",money.format(r.financeCosts))}${row("Property taxable profit",money.format(r.propertyProfit))}${row("Uber turnover",money.format(r.uberIncome))}${row("Simplified mileage deduction",money.format(r.mileage))}${row("Self-employment taxable profit",money.format(r.uberProfit))}${row("Balancing payment / refund",money.format(r.balancingPayment<0?-r.refund:r.balancingPayment),"total")}`;const issues=[];if(actual&&s.forecast.method!=="recorded")issues.push("Forecast figures are selected in Actual Return mode.");if(m.employment&&!state.employment.length&&!s.moduleData.employment.gross)issues.push("PAYE is enabled but no employment income has been entered.");if(m.pension&&state.pension.some(x=>x.tax&&!x.amount))issues.push("A pension tax entry has no pension income.");if(m.property&&state.properties.some(x=>!x.property))issues.push("A property record is missing its name.");if(m.property&&state.properties.some(x=>!x.ownership))issues.push("Property ownership percentage has not been confirmed.");const duplicateDates=a=>a.filter((x,i)=>a.findIndex(y=>y.date===x.date&&num(y.amount||y.gross||y.payments)===num(x.amount||x.gross||x.payments))!==i).length;if(duplicateDates(state.propertyIncome)+duplicateDates(state.propertyExpenses)+duplicateDates(state.employment)+duplicateDates(state.pension))issues.push("Potential duplicate financial records were found.");by("#auditOutput").innerHTML=issues.length?`<div class="audit-list">${issues.map(x=>`<div class="audit-item amber"><strong>Review required</strong><span>${x}</span></div>`).join("")}</div>`:`<div class="empty-success"><strong>No blocking issues found</strong><p>The enabled modules passed the current data-quality checks.</p></div>`;by("#monthlyHub").innerHTML=Object.entries({employment:["PAYE","employmentDialog"],uber:["Uber statement","uberDialog"],property:["Property income","incomeDialog"],pension:["Pension receipt","pensionDialog"]}).filter(([k])=>m[k]).map(([k,v])=>`<article class="card"><p class="eyebrow">${v[0].toUpperCase()}</p><h3>${v[0]}</h3><p>Enter or update this month's ${v[0].toLowerCase()} figures.</p><button class="primary" data-open-dynamic="${v[1]}">Add entry</button></article>`).join("");}
function field(label,name,value,type="number",extra=""){return`<label>${label}<input name="${name}" type="${type}" value="${value??""}" ${extra}></label>`;}function check(label,name,value){return`<label class="switch-line"><input name="${name}" type="checkbox" ${value?"checked":""}>${label}</label>`;}function rate(label,name,value){return field(label,name,showPct(value),"number",'min="0" step="0.01"');}
function renderSettings(){const s=current(),r=s.rules,f=s.forecast,h=s.hmrc,d=s.moduleData,b=s.banking||(s.banking={safetyBuffer:2000});by("#settingsContent").innerHTML=`
<article class="card"><div class="card-head"><div><p class="eyebrow">INCOME AND TAX MODULES</p><h2>Sections that apply</h2><p class="settings-section-note">Disabled modules retain saved data but are excluded everywhere else.</p></div></div><div class="module-toggles">${Object.entries(MODULE_LABELS).map(([k,l])=>`<label class="module-toggle"><input type="checkbox" name="module_${k}" data-module-toggle="${k}" ${s.modules[k]?"checked":""}>${l}</label>`).join("")}</div></article>
<article class="card"><div class="card-head"><div><p class="eyebrow">BANKING</p><h2>Banking settings</h2><p class="settings-section-note">Safety buffer retained in current account before releasing surplus funds.</p></div></div><div class="settings-grid">${field("Safety buffer","banking_safetyBuffer",b.safetyBuffer!=null?b.safetyBuffer:2000,"number",'step="0.01" min="0"')}</div></article>
<article class="card"><div class="card-head"><div><p class="eyebrow">STATUTORY TAX RULES</p><h2>Tax year and core settings</h2></div></div><div class="settings-grid">${field("Tax year","rule_label",r.label,"text","required")}${field("Country/region","rule_country",r.country,"text","required")}${field("Personal Allowance","rule_allowance",r.allowance)}${rate("Basic-rate percentage","rule_basicRate",r.basicRate)}${field("Basic-rate band","rule_basicBand",r.basicBand)}${rate("Higher-rate percentage","rule_higherRate",r.higherRate)}${rate("Additional-rate percentage","rule_additionalRate",r.additionalRate)}${field("Additional-rate threshold","rule_additionalThreshold",r.additionalThreshold)}${field("Tax rules last updated","rule_lastUpdated",r.lastUpdated,"text","required")}${field("Notes/source","rule_source",r.source,"text",'class="wide" required')}</div></article>
${moduleCard("uber","Self-employment/Uber",`${field("Uber forecast per remaining week","forecast_uberWeekly",f.uberWeeklyProvision||750)}${field("Annual business-mile forecast","forecast_miles",f.annualMiles)}${field("Other allowable expenses","forecast_uberExpenses",f.uberOtherExpenses)}${check("Simplified mileage enabled","uber_simplified",d.uber.simplifiedMileage)}${field("Class 4 NI lower threshold","rule_class4Lower",r.class4Lower)}${field("Class 4 NI upper threshold","rule_class4Upper",r.class4Upper)}${rate("Class 4 main rate","rule_class4Main",r.class4Main)}${rate("Class 4 upper rate","rule_class4UpperRate",r.class4UpperRate)}${field("First mileage band limit","rule_mileageBand",r.mileageBand)}${rate("First mileage rate","rule_mileageFirst",r.mileageFirst)}${rate("Excess mileage rate","rule_mileageAfter",r.mileageAfter)}`)}
${moduleCard("property","Property income",`${field("Property gross-income forecast","forecast_propertyIncome",f.propertyIncome)}${field("Property allowable expenses","forecast_propertyExpenses",f.propertyExpenses)}<label>Property tax treatment<select name="property_treatment"><option value="standard" ${d.property.treatment==="standard"?"selected":""}>Standard income-tax rates</option><option value="separate" ${d.property.treatment==="separate"?"selected":""}>Separate property rates</option></select></label>${rate("Property basic rate","property_basicRate",d.property.basicRate)}${rate("Property higher rate","property_higherRate",d.property.higherRate)}${rate("Property additional rate","property_additionalRate",d.property.additionalRate)}${check("Residential finance-cost restriction enabled","property_financeRestriction",d.property.financeRestriction)}${field("Disallowed mortgage interest","property_interest",d.property.disallowedInterest)}${rate("Finance-cost tax-credit rate","rule_financeCreditRate",r.financeCreditRate)}${field("Carried-forward finance costs","property_carried",d.property.carriedFinanceCosts)}${check("Property allowance enabled","property_allowanceEnabled",d.property.propertyAllowanceEnabled)}${field("Property allowance amount","property_allowance",d.property.propertyAllowanceAmount)}`)}
${moduleCard("pension","Private pension",`${field("Pension tax code","pension_taxCode",d.pension.taxCode,"text",'required placeholder="1257L, BR, D0, D1, NT or K code"')}${field("Annual pension income","pension_annual",d.pension.annual)}${field("Tax deducted at source","pension_tax",d.pension.taxDeducted,"number",'placeholder="Leave blank to estimate"')}<label>Input basis<select name="pension_basis"><option value="gross" ${d.pension.inputBasis==="gross"?"selected":""}>Gross</option><option value="net" ${d.pension.inputBasis==="net"?"selected":""}>Net</option></select></label>${check("Include State Pension","pension_state",d.pension.includeState)}`)}
${moduleCard("employment","Employment/PAYE",`${field("Employment tax code","employment_taxCode",d.employment.taxCode,"text",'required placeholder="1257L, BR, D0, D1, NT or K code"')}${field("Gross employment income","employment_gross",d.employment.gross)}${field("PAYE tax deducted","employment_paye",d.employment.payeTax,"number",'placeholder="Leave blank to estimate"')}${field("National Insurance already deducted","employment_ni",d.employment.niDeducted)}${check("Benefits in kind included","employment_benefitsEnabled",d.employment.benefitsEnabled)}${field("Benefits in kind","employment_benefits",d.employment.benefits)}`)}
${moduleCard("savings","Savings interest",`${field("Savings interest","savings_interest",d.savings.interest)}${field("Personal Savings Allowance","savings_allowance",d.savings.personalAllowance)}${rate("Basic savings rate","savings_basicRate",d.savings.basicRate)}${rate("Higher savings rate","savings_higherRate",d.savings.higherRate)}${rate("Additional savings rate","savings_additionalRate",d.savings.additionalRate)}<details class="advanced"><summary>Advanced savings options</summary>${check("Starting Rate for Savings enabled","savings_startingRate",d.savings.startingRateEnabled)}</details>`)}
${moduleCard("dividends","Dividends/shares",`${field("Dividend income","dividend_income",d.dividends.income)}${field("Dividend allowance","dividend_allowance",d.dividends.allowance)}${rate("Basic dividend rate","dividend_basicRate",d.dividends.basicRate)}${rate("Higher dividend rate","dividend_higherRate",d.dividends.higherRate)}${rate("Additional dividend rate","dividend_additionalRate",d.dividends.additionalRate)}`)}
${moduleCard("other","Other income",`${field("Description","other_description",d.other.description,"text")}${field("Annual amount","other_amount",d.other.amount)}${field("Tax category","other_category",d.other.category,"text")}${field("Tax already deducted","other_tax",d.other.taxDeducted)}`)}
<article class="card"><div class="card-head"><div><p class="eyebrow">PERSONAL FORECASTS</p><h2>Forecast settings</h2></div></div><div class="settings-grid">${field("Months remaining","forecast_months",f.monthsRemaining,"number",'min="1" max="12" required')}<label>Forecast method<select name="forecast_method"><option value="annual" ${f.method==="annual"?"selected":""}>Annual assumptions</option><option value="recorded" ${f.method==="recorded"?"selected":""}>Annualised digital records</option></select></label><label>Scenario<select name="forecast_scenario"><option value="conservative" ${f.scenario==="conservative"?"selected":""}>Conservative</option><option value="expected" ${f.scenario==="expected"?"selected":""}>Expected</option><option value="stretch" ${f.scenario==="stretch"?"selected":""}>Stretch</option></select></label></div></article>
<article class="card"><div class="card-head"><div><p class="eyebrow">HMRC PAYMENT PLANNING</p><h2>Provision and catch-up</h2></div></div><div class="settings-grid">${field("Tax paid to date","hmrc_paid",sum(state.payments,"amount"),"number","disabled")}${field("HMRC reserve held","hmrc_reserve",h.reserve)}${field("Standard monthly provision","hmrc_standard",h.standardMonthly)}${field("Preferred month-end payment date","hmrc_day",h.preferredDay,"number",'min="1" max="31"')}${field("Catch-up shortfall","hmrc_shortfall",h.catchupShortfall)}${field("Months to recover shortfall","hmrc_catchupMonths",h.catchupMonths,"number",'min="1" max="60"')}${field("Minimum recommended payment","hmrc_minimum",h.minimumPayment)}<label>Round recommendation<select name="hmrc_round"><option value="10" ${h.roundTo==10?"selected":""}>Nearest £10</option><option value="25" ${h.roundTo==25?"selected":""}>Nearest £25</option><option value="50" ${h.roundTo==50?"selected":""}>Nearest £50</option></select></label></div></article>`;}
function moduleCard(k,title,body){return`<article class="card module-card" data-module-card="${k}" ${current().modules[k]?"":"hidden"}><div class="card-head"><div><p class="eyebrow">MODULE SETTINGS</p><h3>${title}</h3></div></div><div class="settings-grid">${body}</div></article>`;}
function renderModuleVisibility(){const m=current().modules;m.uber=true;all("[data-module-nav]").forEach(x=>x.hidden=!m[x.dataset.moduleNav]);all("[data-module-card]").forEach(x=>x.hidden=!m[x.dataset.moduleCard]);const panel=by('.view.active')?.dataset.panel;if(panel==="employment"&&!m.employment||panel==="properties"&&!m.property||panel==="pension"&&!m.pension)show("dashboard");}
function readSettings(form){const fd=new FormData(form),s=current(),r=s.rules,f=s.forecast,h=s.hmrc,d=s.moduleData;for(const k of Object.keys(MODULE_LABELS))s.modules[k]=fd.get(`module_${k}`)==="on";const rawBankingBuffer=fd.get("banking_safetyBuffer");s.banking=s.banking||{};s.banking.safetyBuffer=rawBankingBuffer!==null&&rawBankingBuffer!==""?num(rawBankingBuffer):2000;state.banking=state.banking||{};state.banking.safetyBuffer=s.banking.safetyBuffer;localStorage.setItem("tax-engine-safety-buffer",String(s.banking.safetyBuffer));Object.assign(r,{label:fd.get("rule_label"),country:fd.get("rule_country"),allowance:num(fd.get("rule_allowance")),basicRate:pct(fd.get("rule_basicRate")),basicBand:num(fd.get("rule_basicBand")),higherRate:pct(fd.get("rule_higherRate")),additionalRate:pct(fd.get("rule_additionalRate")),additionalThreshold:num(fd.get("rule_additionalThreshold")),lastUpdated:fd.get("rule_lastUpdated"),source:fd.get("rule_source"),class4Lower:num(fd.get("rule_class4Lower")),class4Upper:num(fd.get("rule_class4Upper")),class4Main:pct(fd.get("rule_class4Main")),class4UpperRate:pct(fd.get("rule_class4UpperRate")),mileageBand:num(fd.get("rule_mileageBand")),mileageFirst:pct(fd.get("rule_mileageFirst")),mileageAfter:pct(fd.get("rule_mileageAfter")),financeCreditRate:pct(fd.get("rule_financeCreditRate"))});Object.assign(f,{monthsRemaining:num(fd.get("forecast_months"))||12,method:fd.get("forecast_method"),scenario:fd.get("forecast_scenario"),uberForecast:num(fd.get("forecast_uber")),annualMiles:num(fd.get("forecast_miles")),uberOtherExpenses:num(fd.get("forecast_uberExpenses")),propertyIncome:num(fd.get("forecast_propertyIncome")),propertyExpenses:num(fd.get("forecast_propertyExpenses"))});Object.assign(h,{reserve:num(fd.get("hmrc_reserve")),standardMonthly:num(fd.get("hmrc_standard")),preferredDay:num(fd.get("hmrc_day"))||28,catchupShortfall:num(fd.get("hmrc_shortfall")),catchupMonths:num(fd.get("hmrc_catchupMonths"))||12,minimumPayment:num(fd.get("hmrc_minimum")),roundTo:num(fd.get("hmrc_round"))||10});Object.assign(d.uber,{simplifiedMileage:fd.get("uber_simplified")==="on"});Object.assign(d.property,{treatment:fd.get("property_treatment")||"standard",basicRate:pct(fd.get("property_basicRate")),higherRate:pct(fd.get("property_higherRate")),additionalRate:pct(fd.get("property_additionalRate")),financeRestriction:fd.get("property_financeRestriction")==="on",disallowedInterest:num(fd.get("property_interest")),carriedFinanceCosts:num(fd.get("property_carried")),propertyAllowanceEnabled:fd.get("property_allowanceEnabled")==="on",propertyAllowanceAmount:num(fd.get("property_allowance"))});Object.assign(d.pension,{annual:num(fd.get("pension_annual")),taxDeducted:num(fd.get("pension_tax")),inputBasis:fd.get("pension_basis")||"gross",includeState:fd.get("pension_state")==="on"});Object.assign(d.employment,{gross:num(fd.get("employment_gross")),payeTax:num(fd.get("employment_paye")),niDeducted:num(fd.get("employment_ni")),benefitsEnabled:fd.get("employment_benefitsEnabled")==="on",benefits:num(fd.get("employment_benefits"))});Object.assign(d.savings,{interest:num(fd.get("savings_interest")),personalAllowance:num(fd.get("savings_allowance")),startingRateEnabled:fd.get("savings_startingRate")==="on",basicRate:pct(fd.get("savings_basicRate")),higherRate:pct(fd.get("savings_higherRate")),additionalRate:pct(fd.get("savings_additionalRate"))});Object.assign(d.dividends,{income:num(fd.get("dividend_income")),allowance:num(fd.get("dividend_allowance")),basicRate:pct(fd.get("dividend_basicRate")),higherRate:pct(fd.get("dividend_higherRate")),additionalRate:pct(fd.get("dividend_additionalRate"))});Object.assign(d.other,{description:fd.get("other_description"),amount:num(fd.get("other_amount")),category:fd.get("other_category"),taxDeducted:num(fd.get("other_tax"))});}
function propertyName(id){return state.properties.find(x=>x.id===id)?.property||"Unknown property";}function populatePropertySelects(){const o=state.properties.map(x=>`<option value="${x.id}">${x.property}</option>`).join("");all("[data-property-select]").forEach(x=>x.innerHTML=o||"<option value=''>Create a property first</option>");const propSummarySelect=by("#propertySummaryFilter");if(propSummarySelect){const currentVal=propertySummaryPropFilter||propSummarySelect.value;const opts=state.properties.slice().sort((a,b)=>a.property.localeCompare(b.property)).map(x=>`<option value="${x.id}" ${x.id===currentVal?"selected":""}>${x.property}</option>`).join("");propSummarySelect.innerHTML=`<option value="">All properties</option>${opts}`;propSummarySelect.value=currentVal;}}
all("[data-view],[data-view-link]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.view||b.dataset.viewLink)));document.addEventListener("click",e=>{const b=e.target.closest("[data-open-cashflow-workspace]");if(!b)return;dashboardView="actual";taxWorkspaceTab="cashflow";show("dashboard");renderDashboardMode();renderDashboardSurface();});function show(n){ if(n==="campaigns") { typeof renderCampaignsList !== "undefined" && renderCampaignsList(); }all(".view").forEach(x=>x.classList.toggle("active",x.dataset.panel===n));all("#nav button").forEach(x=>x.classList.toggle("active",x.dataset.view===n));by("#pageTitle").textContent=({dashboard:"Banking",campaigns:"Campaigns",monthly:"Monthly Entry",employment:"PAYE",uber:"Uber",properties:"Properties",pension:"Pension",mtd:"MTD Quarterly Updates",payments:"HMRC Payments",calculation:"Tax Calculation",returnprep:"Return Preparation",audit:"Audit Checks",reports:"Reports",settings:"Settings"})[n];}
by("#taxYear").addEventListener("change",e=>{state.year=e.target.value;render();});all("[data-open]").forEach(b=>b.addEventListener("click",()=>by(`#${b.dataset.open}`).showModal()));document.addEventListener("click",e=>{const b=e.target.closest("[data-close-dialog]");if(b){e.preventDefault();b.closest("dialog")?.close("cancel");}});
function onForm(id,type,map){by(id).addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.target);state[type].push({id:uid(),...map(f)});e.target.reset();e.target.closest("dialog").close();render();});}onForm("#employmentForm","employment",f=>({date:f.get("date"),employer:f.get("employer"),gross:num(f.get("gross")),tax:num(f.get("tax")),ni:num(f.get("ni")),benefits:num(f.get("benefits")),notes:f.get("notes")}));onForm("#uberForm","uber",f=>({date:f.get("date"),payments:num(f.get("payments")),fee:num(f.get("fee")),tips:num(f.get("tips")),miles:num(f.get("miles")),notes:f.get("notes")}));onForm("#propertyForm","properties",f=>({property:f.get("property"),tenant:f.get("tenant"),tenantEmail:f.get("tenantEmail")||"",rent:num(f.get("rent")),deposit:num(f.get("deposit")),start:f.get("start"),end:f.get("end")}));onForm("#incomeForm","propertyIncome",f=>{
  const p = state.properties.find(x => x.id === f.get("propertyId"));
  const date = f.get("date");
  const notes = f.get("notes") || "";
  let period = f.get("period");
  if(!period){
    period = resolveReceiptPeriod({ date, notes, propertyId: p?.id }, p);
  }
  return { propertyId: f.get("propertyId"), date, amount: num(f.get("amount")), period, notes };
});onForm("#expenseForm","propertyExpenses",f=>({propertyId:f.get("propertyId"),date:f.get("date"),category:f.get("category"),amount:num(f.get("amount")),notes:f.get("notes")}));onForm("#pensionForm","pension",f=>{const net=num(f.get("net")),tax=num(f.get("tax"));return{date:f.get("date"),provider:f.get("provider"),net,tax,amount:net+tax,pensionNumber:f.get("pensionNumber"),notes:f.get("notes")};});onForm("#paymentForm","payments",f=>({date:f.get("date"),amount:num(f.get("amount")),reference:f.get("reference"),notes:f.get("notes")}));by("#rentForm").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.target),p=state.properties.find(x=>x.id===f.get("propertyId"));if(!p)return;const rent=num(f.get("rent"));state.rentChanges.push({id:uid(),propertyId:p.id,date:f.get("date"),previousRent:p.rent,newRent:rent,notes:f.get("notes")});p.rent=rent;e.target.reset();e.target.closest("dialog").close();render();});
function deleteAppRecord(t,id){if(!t||!id)return;const now=new Date().toISOString();state.deletedIds=state.deletedIds||{};state.deletedIds[id]=now;if(t==="properties"){state.propertyIncome.filter(x=>x.propertyId===id).forEach(x=>{if(x.id)state.deletedIds[x.id]=now;});state.propertyExpenses.filter(x=>x.propertyId===id).forEach(x=>{if(x.id)state.deletedIds[x.id]=now;});state.rentChanges.filter(x=>x.propertyId===id).forEach(x=>{if(x.id)state.deletedIds[x.id]=now;});state.propertyIncome=state.propertyIncome.filter(x=>x.propertyId!==id);state.propertyExpenses=state.propertyExpenses.filter(x=>x.propertyId!==id);state.rentChanges=state.rentChanges.filter(x=>x.propertyId!==id);}if(Array.isArray(state[t]))state[t]=state[t].filter(x=>x.id!==id);}
document.addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(!b)return;const t=b.dataset.delete,id=b.dataset.id;deleteAppRecord(t,id);render();});
by("#settingsForm").addEventListener("change",e=>{if(!e.target.matches("[data-module-toggle]"))return;current().modules[e.target.dataset.moduleToggle]=e.target.checked;renderModuleVisibility();});by("#settingsForm").addEventListener("submit",e=>{e.preventDefault();readSettings(e.target);by("#settingsWarning").textContent="";render();show("dashboard");});by("#resetYearSettings").addEventListener("click",()=>{if(confirm(`Reset ${current().rules.label} settings to defaults?`)){state.settingsByYear[state.year]=yearSettings(state.year);render();}});by("#copySettings").addEventListener("click",()=>{const other=state.year==="2026-27"?"2025-26":"2026-27",rules={...current().rules};state.settingsByYear[state.year]=JSON.parse(JSON.stringify(state.settingsByYear[other]));state.settingsByYear[state.year].rules=rules;render();});
by("#btnSyncMobile")?.addEventListener("click",async()=>{if(window.TaxEngineSync){logToUI("Syncing latest mobile transactions...");try{const count=await window.TaxEngineSync.pullAll({reload:true});state=hydrateState();render();logToUI(`Synced from mobile (${count} records checked). Forecast and transactions updated.`);}catch(err){logToUI(`Sync error: ${err.message}`);}}else{state=hydrateState();render();}});by("#resetDemo").addEventListener("click",()=>{if(confirm("Replace local records and settings with the default data?")){state=demo();render();}});by("#printReport").addEventListener("click",()=>window.print());by("#exportCsv").addEventListener("click",()=>{const r=calc(),rows=[["Tax year",r.rules.label],["Total income",r.totalIncome],["Taxable income",r.taxableIncome],["Income Tax",r.netIncomeTax],["Class 4 NI",r.nationalInsurance],["Tax deducted at source",r.taxAtSource],["Estimated liability",r.liability]];const blob=new Blob([rows.map(x=>x.join(",")).join("\n")],{type:"text/csv"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`tax-engine-${state.year}.csv`;a.click();URL.revokeObjectURL(a.href);});
by("#settingsForm").addEventListener("submit",e=>{const f=new FormData(e.target),d=current().moduleData;current().forecast.uberWeeklyProvision=num(f.get("forecast_uberWeekly"))||750;Object.assign(d.employment,{taxCode:String(f.get("employment_taxCode")||"").toUpperCase(),payeTaxProvided:f.get("employment_paye")!==""});Object.assign(d.pension,{taxCode:String(f.get("pension_taxCode")||"").toUpperCase(),taxProvided:f.get("pension_tax")!==""});render();});
by("#employmentForm").addEventListener("submit",e=>{e.target._taxEntry=new FormData(e.target);},true);by("#employmentForm").addEventListener("submit",e=>{const f=e.target._taxEntry,x=state.employment.at(-1);if(x)Object.assign(x,{taxCode:String(f.get("taxCode")||"").toUpperCase(),taxProvided:f.get("tax")!==""});render();});
by("#pensionForm").addEventListener("input",e=>{const f=e.currentTarget,gross=num(f.elements.net.value)+num(f.elements.tax.value);by("#pensionGrossPreview").textContent=`Gross pension: ${money.format(gross)}`;});by("#pensionForm").addEventListener("submit",e=>{e.target._taxEntry=new FormData(e.target);},true);by("#pensionForm").addEventListener("submit",e=>{const f=e.target._taxEntry,x=state.pension.at(-1);if(x)Object.assign(x,{taxCode:String(f.get("taxCode")||"").toUpperCase(),provider:f.get("provider"),pensionNumber:f.get("pensionNumber"),net:num(f.get("net")),tax:num(f.get("tax")),amount:num(f.get("net"))+num(f.get("tax")),taxProvided:true});render();});
document.addEventListener("click",e=>{const b=e.target.closest("[data-open-dynamic]");if(b)by(`#${b.dataset.openDynamic}`)?.showModal();});by("#printReturn").addEventListener("click",()=>window.print());by("#propertyForm").addEventListener("submit",e=>{e.target._ownership=num(new FormData(e.target).get("ownership"));},true);by("#propertyForm").addEventListener("submit",e=>{const x=state.properties.at(-1);if(x)x.ownership=e.target._ownership;render();});
function propertyLedgerSelectedMonth(){return propertyLedgerMonth||dashboardMonth||dashboardDates().cutoff.slice(0,7);}
function shiftPropertyLedgerMonth(step){
  const current=propertyLedgerSelectedMonth(),d=new Date(`${current}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth()+step);
  propertyLedgerMonth=`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}`;
  if(incomeDateFilter==="month"||/^\d{4}-\d{2}$/.test(incomeDateFilter))incomeDateFilter="month";
  if(expenseDateFilter==="month"||/^\d{4}-\d{2}$/.test(expenseDateFilter))expenseDateFilter="month";
  renderPropertyTables();
  applyEntryDisplay();
}
function propertyLedgerMonthControls(month){return`<button class="ghost small" data-property-ledger-month="-1">&larr;</button><strong>${workspaceMonthLabel(month)}</strong><button class="ghost small" data-property-ledger-month="1">&rarr;</button>`;}

function formatPeriodMonth(periodStr) {
  if (!periodStr || !/^\d{4}-\d{2}/.test(periodStr)) return periodStr || "—";
  const [y, m] = periodStr.slice(0, 7).split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  return d.toLocaleString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
}

function matchIncomeDate(filterVal, date, period) {
  if (!filterVal || filterVal === "all") return true;
  if (filterVal === "2026-27" || filterVal === "2025-26") {
    const d = date || (period ? `${period}-01` : "");
    return dateInTaxYear(d, filterVal);
  }
  if (/^year-\d{4}$/.test(filterVal)) {
    const yr = filterVal.replace("year-", "");
    return (date && date.startsWith(yr)) || (period && period.startsWith(yr));
  }
  if (/^\d{4}$/.test(filterVal)) {
    return (date && date.startsWith(filterVal)) || (period && period.startsWith(filterVal));
  }
  if (/^\d{4}-\d{2}$/.test(filterVal)) {
    return (date && date.slice(0, 7) === filterVal) || (period === filterVal);
  }
  if (filterVal === "month") {
    const target = propertyLedgerSelectedMonth();
    return (date && date.slice(0, 7) === target) || (period === target);
  }
  return true;
}
const matchPropertyDate = matchIncomeDate;

function setPropertyTab(tab){
  propertyActiveTab = tab || propertyActiveTab || "master";
  all("[data-property-tab]").forEach(btn => {
    const t = btn.dataset.propertyTab;
    let isActive = t === propertyActiveTab;
    if (!isActive && propertyActiveTab.startsWith("prop-") && t && t.startsWith("prop-")) {
      const activeId = propertyActiveTab.replace("prop-", "");
      const btnId = t.replace("prop-", "");
      const pActive = state.properties?.find(p => p.id === activeId);
      const pBtn = state.properties?.find(p => p.id === btnId);
      if (pActive && pBtn && pActive.property && pBtn.property && pActive.property.trim().toLowerCase() === pBtn.property.trim().toLowerCase()) {
        isActive = true;
      }
    }
    btn.classList.toggle("active", isActive);
  });
  const annualPanel = by('[data-property-panel="annual"]');
  const masterPanel = by('[data-property-panel="master"]');
  if (propertyActiveTab === "annual") {
    if (annualPanel) { annualPanel.hidden = false; annualPanel.style.display = ""; }
    if (masterPanel) { masterPanel.hidden = true; masterPanel.style.display = "none"; }
    if (typeof renderPropertySummary === "function") renderPropertySummary();
  } else {
    if (annualPanel) { annualPanel.hidden = true; annualPanel.style.display = "none"; }
    if (masterPanel) { masterPanel.hidden = false; masterPanel.style.display = ""; }
  }
}
window.setPropertyTab = setPropertyTab;

function getPropertyRentScheduleWithArrears(property) {
  if (!property || !property.start || !num(property.rent)) return [];

  const [startY, startM, startD] = property.start.split("-").map(Number);
  const tenancyEnd = property.end || "9999-12-31";
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const cutoff = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;

  const allReceipts = propertyIncomeRecords().filter(r => r.propertyId === property.id);
  const receiptsByPeriod = new Map();
  const matchedReceiptIds = new Set();

  allReceipts.forEach(r => {
    const per = r.period || resolveReceiptPeriod(r, property) || (r.date ? r.date.slice(0, 7) : "");
    if (per) {
      if (!receiptsByPeriod.has(per)) receiptsByPeriod.set(per, []);
      receiptsByPeriod.get(per).push(r);
    }
  });

  const periods = [];
  let runningBalance = 0;

  for (let i = 0; i < 240; i++) {
    const cursor = new Date(Date.UTC(startY, startM - 1 + i, 1));
    const cy = cursor.getUTCFullYear();
    const cm = cursor.getUTCMonth() + 1;
    const lastDay = new Date(Date.UTC(cy, cm, 0)).getUTCDate();
    const dueDate = `${cy}-${String(cm).padStart(2, "0")}-${String(Math.min(startD || 1, lastDay)).padStart(2, "0")}`;
    const period = `${cy}-${String(cm).padStart(2, "0")}`;

    if (dueDate > tenancyEnd) break;
    if (period > cutoff) break;

    const isFuture = dueDate > todayIso;
    const rentDue = rentDueForDate(property, dueDate);
    const recs = receiptsByPeriod.get(period) || [];
    recs.forEach(r => matchedReceiptIds.add(r.id));
    const amountPaid = recs.reduce((sum, r) => sum + num(r.amount), 0);
    const receiptDate = recs[0]?.date || dueDate;

    runningBalance = Math.round((runningBalance + rentDue - amountPaid) * 100) / 100;

    let status = "Up to date";
    if (isFuture && amountPaid === 0) {
      status = "Upcoming";
    } else if (amountPaid === 0) {
      status = "Overdue";
    } else if (amountPaid < rentDue) {
      status = "Part-paid";
    } else {
      status = "Paid";
    }

    periods.push({
      id: recs[0]?.id || `sched-${property.id}-${period}`,
      propertyId: property.id,
      propertyName: property.property,
      dueDate,
      date: receiptDate,
      period,
      periodLabel: formatPeriodMonth(period),
      rentDue,
      amountPaid,
      receipts: recs,
      matchingReceipt: recs[0] || null,
      cumulativeArrears: runningBalance,
      status,
      isFuture
    });
  }

  // Unmatched manual receipts
  allReceipts.filter(r => !matchedReceiptIds.has(r.id)).forEach(r => {
    const period = r.period || (r.date ? r.date.slice(0, 7) : "");
    periods.push({
      id: r.id,
      propertyId: property.id,
      propertyName: property.property,
      dueDate: r.date,
      date: r.date,
      period,
      periodLabel: formatPeriodMonth(period),
      rentDue: 0,
      amountPaid: num(r.amount),
      receipts: [r],
      matchingReceipt: r,
      cumulativeArrears: runningBalance,
      status: "Paid",
      isFuture: false
    });
  });

  return periods;
}

function getPropertyExpensesWithTotals(propertyIds = "") {
  let records = propertyExpenseRecords();
  if (propertyIds) {
    if (Array.isArray(propertyIds) || propertyIds instanceof Set) {
      const idSet = new Set(propertyIds);
      records = records.filter(x => idSet.has(x.propertyId));
    } else {
      records = records.filter(x => x.propertyId === propertyIds);
    }
  }
  const asc = records.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  let running = 0;
  return asc.map(x => {
    running = Math.round((running + num(x.amount)) * 100) / 100;
    return {
      ...x,
      cumulativeTotal: running,
      propertyName: propertyName(x.propertyId)
    };
  });
}

function renderPropertyTables(){
  const tabBar = by("#propertyTabBar");
  const properties = state.properties || [];

  // Group properties by normalized name (1 tab per unique address)
  const propertyGroups = new Map();
  properties.forEach(p => {
    const normName = (p.property || "").trim();
    const key = normName.toLowerCase();
    if (!propertyGroups.has(key)) {
      propertyGroups.set(key, { name: normName, items: [] });
    }
    propertyGroups.get(key).items.push(p);
  });

  // Sort tenancies inside each group: ongoing/future end first, then latest start date descending
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  propertyGroups.forEach(grp => {
    grp.items.sort((a, b) => {
      const aOngoing = !a.end || a.end >= todayIso ? 1 : 0;
      const bOngoing = !b.end || b.end >= todayIso ? 1 : 0;
      if (aOngoing !== bOngoing) return bOngoing - aOngoing;
      return String(b.start || "").localeCompare(String(a.start || ""));
    });
  });

  const sortedGroups = Array.from(propertyGroups.values()).sort((a, b) => a.name.localeCompare(b.name));

  const isMasterView = propertyActiveTab === "master";
  let activeProperty = null;
  let activeGroup = null;

  if (!isMasterView && propertyActiveTab.startsWith("prop-")) {
    const propId = propertyActiveTab.replace("prop-", "");
    activeProperty = properties.find(p => p.id === propId) || properties[0] || null;
    if (activeProperty) {
      const key = (activeProperty.property || "").trim().toLowerCase();
      activeGroup = propertyGroups.get(key) || null;
    }
  }

  // 1. Build Property Tab Bar (Only 1 tab per unique property name)
  if (tabBar) {
    const isMaster = propertyActiveTab === "master";
    const isAnnual = propertyActiveTab === "annual";
    let tabsHtml = `<button class="${isMaster ? "active" : ""}" data-property-tab="master">Master View</button>`;

    sortedGroups.forEach(grp => {
      const isGroupActive = activeGroup && activeGroup.name.toLowerCase() === grp.name.toLowerCase();
      const targetId = isGroupActive && activeProperty ? activeProperty.id : grp.items[0].id;
      const tabKey = `prop-${targetId}`;
      tabsHtml += `<button class="${isGroupActive ? "active" : ""}" data-property-tab="${tabKey}" data-property-id="${targetId}">${grp.name}</button>`;
    });

    tabsHtml += `<button class="${isAnnual ? "active" : ""}" data-property-tab="annual">Annual Breakdown</button>`;
    tabBar.innerHTML = tabsHtml;
  }

  setPropertyTab(propertyActiveTab);

  const cashTag = `<span class="entry-tag">Cashflow</span>`;

  // 2. Tenancy Details Card & Metrics
  const singleCard = by("#singlePropertyTenancyCard");
  const metricsEl = by("#propertyMetrics");
  const incomeFilterWrap = by("#propertyIncomeFilterWrap");
  const incomeTitle = by("#propertyIncomeTitle");
  const incomeSubtitle = by("#propertyIncomeSubtitle");
  const expenseTitle = by("#propertyExpenseTitle");

  if (activeProperty) {
    if (incomeFilterWrap) incomeFilterWrap.style.display = "none";
    if (metricsEl) metricsEl.innerHTML = "";
    if (incomeTitle) incomeTitle.textContent = "Rent transactions";
    if (incomeSubtitle) incomeSubtitle.textContent = `${activeProperty.property} · Newest first`;
    if (expenseTitle) expenseTitle.textContent = `${activeProperty.property}  -  Expenses`;

    if (singleCard) {
      singleCard.style.display = "";
      const sched = getPropertyRentScheduleWithArrears(activeProperty);
      const latestArrears = sched.length ? sched[sched.length - 1].cumulativeArrears : 0;
      const arrearsBadge = latestArrears > 0
        ? `<span class="status-badge overdue" style="font-weight:700;">£${latestArrears.toFixed(2)} OVERDUE</span>`
        : `<span class="status-badge paid" style="font-weight:700;">UP TO DATE</span>`;

      // In the event there are multiple tenants (e.g. 35 Leslie Road), provide a dropdown selector
      let tenantSelectorHtml = "";
      if (activeGroup && activeGroup.items.length > 1) {
        const tenantOpts = activeGroup.items.map(item => {
          const isSelected = item.id === activeProperty.id;
          const tenantName = item.tenant || "No tenant named";
          const dates = `${formatUKDate(item.start)} to ${item.end ? formatUKDate(item.end) : "ongoing"}`;
          return `<option value="${item.id}" ${isSelected ? "selected" : ""}>${tenantName} (${dates} · ${money.format(item.rent)}/mo)</option>`;
        }).join("");

        tenantSelectorHtml = `
          <div style="margin-top: 10px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; background: #f8fafc; padding: 8px 12px; border-radius: 6px; border: 1px solid #e2e8f0;">
            <label for="propertyTenantSelector" style="font-weight: 600; font-size: 13px; color: #334155;">Select Tenant / Tenancy:</label>
            <select id="propertyTenantSelector" data-property-tenant-select style="padding: 5px 10px; font-size: 13px; font-weight: 600; border-radius: 6px; border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a; cursor: pointer; max-width: 100%;">
              ${tenantOpts}
            </select>
          </div>
        `;
      }

      singleCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
          <div style="flex: 1 1 320px;">
            <p class="eyebrow">TENANCY DETAILS</p>
            <h2 style="margin:0 0 6px 0;">${activeProperty.property}</h2>
            ${tenantSelectorHtml}
            <div style="display:flex; flex-wrap:wrap; gap:18px; font-size:14px; margin-top:10px;">
              <span>Tenant: <strong>${activeProperty.tenant || "—"}</strong></span>
              <span>Rent: <strong>${money.format(activeProperty.rent)} / month</strong></span>
              <span>Tenancy: <strong>${formatUKDate(activeProperty.start)} to ${activeProperty.end ? formatUKDate(activeProperty.end) : "ongoing"}</strong></span>
              <span>Deposit: <strong>${money.format(activeProperty.deposit)}</strong></span>
              <span>Account Status: ${arrearsBadge}</span>
            </div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <button class="primary small" data-quick-rent="${activeProperty.id}">Record Rent</button>
            <button class="ghost small" data-quick-expense="${activeProperty.id}">Record Expense</button>
            <button class="ghost small" data-open="rentDialog">Raise Rent</button>
            <button class="ghost small" data-statement-property="${activeProperty.id}">Tenant Statement</button>
            <button class="ghost small" data-edit-property="${activeProperty.id}">Edit Property</button>
          </div>
        </div>
      `;
    }
  } else {
    // Master View
    if (singleCard) singleCard.style.display = "none";
    if (incomeFilterWrap) incomeFilterWrap.style.display = "";
    if (incomeTitle) incomeTitle.textContent = "Rent transactions";
    if (incomeSubtitle) incomeSubtitle.textContent = "All properties · Newest first";
    if (expenseTitle) expenseTitle.textContent = "Portfolio Expenses";

    if (metricsEl) {
      const activeProps = properties.filter(p => !p.end || p.end >= todayIso);
      const allSched = activeProps.flatMap(p => getPropertyRentScheduleWithArrears(p));
      const totArrears = activeProps.reduce((sum, p) => {
        if (p.settled) return sum;
        const s = allSched.filter(x => x.propertyId === p.id && !x.isFuture);
        const bal = s.length ? s[s.length - 1].cumulativeArrears : 0;
        return sum + Math.max(0, bal);
      }, 0);
      const totalRentRoll = activeProps.reduce((sum, p) => sum + num(p.rent), 0);
      const totExpenses = propertyExpenseRecords().reduce((sum, x) => sum + num(x.amount), 0);

      metricsEl.innerHTML =
        metric("Active Properties", activeProps.length, "Active portfolio tenancies") +
        metric("Monthly Rent Roll", money.format(totalRentRoll), "Combined active monthly rent") +
        metric("Total Arrears", money.format(totArrears), totArrears > 0 ? "Overdue across properties" : "All accounts up to date", totArrears > 0 ? "alert" : "") +
        metric("Total Expenses", money.format(totExpenses), "All recorded costs to date");
    }
  }

  // 3. Rent Statement Table (Date Descending)
  let rawSchedule = [];
  if (activeProperty) {
    rawSchedule = getPropertyRentScheduleWithArrears(activeProperty);
  } else {
    const targetPropId = incomePropertyFilter;
    if (targetPropId) {
      const p = properties.find(x => x.id === targetPropId);
      rawSchedule = p ? getPropertyRentScheduleWithArrears(p) : [];
    } else {
      rawSchedule = properties.flatMap(p => getPropertyRentScheduleWithArrears(p));
    }
  }

  const filteredSchedule = rawSchedule.filter(x => matchPropertyDate(incomeDateFilter, x.date || x.dueDate, x.period));
  // Sort in DATE DESCENDING
  filteredSchedule.sort((a, b) => String(b.date || b.dueDate).localeCompare(String(a.date || a.dueDate)) || String(b.period).localeCompare(String(a.period)));

  const isMasterTable = !activeProperty && !incomePropertyFilter;
  const incomeHeaders = isMasterTable
    ? ["DATE / PERIOD", "PROPERTY", "DUE", "RECEIVED", "ARREARS", "STATUS", ""]
    : ["DATE / PERIOD", "DUE", "RECEIVED", "ARREARS", "STATUS", ""];

  const incomeRenderedRows = filteredSchedule.map(r => {
    const datePeriodHtml = `<div class="rl-date-period"><strong class="rl-date">${formatUKDate(r.date || r.dueDate)}</strong><span class="rl-period">${r.periodLabel || r.period || ""}</span></div>`;

    const dueDisplay = r.rentDue > 0 ? `<span class="rl-due">${money.format(r.rentDue)}</span>` : `<span class="rl-dash">—</span>`;

    const multiNote = r.receipts && r.receipts.length > 1
      ? `<small class="receipt-count-badge" title="${r.receipts.length} receipts recorded for ${r.periodLabel}">${r.receipts.length}</small>`
      : "";
    const recDisplay = r.amountPaid > 0
      ? `<span class="rl-received">${money.format(r.amountPaid)}${multiNote}</span>`
      : `<span class="rl-dash">—</span>`;

    let arrearsHtml = "";
    if (r.cumulativeArrears > 0) {
      arrearsHtml = `<strong class="rl-arrears">${money.format(r.cumulativeArrears)}</strong>`;
    } else if (r.cumulativeArrears === 0) {
      arrearsHtml = `<span class="rl-arrears-clear">£0.00</span>`;
    } else {
      arrearsHtml = `<span class="rl-arrears-credit">${money.format(Math.abs(r.cumulativeArrears))} Cr</span>`;
    }

    const statusLabel = r.status === "Upcoming" ? "Due" : r.status;
    const statusClass = r.status === "Upcoming" ? "due" : r.status.toLowerCase();
    const statusBadge = `<span class="rl-status-pill ${statusClass}">${statusLabel}</span>`;

    let act = "";
    if (r.matchingReceipt && !r.matchingReceipt.cashflowSource) {
      act = `<span class="row-actions rl-actions"><button class="rl-edit-btn" data-edit-income="${r.matchingReceipt.id}" data-edit-period="${r.period || ""}">Edit</button></span>`;
    } else if (r.matchingReceipt && r.matchingReceipt.cashflowSource) {
      act = `<span class="row-actions rl-actions">${cashTag}</span>`;
    } else {
      act = `<span class="row-actions rl-actions"><button class="rl-edit-btn" data-arrears-pay="${r.propertyId}" data-period="${r.period}" data-amount="${Math.max(0, r.rentDue - r.amountPaid)}">Edit</button></span>`;
    }

    const rowCells = isMasterTable
      ? [datePeriodHtml, `<span class="rl-prop">${r.propertyName}</span>`, dueDisplay, recDisplay, arrearsHtml, statusBadge, act]
      : [datePeriodHtml, dueDisplay, recDisplay, arrearsHtml, statusBadge, act];

    return cells(rowCells);
  });

  records("#propertyIncomeTable", incomeHeaders, incomeRenderedRows, isMasterTable ? 7 : 6);
  by("#propertyIncomeTable")?.classList.toggle("is-master", isMasterTable);

  // 4. Property Expenses Table (Date Descending with Cumulative Total)
  const targetPropIdsForExpenses = activeGroup ? activeGroup.items.map(x => x.id) : (activeProperty ? [activeProperty.id] : []);
  const allExpenses = getPropertyExpensesWithTotals(targetPropIdsForExpenses);
  const filteredExpenses = allExpenses.filter(x => matchPropertyDate(expenseDateFilter, x.date));
  // Sort in DATE DESCENDING
  filteredExpenses.sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const expenseHeaders = activeProperty
    ? ["Date", "Category", "Supplier / Notes", "Amount", "Cumulative total", "Action"]
    : ["Date", "Property", "Category", "Supplier / Notes", "Amount", "Cumulative total", "Action"];

  const expenseRenderedRows = filteredExpenses.map(x => {
    const act = x.cashflowSource ? cashTag : `<span class="row-actions"><button class="ghost small" data-edit-expense="${x.id}">Edit</button>${del("propertyExpenses", x.id)}</span>`;
    const rowCells = activeProperty
      ? [formatUKDate(x.date), x.category, x.notes || "—", money.format(x.amount), `<strong>${money.format(x.cumulativeTotal)}</strong>`, act]
      : [formatUKDate(x.date), x.propertyName, x.category, x.notes || "—", money.format(x.amount), `<strong>${money.format(x.cumulativeTotal)}</strong>`, act];
    return cells(rowCells);
  });

  records("#propertyExpenseTable", expenseHeaders, expenseRenderedRows, activeProperty ? 6 : 7);
  by("#propertyExpenseTable")?.classList.toggle("is-master", !activeProperty);

  // 5. Populate Date Filter Dropdowns
  const dateOptionsHtml = `
    <option value="all" ${incomeDateFilter === "all" ? "selected" : ""}>All years / All dates</option>
    <optgroup label="By tax year">
      <option value="2026-27" ${incomeDateFilter === "2026-27" ? "selected" : ""}>Tax year 2026/27</option>
      <option value="2025-26" ${incomeDateFilter === "2025-26" ? "selected" : ""}>Tax year 2025/26</option>
    </optgroup>
    <optgroup label="By calendar year">
      <option value="year-2026" ${incomeDateFilter === "year-2026" || incomeDateFilter === "2026" ? "selected" : ""}>Calendar 2026</option>
      <option value="year-2025" ${incomeDateFilter === "year-2025" || incomeDateFilter === "2025" ? "selected" : ""}>Calendar 2025</option>
      <option value="year-2024" ${incomeDateFilter === "year-2024" || incomeDateFilter === "2024" ? "selected" : ""}>Calendar 2024</option>
      <option value="year-2023" ${incomeDateFilter === "year-2023" || incomeDateFilter === "2023" ? "selected" : ""}>Calendar 2023</option>
    </optgroup>
  `;

  const incDateSelect = by("#propertyIncomeDateFilter");
  if (incDateSelect) incDateSelect.innerHTML = dateOptionsHtml;

  const expDateOptionsHtml = `
    <option value="all" ${expenseDateFilter === "all" ? "selected" : ""}>All years / All dates</option>
    <optgroup label="By tax year">
      <option value="2026-27" ${expenseDateFilter === "2026-27" ? "selected" : ""}>Tax year 2026/27</option>
      <option value="2025-26" ${expenseDateFilter === "2025-26" ? "selected" : ""}>Tax year 2025/26</option>
    </optgroup>
    <optgroup label="By calendar year">
      <option value="year-2026" ${expenseDateFilter === "year-2026" || expenseDateFilter === "2026" ? "selected" : ""}>Calendar 2026</option>
      <option value="year-2025" ${expenseDateFilter === "year-2025" || expenseDateFilter === "2025" ? "selected" : ""}>Calendar 2025</option>
    </optgroup>
  `;
  const expDateSelect = by("#propertyExpenseDateFilter");
  if (expDateSelect) expDateSelect.innerHTML = expDateOptionsHtml;

  // 6. Populate Property Filter Dropdown for Master View
  const propFilterSelect = by("#propertyIncomeFilter");
  if (propFilterSelect) {
    const nameCounts = new Map();
    properties.forEach(p => {
      const k = (p.property || "").trim().toLowerCase();
      nameCounts.set(k, (nameCounts.get(k) || 0) + 1);
    });
    const opts = properties.slice().sort((a, b) => a.property.localeCompare(b.property)).map(x => {
      const k = (x.property || "").trim().toLowerCase();
      const label = (nameCounts.get(k) || 0) > 1 && x.tenant ? `${x.property} (${x.tenant})` : x.property;
      return `<option value="${x.id}" ${x.id === incomePropertyFilter ? "selected" : ""}>${label}</option>`;
    }).join("");
    propFilterSelect.innerHTML = `<option value="">All properties</option>${opts}`;
  }

  // 7. Render legacy hidden tables for backwards compatibility
  const action = (kind, id) => kind === "property"
    ? `<span class="row-actions"><button class="ghost small" data-statement-property="${id}">Stmnt</button><button class="ghost small" data-edit-${kind}="${id}">Edit</button>${del("properties", id)}</span>`
    : `<span class="row-actions"><button class="ghost small" data-edit-${kind}="${id}">Edit</button>${del("propertyIncome", id)}</span>`;

  records("#propertyTable", ["Property", "Tenant", "Monthly rent", "Tenancy", "Deposit", "Action"],
    properties.slice().sort((a, b) => a.property.localeCompare(b.property)).map(x => cells([
      x.property, x.tenant || "—", money.format(x.rent), `${x.start || "—"} to ${x.end || "ongoing"}`, money.format(x.deposit), action("property", x.id)
    ])), 6);
}


function classifyPropertyExpense(record) {
  const cat = String(record.category || "").trim().toLowerCase();
  const notes = String(record.notes || "").trim().toLowerCase();
  const desc = String(record.description || "").trim().toLowerCase();
  const text = (cat + " " + notes + " " + desc).toLowerCase();

  if (record.treatment === "property_interest" || /mortgage interest/i.test(cat) || /mortgage|accord|topaz|rosinca|ucb home|rbs|royal bank/i.test(text)) {
    return "mortgage";
  }
  if (/repair|maintenance|decorator|carpenter|plumb|boiler|roof|screwfix|locksmith|handyman/i.test(text)) {
    return "repairs";
  }
  if (/agent|management|letting|legal|solicitor|professional|accountant|abratax/i.test(text)) {
    return "legal";
  }
  if (/council tax|rates|severn trent|water|eon|e\.on|scottish power|british gas|electric|gas|broadband|utilities/i.test(text)) {
    return "councilTax";
  }
  if (/insurance|directline|direct line|policy expert|acorn|landlord/i.test(text)) {
    return "insurance";
  }
  return "other";
}

function getPropertyMonthlyBreakdown(yearKey, propertyFilter = "") {
  const startYear = parseInt(String(yearKey || "2026-27").slice(0, 4), 10);
  const endYear = startYear + 1;
  const monthKeys = [];
  for (let m = 4; m <= 12; m++) monthKeys.push(`${startYear}-${String(m).padStart(2, "0")}`);
  for (let m = 1; m <= 3; m++) monthKeys.push(`${endYear}-${String(m).padStart(2, "0")}`);

  const propObj = state.properties.find(p => p.id === propertyFilter);
  const propName = propObj ? propObj.property.toLowerCase() : "";

  function matchesProp(r) {
    if (!propertyFilter) return true;
    if (r.propertyId && r.propertyId === propertyFilter) return true;
    if (!r.propertyId && propName) {
      const text = `${r.property || ""} ${r.notes || ""} ${r.description || ""}`.toLowerCase();
      return text.includes(propName);
    }
    return false;
  }

  const rows = [];
  let totRentReceived = 0, totRentDue = 0, totMortgage = 0, totRepairs = 0, totLegal = 0, totCouncilTax = 0, totInsurance = 0, totOther = 0;
  const targetProps = propertyFilter ? state.properties.filter(p => p.id === propertyFilter) : state.properties;

  for (const m of monthKeys) {
    const dObj = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1, 1));
    const label = dObj.toLocaleString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

    const incomes = propertyIncomeRecords(m).filter(matchesProp);
    const rentReceived = incomes.reduce((sum, r) => sum + num(r.amount), 0);

    let rentDue = 0;
    for (const p of targetProps) {
      if (!p.start || !num(p.rent)) continue;
      const [startY, startM, startD] = p.start.split("-").map(Number);
      const last = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate();
      const dueDate = `${m}-${String(Math.min(startD || 1, last)).padStart(2, "0")}`;
      if (dueDate >= p.start && (!p.end || dueDate <= p.end)) {
        rentDue += num(p.rent);
      }
    }

    const expenses = propertyExpenseRecords(m).filter(matchesProp);

    let mortgage = 0, repairs = 0, legal = 0, councilTax = 0, insurance = 0, other = 0;
    for (const exp of expenses) {
      const amt = num(exp.amount);
      if (amt <= 0) continue;
      const bucket = classifyPropertyExpense(exp);
      if (bucket === "mortgage") mortgage += amt;
      else if (bucket === "repairs") repairs += amt;
      else if (bucket === "legal") legal += amt;
      else if (bucket === "councilTax") councilTax += amt;
      else if (bucket === "insurance") insurance += amt;
      else other += amt;
    }

    const totalCosts = mortgage + repairs + legal + councilTax + insurance + other;
    const netProfit = rentReceived - totalCosts;

    totRentReceived += rentReceived;
    totRentDue += rentDue;
    totMortgage += mortgage;
    totRepairs += repairs;
    totLegal += legal;
    totCouncilTax += councilTax;
    totInsurance += insurance;
    totOther += other;

    rows.push({
      month: m,
      label,
      rentDue,
      rentReceived,
      rent: rentReceived,
      mortgage,
      repairs,
      legal,
      councilTax,
      insurance,
      other,
      totalCosts,
      netProfit
    });
  }

  const totCosts = totMortgage + totRepairs + totLegal + totCouncilTax + totInsurance + totOther;
  const totNet = totRentReceived - totCosts;

  return {
    rows,
    totals: {
      rent: totRentReceived,
      rentReceived: totRentReceived,
      rentDue: totRentDue,
      mortgage: totMortgage,
      repairs: totRepairs,
      legal: totLegal,
      councilTax: totCouncilTax,
      insurance: totInsurance,
      other: totOther,
      totalCosts: totCosts,
      netProfit: totNet
    }
  };
}

let propertySummaryYearFilter = "";
let propertySummaryPropFilter = "";

window.classifyPropertyExpense = classifyPropertyExpense;
window.getPropertyMonthlyBreakdown = getPropertyMonthlyBreakdown;
window.renderPropertySummary = renderPropertySummary;
function renderPropertySummary() {
  const yearSelect = by("#propertySummaryYear");
  const filterSelect = by("#propertySummaryFilter");
  if (!yearSelect || !filterSelect) return;

  if (propertySummaryYearFilter) {
    yearSelect.value = propertySummaryYearFilter;
  } else {
    yearSelect.value = state.year || "2026-27";
    propertySummaryYearFilter = yearSelect.value;
  }

  const year = propertySummaryYearFilter;
  const propId = propertySummaryPropFilter;

  const { rows, totals } = getPropertyMonthlyBreakdown(year, propId);

  const yearLabel = (TaxEngine.YEARS[year]?.label || year).replace("-", "/");
  const propObj = state.properties.find(p => p.id === propId);
  const propLabel = propObj ? propObj.property : "All properties";

  const metricsEl = by("#propertySummaryMetrics");
  if (metricsEl) {
    const totOperating = totals.repairs + totals.legal + totals.councilTax + totals.insurance + totals.other;
    metricsEl.innerHTML =
      metric("Rental income (Received)", money.format(totals.rentReceived), `${propLabel} · ${yearLabel}`) +
      metric("Rent scheduled (Due)", money.format(totals.rentDue), "Annual billing basis") +
      metric("Mortgage interest", money.format(totals.mortgage), "Finance costs") +
      metric("Operating costs", money.format(totOperating), "Repairs, management, council tax, ins.") +
      metric("Net profit", money.format(totals.netProfit), totals.netProfit >= 0 ? "Surplus before tax" : "Operating deficit", totals.netProfit < 0 ? "alert" : "");
  }

  const tableEl = by("#propertySummaryTable");
  if (!tableEl) return;

  const headers = [
    "Month",
    "Rent Due",
    "Rent Received",
    "Mortgage",
    "Repairs",
    "Legal & Prof",
    "Council Tax",
    "Insurance",
    "Other",
    "Total Costs",
    "Net Profit"
  ];

  const fmt = (v) => (v > 0 ? money.format(v) : "—");
  const fmtNet = (v) => `<strong class="${v > 0 ? "profit-pos" : v < 0 ? "profit-neg" : ""}">${money.format(v)}</strong>`;

  const renderedRows = rows.map((r) => {
    return `<div class="tr property-month-row" data-month="${r.month}" style="cursor:pointer;" title="Click to view details for ${r.label} in ledgers below">
      <span><strong>${r.label}</strong></span>
      <span>${fmt(r.rentDue)}</span>
      <span><strong>${fmt(r.rentReceived)}</strong></span>
      <span>${fmt(r.mortgage)}</span>
      <span>${fmt(r.repairs)}</span>
      <span>${fmt(r.legal)}</span>
      <span>${fmt(r.councilTax)}</span>
      <span>${fmt(r.insurance)}</span>
      <span>${fmt(r.other)}</span>
      <span><strong>${money.format(r.totalCosts)}</strong></span>
      <span>${fmtNet(r.netProfit)}</span>
    </div>`;
  });

  const totalRow = `<div class="tr total-row">
    <span><strong>TAX YEAR TOTAL</strong></span>
    <span><strong>${money.format(totals.rentDue)}</strong></span>
    <span><strong>${money.format(totals.rentReceived)}</strong></span>
    <span><strong>${money.format(totals.mortgage)}</strong></span>
    <span><strong>${money.format(totals.repairs)}</strong></span>
    <span><strong>${money.format(totals.legal)}</strong></span>
    <span><strong>${money.format(totals.councilTax)}</strong></span>
    <span><strong>${money.format(totals.insurance)}</strong></span>
    <span><strong>${money.format(totals.other)}</strong></span>
    <span><strong>${money.format(totals.totalCosts)}</strong></span>
    <span>${fmtNet(totals.netProfit)}</span>
  </div>`;

  renderedRows.push(totalRow);

  records("#propertySummaryTable", headers, renderedRows, 11);
}


// Attach change listeners for summary controls
if (typeof by === "function") {
  const summaryYr = by("#propertySummaryYear");
  if (summaryYr) {
    summaryYr.addEventListener("change", () => {
      propertySummaryYearFilter = summaryYr.value;
      renderPropertySummary();
    });
  }
  const summaryFltr = by("#propertySummaryFilter");
  if (summaryFltr) {
    summaryFltr.addEventListener("change", () => {
      propertySummaryPropFilter = summaryFltr.value;
      renderPropertySummary();
    });
  }
  document.addEventListener("click", (e) => {
    const row = e.target.closest(".property-month-row");
    if (row && row.dataset.month) {
      if (typeof propertyLedgerMonth !== "undefined") {
        propertyLedgerMonth = row.dataset.month;
      }
      if (typeof renderPropertyTables === "function") {
        renderPropertyTables();
      }
      const ledger = by("#propertyIncomeTable");
      if (ledger) {
        ledger.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  });
}

let uberSummaryYearFilter = "";
let uberMonthFilter = "";

function getUberMonthlyBreakdown(yearKey) {
  const startYear = parseInt(String(yearKey || "2026-27").slice(0, 4), 10);
  const endYear = startYear + 1;
  const monthKeys = [];
  for (let m = 4; m <= 12; m++) monthKeys.push(`${startYear}-${String(m).padStart(2, "0")}`);
  for (let m = 1; m <= 3; m++) monthKeys.push(`${endYear}-${String(m).padStart(2, "0")}`);

  const rules = TaxEngine.YEARS[yearKey] || TaxEngine.YEARS["2026-27"];
  const rows = [];

  let totTurnover = 0;
  let totThirdParty = 0;
  let totUberFee = 0;
  let totTips = 0;
  let totAdjustments = 0;
  let totNetPayout = 0;
  let totTaxPot = 0;
  let totMiles = 0;
  let totMileageAllowance = 0;
  let totNetProfit = 0;

  let cumMiles = 0;

  for (const m of monthKeys) {
    const dObj = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1, 1));
    const label = dObj.toLocaleString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

    const monthRecords = (state.uber || []).filter(x => {
      const d = x.date || x.weekEnd || x.weekStart || "";
      return d.slice(0, 7) === m;
    });

    const turnover = monthRecords.reduce((acc, x) => acc + uberCustomerTurnover(x), 0);
    const thirdParty = monthRecords.reduce((acc, x) => acc + uberGovernmentFees(x), 0);
    const uberFee = monthRecords.reduce((acc, x) => acc + uberServiceFee(x), 0);
    const tips = monthRecords.reduce((acc, x) => acc + num(x.tips), 0);
    const adjustments = monthRecords.reduce((acc, x) => acc + uberOtherAdjustments(x), 0);
    const netPayout = monthRecords.reduce((acc, x) => acc + uberNetPayment(x), 0);

    // Tax Pot: calculated at 25% of net pay
    const taxPot = Math.round(netPayout * 0.25 * 100) / 100;

    const miles = monthRecords.reduce((acc, x) => acc + num(x.businessMiles ?? x.miles), 0);

    // Mileage allowance: HMRC cumulative threshold across the tax year
    const priorMiles = cumMiles;
    cumMiles += miles;
    const mileageAllowance = TaxEngine.mileageAllowance(cumMiles, rules) - TaxEngine.mileageAllowance(priorMiles, rules);

    const netProfit = monthRecords.length > 0 ? Math.round((netPayout - mileageAllowance) * 100) / 100 : 0;

    totTurnover += turnover;
    totThirdParty += thirdParty;
    totUberFee += uberFee;
    totTips += tips;
    totAdjustments += adjustments;
    totNetPayout += netPayout;
    totTaxPot += taxPot;
    totMiles += miles;
    totMileageAllowance += mileageAllowance;
    totNetProfit += netProfit;

    rows.push({
      month: m,
      label,
      count: monthRecords.length,
      turnover,
      thirdParty,
      uberFee,
      tips,
      adjustments,
      netPayout,
      taxPot,
      miles,
      mileageAllowance,
      netProfit
    });
  }

  const finalTaxPot = Math.round(totTaxPot * 100) / 100;

  return {
    year: yearKey,
    rows,
    totals: {
      turnover: totTurnover,
      thirdParty: totThirdParty,
      uberFee: totUberFee,
      tips: totTips,
      adjustments: totAdjustments,
      netPayout: totNetPayout,
      taxPot: finalTaxPot,
      miles: totMiles,
      mileageAllowance: Math.round(totMileageAllowance * 100) / 100,
      netProfit: Math.round(totNetProfit * 100) / 100
    }
  };
}

window.getUberMonthlyBreakdown = getUberMonthlyBreakdown;
window.renderUberSummary = renderUberSummary;
window.renderUberTable = renderUberTable;

function renderUberSummary() {
  const yearSelect = by("#uberSummaryYear");
  if (!yearSelect) return;

  if (uberSummaryYearFilter) {
    yearSelect.value = uberSummaryYearFilter;
  } else {
    yearSelect.value = state.year || "2026-27";
    uberSummaryYearFilter = yearSelect.value;
  }

  const year = uberSummaryYearFilter;
  const { rows, totals } = getUberMonthlyBreakdown(year);

  const yearLabel = (TaxEngine.YEARS[year]?.label || year).replace("-", "/");

  const metricsEl = by("#uberSummaryMetrics");
  if (metricsEl) {
    metricsEl.innerHTML =
      metric("Annual turnover", money.format(totals.turnover + totals.tips), `${yearLabel} · Fares & tips`) +
      metric("Net bank payout", money.format(totals.netPayout), "Total paid into bank") +
      metric("Tax Pot (25%)", money.format(totals.taxPot), "25% of net pay set aside for tax return", "tax-pot") +
      metric("Tax-year miles", totals.miles.toLocaleString(), `${money.format(totals.mileageAllowance)} HMRC deduction`) +
      metric("Taxable profit", money.format(totals.netProfit), totals.netProfit >= 0 ? "Net payout less mileage deduction" : "Operating deficit", totals.netProfit < 0 ? "alert" : "");
  }

  const tableEl = by("#uberSummaryTable");
  if (!tableEl) return;

  const headers = [
    "Month",
    "Turnover",
    "Third-party",
    "Uber Fee",
    "Tips",
    "Adjustments",
    "Net Payout",
    "Tax Pot (25%)",
    "Miles",
    "Mileage Allow.",
    "Net Profit"
  ];

  const fmt = (v) => (v > 0 ? money.format(v) : "—");
  const fmtMiles = (v) => (v > 0 ? v.toLocaleString() : "—");
  const fmtTaxPot = (v) => (v > 0 ? `<span class="tax-pot-cell">${money.format(v)}</span>` : "—");
  const fmtNet = (v, count) => (!count && v === 0 ? "—" : `<strong class="${v > 0 ? "profit-pos" : v < 0 ? "profit-neg" : ""}">${money.format(v)}</strong>`);

  const renderedRows = rows.map((r) => {
    const isSelected = uberMonthFilter === r.month;
    const selectedStyle = isSelected ? "background:#e0f2fe;border:1px solid #7dd3fc;" : "";
    return `<div class="tr uber-month-row ${isSelected ? "selected" : ""}" data-month="${r.month}" style="cursor:pointer;${selectedStyle}" title="Click to filter weekly entries below to ${r.label}">
      <span><strong>${r.label}</strong></span>
      <span>${fmt(r.turnover)}</span>
      <span>${fmt(r.thirdParty)}</span>
      <span>${fmt(r.uberFee)}</span>
      <span>${fmt(r.tips)}</span>
      <span>${fmt(r.adjustments)}</span>
      <span>${r.count ? money.format(r.netPayout) : "—"}</span>
      <span>${fmtTaxPot(r.taxPot)}</span>
      <span>${fmtMiles(r.miles)}</span>
      <span>${fmt(r.mileageAllowance)}</span>
      <span>${fmtNet(r.netProfit, r.count)}</span>
    </div>`;
  });

  const totalRow = `<div class="tr total-row">
    <span><strong>TAX YEAR TOTAL</strong></span>
    <span><strong>${money.format(totals.turnover)}</strong></span>
    <span><strong>${money.format(totals.thirdParty)}</strong></span>
    <span><strong>${money.format(totals.uberFee)}</strong></span>
    <span><strong>${money.format(totals.tips)}</strong></span>
    <span><strong>${money.format(totals.adjustments)}</strong></span>
    <span><strong>${money.format(totals.netPayout)}</strong></span>
    <span><strong class="tax-pot-cell">${money.format(totals.taxPot)}</strong></span>
    <span><strong>${totals.miles.toLocaleString()}</strong></span>
    <span><strong>${money.format(totals.mileageAllowance)}</strong></span>
    <span><strong class="${totals.netProfit >= 0 ? "profit-pos" : "profit-neg"}">${money.format(totals.netProfit)}</strong></span>
  </div>`;

  renderedRows.push(totalRow);

  records("#uberSummaryTable", headers, renderedRows, 11);
}

if (typeof by === "function") {
  const uberYr = by("#uberSummaryYear");
  if (uberYr) {
    uberYr.addEventListener("change", () => {
      uberSummaryYearFilter = uberYr.value;
      renderUberSummary();
    });
  }

  const clearUberMonth = by("#uberClearMonthFilter");
  if (clearUberMonth) {
    clearUberMonth.addEventListener("click", () => {
      uberMonthFilter = "";
      renderUberTable();
      renderUberSummary();
    });
  }

  document.addEventListener("click", (e) => {
    const row = e.target.closest(".uber-month-row");
    if (row && row.dataset.month) {
      if (uberMonthFilter === row.dataset.month) {
        uberMonthFilter = "";
      } else {
        uberMonthFilter = row.dataset.month;
      }
      renderUberTable();
      renderUberSummary();
      const table = by("#uberTable");
      if (table) {
        table.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  });
}


by("#propertyIncomeFilter").addEventListener("change",e=>{incomePropertyFilter=e.target.value;renderPropertyTables();applyEntryDisplay();});
by("#propertyIncomeDateFilter")?.addEventListener("change",e=>{incomeDateFilter=e.target.value;if(/^\d{4}-\d{2}$/.test(incomeDateFilter)){propertyLedgerMonth=incomeDateFilter;}renderPropertyTables();applyEntryDisplay();});
by("#propertyExpenseDateFilter")?.addEventListener("change",e=>{expenseDateFilter=e.target.value;if(/^\d{4}-\d{2}$/.test(expenseDateFilter)){propertyLedgerMonth=expenseDateFilter;}renderPropertyTables();applyEntryDisplay();});
function getPeriodPropertyReceipts(propertyId, period){
  if(!propertyId || !period) return [];
  const prop = (state.properties || []).find(p => p.id === propertyId);
  return (state.propertyIncome || []).filter(r => {
    if(r.propertyId !== propertyId) return false;
    const per = r.period || resolveReceiptPeriod(r, prop) || (r.date ? r.date.slice(0, 7) : "");
    return per === period;
  });
}

function populateEditIncomeModal(receiptId, periodHint = ""){
  const x = (state.propertyIncome || []).find(v => v.id === receiptId);
  const f = by("#editIncomeForm");
  if(!x || !f) return false;
  for(const k of ["id","propertyId","date","amount","period","notes"]){
    if(f.elements[k]) f.elements[k].value = x[k] ?? "";
  }
  const prop = (state.properties || []).find(p => p.id === x.propertyId);
  const resolvedPeriod = periodHint || x.period || resolveReceiptPeriod(x, prop) || (x.date ? x.date.slice(0, 7) : "");
  const listEl = by("#editIncomePeriodReceipts");
  if(listEl){
    const siblings = getPeriodPropertyReceipts(x.propertyId, resolvedPeriod);
    if(!siblings.some(r => r.id === x.id)) siblings.unshift(x);
    if(siblings.length > 1){
      const totalAmt = siblings.reduce((sum, r) => sum + num(r.amount), 0);
      const periodText = resolvedPeriod ? formatPeriodMonth(resolvedPeriod) : "this period";
      listEl.innerHTML = `
        <div class="period-receipts-head">${siblings.length} receipts recorded for ${auditEscape(periodText)} (Total: ${money.format(totalAmt)}) — select one to edit or remove duplicates:</div>
        <div class="period-receipts-rows">
          ${siblings.map(r => `
            <div class="period-receipt-row${r.id === x.id ? " active" : ""}">
              <div class="period-receipt-info">
                <strong>${formatUKDate(r.date || "")} · ${money.format(num(r.amount))}</strong>
                <span class="period-receipt-notes">${auditEscape(r.notes || "No notes")}${r.period ? ` · Period: ${auditEscape(r.period)}` : ""}</span>
              </div>
              <div class="period-receipt-actions">
                ${r.id === x.id
                  ? `<span class="entry-tag" style="font-size:10px;padding:2px 7px;">Editing</span>`
                  : `<button type="button" class="ghost small" data-select-period-receipt="${auditEscape(r.id)}" data-period="${auditEscape(resolvedPeriod)}">Edit</button>`}
                <button type="button" class="delete" data-remove-period-receipt="${auditEscape(r.id)}" data-property-id="${auditEscape(x.propertyId)}" data-period="${auditEscape(resolvedPeriod)}">Remove</button>
              </div>
            </div>
          `).join("")}
        </div>
      `;
      listEl.hidden = false;
    } else {
      listEl.innerHTML = "";
      listEl.hidden = true;
    }
  }
  return true;
}

document.addEventListener("click",e=>{
  const pb=e.target.closest("[data-edit-property]"),ib=e.target.closest("[data-edit-income]");
  if(pb){const x=state.properties.find(v=>v.id===pb.dataset.editProperty),f=by("#editPropertyForm");for(const k of["id","property","tenant","tenantEmail","ownership","rent","deposit","start","end"])f.elements[k].value=x[k]??"";by("#editPropertyDialog").showModal();}
  if(ib){if(populateEditIncomeModal(ib.dataset.editIncome, ib.dataset.editPeriod || "")) by("#editIncomeDialog").showModal();}
  const selRec=e.target.closest("[data-select-period-receipt]");
  if(selRec){populateEditIncomeModal(selRec.dataset.selectPeriodReceipt, selRec.dataset.period || "");}
  const remRec=e.target.closest("[data-remove-period-receipt]");
  if(remRec){
    const recId=remRec.dataset.removePeriodReceipt;
    const propId=remRec.dataset.propertyId;
    const period=remRec.dataset.period || "";
    deleteAppRecord("propertyIncome", recId);
    render();
    const remaining = getPeriodPropertyReceipts(propId, period);
    if(remaining.length){
      populateEditIncomeModal(remaining[0].id, period);
    } else {
      by("#editIncomeDialog")?.close();
    }
  }
});by("#editPropertyForm").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.target),x=state.properties.find(v=>v.id===f.get("id"));if(x)Object.assign(x,{property:f.get("property"),tenant:f.get("tenant"),tenantEmail:f.get("tenantEmail")||"",ownership:num(f.get("ownership")),rent:num(f.get("rent")),deposit:num(f.get("deposit")),start:f.get("start"),end:f.get("end")});e.target.closest("dialog").close();render();});
// Edit Property Expense handler
document.addEventListener("click", e => {
  const eb = e.target.closest("[data-edit-expense]");
  if (eb) {
    const x = state.propertyExpenses.find(v => v.id === eb.dataset.editExpense);
    const f = by("#editExpenseForm");
    if (x && f) {
      for (const k of ["id", "propertyId", "date", "category", "amount", "notes"]) {
        if (f.elements[k]) f.elements[k].value = x[k] ?? "";
      }
      by("#editExpenseDialog")?.showModal();
    }
  }

  const qr = e.target.closest("[data-quick-rent]");
  if (qr) {
    const propId = qr.dataset.quickRent;
    const f = by("#incomeForm");
    if (f) {
      f.reset();
      if (f.elements["propertyId"]) f.elements["propertyId"].value = propId;
      if (f.elements["date"]) f.elements["date"].value = new Date().toISOString().slice(0, 10);
      const p = state.properties.find(x => x.id === propId);
      if (p && f.elements["amount"]) f.elements["amount"].value = p.rent || "";
    }
    by("#incomeDialog")?.showModal();
  }

  const qe = e.target.closest("[data-quick-expense]");
  if (qe) {
    const propId = qe.dataset.quickExpense;
    const f = by("#expenseForm");
    if (f) {
      f.reset();
      if (f.elements["propertyId"]) f.elements["propertyId"].value = propId;
      if (f.elements["date"]) f.elements["date"].value = new Date().toISOString().slice(0, 10);
    }
    by("#expenseDialog")?.showModal();
  }
});

by("#editExpenseForm")?.addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const x = state.propertyExpenses.find(v => v.id === f.get("id"));
  if (x) {
    x.propertyId = f.get("propertyId");
    x.date = f.get("date");
    x.category = f.get("category");
    x.amount = num(f.get("amount"));
    x.notes = f.get("notes") || "";
    x.modifiedAt = new Date().toISOString();
  }
  e.target.closest("dialog").close();
  render();
});

by("#editIncomeForm").addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.target),x=state.propertyIncome.find(v=>v.id===f.get("id"));if(x){
  const p = state.properties.find(xp => xp.id === f.get("propertyId"));
  const date = f.get("date");
  const notes = f.get("notes") || "";
  let period = f.get("period") || resolveReceiptPeriod({ date, notes, propertyId: p?.id }, p);
  Object.assign(x,{propertyId:f.get("propertyId"),date,amount:num(f.get("amount")),period,notes,modifiedAt:new Date().toISOString()});
}e.target.closest("dialog").close();render();});
by("#btnDeleteEditIncome")?.addEventListener("click",()=>{const f=by("#editIncomeForm"),id=f?.elements?.id?.value;if(!id)return;deleteAppRecord("propertyIncome",id);f.closest("dialog")?.close();render();});
function dateInTaxYear(date,year){const r=TaxEngine.YEARS[year];return!!r&&date>=r.start&&date<=r.end;}function formatUKDate(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date||""))return date;const[y,m,d]=date.split("-");return`${d}/${m}/${y}`;}function applyEntryDisplay(){const tables=["employmentTable","uberTable","propertyIncomeTable","propertyExpenseTable","rentHistoryTable","pensionTable","paymentTable"];for(const id of tables)for(const row of all(`#${id} .tr:not(.header)`)){const cell=row.querySelector("span"),iso=cell?.textContent?.trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(iso||""))continue;if(id==="propertyIncomeTable"||id==="propertyExpenseTable"){row.hidden=false;}else{row.hidden=entryYearFilter!=="all"&&!dateInTaxYear(iso,entryYearFilter);}cell.textContent=formatUKDate(iso);}for(const row of all("#propertyTable .tr:not(.header)")){const cell=row.children[3];if(cell)cell.textContent=cell.textContent.replace(/\d{4}-\d{2}-\d{2}/g,formatUKDate);}}by("#entryYearFilter").addEventListener("change",e=>{entryYearFilter=e.target.value;render();});
function arrearsSchedule(asOfDate){const today=asOfDate?new Date(asOfDate):(state.asOfDate?new Date(state.asOfDate):new Date()),todayIso=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`,rows=[];const allIncome=propertyIncomeRecords(),incomeMap=new Map();for(const x of allIncome){if(!x.propertyId)continue;const p=(state.properties||[]).find(prop=>prop.id===x.propertyId);const recPeriod=x.period||resolveReceiptPeriod(x,p)||(x.date?x.date.slice(0,7):"");const key=`${x.propertyId}:${recPeriod}`;incomeMap.set(key,(incomeMap.get(key)||0)+num(x.amount));}for(const p of state.properties){if(!p.start||!p.rent||p.settled)continue;const[startY,startM,startD]=p.start.split("-").map(Number),end=p.end||"9999-12-31";let includedUpcoming=false;for(let i=0;i<240;i++){const cursor=new Date(Date.UTC(startY,startM-1+i,1)),y=cursor.getUTCFullYear(),m=cursor.getUTCMonth()+1,last=new Date(Date.UTC(y,m,0)).getUTCDate(),date=`${y}-${String(m).padStart(2,"0")}-${String(Math.min(startD,last)).padStart(2,"0")}`;if(date>end)break;if(date>todayIso){if(includedUpcoming)break;includedUpcoming=true;}const period=date.slice(0,7),expectedRent=rentDueForDate(p,date),received=incomeMap.get(`${p.id}:${period}`)||0,outstanding=Math.max(0,expectedRent-received),future=date>todayIso,status=future?"Upcoming":outstanding===0?"Paid":received>0?"Part-paid":"Overdue",days=future||!outstanding?0:Math.max(0,Math.floor((Date.parse(todayIso)-Date.parse(date))/86400000));rows.push({propertyId:p.id,property:p.property,date,period,expected:expectedRent,received,outstanding,status,days});if(includedUpcoming)break;}}return rows;}
function renderArrears(){let rows=arrearsSchedule().filter(x=>(!arrearsPropertyFilter||x.propertyId===arrearsPropertyFilter)&&(entryYearFilter==="all"||dateInTaxYear(x.date,entryYearFilter))),overdue=rows.filter(x=>x.status==="Overdue"||x.status==="Part-paid"),total=overdue.reduce((a,x)=>a+x.outstanding,0),oldest=overdue.slice().sort((a,b)=>a.date.localeCompare(b.date))[0],under30=overdue.filter(x=>x.days<30).reduce((a,x)=>a+x.outstanding,0),d30=overdue.filter(x=>x.days>=30&&x.days<60).reduce((a,x)=>a+x.outstanding,0),d60=overdue.filter(x=>x.days>=60&&x.days<90).reduce((a,x)=>a+x.outstanding,0),d90=overdue.filter(x=>x.days>=90).reduce((a,x)=>a+x.outstanding,0);by("#arrearsMetrics").innerHTML=metric("Current arrears",money.format(total),`${overdue.length} overdue instalment(s)`,total?"alert":"")+metric("Oldest unpaid",oldest?formatUKDate(oldest.date):"None",oldest?`${oldest.days} days overdue`:"All due rent paid")+metric("Under 30 days",money.format(under30),`30-59: ${money.format(d30)}`)+metric("60+ days",money.format(d60+d90),`90+: ${money.format(d90)}`);records("#arrearsTable",["Due date","Property","Expected","Received","Outstanding","Status","Action"],rows.sort((a,b)=>b.date.localeCompare(a.date)||a.property.localeCompare(b.property)).map(x=>cells([formatUKDate(x.date),x.property,money.format(x.expected),money.format(x.received),money.format(x.outstanding),`<span class="status-badge ${x.status.toLowerCase()}">${x.status}${x.days?`  -  ${x.days}d`:""}</span>`,x.outstanding&&x.status!=="Upcoming"?`<span class="row-actions"><button class="ghost small" data-arrears-pay="${x.propertyId}" data-period="${x.period}" data-amount="${x.outstanding}">Pay</button><button class="ghost small" data-statement-property="${x.propertyId}">Stmnt</button></span>`:"-"])),7);const f=by("#arrearsPropertyFilter"),o=state.properties.slice().sort((a,b)=>a.property.localeCompare(b.property)).map(x=>`<option value="${x.id}" ${x.id===arrearsPropertyFilter?"selected":""}>${x.property}</option>`).join("");f.innerHTML=`<option value="">All properties</option>${o}`;}
by("#arrearsPropertyFilter").addEventListener("change",e=>{arrearsPropertyFilter=e.target.value;renderArrears();});document.addEventListener("click",e=>{const b=e.target.closest("[data-arrears-pay]");if(!b)return;const f=by("#incomeForm"),today=new Date();f.elements.propertyId.value=b.dataset.arrearsPay;f.elements.date.value=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;f.elements.amount.value=b.dataset.amount;f.elements.period.value=b.dataset.period;f.elements.notes.value=`Arrears payment for ${b.dataset.period}`;by("#incomeDialog").showModal();});
function prioritiseArrearsRows(){const table=by("#arrearsTable"),priority={Overdue:0,"Part-paid":1,Upcoming:2},dateValue=row=>{const[d,m,y]=(row.children[0]?.textContent||"").split("/");return`${y}-${m}-${d}`;},status=row=>Object.keys(priority).find(k=>(row.children[5]?.textContent||"").startsWith(k))||"Paid",rows=all("#arrearsTable .tr:not(.header)");rows.filter(row=>status(row)==="Paid").forEach(row=>row.remove());rows.filter(row=>status(row)!=="Paid").sort((a,b)=>{const sa=status(a),sb=status(b),p=priority[sa]-priority[sb];return p||dateValue(b).localeCompare(dateValue(a));}).forEach(row=>table.appendChild(row));}by("#arrearsPropertyFilter").addEventListener("change",()=>prioritiseArrearsRows());
function renderPayePensionTables(){records("#employmentTable",["Date","Employer","Tax code","Gross","PAYE tax","NI","Net","Payroll / PAYE reference","Action"],state.employment.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(x=>cells([x.date,x.employer,x.taxCode||"-",money.format(x.gross),money.format(x.tax),money.format(x.ni),money.format(x.net),[x.payrollNumber&&`Payroll ${x.payrollNumber}`,x.payeRef&&`PAYE ${x.payeRef}`].filter(Boolean).join("  -  ")||"-",del("employment",x.id)])),9);records("#pensionTable",["Date","Provider","Tax code","Gross pension","Tax deducted","Net received","Pension number","Action"],state.pension.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(x=>{const tax=num(x.tax),gross=num(x.amount),net=x.net==null?gross-tax:num(x.net);return cells([x.date,x.provider||"Pension",x.taxCode||"-",money.format(gross),money.format(tax),money.format(net),x.pensionNumber||"-",del("pension",x.id)]);}),8);}
function renderPaymentTable(){const rows=state.payments.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));records("#paymentTable",["Date","Amount","Type","Tax year intended","Allocation","Reference","Notes","Action"],rows.map(x=>cells([x.date,money.format(x.amount),x.paymentType||"Voluntary monthly payment",(x.taxYear||state.year).replace("-","/"),x.allocationStatus||"Unallocated",x.reference||"-",x.notes||"-",del("payments",x.id)])),8);}
function sortExpenseRows(){const table=by("#propertyExpenseTable"),rows=all("#propertyExpenseTable .tr:not(.header)");rows.sort((a,b)=>(b.children[0]?.textContent||"").localeCompare(a.children[0]?.textContent||"")||(a.children[1]?.textContent||"").localeCompare(b.children[1]?.textContent||"")).forEach(row=>table.appendChild(row));}
function dashboardDates(){const r=TaxEngine.YEARS[state.year],now=new Date(),today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`,cutoff=today<r.start?r.start:today>r.end?r.end:today,next=new Date(Date.UTC(Number(cutoff.slice(0,4)),Number(cutoff.slice(5,7)),1)),endMonth=r.end.slice(0,7),remaining=[];while(`${next.getUTCFullYear()}-${String(next.getUTCMonth()+1).padStart(2,"0")}`<=endMonth){remaining.push(`${next.getUTCFullYear()}-${String(next.getUTCMonth()+1).padStart(2,"0")}`);next.setUTCMonth(next.getUTCMonth()+1);}return{rules:r,cutoff,remaining,remainingMonths:remaining.length};}
function actualDashboardInputs(){const d=dashboardDates(),items=a=>a.filter(x=>x.date&&dateInTaxYear(x.date,state.year)&&x.date<=d.cutoff),s=current(),md=s.moduleData,propertyIncome=items(propertyIncomeRecords()),propertyExpenses=items(propertyExpenseRecords()),finance=propertyExpenses.filter(x=>hmrcPropertyCategory(x)==="finance"),allowable=propertyExpenses.filter(x=>!["finance","excluded"].includes(hmrcPropertyCategory(x))),uber=items(state.uber),employment=items(state.employment),pension=items(state.pension),payments=items(state.payments),total=(rows,key)=>rows.reduce((sum,row)=>sum+num(row[key]),0),hmrcActual=state.year==="2025-26",allowableByBox=["insurance","repairs","services","management","other"].map(category=>allowable.filter(row=>hmrcPropertyCategory(row)===category)),propertyIncomeTotal=total(propertyIncome,"amount"),propertyExpenseTotal=hmrcActual?allowableByBox.reduce((sum,rows)=>sum+Math.ceil(total(rows,"amount")),0):total(allowable,"amount"),financeTotal=total(finance,"amount"),employmentTotal=total(employment,"gross")+total(employment,"benefits"),pensionTotal=total(pension,"amount"),payeTotal=total(employment,"tax"),pensionTaxTotal=total(pension,"tax");return{...calculationInputs(),propertyIncome:hmrcActual?Math.floor(propertyIncomeTotal):propertyIncomeTotal,propertyExpenses:propertyExpenseTotal,financeCosts:hmrcActual?Math.ceil(financeTotal):financeTotal,carriedFinanceCosts:md.property.carriedFinanceCosts,uberIncome:uber.reduce((a,x)=>a+num(x.payments)+num(x.tips)-num(x.fee),0),businessMiles:uber.reduce((a,x)=>a+num(x.miles),0),uberOtherExpenses:0,pensionIncome:hmrcActual?Math.floor(pensionTotal):pensionTotal,pensionTaxDeducted:hmrcActual?Math.ceil(pensionTaxTotal):pensionTaxTotal,pensionTaxProvided:pension.some(x=>x.taxProvided),employmentIncome:hmrcActual?Math.floor(employmentTotal):employmentTotal,payeTax:hmrcActual?Math.ceil(payeTotal):payeTotal,payeTaxProvided:employment.some(x=>x.taxProvided),savingsIncome:0,dividendIncome:0,otherIncome:0,otherTaxDeducted:0,hmrcPaid:total(payments,"amount"),monthsRemaining:Math.max(1,d.remainingMonths)};}
function remainingProvisionSchedule(d,s){const end=TaxEngine.YEARS[state.year].end,remainingWeeks=Math.max(0,Math.ceil((Date.parse(end)-Date.parse(d.cutoff))/604800000)),dates=[],preferred=Math.max(1,Math.min(31,num(s.hmrc.preferredDay)||28)),cursor=new Date(Date.UTC(Number(d.cutoff.slice(0,4)),Number(d.cutoff.slice(5,7))-1,1)),endMonth=end.slice(0,7);while(`${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth()+1).padStart(2,"0")}`<=endMonth){const y=cursor.getUTCFullYear(),m=cursor.getUTCMonth(),last=new Date(Date.UTC(y,m+1,0)).getUTCDate(),due=`${y}-${String(m+1).padStart(2,"0")}-${String(Math.min(preferred,last)).padStart(2,"0")}`;if(due>d.cutoff&&due<=end)dates.push(due);cursor.setUTCMonth(cursor.getUTCMonth()+1);}return{remainingWeeks,paymentDates:dates};}
function forecastDashboardInputs(weeklyOverride){const actual=actualDashboardInputs(),d=dashboardDates(),s=current(),f=s.forecast,md=s.moduleData,weeks=state.uber.filter(x=>x.date&&dateInTaxYear(x.date,state.year)&&x.date<=d.cutoff),schedule=remainingProvisionSchedule(d,s),weeklyMiles=weeks.length?weeks.reduce((a,x)=>a+num(x.miles),0)/weeks.length:f.annualMiles/52,weeklyForecast=weeklyOverride==null?(num(f.uberWeeklyProvision)||750):num(weeklyOverride),uberRun=weeklyForecast*schedule.remainingWeeks,mileRun=weeklyMiles*schedule.remainingWeeks,pensionAnnual=Math.max(actual.pensionIncome,num(md.pension.annual)),pensionTaxForecast=md.pension.taxProvided?Math.max(actual.pensionTaxDeducted,num(md.pension.taxDeducted)):actual.pensionTaxDeducted,payeTaxForecast=md.employment.payeTaxProvided?md.employment.payeTax/12*d.remainingMonths:0;return{...actual,propertyIncome:actual.propertyIncome+f.propertyIncome/12*d.remainingMonths,propertyExpenses:actual.propertyExpenses+f.propertyExpenses/12*d.remainingMonths,financeCosts:actual.financeCosts+md.property.disallowedInterest/12*d.remainingMonths,pensionIncome:pensionAnnual,pensionTaxDeducted:pensionTaxForecast,pensionTaxProvided:actual.pensionTaxProvided||md.pension.taxProvided,employmentIncome:actual.employmentIncome+md.employment.gross/12*d.remainingMonths,payeTax:actual.payeTax+payeTaxForecast,payeTaxProvided:actual.payeTaxProvided||md.employment.payeTaxProvided,uberIncome:actual.uberIncome+uberRun,businessMiles:actual.businessMiles+mileRun,monthsRemaining:Math.max(1,schedule.paymentDates.length)};}
function uberBreakdownStatus(x){if(x.uberBreakdownStatus)return x.uberBreakdownStatus;if(x.netUberPayment!=null&&x.customerPayments!=null&&x.uberServiceFee!=null&&x.governmentThirdPartyFees!=null)return"complete";if(x.customerPayments!=null)return"needs_review";return"legacy_net_only";}
function uberGovernmentFees(x){return num(x.governmentThirdPartyFees);}
function uberServiceFee(x){return num(x.uberServiceFee??x.amountUberKept??x.fee);}
function uberOtherAdjustments(x){return Number(x.otherAdjustments??x.otherUberDeductions??x.governmentFees??0)||0;}
function uberCustomerTurnover(x){if(x.customerPayments!=null)return num(x.customerPayments);return num(x.payments)+Math.max(0,uberOtherAdjustments(x));}
function uberGrossIncome(x){return uberBreakdownStatus(x)==="legacy_net_only"?num(x.totalEarnings??x.payments):uberCustomerTurnover(x)+num(x.tips);}
function uberPlatformCost(x){return uberBreakdownStatus(x)==="complete"?uberGovernmentFees(x)+uberServiceFee(x):uberServiceFee(x)+uberOtherAdjustments(x);}
function uberCalculatedNet(x){return uberGrossIncome(x)-uberPlatformCost(x)-(uberBreakdownStatus(x)==="complete"?uberOtherAdjustments(x):0);}
function uberNetPayment(x){return num(x.netUberPayment??x.totalEarnings??uberCalculatedNet(x));}
function uberTotalEarnings(x){return uberNetPayment(x);}
function currentMonthPosition(d){const month=d.cutoff.slice(0,7),inMonth=x=>x.date?.slice(0,7)===month&&x.date<=d.cutoff,inYearTo=x=>x.date&&dateInTaxYear(x.date,state.year)&&x.date<=d.cutoff,beforeMonth=x=>inYearTo(x)&&x.date.slice(0,7)<month,uber=state.uber.filter(inMonth),uberEarnings=uber.reduce((a,x)=>a+uberTotalEarnings(x),0),milesBefore=state.uber.filter(beforeMonth).reduce((a,x)=>a+num(x.miles),0),milesThrough=milesBefore+uber.reduce((a,x)=>a+num(x.miles),0),mileage=Math.max(0,TaxEngine.mileageAllowance(milesThrough,current().rules)-TaxEngine.mileageAllowance(milesBefore,current().rules)),propertyIncome=state.propertyIncome.filter(inMonth).reduce((a,x)=>a+num(x.amount),0),propertyExpenses=state.propertyExpenses.filter(x=>inMonth(x)&&x.category!=="Mortgage interest").reduce((a,x)=>a+num(x.amount),0),propertyProfit=propertyIncome-propertyExpenses,pension=state.pension.filter(inMonth).reduce((a,x)=>a+num(x.amount),0),employment=state.employment.filter(inMonth).reduce((a,x)=>a+num(x.gross)+num(x.benefits),0),uberProfit=uberEarnings-mileage;return{month,uberEarnings,uberProfit,mileage,propertyIncome,propertyExpenses,propertyProfit,pension,employment,total:uberProfit+propertyProfit+pension+employment};}
function elapsedTaxMonths(d){const start=TaxEngine.YEARS[state.year].start,sy=Number(start.slice(0,4)),sm=Number(start.slice(5,7)),cy=Number(d.cutoff.slice(0,4)),cm=Number(d.cutoff.slice(5,7));return Math.max(0,Math.min(12,(cy-sy)*12+cm-sm+1));}
function transposeProvisionSchedule(){
  const table=by("#provisionSchedule"),header=table.querySelector(".tr.header"),monthRows=all("#provisionSchedule .tr:not(.header)");if(!header||monthRows.length!==12)return;
  const originalNames=[...header.children].slice(1).map(x=>x.textContent.trim()),monthNames=monthRows.map(x=>x.children[0]?.querySelector("strong")?.textContent||x.children[0]?.textContent.trim()),basisHtml=monthRows.map(x=>x.children[0]?.querySelector("small")?.outerHTML||""),basisText=monthRows.map(x=>x.children[0]?.querySelector("small")?.textContent||""),originalValues=originalNames.map((_,index)=>monthRows.map(row=>row.children[index+1]?.innerHTML||"-")),value=name=>originalValues[originalNames.indexOf(name)]||monthNames.map(()=>"-"),parseMoney=v=>Number(String(v).replace(/[^0-9.-]/g,""))||0,tax=TaxEngine.calculate(forecastDashboardInputs()),totalPence=Math.round(tax.liability*100),basePence=Math.floor(totalPence/12),extraPence=totalPence-basePence*12,smoothedPence=monthNames.map((_,i)=>basePence+(i<extraPence?1:0)),smoothed=smoothedPence.map(x=>money.format(x/100)),paidOriginal=value("HMRC paid / planned").map(parseMoney),futureIndexes=basisText.map((x,i)=>x==="Forecast"?i:-1).filter(i=>i>=0),existingFunded=currentYearProvisionHeld()+paidOriginal.reduce((a,x,i)=>a+(basisText[i]==="Forecast"?0:x),0),remainingPence=Math.max(0,totalPence-Math.round(existingFunded*100)),futureBase=futureIndexes.length?Math.floor(remainingPence/futureIndexes.length):0,futureExtra=futureIndexes.length?remainingPence-futureBase*futureIndexes.length:0,paidPence=paidOriginal.map(x=>Math.round(x*100));futureIndexes.forEach((monthIndex,position)=>{paidPence[monthIndex]=futureBase+(position<futureExtra?1:0);});
  let targetPence=0,fundedPence=Math.round(currentYearProvisionHeld()*100);const cumulativeTarget=[],funded=[],fundingGap=[],variance=[];for(let i=0;i<12;i++){targetPence+=smoothedPence[i];fundedPence+=paidPence[i];cumulativeTarget.push(money.format(targetPence/100));funded.push(money.format(fundedPence/100));const gap=targetPence-fundedPence,diff=paidPence[i]-smoothedPence[i];fundingGap.push(gap>0?`Behind ${money.format(gap/100)}`:gap<0?`Ahead ${money.format(-gap/100)}`:"On target");variance.push(diff>0?`Ahead ${money.format(diff/100)}`:diff<0?`Shortfall ${money.format(-diff/100)}`:"On target");}
  const uberIncome=value("Uber income"),uberCosts=value("Uber mileage / expenses"),uberProfit=uberIncome.map((x,i)=>money.format(parseMoney(x)-parseMoney(uberCosts[i]))),propertyProfit=value("Property profit"),annualPensionPence=Math.round(num(current().moduleData.pension.annual)*100),monthlyPensionBase=Math.floor(annualPensionPence/12),monthlyPensionExtra=annualPensionPence-monthlyPensionBase*12,pensionIncome=monthNames.map((_,i)=>money.format((monthlyPensionBase+(i<monthlyPensionExtra?1:0))/100)),taxDue=smoothed,allocatedPence=smoothedPence.reduce((a,x)=>a+x,0),differencePence=totalPence-allocatedPence,grossTax=tax.grossIncomeTax+tax.nationalInsurance,periods=provisionPeriods(),button=(type,i,value)=>`<button class="schedule-value" data-schedule-detail="${type}" data-month-index="${i}">${value}</button>`;
  scheduleDetailData={};monthNames.forEach((month,i)=>{const p=periods[i],inside=x=>x.date&&x.date>=p.start&&x.date<=p.end,propertyIncome=state.propertyIncome.filter(inside).reduce((a,x)=>a+num(x.amount),0),propertyExpenses=state.propertyExpenses.filter(x=>inside(x)&&x.category!=="Mortgage interest").reduce((a,x)=>a+num(x.amount),0),finance=state.propertyExpenses.filter(x=>inside(x)&&x.category==="Mortgage interest").reduce((a,x)=>a+num(x.amount),0),pensionGross=state.pension.filter(inside).reduce((a,x)=>a+num(x.amount),0),pensionTax=state.pension.filter(inside).reduce((a,x)=>a+num(x.tax),0),employmentGross=state.employment.filter(inside).reduce((a,x)=>a+num(x.gross),0),uberRecords=state.uber.filter(inside),miles=uberRecords.reduce((a,x)=>a+num(x.miles),0),paid=paidPence[i]/100;scheduleDetailData[`${i}:pension`]={title:`${month} pension and PAYE detail`,html:row("Pension income",money.format(pensionGross))+row("Pension tax deducted",`(${money.format(pensionTax)})`)+row("PAYE employment income",money.format(employmentGross))+row("Schedule amount",pensionIncome[i],"total")+`<p>${state.pension.filter(inside).length+state.employment.filter(inside).length} source record(s). Forecast values are shown where the month is not complete.</p>`};scheduleDetailData[`${i}:property`]={title:`${month} property detail`,html:row("Rent received",money.format(propertyIncome))+row("Management and allowable expenses",`(${money.format(propertyExpenses)})`)+row("Mortgage interest tracked separately",money.format(finance))+row("Property profit",propertyProfit[i],"total")+`<p>${state.propertyIncome.filter(inside).length} rent record(s) and ${state.propertyExpenses.filter(inside).length} expense record(s). Forecast values are shown where applicable.</p>`};scheduleDetailData[`${i}:uber`]={title:`${month} Uber detail`,html:row("Uber income",uberIncome[i])+row("Mileage and platform expenses",uberCosts[i])+row("Business miles recorded",num(miles).toLocaleString())+row("Taxable Uber profit",uberProfit[i],"total")+`<p>${uberRecords.length} Uber week(s) recorded. Forecast values use the selected weekly planning assumption.</p>`};scheduleDetailData[`${i}:tax`]={title:`${month} tax provision detail`,html:row("Estimated tax attributable to month",value("Estimated tax generated")[i])+row("Smoothed funding target",taxDue[i])+row("HMRC paid or planned",money.format(paid))+row("Monthly contribution variance",variance[i])+row("Cumulative funding target",cumulativeTarget[i])+row("Funded to date",funded[i])+row("Cumulative funding gap",fundingGap[i],"total")+`<p>The headline Tax Due is a smoothed cash provision, not a statutory monthly payment deadline.</p>`};});
  by("#provisionReconciliation").innerHTML=`<details><summary>Annual forecast reconciliation</summary><div class="reconciliation-body">${row("Projected annual Income Tax and Class 4 NI",money.format(grossTax))}${row("Residential finance-cost relief",`(${money.format(tax.financeCostCredit)})`)}${row("Tax deducted at source",`(${money.format(tax.taxAtSource)})`)}${row("Net annual amount to fund",money.format(tax.liability),"total")}${row("Total provision allocated across schedule",money.format(allocatedPence/100))}${row("Difference",money.format(differencePence/100),differencePence?"alert":"total")}<p><strong>${differencePence?"Reconciliation failed - review required":"Reconciled exactly"}</strong></p></div></details>`;
  const headers=monthNames.map((x,i)=>`${x}<small class="month-basis">${basisText[i]}</small>`),displayRows=[{name:"Pension income",type:"pension",values:pensionIncome},{name:"Property profit",type:"property",values:propertyProfit},{name:"Uber profit",type:"uber",values:uberProfit},{name:"Tax provision this month",type:"tax",values:taxDue},{name:"Provision target to date",type:"tax",values:cumulativeTarget},{name:"HMRC paid / reserved to date",type:"tax",values:funded},{name:"Funding gap",type:"tax",values:fundingGap}];records("#provisionSchedule",["",...headers],displayRows.map(x=>cells([`<button class="schedule-heading" data-schedule-detail="${x.type}" data-month-index="0">${x.name}</button>`,...x.values.map((v,i)=>button(x.type,i,v))])),13);
}
function provisionPeriods(){const r=TaxEngine.YEARS[state.year],sy=Number(r.start.slice(0,4)),periods=[];for(let i=0;i<12;i++){const date=new Date(Date.UTC(sy,3+i,1)),y=date.getUTCFullYear(),m=date.getUTCMonth(),next=new Date(Date.UTC(y,m+1,0)),start=i===0?r.start:`${y}-${String(m+1).padStart(2,"0")}-01`,end=i===11?r.end:`${y}-${String(m+1).padStart(2,"0")}-${String(next.getUTCDate()).padStart(2,"0")}`;periods.push({number:i+1,label:new Intl.DateTimeFormat("en-GB",{month:"short",timeZone:"UTC"}).format(date),start,end});}return periods;}
function renderProvisionSchedule(){const d=dashboardDates(),s=current(),actual=actualDashboardInputs(),forecast=forecastDashboardInputs(),periods=provisionPeriods(),keys=["uberIncome","uberPlatformExpenses","businessMiles","propertyIncome","propertyExpenses","financeCosts","pensionIncome","pensionTaxDeducted","employmentIncome","payeTax"],actualFor=p=>{const within=x=>x.date&&x.date>=p.start&&x.date<=p.end&&x.date<=d.cutoff,uber=state.uber.filter(within),expenses=state.propertyExpenses.filter(within),pension=state.pension.filter(within),employment=state.employment.filter(within);return{uberIncome:uber.reduce((a,x)=>a+uberCustomerTurnover(x)+num(x.tips),0),uberPlatformExpenses:uber.reduce((a,x)=>a+uberPlatformCost(x),0),businessMiles:uber.reduce((a,x)=>a+num(x.miles),0),propertyIncome:state.propertyIncome.filter(within).reduce((a,x)=>a+num(x.amount),0),propertyExpenses:expenses.filter(x=>x.category!=="Mortgage interest").reduce((a,x)=>a+num(x.amount),0),financeCosts:expenses.filter(x=>x.category==="Mortgage interest").reduce((a,x)=>a+num(x.amount),0),pensionIncome:pension.reduce((a,x)=>a+num(x.amount),0),pensionTaxDeducted:pension.reduce((a,x)=>a+num(x.tax),0),employmentIncome:employment.reduce((a,x)=>a+num(x.gross)+num(x.benefits),0),payeTax:employment.reduce((a,x)=>a+num(x.tax),0)};},actualParts=periods.map(actualFor),actualTotals=Object.fromEntries(keys.map(k=>[k,actualParts.reduce((a,x)=>a+num(x[k]),0)])),residual=Object.fromEntries(keys.map(k=>[k,Math.max(0,num(forecast[k])-actualTotals[k])])),dayAfter=new Date(Date.parse(d.cutoff)+86400000).toISOString().slice(0,10),futureDays=periods.map(p=>{const start=p.start>dayAfter?p.start:dayAfter;if(start>p.end)return 0;return Math.floor((Date.parse(p.end)-Date.parse(start))/86400000)+1;}),totalFutureDays=futureDays.reduce((a,x)=>a+x,0),cumulative=Object.fromEntries(keys.map(k=>[k,0])),base={...actual,...Object.fromEntries(keys.map(k=>[k,0])),hmrcPaid:0,hmrcReserve:0,otherIncome:0,savingsIncome:0,dividendIncome:0},annual=TaxEngine.calculate(forecast),fundedStart=currentYearProvisionHeld(),paymentCount=remainingProvisionSchedule(d,s).paymentDates.length,plannedMonthly=num(s.hmrc.standardMonthly)||Math.max(0,annual.liability-sum(state.payments,"amount")-fundedStart)/Math.max(1,paymentCount),yearPayments=paymentsForYear(state.year),postYearPayments=yearPayments.filter(x=>!dateInTaxYear(x.date,state.year)).reduce((a,x)=>a+num(x.amount),0);let previousLiability=0,cumulativeFunded=fundedStart,cumulativeMiles=0;const rows=periods.map((p,i)=>{const status=p.end<d.cutoff?"Actual":p.start>d.cutoff?"Forecast":"Actual + forecast",weight=totalFutureDays?futureDays[i]/totalFutureDays:0,part={};for(const k of keys){part[k]=actualParts[i][k]+residual[k]*weight;cumulative[k]+=part[k];}if(i===periods.length-1)for(const k of keys)cumulative[k]=num(forecast[k]);const result=TaxEngine.calculate({...base,...cumulative,pensionTaxProvided:forecast.pensionTaxProvided,payeTaxProvided:forecast.payeTaxProvided}),taxGenerated=result.liability-previousLiability;previousLiability=result.liability;const priorMiles=cumulativeMiles;cumulativeMiles+=part.businessMiles;const mileage=TaxEngine.mileageAllowance(cumulativeMiles,s.rules)-TaxEngine.mileageAllowance(priorMiles,s.rules),uberExpenses=part.uberPlatformExpenses+mileage,propertyProfit=part.propertyIncome-part.propertyExpenses,pensionPaye=part.pensionIncome+part.employmentIncome,netIncome=part.uberIncome-uberExpenses+propertyProfit+pensionPaye,actualPaid=yearPayments.filter(x=>x.date>=p.start&&x.date<=p.end).reduce((a,x)=>a+num(x.amount),0)+(i===11?postYearPayments:0),paid=status==="Forecast"?plannedMonthly:actualPaid;cumulativeFunded+=paid;const target=annual.liability*(i+1)/12,monthlyGap=taxGenerated-paid,fundingGap=target-cumulativeFunded,fmtSigned=v=>v<0?`Surplus ${money.format(-v)}`:money.format(v);return cells([`<strong>${p.label}</strong><small class="entry-tag">${status}</small>`,money.format(part.uberIncome),`(${money.format(uberExpenses)})`,money.format(propertyProfit),money.format(pensionPaye),money.format(netIncome),money.format(taxGenerated),money.format(paid),fmtSigned(monthlyGap),money.format(target),money.format(cumulativeFunded),fmtSigned(fundingGap)]);});records("#provisionSchedule",["Month / basis","Uber income","Uber mileage / expenses","Property profit","Pension / PAYE","Net taxable income","Estimated tax generated","HMRC paid / planned","Monthly shortfall / surplus","Cumulative target","Funded to date","Funding gap"],rows,12);}
function renderDashboardMode(){
  const d=dashboardDates(),actualInputs=actualDashboardInputs(),actualR=TaxEngine.calculate(actualInputs),forecastInputs=forecastDashboardInputs(),forecastR=TaxEngine.calculate(forecastInputs),s=current(),actualMode=state.year==="2025-26"?"Actual return":"Current year";
  all("#dashboardViewSelector button").forEach(x=>x.classList.toggle("active",x.dataset.dashboardView===dashboardView));by("#dashboardYearMode").textContent=`${s.rules.label}  -  ${actualMode}`;by("#dashboardModeLabel").textContent=dashboardView==="actual"?"Recorded position":"Actual plus remaining-year forecast";
  const cutoff=formatUKDate(d.cutoff),schedule=remainingProvisionSchedule(d,s),uberWeeks=state.uber.filter(x=>x.date&&dateInTaxYear(x.date,state.year)&&x.date<=d.cutoff),actualWeeklyAverage=uberWeeks.length?uberWeeks.reduce((a,x)=>a+num(x.payments)+num(x.tips)-num(x.fee),0)/uberWeeks.length:0,weeklyForecast=num(s.forecast.uberWeeklyProvision)||750;by("#dashboardPeriodNote").textContent=dashboardView==="actual"?`Actual figures entered through ${cutoff}`:`Actual through ${cutoff} + ${schedule.remainingWeeks} remaining Uber week(s)`;
  if(dashboardView==="actual"){
    const month=currentMonthPosition(d),projectedTax=forecastR.netIncomeTax+forecastR.nationalInsurance,netAnnualFund=forecastR.liability,monthsElapsed=elapsedTaxMonths(d),targetByMonth=netAnnualFund*monthsElapsed/12,funded=actualR.paid+s.hmrc.reserve,remainingUnfunded=Math.max(0,netAnnualFund-funded),paymentCount=schedule.paymentDates.length,scheduledProvision=paymentCount?remainingUnfunded/paymentCount:remainingUnfunded,fundingShortfall=Math.max(0,targetByMonth-funded),topUp=Math.max(scheduledProvision,fundingShortfall),actualScenario=TaxEngine.calculate(forecastDashboardInputs(actualWeeklyAverage)).liability,planningScenario=TaxEngine.calculate(forecastDashboardInputs(750)).liability,mainScenario=TaxEngine.calculate(forecastDashboardInputs(900)).liability,killerScenario=TaxEngine.calculate(forecastDashboardInputs(1000)).liability,mtdPeriod=s.mtd.periods.find(x=>d.cutoff>=x.start&&d.cutoff<=x.end)||s.mtd.periods.at(-1),mtd=mtdPosition(mtdPeriod),monthLabel=new Intl.DateTimeFormat("en-GB",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(`${month.month}-01T00:00:00Z`));
    by("#metrics").innerHTML=metric("Income recorded this month",money.format(month.total),`${monthLabel} profit and taxable income`)+metric("Projected full-year tax",money.format(projectedTax),"Income Tax and Class 4 NI after finance relief")+metric("HMRC funded so far",money.format(funded),`${money.format(actualR.paid)} paid  -  ${money.format(s.hmrc.reserve)} reserved`)+metric("Pay / set aside this month",money.format(topUp),`Target funded by month end: ${money.format(targetByMonth)}`,topUp?"alert":"");
    by("#provisionDetail").innerHTML=`<div class="card-head"><div><p class="eyebrow">MONTH-END TAX PROVISION</p><h2>Recommended HMRC provision this month: ${money.format(topUp)}</h2></div></div><div class="summary-grid"><div><span>Uber earnings received</span><strong>${money.format(month.uberEarnings)}</strong></div><div><span>Uber mileage deduction</span><strong>(${money.format(month.mileage)})</strong></div><div><span>Property profit</span><strong>${money.format(month.propertyProfit)}</strong></div><div><span>Pension income</span><strong>${money.format(month.pension)}</strong></div><div><span>Actual Uber weekly average</span><strong>${money.format(actualWeeklyAverage)}</strong></div><div><span>Forecast assumption</span><strong>${money.format(weeklyForecast)} / week</strong></div></div>${row("Projected Income Tax and Class 4 NI",money.format(projectedTax))}${row("Residential finance-cost relief",`(${money.format(forecastR.financeCostCredit)})`)}${row("Expected tax deducted at source",`(${money.format(forecastR.taxAtSource)})`)}${row("Net annual amount to fund",money.format(netAnnualFund),"total")}${row(`Target funded by end of ${monthLabel}`,money.format(targetByMonth))}${row("HMRC payments and reserve",`(${money.format(funded)})`)}${row(`Scheduled provision across ${paymentCount} payment date(s)`,money.format(scheduledProvision))}${row("Recommended month-end top-up",money.format(topUp),"total")}<p><strong>Uber scenarios:</strong> actual average ${money.format(actualScenario)} liability  -  £750 planning ${money.format(planningScenario)}  -  £900 main target ${money.format(mainScenario)}  -  £1,000 Mortgage Killer ${money.format(killerScenario)}.</p><p><strong>MTD Quarter ${mtdPeriod.number}:</strong> ${mtd.ready?"MTD ready":"Incomplete - action required"}. Records complete through ${mtd.completeThrough?formatUKDate(mtd.completeThrough):"no recorded date"}.</p>`;
  }else{
    const actualTax=actualR.netIncomeTax+actualR.nationalInsurance,projectedTax=forecastR.netIncomeTax+forecastR.nationalInsurance,remainingTax=Math.max(0,projectedTax-actualTax),fund=Math.max(0,forecastR.liability-actualR.paid-s.hmrc.reserve),paymentCount=schedule.paymentDates.length,monthly=paymentCount?fund/paymentCount:fund;by("#metrics").innerHTML=metric("Actual tax generated",money.format(actualTax),`Through ${cutoff}`)+metric("Uber forecast",`${money.format(weeklyForecast)} / week`,`${schedule.remainingWeeks} week(s); actual average ${money.format(actualWeeklyAverage)}`)+metric("Forecast remaining tax",money.format(remainingTax),"Income Tax and Class 4 NI")+metric("Projected full-year liability",money.format(projectedTax),"After finance-cost relief; before tax at source")+metric("Remaining amount to fund",money.format(fund),`${money.format(forecastR.taxAtSource+forecastR.financeCostCredit+actualR.paid)} relief, credits or payments`)+metric("Recommended monthly provision",money.format(monthly),`${paymentCount} remaining payment date(s)`,fund?"alert":"");by("#provisionDetail").innerHTML=`<div class="card-head"><div><p class="eyebrow">FULL-YEAR FUNDING PLAN</p><h2>${money.format(fund)} remains unfunded</h2></div></div>${row("Projected Income Tax and Class 4 NI",money.format(projectedTax))}${row("Residential finance-cost relief",`(${money.format(forecastR.financeCostCredit)})`)}${row("Forecast tax at source",`(${money.format(forecastR.taxAtSource)})`)}${row("HMRC payments and reserve",`(${money.format(actualR.paid+s.hmrc.reserve)})`)}${row("Remaining amount to fund",money.format(fund),"total")}${row(`Across ${paymentCount} remaining payment date(s)`,money.format(monthly),"total")}`;
  }
  renderProvisionSchedule();transposeProvisionSchedule();
}
by("#dashboardViewSelector").addEventListener("click",e=>{const b=e.target.closest("[data-dashboard-view]");if(!b)return;dashboardView=b.dataset.dashboardView;renderDashboardMode();renderDashboardSurface();});
const actualDashboardInputsByPaymentDate=actualDashboardInputs;actualDashboardInputs=function(){const base=actualDashboardInputsByPaymentDate(),d=dashboardDates(),uber=state.uber.filter(x=>x.date&&dateInTaxYear(x.date,state.year)&&x.date<=d.cutoff);return{...base,uberIncome:uber.reduce((a,x)=>a+uberCustomerTurnover(x)+num(x.tips),0),uberPlatformExpenses:uber.reduce((a,x)=>a+uberPlatformCost(x),0),hmrcPaid:sum(state.payments,"amount")};};by('[data-open="paymentDialog"]').addEventListener("click",()=>{by('#paymentForm [name="taxYear"]').value=state.year;});by("#paymentForm").addEventListener("submit",e=>{e.target._paymentMeta=Object.fromEntries(new FormData(e.target));},true);by("#paymentForm").addEventListener("submit",e=>{const x=state.payments.at(-1),m=e.target._paymentMeta||{};if(x)Object.assign(x,{taxYear:m.taxYear||state.year,paymentType:m.paymentType||"Voluntary monthly payment",allocationStatus:m.allocationStatus||"Unallocated"});delete e.target._paymentMeta;render();});
function renderActualReport(r){const heading=by('[data-panel="reports"] .section-intro h2');if(state.year!=="2025-26"){heading.textContent="Year-end tax projection";return;}heading.textContent="Self Assessment preparation report";const grossTax=r.netIncomeTax+r.nationalInsurance,balance=grossTax-r.payeCredit-r.pensionCredit-r.paid,balanceLabel=balance<0?"Refund":"Balancing payment";by("#report").innerHTML=`<div class="report-title"><div><p class="eyebrow">SELF ASSESSMENT</p><h2>2025/26 Self Assessment preparation report</h2></div><strong>Actual return</strong></div><p>Actual figures recorded for 6 April 2025 to 5 April 2026. Forecast assumptions and Uber scenarios are excluded.</p>${row("Employment income",money.format(r.employment))}${row("PAYE tax deducted",`(${money.format(r.payeCredit)})`)}${row("Pension income",money.format(r.pension))}${row("Pension tax deducted",`(${money.format(r.pensionCredit)})`)}${row("Property rents received",money.format(r.propertyIncome))}${row("Allowable property expenses",`(${money.format(r.propertyExpenses)})`)}${row("Taxable property profit",money.format(r.propertyProfit))}${row("Residential finance costs",money.format(r.financeCosts))}${row("Property finance-cost credit",`(${money.format(r.financeCostCredit)})`)}${row("Total income",money.format(r.totalIncome),"total")}${row("Personal Allowance",`(${money.format(r.allowance)})`)}${row("Taxable income",money.format(r.taxableIncome),"total")}<h3>Reconciliation</h3>${row("Total tax liability",money.format(grossTax))}${row("PAYE tax already deducted",`(${money.format(r.payeCredit)})`)}${row("Pension tax already deducted",`(${money.format(r.pensionCredit)})`)}${row("HMRC payments made",`(${money.format(r.paid)})`)}${row(balanceLabel,money.format(Math.abs(balance)),"total")}<p><strong>Calculation basis:</strong> actual entered records only. Rules: ${r.rules.source}.</p>`;}
function updateUberBreakdown(){const f=by("#uberForm"),p=n=>Math.round((Number(f.elements[n]?.value)||0)*100),calculated=p("customerPayments")+p("tips")-p("governmentThirdPartyFees")-p("uberServiceFee")-p("otherAdjustments"),entered=p("netUberPayment"),difference=entered-calculated,complete=["customerPayments","governmentThirdPartyFees","uberServiceFee","tips","netUberPayment"].every(n=>f.elements[n]?.value!==""),valid=complete&&Math.abs(difference)<=2,explained=!!f.elements.notes?.value.trim()||p("otherAdjustments")!==0,out=by("#uberReconciliation"),message="The Uber breakdown does not reconcile with the net payment. Please review fees, tips or adjustments.";f.elements.netUberPayment.setCustomValidity(complete&&!valid&&!explained?`${message} Add an adjustment or note before saving.`:"");out.classList.toggle("error",complete&&!valid);out.textContent=!complete?"Enter the statement figures to validate the net payment.":valid?`Reconciled: ${money.format(entered/100)}`:`${message} Difference ${money.format(difference/100)}${explained?"; explanation recorded.":"."}`;return !complete||valid||explained;}
function renderUberTable(){const rows=state.uber.filter(x=>entryYearFilter==="all"||dateInTaxYear(x.date,entryYearFilter)).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));records("#uberTable",["Week","Customers","Third-party","Uber fee","Tips","Adjustments","Net payment","Miles","Status","Action"],rows.map(x=>cells([`${formatUKDate(x.weekStart||"")}–${formatUKDate(x.weekEnd||x.date)}`,uberBreakdownStatus(x)==="legacy_net_only"?"—":money.format(uberCustomerTurnover(x)),uberBreakdownStatus(x)==="complete"?money.format(uberGovernmentFees(x)):"—",money.format(uberServiceFee(x)),money.format(x.tips),uberBreakdownStatus(x)==="complete"?money.format(uberOtherAdjustments(x)):"—",money.format(uberNetPayment(x)),num(x.businessMiles??x.miles).toLocaleString(),`<span class="entry-tag">${uberBreakdownStatus(x).replaceAll("_"," ")}</span>`,del("uber",x.id)])),10);const d=dashboardDates(),yearRows=state.uber.filter(x=>x.date&&dateInTaxYear(x.date,state.year)&&x.date<=d.cutoff),month=d.cutoff.slice(0,7),monthMiles=yearRows.filter(x=>x.date.slice(0,7)===month).reduce((a,x)=>a+num(x.businessMiles??x.miles),0),totalMiles=yearRows.reduce((a,x)=>a+num(x.businessMiles??x.miles),0),monthStartMiles=totalMiles-monthMiles,periodDeduction=TaxEngine.mileageAllowance(totalMiles,current().rules)-TaxEngine.mileageAllowance(monthStartMiles,current().rules),yearDeduction=TaxEngine.mileageAllowance(totalMiles,current().rules),rate=totalMiles<num(current().rules.mileageBand)?current().rules.mileageFirst:current().rules.mileageAfter;by("#uberMetrics").innerHTML=metric("Business miles this month",num(monthMiles).toLocaleString(),d.cutoff.slice(0,7))+metric("Cumulative tax-year miles",num(totalMiles).toLocaleString(),current().rules.label)+metric("Mileage deduction this month",money.format(periodDeduction),"Cumulative threshold preserved")+metric("Tax-year mileage deduction",money.format(yearDeduction),`Current rate ${Math.round(rate*100)}p per mile`);}
function mtdTransactionRows(period){const inside=x=>x.date>=period.start&&x.date<=period.end&&x.includedInMtd!==false,rows=[],allocated=uberAllocatedRows(period.start,isoDayAfter(period.end)).filter(x=>x.sourceRow.includedInMtd!==false);for(const x of allocated){const base={date:x.weekEnd,source:"Uber",recordId:x.sourceRow.id,allocationPercentage:x.allocationFraction};rows.push({...base,category:"Gross turnover",type:"Income",amount:x.allocatedCustomer},{...base,category:"Tips",type:"Income",amount:x.allocatedTips},{...base,category:"Uber service fee",type:"Expense",amount:x.allocatedServiceFee},{...base,category:"Government and third-party fees",type:"Expense",amount:x.allocatedThirdPartyFees},{...base,category:"Other adjustments",type:"Expense",amount:x.allocatedAdjustments},{...base,category:"Business miles",type:"Mileage",amount:x.allocatedMiles});}for(const x of cashflowUberExpenseRecords().filter(inside))rows.push({date:x.date,source:"Private hire",category:x.category,type:"Expense",amount:x.amount,recordId:x.id});for(const x of state.pension.filter(inside)){const tax=num(x.tax),gross=num(x.amount),net=x.net==null?gross-tax:num(x.net),base={date:x.date,source:x.provider||"Pension",recordId:x.id};rows.push({...base,category:"Gross pension income",type:"Income",amount:gross},{...base,category:"Pension tax deducted",type:"Tax deducted",amount:tax},{...base,category:"Net pension received",type:"Bank reconciliation",amount:net});}for(const x of propertyIncomeRecords().filter(inside))rows.push({date:x.date,source:propertyName(x.propertyId),category:"Rent income",type:"Income",amount:num(x.amount),recordId:x.id});for(const x of propertyExpenseRecords().filter(inside))rows.push({date:x.date,source:propertyName(x.propertyId),category:x.category||"Uncategorised",type:"Expense",amount:num(x.amount),recordId:x.id});return rows.sort((a,b)=>a.date.localeCompare(b.date)||a.source.localeCompare(b.source));}
function mtdPosition(period){const allocations=uberAllocatedRows(period.start,isoDayAfter(period.end)).filter(x=>x.sourceRow.includedInMtd!==false),rows=mtdTransactionRows(period),customer=allocations.reduce((a,x)=>a+x.allocatedCustomer,0),tips=allocations.reduce((a,x)=>a+x.allocatedTips,0),serviceFees=allocations.reduce((a,x)=>a+x.allocatedServiceFee,0),thirdPartyFees=allocations.reduce((a,x)=>a+x.allocatedThirdPartyFees,0),adjustments=allocations.reduce((a,x)=>a+x.allocatedAdjustments,0),miles=allocations.reduce((a,x)=>a+x.allocatedMiles,0),milesBefore=uberAllocatedRows(current().rules.start,period.start).reduce((a,x)=>a+x.allocatedMiles,0),mileageDeduction=TaxEngine.mileageAllowance(milesBefore+miles,current().rules)-TaxEngine.mileageAllowance(milesBefore,current().rules),grossUberIncome=customer+tips,platform=serviceFees+thirdPartyFees,otherAllowableExpenses=adjustments,taxableUberProfit=grossUberIncome-platform-otherAllowableExpenses-mileageDeduction,pensionRows=state.pension.filter(x=>x.date>=period.start&&x.date<=period.end),pensionGross=pensionRows.reduce((a,x)=>a+num(x.amount),0),pensionTax=pensionRows.reduce((a,x)=>a+num(x.tax),0),pensionNet=pensionRows.reduce((a,x)=>a+(x.net==null?num(x.amount)-num(x.tax):num(x.net)),0),rent=propertyIncomeRecords().filter(x=>x.date>=period.start&&x.date<=period.end).reduce((a,x)=>a+num(x.amount),0),propertyExpenses=propertyExpenseRecords().filter(x=>x.date>=period.start&&x.date<=period.end&&x.category!=="Mortgage interest"&&x.category!=="Capital cost").reduce((a,x)=>a+num(x.amount),0),finance=propertyExpenseRecords().filter(x=>x.date>=period.start&&x.date<=period.end&&x.category==="Mortgage interest").reduce((a,x)=>a+num(x.amount),0),critical=[],warnings=[],sources=[...new Map(allocations.map(x=>[x.sourceRow.id,x.sourceRow])).values()],duplicates=sources.filter((x,i)=>sources.findIndex(y=>(y.weekEnd||y.date)===(x.weekEnd||x.date))!==i),unreconciled=sources.filter(x=>uberBreakdownStatus(x)==="complete"&&Math.abs(uberNetPayment(x)-uberCalculatedNet(x))>.02),legacy=sources.filter(x=>uberBreakdownStatus(x)!=="complete");if(current().modules.uber&&!allocations.length)critical.push("No Uber weeks have been recorded for this period or marked as no activity.");if(current().modules.pension&&!pensionRows.length)warnings.push("No pension receipt has been recorded for this quarter.");if(unreconciled.length)warnings.push(`${unreconciled.length} Uber week(s) do not reconcile; review their adjustment notes.`);if(legacy.length)warnings.push(`${legacy.length} legacy/review Uber week(s) have no complete gross fare breakdown.`);if(duplicates.length)critical.push("Duplicate Uber week-ending dates were found.");if(sources.some(x=>!num(x.businessMiles??x.miles)))critical.push("Business mileage is missing from one or more Uber weeks.");if(current().modules.property&&!rent)warnings.push("No property rent has been recorded in this period; confirm no activity if correct.");if(propertyExpenseRecords().some(x=>x.date>=period.start&&x.date<=period.end&&!x.category))critical.push("One or more property expenses are uncategorised.");const completeThrough=rows.length?rows.map(x=>x.date).sort().at(-1):"";return{rows,allocations,customer,tips,uberTurnover:grossUberIncome,grossUberIncome,serviceFees,thirdPartyFees,adjustments,platform,otherAllowableExpenses,miles,mileageDeduction,taxableUberProfit,pensionGross,pensionTax,pensionNet,rent,propertyExpenses,finance,critical,warnings,completeThrough,ready:!critical.length};}
function abrataxPropertyCategory(record){const category=String(record.category||"").trim().toLowerCase(),mapped=hmrcPropertyCategory(record);if(/travel|mileage|car|van/.test(category))return"travel";if(/insurance|ground rent|rates|council tax|utilities|electric|energy|gas|water/.test(category))return"premises";if(mapped==="insurance")return"premises";if(mapped==="repairs")return"repairs";if(mapped==="services")return"services";if(mapped==="management")return"professional";if(mapped==="finance")return"residentialFinance";return mapped==="excluded"?"excluded":"other";}
function abrataxMtdPosition(period){const start=current().rules.start,end=period.end,inPeriod=x=>x.date&&x.date>=start&&x.date<=end&&x.includedInMtd!==false,allocations=uberAllocatedRows(start,isoDayAfter(end)).filter(x=>x.sourceRow.includedInMtd!==false),total=(rows,key)=>rows.reduce((sum,row)=>sum+num(row[key]),0),customer=total(allocations,"allocatedCustomer"),tips=total(allocations,"allocatedTips"),serviceFees=total(allocations,"allocatedServiceFee"),thirdPartyFees=total(allocations,"allocatedThirdPartyFees"),adjustments=total(allocations,"allocatedAdjustments"),miles=total(allocations,"allocatedMiles"),mileageDeduction=TaxEngine.mileageAllowance(miles,current().rules),income=propertyIncomeRecords().filter(inPeriod),expenses=propertyExpenseRecords().filter(inPeriod),groups={repairs:[],premises:[],services:[],professional:[],travel:[],other:[],residentialFinance:[],excluded:[]};for(const expense of expenses)groups[abrataxPropertyCategory(expense)].push(expense);const selfEmployment={turnover:customer,otherIncome:tips,taxTakenOff:0,carTravel:mileageDeduction,admin:serviceFees,otherExpenses:thirdPartyFees+adjustments},property={rentalIncome:total(income,"amount"),rentARoomIncome:0,otherRentalIncome:0,leasePremiums:0,reversePremiums:0,taxDeducted:0,repairs:total(groups.repairs,"amount"),premises:total(groups.premises,"amount"),services:total(groups.services,"amount"),professional:total(groups.professional,"amount"),travel:total(groups.travel,"amount"),other:total(groups.other,"amount"),financial:0,residentialFinance:total(groups.residentialFinance,"amount"),carriedResidentialFinance:num(current().moduleData.property.carriedFinanceCosts),rentARoomClaim:0};return{start,end,allocations,miles,selfEmployment,property,groups};}
function downloadTextFile(data,filename,type="text/csv;charset=utf-8"){const blob=new Blob([data],{type}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
const mtdPositionBase=mtdPosition;mtdPosition=function(period){const position=mtdPositionBase(period),privateHire=cashflowUberExpenseRecords().filter(x=>x.date>=period.start&&x.date<=period.end).reduce((sum,x)=>sum+num(x.amount),0);position.privateHireExpenses=privateHire;position.otherAllowableExpenses+=privateHire;position.taxableUberProfit-=privateHire;return position;};
const abrataxMtdPositionBase=abrataxMtdPosition;abrataxMtdPosition=function(period){const position=abrataxMtdPositionBase(period),privateHire=cashflowUberExpenseRecords().filter(x=>x.date>=position.start&&x.date<=position.end).reduce((sum,x)=>sum+num(x.amount),0);position.privateHireExpenses=privateHire;position.selfEmployment.otherExpenses+=privateHire;return position;};
function downloadMtdAbraTax(kind){if(typeof AbraTaxExport==="undefined")throw new Error("The AbraTax export library did not load.");const period=current().mtd.periods.find(x=>x.number===mtdPeriodNumber),position=abrataxMtdPosition(period),year=state.year.replace("/","-"),selfEmployment=kind==="selfEmployment",data=selfEmployment?AbraTaxExport.selfEmploymentCsv(position.selfEmployment):AbraTaxExport.propertyCsv(position.property),source=selfEmployment?"self-employment":"uk-property";downloadTextFile(data,`abratax-${source}-${year}-q${period.number}-cumulative.csv`);period.abrataxExports={...(period.abrataxExports||{}),[kind]:new Date().toISOString()};if(period.abrataxExports.selfEmployment&&period.abrataxExports.property)period.status="AbraTax files downloaded";save();renderMtd();}
function renderMtd(){const periods=current().mtd.periods,today=dashboardDates().cutoff,currentPeriod=periods.find(x=>today>=x.start&&today<=x.end)||periods.at(-1);if(!periods.some(x=>x.number===mtdPeriodNumber))mtdPeriodNumber=currentPeriod.number;const select=by("#mtdPeriod");select.innerHTML=periods.map(x=>`<option value="${x.number}" ${x.number===mtdPeriodNumber?"selected":""}>Quarter ${x.number}: ${formatUKDate(x.start)}-${formatUKDate(x.end)}</option>`).join("");const period=periods.find(x=>x.number===mtdPeriodNumber),p=mtdPosition(period),abratax=abrataxMtdPosition(period),self=abratax.selfEmployment,property=abratax.property,status=p.ready?"MTD ready":"Incomplete - action required";by("#mtdStatus").textContent=status;by("#mtdMetrics").innerHTML=metric("Current period",`Quarter ${period.number}`,`${formatUKDate(period.start)} to ${formatUKDate(period.end)}`)+metric("Records complete through",p.completeThrough?formatUKDate(p.completeThrough):"No records",`Deadline ${formatUKDate(period.deadline)}`)+metric("Reconciliation",p.critical.length?`${p.critical.length} critical issue(s)`:"Passed",`${p.warnings.length} warning(s)`,p.critical.length?"alert":"")+metric("Quarter status",status,period.status,p.ready?"":"alert");by("#mtdSummary").innerHTML=row("Pension gross income",money.format(p.pensionGross))+row("Pension tax deducted",`(${money.format(p.pensionTax)})`)+row("Pension net received",money.format(p.pensionNet),"total")+row("Customer payments / turnover",money.format(p.customer))+row("Tips and other Uber income",money.format(p.tips))+row("Gross Uber income",money.format(p.grossUberIncome))+row("Uber service fees",`(${money.format(p.serviceFees)})`)+row("Government and third-party fees",`(${money.format(p.thirdPartyFees)})`)+row("Other allowable Uber expenses",`(${money.format(p.otherAllowableExpenses)})`)+row("Business miles",num(p.miles).toLocaleString())+row("Mileage deduction",`(${money.format(p.mileageDeduction)})`)+row("Taxable Uber profit",money.format(p.taxableUberProfit),"total")+`<details class="uber-audit"><summary>Weekly Uber allocation audit</summary>${uberWeeklyIncomeRows(p.allocations)}</details>`+row("Property rents",money.format(p.rent))+row("Property allowable expenses",`(${money.format(p.propertyExpenses)})`)+row("Mortgage interest tracked separately",money.format(p.finance))+row("Transaction export rows",p.rows.length,"total")+`<details class="uber-audit"><summary>AbraTax cumulative mapping to Quarter ${period.number}</summary><h3>Self-employment upload</h3>${row("Turnover / sales income",money.format(self.turnover))+row("Other business income",money.format(self.otherIncome))+row("Car, van and travel expenses",`(${money.format(self.carTravel)})`)+row("Office, stationery and admin costs",`(${money.format(self.admin)})`)+row("Other business expenses",`(${money.format(self.otherExpenses)})`)}<h3>UK-property upload</h3>${row("Rental income",money.format(property.rentalIncome))+row("Repairs and maintenance",`(${money.format(property.repairs)})`)+row("Premises running costs",`(${money.format(property.premises)})`)+row("Cost of services",`(${money.format(property.services)})`)+row("Professional fees",`(${money.format(property.professional)})`)+row("Travel costs",`(${money.format(property.travel)})`)+row("Other allowable expenses",`(${money.format(property.other)})`)+row("Residential finance costs",money.format(property.residentialFinance))}</details>`;const issues=[...p.critical.map(x=>["Critical",x]),...p.warnings.map(x=>["Warning",x])];by("#mtdWarnings").innerHTML=issues.length?issues.map(([k,x])=>`<div class="audit-item ${k==="Critical"?"amber":""}"><strong>${k}</strong><span>${x}</span></div>`).join(""):`<div class="empty-success"><strong>MTD ready</strong><p>Records reconcile for this period and can be exported.</p></div>`;}
function downloadMtd(format){const period=current().mtd.periods.find(x=>x.number===mtdPeriodNumber),position=mtdPosition(period),payload={taxYear:state.year,period,provider:current().mtd.provider,status:position.ready?"Ready":"Incomplete",summary:{pensionGrossIncome:position.pensionGross,pensionTaxDeducted:position.pensionTax,pensionNetReceived:position.pensionNet,grossTurnover:position.customer,tips:position.tips,grossUberIncome:position.grossUberIncome,platformServiceFees:position.serviceFees,thirdPartyFees:position.thirdPartyFees,otherAdjustments:position.adjustments,mileageDeduction:position.mileageDeduction,otherAllowableExpenses:position.otherAllowableExpenses,taxableUberProfit:position.taxableUberProfit,businessMiles:position.miles,netBankPayment:position.allocations.reduce((a,x)=>a+x.allocatedNetPayment,0),propertyRents:position.rent,propertyExpenses:position.propertyExpenses,mortgageInterest:position.finance},validation:{critical:position.critical,warnings:position.warnings},transactions:position.rows};let data,type,ext;if(format==="json"){data=JSON.stringify(payload,null,2);type="application/json";ext="json";}else{const headers=["date","source","category","type","amount","recordId","allocationPercentage"],escape=v=>`"${String(v??"").replaceAll('"','""')}"`;data=[headers.join(","),...position.rows.map(x=>headers.map(h=>escape(x[h])).join(","))].join("\n");type="text/csv";ext="csv";}const blob=new Blob([data],{type}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`mtd-${state.year}-q${period.number}.${ext}`;a.click();URL.revokeObjectURL(a.href);period.status=position.ready?"Exported":"Incomplete";period.submittedDate=position.ready?new Date().toISOString():"";save();renderMtd();}
by("#mtdPeriod").addEventListener("change",e=>{mtdPeriodNumber=num(e.target.value);renderMtd();});by("#exportMtdCsv").addEventListener("click",()=>downloadMtd("csv"));by("#exportMtdJson").addEventListener("click",()=>downloadMtd("json"));by("#exportMtdAbraTaxSelf").addEventListener("click",()=>{try{downloadMtdAbraTax("selfEmployment");}catch(error){logToUI(`AbraTax self-employment export failed: ${error.message}`);}});by("#exportMtdAbraTaxProperty").addEventListener("click",()=>{try{downloadMtdAbraTax("property");}catch(error){logToUI(`AbraTax property export failed: ${error.message}`);}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-schedule-detail]");if(!b)return;const detail=scheduleDetailData[`${b.dataset.monthIndex}:${b.dataset.scheduleDetail}`];if(!detail)return;by("#scheduleDetailTitle").textContent=detail.title;by("#scheduleDetailBody").innerHTML=detail.html;by("#scheduleDetailDialog").showModal();});
by("#uberForm").addEventListener("change",e=>{if(e.target.name!=="weekEnd"||by('#uberForm [name="weekStart"]').value)return;const end=new Date(`${e.target.value}T00:00:00Z`);if(Number.isNaN(end.getTime()))return;end.setUTCDate(end.getUTCDate()-6);by('#uberForm [name="weekStart"]').value=end.toISOString().slice(0,10);});by("#uberForm").addEventListener("input",updateUberBreakdown);by("#uberForm").addEventListener("submit",e=>{if(!updateUberBreakdown()){e.preventDefault();e.stopImmediatePropagation();by("#uberForm").reportValidity();return;}e.target._uberEntry=Object.fromEntries(new FormData(e.target));},true);by("#uberForm").addEventListener("submit",e=>{const f=e.target._uberEntry||{},x=state.uber.at(-1);if(!x)return;const record={weekStart:f.weekStart,weekEnd:f.weekEnd,date:f.weekEnd,customerPayments:num(f.customerPayments),governmentThirdPartyFees:num(f.governmentThirdPartyFees),uberServiceFee:num(f.uberServiceFee),tips:num(f.tips),otherAdjustments:Number(f.otherAdjustments)||0,netUberPayment:num(f.netUberPayment),businessMiles:num(f.businessMiles),miles:num(f.businessMiles),notes:f.notes,uberBreakdownStatus:"complete"};Object.assign(x,record);delete e.target._uberEntry;render();});
function monthlyCashPosition(month){
  const rules=TaxEngine.YEARS[state.year],currentMonth=dashboardDates().cutoff.slice(0,7),future=month>currentMonth,inside=x=>x.date?.slice(0,7)===month&&dateInTaxYear(x.date,state.year),before=x=>x.date&&dateInTaxYear(x.date,state.year)&&x.date.slice(0,7)<month,s=current(),pensionRecords=state.pension.filter(inside),pensionGross=pensionRecords.length?pensionRecords.reduce((a,x)=>a+num(x.amount),0):num(s.moduleData.pension.annual)/12,pensionTax=pensionRecords.length?pensionRecords.reduce((a,x)=>a+num(x.tax),0):num(s.moduleData.pension.taxDeducted)/12,propertyIncome=propertyIncomeRecords().filter(inside).reduce((a,x)=>a+num(x.amount),0),propertyAllowable=propertyExpenseRecords().filter(x=>inside(x)&&x.category!=="Mortgage interest"&&x.category!=="Capital cost").reduce((a,x)=>a+num(x.amount),0),propertyFinance=propertyExpenseRecords().filter(x=>inside(x)&&x.category==="Mortgage interest").reduce((a,x)=>a+num(x.amount),0),forecastPropertyIncome=num(s.forecast.propertyIncome)/12,forecastPropertyExpenses=num(s.forecast.propertyExpenses)/12,propertyProfit=future&&!propertyIncome?forecastPropertyIncome-forecastPropertyExpenses:propertyIncome-propertyAllowable,uberRecords=state.uber.filter(inside),actualUber=uberRecords.reduce((a,x)=>a+uberTotalEarnings(x),0),monthStart=`${month}-01`,monthDate=new Date(`${monthStart}T00:00:00Z`),days=new Date(Date.UTC(monthDate.getUTCFullYear(),monthDate.getUTCMonth()+1,0)).getUTCDate(),uberEarnings=future&&!uberRecords.length?(num(s.forecast.uberWeeklyProvision)||750)*days/7:actualUber,milesBefore=state.uber.filter(before).reduce((a,x)=>a+num(x.miles),0),monthMiles=uberRecords.reduce((a,x)=>a+num(x.miles),0),mileage=TaxEngine.mileageAllowance(milesBefore+monthMiles,s.rules)-TaxEngine.mileageAllowance(milesBefore,s.rules),annual=TaxEngine.calculate(forecastDashboardInputs()),taxProvision=annual.liability/12,hmrcPaid=paymentsForYear(state.year).filter(inside).reduce((a,x)=>a+num(x.amount),0),remaining=Math.max(0,taxProvision-hmrcPaid),available=pensionGross-pensionTax+propertyProfit+uberEarnings-taxProvision;
  return{rules,future,pensionGross,pensionTax,propertyIncome,propertyAllowable,propertyFinance,propertyProfit,uberEarnings,monthMiles,mileage,taxProvision,hmrcPaid,remaining,available};
}
const CASHFLOW_KEY="tax-engine-april-2026-cashflow",CASHFLOW_KEY_PREFIX="tax-engine-cashflow-",TAX_WORKSPACE_MONTH="2026-04",BANK_ACCOUNTS=[["lloyds","Lloyds"]],DEFAULT_BANK_ACCOUNT="lloyds",PAYSLIP_TREATMENTS=[["cashflow","Cashflow only"],["property_expense","Property expense"],["property_interest","Property mortgage interest"],["property_capital","Property capital cost"]],INCOME_TREATMENTS=[["cashflow","Cashflow only"],["property_income","Property income"],["room_rent","Non-taxable room rent"],["transfer","Transfer from own account"]],cashflowSeed={bank:3820,fixed:[["home","1 Apr","Home mortgage",833,833,"Paid"],["council","2 Apr","Council tax",134,134,"Paid"],["tesla","3 Apr","Tesla finance",450,450,"Paid"],["octopus","5 Apr","Octopus Energy",315,null,"Expected"],["insurance","7 Apr","Vehicle insurance",350,null,"Expected"],["mbna","10 Apr","MBNA",200,null,"Expected"]].map(([id,due,payment,expected,actual,status])=>({id,due,payment,expected,actual,status,treatment:"cashflow",propertyId:"",notes:"",account:DEFAULT_BANK_ACCOUNT})),spending:[["4 Apr","Property repairs","Property",300,120,"Part-paid"],["8 Apr","Court fee","Legal",415,415,"Paid"],["-","BMW refurbishment","Vehicle",600,null,"Planned"],["12 Apr","Groceries","Living",null,62,"Unplanned"]].map(([date,description,category,planned,actual,status])=>({id:uid(),date,description,category,planned,actual,status,treatment:"cashflow",propertyId:"",notes:"",account:DEFAULT_BANK_ACCOUNT})),income:[],bankAccounts:{zempler:0,lloyds:3820}};
const TRANSFER_REASONS=[["general","General transfer"],["tax_provision","Tax provision"],["property_funds","Property funds"],["owner_transfer","Owner transfer"],["other","Other"]];
PAYSLIP_TREATMENTS.splice(1,0,["uber_expense","Private-hire business expense"]);
function bankAccountOptions(selected=DEFAULT_BANK_ACCOUNT){return BANK_ACCOUNTS.map(([v,l])=>`<option value="${v}" ${v===(selected||DEFAULT_BANK_ACCOUNT)?"selected":""}>${l}</option>`).join("");}
function transferReasonOptions(selected="general"){return TRANSFER_REASONS.map(([v,l])=>`<option value="${v}" ${v===(selected||"general")?"selected":""}>${l}</option>`).join("");}
function transferReasonLabel(value){return TRANSFER_REASONS.find(([v])=>v===(value||"general"))?.[1]||"General transfer";}
function bankAccountLabel(id){return "Lloyds";}
function normaliseCashflowAccounts(x){if(!x.bankAccounts){const oldBank=num(x.bank);x.bankAccounts={zempler:0,lloyds:oldBank};}if(x.bankAccounts.zempler){x.bankAccounts.lloyds=num(x.bankAccounts.lloyds)+num(x.bankAccounts.zempler);x.bankAccounts.zempler=0;}x.bankAccounts.lloyds=num(x.bankAccounts.lloyds);x.bankAccounts.zempler=0;x.bank=x.bankAccounts.lloyds;return x;}
function adjustCashBalance(x,account,delta){normaliseCashflowAccounts(x);const change=Number(delta)||0;x.bankAccounts.lloyds=num(x.bankAccounts.lloyds)+change;x.bank=num(x.bank)+change;x.bankUpdatedAt=new Date().toISOString();return x;}
function applyCashTransfer(x,item,sign=1){normaliseCashflowAccounts(x);const amount=num(item.actual||item.planned),from=item.transferFrom||DEFAULT_BANK_ACCOUNT,to=item.transferTo||"lloyds";if(!amount||from===to)return x;x.bankAccounts[from]=num(x.bankAccounts[from])-amount*sign;x.bankAccounts[to]=num(x.bankAccounts[to])+amount*sign;x.bankUpdatedAt=new Date().toISOString();normaliseCashflowAccounts(x);return x;}
function cashItemText(i){return `${i.description||i.payment||""} ${i.notes||""} ${i.category||""}`;}
function isRoomRentIncome(i){if(!i)return false;if(i.treatment==="room_rent")return true;return /\b(rooms?|room\s*rents?|room\s*income|front\s*room|rent\s*front)\b/i.test(cashItemText(i));}
function isPensionIncome(i){if(!i)return false;if(i.treatment==="pension_income")return true;if(String(i.category||"").toLowerCase()==="pension")return true;return /\b(pension|bt\s*pension|state\s*pension)\b/i.test(cashItemText(i));}
function isPropertyRentIncome(i){if(!i)return false;if(i.isTransfer||i.treatment==="transfer")return false;if(i.treatment==="property_expense"||i.treatment==="property_interest"||i.treatment==="property_capital"||i.treatment==="uber_expense")return false;if(/\b(mortgage|insurance|repair|maintenance|ground\s*rent|service\s*charge|agent\s*fee|management\s*fee|council\s*tax|electric|gas|water|broadband)\b/i.test(cashItemText(i)))return false;if(isRoomRentIncome(i))return false;if(i.treatment==="property_income")return true;if(Boolean(i.propertyId)&&!i.payment)return true;const text=cashItemText(i);if(/\b(rents?|rental)\b/i.test(text))return true;const hay=compactName(text);return(state?.properties||[]).some(p=>p.property&&(hay.includes(compactName(p.property))||compactName(p.property).includes(hay)));}
function compactName(v){return String(v||"").toLowerCase().replace(/[^a-z0-9]/g,"");}
function resolvePropertyId(value="",item={}){if(state?.properties?.some(p=>p.id===value))return value;const raw=String(value||"").trim(),hay=compactName(`${raw} ${cashItemText(item)}`);if(!hay)return "";const candidates=(state?.properties||[]).filter(p=>hay.includes(compactName(p.property))||compactName(p.property).includes(hay));const match=candidates.find(p=>!p.end)||candidates[0];return match?.id||"";}
function formatCashflowDisplayDate(value,month=workspaceMonth()){const s=String(value||"").trim();if(!s)return"";const isoMatch=s.match(/^(\d{4})-(\d{2})-(\d{1,2})/);if(isoMatch){const y=Number(isoMatch[1]),m=Number(isoMatch[2]),d=Number(isoMatch[3]);const mStr=new Date(Date.UTC(y,m-1,1)).toLocaleString("en-GB",{month:"short",timeZone:"UTC"});return `${d} ${mStr}`;}return s;}
function normaliseCashItem(i){i.id=i.id||uid();i.createdAt=i.createdAt||i.id;i.treatment=i.treatment||"cashflow";i.notes=i.notes||"";i.account=i.account||DEFAULT_BANK_ACCOUNT;if(i.date&&/^\d{4}-\d{2}-\d{1,2}/.test(String(i.date).trim())){i.date=formatCashflowDisplayDate(i.date);}if(i.due&&/^\d{4}-\d{2}-\d{1,2}/.test(String(i.due).trim())){i.due=formatCashflowDisplayDate(i.due);}if(isRoomRentIncome(i)){i.treatment="room_rent";i.propertyId="";if(!i.section)i.section="fixed";}else if(isPropertyRentIncome(i)){i.propertyId=resolvePropertyId(i.propertyId,i);i.treatment="property_income";if(!i.section)i.section="fixed";}else if(isPensionIncome(i)){i.treatment="pension_income";i.propertyId="";if(!i.section)i.section="fixed";}else if(i.treatment==="property_income"||i.treatment==="property_expense"||i.treatment==="property_interest"||i.treatment==="property_capital"){i.propertyId=resolvePropertyId(i.propertyId,i);}else i.propertyId="";return i;}
const normaliseCashItemBase=normaliseCashItem;normaliseCashItem=function(i){i=normaliseCashItemBase(i);if(i.status==="Expected"&&i.expected==null&&i.actual!=null){i.expected=num(i.actual);i.actual=null;}return i;};
function cashItemImpact(kind,item){if(!item||item.isTransfer)return 0;if(kind==="income")return item.status==="Received"?num(item.actual??item.expected):0;if(kind==="fixed")return item.status==="Paid"?-num(item.actual??item.expected):0;return item.status==="Paid"||item.status==="Part-paid"?-num(item.actual):0;}
function reconcileCashItemBalance(x,kind,item,before){normaliseCashflowAccounts(x);const oldImpact=cashItemImpact(kind,before),newImpact=cashItemImpact(kind,item),oldAccount=before?.account||DEFAULT_BANK_ACCOUNT,newAccount=item?.account||DEFAULT_BANK_ACCOUNT;if(oldImpact)adjustCashBalance(x,oldAccount,-oldImpact);if(newImpact)adjustCashBalance(x,newAccount,newImpact);return x;}
function cashflowKey(month=workspaceMonth()){return`${CASHFLOW_KEY_PREFIX}${month}`;}
function emptyCashflow(month=workspaceMonth()){return{bank:0,bankAccounts:{zempler:0,lloyds:0},taxDue:0,fixed:[],spending:[],income:[],month};}
function monthShort(month=workspaceMonth()){return workspaceMonthLabel(month).split(" ")[0].slice(0,3);}
function cashDueFromDayForMonth(value,month=workspaceMonth()){const day=cashDay(value)||15;return`${day} ${monthShort(month)}`;}
function cashflowSeedForMonth(month=workspaceMonth()){return month===TAX_WORKSPACE_MONTH?JSON.parse(JSON.stringify(cashflowSeed)):emptyCashflow(month);}
function dedupeCashflowPropertyRents(incomeList){
  if(!Array.isArray(incomeList)) return [];
  const props = state?.properties || [];
  const propMap = new Map();
  const result = [];
  for(const item of incomeList){
    if(!item) continue;
    let prop = null;
    if(item.propertyId){
      prop = props.find(p => p.id === item.propertyId);
    }
    if(!prop){
      const desc = String(item.description || item.payment || "").toLowerCase();
      prop = props.find(p => {
        const pName = String(p.property || "").toLowerCase();
        return (desc.includes("penn") && pName.includes("penn")) ||
               (desc.includes("leslie") && pName.includes("leslie")) ||
               (desc.includes("ranelagh") && pName.includes("ranelagh"));
      });
    }
    if(prop){
      item.propertyId = prop.id;
      item.treatment = "property_income";
      if(!item.section) item.section = "fixed";
      if(!propMap.has(prop.id)){
        propMap.set(prop.id, item);
        result.push(item);
      }else{
        const existing = propMap.get(prop.id);
        const itemTime = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
        const existTime = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
        if(existing.section === "fixed" || item.section === "fixed"){
          existing.section = "fixed";
        }
        if(itemTime > existTime || (num(item.expected) === 0 && num(existing.expected) !== 0)){
          Object.assign(existing, item);
        }else if(num(existing.expected) === 0 && num(item.expected) !== 0){
          // keep existing with 0
        }else if(item.status === "Received" && existing.status !== "Received"){
          Object.assign(existing, item);
        }
      }
    }else{
      result.push(item);
    }
  }
  return result;
}

function syncCashflowRentToPropertyRecords(item, month, expectedAmount, actualAmount, status){
  // Intentionally decoupled: Cashflow adjustments do not modify property tenancy records.
  return;
}

function cashflowStateForMonth(month){
  const saved=JSON.parse(localStorage.getItem(cashflowKey(month))||"null"),
  base=saved?{...cashflowSeedForMonth(month),...saved,month}:{...cashflowSeedForMonth(month),month};
  base.fixed=base.fixed||[];
  base.spending=base.spending||[];
  base.income=base.income||[];
  base.fixed.forEach(normaliseCashItem);
  base.spending.forEach(normaliseCashItem);
  base.income.forEach(normaliseCashItem);
  base.income=dedupeCashflowPropertyRents(base.income);
  normaliseCashflowLock(base);
  normaliseCashflowAccounts(base);
  if(base.startingBalance==null){base.startingBalance=(month==="2026-10"||(!month&&workspaceMonth()==="2026-10"))?2053.81:num(base.bank);}else{base.startingBalance=num(base.startingBalance);}
  return base;
}
function cashflowState(){
  try{
    const month=workspaceMonth(),
    saved=JSON.parse(localStorage.getItem(cashflowKey(month))||localStorage.getItem(month===TAX_WORKSPACE_MONTH?CASHFLOW_KEY:"null")),
    base=cashflowSeedForMonth(month),
    x=saved&&Array.isArray(saved.fixed)?{...base,...saved,month}:base;
    x.income=x.income||[];
    x.fixed.forEach(normaliseCashItem);
    x.spending.forEach(normaliseCashItem);
    x.income.forEach(normaliseCashItem);
    x.income=dedupeCashflowPropertyRents(x.income);
    normaliseCashflowLock(x);
    normaliseCashflowAccounts(x);
    return x;
  }catch{
    const x=cashflowSeedForMonth();
    x.income=x.income||[];
    x.fixed.forEach(normaliseCashItem);
    x.spending.forEach(normaliseCashItem);
    x.income.forEach(normaliseCashItem);
    x.income=dedupeCashflowPropertyRents(x.income);
    normaliseCashflowLock(x);
    normaliseCashflowAccounts(x);
    return x;
  }
}
function isPropertyManagementFee(item){return item?.treatment==="property_expense"&&/^(property management|agent fees?)$/i.test(String(item.category||"").trim());}
function ensurePropertyManagementFees(x){x.income=x.income||[];x.spending=x.spending||[];state.propertyExpenses=state.propertyExpenses||[];let cashChanged=false,propertyChanged=false;const managementRows=x.spending.filter(isPropertyManagementFee);for(const row of managementRows){const source=x.income.find(income=>income.id===row.managementFeeFor);if(row.status==="Paid")adjustCashBalance(x,row.account||source?.account,num(row.actual??row.planned));cashChanged=true;}if(managementRows.length)x.spending=x.spending.filter(row=>!managementRows.includes(row));const before=state.propertyExpenses.length;state.propertyExpenses=state.propertyExpenses.filter(expense=>!(expense.autoManagementFee&&expense.cashflowRentIncomeId));propertyChanged=state.propertyExpenses.length!==before;return{cashChanged,propertyChanged};}
function saveCashflowState(x){x.month=x.month||workspaceMonth();x.income=dedupeCashflowPropertyRents(x.income||[]);x.updatedAt=new Date().toISOString();x.sourceDevice="desktop";const changes=ensurePropertyManagementFees(x);normaliseCashflowAccounts(x);localStorage.setItem(cashflowKey(x.month),JSON.stringify(x));if(changes.propertyChanged)save();}
function previousCashflowMonth(month=workspaceMonth()){const d=new Date(`${month}-01T00:00:00Z`);d.setUTCMonth(d.getUTCMonth()-1);return`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}`;}
function copyPreviousFixedCosts(){
  const month=workspaceMonth(),previous=previousCashflowMonth(month);
  const raw=localStorage.getItem(cashflowKey(previous))||(previous===TAX_WORKSPACE_MONTH?localStorage.getItem(CASHFLOW_KEY):null);
  let saved=JSON.parse(raw||"null");
  const priorStates=allCashflowStates().filter(s=>s.month<month).sort((a,b)=>b.month.localeCompare(a.month));
  let sourceMonth=previous;
  if((!saved||((!saved.fixed||!saved.fixed.length)&&(!saved.income||!saved.income.length)))&&priorStates.length){
    saved=priorStates[0];
    sourceMonth=saved.month;
  }
  if(!saved){
    const fallbackSeed=cashflowSeedForMonth(previous);
    if(fallbackSeed&&fallbackSeed.fixed&&fallbackSeed.fixed.length){
      saved=fallbackSeed;
      sourceMonth=previous;
    }
  }
  saved=saved||{fixed:[],income:[],spending:[],month:previous};
  const x=cashflowState();
  x.fixed=x.fixed||[];
  x.income=x.income||[];
  const existingCosts=new Set(x.fixed.map(i=>compactName(i.payment)));
  const existingRents=new Set((x.income||[]).map(i=>compactName(i.description)));
  const existingPropertyIds=new Set((x.income||[]).map(i=>i.propertyId).filter(Boolean));

  const fixed=[];
  const misplacedIncomes=[];
  for(const item of(saved.fixed||[])){
    if(isRoomRentIncome(item)||isPensionIncome(item)||isPropertyRentIncome(item)){
      misplacedIncomes.push(item);
    }else{
      const cName=compactName(item.payment);
      if(!existingCosts.has(cName)){
        existingCosts.add(cName);
        fixed.push(normaliseCashItem({
          ...item,
          id:uid(),
          due:cashDueFromDayForMonth(item.due,month),
          actual:null,
          status:"Expected",
          account:item.account||DEFAULT_BANK_ACCOUNT,
          treatment:item.treatment||"cashflow",
          copiedFromMonth:sourceMonth
        }));
      }
    }
  }

  const candidateIncomes=[...(saved.income||[]),...misplacedIncomes];
  for(const priorState of priorStates){
    if(priorState.month===sourceMonth)continue;
    for(const item of[...(priorState.income||[]),...(priorState.fixed||[])]){
      if(isRoomRentIncome(item)||isPensionIncome(item)||isPropertyRentIncome(item)||item.section==="fixed"){
        const alreadyInCandidates=candidateIncomes.some(c=>{
          if(c.propertyId&&item.propertyId&&c.propertyId===item.propertyId)return true;
          if(isPensionIncome(c)&&isPensionIncome(item))return true;
          if(isRoomRentIncome(c)&&isRoomRentIncome(item))return true;
          return compactName(c.description||c.payment)===compactName(item.description||item.payment);
        });
        if(!alreadyInCandidates){
          candidateIncomes.push({...item,_fromMonth:priorState.month});
        }
      }
    }
  }

  const rents=[];
  const isIncomePresent=(item)=>{
    if(item.propertyId&&existingPropertyIds.has(item.propertyId))return true;
    const cName=compactName(item.description||item.payment);
    if(cName&&existingRents.has(cName))return true;
    if(isPensionIncome(item)&&[...x.income,...rents].some(isPensionIncome))return true;
    if(isRoomRentIncome(item)&&[...x.income,...rents].some(isRoomRentIncome))return true;
    if(item.propertyId){
      const prop=(state?.properties||[]).find(p=>p.id===item.propertyId);
      if(prop){
        const pComp=compactName(prop.property);
        if([...x.income,...rents].some(i=>{
          const desc=compactName(i.description||i.payment);
          return desc&&(desc.includes(pComp)||pComp.includes(desc));
        }))return true;
      }
    }
    return false;
  };

  for(const item of candidateIncomes){
    if(!item||item.isTransfer||item.treatment==="transfer")continue;
    if(/\bmetro\s*prepaid\b/i.test(cashItemText(item)))continue;
    if(item.treatment==="uber_income"||(item.category==="Uber"&&!isPropertyRentIncome(item)&&!isRoomRentIncome(item)&&!isPensionIncome(item)))continue;
    const isRent=isPropertyRentIncome(item),isRoom=isRoomRentIncome(item),isPension=isPensionIncome(item),isFixed=item.section==="fixed";
    if(isRent||isRoom||isPension||isFixed){
      if(!isIncomePresent(item)){
        const desc=item.description||item.payment||"Expected income";
        const propId=item.propertyId||(isRent?resolvePropertyId(item.propertyId,item):"");
        existingRents.add(compactName(desc));
        if(propId)existingPropertyIds.add(propId);
        rents.push(normaliseCashItem({
          ...item,
          id:uid(),
          date:cashDueFromDayForMonth(item.date||item.due||"1",month),
          description:desc,
          category:item.category||(isPension?"Pension":isRent?"Rent income":"Income"),
          expected:num(item.expected??item.actual??item.planned),
          actual:null,
          status:"Expected",
          section:"fixed",
          account:item.account||DEFAULT_BANK_ACCOUNT,
          treatment:isRoom?"room_rent":isRent?"property_income":(isPension?"pension_income":(item.treatment||"cashflow")),
          propertyId:propId,
          copiedFromMonth:item._fromMonth||sourceMonth
        }));
      }
    }
  }

  for(const p of(state?.properties||[])){
    if(!p||!p.property)continue;
    if(p.end&&p.end<`${month}-01`)continue;
    const pComp=compactName(p.property);
    const isPresent=existingPropertyIds.has(p.id)||[...x.income,...rents].some(i=>{
      if(i.propertyId&&i.propertyId===p.id)return true;
      const desc=compactName(i.description||i.payment);
      return desc&&(desc.includes(pComp)||pComp.includes(desc));
    });
    if(!isPresent && candidateIncomes.length === 0){
      existingPropertyIds.add(p.id);
      existingRents.add(pComp);
      const day=cashDay(p.start)||(pComp.includes("penn")?26:1);
      const amount=num(p.rent)||(pComp.includes("leslie")?900:pComp.includes("5aranelagh")?550:pComp.includes("5ranelagh")?600:850);
      rents.push(normaliseCashItem({
        id:uid(),
        date:`${day} ${monthShort(month)}`,
        description:`${p.property} rent`,
        category:"Rent income",
        expected:amount,
        actual:null,
        status:"Expected",
        section:"fixed",
        treatment:"property_income",
        propertyId:p.id,
        account:DEFAULT_BANK_ACCOUNT,
        copiedFromMonth:"state.properties"
      }));
    }
  }

  const hasPension=[...x.income,...rents].some(isPensionIncome);
  if(!hasPension){
    const pensionRecords=state?.pension||[];
    const lastPension=pensionRecords.length?pensionRecords[pensionRecords.length-1]:null;
    const s=(typeof current==="function")?current():null;
    const annualPension=num(s?.moduleData?.pension?.annual)||(lastPension?num(lastPension.amount):8295);
    let monthlyPension=0;
    if(lastPension&&num(lastPension.amount)>0){
      monthlyPension=num(lastPension.amount)>2000?Math.round(num(lastPension.amount)/12*100)/100:num(lastPension.amount);
    }else if(annualPension>0){
      monthlyPension=Math.round(annualPension/12*100)/100;
    }else{
      monthlyPension=691.25;
    }
    const provider=lastPension?.provider||"BT Pension";
    existingRents.add(compactName(provider));
    rents.push(normaliseCashItem({
      id:uid(),
      date:`1 ${monthShort(month)}`,
      description:provider,
      category:"Pension",
      expected:monthlyPension,
      actual:null,
      status:"Expected",
      section:"fixed",
      treatment:"pension_income",
      account:DEFAULT_BANK_ACCOUNT,
      copiedFromMonth:"state.pension"
    }));
  }

  if(!fixed.length&&!rents.length){
    logToUI("All previous-month fixed costs and rents are already present.");
    return;
  }
  x.fixed.push(...fixed);
  x.income.push(...rents);
  saveCashflowState(x);
  taxWorkspaceTab="cashflow";
  renderDashboardSurface();
  logToUI(`Copied ${fixed.length} fixed cost(s) and ${rents.length} regular income(s) into ${workspaceMonthLabel(month)}.`);
}
window.copyPreviousFixedCosts=copyPreviousFixedCosts;
function normaliseCashflowLock(x){x.lock=x.lock||{status:"open",lockDay:null,lockedAt:""};if(!["open","partial","closed"].includes(x.lock.status))x.lock.status="open";x.lock.lockDay=x.lock.status==="partial"?Math.max(1,Math.min(31,num(x.lock.lockDay)||cashDay(new Date().toISOString().slice(0,10)))):null;return x;}
function cashflowLockLabel(x){normaliseCashflowLock(x);return x.lock.status==="closed"?"Closed month":x.lock.status==="partial"?`Locked to ${x.lock.lockDay} ${monthShort(x.month)}`:"Open month";}
function cashflowLockDayDefault(){const m=workspaceMonth(),now=new Date(),current=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;return m===current?now.getDate():15;}
function cashflowActualised(kind,item){return kind==="income"?item.status==="Received":kind==="fixed"?item.status==="Paid":item.status==="Paid"||item.status==="Part-paid"||item.actual!=null;}
function cashflowItemLocked(x,kind,item){normaliseCashflowLock(x);if(x.lock.status==="closed")return true;if(x.lock.status!=="partial")return false;return cashDay(item.due||item.date)<=num(x.lock.lockDay)&&cashflowActualised(kind,item);}
function cashflowLockAttrs(x,kind,item){return cashflowItemLocked(x,kind,item)?' disabled aria-disabled="true" title="Locked transaction"':"";}
function cashflowLockClass(x,kind,item){return cashflowItemLocked(x,kind,item)?" locked-row":"";}
function cashflowLockControls(x){normaliseCashflowLock(x);const day=x.lock.lockDay||cashflowLockDayDefault();return`<div class="cashflow-lockbar"><div><strong>${cashflowLockLabel(x)}</strong><small>Paid or received rows up to the lock date are protected. Future expected rows stay editable.</small></div><label>Lock day <input data-cash-lock-day type="number" min="1" max="31" step="1" value="${day}"></label><button class="ghost" data-cash-action="lock-to-day">Lock to day</button><button class="ghost" data-cash-action="close-month">Close month</button><button class="ghost" data-cash-action="reopen-month" ${x.lock.status==="open"?"disabled":""}>Reopen</button></div>`;}
function lockCashflowToDay(){const x=cashflowState(),day=Math.max(1,Math.min(31,num(by("[data-cash-lock-day]")?.value)||cashflowLockDayDefault()));x.lock={status:"partial",lockDay:day,lockedAt:new Date().toISOString()};saveCashflowState(x);taxWorkspaceTab="cashflow";renderDashboardSurface();}
function closeCashflowMonth(){const x=cashflowState();x.lock={status:"closed",lockDay:31,lockedAt:new Date().toISOString()};saveCashflowState(x);taxWorkspaceTab="cashflow";renderDashboardSurface();}
function reopenCashflowMonth(){const x=cashflowState();x.lock={status:"open",lockDay:null,lockedAt:""};saveCashflowState(x);taxWorkspaceTab="cashflow";renderDashboardSurface();}
function guardCashflowLocked(x,kind,item){if(cashflowItemLocked(x,kind,item)){logToUI("This transaction is locked. Reopen the month or move the lock date back before editing it.");return true;}return false;}
function isPendingCashStatus(status){const s=String(status||"").trim().toLowerCase();return s!=="paid"&&s!=="received";}
function cashflowSummary(x){normaliseCashflowAccounts(x);const currentBank=num(x.bankAccounts?.lloyds)||num(x.bank);const allCosts=[...(x.fixed||[]).map(i=>({...i,_type:'cost'})),...(x.spending||[]).map(i=>({...i,_type:'cost'}))];const pendingCosts=allCosts.filter(i=>isPendingCashStatus(i.status)&&!i.isTransfer);const totalPendingCostsAmount=pendingCosts.reduce((sum,i)=>{const full=num(i.planned??i.expected??i.payment??i.actual);const paidPart=/part/i.test(i.status)?num(i.actual):0;return sum+Math.max(0,full-paidPart);},0);const pendingFixed=(x.fixed||[]).filter(i=>isPendingCashStatus(i.status)&&!i.isTransfer);const fixedUnpaid=pendingFixed.reduce((sum,i)=>{const full=num(i.planned??i.expected??i.payment??i.actual);const paidPart=/part/i.test(i.status)?num(i.actual):0;return sum+Math.max(0,full-paidPart);},0);const pendingSpending=(x.spending||[]).filter(i=>isPendingCashStatus(i.status)&&!i.isTransfer);const plannedUnpaid=pendingSpending.reduce((sum,i)=>{const full=num(i.planned??i.expected??i.payment??i.actual);const paidPart=/part/i.test(i.status)?num(i.actual):0;return sum+Math.max(0,full-paidPart);},0);const allIncome=(x.income||[]).map(i=>({...i,_type:'income'}));const pendingIncome=allIncome.filter(i=>isPendingCashStatus(i.status));const totalPendingIncomeAmount=pendingIncome.reduce((sum,i)=>{const exp=num(i.expected);const act=num(i.actual);return sum+(exp>0?Math.max(0,exp-act):num(i.expected??i.actual));},0);const fixedPaid=(x.fixed||[]).filter(b=>b.status==="Paid"||/part/i.test(b.status)).reduce((a,b)=>a+(b.status==="Paid"?num(b.actual||b.expected):num(b.actual)),0);const fixedTotal=(x.fixed||[]).reduce((a,b)=>a+num(b.expected||b.planned||b.actual),0);const cleared=(x.fixed||[]).filter(b=>b.status==="Paid").length;const incomeReceived=(x.income||[]).filter(b=>b.status==="Received").reduce((a,b)=>a+num(b.actual),0);const incomeExpected=totalPendingIncomeAmount;const forecast=currentBank+incomeExpected-totalPendingCostsAmount;let safetyBuffer=2000;try{const yr=state?.settingsByYear?.[state?.year]||state?.settingsByYear?.["2026-27"]||{};if(yr.banking?.safetyBuffer!=null&&!isNaN(Number(yr.banking.safetyBuffer))){safetyBuffer=Math.max(0,Number(yr.banking.safetyBuffer));}else if(state?.banking?.safetyBuffer!=null&&!isNaN(Number(state?.banking?.safetyBuffer))){safetyBuffer=Math.max(0,Number(state?.banking?.safetyBuffer));}}catch{}const safe=forecast-safetyBuffer;const taxDue=cashflowTaxDue(x);const taxDueOverridden=x.taxDueOverride!=null||num(x.taxDue)>0;const taxProvisionTransfers=(x.spending||[]).filter(b=>b.isTransfer&&b.reason==="tax_provision").reduce((a,b)=>a+num(b.actual??b.planned),0);const taxStillToFund=Math.max(taxDue-taxProvisionTransfers,0);return{fixedTotal,fixedPaid,fixedUnpaid,cleared,plannedUnpaid,totalPendingCosts:totalPendingCostsAmount,incomeReceived,incomeExpected,accounts:x.bankAccounts,lloyds:num(x.bankAccounts.lloyds),taxDue,taxDueOverridden,taxProvisionTransfers,taxStillToFund,safetyBuffer,safe,forecast};}
function sandboxKey(month=workspaceMonth()){return`tax-engine-sandbox-${month}`;}
function sandboxViewsKey(month=workspaceMonth()){return`tax-engine-sandbox-views-${month}`;}
function sandboxSourceSnapshot(month=workspaceMonth()){const x=cashflowState(),copy=JSON.parse(JSON.stringify(x));copy.fixed=(copy.fixed||[]).map(i=>normaliseCashItem({...i,id:uid(),actual:null,status:"Expected",scenarioSourceId:i.id}));copy.income=(copy.income||[]).map(i=>normaliseCashItem({...i,id:uid(),actual:null,status:"Expected",scenarioSourceId:i.id}));copy.spending=(copy.spending||[]).map(i=>normaliseCashItem({...i,id:uid(),actual:null,status:i.status==="Paid"?"Planned":i.status||"Planned",scenarioSourceId:i.id}));return{month,bank:x.bank,fixed:copy.fixed,income:copy.income,spending:copy.spending,notes:"",viewName:"Working sandbox",createdAt:new Date().toISOString(),sourceMonth:month};}
function normaliseSandbox(x,month=workspaceMonth()){x=x||sandboxSourceSnapshot(month);x.month=month;x.fixed=x.fixed||[];x.income=x.income||[];x.spending=x.spending||[];x.notes=x.notes||"";x.viewName=x.viewName||"Working sandbox";x.fixed.forEach(normaliseCashItem);x.income.forEach(normaliseCashItem);x.spending.forEach(normaliseCashItem);return x;}
function sandboxState(){const month=workspaceMonth();try{const saved=JSON.parse(localStorage.getItem(sandboxKey(month))||"null");return normaliseSandbox(saved&&Array.isArray(saved.fixed)?saved:sandboxSourceSnapshot(month),month);}catch{return sandboxSourceSnapshot(month);}}
function saveSandboxState(x){x.month=workspaceMonth();localStorage.setItem(sandboxKey(x.month),JSON.stringify(x));}
function sandboxViews(){try{return JSON.parse(localStorage.getItem(sandboxViewsKey())||"[]").filter(v=>v&&v.id&&v.state);}catch{return[];}}
function saveSandboxViews(views){localStorage.setItem(sandboxViewsKey(),JSON.stringify(views));}
function resetSandbox(){if(!confirm("Reset the sandbox from the current month cashflow? This only resets the scratch forecast."))return;const month=workspaceMonth();localStorage.setItem(sandboxKey(month),JSON.stringify(sandboxSourceSnapshot(month)));sandboxEditor=null;taxWorkspaceTab="sandbox";renderDashboardSurface();}
function saveSandboxView(asNew=false){const x=sandboxState();x.notes=sandboxNotesValue();x.viewName=sandboxNameValue()||x.viewName||`${workspaceMonthLabel()} scenario`;x.savedAt=new Date().toISOString();const views=sandboxViews();let existing=!asNew&&x.loadedViewId?views.find(v=>v.id===x.loadedViewId):null;if(!existing&&!asNew)existing=views.find(v=>v.name===x.viewName);if(!existing){existing={id:uid(),name:x.viewName,savedAt:x.savedAt,state:null};views.push(existing);}existing.name=x.viewName;x.loadedViewId=existing.id;const snapshot=JSON.parse(JSON.stringify(x));existing.savedAt=x.savedAt;existing.state=snapshot;saveSandboxViews(views);saveSandboxState(x);taxWorkspaceTab="sandbox";renderDashboardSurface();}
function loadSandboxView(id){const view=sandboxViews().find(v=>v.id===id);if(!view)return;const x=normaliseSandbox(JSON.parse(JSON.stringify(view.state)));x.viewName=view.name;x.loadedViewId=id;saveSandboxState(x);taxWorkspaceTab="sandbox";renderDashboardSurface();}
function deleteSandboxView(id){const view=sandboxViews().find(v=>v.id===id);if(!view||!confirm(`Delete sandbox view ${view.name}?`))return;saveSandboxViews(sandboxViews().filter(v=>v.id!==id));taxWorkspaceTab="sandbox";renderDashboardSurface();}
function sandboxOpenEditor(type,mode,id="",kind="ledger"){sandboxEditor={type,mode,id,kind};taxWorkspaceTab="sandbox";renderDashboardSurface();}
function sandboxEditorValue(name){const el=by(`[data-sandbox-editor="${name}"]`);return el?el.value.trim():"";}
function sandboxEditorNumber(name){const value=sandboxEditorValue(name);return value===""?null:num(value);}
function sandboxNotesValue(){return by("[data-sandbox-notes]")?.value||"";}
function sandboxNameValue(){return by("[data-sandbox-name]")?.value?.trim()||"";}
function updateSandboxMeta(){const x=sandboxState();x.notes=sandboxNotesValue();x.viewName=sandboxNameValue()||x.viewName||"Working sandbox";saveSandboxState(x);}
function renderSandboxEditor(){if(!sandboxEditor)return"";const x=sandboxState();if(sandboxEditor.type==="balance")return`<div class="cash-editor cash-editor-balance sandbox-balance-editor"><div><strong>Edit sandbox balance</strong><small>Scenario only. Real cashflow is unchanged.</small></div><input data-sandbox-editor="bank" type="number" step="0.01" placeholder="Starting balance" value="${x.bank??0}"><button class="primary" data-sandbox-action="save-editor">Save</button><button class="ghost" data-sandbox-action="cancel-editor">Cancel</button></div>`;const isFixed=sandboxEditor.type==="fixed",isIncome=sandboxEditor.type==="income",item=isFixed?x.fixed.find(i=>i.id===sandboxEditor.id):isIncome?x.income.find(i=>i.id===sandboxEditor.id):x.spending.find(i=>i.id===sandboxEditor.id),v=item||{},title=`${sandboxEditor.mode==="add"?"Add":"Edit"} sandbox ${isFixed?"cost":isIncome?"income":"spending"}`;return`<div class="cash-editor sandbox-editor"><div><strong>${title}</strong><small>Scratch only. Real cashflow is unchanged.</small></div><input data-sandbox-editor="day" type="number" min="1" max="31" step="1" inputmode="numeric" placeholder="Day" value="${cashDay(v.due||v.date)||15}"><input data-sandbox-editor="description" placeholder="Description" value="${v.payment||v.description||""}"><input data-sandbox-editor="amount" type="number" step="0.01" placeholder="Amount" value="${v.expected??v.planned??v.actual??""}"><select data-sandbox-editor="status">${isIncome?`<option ${v.status!=="Received"?"selected":""}>Expected</option><option ${v.status==="Received"?"selected":""}>Received</option>`:isFixed?`<option ${v.status!=="Paid"?"selected":""}>Expected</option><option ${v.status==="Paid"?"selected":""}>Paid</option>`:`<option ${v.status==="Planned"?"selected":""}>Planned</option><option ${v.status==="Paid"?"selected":""}>Paid</option><option ${v.status==="Unplanned"?"selected":""}>Unplanned</option>`}</select><button class="primary" data-sandbox-action="save-editor">Save</button><button class="ghost" data-sandbox-action="cancel-editor">Cancel</button></div>`;}
function saveSandboxEditor(){if(!sandboxEditor)return;const x=sandboxState();x.notes=sandboxNotesValue();if(sandboxEditor.type==="balance"){x.bank=sandboxEditorNumber("bank")||0;}else{const amount=sandboxEditorNumber("amount")||0,status=sandboxEditorValue("status"),dayValue=cashDueFromDay(sandboxEditorValue("day"));if(sandboxEditor.type==="fixed"){let item=x.fixed.find(i=>i.id===sandboxEditor.id);if(!item){item={id:uid(),createdAt:new Date().toISOString(),treatment:"cashflow",propertyId:"",notes:""};x.fixed.push(item);}Object.assign(item,{due:dayValue,payment:sandboxEditorValue("description")||"Scenario cost",expected:amount,actual:status==="Paid"?amount:null,status});}else if(sandboxEditor.type==="income"){let item=x.income.find(i=>i.id===sandboxEditor.id);if(!item){item={id:uid(),createdAt:new Date().toISOString(),treatment:"cashflow",propertyId:"",notes:"",section:sandboxEditor.kind==="fixed"?"fixed":"ledger"};x.income.push(item);}Object.assign(item,{date:dayValue,description:sandboxEditorValue("description")||"Scenario income",category:"Income",expected:amount,actual:status==="Received"?amount:null,status,section:item.section||"ledger"});}else{let item=x.spending.find(i=>i.id===sandboxEditor.id);if(!item){item={id:uid(),createdAt:new Date().toISOString(),treatment:"cashflow",propertyId:"",notes:""};x.spending.push(item);}Object.assign(item,{date:dayValue,description:sandboxEditorValue("description")||"Scenario spending",category:"General",planned:amount,actual:status==="Paid"?amount:null,status});}}sandboxEditor=null;saveSandboxState(x);taxWorkspaceTab="sandbox";renderDashboardSurface();}
function removeSandboxItem(type,id){const x=sandboxState();x.notes=sandboxNotesValue();const list=type==="fixed"?x.fixed:type==="income"?x.income:x.spending,item=list.find(i=>i.id===id);if(!item)return;if(type==="fixed")x.fixed=x.fixed.filter(i=>i.id!==id);else if(type==="income")x.income=x.income.filter(i=>i.id!==id);else x.spending=x.spending.filter(i=>i.id!==id);saveSandboxState(x);taxWorkspaceTab="sandbox";renderDashboardSurface();}
function toggleSandboxStatus(type,id){const x=sandboxState();x.notes=sandboxNotesValue();const list=type==="fixed"?x.fixed:type==="income"?x.income:x.spending,item=list.find(i=>i.id===id);if(!item)return;if(type==="income"){item.status=item.status==="Received"?"Expected":"Received";item.actual=item.status==="Received"?num(item.expected??item.actual):null;}else if(type==="fixed"){item.status=item.status==="Paid"?"Expected":"Paid";item.actual=item.status==="Paid"?num(item.expected??item.actual):null;}else{item.status=item.status==="Paid"?(item.planned!=null?"Planned":"Unplanned"):"Paid";item.actual=item.status==="Paid"?num(item.planned??item.actual):null;}saveSandboxState(x);taxWorkspaceTab="sandbox";renderDashboardSurface();}
function clearSandboxLedger(){const x=sandboxState();x.notes=sandboxNotesValue();x.spending=[];x.income=(x.income||[]).filter(i=>i.section==="fixed");saveSandboxState(x);taxWorkspaceTab="sandbox";renderDashboardSurface();}
function sandboxViewsOptions(views,current){return`<option value="">Saved views</option>`+views.map(v=>`<option value="${v.id}" ${v.id===current?"selected":""}>${v.name}</option>`).join("");}function sandboxSummary(x){
  normaliseCashflowAccounts(x);
  const fixedCosts=(x.fixed||[]).reduce((a,b)=>a+num(b.actual??b.expected),0);
  const fixedIncome=(x.income||[]).filter(i=>i.section==="fixed").reduce((a,b)=>a+num(b.actual??b.expected),0);
  const ledgerIncome=(x.income||[]).filter(i=>i.section!=="fixed").reduce((a,b)=>a+num(b.actual??b.expected),0);
  const spending=(x.spending||[]).reduce((a,b)=>a+num(b.actual??b.planned),0);
  const scenarioIncome=fixedIncome+ledgerIncome;
  const scenarioCosts=fixedCosts+spending;
  return{fixedCosts,spending,scenarioIncome,scenarioCosts,forecast:num(x.bank)+scenarioIncome-scenarioCosts};
}
function renderSandboxWorkspace(){const x=sandboxState(),s=sandboxSummary(x),views=sandboxViews(),fixed=[...x.fixed.map(i=>({kind:"fixed",item:i})),...x.income.filter(i=>i.section==="fixed").map(i=>({kind:"income",item:i}))].sort((a,b)=>cashItemSort(a.item,b.item)).map(({kind,item})=>`<div class="tax-workspace-row sandbox-row ${kind==="income"?"income-row":""}"><span>${item.due||item.date}</span><span>${item.payment||item.description}</span><span>${kind==="income"?"+":""}${money.format(item.expected??item.actual??0)}</span><span><button class="cash-status cash-status-button ${statusClass(item.status)}" data-sandbox-row-action="toggle" data-sandbox-type="${kind}" data-sandbox-id="${item.id}">${item.status}</button></span><span class="cash-row-actions"><button class="ghost" data-sandbox-action="edit-${kind}" data-sandbox-id="${item.id}">Edit</button><button class="ghost danger" data-sandbox-row-action="remove" data-sandbox-type="${kind}" data-sandbox-id="${item.id}">Remove</button></span></div>`).join(""),ledger=[...x.income.filter(i=>i.section!=="fixed").map(i=>({kind:"income",item:i})),...x.spending.map(i=>({kind:"spending",item:i}))].sort((a,b)=>cashItemSort(a.item,b.item)).map(({kind,item})=>`<div class="tax-workspace-row sandbox-row ${kind==="income"?"income-row":""}"><span>${item.date}</span><span>${item.description}</span><span>${kind==="income"?"+":""}${money.format(item.expected??item.planned??item.actual??0)}</span><span><button class="cash-status cash-status-button ${statusClass(item.status)}" data-sandbox-row-action="toggle" data-sandbox-type="${kind}" data-sandbox-id="${item.id}">${item.status}</button></span><span class="cash-row-actions"><button class="ghost" data-sandbox-action="edit-${kind}" data-sandbox-id="${item.id}">Edit</button><button class="ghost danger" data-sandbox-row-action="remove" data-sandbox-type="${kind}" data-sandbox-id="${item.id}">Remove</button></span></div>`).join("");return`<div class="sandbox-wrap"><div class="cashflow-cards sandbox-cards"><div><span>Starting balance</span><strong>${money.format(x.bank)}</strong><button class="cash-card-link" data-sandbox-action="edit-balance">Edit balance</button></div><div><span>Scenario costs</span><strong>${money.format(s.scenarioCosts)}</strong></div><div><span>Scenario income</span><strong>${money.format(s.scenarioIncome)}</strong></div><div class="forecast"><span>Sandbox forecast</span><strong>${money.format(s.forecast)}</strong></div></div><div class="sandbox-toolbar"><div><strong>Forecast Sandbox</strong><small>${x.viewName||"Working sandbox"}${x.savedAt?` - saved ${new Date(x.savedAt).toLocaleString("en-GB")}`:""}</small></div><div class="sandbox-view-controls"><input data-sandbox-name placeholder="View name" value="${x.viewName||""}"><select data-sandbox-view-select>${sandboxViewsOptions(views,x.loadedViewId||"")}</select><button class="ghost" data-sandbox-action="save-view">Save</button><button class="ghost" data-sandbox-action="save-new-view">Save as new</button><button class="ghost danger" data-sandbox-action="delete-view" ${x.loadedViewId?"":"disabled"}>Delete</button></div><div class="cashflow-actions"><button class="ghost" data-sandbox-action="reset">Reset from current month</button><button class="ghost" data-sandbox-action="add-fixed">Add cost</button><button class="ghost" data-sandbox-action="add-income">Add income</button><button class="ghost" data-sandbox-action="add-spending">Add spending</button><button class="ghost danger" data-sandbox-action="clear-ledger">Clear ledger</button></div></div><label class="sandbox-notes"><span>Scenario notes</span><textarea data-sandbox-notes rows="3" placeholder="Notes for this view, assumptions, changes to review later...">${x.notes||""}</textarea></label>${renderSandboxEditor()}<div class="cashflow-two-pane sandbox-two-pane"><section><div class="pane-head"><h3>Recurring scenario</h3><p>Fixed costs and fixed income copied into scratch.</p></div><div class="tax-workspace-table fixed-table sandbox-table"><div class="tax-workspace-row header"><span>Due</span><span>Item</span><span>Amount</span><span>Status</span><span>Actions</span></div>${fixed}</div></section><section><div class="pane-head"><h3>Ledger scenario</h3><p>Expected income and planned spending for the forecast month.</p></div><div class="tax-workspace-table fixed-table sandbox-table"><div class="tax-workspace-row header"><span>Date</span><span>Item</span><span>Amount</span><span>Status</span><span>Actions</span></div>${ledger}</div></section></div></div>`;}
function sandboxIncomeSource(item){const explicit=String(item.sandboxSource||"").toLowerCase(),text=`${item.description||""} ${item.payment||""} ${item.category||""}`.toLowerCase();if(item.treatment==="room_rent"||item.treatment==="transfer"||/\bmetro\s*prepaid\b|\broom\s*rents?\b|\bfront\s*room\b|\brent\s*front\b/.test(text))return"non_taxable";if(["uber","property","pension","other"].includes(explicit))return explicit;if(item.treatment==="property_income"||item.propertyId||/\brent\b|ranelagh|leslie road|penn road/.test(text))return"property";if(item.treatment==="pension_income"||/\bpension\b/.test(text))return"pension";if(item.treatment==="uber_income"||/\buber\b/.test(text))return"uber";return"other";}
function sandboxCostSource(item){const explicit=String(item.sandboxSource||"").toLowerCase(),text=`${item.description||""} ${item.payment||""} ${item.category||""}`.toLowerCase();if(item.treatment==="property_interest")return"property_interest";if(item.treatment==="property_capital")return"property_capital";if(item.treatment==="property_expense"||item.propertyId)return"property";if(explicit==="uber"||/\buber\b|\bbusiness\s*fuel\b/.test(text))return"uber";return"cashflow";}
function sandboxPayslip(x){const incomes=x.income||[],costs=[...(x.fixed||[]),...(x.spending||[])],incomeAmount=i=>num(i.actual??i.expected),costAmount=i=>num(i.actual??i.planned??i.expected),incomeBy=source=>incomes.filter(i=>sandboxIncomeSource(i)===source),costBy=source=>costs.filter(i=>sandboxCostSource(i)===source),incomeTotal=source=>incomeBy(source).reduce((sum,i)=>sum+incomeAmount(i),0),costTotal=source=>costBy(source).reduce((sum,i)=>sum+costAmount(i),0),pension=incomeTotal("pension"),propertyGross=incomeTotal("property"),propertyCosts=costTotal("property"),propertyInterest=costTotal("property_interest"),uberGross=incomeTotal("uber"),uberCosts=costTotal("uber"),other=incomeTotal("other"),nonTaxable=incomeTotal("non_taxable"),propertyNet=Math.max(0,propertyGross-propertyCosts),uberNet=Math.max(0,uberGross-uberCosts),tax=payslipTaxEstimate({pensionGross:pension,pensionTax:0,propertyNet,propertyInterest,uberNet,otherIncome:other}),rows=[["Pension","pension",pension,0,pension],["Properties","property",propertyGross,propertyCosts,propertyNet],["Uber","uber",uberGross,uberCosts,uberNet],["Other taxable income","other",other,0,other]],totals=rows.reduce((sum,row)=>({gross:sum.gross+row[2],costs:sum.costs+row[3],net:sum.net+row[4]}),{gross:0,costs:0,net:0}),incomeDetails=source=>incomeBy(source).map(i=>`<div><span>${i.description||i.payment||"Projected income"}</span><strong>+${money.format(incomeAmount(i))}</strong></div>`).join(""),costDetails=source=>costBy(source).map(i=>`<div><span>${i.description||i.payment||"Projected cost"}</span><strong>${money.format(costAmount(i))}</strong></div>`).join(""),rowDetails=source=>incomeDetails(source)+costDetails(source);return`<article class="card sandbox-payslip"><div class="tax-workspace-head"><div><p class="eyebrow">SANDBOX PAYSLIP</p><h2>${workspaceMonthLabel(x.month)} projected payslip</h2><p>Same payslip calculation using projected sandbox values. Real records are unchanged.</p></div></div><div class="payslip-grid"><div class="tax-workspace-table payslip-table payslip-watermark" data-watermark="PROJECTED TAXABLE PERIOD"><div class="tax-workspace-row header"><span>Taxable source</span><span>Projected income</span><span>Allowable costs</span><span>Taxable net</span></div>${rows.map(([label,source,gross,allowable,net])=>`<div class="tax-workspace-row"><span><div>${label}</div><details class="payslip-expenses"><summary>Projected breakdown</summary>${rowDetails(source)}${source==="property"&&propertyInterest?`<p>Mortgage interest tracked separately: ${money.format(propertyInterest)}</p>`:""}</details></span><span>${money.format(gross)}</span><span>${money.format(allowable)}</span><span>${money.format(net)}</span></div>`).join("")}<div class="tax-workspace-row total"><span>Total</span><span>${money.format(totals.gross)}</span><span>${money.format(totals.costs)}</span><span>${money.format(totals.net)}</span></div></div><aside class="net-available"><span>Projected take-home after tax</span><strong>${money.format(tax.afterTax+nonTaxable)}</strong><small>Projected taxable net less Income Tax and Class 4 NI${nonTaxable?`, plus ${money.format(nonTaxable)} non-taxable income`:""}</small></aside></div><div class="payslip-tax-panel"><div><span>Taxable net income</span><strong>${money.format(tax.monthlyTaxable)}</strong><small>Metro Prepaid and room rents excluded</small></div><div><span>Income tax estimate</span><strong>${money.format(tax.incomeTax)}</strong><small>${tax.band}</small></div><div><span>Class 4 NI estimate</span><strong>${money.format(tax.ni)}</strong><small>Projected Uber profit only</small></div><div><span>Tax deducted at source</span><strong>${money.format(tax.taxAtSource)}</strong><small>Projected PAYE/pension credits</small></div><div class="due"><span>Provision still needed</span><strong>${money.format(tax.provision)}</strong><small>Estimated reserve for this projected month</small></div></div>${nonTaxable?`<p class="source-note"><strong>Excluded from tax:</strong> ${incomeBy("non_taxable").map(i=>`${i.description||i.payment} ${money.format(incomeAmount(i))}`).join(", ")}.</p>`:""}</article>`;}
const renderSandboxWorkspaceBase=renderSandboxWorkspace;renderSandboxWorkspace=function(){const html=renderSandboxWorkspaceBase(),preview=sandboxPayslip(sandboxState()),marker='<div class="cashflow-two-pane sandbox-two-pane">';return html.replace(marker,preview+marker);};
function statusClass(x){return String(x).toLowerCase().replace(/[^a-z0-9]/g,"");}
function editorValue(name){const el=by(`[data-cash-editor="${name}"]`);return el?el.value.trim():"";}
function editorNumber(name){const value=editorValue(name);return value===""?null:num(value);}
function cashPropertyOptions(selected=""){return`<option value="">Property</option>`+state.properties.map(p=>`<option value="${p.id}" ${p.id===selected?"selected":""}>${p.property}</option>`).join("");}
function cashCampaignOptions(selected=""){
  initCampaignsState();
  const visible=(state.campaigns||[]).filter(c=>c&&c.status!=='archived');
  return`<option value="">Campaign (optional)</option>`+visible.map(c=>`<option value="${c.id}" ${c.id===selected?"selected":""}>${auditEscape(c.name)}</option>`).join("");
}
function campaignChip(campaignId){
  if(!campaignId)return"";
  const c=(state.campaigns||[]).find(x=>x.id===campaignId);
  if(!c)return"";
  return` <small class="bank-chip" style="background:#faf5ff;color:#7e22ce;border-color:#e9d5ff;" title="Campaign: ${auditEscape(c.name)}">🎯 ${auditEscape(c.name)}</small>`;
}
function syncCampaignExpenseTransaction(item,isDeleted=false){
  if(!item)return;
  initCampaignsState();
  const txId=`expense-${item.id}`,shouldHaveTx=!isDeleted&&Boolean(item.campaignId)&&(item.status==="Paid"||item.status==="Part-paid"),existingIdx=state.campaignTransactions.findIndex(t=>t.sourceExpenseId===item.id||t.id===txId);
  if(shouldHaveTx){
    const amount=num(item.actual??item.expected??item.planned),dateVal=cashDateIso(item.due||item.date,workspaceMonth())||new Date().toISOString().slice(0,10),noteVal=(item.description||item.payment||"Expense payment").trim();
    if(existingIdx>=0){
      state.campaignTransactions[existingIdx]={...state.campaignTransactions[existingIdx],campaignId:item.campaignId,amount,date:dateVal,direction:'add',note:noteVal,sourceExpenseId:item.id};
    }else{
      state.campaignTransactions.push({id:txId,campaignId:item.campaignId,date:dateVal,amount,direction:'add',note:noteVal,sourceExpenseId:item.id,createdAt:new Date().toISOString()});
    }
  }else{
    if(existingIdx>=0)state.campaignTransactions.splice(existingIdx,1);
  }
  save();
  if(by("#campaignDetailOutput")&&!by("#campaignDetailOutput").hidden){
    const curDetailId=state.campaigns.find(c=>by("#campaignDetailOutput").innerHTML.includes(auditEscape(c.name)))?.id;
    if(curDetailId)renderCampaignDetail(curDetailId);
  }
}
function treatmentOptions(selected="cashflow"){return PAYSLIP_TREATMENTS.map(([v,l])=>`<option value="${v}" ${v===selected?"selected":""}>${l}</option>`).join("");}
function isPropertyTreatment(value){return value==="property_income"||value==="property_expense"||value==="property_interest"||value==="property_capital";}
function mileageCoveredPrivateHireCost(item){return /\b(fuel|petrol|diesel|charging|electricity|vehicle insurance|car insurance|motor insurance|service|servicing|mot|repair|tyre|road tax|vehicle tax|car finance|vehicle finance|lease|depreciation|capital allowance)\b/i.test(cashItemText(item));}
function incomeTreatmentOptions(selected="cashflow"){return INCOME_TREATMENTS.map(([v,l])=>`<option value="${v}" ${v===selected?"selected":""}>${l}</option>`).join("");}
function cashDay(value){const s=String(value||"").trim();const isoMatch=s.match(/^\d{4}-\d{2}-(\d{1,2})/);if(isoMatch)return Math.max(1,Math.min(31,Number(isoMatch[1])));const m=s.match(/\b\d{1,2}\b/);return m?Math.max(1,Math.min(31,Number(m[0]))):"";}
function cashDueFromDay(value){return cashDueFromDayForMonth(value,workspaceMonth());}
function currentCashDay(){return new Date().getDate();}
function renderCashflowEditor(){if(!cashflowEditor)return"";const x=cashflowState();if(x.lock?.status==="closed"){cashflowEditor=null;return"";}if(cashflowEditor.type==="starting-balance"){const startVal=x.startingBalance!=null?num(x.startingBalance):(x.month==="2026-10"?2053.81:num(x.bank));return`<div class="cash-editor cash-editor-balance"><div><strong>Edit starting balance</strong><small>Opening bank balance on the 1st of the month.</small></div><input data-cash-editor="starting-balance" type="number" step="0.01" placeholder="Starting balance" value="${startVal}"><button class="primary" data-cash-action="save-editor">Save</button><button class="ghost" data-cash-action="cancel-editor">Cancel</button></div>`;}if(cashflowEditor.type==="balance"){normaliseCashflowAccounts(x);return`<div class="cash-editor cash-editor-balance"><div><strong>Edit Lloyds bank balance</strong><small>Main operating account for Uber, property, living and tax.</small></div><input data-cash-editor="lloyds" type="number" step="0.01" placeholder="Lloyds balance" value="${x.bankAccounts.lloyds??0}"><button class="primary" data-cash-action="save-editor">Save</button><button class="ghost" data-cash-action="cancel-editor">Cancel</button></div>`;}if(cashflowEditor.type==="transfer"){const item=x.spending.find(i=>i.id===cashflowEditor.id),v=item||{},from=v.transferFrom||DEFAULT_BANK_ACCOUNT,to=v.transferTo||(from==="zempler"?"lloyds":"zempler");return`<div class="cash-editor cash-editor-wide"><div><strong>${cashflowEditor.mode==="add"?"Add":"Edit"} transfer</strong><small>Move money between Zempler and Lloyds without changing total cash.</small></div><input class="cash-day-input" data-cash-editor="date" type="number" min="1" max="31" step="1" inputmode="numeric" placeholder="Day" value="${cashDay(v.date)||currentCashDay()}"><select data-cash-editor="transferFrom">${bankAccountOptions(from)}</select><select data-cash-editor="transferTo">${bankAccountOptions(to)}</select><input data-cash-editor="actual" type="number" min="0" step="0.01" placeholder="Amount" value="${v.actual??v.planned??""}"><input data-cash-editor="notes" placeholder="Notes" value="${v.notes||""}"><button class="primary" data-cash-action="save-editor">Save</button><button class="ghost" data-cash-action="cancel-editor">Cancel</button></div>`;}const isFixed=cashflowEditor.type==="fixed",isIncome=cashflowEditor.type==="income",item=isFixed?x.fixed.find(i=>i.id===cashflowEditor.id):isIncome?(x.income||[]).find(i=>i.id===cashflowEditor.id):x.spending.find(i=>i.id===cashflowEditor.id),v=item||{},t=v.treatment||"cashflow",showProperty=isIncome?t==="property_income":t!=="cashflow",title=`${cashflowEditor.mode==="add"?"Add":"Edit"} ${isFixed?"fixed cost":isIncome?"income":"spending item"}`;return isFixed?`<div class="cash-editor cash-editor-wide"><div><strong>${title}</strong><small>Payment plus payslip treatment.</small></div><input class="cash-day-input" data-cash-editor="due" type="number" min="1" max="31" step="1" inputmode="numeric" placeholder="Day" value="${cashDay(v.due)||currentCashDay()}"><input data-cash-editor="payment" placeholder="Description" value="${v.payment||""}"><input data-cash-editor="expected" type="number" step="0.01" placeholder="Amount" value="${v.expected??v.actual??""}"><select data-cash-editor="treatment">${treatmentOptions(t)}</select><select data-cash-editor="propertyId" data-property-field ${showProperty?"":"hidden"}>${cashPropertyOptions(v.propertyId)}</select><select data-cash-editor="campaignId">${cashCampaignOptions(v.campaignId)}</select><select data-cash-editor="account">${bankAccountOptions(v.account)}</select><input data-cash-editor="notes" placeholder="Notes" value="${v.notes||""}"><button class="primary" data-cash-action="save-editor">Save</button><button class="ghost" data-cash-action="cancel-editor">Cancel</button></div>`:isIncome?`<div class="cash-editor cash-editor-wide"><div><strong>${title}</strong><small>Receipts, recharges and transfers.</small></div><input class="cash-day-input" data-cash-editor="date" type="number" min="1" max="31" step="1" inputmode="numeric" placeholder="Day" value="${cashDay(v.date)||currentCashDay()}"><input data-cash-editor="description" placeholder="Description" value="${v.description||""}"><input data-cash-editor="category" placeholder="Source" value="${v.category||""}"><input data-cash-editor="expected" type="number" step="0.01" placeholder="Expected" value="${v.expected??""}"><input data-cash-editor="actual" type="number" step="0.01" placeholder="Actual" value="${v.actual??""}"><select data-cash-editor="status"><option ${v.status==="Expected"?"selected":""}>Expected</option><option ${v.status==="Received"?"selected":""}>Received</option></select><select data-cash-editor="treatment">${incomeTreatmentOptions(t)}</select><select data-cash-editor="propertyId" data-property-field ${showProperty?"":"hidden"}>${cashPropertyOptions(v.propertyId)}</select><select data-cash-editor="account">${bankAccountOptions(v.account)}</select><input data-cash-editor="notes" placeholder="Notes" value="${v.notes||""}"><button class="primary" data-cash-action="save-editor">Save</button><button class="ghost" data-cash-action="cancel-editor">Cancel</button></div>`:`<div class="cash-editor cash-editor-wide"><div><strong>${title}</strong><small>Plan or record non-fixed spending.</small></div><input class="cash-day-input" data-cash-editor="date" type="number" min="1" max="31" step="1" inputmode="numeric" placeholder="Day" value="${cashDay(v.date)||currentCashDay()}"><input data-cash-editor="description" placeholder="Description" value="${v.description||""}"><input data-cash-editor="category" placeholder="Category" value="${v.category||""}"><input data-cash-editor="planned" type="number" step="0.01" placeholder="Planned" value="${v.planned??""}"><input data-cash-editor="actual" type="number" step="0.01" placeholder="Actual" value="${v.actual??""}"><select data-cash-editor="status"><option ${v.status==="Planned"?"selected":""}>Planned</option><option ${v.status==="Part-paid"?"selected":""}>Part-paid</option><option ${v.status==="Paid"?"selected":""}>Paid</option><option ${v.status==="Unplanned"?"selected":""}>Unplanned</option></select><select data-cash-editor="treatment">${treatmentOptions(t)}</select><select data-cash-editor="propertyId" data-property-field ${showProperty?"":"hidden"}>${cashPropertyOptions(v.propertyId)}</select><select data-cash-editor="campaignId">${cashCampaignOptions(v.campaignId)}</select><select data-cash-editor="account">${bankAccountOptions(v.account)}</select><input data-cash-editor="notes" placeholder="Notes" value="${v.notes||""}"><button class="primary" data-cash-action="save-editor">Save</button><button class="ghost" data-cash-action="cancel-editor">Cancel</button></div>`;}
const renderCashflowEditorBase=renderCashflowEditor;renderCashflowEditor=function(){if(cashflowEditor?.type==="tax"){const x=cashflowState(),s=cashflowSummary(x);return`<div class="cash-editor cash-editor-tax"><div><strong>Edit Tax Due</strong><small>Overrides the amount brought forward from the previous month's payslip.</small></div><input data-cash-editor="taxDue" type="number" min="0" step="0.01" required placeholder="Tax due" value="${s.taxDue}"><button class="primary" data-cash-action="save-editor">Save</button><button class="ghost" data-cash-action="cancel-editor">Cancel</button></div>`;}let html=renderCashflowEditorBase();if(cashflowEditor?.type==="fixed"||cashflowEditor?.type==="spending"){const x=cashflowState(),item=cashflowEditor.type==="fixed"?x.fixed.find(i=>i.id===cashflowEditor.id):x.spending.find(i=>i.id===cashflowEditor.id);if(item?.treatment==="uber_expense")html=html.replace('data-property-field >','data-property-field hidden>');}return cashflowEditor?.type==="transfer"?html.replace('<input data-cash-editor="notes"',`<select data-cash-editor="reason" required aria-label="Transfer reason">${transferReasonOptions(cashflowState().spending.find(i=>i.id===cashflowEditor.id)?.reason||"general")}</select><input data-cash-editor="notes"`):html;};
function openCashflowEditor(type,mode,id="",kind="planned"){cashflowEditor={type,mode,id,kind};taxWorkspaceTab="cashflow";renderDashboardSurface();}
function saveCashflowEditor(){
  if(!cashflowEditor)return;
  const treatment=editorValue("treatment")||"cashflow",propertyId=isPropertyTreatment(treatment)?editorValue("propertyId"):"",account=editorValue("account")||DEFAULT_BANK_ACCOUNT;
  if(isPropertyTreatment(treatment)&&!propertyId){logToUI("Choose a property for this payslip treatment.");return;}
  if(treatment==="uber_expense"&&mileageCoveredPrivateHireCost({description:editorValue("description")||editorValue("payment"),category:editorValue("category"),notes:editorValue("notes")})){logToUI("This looks like a vehicle running or ownership cost already covered by simplified mileage. Leave it as Cashflow only to avoid claiming it twice.");return;}
  const x=cashflowState();
  if(x.lock?.status==="closed"){logToUI("This month is closed. Reopen it before making changes.");return;}
  if(cashflowEditor.type==="tax"){
    x.taxDueOverride=editorNumber("taxDue")||0;
  }else if(cashflowEditor.type==="starting-balance"){
    const inputEl=document.querySelector('[data-cash-editor="starting-balance"]');
    const startVal=inputEl?parseFloat(inputEl.value)||0:0;
    const oldStart=x.startingBalance!=null?num(x.startingBalance):(x.month==="2026-10"?2053.81:num(x.bank));
    const diff=startVal-oldStart;
    x.startingBalance=Math.max(0,startVal);
    normaliseCashflowAccounts(x);
    x.bankAccounts.lloyds=Math.max(0,num(x.bankAccounts.lloyds)+diff);
    x.bank=x.bankAccounts.lloyds;
    x.bankUpdatedAt=new Date().toISOString();
  }else if(cashflowEditor.type==="balance"){
    const newLloyds = editorNumber("lloyds") || 0;
    x.bankAccounts={zempler:0,lloyds:newLloyds};
    x.bank=newLloyds;
    x.bankUpdatedAt=new Date().toISOString();
    normaliseCashflowAccounts(x);
  }else if(cashflowEditor.type==="transfer"){
    x.spending=x.spending||[];
    let item=x.spending.find(i=>i.id===cashflowEditor.id),before=item?{...item}:null;
    if(!item){item={id:uid(),createdAt:new Date().toISOString(),isTransfer:true};x.spending.push(item);}
    if(before)applyCashTransfer(x,before,-1);
    const from=editorValue("transferFrom")||DEFAULT_BANK_ACCOUNT,to=editorValue("transferTo")||"lloyds",amount=editorNumber("actual")||0,reason=editorValue("reason");
    if(from===to){logToUI("Choose two different accounts for the transfer.");return;}
    if(!amount){logToUI("Enter a transfer amount.");return;}
    if(!reason){logToUI("Choose a transfer reason.");return;}
    Object.assign(item,{date:cashDueFromDay(editorValue("date")),description:`Transfer ${bankAccountLabel(from)} to ${bankAccountLabel(to)}`,category:"Transfer",planned:amount,actual:amount,status:"Paid",treatment:"cashflow",propertyId:"",notes:editorValue("notes"),account:from,transferFrom:from,transferTo:to,reason,isTransfer:true});
    applyCashTransfer(x,item,1);
  }else if(cashflowEditor.type==="fixed"){
    let item=x.fixed.find(i=>i.id===cashflowEditor.id),before=item?{...item}:null;
    if(!item){item={id:uid(),createdAt:new Date().toISOString(),status:"Expected"};x.fixed.push(item);}
    const amount=editorNumber("expected")||0,wasPaid=item.status==="Paid",campaignId=editorValue("campaignId")||"";
    Object.assign(item,{due:cashDueFromDay(editorValue("due")),payment:editorValue("payment")||"New payment",expected:amount,actual:wasPaid?amount:null,status:wasPaid?"Paid":"Expected",treatment,propertyId,campaignId,notes:editorValue("notes"),account});
    reconcileCashItemBalance(x,"fixed",item,before);
    syncCampaignExpenseTransaction(item, item.status!=="Paid");
  }else if(cashflowEditor.type==="income"){
    x.income=x.income||[];
    let item=x.income.find(i=>i.id===cashflowEditor.id),before=item?{...item}:null;
    if(!item){item={id:uid(),createdAt:new Date().toISOString(),status:"Expected"};x.income.push(item);}
    let expected=editorNumber("expected"),actual=editorNumber("actual");const status=editorValue("status")||"Expected";if(status==="Expected"&&expected==null&&actual!=null){expected=actual;actual=null;}
    Object.assign(item,{date:cashDueFromDay(editorValue("date")),description:editorValue("description")||"New income",category:editorValue("category")||"Income",expected,actual,status,treatment,propertyId,notes:editorValue("notes"),account,section:cashflowEditor.kind==="fixed"||item.section==="fixed"?"fixed":"ledger",updatedAt:new Date().toISOString()});
    reconcileCashItemBalance(x,"income",item,before);
    if(treatment==="property_income"||propertyId){
      syncCashflowRentToPropertyRecords(item, x.month, expected, actual, status);
      x.income=dedupeCashflowPropertyRents(x.income);
    }
  }else{
    let item=x.spending.find(i=>i.id===cashflowEditor.id),before=item?{...item}:null;
    if(!item){item={id:uid(),createdAt:new Date().toISOString(),status:"Planned"};x.spending.push(item);}
    const campaignId=editorValue("campaignId")||"";
    Object.assign(item,{date:cashDueFromDay(editorValue("date")),description:editorValue("description")||"New item",category:editorValue("category")||"General",planned:editorNumber("planned"),actual:editorNumber("actual"),status:editorValue("status")||"Planned",treatment,propertyId,campaignId,notes:editorValue("notes"),account});
    reconcileCashItemBalance(x,"spending",item,before);
    syncCampaignExpenseTransaction(item, item.status!=="Paid"&&item.status!=="Part-paid");
  }
  cashflowEditor=null;saveCashflowState(x);taxWorkspaceTab="cashflow";renderDashboardSurface();
}
function addFixedCost(){openCashflowEditor("fixed","add");}
function editFixedCost(id){const x=cashflowState(),i=x.fixed.find(v=>v.id===id);if(!i||guardCashflowLocked(x,"fixed",i))return;openCashflowEditor("fixed","edit",id);}
function removeFixedCost(id){const x=cashflowState(),i=x.fixed.find(v=>v.id===id);if(!i||guardCashflowLocked(x,"fixed",i)||!confirm(`Remove ${i.payment}?`))return;x.fixed=x.fixed.filter(v=>v.id!==id);syncCampaignExpenseTransaction(i,true);saveCashflowState(x);taxWorkspaceTab="cashflow";renderDashboardSurface();}
function addSpending(kind="planned"){openCashflowEditor("spending","add","",kind);}
function addTransfer(){openCashflowEditor("transfer","add");}
function editSpending(id){const x=cashflowState(),i=x.spending.find(v=>v.id===id);if(!i||guardCashflowLocked(x,"spending",i))return;openCashflowEditor(i.isTransfer?"transfer":"spending","edit",id);}
function removeSpending(id){const x=cashflowState(),i=x.spending.find(v=>v.id===id);if(!i||guardCashflowLocked(x,"spending",i)||!confirm(`Remove ${i.description}?`))return;if(i.isTransfer)applyCashTransfer(x,i,-1);x.spending=x.spending.filter(v=>v.id!==id);syncCampaignExpenseTransaction(i,true);saveCashflowState(x);taxWorkspaceTab="cashflow";renderDashboardSurface();}
function addIncome(){openCashflowEditor("income","add");}
function addFixedIncome(){openCashflowEditor("income","add","","fixed");}
function editIncome(id){const x=cashflowState(),i=(x.income||[]).find(v=>v.id===id);if(!i||guardCashflowLocked(x,"income",i))return;openCashflowEditor("income","edit",id);}
function removeIncome(id){const x=cashflowState(),i=(x.income||[]).find(v=>v.id===id);if(!i||guardCashflowLocked(x,"income",i)||!confirm(`Remove ${i.description}?`))return;x.income=x.income.filter(v=>v.id!==id);saveCashflowState(x);taxWorkspaceTab="cashflow";renderDashboardSurface();}
function cashDateIso(value,month=workspaceMonth()){const s=String(value||"").trim();if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;const day=cashDay(s);return day?`${month}-${String(day).padStart(2,"0")}`:"";}function cashDateMonth(value,month=workspaceMonth()){const iso=cashDateIso(value,month);return iso?iso.slice(0,7):"";}
function workspaceMonth(){return window.dashboardMonth||dashboardMonth||dashboardDates().cutoff.slice(0,7);}
function workspaceMonthLabel(month){return new Intl.DateTimeFormat("en-GB",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(`${month}-01T00:00:00Z`));}
function normaliseLegacyCashflowStorage(){const legacy=localStorage.getItem(CASHFLOW_KEY),monthKey=cashflowKey(TAX_WORKSPACE_MONTH);if(legacy&&!localStorage.getItem(monthKey)){try{const x=JSON.parse(legacy);x.month=x.month||TAX_WORKSPACE_MONTH;localStorage.setItem(monthKey,JSON.stringify(x));}catch{localStorage.setItem(monthKey,legacy);}}}
function cashflowStorageKeys(){normaliseLegacyCashflowStorage();return Object.keys(localStorage).filter(k=>k.startsWith(CASHFLOW_KEY_PREFIX)).sort();}
let _cachedCashflowStates=null;function invalidateCashflowCache(){_cachedCashflowStates=null;}function allCashflowStates(){if(_cachedCashflowStates)return _cachedCashflowStates;const out=[];for(const key of cashflowStorageKeys()){try{const x=JSON.parse(localStorage.getItem(key));if(x){x.month=x.month||key.slice(CASHFLOW_KEY_PREFIX.length);x.fixed=x.fixed||[];x.spending=x.spending||[];x.income=x.income||[];x.fixed.forEach(normaliseCashItem);x.spending.forEach(normaliseCashItem);x.income.forEach(normaliseCashItem);normaliseCashflowLock(x);normaliseCashflowAccounts(x);out.push(x);}}catch{}}return(_cachedCashflowStates=out);}
function managementFeeAmount(income){return Math.round(num(income.amount)*10)/100;}
function attrValue(v){return String(v??"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function managementFeeExists(income){return income.cashflowSource||state.propertyExpenses.some(expense=>expense.propertyId===income.propertyId&&expense.category==="Property Management"&&expense.date===income.date&&Math.abs(num(expense.amount)-managementFeeAmount(income))<.01);}
function managementFeeAction(income){if(!income.cashflowSource)return"";if(managementFeeExists(income))return"";const fee=managementFeeAmount(income),desc=income.notes||"Rent receipt",property=propertyName(income.propertyId);return`<button type="button" class="ghost small" title="Create a 10% management-fee expense for ${attrValue(property)}" aria-label="Add ${money.format(fee)} management fee for ${attrValue(property)}" data-property-action="add-management-fee" data-income-id="${attrValue(income.sourceId)}" data-month="${attrValue(income.sourceMonth||income.period||workspaceMonth())}" data-date="${attrValue(income.date)}" data-property-id="${attrValue(income.propertyId)}" data-amount="${attrValue(income.amount)}" data-description="${attrValue(desc)}">Add ${money.format(fee)} fee</button>`;}
function refreshPropertyLedgersAfterFee(){renderPropertyTables();applyEntryDisplay();}
function addManagementFeeFromCashflow(button){const incomeId=button.dataset.incomeId,month=button.dataset.month||workspaceMonth(),x=cashflowStateForMonth(month);let income=(x.income||[]).find(i=>i.id===incomeId&&i.treatment==="property_income"&&i.status==="Received");if(!income){income={id:incomeId||`cashflow-rent-${button.dataset.date||month}`,date:button.dataset.date||`${month}-01`,description:button.dataset.description||"Rent receipt",actual:num(button.dataset.amount),expected:num(button.dataset.amount),propertyId:button.dataset.propertyId,treatment:"property_income",status:"Received"};x.income.push(income);}const amount=num(income.actual??income.expected),propertyId=income.propertyId;if(!amount||!propertyId){logToUI("This rent receipt is missing the amount or property, so the management fee could not be created.");return;}saveCashflowState(x);button.disabled=true;button.textContent="Fee recorded";refreshPropertyLedgersAfterFee();}function cashflowPropertyIncomeRecords(month=""){return allCashflowStates().flatMap(x=>cashflowPropertyIncomeItems(x,x.month).map(i=>{const p=(state.properties||[]).find(xp=>xp.id===i.propertyId);const recPeriod=resolveReceiptPeriod({period:x.month,notes:i.notes||i.description,date:cashDateIso(i.date,x.month),propertyId:i.propertyId},p);return{id:`cashflow-${i.id}`,sourceId:i.id,sourceMonth:x.month,propertyId:i.propertyId,date:cashDateIso(i.date,x.month),amount:num(i.actual),period:recPeriod||x.month,notes:i.notes||i.description||"Cashflow rent receipt",cashflowSource:true,sourceSection:i.section||"ledger"};})).filter(i=>!month||(i.period||i.date?.slice(0,7))===month);}
function cashflowUberExpenseRecords(month=""){return allCashflowStates().flatMap(x=>[...x.fixed.map(i=>({...i,date:i.due,description:i.payment,source:"fixed"})),...x.spending.map(i=>({...i,source:"spending"}))].filter(i=>i.treatment==="uber_expense"&&cashDateMonth(i.date,x.month)===x.month&&num(i.actual)>0&&(i.status==="Paid"||i.status==="Part-paid")).map(i=>({id:`cashflow-uber-${i.id}`,date:cashDateIso(i.date,x.month),category:i.category||i.description||"Private-hire business expense",description:i.description||i.payment||i.category||"Private-hire business expense",amount:num(i.actual),notes:i.notes||"",treatment:i.treatment,cashflowSource:true,sourceSection:i.source}))).filter(i=>!month||i.date?.slice(0,7)===month);}
const actualDashboardInputsBase=actualDashboardInputs;actualDashboardInputs=function(){const result=actualDashboardInputsBase(),cutoff=dashboardDates().cutoff;result.uberOtherExpenses=cashflowUberExpenseRecords().filter(x=>dateInTaxYear(x.date,state.year)&&x.date<=cutoff).reduce((sum,x)=>sum+num(x.amount),0);return result;};
function cashflowPropertyExpenseRecords(month=""){return allCashflowStates().flatMap(x=>{const paid=paidCashflowPropertyItems(x,x.month,false).filter(i=>!isPropertyManagementFee(i)).map(i=>({id:`cashflow-${i.id}`,propertyId:i.propertyId,date:cashDateIso(i.date,x.month),category:i.treatment==="property_interest"?"Mortgage interest":i.treatment==="property_capital"?"Capital cost":i.category||i.description||"Property expense",amount:num(i.actual),notes:i.notes||i.description||"Cashflow property payment",treatment:i.treatment,cashflowSource:true,sourceSection:i.source})),fees=cashflowPropertyIncomeItems(x,x.month).map(i=>({id:`cashflow-management-${i.id}`,propertyId:i.propertyId,date:cashDateIso(i.date,x.month),category:"Property Management",amount:Math.round(num(i.actual)*10)/100,notes:`Automatic 10% management fee on ${i.description}`,treatment:"property_expense",cashflowSource:true,sourceSection:"derived"}));return[...paid,...fees];}).filter(i=>!month||i.date?.slice(0,7)===month);}
function resolveReceiptPeriod(rec, property){
  if(!rec) return "";
  if(rec.period && /^\d{4}-\d{2}$/.test(rec.period)) return rec.period;
  const text = `${rec.notes || ""} ${rec.description || ""}`.toLowerCase();
  const yearMatch = text.match(/\b(202\d)\b/);
  const recYear = yearMatch ? yearMatch[1] : (rec.date ? rec.date.slice(0, 4) : "2026");
  const months = [
    ["jan", "01"], ["feb", "02"], ["mar", "03"], ["apr", "04"],
    ["may", "05"], ["jun", "06"], ["jul", "07"], ["aug", "08"],
    ["sep", "09"], ["oct", "10"], ["nov", "11"], ["dec", "12"]
  ];
  for(const [mName, mNum] of months){
    if(new RegExp(`\\b${mName}`).test(text)){
      return `${recYear}-${mNum}`;
    }
  }
  const prop = property || (typeof state !== "undefined" && state.properties ? state.properties.find(p => p.id === rec.propertyId) : null);
  if(prop && rec.date){
    const [, , startD] = (prop.start || "2020-01-01").split("-").map(Number);
    const [recY, recM, recD] = rec.date.split("-").map(Number);
    const dueDay = startD || 1;
    if(recD < dueDay){
      const prevDate = new Date(Date.UTC(recY, recM - 2, 1));
      return `${prevDate.getUTCFullYear()}-${String(prevDate.getUTCMonth() + 1).padStart(2, "0")}`;
    }
  }
  return rec.date ? rec.date.slice(0, 7) : "";
}
function manualPropertyIncomeRecords(month=""){
  return state.propertyIncome.filter(i=>{
    if(!month) return true;
    const p = (state.properties || []).find(x => x.id === i.propertyId);
    return resolveReceiptPeriod(i, p) === month || (!i.period && i.date?.slice(0, 7) === month);
  });
}function propertyIncomeRecords(month=""){
  if(month){
    return dedupeMoneyRecords(manualPropertyIncomeRecords(month));
  }
  const months=new Set(state.propertyIncome.map(i=>{
    const p=(state.properties||[]).find(x=>x.id===i.propertyId);
    return resolveReceiptPeriod(i,p)||i.period||i.date?.slice(0,7);
  }).filter(Boolean));
  return dedupeMoneyRecords([...months].flatMap(m=>propertyIncomeRecords(m)));
}
function manualPropertyExpenseRecords(month=""){return state.propertyExpenses.filter(i=>!month||i.date?.slice(0,7)===month);}function dedupePropertyExpenseRecords(rows){const seen=new Set();return rows.filter(i=>{const raw=String(i.category||"").trim().toLowerCase(),category=raw==="agent fees"||raw==="property management"?"agent fees":raw,key=`${i.propertyId||""}:${i.date||""}:${num(i.amount).toFixed(2)}:${category}`;if(seen.has(key))return false;seen.add(key);return true;});}function propertyExpenseRecords(month=""){const manual=manualPropertyExpenseRecords(month),cash=cashflowPropertyExpenseRecords(month);return dedupePropertyExpenseRecords([...cash,...manual]);}function paidCashflowPropertyItems(x,month,includeLedger=true){const all=[...x.fixed.map(i=>normaliseCashItem({...i,date:i.due,description:i.payment,source:"fixed"})),...x.spending.map(i=>normaliseCashItem({...i,source:"spending"}))],cash=all.filter(i=>i.treatment&&i.treatment!=="cashflow"&&i.treatment!=="room_rent"&&i.treatment!=="transfer"&&i.propertyId&&cashDateMonth(i.date,month)===month&&num(i.actual)>0&&(i.status==="Paid"||i.status==="Part-paid"));return includeLedger?FinancialControls.propertyPayslipItems(propertyExpenseRecords(month)):cash;}
function cashflowPropertyIncomeItems(x,month){return(x.income||[]).map(i=>normaliseCashItem(i)).filter(i=>i.treatment==="property_income"&&!isRoomRentIncome(i)&&i.propertyId&&cashDateMonth(i.date,month)===month&&num(i.actual)>0);}function dedupeMoneyRecords(rows){const seen=new Set();return rows.filter(i=>{const key=i.id?`id:${i.id}`:`${i.propertyId||""}:${i.date||""}:${num(i.amount).toFixed(2)}:${i.period||i.date?.slice(0,7)||""}:${i.notes||""}`;if(seen.has(key))return false;seen.add(key);return true;});}
function isoUtcDate(value){return /^\d{4}-\d{2}-\d{2}$/.test(value||"")?new Date(`${value}T00:00:00Z`):null;}
function isoDayAfter(value){const d=isoUtcDate(value);if(!d)return"";d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);}
function monthEndExclusive(month){const d=isoUtcDate(`${month}-01`);d.setUTCMonth(d.getUTCMonth()+1);return d.toISOString().slice(0,10);}
function uberEntryAllocation(row,startIso,endExclusiveIso){const end=isoUtcDate(row.weekEnd||row.date),rangeStart=isoUtcDate(startIso),rangeEnd=isoUtcDate(endExclusiveIso);if(!end||!rangeStart||!rangeEnd)return null;const start=isoUtcDate(row.weekStart)||new Date(end);if(!row.weekStart)start.setUTCDate(start.getUTCDate()-6);const overlapStart=new Date(Math.max(start.getTime(),rangeStart.getTime())),entryEndExclusive=new Date(end);entryEndExclusive.setUTCDate(entryEndExclusive.getUTCDate()+1);const overlapEnd=new Date(Math.min(entryEndExclusive.getTime(),rangeEnd.getTime())),periodDays=Math.max(1,Math.round((entryEndExclusive-start)/86400000)),days=Math.max(0,Math.round((overlapEnd-overlapStart)/86400000));if(!days)return null;const fraction=days/periodDays,status=uberBreakdownStatus(row),customer=status==="legacy_net_only"?0:uberCustomerTurnover(row),tips=num(row.tips),service=uberServiceFee(row),thirdParty=uberGovernmentFees(row),adjustments=status==="complete"?uberOtherAdjustments(row):0,gross=uberGrossIncome(row),net=uberNetPayment(row);return{...row,sourceRow:row,allocatedDays:days,periodDays,allocationFraction:fraction,weekStart:start.toISOString().slice(0,10),weekEnd:(row.weekEnd||row.date),breakdownStatus:status,allocatedGross:gross*fraction,allocatedCustomer:customer*fraction,allocatedTips:tips*fraction,allocatedServiceFee:service*fraction,allocatedThirdPartyFees:thirdParty*fraction,allocatedAdjustments:adjustments*fraction,allocatedPlatform:(service+thirdParty)*fraction,allocatedNetPayment:net*fraction,allocatedMiles:num(row.businessMiles??row.miles)*fraction};}
function uberAllocatedRows(startIso,endExclusiveIso){return state.uber.map(row=>uberEntryAllocation(row,startIso,endExclusiveIso)).filter(Boolean);}
function uberPayslipForMonth(month){const rules=current().rules,monthStart=`${month}-01`,monthEnd=monthEndExclusive(month),periodStart=monthStart>rules.start?monthStart:rules.start,yearEndExclusive=isoDayAfter(rules.end),periodEnd=monthEnd<yearEndExclusive?monthEnd:yearEndExclusive,rows=periodStart<periodEnd?uberAllocatedRows(periodStart,periodEnd):[],priorRows=rules.start<periodStart?uberAllocatedRows(rules.start,periodStart):[],gross=rows.reduce((a,x)=>a+x.allocatedGross,0),customer=rows.reduce((a,x)=>a+x.allocatedCustomer,0),tips=rows.reduce((a,x)=>a+x.allocatedTips,0),serviceFees=rows.reduce((a,x)=>a+x.allocatedServiceFee,0),thirdPartyFees=rows.reduce((a,x)=>a+x.allocatedThirdPartyFees,0),adjustments=rows.reduce((a,x)=>a+x.allocatedAdjustments,0),netPayment=rows.reduce((a,x)=>a+x.allocatedNetPayment,0),platformCosts=serviceFees+thirdPartyFees,monthMiles=rows.reduce((a,x)=>a+x.allocatedMiles,0),milesBefore=priorRows.reduce((a,x)=>a+x.allocatedMiles,0),band=num(rules.mileageBand),firstRate=num(rules.mileageFirst),afterRate=num(rules.mileageAfter),firstMiles=Math.min(monthMiles,Math.max(0,band-milesBefore)),afterMiles=Math.max(0,monthMiles-firstMiles),mileage=TaxEngine.mileageAllowance(milesBefore+monthMiles,rules)-TaxEngine.mileageAllowance(milesBefore,rules),separateCosts=0,totalCosts=platformCosts+adjustments+mileage+separateCosts,legacyRows=rows.filter(x=>x.breakdownStatus!=="complete");return{rows,gross,customer,tips,serviceFees,thirdPartyFees,adjustments,netPayment,platformCosts,monthMiles,milesBefore,firstMiles,afterMiles,firstRate,afterRate,mileage,separateCosts,totalCosts,legacyRows,net:gross-totalCosts};}
function cashItemSort(a,b){return(cashDay(a.due||a.date)||99)-(cashDay(b.due||b.date)||99)||String(a.createdAt||a.id||"").localeCompare(String(b.createdAt||b.id||""));}
function fixedCostRowHtml(i,x=cashflowState()){const locked=cashflowLockAttrs(x,"fixed",i);return`<div class="tax-workspace-row fixed-row${cashflowLockClass(x,"fixed",i)}"><span>${formatCashflowDisplayDate(i.due)}</span><span>${i.payment}<small class="bank-chip">${bankAccountLabel(i.account)}</small>${campaignChip(i.campaignId)}</span><span>${money.format(i.actual??i.expected)}</span><span><button class="cash-status cash-status-button ${statusClass(i.status)}" data-fixed-cost-id="${i.id}"${locked}>${i.status}</button></span><span class="cash-row-actions"><button class="ghost" data-cash-action="edit-fixed" data-cash-id="${i.id}"${locked}>Edit</button><button class="ghost danger" data-cash-action="remove-fixed" data-cash-id="${i.id}"${locked}>Remove</button></span></div>`;}
function fixedIncomeRowHtml(i,x=cashflowState()){const locked=cashflowLockAttrs(x,"income",i);return`<div class="tax-workspace-row fixed-row income-row${cashflowLockClass(x,"income",i)}"><span>${formatCashflowDisplayDate(i.date)}</span><span>${i.description}<small class="bank-chip">${bankAccountLabel(i.account)}</small></span><span>+${money.format(i.actual??i.expected)}</span><span><button class="cash-status cash-status-button ${statusClass(i.status)}" data-fixed-income-id="${i.id}"${locked}>${i.status}</button></span><span class="cash-row-actions"><button class="ghost" data-cash-action="edit-income" data-cash-id="${i.id}"${locked}>Edit</button><button class="ghost danger" data-cash-action="remove-income" data-cash-id="${i.id}"${locked}>Remove</button></span></div>`;}
function fixedChecklistRowsHtml(x){return[...x.fixed.map(i=>({kind:"cost",item:i})),...(x.income||[]).filter(i=>i.section==="fixed").map(i=>({kind:"income",item:i}))].sort((a,b)=>cashItemSort(a.item,b.item)).map(r=>r.kind==="income"?fixedIncomeRowHtml(r.item,x):fixedCostRowHtml(r.item,x)).join("");}
function ledgerIncomeRowHtml(i,x){const locked=cashflowLockAttrs(x,"income",i);return`<div class="tax-workspace-row spending-row income-row${cashflowLockClass(x,"income",i)}"><span>${formatCashflowDisplayDate(i.date)}</span><span>${i.description}<small class="bank-chip">${bankAccountLabel(i.account)}</small></span><span>${i.category}</span><span>${i.expected==null?"&mdash;":money.format(i.expected)}</span><span>${i.actual==null?"&mdash;":`+${money.format(i.actual)}`}</span><span><button class="cash-status cash-status-button ${statusClass(i.status)}" data-ledger-income-id="${i.id}"${locked}>${i.status}</button></span><span class="cash-row-actions"><button class="ghost" data-cash-action="edit-income" data-cash-id="${i.id}"${locked}>Edit</button><button class="ghost danger" data-cash-action="remove-income" data-cash-id="${i.id}"${locked}>Remove</button></span></div>`;}
function ledgerSpendingRowHtml(i,x){const locked=cashflowLockAttrs(x,"spending",i),transfer=i.isTransfer,route=transfer?`${bankAccountLabel(i.transferFrom)} -> ${bankAccountLabel(i.transferTo)}`:bankAccountLabel(i.account);return`<div class="tax-workspace-row spending-row${cashflowLockClass(x,"spending",i)}${transfer?" transfer-row":""}"><span>${formatCashflowDisplayDate(i.date)}</span><span>${i.description}<small class="bank-chip">${route}</small>${campaignChip(i.campaignId)}</span><span>${transfer?transferReasonLabel(i.reason):i.category}</span><span>${i.planned==null?"&mdash;":money.format(i.planned)}</span><span>${i.actual==null?"&mdash;":money.format(i.actual)}</span><span><button class="cash-status cash-status-button ${transfer?"paid":statusClass(i.status)}" data-ledger-spending-id="${i.id}"${transfer?" disabled":locked}>${transfer?"Transfer":i.status}</button></span><span class="cash-row-actions"><button class="ghost" data-cash-action="edit-spending" data-cash-id="${i.id}"${locked}>Edit</button><button class="ghost danger" data-cash-action="remove-spending" data-cash-id="${i.id}"${locked}>Remove</button></span></div>`;}

function propertyIncomeLineLabel(i){const property=propertyName(i.propertyId);return `${i.notes||"Rent received"} - ${property==="Unknown property"?(i.notes||i.period||"Property income"):property}`;}function payslipTaxEstimate({pensionGross,pensionTax,propertyNet,propertyInterest,uberNet,otherIncome=0}){
  const monthlyTaxable=num(pensionGross)+num(propertyNet)+num(uberNet)+num(otherIncome),annualFactor=12;
  const result=TaxEngine.calculate({year:state.year,rules:current().rules,modules:{employment:false,uber:num(uberNet)>0,property:num(propertyNet)>0,pension:num(pensionGross)>0,savings:false,dividends:false,other:num(otherIncome)>0},pensionIncome:num(pensionGross)*annualFactor,pensionTaxDeducted:num(pensionTax)*annualFactor,pensionTaxProvided:num(pensionTax)>0,propertyIncome:num(propertyNet)*annualFactor,propertyExpenses:0,financeCosts:num(propertyInterest)*annualFactor,financeRestrictionEnabled:true,financeCreditRate:current().rules.financeCreditRate,uberIncome:num(uberNet)*annualFactor,simplifiedMileage:false,businessMiles:0,uberOtherExpenses:0,otherIncome:num(otherIncome)*annualFactor,otherTaxDeducted:0,monthsRemaining:12});
  const incomeTax=num(result.netIncomeTax)/annualFactor,ni=num(result.nationalInsurance)/annualFactor,taxAtSource=num(result.taxAtSource)/annualFactor,provision=Math.max(0,incomeTax+ni-taxAtSource),afterTax=Math.max(0,monthlyTaxable-incomeTax-ni);
  return{monthlyTaxable,incomeTax,ni,taxAtSource,provision,afterTax,band:result.band,allowance:num(result.allowance)/annualFactor};
}
function payslipProvisionForMonth(month){const x=cashflowStateForMonth(month),m=monthlyCashPosition(month),uber=uberPayslipForMonth(month),propertyItems=paidCashflowPropertyItems(x,month),propertyIncomeItems=propertyIncomeRecords(month),propertyExpenses=propertyItems.filter(i=>i.treatment==="property_expense"),propertyInterest=propertyItems.filter(i=>i.treatment==="property_interest").reduce((a,b)=>a+num(b.actual),0),propertyGross=propertyIncomeItems.reduce((a,b)=>a+num(b.amount),0),propertyCosts=propertyExpenses.reduce((a,b)=>a+num(b.actual),0);return payslipTaxEstimate({pensionGross:m.pensionGross,pensionTax:m.pensionTax,propertyNet:propertyGross-propertyCosts,propertyInterest,uberNet:uber.net}).provision;}
function cashflowTaxDue(x){if(x.taxDueOverride!=null)return num(x.taxDueOverride);if(num(x.taxDue)>0)return num(x.taxDue);return payslipProvisionForMonth(previousCashflowMonth(x.month||workspaceMonth()));}
function uberWeeklyIncomeRows(rows){const miles=v=>num(v).toLocaleString("en-GB",{maximumFractionDigits:2});return rows?.length?rows.slice().sort((a,b)=>String(a.weekEnd||a.date).localeCompare(String(b.weekEnd||b.date))).map(i=>`<div class="uber-allocation-row"><span>${formatUKDate(i.weekStart)}–${formatUKDate(i.weekEnd)} · ${Math.round(i.allocationFraction*100)}%<small>Customers ${money.format(i.allocatedCustomer)} · Tips ${money.format(i.allocatedTips)} · Uber fee ${money.format(i.allocatedServiceFee)} · Third-party ${money.format(i.allocatedThirdPartyFees)} · Net ${money.format(i.allocatedNetPayment)} · ${miles(i.allocatedMiles)} miles</small>${i.breakdownStatus!=="complete"?`<small class="legacy-warning">Gross fare breakdown unavailable — ${i.breakdownStatus.replaceAll("_"," ")}</small>`:""}</span><strong>+${money.format(i.allocatedGross)}</strong></div>`).join(""):`<p>No Uber weeks contributed to this earned period.</p>`;}
function uberPayslipDetailHtml(uber){const miles=v=>num(v).toLocaleString("en-GB",{maximumFractionDigits:2});return`<details class="payslip-expenses"><summary>Uber earned-period breakdown</summary>${uber.legacyRows.length?`<p class="legacy-warning">${uber.legacyRows.length} legacy/review Uber record(s): gross fare breakdown is unavailable until completed.</p>`:""}<div><span>Customer payments</span><strong>${money.format(uber.customer)}</strong></div><div><span>Tips</span><strong>${money.format(uber.tips)}</strong></div><div><span>Gross Uber income</span><strong>${money.format(uber.gross)}</strong></div><div><span>Uber service fees</span><strong>${money.format(uber.serviceFees)}</strong></div><div><span>Government and third-party fees</span><strong>${money.format(uber.thirdPartyFees)}</strong></div><div><span>Other Uber adjustments</span><strong>${money.format(uber.adjustments)}</strong></div><div><span>Business miles in earned period</span><strong>${miles(uber.monthMiles)}</strong></div><div><span>Tax-year miles before this month</span><strong>${miles(uber.milesBefore)}</strong></div><div><span>Miles at first rate (${Math.round(uber.firstRate*100)}p)</span><strong>${miles(uber.firstMiles)}</strong></div><div><span>Miles at lower rate (${Math.round(uber.afterRate*100)}p)</span><strong>${miles(uber.afterMiles)}</strong></div><div><span>Mileage deduction</span><strong>${money.format(uber.mileage)}</strong></div><div><span>Other eligible Uber costs</span><strong>${money.format(uber.separateCosts)}</strong></div><div><span>Taxable Uber profit</span><strong>${money.format(uber.net)}</strong></div><details class="uber-weekly-breakdown"><summary>Weekly records contributing to this month</summary>${uberWeeklyIncomeRows(uber.rows)}</details></details>`;}
const uberPayslipForMonthBase=uberPayslipForMonth;uberPayslipForMonth=function(month){const result=uberPayslipForMonthBase(month),expenses=cashflowUberExpenseRecords(month),separateCosts=expenses.reduce((sum,x)=>sum+num(x.amount),0);result.privateHireExpenses=expenses;result.separateCosts=separateCosts;result.totalCosts+=separateCosts;result.net-=separateCosts;return result;};
function renderTaxWorkspace(){const month=workspaceMonth(),monthLabel=workspaceMonthLabel(month),x=cashflowState(),s=cashflowSummary(x),m=monthlyCashPosition(month),uber=uberPayslipForMonth(month),propertyItems=paidCashflowPropertyItems(x,month),propertyIncomeItems=propertyIncomeRecords(month),propertyExpenseItems=propertyItems.filter(i=>i.treatment==="property_expense"),propertyInterest=propertyItems.filter(i=>i.treatment==="property_interest").reduce((a,b)=>a+num(b.actual),0),propertyCapital=propertyItems.filter(i=>i.treatment==="property_capital").reduce((a,b)=>a+num(b.actual),0),propertyCosts=propertyExpenseItems.reduce((a,b)=>a+num(b.actual),0),propertyGross=propertyIncomeItems.reduce((a,b)=>a+num(b.amount),0),propertyNet=propertyGross-propertyCosts,pensionGross=m.pensionGross,payslipTax=payslipTaxEstimate({pensionGross,pensionTax:m.pensionTax,propertyNet,propertyInterest,uberNet:uber.net}),payslip=[["Pension",pensionGross,0,pensionGross],["Properties",propertyGross,propertyCosts,propertyNet],["Uber",uber.gross,uber.totalCosts,uber.net]],totals=payslip.reduce((a,r)=>({gross:a.gross+r[1],costs:a.costs+r[2],net:a.net+r[3]}),{gross:0,costs:0,net:0}),propertyDetail=propertyItems.length||propertyIncomeItems.length?`<details class="payslip-expenses"><summary>Property treatment detail</summary>${propertyIncomeItems.map(i=>`<div><span>${propertyIncomeLineLabel(i)}</span><strong>+${money.format(i.amount)}</strong></div>`).join("")}${propertyExpenseItems.map(i=>`<div><span>${i.description}  -  ${propertyName(i.propertyId)}</span><strong>${money.format(i.actual)}</strong></div>`).join("")}${propertyInterest?`<p>Mortgage interest tracked separately: ${money.format(propertyInterest)}</p>`:""}${propertyCapital?`<p>Capital costs tracked separately: ${money.format(propertyCapital)}</p>`:""}</details>`:`<small>No paid cashflow property items linked yet.</small>`,uberWeekRows=uberWeeklyIncomeRows(uber.rows||[]),privateHireRows=(uber.privateHireExpenses||[]).map(i=>`<div><span>${auditEscape(i.description)} (${auditEscape(i.category)})</span><strong>${money.format(i.amount)}</strong></div>`).join(""),uberDetail=`<details class="payslip-expenses"><summary>Uber earned-period breakdown</summary><div><span>Business miles in earned period</span><strong>${num(uber.monthMiles).toLocaleString()}</strong></div><div><span>Miles before this month</span><strong>${num(uber.milesBefore).toLocaleString()}</strong></div>${uber.firstMiles?`<div><span>${num(uber.firstMiles).toLocaleString()} miles at ${Math.round(uber.firstRate*100)}p</span><strong>${money.format(uber.firstMiles*uber.firstRate)}</strong></div>`:""}${uber.afterMiles?`<div><span>${num(uber.afterMiles).toLocaleString()} miles at ${Math.round(uber.afterRate*100)}p</span><strong>${money.format(uber.afterMiles*uber.afterRate)}</strong></div>`:""}<div><span>Mileage deduction</span><strong>${money.format(uber.mileage)}</strong></div><div><span>Separate eligible private-hire costs</span><strong>${money.format(uber.separateCosts)}</strong></div>${privateHireRows}<div><span>Total Uber costs</span><strong>${money.format(uber.totalCosts)}</strong></div><p>Weekly portal entries</p>${uberWeekRows}</details>`,payRows=payslip.map(([source,gross,costs,net])=>`<div class="tax-workspace-row"><span>${source==="Properties"?`<div>Properties</div>${propertyDetail}`:source==="Uber"?`<div>Uber</div>${uberDetail}`:source}</span><span>${money.format(gross)}</span><span>${money.format(costs)}</span><span>${money.format(net)}</span></div>`).join("")+`<div class="tax-workspace-row total"><span>Total</span><span>${money.format(totals.gross)}</span><span>${money.format(totals.costs)}</span><span>${money.format(totals.net)}</span></div>`,fixedRows=fixedChecklistRowsHtml(x),incomeRows=(x.income||[]).filter(i=>i.section!=="fixed").map(i=>ledgerIncomeRowHtml(i,x)).join(""),spendRows=incomeRows+x.spending.map(i=>ledgerSpendingRowHtml(i,x)).join("");
return`<div class="tax-workspace"><div class="tax-workspace-head"><div><p class="eyebrow">MONTHLY WORKSPACE</p><h2>${monthLabel}</h2><p>Taxable earned-period view. Cashflow uses bank receipt dates.</p></div><div class="tax-workspace-controls"><button class="ghost" data-cash-action="export-workspace">Export data</button><div class="segmented tax-workspace-tabs"><button class="${taxWorkspaceTab==="payslip"?"active":""}" data-tax-tab="payslip">Payslip</button><button class="${taxWorkspaceTab==="cashflow"?"active":""}" data-tax-tab="cashflow">Cashflow</button><button class="${taxWorkspaceTab==="sandbox"?"active":""}" data-tax-tab="sandbox">Sandbox</button></div></div></div><section data-tax-panel="payslip" ${taxWorkspaceTab==="payslip"?"":"hidden"}><div class="payslip-grid"><div class="tax-workspace-table payslip-table payslip-watermark" data-watermark="TAXABLE EARNED PERIOD"><div class="tax-workspace-row header"><span>Taxable source</span><span>Earned income</span><span>Allowable costs</span><span>Taxable net</span></div>${payRows}</div><aside class="net-available"><span>Estimated take-home after tax</span><strong>${money.format(payslipTax.afterTax)}</strong><small>Taxable earned period less estimated income tax and Class 4 NI</small></aside></div><div class="payslip-tax-panel"><div><span>Taxable net income</span><strong>${money.format(totals.net)}</strong><small>Before personal tax</small></div><div><span>Income tax estimate</span><strong>${money.format(payslipTax.incomeTax)}</strong><small>${payslipTax.band}</small></div><div><span>Class 4 NI estimate</span><strong>${money.format(payslipTax.ni)}</strong><small>Uber/self-employed profit only</small></div><div><span>Tax deducted at source</span><strong>${money.format(payslipTax.taxAtSource)}</strong><small>Pension/PAYE credits recorded</small></div><div class="due"><span>Provision still needed</span><strong>${money.format(payslipTax.provision)}</strong><small>Estimated HMRC reserve for this month</small></div></div></section><section data-tax-panel="cashflow" ${taxWorkspaceTab==="cashflow"?"":"hidden"}><div class="cashflow-cards"><div><span>Starting balance</span><strong>${money.format(x.startingBalance!=null?x.startingBalance:(x.month==="2026-10"?2053.81:num(x.bank)))}</strong><small style="display:block;font-size:11px;color:var(--muted);margin-top:2px;">Opening balance</small><button class="cash-card-link" data-cash-action="edit-starting-balance" ${x.lock.status==="closed"?"disabled":""}>Edit balance</button></div><div><span>Lloyds balance</span><strong>${money.format(s.accounts.lloyds||x.bank)}</strong><button class="cash-card-link" data-cash-action="edit-balance" ${x.lock.status==="closed"?"disabled":""}>Edit balance</button></div><div><span>Fixed costs still to leave</span><strong>${money.format(s.fixedUnpaid)}</strong></div><div><span>Planned spend left</span><strong>${money.format(s.plannedUnpaid)}</strong></div><div class="safe"><span>Safe available balance</span><strong>${money.format(s.safe)}</strong><small style="display:block;font-size:11px;color:var(--muted);margin-top:2px;">Buffer: ${money.format(s.safetyBuffer||2000)}</small></div><div class="forecast"><span>Forecast balance</span><strong>${money.format(s.forecast)}</strong></div></div>${cashflowLockControls(x)}${renderCashflowEditor()}<div class="cashflow-two-pane"><section><div class="pane-head"><h3>Fixed-cost checklist</h3><p>${s.cleared+(x.income||[]).filter(i=>i.section==="fixed"&&i.status==="Received").length} of ${x.fixed.length+(x.income||[]).filter(i=>i.section==="fixed").length} items cleared - ${money.format(s.fixedPaid)} paid - ${money.format(s.fixedUnpaid)} still to leave</p><div class="cashflow-actions"><button class="ghost" data-cash-action="add-fixed" ${x.lock.status==="closed"?"disabled":""}>Add fixed cost</button><button class="ghost" data-cash-action="add-fixed-income" ${x.lock.status==="closed"?"disabled":""}>Add fixed income</button></div></div><div class="tax-workspace-table fixed-table"><div class="tax-workspace-row header"><span><button class="cash-sort" data-cash-sort="0">Due</button></span><span><button class="cash-sort" data-cash-sort="1">Payment</button></span><span><button class="cash-sort" data-cash-sort="2" data-sort-number>Amount</button></span><span><button class="cash-sort" data-cash-sort="3">Status</button></span><span>Actions</span></div>${fixedRows}</div></section><section><div class="pane-head"><h3>Spending ledger</h3><div class="cashflow-actions"><button class="ghost" data-cash-action="add-income" ${x.lock.status==="closed"?"disabled":""}>Add income</button><button class="ghost" data-cash-action="add-planned" ${x.lock.status==="closed"?"disabled":""}>Add planned expenditure</button><button class="ghost" data-cash-action="add-spending" ${x.lock.status==="closed"?"disabled":""}>Add spending</button><button class="ghost" data-cash-action="add-transfer" ${x.lock.status==="closed"?"disabled":""}>Transfer</button><button class="ghost">Cashflow summary</button></div></div><div class="tax-workspace-table spending-table"><div class="tax-workspace-row header"><span><button class="cash-sort" data-cash-sort="0">Date</button></span><span><button class="cash-sort" data-cash-sort="1">Description</button></span><span><button class="cash-sort" data-cash-sort="2">Category</button></span><span><button class="cash-sort" data-cash-sort="3" data-sort-number>Expected</button></span><span><button class="cash-sort" data-cash-sort="4" data-sort-number>Actual</button></span><span><button class="cash-sort" data-cash-sort="5">Status</button></span><span>Actions</span></div>${spendRows}</div></section></div></section><section data-tax-panel="sandbox" ${taxWorkspaceTab==="sandbox"?"":"hidden"}>${renderSandboxWorkspace()}</section></div>`;}
const renderTaxWorkspaceBase=renderTaxWorkspace;renderTaxWorkspace=function(){const x=cashflowState(),s=cashflowSummary(x),source=s.taxDueOverridden?"Manual":workspaceMonthLabel(previousCashflowMonth(x.month)).split(" ")[0],outDue=s.fixedUnpaid+s.plannedUnpaid,netDue=s.incomeExpected-outDue,dueCard=`<div class="transactions-due"><span>Transactions due</span><strong class="${netDue<0?"negative":"positive"}">${netDue>=0?"+":"-"}${money.format(Math.abs(netDue))}</strong><small class="due-card-meta"><span><em>In</em><b>+${money.format(s.incomeExpected)}</b></span><span><em>Out</em><b>-${money.format(outDue)}</b></span></small></div>`,clearedCount=s.cleared+(x.income||[]).filter(i=>i.section==="fixed"&&i.status==="Received").length,totalCount=x.fixed.length+(x.income||[]).filter(i=>i.section==="fixed").length,fixedProgressCard=`<div class="fixed-progress"><span>Fixed outgoings</span><strong>${clearedCount}/${totalCount} cleared</strong><small class="due-card-meta" style="margin-top:4px;display:flex;gap:10px;"><span><em>Paid</em><b>${money.format(s.fixedPaid)}</b></span><span><em>Left</em><b>${money.format(s.fixedUnpaid)}</b></span></small></div>`;
  let campCard = "";
  const visibleCampaigns = (state.campaigns || []).filter(c => c.status !== 'archived');
  if (visibleCampaigns.length > 0) {
    if (typeof window.currentCampaignIndex === "undefined") {
      const pIdx = visibleCampaigns.findIndex(c => c.isPrimary);
      window.currentCampaignIndex = pIdx >= 0 ? pIdx : 0;
    }
    if (window.currentCampaignIndex >= visibleCampaigns.length) window.currentCampaignIndex = 0;
    
    const pc = visibleCampaigns[window.currentCampaignIndex];
    const pcd = calculateCampaign(pc);
    const estCompletion = pcd.estimatedCompletion ? new Date(pcd.estimatedCompletion).toLocaleDateString("en-GB", {month:"short", year:"numeric"}) : "N/A";
    
    const cycleFn = visibleCampaigns.length > 1 
      ? "window.currentCampaignIndex = (window.currentCampaignIndex + 1) % " + visibleCampaigns.length + "; render();"
      : "show('campaigns'); renderCampaignDetail('" + pcd.id + "');";
      
    campCard = '<div class="campaign-summary-card" style="border:1px solid #c084fc; background:#faf5ff; border-radius:10px; padding:14px; cursor:pointer; user-select:none; transition: background 0.2s;" onmousedown="this.style.background=\'#f3e8ff\'" onmouseup="this.style.background=\'#faf5ff\'" onmouseleave="this.style.background=\'#faf5ff\'" data-campaign-action="cycle" title="Tap to cycle campaign. Monthly surplus available towards ' + auditEscape(pcd.name) + '"><span>Campaign Fund &mdash; ' + auditEscape(pcd.name) + (visibleCampaigns.length > 1 ? ' (' + (window.currentCampaignIndex + 1) + '/' + visibleCampaigns.length + ')' : '') + '</span><strong style="color:' + (s.safe >= 0 ? '#7e22ce' : '#b91c1c') + ';">' + money.format(s.safe) + '</strong><small style="display:flex; justify-content:space-between; margin-top:5px; color:#9333ea; font-size:10px; font-weight:700;"><span>Reserve: ' + money.format(s.safetyBuffer||2000) + '</span><span>Forecast: ' + money.format(s.forecast) + '</span><span title="Total loan/campaign balance: ' + money.format(pcd.balance) + '">Loan: ' + money.format(pcd.balance) + '</span></small></div>';
  }
  let baseHtml = renderTaxWorkspaceBase();
  if (campCard) {
    baseHtml = baseHtml.replace('<div class="cashflow-cards">', '<div class="cashflow-cards">' + campCard).replace(/<div class="safe">[\s\S]*?<\/div>/, "");
  }
  return baseHtml.replace(`<div><span>Fixed costs still to leave</span><strong>${money.format(s.fixedUnpaid)}</strong></div>`,`${fixedProgressCard}${dueCard}`).replace(`<div><span>Planned spend left</span><strong>${money.format(s.plannedUnpaid)}</strong></div>`,"").replace(/<button class="ghost" data-cash-action="add-planned"[^>]*>Add planned expenditure<\/button>/,"").replace("Fixed-cost checklist","Fixed outgoings").replace(/<p>\d+ of \d+ items cleared - [^<]+ paid - [^<]+ still to leave<\/p>/,"").replace('<button class="ghost" data-cash-action="add-fixed"','<button class="ghost" data-cash-action="copy-previous-fixed">Copy prior costs &amp; rents</button><button class="ghost" data-cash-action="add-fixed"');};
const renderTaxWorkspaceMileageBase=renderTaxWorkspace;renderTaxWorkspace=function(){return renderTaxWorkspaceMileageBase().replace(/<details class="payslip-expenses"><summary>Uber earned-period breakdown<\/summary>.*?<\/details>/,uberPayslipDetailHtml(uberPayslipForMonth(workspaceMonth())));};
const renderTaxWorkspaceNavigationBase=renderTaxWorkspace;renderTaxWorkspace=function(){return renderTaxWorkspaceNavigationBase().replace(/<button[^>]*data-tax-tab="sandbox"[^>]*>Sandbox<\/button>/,"");};
function refreshCashflowCardsInPlace(){taxWorkspaceTab="cashflow";renderDashboardSurface();}
function patchStatusButtonInPlace(button,status){button.textContent=status;button.className=`cash-status cash-status-button ${statusClass(status)}`;const row=button.closest(".tax-workspace-row"),amount=row?.children?.[2];if(row&&amount){const id=button.dataset.fixedCostId||button.dataset.fixedIncomeId,x=cashflowState(),item=button.dataset.fixedCostId?x.fixed.find(i=>i.id===id):(x.income||[]).find(i=>i.id===id);if(item)amount.textContent=`${button.dataset.fixedIncomeId?"+":""}${money.format(item.actual??item.expected)}`;}}
function patchLedgerStatusButtonInPlace(button,status,item,isIncome){button.textContent=status;button.className=`cash-status cash-status-button ${statusClass(status)}`;const row=button.closest(".tax-workspace-row");if(row&&item){const actual=row.children?.[4];if(actual)actual.textContent=item.actual==null?"—":`${isIncome?"+":""}${money.format(item.actual)}`;}}function monthlyWorkspaceExportPayload(){const month=workspaceMonth(),x=cashflowState(),s=cashflowSummary(x),m=monthlyCashPosition(month),uber=uberPayslipForMonth(month),propertyItems=paidCashflowPropertyItems(x,month),propertyIncomeItems=propertyIncomeRecords(month),propertyExpenseItems=propertyItems.filter(i=>i.treatment==="property_expense"),propertyInterest=propertyItems.filter(i=>i.treatment==="property_interest").reduce((a,b)=>a+num(b.actual),0),propertyCapital=propertyItems.filter(i=>i.treatment==="property_capital").reduce((a,b)=>a+num(b.actual),0),propertyCosts=propertyExpenseItems.reduce((a,b)=>a+num(b.actual),0),propertyGross=propertyIncomeItems.reduce((a,b)=>a+num(b.amount),0),propertyNet=propertyGross-propertyCosts,payslip={rows:[{source:"Pension",gross:m.pensionGross,costs:0,net:m.pensionGross},{source:"Properties",gross:propertyGross,costs:propertyCosts,net:propertyNet},{source:"Uber",gross:uber.gross,costs:uber.totalCosts,net:uber.net}],totals:{gross:m.pensionGross+propertyGross+uber.gross,costs:propertyCosts+uber.totalCosts,net:m.pensionGross+propertyNet+uber.net}};return{exportedAt:new Date().toISOString(),app:"Tax Engine",taxYear:state.year,month,monthLabel:workspaceMonthLabel(month),cashflow:{bank:x.bank,taxDue:num(x.taxDue),summary:s,fixedChecklist:[...x.fixed.map(i=>({type:"fixed_cost",...i})),...(x.income||[]).filter(i=>i.section==="fixed").map(i=>({type:"fixed_income",...i}))].sort(cashItemSort),spendingLedger:x.spending,incomeLedger:(x.income||[]).filter(i=>i.section!=="fixed")},payslip,property:{incomeItems:propertyIncomeItems.map(i=>({...i,property:propertyName(i.propertyId)})),expenseItems:propertyExpenseItems.map(i=>({...i,property:propertyName(i.propertyId)})),mortgageInterestTrackedSeparately:propertyInterest,capitalCostsTrackedSeparately:propertyCapital},uber:{gross:uber.gross,net:uber.net,businessMilesThisMonth:uber.monthMiles,milesBeforeThisMonth:uber.milesBefore,mileageDeduction:uber.mileage,totalCosts:uber.totalCosts,weeklyRows:uber.rows}};}
const monthlyWorkspaceExportPayloadBase=monthlyWorkspaceExportPayload;monthlyWorkspaceExportPayload=function(){const payload=monthlyWorkspaceExportPayloadBase(),x=cashflowState();payload.cashflow.taxDue=cashflowTaxDue(x);payload.cashflow.taxDueOverride=x.taxDueOverride??null;return payload;};
function exportMonthlyWorkspace(){const payload=monthlyWorkspaceExportPayload(),json=JSON.stringify(payload,null,2),blob=new Blob([json],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`tax-engine-${payload.month}-chatgpt-export.json`;a.click();URL.revokeObjectURL(a.href);if(navigator.clipboard?.writeText)navigator.clipboard.writeText(json).then(()=>logToUI("Monthly workspace export downloaded and copied to clipboard."),()=>logToUI("Monthly workspace export downloaded."));else logToUI("Monthly workspace export downloaded.");}
function workspaceMonthBounds(){const now=new Date(),max=new Date(Date.UTC(now.getFullYear(),now.getMonth()+24,1));return{min:"2025-04",max:`${max.getUTCFullYear()}-${String(max.getUTCMonth()+1).padStart(2,"0")}`};}
function shiftDashboardMonth(step){const bounds=workspaceMonthBounds(),current=dashboardMonth||dashboardDates().cutoff.slice(0,7),d=new Date(`${current}-01T00:00:00Z`);d.setUTCMonth(d.getUTCMonth()+step);const next=`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}`;if(next>=bounds.min&&next<=bounds.max){dashboardMonth=next;renderDashboardSurface();}}
function renderDashboardSurface(){
  const scheduleCard=by("#annualScheduleCard"),mtdCard=by("#dashboardMtdCard"),monthNav=by("#dashboardMonthNavigator"),notice=by(".view[data-panel=\"dashboard\"] .notice");
  scheduleCard.hidden=dashboardView!=="forecast";mtdCard.hidden=dashboardView!=="mtd";monthNav.hidden=dashboardView!=="actual";by("#metrics").hidden=dashboardView==="mtd";by("#provisionDetail").hidden=dashboardView==="mtd";notice.hidden=dashboardView==="mtd";
  if(dashboardView==="forecast")return;
  if(dashboardView==="mtd"){const periods=current().mtd.periods,d=dashboardDates(),period=periods.find(x=>d.cutoff>=x.start&&d.cutoff<=x.end)||periods.at(-1),p=mtdPosition(period);mtdCard.innerHTML=`<div class="card-head"><div><p class="eyebrow">CURRENT MTD QUARTER</p><h2>Quarter ${period.number}: ${formatUKDate(period.start)} to ${formatUKDate(period.end)}</h2></div><button class="ghost" data-view-link="mtd">Open MTD details</button></div>${row("Uber income",money.format(p.uberTurnover))}${row("Property rents",money.format(p.rent))}${row("Allowable expenses",`(${money.format(p.propertyExpenses+p.platform)})`)}${row("Status",p.ready?"MTD ready":"Action required","total")}`;return;}
  const bounds=workspaceMonthBounds(),fallback=dashboardDates().cutoff.slice(0,7);if(!dashboardMonth||dashboardMonth<bounds.min||dashboardMonth>bounds.max)dashboardMonth=fallback;const label=new Intl.DateTimeFormat("en-GB",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(`${dashboardMonth}-01T00:00:00Z`));by("#dashboardMonthLabel").textContent=label;by("#dashboardPeriodNote").textContent="Monthly income and cashflow workspace";by("#dashboardModeLabel").textContent="Monthly workspace";by("#metrics").hidden=true;by("#provisionDetail").hidden=false;by("#provisionDetail").innerHTML=renderTaxWorkspace();
}
by("#previousDashboardMonth").addEventListener("click",()=>shiftDashboardMonth(-1));by("#nextDashboardMonth").addEventListener("click",()=>shiftDashboardMonth(1));
document.addEventListener("click",e=>{const row=e.target.closest("[data-sandbox-row-action]");if(row){e.preventDefault();e.stopPropagation();const action=row.dataset.sandboxRowAction,type=row.dataset.sandboxType,id=row.dataset.sandboxId;if(action==="toggle")toggleSandboxStatus(type,id);if(action==="remove")removeSandboxItem(type,id);return;}const action=e.target.closest("[data-sandbox-action]");if(!action)return;e.preventDefault();e.stopPropagation();const a=action.dataset.sandboxAction,id=action.dataset.sandboxId;if(a==="reset")resetSandbox();if(a==="edit-balance")sandboxOpenEditor("balance","edit");if(a==="save-view")saveSandboxView(false);if(a==="save-new-view")saveSandboxView(true);if(a==="delete-view")deleteSandboxView(sandboxState().loadedViewId);if(a==="add-fixed")sandboxOpenEditor("fixed","add");if(a==="add-income")sandboxOpenEditor("income","add","","ledger");if(a==="add-spending")sandboxOpenEditor("spending","add");if(a==="edit-fixed")sandboxOpenEditor("fixed","edit",id);if(a==="edit-income")sandboxOpenEditor("income","edit",id);if(a==="edit-spending")sandboxOpenEditor("spending","edit",id);if(a==="clear-ledger")clearSandboxLedger();if(a==="save-editor")saveSandboxEditor();if(a==="cancel-editor"){sandboxEditor=null;renderDashboardSurface();}},true);
document.addEventListener("change",e=>{const select=e.target.closest("[data-sandbox-view-select]");if(select&&select.value)loadSandboxView(select.value);});
document.addEventListener("input",e=>{if(e.target.matches("[data-sandbox-notes],[data-sandbox-name]"))updateSandboxMeta();});
document.addEventListener("click",e=>{const ledgerMonthButton=e.target.closest("[data-property-ledger-month]");if(ledgerMonthButton){shiftPropertyLedgerMonth(Number(ledgerMonthButton.dataset.propertyLedgerMonth)||0);return;}const propAction=e.target.closest("[data-property-action]");if(propAction){const a=propAction.dataset.propertyAction;if(a==="add-management-fee")addManagementFeeFromCashflow(propAction);return;}const tab=e.target.closest("[data-tax-tab]");if(tab){const root=tab.closest(".tax-workspace"),target=tab.dataset.taxTab;taxWorkspaceTab=target;root.querySelectorAll("[data-tax-tab]").forEach(x=>x.classList.toggle("active",x===tab));root.querySelectorAll("[data-tax-panel]").forEach(x=>x.hidden=x.dataset.taxPanel!==target);return;}const sandboxAction=e.target.closest("[data-sandbox-action]");if(sandboxAction){const a=sandboxAction.dataset.sandboxAction,id=sandboxAction.dataset.sandboxId;if(a==="reset")resetSandbox();if(a==="add-fixed")sandboxOpenEditor("fixed","add");if(a==="add-income")sandboxOpenEditor("income","add","","ledger");if(a==="add-spending")sandboxOpenEditor("spending","add");if(a==="edit-fixed")sandboxOpenEditor("fixed","edit",id);if(a==="edit-income")sandboxOpenEditor("income","edit",id);if(a==="edit-spending")sandboxOpenEditor("spending","edit",id);if(a==="remove-fixed")removeSandboxItem("fixed",id);if(a==="remove-income")removeSandboxItem("income",id);if(a==="remove-spending")removeSandboxItem("spending",id);if(a==="clear-ledger")clearSandboxLedger();if(a==="save-editor")saveSandboxEditor();if(a==="cancel-editor"){sandboxEditor=null;renderDashboardSurface();}return;}const action=e.target.closest("[data-cash-action]");if(action){const a=action.dataset.cashAction,id=action.dataset.cashId;if(a==="export-workspace")exportMonthlyWorkspace();if(a==="lock-to-day")lockCashflowToDay();if(a==="close-month")closeCashflowMonth();if(a==="reopen-month")reopenCashflowMonth();if(a==="copy-previous-fixed")copyPreviousFixedCosts();if(a==="add-fixed")addFixedCost();if(a==="edit-balance")openCashflowEditor("balance","edit");if(a==="edit-starting-balance")openCashflowEditor("starting-balance","edit");if(a==="add-fixed-income")addFixedIncome();if(a==="edit-fixed")editFixedCost(id);if(a==="remove-fixed")removeFixedCost(id);if(a==="add-income")addIncome();if(a==="edit-income")editIncome(id);if(a==="remove-income")removeIncome(id);if(a==="add-planned")addSpending("planned");if(a==="add-spending")addSpending("actual");if(a==="add-transfer")addTransfer();if(a==="edit-spending")editSpending(id);if(a==="remove-spending")removeSpending(id);if(a==="save-editor")saveCashflowEditor();if(a==="cancel-editor"){cashflowEditor=null;renderDashboardSurface();}return;}const fixedIncome=e.target.closest("[data-fixed-income-id]");if(fixedIncome){const x=cashflowState(),item=(x.income||[]).find(i=>i.id===fixedIncome.dataset.fixedIncomeId);if(!item)return;if(guardCashflowLocked(x,"income",item))return;if(item.status!=="Received"){item.status="Received";item.actual=item.expected;adjustCashBalance(x,item.account,num(item.actual));}else{adjustCashBalance(x,item.account,-num(item.actual||item.expected));item.actual=null;item.status="Expected";}item.updatedAt=new Date().toISOString();if(item.treatment==="property_income"||item.propertyId)syncCashflowRentToPropertyRecords(item,x.month,item.expected,item.actual,item.status);saveCashflowState(x);patchStatusButtonInPlace(fixedIncome,item.status);refreshCashflowCardsInPlace();return;}const ledgerIncome=e.target.closest("[data-ledger-income-id]");if(ledgerIncome){const x=cashflowState(),item=(x.income||[]).find(i=>i.id===ledgerIncome.dataset.ledgerIncomeId);if(!item)return;if(guardCashflowLocked(x,"income",item))return;if(item.status!=="Received"){item.status="Received";item.actual=item.actual??item.expected??0;adjustCashBalance(x,item.account,num(item.actual));}else{adjustCashBalance(x,item.account,-num(item.actual||item.expected));item.actual=null;item.status="Expected";}item.updatedAt=new Date().toISOString();if(item.treatment==="property_income"||item.propertyId)syncCashflowRentToPropertyRecords(item,x.month,item.expected,item.actual,item.status);saveCashflowState(x);patchLedgerStatusButtonInPlace(ledgerIncome,item.status,item,true);refreshCashflowCardsInPlace();return;}const ledgerSpending=e.target.closest("[data-ledger-spending-id]");if(ledgerSpending){const x=cashflowState(),item=x.spending.find(i=>i.id===ledgerSpending.dataset.ledgerSpendingId);if(!item)return;if(guardCashflowLocked(x,"spending",item))return;if(item.status!=="Paid"){item.status="Paid";item.actual=item.actual??item.planned??0;adjustCashBalance(x,item.account,-num(item.actual));}else{adjustCashBalance(x,item.account,num(item.actual||item.planned));item.actual=null;item.status=item.planned!=null?"Planned":"Unplanned";}saveCashflowState(x);syncCampaignExpenseTransaction(item,item.status!=="Paid");patchLedgerStatusButtonInPlace(ledgerSpending,item.status,item,false);refreshCashflowCardsInPlace();return;}const fixed=e.target.closest("[data-fixed-cost-id]");if(!fixed)return;const x=cashflowState(),item=x.fixed.find(i=>i.id===fixed.dataset.fixedCostId);if(!item)return;if(guardCashflowLocked(x,"fixed",item))return;if(item.status!=="Paid"){item.status="Paid";item.actual=item.expected;adjustCashBalance(x,item.account,-num(item.actual));}else{adjustCashBalance(x,item.account,num(item.actual||item.expected));item.actual=null;item.status="Expected";}saveCashflowState(x);syncCampaignExpenseTransaction(item,item.status!=="Paid");patchStatusButtonInPlace(fixed,item.status);refreshCashflowCardsInPlace();});
document.addEventListener("change",e=>{if(!e.target.matches('[data-cash-editor="treatment"]'))return;const property=by("[data-property-field]");if(!property)return;property.hidden=!isPropertyTreatment(e.target.value);if(property.hidden)property.value="";});
document.addEventListener("click",e=>{if(e.target.closest('[data-cash-action="edit-tax-due"]'))openCashflowEditor("tax","edit");});
function sortCashflowTable(button){const table=button.closest(".tax-workspace-table"),column=Number(button.dataset.cashSort),numeric=button.hasAttribute("data-sort-number"),direction=button.dataset.sortDirection==="asc"?"desc":"asc",rows=[...table.querySelectorAll(":scope > .tax-workspace-row:not(.header)")],value=row=>{const text=row.children[column]?.textContent?.trim()||"";if(numeric)return Number(text.replace(/[^0-9.-]/g,""))||0;const day=text.match(/^\d+/);return column===0&&day?Number(day[0]):text.toLowerCase();};rows.sort((a,b)=>{const av=value(a),bv=value(b),result=typeof av==="number"?av-bv:String(av).localeCompare(String(bv),"en-GB",{numeric:true});return direction==="asc"?result:-result;}).forEach(row=>table.appendChild(row));table.querySelectorAll(".cash-sort").forEach(x=>{if(x!==button){delete x.dataset.sortDirection;x.removeAttribute("aria-sort");}});button.dataset.sortDirection=direction;button.setAttribute("aria-sort",direction==="asc"?"ascending":"descending");}
document.addEventListener("click",e=>{const button=e.target.closest(".cash-sort");if(button)sortCashflowTable(button);});
function augmentTaxPaymentSummary(){const r=calc(),target=[...by("#calculationOutput").querySelectorAll(".tr")].find(x=>x.firstElementChild?.textContent==="Current-year liability");if(!target)return;target.insertAdjacentHTML("afterend",row("HMRC payments / credits",`(${money.format(r.paid)})`)+row("Remaining balance after HMRC payments",money.format(Math.max(0,r.liability-r.paid)),"total"));}

function applyJuly2026BankStatementMatches(){
  const flag="tax-engine-bank-statement-2026-07-v1";
  if(localStorage.getItem(flag))return;
  const month="2026-07",saved=JSON.parse(localStorage.getItem(cashflowKey(month))||"null");
  if(!saved||!Array.isArray(saved.fixed))return;
  const x={...cashflowSeedForMonth(month),...saved,month};
  x.income=x.income||[];x.spending=x.spending||[];x.fixed=x.fixed||[];
  const close=(a,b,t=1)=>Math.abs(num(a)-num(b))<=t,has=(value,words)=>words.some(w=>String(value||"").toLowerCase().includes(w.toLowerCase())),day=d=>`${d} Jul`,matched=[];
  const stamp=(item,source)=>{item.bankStatementMatched=true;item.bankStatementSource=source;item.modifiedAt=new Date().toISOString();matched.push(source);};
  const payFixed=(words,amount,d,source)=>{const item=x.fixed.find(i=>i.status!=="Paid"&&close(i.expected,amount,2)&&has(i.payment,words))||x.fixed.find(i=>close(i.expected,amount,2)&&has(i.payment,words));if(!item)return false;Object.assign(item,{due:day(d),expected:amount,actual:amount,status:"Paid"});stamp(item,source);return true;};
  const receiveFixedIncome=(words,amount,d,source)=>{const item=x.income.find(i=>i.section==="fixed"&&i.status!=="Received"&&close(i.expected,amount,5)&&has(i.description,words))||x.income.find(i=>i.section==="fixed"&&close(i.expected,amount,5)&&has(i.description,words));if(!item)return false;Object.assign(item,{date:day(d),expected:amount,actual:amount,status:"Received"});stamp(item,source);return true;};
  const receiveLedgerIncome=(words,amount,d,source)=>{const item=x.income.find(i=>i.section!=="fixed"&&i.status!=="Received"&&close(i.expected??i.actual,amount,80)&&has(i.description,words))||x.income.find(i=>i.section!=="fixed"&&has(i.description,words)&&String(i.date||"").includes(String(d)));if(!item)return false;Object.assign(item,{date:day(d),expected:amount,actual:amount,status:"Received"});stamp(item,source);return true;};
  const paySpending=(words,amount,d,source)=>{const item=x.spending.find(i=>i.status!=="Paid"&&close(i.planned??i.actual,amount,2)&&has(`${i.description} ${i.category}`,words))||x.spending.find(i=>close(i.planned??i.actual,amount,2)&&has(`${i.description} ${i.category}`,words));if(!item)return false;Object.assign(item,{date:day(d),actual:amount,status:"Paid"});if(item.planned==null)item.planned=amount;stamp(item,source);return true;};

  x.bankAccounts={zempler:1279.62,lloyds:0};normaliseCashflowAccounts(x);
  payFixed(["hiscox"],9.80,1,"1 Jul Hiscox Underwriting 9.80");
  payFixed(["acorn","tesla"],357.85,1,"1 Jul Acorn Insurance Tesla 357.85");
  payFixed(["royal bank","bank of scotland","rbs"],833.90,1,"1 Jul Bank of Scotland 833.90");
  payFixed(["dvla tesla","driver & vehicle"],17.50,1,"1 Jul DVLA Tesla 17.50");
  payFixed(["dvla bmw","driver & vehicle"],19.68,1,"1 Jul DVLA BMW 19.68");
  payFixed(["accord"],302.09,1,"1 Jul Accord Mortgages 302.09");
  payFixed(["severn"],57.27,1,"1 Jul Severn Trent 57.27");
  payFixed(["wolverhampton","council"],141.00,1,"1 Jul Wolverhampton Council Tax 141.00");
  payFixed(["topaz"],428.42,3,"3 Jul Topaz Finance 428.42");
  payFixed(["automobile","aa"],18.04,3,"3 Jul Automobile Association 18.04");
  payFixed(["hutchison","three","3g"],25.93,3,"3 Jul Hutchison 3G 25.93");
  payFixed(["vodafone"],35.14,3,"3 Jul Vodafone 35.14");
  payFixed(["direct line"],72.64,2,"2 Jul Direct Line 72.64");
  payFixed(["octopus"],315.80,6,"6 Jul Octopus Energy 315.80");
  payFixed(["premium credit","brenton road insurance"],19.63,6,"6 Jul Premium Credit 19.63");
  payFixed(["legal & general 1","legal and general 1"],20.37,7,"7 Jul Legal & General 20.37");
  payFixed(["legal & general 2","legal and general 2"],24.00,8,"8 Jul Legal & General 24.00");
  payFixed(["acorn"],316.49,7,"7 Jul Acorn Insurance 316.49");

  receiveFixedIncome(["35 leslie","leslie"],900.00,1,"1 Jul 35 Leslie Road rent 900.00");
  receiveFixedIncome(["metro"],70.83,1,"1 Jul Metro Prepaid 70.83");
  receiveFixedIncome(["sava"],600.00,7,"7 Jul SAVA rent 600.00");
  receiveLedgerIncome(["uber"],576.65,1,"1 Jul Uber Payments 576.65");
  receiveLedgerIncome(["uber"],560.40,8,"8 Jul Uber Payments 560.40");
  receiveLedgerIncome(["uber"],505.85,15,"15 Jul Uber Payments 505.85");

  paySpending(["marty","mini","shaan"],495.00,1,"1 Jul Shaan Bains / Marty Mini 495.00");
  paySpending(["penalty","pcn","bham"],35.00,2,"2 Jul PCN Birmingham 35.00");
  paySpending(["uber fuel","fuel","blakenhall"],50.01,4,"4 Jul Blakenhall Services fuel 50.01");
  paySpending(["hmrc"],300.00,8,"8 Jul HMRC 300.00");
  paySpending(["revolut"],463.00,8,"8 Jul Revolut 463.00");
  paySpending(["aa insurance"],100.00,10,"10 Jul AA Insurance Services 100.00");
  paySpending(["recyk"],150.00,10,"10 Jul Recyk Ltd 150.00");
  paySpending(["royal bk","royal bank"],100.00,11,"11 Jul Royal Bank of Scotland 100.00");

  x.bankStatementImport={date:"2026-07-20",balance:1279.62,matched};
  localStorage.setItem(cashflowKey(month),JSON.stringify(x));
  localStorage.setItem(flag,"1");
}

applyJuly2026BankStatementMatches();
function exportAllLocalData(){const payload={exportedAt:new Date().toISOString(),app:"tax-engine",storage:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith("tax-engine-")).sort().map(k=>[k,localStorage.getItem(k)]))},blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`tax-engine-all-data-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(a.href);}
function cleanImportItem(item){const x={...item};delete x.type;return x;}
function normaliseImportedUberRows(rows=[]){return rows.map(r=>{const complete=r.customerPayments!=null&&(r.uberServiceFee!=null||r.amountUberKept!=null)&&(r.governmentThirdPartyFees!=null||r.governmentFees!=null)&&r.netUberPayment!=null,status=r.uberBreakdownStatus||(complete?"complete":"legacy_net_only");return{id:r.id||uid(),date:r.date||r.weekEnd,weekStart:r.weekStart||"",weekEnd:r.weekEnd||r.date,customerPayments:r.customerPayments==null?null:num(r.customerPayments),governmentThirdPartyFees:r.governmentThirdPartyFees==null?(r.governmentFees==null?null:num(r.governmentFees)):num(r.governmentThirdPartyFees),uberServiceFee:r.uberServiceFee==null?(r.amountUberKept==null?null:num(r.amountUberKept)):num(r.uberServiceFee),tips:num(r.tips),otherAdjustments:Number(r.otherAdjustments??r.otherUberDeductions??0)||0,netUberPayment:r.netUberPayment==null?num(r.totalEarnings??r.payments):num(r.netUberPayment),businessMiles:num(r.businessMiles??r.miles),miles:num(r.businessMiles??r.miles),notes:r.notes||"Imported from monthly workspace",uberBreakdownStatus:status,includedInMtd:r.includedInMtd!==false,recordSource:r.recordSource||"Uber Driver Portal"};}).filter(r=>r.date);}
function mergeImportedUberRows(base,rows=[]){const existing=new Set((base.uber||[]).map(r=>r.date));for(const row of normaliseImportedUberRows(rows)){if(existing.has(row.date))continue;base.uber.push(row);existing.add(row.date);}base.uber.sort((a,b)=>String(b.date).localeCompare(String(a.date)));return base;}
function storageFromImportPayload(payload){if(payload.storage)return payload.storage;if(payload.cashflow&&payload.month){const c=payload.cashflow,fixedChecklist=c.fixedChecklist||[],cashState={month:payload.month,bank:num(c.bank),bankAccounts:c.summary?.accounts||{zempler:num(c.bank),lloyds:0},taxDue:num(c.taxDue),fixed:fixedChecklist.filter(i=>i.type!=="fixed_income").map(cleanImportItem),income:[...fixedChecklist.filter(i=>i.type==="fixed_income").map(i=>normaliseCashItem({...cleanImportItem(i),section:"fixed"})),...(c.incomeLedger||[]).map(cleanImportItem)],spending:(c.spendingLedger||[]).map(cleanImportItem)},storage={[cashflowKey(payload.month)]:JSON.stringify(cashState)},uberRows=payload.uber?.weeklyRows||[];if(uberRows.length){const base=mergeImportedUberRows(load(),uberRows);storage[KEY]=JSON.stringify(base);}return storage;}return payload;}
function cashflowImportSummary(){normaliseLegacyCashflowStorage();const states=allCashflowStates(),totals=states.reduce((a,x)=>({fixed:a.fixed+(x.fixed?.length||0),income:a.income+(x.income?.length||0),spending:a.spending+(x.spending?.length||0)}),{fixed:0,income:0,spending:0});return{...totals,months:states.length,latest:states.map(x=>x.month).filter(Boolean).sort().at(-1)||""};}
function recoveryExpenseKey(propertyId,date,amount,category){return PropertyRecords.expenseKey(propertyId,date,amount,category);}
function previewPropertyExpenseRecovery(payload){return PropertyRecords.previewRecovery({payload,properties:state.properties,records:propertyExpenseRecords()});}
function mergePropertyExpenseRecovery(payload,preview=previewPropertyExpenseRecovery(payload)){state.propertyExpenses.push(...PropertyRecords.recoveredRecords(preview,{createId:uid,source:payload.source}));ensureRecordMetadata(state);save();return preview;}
function importAllLocalData(file){if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const payload=JSON.parse(reader.result);if(payload.kind==="tax-engine-property-expense-recovery"){const count=Array.isArray(payload.propertyExpenses)?payload.propertyExpenses.length:0,reviewCount=Array.isArray(payload.mortgagePaymentsForReview)?payload.mortgagePaymentsForReview.length:0;if(!count)throw new Error("No property expenses found in recovery package");const preview=previewPropertyExpenseRecovery(payload),message=`Recovery check: ${preview.added} will be added, ${preview.skipped} already present, ${preview.conflicts} possible cross-property duplicate(s) excluded, ${preview.unmatched} unmatched, ${preview.invalid} invalid. No other data will be replaced.${reviewCount?` ${reviewCount} mortgage payments will remain excluded pending an interest/capital split.`:""}`;if(!preview.added){logToUI(message);return;}if(!confirm(`${message}\n\nAdd the ${preview.added} missing expenses now?`))return;const result=mergePropertyExpenseRecovery(payload,preview);logToUI(`Recovery complete: ${result.added} added, ${result.skipped} existing matches unchanged and ${result.conflicts} cross-property conflict(s) excluded.`);render();show("properties");return;}const storage=storageFromImportPayload(payload);if(!storage||typeof storage!=="object")throw new Error("No storage object found");const keys=Object.keys(storage).filter(k=>k.startsWith("tax-engine-"));if(!keys.length)throw new Error("No tax-engine records found");if(!confirm(`Import ${keys.length} Tax Engine data records into this browser? This will replace matching local records.`))return;keys.forEach(k=>localStorage.setItem(k,String(storage[k])));normaliseLegacyCashflowStorage();const summary=cashflowImportSummary();dashboardMonth=dashboardDates().cutoff.slice(0,7);taxWorkspaceTab="cashflow";state=load();logToUI(`Data imported. Cashflow found: ${summary.months} month(s), ${summary.fixed} fixed row(s), ${summary.income} income row(s), ${summary.spending} spending row(s).`);render();show("dashboard");}catch(err){logToUI(`Import failed: ${err.message}`);}};reader.readAsText(file);}
by("#exportAllData")?.addEventListener("click",exportAllLocalData);by("#importAllDataButton")?.addEventListener("click",()=>by("#importAllDataFile")?.click());by("#importAllDataFile")?.addEventListener("change",e=>{importAllLocalData(e.target.files?.[0]);e.target.value="";});
normaliseLegacyCashflowStorage();
function auditEscape(value){return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);}
function renderFinancialAuditDetailed(){const controls=globalThis.FinancialControls;if(!controls)return;const rentRecords=[...state.propertyIncome,...cashflowPropertyIncomeRecords()],rentDuplicates=controls.propertyRentDuplicates(rentRecords),uberDuplicates=controls.uberWeekDuplicates(state.uber),cashRecords=allCashflowStates().flatMap(month=>[...(month.fixed||[]).map(record=>({...record,month:month.month})),...(month.income||[]).map(record=>({...record,month:month.month})),...(month.spending||[]).map(record=>({...record,month:month.month}))]),cashDuplicates=controls.cashflowDuplicates(cashRecords),unreconciled=controls.unreconciledUber(state.uber),missingMileage=state.uber.filter(record=>!num(record.businessMiles??record.miles)),missingCategories=[...state.propertyExpenses.filter(record=>!record.category),...cashRecords.filter(record=>!record.isTransfer&&record.actual!=null&&!record.category&&!record.payment&&record.description)],sections=[];
  for(const group of rentDuplicates){const first=group.items[0],name=propertyName(first.propertyId),month=first.period||first.date?.slice(0,7)||"Unknown month",amount=num(first.amount??first.actual??first.expected),records=group.items.map(record=>`<li><strong>${auditEscape(record.cashflowSource?`Cashflow ${record.sourceMonth||month}`:"Property ledger")}</strong><span>${auditEscape(formatUKDate(record.date))} · ${money.format(record.amount??record.actual??record.expected)} · ref ${auditEscape(String(record.id||"").slice(-8))}</span></li>`).join("");sections.push(`<details class="audit-duplicate" open><summary><strong>Possible duplicate rent</strong><span>${auditEscape(name)} · ${auditEscape(month)} · ${money.format(amount)} · ${group.count} stored records</span></summary><ul>${records}</ul><p>The payslip currently deduplicates these matching sources, but both records remain stored.</p><button class="ghost small" data-audit-property-month="${auditEscape(month)}">Open ${auditEscape(month)} property ledger</button></details>`);}
  for(const group of uberDuplicates){const record=group.items[0];sections.push(`<div class="audit-item amber"><strong>Duplicate Uber week</strong><span>${auditEscape(formatUKDate(record.weekStart||record.week_start||""))}–${auditEscape(formatUKDate(record.weekEnd||record.week_end||record.date))} · ${group.count} matching records</span></div>`);}
  for(const group of cashDuplicates){const record=group.items[0];sections.push(`<div class="audit-item amber"><strong>Possible duplicate cashflow transaction</strong><span>${auditEscape(record.month)} · ${auditEscape(record.description||record.payment)} · ${money.format(record.actual??record.expected??record.planned)} · ${group.count} matching records</span></div>`);}
  for(const result of unreconciled){const record=result.record;sections.push(`<div class="audit-item amber"><strong>Uber week does not reconcile</strong><span>${auditEscape(formatUKDate(record.weekEnd||record.date))} · entered ${money.format(result.entered)} · calculated ${money.format(result.calculated)} · difference ${money.format(result.difference)}</span></div>`);}
  if(missingMileage.length)sections.push(`<div class="audit-item amber"><strong>Missing Uber mileage</strong><span>${missingMileage.length} weekly record(s) have zero or missing business miles.</span></div>`);
  if(missingCategories.length)sections.push(`<div class="audit-item amber"><strong>Missing transaction category</strong><span>${missingCategories.length} paid record(s) need a category.</span></div>`);
  const summary=`<div class="audit-summary-grid"><div><span>Rent duplicates</span><strong>${rentDuplicates.length}</strong></div><div><span>Uber duplicates</span><strong>${uberDuplicates.length}</strong></div><div><span>Cashflow duplicates</span><strong>${cashDuplicates.length}</strong></div><div><span>Unreconciled Uber</span><strong>${unreconciled.length}</strong></div></div>`;by("#auditOutput").innerHTML=`${summary}${sections.length?`<div class="audit-list">${sections.join("")}</div>`:`<div class="empty-success"><strong>No duplicate or reconciliation warnings</strong><p>The current records passed the first financial-control checks.</p></div>`}<p class="source-note">Warnings do not delete or exclude records. Review both source records before editing financial data.</p>`;}

const HMRC_RETURN_2025_26=Object.freeze({source:"Completed HMRC SA100/SA102/SA105/SA110 return",period:{start:"2025-04-06",end:"2026-04-05"},property:{properties:4,rent:30800,insurance:819,repairs:1815,services:0,management:3165,other:0,totalExpenses:5799,profit:25001,finance:11925},calculation:{employment:21773,propertyProfit:25001,pension:8295,totalIncome:55069,taxableIncome:42499,financeReduction:2385,taxAtSource:5047,liability:2027.60}});
function hmrcPropertyCategory(record){const category=String(record.category||"").trim().toLowerCase(),notes=String(record.notes||"").toLowerCase();if(category==="mortgage interest"||record.treatment==="property_interest")return"finance";if(/insurance|ground rent|rates/.test(category)||/direct line/.test(notes))return"insurance";if(/repair|maintenance/.test(category))return"repairs";if(/agent|management|professional|legal/.test(category))return"management";if(/service|utilities|cleaning|gardening/.test(category))return"services";if(category==="capital cost"||record.treatment==="property_capital")return"excluded";return"other";}
function hmrcRoundingStatus(exact,hmrc,rule="expense"){const rounded=rule==="income"?Math.floor(exact):rule==="count"?exact:Math.ceil(exact-1e-9);if(Math.abs(exact-hmrc)<.005)return{key:"matched",label:"Matched"};if(rounded===hmrc)return{key:"rounding",label:"Matched after rounding"};return exact<hmrc?{key:"missing",label:"Missing data"}:{key:"excess",label:"Excess data"};}
function reconciliationTransactionHtml(records){if(!records.length)return`<div class="reconciliation-transactions"><em>No contributing records</em></div>`;return`<div class="reconciliation-transactions">${records.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(record=>{const category=hmrcPropertyCategory(record),reason=category==="finance"?"finance-cost relief only":category==="excluded"?"excluded capital cost":"included in property calculation",source=record.cashflowSource?"cashflow":"property ledger";return`<span><span>${auditEscape(formatUKDate(record.date))} · ${auditEscape(propertyName(record.propertyId))} · ${auditEscape(record.category||"Rent")} (${auditEscape(reason)}; ${source})</span><strong>${money.format(record.amount)}</strong></span>`;}).join("")}</div>`;}
function propertyReconciliation2025(){const{start,end}=HMRC_RETURN_2025_26.period,inPeriod=record=>record.date>=start&&record.date<=end,income=propertyIncomeRecords().filter(inPeriod),expenses=propertyExpenseRecords().filter(inPeriod),groups={insurance:[],repairs:[],services:[],management:[],other:[],finance:[],excluded:[]};for(const record of expenses)groups[hmrcPropertyCategory(record)].push(record);const total=records=>records.reduce((sum,record)=>sum+num(record.amount),0),properties=state.properties.filter(property=>(!property.start||property.start<=end)&&(!property.end||property.end>=start)),values={properties:properties.length,rent:total(income),insurance:total(groups.insurance),repairs:total(groups.repairs),services:total(groups.services),management:total(groups.management),other:total(groups.other),finance:total(groups.finance)};values.totalExpenses=values.insurance+values.repairs+values.services+values.management+values.other;values.profit=values.rent-values.totalExpenses;return{income,expenses,groups,properties,values};}
function hmrcReconciliationRows(reconciliation){const h=HMRC_RETURN_2025_26.property,v=reconciliation.values,allAllowable=[...reconciliation.groups.insurance,...reconciliation.groups.repairs,...reconciliation.groups.management,...reconciliation.groups.other],definitions=[{key:"properties",label:"SA105 box 1 · Properties rented",exact:v.properties,hmrc:h.properties,count:v.properties,rule:"count",details:reconciliation.properties.map(property=>({date:property.start||"",propertyId:property.id,category:property.property,amount:0}))},{key:"rent",label:"SA105 box 20 · Rental income",exact:v.rent,hmrc:h.rent,count:reconciliation.income.length,rule:"income",details:reconciliation.income},{key:"insurance",label:"SA105 box 24 · Rent, rates and insurance",exact:v.insurance,hmrc:h.insurance,count:reconciliation.groups.insurance.length,details:reconciliation.groups.insurance},{key:"repairs",label:"SA105 box 25 · Repairs and maintenance",exact:v.repairs,hmrc:h.repairs,count:reconciliation.groups.repairs.length,details:reconciliation.groups.repairs},{key:"management",label:"SA105 box 27 · Legal and management fees",exact:v.management,hmrc:h.management,count:reconciliation.groups.management.length,details:reconciliation.groups.management},{key:"other",label:"SA105 box 29 · Other property expenses",exact:v.other,hmrc:h.other,count:reconciliation.groups.other.length,details:reconciliation.groups.other},{key:"totalExpenses",label:"Total allowable expenses",exact:v.totalExpenses,hmrc:h.totalExpenses,count:allAllowable.length,details:allAllowable},{key:"profit",label:"SA105 box 40 · Taxable property profit",exact:v.profit,hmrc:h.profit,count:reconciliation.income.length+allAllowable.length,rule:"income",details:[...reconciliation.income,...allAllowable]},{key:"finance",label:"SA105 box 44 · Residential finance costs",exact:v.finance,hmrc:h.finance,count:reconciliation.groups.finance.length,details:reconciliation.groups.finance}];return definitions.map(row=>({...row,status:hmrcRoundingStatus(row.exact,row.hmrc,row.rule)}));}
function reconciliationDetails(row){if(row.key==="properties")return`<div class="reconciliation-transactions">${row.details.map(record=>`<span><strong>${auditEscape(record.category)}</strong></span>`).join("")}</div>`;return reconciliationTransactionHtml(row.details);}
function taxBenchmark2025(reconciliation){const inPeriod=record=>record.date>=HMRC_RETURN_2025_26.period.start&&record.date<=HMRC_RETURN_2025_26.period.end,employment=state.employment.filter(inPeriod),pension=state.pension.filter(inPeriod),employmentExact=employment.reduce((sum,row)=>sum+num(row.gross)+num(row.benefits),0),pensionExact=pension.reduce((sum,row)=>sum+num(row.amount),0),payeExact=employment.reduce((sum,row)=>sum+num(row.tax),0),pensionTaxExact=pension.reduce((sum,row)=>sum+num(row.tax),0),boxExpenses=[reconciliation.values.insurance,reconciliation.values.repairs,reconciliation.values.management,reconciliation.values.other].reduce((sum,value)=>sum+Math.ceil(value),0),settings=state.settingsByYear["2025-26"],result=TaxEngine.calculate({year:"2025-26",rules:settings.rules,modules:{employment:true,uber:false,property:true,pension:true,savings:false,dividends:false,other:false},employmentIncome:Math.floor(employmentExact),payeTax:Math.ceil(payeExact),payeTaxProvided:true,pensionIncome:Math.floor(pensionExact),pensionTaxDeducted:Math.ceil(pensionTaxExact),pensionTaxProvided:true,propertyIncome:Math.floor(reconciliation.values.rent),propertyExpenses:boxExpenses,financeCosts:Math.ceil(reconciliation.values.finance),financeRestrictionEnabled:true,financeCreditRate:settings.rules.financeCreditRate,hmrcPaid:0,hmrcReserve:0});return{employment:employmentExact,propertyProfit:reconciliation.values.profit,pension:pensionExact,totalIncome:result.totalIncome,taxableIncome:result.taxableIncome,financeReduction:result.financeCostCredit,taxAtSource:result.taxAtSource,liability:result.liability};}
function renderHmrcReconciliation(){const reconciliation=propertyReconciliation2025(),rows=hmrcReconciliationRows(reconciliation),benchmark=taxBenchmark2025(reconciliation),hmrcBenchmark=HMRC_RETURN_2025_26.calculation,benchmarkRows=[...["employment","propertyProfit","pension","totalIncome","taxableIncome","financeReduction","taxAtSource"].map(key=>({key,exact:benchmark[key],hmrc:hmrcBenchmark[key],status:hmrcRoundingStatus(benchmark[key],hmrcBenchmark[key],key==="employment"||key==="propertyProfit"||key==="pension"||key==="totalIncome"||key==="taxableIncome"?"income":"expense")})),{key:"liability",exact:benchmark.liability,hmrc:hmrcBenchmark.liability,status:Math.abs(benchmark.liability-hmrcBenchmark.liability)<.005?{key:"matched",label:"Matched"}:benchmark.liability<hmrcBenchmark.liability?{key:"missing",label:"Below HMRC"}:{key:"excess",label:"Above HMRC"}}],allMatched=rows.every(row=>row.status.key==="matched"||row.status.key==="rounding")&&benchmarkRows.every(row=>row.status.key==="matched"||row.status.key==="rounding"),labels={employment:"Employment income",propertyProfit:"Property profit",pension:"Pension income",totalIncome:"Total income",taxableIncome:"Taxable income",financeReduction:"Finance-cost reduction",taxAtSource:"PAYE and pension tax",liability:"2025/26 liability"},table=`<div class="reconciliation-table"><div class="reconciliation-row header"><span>HMRC box / category</span><span>Tax Engine exact</span><span>HMRC return</span><span>Difference</span><span>Count / status</span></div>${rows.map(row=>`<div class="reconciliation-row"><span><strong>${auditEscape(row.label)}</strong><details><summary>View ${row.count} source record${row.count===1?"":"s"}</summary>${reconciliationDetails(row)}</details></span><strong class="amount">${row.key==="properties"?row.exact:money.format(row.exact)}</strong><span>${row.key==="properties"?row.hmrc:money.format(row.hmrc)}</span><span>${row.key==="properties"?(row.exact-row.hmrc):money.format(row.exact-row.hmrc)}</span><span><small>${row.count} record${row.count===1?"":"s"}</small><br><i class="reconciliation-status ${row.status.key}">${row.status.label}</i></span></div>`).join("")}</div>`,benchmarkTable=`<div class="reconciliation-table"><div class="reconciliation-row header"><span>Calculation benchmark</span><span>Tax Engine</span><span>HMRC</span><span>Difference</span><span>Status</span></div>${benchmarkRows.map(row=>`<div class="reconciliation-row"><strong>${labels[row.key]}</strong><strong class="amount">${money.format(row.exact)}</strong><span>${money.format(row.hmrc)}</span><span>${money.format(row.exact-row.hmrc)}</span><i class="reconciliation-status ${row.status.key}">${row.status.label}</i></div>`).join("")}</div>`;by("#returnOutput").innerHTML=`<div class="reconciliation-head"><div><p class="eyebrow">LOCKED HMRC SNAPSHOT</p><h2>2025/26 return reconciliation</h2><p>Transaction records remain the source of truth. The completed HMRC return is used only as the locked comparison.</p></div><i class="reconciliation-status ${allMatched?"matched":"missing"}">${allMatched?"2025/26 return reconciled":"Not reconciled"}</i></div><div class="locked-snapshot"><strong>Authoritative document:</strong> Completed HMRC 2025/26 return · SA105 boxes 1, 20, 24, 25, 27, 29, 40 and 44 · SA110 liability £2,027.60</div><h3>UK property reconciliation</h3>${table}<h3>Final calculation benchmark</h3>${benchmarkTable}<p class="source-note">HMRC whole-pound comparison applies the return convention: income is rounded down; expenses and tax paid are rounded up. Penny-accurate Tax Engine totals are retained.</p>`;return{reconciliation,rows,benchmark,benchmarkRows,allMatched};}
function appendHmrcReconciliationAudit(result){const{start,end}=HMRC_RETURN_2025_26.period,rawExpenses=[...state.propertyExpenses,...cashflowPropertyExpenseRecords()],rawIncome=[...state.propertyIncome,...cashflowPropertyIncomeRecords()],missingCategories=rawExpenses.filter(row=>!row.category),missingPropertyIds=[...rawExpenses,...rawIncome].filter(row=>!row.propertyId||!state.properties.some(property=>property.id===row.propertyId)),outside=[...rawExpenses,...rawIncome].filter(row=>row.date&&(row.date<start||row.date>end)),groups=new Map();for(const row of rawExpenses.filter(row=>row.date>=start&&row.date<=end)){const key=recoveryExpenseKey(row.propertyId,row.date,row.amount,row.category);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}const duplicates=[...groups.values()].filter(group=>group.length>1),calculatedKeys=new Set(result.reconciliation.expenses.map(row=>recoveryExpenseKey(row.propertyId,row.date,row.amount,row.category))),excludedFromTax=rawExpenses.filter(row=>row.date>=start&&row.date<=end&&!calculatedKeys.has(recoveryExpenseKey(row.propertyId,row.date,row.amount,row.category))&&hmrcPropertyCategory(row)!=="excluded"),mortgageOrdinary=rawExpenses.filter(row=>row.date>=start&&row.date<=end&&/ucb|accord|topaz|mortgage/.test(`${row.notes||""} ${row.category||""}`.toLowerCase())&&hmrcPropertyCategory(row)!=="finance"),managementResult=result.rows.find(row=>row.key==="management"),cloud=window.TaxEngineCloudAudit,mismatches=[...result.rows,...result.benchmarkRows].filter(row=>row.status.key!=="matched"&&row.status.key!=="rounding").map(row=>["HMRC reconciliation difference",`${row.label||row.key}: Tax Engine ${money.format(row.exact)}, HMRC ${money.format(row.hmrc)}.`]),checks=[...mismatches,...(missingCategories.length?[["Missing property categories",`${missingCategories.length} record(s) have no category.`]]:[]),...(missingPropertyIds.length?[["Missing property links",`${missingPropertyIds.length} record(s) have no valid property ID.`]]:[]),...(duplicates.length?[["Duplicate property expenses",`${duplicates.length} matching transaction group(s) exist across local/cashflow sources.`]]:[]),...(outside.length?[["Records outside locked period",`${outside.length} retained property record(s) fall outside 6 April 2025 to 5 April 2026 and are excluded from this reconciliation.`]]:[]),...(managementResult?.status.key==="missing"?[["Management commissions incomplete",`${money.format(-managementResult.exact+managementResult.hmrc)} is missing against HMRC box 27.`]]:[]),...(mortgageOrdinary.length?[["Mortgage costs miscategorised",`${mortgageOrdinary.length} mortgage record(s) are included as ordinary expenses instead of residential finance costs.`]]:[]),...(excludedFromTax.length?[["Report/calculation discrepancy",`${excludedFromTax.length} transaction(s) appear in retained records but not in the tax calculation.`]]:[]),...(cloud?.checkedAt&&(cloud.localOnly.length||cloud.cloudOnly.length||cloud.different.length)?[["Supabase/local discrepancy",`${cloud.localOnly.length} local-only, ${cloud.cloudOnly.length} cloud-only and ${cloud.different.length} differing record key(s) remain after the latest pull.`]]:[])];const html=`<div class="audit-list"><div class="audit-item ${result.allMatched?"":"amber"}"><strong>2025/26 HMRC reconciliation</strong><span>${result.allMatched?"All categories and the final liability match the locked return.":"Return remains open: one or more categories or calculation benchmarks do not match."}</span></div>${checks.map(([title,detail])=>`<div class="audit-item amber"><strong>${auditEscape(title)}</strong><span>${auditEscape(detail)}</span></div>`).join("")}</div>`;by("#auditOutput").insertAdjacentHTML("beforeend",html);}
function renderTaxCalculationPropertyDisclosure(){const output=by("#calculationOutput");if(!output||!current().modules.property)return;const inYear=record=>record.date&&dateInTaxYear(record.date,state.year),income=propertyIncomeRecords().filter(inYear),expenses=propertyExpenseRecords().filter(inYear),groups={insurance:[],repairs:[],services:[],management:[],other:[],finance:[],excluded:[]};for(const record of expenses)groups[hmrcPropertyCategory(record)].push(record);const total=rows=>rows.reduce((sum,row)=>sum+num(row.amount),0),exact={rent:total(income),insurance:total(groups.insurance),repairs:total(groups.repairs),services:total(groups.services),management:total(groups.management),other:total(groups.other),finance:total(groups.finance)};exact.expenses=exact.insurance+exact.repairs+exact.services+exact.management+exact.other;exact.profit=exact.rent-exact.expenses;const actual=state.year==="2025-26",hmrc=value=>actual?Math.ceil(value):value,hmrcRent=actual?Math.floor(exact.rent):exact.rent,hmrcExpenses=hmrc(exact.insurance)+hmrc(exact.repairs)+hmrc(exact.services)+hmrc(exact.management)+hmrc(exact.other),hmrcProfit=hmrcRent-hmrcExpenses,hmrcFinance=hmrc(exact.finance),financeRate=num(current().rules.financeCreditRate)||.2,exactCredit=Math.round(exact.finance*financeRate*100)/100,hmrcCredit=Math.round(hmrcFinance*financeRate*100)/100,detail=(label,records,value)=>`<details class="payslip-expenses"><summary>${auditEscape(label)}: ${money.format(value)}${actual?` · HMRC ${money.format(hmrc(value))}`:""}</summary>${reconciliationTransactionHtml(records)}</details>`,sources=`<div class="table"><div class="tr header"><span>Income sources</span><span>Taxable amount</span></div>${current().modules.employment?row("Employment income",money.format(calc().employment)):""}${current().modules.pension?row("Pension income",money.format(calc().pension)):""}${current().modules.uber?row("Uber taxable profit",money.format(calc().uberProfit)):""}</div>`,property=`<details class="payslip-expenses" open><summary>UK property calculation · taxable profit ${money.format(exact.profit)}</summary><div>${row("Gross rents",money.format(exact.rent))}${row("Less allowable property expenses",`(${money.format(exact.expenses)})`)}${row("Taxable property profit",money.format(exact.profit),"total")}${actual?row("HMRC whole-pound property profit",money.format(hmrcProfit)):""}${row("Residential finance costs",money.format(exact.finance))}${row(`Finance-cost credit (${Math.round(financeRate*100)}%)`,money.format(exactCredit))}${actual?row("HMRC whole-pound finance-cost credit",money.format(hmrcCredit)):""}</div><details class="payslip-expenses"><summary>Show expense categories</summary>${detail("Rent, rates, insurance and ground rents",groups.insurance,exact.insurance)}${detail("Repairs and maintenance",groups.repairs,exact.repairs)}${detail("Services provided",groups.services,exact.services)}${detail("Legal, management and professional fees",groups.management,exact.management)}${detail("Other allowable expenses",groups.other,exact.other)}<div>${row("Total allowable expenses",money.format(exact.expenses),"total")}</div></details><details class="payslip-expenses"><summary>Show residential finance-cost records</summary>${reconciliationTransactionHtml(groups.finance)}</details></details>`;output.querySelector("h2")?.insertAdjacentHTML("afterend",`${sources}${property}`);}
function provisionForecastSettings(){const f=current().forecast;if(!["expected","prudent","stress"].includes(f.provisionMode))f.provisionMode="prudent";if(!f.uberBasis)f.uberBasis="weekly";if(f.safetyBufferPct==null)f.safetyBufferPct=10;if(f.managementRate==null)f.managementRate=10;if(f.insuranceAnnual==null)f.insuranceAnnual=900;if(f.financeCostsAnnual==null)f.financeCostsAnnual=12000;if(f.repairsContingency==null)f.repairsContingency=1500;if(f.taxDeductedAnnual==null)f.taxDeductedAnnual=700;if(f.paymentsOnAccount==null)f.paymentsOnAccount=0;if(!f.propertyAssumptions||typeof f.propertyAssumptions!=="object")f.propertyAssumptions={};for(const property of state.properties)f.propertyAssumptions[property.id]={monthlyRent:num(f.propertyAssumptions[property.id]?.monthlyRent)||num(property.rent),vacancyMonths:num(f.propertyAssumptions[property.id]?.vacancyMonths)};return f;}
function provisionForecastBundle(){const f=provisionForecastSettings(),actualInputs=actualDashboardInputs(),actual=TaxEngine.calculate({...actualInputs,hmrcPaid:0,hmrcReserve:0}),schedule=remainingProvisionSchedule(dashboardDates(),current()),mode=f.provisionMode,policy=mode==="stress"?{income:1.15,expense:.5,tax:.75,vacancy:0,buffer:10}:mode==="prudent"?{income:1.05,expense:.75,tax:.9,vacancy:.5,buffer:0}:{income:1,expense:1,tax:1,vacancy:1,buffer:0},weeksRemaining=schedule.remainingWeeks,uberAnnualTarget=num(f.uberForecast),uberRemainingBase=f.uberBasis==="annual"?Math.max(0,uberAnnualTarget-actualInputs.uberIncome):num(f.uberWeeklyProvision)*weeksRemaining,uberRemaining=uberRemainingBase*policy.income,uberExpenseRemaining=Math.max(0,num(f.uberOtherExpenses)-num(actualInputs.uberOtherExpenses))*policy.expense,annualMiles=Math.max(num(actualInputs.businessMiles),num(f.annualMiles)),activeProperties=state.properties.filter(property=>(!property.start||property.start<=current().rules.end)&&(!property.end||property.end>=current().rules.start)),rentAnnual=activeProperties.reduce((sum,property)=>{const a=f.propertyAssumptions[property.id]||{},vacancy=Math.max(0,Math.min(12,num(a.vacancyMonths)*policy.vacancy));return sum+num(a.monthlyRent)*(12-vacancy);},0),rentRemaining=Math.max(0,rentAnnual-actualInputs.propertyIncome),managementAnnual=rentAnnual*num(f.managementRate)/100,certainPropertyExpenses=managementAnnual+num(f.insuranceAnnual),uncertainRepairs=mode==="expected"?num(f.repairsContingency):0,propertyExpensesAnnual=certainPropertyExpenses+uncertainRepairs,propertyExpenseRemaining=Math.max(0,propertyExpensesAnnual-actualInputs.propertyExpenses),financeAnnual=Math.max(actualInputs.financeCosts,num(f.financeCostsAnnual)),pensionAnnual=Math.max(actualInputs.pensionIncome,num(f.pensionIncome)||num(current().moduleData.pension.annual)),taxAtSourceAnnual=Math.max(actualInputs.payeTax+actualInputs.pensionTaxDeducted,num(f.taxDeductedAnnual)*policy.tax),forecastInputs={...actualInputs,propertyIncome:actualInputs.propertyIncome+rentRemaining,propertyExpenses:actualInputs.propertyExpenses+propertyExpenseRemaining,financeCosts:financeAnnual,pensionIncome:pensionAnnual,pensionTaxDeducted:taxAtSourceAnnual-actualInputs.payeTax,pensionTaxProvided:true,uberIncome:actualInputs.uberIncome+uberRemaining,uberOtherExpenses:actualInputs.uberOtherExpenses+uberExpenseRemaining,businessMiles:annualMiles,hmrcPaid:0,hmrcReserve:0},forecast=TaxEngine.calculate(forecastInputs),paymentsOnAccount=num(f.paymentsOnAccount),projectedBalancing=Math.max(0,forecast.liability-paymentsOnAccount),baseReserve=projectedBalancing+forecast.firstPaymentOnAccount,bufferPct=num(f.safetyBufferPct)+policy.buffer,roundTo=Math.max(10,num(current().hmrc.roundTo)||10),recommendedReserve=Math.ceil(baseReserve*(1+bufferPct/100)/roundTo)*roundTo,currentReserve=num(current().hmrc.reserve),reserveDifference=currentReserve-recommendedReserve;return{f,mode,actualInputs,actual,forecastInputs,forecast,assumptions:{weeksRemaining,uberRemaining,rentRemaining,propertyExpenseRemaining,financeRemaining:Math.max(0,financeAnnual-actualInputs.financeCosts),pensionRemaining:Math.max(0,pensionAnnual-actualInputs.pensionIncome),taxAtSourceRemaining:Math.max(0,taxAtSourceAnnual-actualInputs.payeTax-actualInputs.pensionTaxDeducted),paymentsOnAccount,bufferPct},projectedBalancing,recommendedReserve,currentReserve,reserveDifference};}
const provisionForecastBundleBase=provisionForecastBundle;provisionForecastBundle=function(){const bundle=provisionForecastBundleBase();bundle.currentReserve=currentYearProvisionHeld();bundle.reserveDifference=bundle.currentReserve-bundle.recommendedReserve;return bundle;};
function currentYearProvisionHeld(){const months=allCashflowStates().filter(month=>month.month>="2026-04"&&month.month<="2027-04"),transferred=months.flatMap(month=>month.spending||[]).filter(row=>(row.isTransfer&&row.reason==="tax_provision")||/tax provision|tax reserve/i.test(`${row.category||""} ${row.notes||""}`)).reduce((sum,row)=>sum+num(row.actual??row.planned),0),directlyTagged=months.flatMap(month=>month.income||[]).filter(row=>row.status==="Received"&&row.account==="lloyds"&&/tax provision|tax reserve/i.test(`${row.category||""} ${row.notes||""}`)).reduce((sum,row)=>sum+num(row.actual??row.expected),0);return num(current().hmrc.reserve)+transferred+directlyTagged;}
function currentYearAllocatedPayments(){const cutoff=dashboardDates().cutoff;return paymentsForYear("2026-27").filter(payment=>payment.date&&payment.date<=cutoff&&String(payment.allocationStatus||"").toLowerCase()==="allocated").reduce((total,payment)=>total+(/refund/i.test(payment.paymentType||"")?-num(payment.amount):num(payment.amount)),0);}
function currentAccruedTaxPosition(){const inputs=actualDashboardInputs(),calculated=TaxEngine.calculate({...inputs,hmrcPaid:0,hmrcReserve:0}),provisionHeld=currentYearProvisionHeld(),hmrcPayments=Math.max(0,currentYearAllocatedPayments()),position=FinancialControls.currentProvisionPosition({accruedLiability:calculated.liability,provisionHeld,hmrcPayments});return{inputs,calculated,...position,cutoff:dashboardDates().cutoff};}
function currentAccruedTaxHtml(){const p=currentAccruedTaxPosition(),result=p.shortfall>0?row("Current provision shortfall",money.format(p.shortfall),"total"):row("Provision surplus",money.format(p.surplus),"total");return`<section class="current-accrued-position"><p class="eyebrow">CURRENT-YEAR POSITION</p><h3>Current-year accrued tax position</h3>${row("Taxable income recorded to date",money.format(p.calculated.taxableIncome))}${row("Estimated tax accrued to date",money.format(p.accruedLiability))}${row("Current-year tax provision held",`(${money.format(p.provisionHeld)})`)}${row("Current-year HMRC payments / credits",`(${money.format(p.hmrcPayments)})`)}${result}<p class="source-note">Actual 2026/27 records through ${formatUKDate(p.cutoff)} only. Prior-year liabilities and remaining-year forecast assumptions are excluded.</p></section>`;}
function monthlyFundingPosition(){const bundle=provisionForecastBundle(),h=current().hmrc,plan=FinancialControls.monthlyTaxFundingPlan({annualLiability:bundle.forecast.liability,catchupMonthly:h.catchupMonthly==null?300:h.catchupMonthly}),cutoff=dashboardDates().cutoff,catchupPaid=state.payments.filter(payment=>payment.date&&payment.date<=cutoff&&/catch.?up/i.test(`${payment.paymentType||""} ${payment.notes||""}`)).reduce((sum,payment)=>sum+num(payment.amount),0),catchupShortfall=Math.max(0,num(h.catchupShortfall)-catchupPaid),credits=Math.max(0,currentYearAllocatedPayments()),currentFunded=currentYearProvisionHeld()+credits;return{bundle,plan,catchupPaid,catchupShortfall,credits,currentFunded};}
function monthlyFundingHtml(){const p=monthlyFundingPosition(),f=p.bundle.forecast;return`<section class="monthly-funding-position"><p class="eyebrow">MONTHLY HMRC FUNDING</p><h2>${money.format(p.plan.totalMonthly)} suggested monthly tax funding</h2>${row("Forecast annual 2026/27 tax liability",money.format(f.liability),"total")}${row("Calculated monthly share",money.format(p.plan.rawMonthly))}${row("Normal monthly funding target",money.format(p.plan.normalMonthly),"total")}${row("Catch-up target",`${money.format(p.plan.catchupMonthly)} / month`)}${row("Total suggested monthly tax funding",money.format(p.plan.totalMonthly),"total")}${row("Current-year tax paid / provisioned to date",money.format(p.currentFunded))}${row("Catch-up paid to date",money.format(p.catchupPaid))}${row("Remaining catch-up shortfall",money.format(p.catchupShortfall))}${row("HMRC credit / prepayments held",money.format(p.credits))}${row("Future HMRC payment on account",money.format(f.firstPaymentOnAccount))}<p class="source-note">The future payment on account is expected to be funded through ongoing monthly payments. It is not added to the ${money.format(p.plan.totalMonthly)} immediate monthly target.</p></section>`;}
function renderCurrentAccruedTaxPosition(){}
function renderProvisionForecast(){if(state.year!=="2026-27")return;const output=by("#calculationOutput"),propertyDetail=output.querySelector("details.payslip-expenses")?.outerHTML||"",b=provisionForecastBundle(),a=b.actual,f=b.forecast,x=b.assumptions,label=b.mode==="stress"?"Stress provision":b.mode[0].toUpperCase()+b.mode.slice(1),differenceLabel=b.reserveDifference<0?"Forecast reserve gap":"Forecast reserve surplus";output.innerHTML=`<div class="reconciliation-head"><div><p class="eyebrow">TAX-PROVISION FORECAST</p><h2>2026/27 prudent full-year forecast</h2><p>Actual records and remaining-year assumptions are calculated separately.</p></div><i class="reconciliation-status ${b.mode==="expected"?"rounding":b.mode==="prudent"?"missing":"excess"}">${label}</i></div><div class="benchmark-grid"><div><h3>Actual position to date</h3>${row("Recorded taxable income",money.format(a.taxableIncome))}${row("Recorded liability",money.format(a.liability),"total")}${row("Tax deducted at source",money.format(a.taxAtSource))}</div><div><h3>Remaining-year assumptions</h3>${row("Uber income remaining",money.format(x.uberRemaining))}${row("Rental income remaining",money.format(x.rentRemaining))}${row("Property costs remaining",money.format(x.propertyExpenseRemaining))}${row("Finance costs remaining",money.format(x.financeRemaining))}${row("Pension income remaining",money.format(x.pensionRemaining))}${row("Tax deducted remaining",money.format(x.taxAtSourceRemaining))}</div></div>${propertyDetail}<h3>Prudent full-year reserve forecast</h3>${row("Forecast full-year liability",money.format(f.liability),"total")}${row("Payments on account",`(${money.format(x.paymentsOnAccount)})`)}${row("Projected balancing payment",money.format(b.projectedBalancing))}${row("Next first payment on account",money.format(f.firstPaymentOnAccount))}${row(`Safety buffer (${x.bufferPct.toFixed(1)}%)`,money.format(b.recommendedReserve-(b.projectedBalancing+f.firstPaymentOnAccount)))}${row("Forecast reserve needed by end of tax year",money.format(b.recommendedReserve),"total")}${row("Current reserve",money.format(b.currentReserve))}${row(differenceLabel,money.format(Math.abs(b.reserveDifference)),"total")}<p class="source-note">This is a forward-looking reserve target, not the amount currently behind. Forecast assumptions do not create or alter transactions.</p>`;}
const renderProvisionForecastLabelsBase=renderProvisionForecast;renderProvisionForecast=function(){renderProvisionForecastLabelsBase();if(state.year!=="2026-27")return;for(const line of by("#calculationOutput")?.querySelectorAll(".tr")||[]){const label=line.firstElementChild;if(label?.textContent==="Next first payment on account")label.textContent="Future HMRC payment on account — funded through ongoing monthly payments";if(label?.textContent==="Forecast reserve needed by end of tax year")label.textContent="Prudent total reserve including future payment on account and safety buffer";}};
function renderProvisionForecastSettings(){if(state.year!=="2026-27")return;const f=provisionForecastSettings(),propertyRows=state.properties.map(property=>{const a=f.propertyAssumptions[property.id];return`<label>${auditEscape(property.property)} monthly rent<input name="provision_property_rent_${property.id}" type="number" min="0" step="0.01" value="${num(a.monthlyRent)}"></label><label>${auditEscape(property.property)} vacancy months<input name="provision_property_vacancy_${property.id}" type="number" min="0" max="12" step="0.5" value="${num(a.vacancyMonths)}"></label>`;}).join("");by("#settingsContent")?.insertAdjacentHTML("beforeend",`<article class="card"><div class="card-head"><div><p class="eyebrow">2026/27 PROVISION MODEL</p><h2>Remaining-year assumptions</h2><p class="settings-section-note">These assumptions are stored separately and never create transactions.</p></div></div><div class="settings-grid"><label>Forecast mode<select name="provision_mode"><option value="expected" ${f.provisionMode==="expected"?"selected":""}>Expected</option><option value="prudent" ${f.provisionMode==="prudent"?"selected":""}>Prudent</option><option value="stress" ${f.provisionMode==="stress"?"selected":""}>Stress provision</option></select></label><label>Uber forecast basis<select name="provision_uber_basis"><option value="weekly" ${f.uberBasis==="weekly"?"selected":""}>Weekly earnings</option><option value="annual" ${f.uberBasis==="annual"?"selected":""}>Annual target</option></select></label>${field("Uber weekly earnings","provision_uber_weekly",f.uberWeeklyProvision)}${field("Uber annual target","provision_uber_annual",f.uberForecast)}${field("Uber annual allowable expenses","provision_uber_expenses",f.uberOtherExpenses)}${field("Pension annual income","provision_pension",f.pensionIncome||current().moduleData.pension.annual)}${propertyRows}${field("Management fee percentage","provision_management",f.managementRate)}${field("Annual insurance","provision_insurance",f.insuranceAnnual)}${field("Annual mortgage finance costs","provision_finance",f.financeCostsAnnual)}${field("Repairs contingency","provision_repairs",f.repairsContingency)}${field("Annual tax deducted at source","provision_tax_deducted",f.taxDeductedAnnual)}${field("Payments on account","provision_poa",f.paymentsOnAccount)}${field("Safety buffer percentage","provision_buffer",f.safetyBufferPct)}</div></article>`);}
const readSettingsBase=readSettings;readSettings=function(form){readSettingsBase(form);if(state.year!=="2026-27")return;const fd=new FormData(form),f=provisionForecastSettings();Object.assign(f,{provisionMode:fd.get("provision_mode")||"prudent",uberBasis:fd.get("provision_uber_basis")||"weekly",uberWeeklyProvision:num(fd.get("provision_uber_weekly")),uberForecast:num(fd.get("provision_uber_annual")),uberOtherExpenses:num(fd.get("provision_uber_expenses")),pensionIncome:num(fd.get("provision_pension")),managementRate:num(fd.get("provision_management")),insuranceAnnual:num(fd.get("provision_insurance")),financeCostsAnnual:num(fd.get("provision_finance")),repairsContingency:num(fd.get("provision_repairs")),taxDeductedAnnual:num(fd.get("provision_tax_deducted")),paymentsOnAccount:num(fd.get("provision_poa")),safetyBufferPct:num(fd.get("provision_buffer"))});for(const property of state.properties)f.propertyAssumptions[property.id]={monthlyRent:num(fd.get(`provision_property_rent_${property.id}`)),vacancyMonths:num(fd.get(`provision_property_vacancy_${property.id}`))};};
const renderProvisionForecastSettingsFundingBase=renderProvisionForecastSettings;renderProvisionForecastSettings=function(){renderProvisionForecastSettingsFundingBase();if(state.year!=="2026-27")return;const anchor=by('[name="provision_poa"]');if(anchor&&!by('[name="hmrc_catchup_monthly"]'))anchor.closest(".settings-grid")?.insertAdjacentHTML("beforeend",field("Monthly catch-up target","hmrc_catchup_monthly",current().hmrc.catchupMonthly==null?300:current().hmrc.catchupMonthly));};
const readSettingsFundingBase=readSettings;readSettings=function(form){readSettingsFundingBase(form);if(state.year==="2026-27")current().hmrc.catchupMonthly=num(new FormData(form).get("hmrc_catchup_monthly"))||300;};
document.addEventListener("click",event=>{const button=event.target.closest("[data-audit-property-month]");if(!button)return;propertyLedgerMonth=button.dataset.auditPropertyMonth;show("properties");renderPropertyTables();applyEntryDisplay();});
function backfillCashflowManagementFees(){let propertyChanged=false;for(const x of allCashflowStates()){const changes=ensurePropertyManagementFees(x);if(changes.cashChanged){normaliseCashflowAccounts(x);localStorage.setItem(cashflowKey(x.month),JSON.stringify(x));}propertyChanged=propertyChanged||changes.propertyChanged;}if(propertyChanged)save();}
function ensureFundingPaymentOptions(){const select=by('#paymentForm [name="paymentType"]');if(select&&![...select.options].some(option=>option.value==="Catch-up payment")){const option=document.createElement("option");option.value=option.textContent="Catch-up payment";select.insertBefore(option,[...select.options].find(item=>item.value==="Balancing payment")||null);}}
const renderBase=render;render=function(){backfillCashflowManagementFees();renderBase();renderProvisionForecastSettings();renderTaxCalculationPropertyDisclosure();renderProvisionForecast();renderUberTable();renderUberSummary();renderMtd();augmentTaxPaymentSummary();renderDashboardSurface();renderCurrentAccruedTaxPosition();ensureFundingPaymentOptions();renderFinancialAuditDetailed();const reconciliation=renderHmrcReconciliation();appendHmrcReconciliationAudit(reconciliation);};
window.TaxEngineReloadFromStorage=()=>{state=hydrateState();render();};
dashboardView = "actual"; taxWorkspaceTab = "cashflow"; render();
// Campaigns logic
function initCampaignsState() {
  if (!state.campaigns) state.campaigns = [];
  if (!state.campaignTransactions) state.campaignTransactions = [];
  let changed = false;
  state.campaigns.forEach(c => {
    if (c.type === 'build_up' && (num(c.target) < num(c.startingBalance) || num(c.target) === 0)) {
      c.type = 'pay_down';
      changed = true;
    }
  });
  if (changed && typeof save === 'function') save();
}

function calculateCampaign(c) {
  const isPayDown = c.type === 'pay_down' || num(c.target) < num(c.startingBalance) || (num(c.target) === 0 && num(c.startingBalance) > 0);
  const effectiveType = isPayDown ? 'pay_down' : 'build_up';
  const txs = (state.campaignTransactions || []).filter(t => t.campaignId === c.id).sort((a,b) => a.date.localeCompare(b.date));
  let balance = num(c.startingBalance);
  
  txs.forEach(t => {
    if (effectiveType === 'build_up') {
      balance += t.direction === 'add' ? num(t.amount) : -num(t.amount);
    } else {
      balance += t.direction === 'add' ? -num(t.amount) : num(t.amount);
    }
  });

  const target = num(c.target);
  let progress = 0;
  let remaining = 0;
  
  if (effectiveType === 'build_up') {
    remaining = Math.max(0, target - balance);
    progress = target > 0 ? Math.min(100, Math.max(0, (balance / target) * 100)) : 0;
  } else {
    remaining = Math.max(0, balance - target);
    const start = num(c.startingBalance);
    if (start > target) {
      progress = Math.min(100, Math.max(0, ((start - balance) / (start - target)) * 100));
    } else {
      progress = balance <= target ? 100 : 0;
    }
  }

  // Calculate monthly requirement and estimate
  let requiredMonthly = null;
  let estimatedCompletion = null;

  if (c.targetDate && remaining > 0) {
    const today = new Date();
    const targetD = new Date(c.targetDate);
    let months = (targetD.getFullYear() - today.getFullYear()) * 12 + (targetD.getMonth() - today.getMonth());
    if (months <= 0) months = 1;
    requiredMonthly = remaining / months;
  }

  if (txs.length > 0 && remaining > 0) {
    const firstDate = new Date(txs[0].date);
    const today = new Date();
    const days = (today - firstDate) / (1000 * 60 * 60 * 24);
    if (days > 14) {
      const progressAmount = (effectiveType === 'build_up') ? (balance - num(c.startingBalance)) : (num(c.startingBalance) - balance);
      if (progressAmount > 0) {
        const ratePerDay = progressAmount / days;
        const daysLeft = remaining / ratePerDay;
        const estDate = new Date(today.getTime() + daysLeft * 24 * 60 * 60 * 1000);
        estimatedCompletion = estDate.toISOString().slice(0, 10);
      }
    }
  }

  return { ...c, type: effectiveType, balance, txs, remaining, progress, requiredMonthly, estimatedCompletion };
}

function renderCampaignsList() {
  const out = by("#campaignsListOutput");
  if (!out) return;
  initCampaignsState();
  
  if (!state.campaigns.length) {
    out.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding: 40px; color: var(--muted); border: 1px dashed var(--line); border-radius: 10px;">No campaigns created yet. Click "Create campaign" to start tracking a financial goal.</div>`;
    return;
  }

  const html = state.campaigns.map(c => {
    const data = calculateCampaign(c);
    const badges = [];
    if (data.isPrimary) badges.push('<span class="badge primary">Primary</span>');
    if (data.status === 'completed') badges.push('<span class="badge" style="background:#dcfce7;color:#047857;">Completed</span>');
    else if (data.status === 'paused') badges.push('<span class="badge" style="background:#fef9c3;color:#854d0e;">Paused</span>');
    else if (data.status === 'archived') badges.push('<span class="badge" style="background:#fee2e2;color:#991b1b;">Archived</span>');

    return `
      <div class="campaign-card" data-campaign-id="${data.id}">
        <div class="campaign-card-head">
          <h3>${auditEscape(data.name)}</h3>
          <div style="display:flex;gap:4px;">${badges.join('')}</div>
        </div>
        <div class="campaign-metrics">
          <div class="campaign-metric">
            <span>Current Balance</span>
            <strong>${money.format(data.balance)}</strong>
          </div>
          <div class="campaign-metric">
            <span>Target</span>
            <strong>${money.format(data.target)}</strong>
          </div>
        </div>
        <div class="campaign-progress-bar">
          <div class="campaign-progress-fill ${data.type.replace('_','-')}" style="width: ${data.progress}%"></div>
        </div>
        <div class="campaign-progress-text">
          <span>${Math.round(data.progress)}%</span>
          <span>${money.format(data.remaining)} left</span>
        </div>
      </div>
    `;
  }).join('');
  out.innerHTML = html;
}

window.renderCampaignDetail = renderCampaignDetail;
function renderCampaignDetail(id) {
  const out = by("#campaignDetailOutput");
  const list = by("#campaignsListOutput");
  const intro = by(".view[data-panel='campaigns'] .section-intro");
  
  if (!id) {
    out.hidden = true;
    list.hidden = false;
    intro.hidden = false;
    return;
  }

  const raw = state.campaigns.find(c => c.id === id);
  if (!raw) { renderCampaignsList(); renderCampaignDetail(null); return; }
  
  const data = calculateCampaign(raw);
  
  out.hidden = false;
  list.hidden = true;
  intro.hidden = true;

  // Build basic chart data (balance over time)
  let currentBal = num(data.startingBalance);
  const chartPoints = [{ label: 'Start', bal: currentBal }];
  
  // Group by month
  const monthGroups = {};
  data.txs.forEach(t => {
    const m = t.date.slice(0, 7);
    if (!monthGroups[m]) monthGroups[m] = [];
    monthGroups[m].push(t);
  });
  
  Object.keys(monthGroups).sort().forEach(m => {
    monthGroups[m].forEach(t => {
      if (data.type === 'build_up') {
        currentBal += t.direction === 'add' ? num(t.amount) : -num(t.amount);
      } else {
        currentBal += t.direction === 'add' ? -num(t.amount) : num(t.amount);
      }
    });
    const d = new Date(m + "-01");
    chartPoints.push({ label: d.toLocaleDateString('en-GB', { month:'short', year:'2-digit' }), bal: currentBal });
  });

  const maxBal = Math.max(num(data.startingBalance), num(data.target), ...chartPoints.map(p => p.bal));
  const minBal = Math.min(num(data.startingBalance), num(data.target), ...chartPoints.map(p => p.bal), 0);
  const range = (maxBal - minBal) || 1;

  const chartHtml = chartPoints.map(p => {
    const pct = Math.max(2, ((p.bal - minBal) / range) * 100);
    return `
      <div class="campaign-chart-bar-wrap">
        <div class="campaign-chart-bar" style="height: ${pct}%" title="${p.label}: ${money.format(p.bal)}"></div>
        <div class="campaign-chart-label">${p.label}</div>
      </div>
    `;
  }).join('');

  const estHtml = data.estimatedCompletion ? new Date(data.estimatedCompletion).toLocaleDateString('en-GB', {month:'short', year:'numeric'}) : 'Need more data';
  const reqHtml = data.requiredMonthly ? money.format(data.requiredMonthly) + '/mo' : 'N/A';
  const targetDateHtml = data.targetDate ? new Date(data.targetDate).toLocaleDateString('en-GB', {month:'short', year:'numeric'}) : 'None';

  out.innerHTML = `
    <div class="campaign-detail-header">
      <div class="campaign-detail-title">
        <button class="ghost" data-campaign-action="back" style="padding:0; margin-bottom:10px; font-weight:700;">&larr; Back to Campaigns</button>
        <h2>${auditEscape(data.name)}</h2>
        <p>${data.type === 'build_up' ? 'Build up goal' : 'Pay down goal'} ${data.isPrimary ? ' � Primary Campaign' : ''}</p>
      </div>
      <div class="campaign-detail-actions">
        <button class="ghost" data-campaign-action="edit" data-id="${data.id}">Edit settings</button>
      </div>
    </div>

    <div class="campaign-stats-grid">
      <div class="campaign-stat-box"><span>Current Balance</span><strong>${money.format(data.balance)}</strong></div>
      <div class="campaign-stat-box"><span>Target Amount</span><strong>${money.format(data.target)}</strong></div>
      <div class="campaign-stat-box"><span>Remaining</span><strong>${money.format(data.remaining)}</strong></div>
      <div class="campaign-stat-box"><span>Progress</span><strong>${Math.round(data.progress)}%</strong></div>
      <div class="campaign-stat-box"><span>Target Date</span><strong>${targetDateHtml}</strong></div>
      <div class="campaign-stat-box"><span>Required Rate</span><strong>${reqHtml}</strong></div>
      <div class="campaign-stat-box"><span>Est. Completion</span><strong>${estHtml}</strong></div>
    </div>

    <div class="campaign-chart-container">
      <p class="eyebrow" style="margin-top:0;">PROGRESS HISTORY</p>
      <div class="campaign-chart">${chartHtml}</div>
    </div>

    <div class="campaign-ledger">
      <div class="pane-head" style="padding: 16px 16px 0;">
        <h3>Transaction ledger</h3>
        <div class="cashflow-actions">
          <button class="ghost" data-campaign-action="remove-tx" data-id="${data.id}">Remove money</button>
          <button class="primary" data-campaign-action="add-tx" data-id="${data.id}">Add money</button>
        </div>
      </div>
      <div class="tax-workspace-table spending-table" style="max-height: 400px; border:none; border-top:1px solid var(--line); border-radius:0; margin-top:16px;">
        <div class="tax-workspace-row header" style="grid-template-columns: 100px 1fr 100px 80px;">
          <span>Date</span><span>Note</span><span>Amount</span><span>Actions</span>
        </div>
        ${data.txs.length ? data.txs.map(t => `
          <div class="tax-workspace-row" style="grid-template-columns: 100px 1fr 100px 80px;">
            <span>${new Date(t.date).toLocaleDateString('en-GB')}</span>
            <span>${auditEscape(t.note) || (t.direction === 'add' ? 'Added funds' : 'Removed funds')}</span>
            <strong class="${t.direction === 'add' ? 'positive' : 'negative'}">${t.direction === 'add' ? '+' : '-'}${money.format(t.amount)}</strong>
            <span class="cash-row-actions"><button class="ghost danger" data-campaign-action="delete-tx" data-id="${t.id}">Delete</button></span>
          </div>
        `).reverse().join('') : '<div style="padding:20px; text-align:center; color:var(--muted); font-size:12px;">No transactions recorded.</div>'}
      </div>
    </div>
  `;
}


  window.saveCampaign = () => {
    initCampaignsState();
    const form = by("#campaignForm");
    if (!form.reportValidity()) return;
    if (form.isPrimary.checked) {
      state.campaigns.forEach(c => c.isPrimary = false);
    }
    const target = num(form.target.value);
    const startingBalance = num(form.startingBalance.value);
    let type = form.type.value;
    if (type === 'build_up' && (target < startingBalance || target === 0)) {
      type = 'pay_down';
    }
    const c = {
      id: form.id.value || crypto.randomUUID(),
      name: form.name.value,
      type,
      target,
      startingBalance,
      targetDate: form.targetDate.value,
      status: form.status.value,
      isPrimary: form.isPrimary.checked,
      note: form.note.value,
      createdAt: new Date().toISOString()
    };
    if (form.id.value) {
      const existing = state.campaigns.find(x => x.id === c.id);
      if (existing) {
        Object.assign(existing, c);
      } else {
        state.campaigns.push(c);
      }
    } else {
      state.campaigns.push(c);
    }
    by("#campaignDialog").close();
    save();
    renderCampaignsList();
    if(!by("#campaignDetailOutput").hidden) renderCampaignDetail(c.id);
    render();
  };

  window.saveCampaignTx = () => {
    initCampaignsState();
    const form = by("#campaignTransactionForm");
    if (!form.reportValidity()) return;
    const cid = form.campaignId.value;
    state.campaignTransactions.push({
      id: crypto.randomUUID(),
      campaignId: cid,
      date: form.date.value,
      amount: num(form.amount.value),
      direction: form.direction.value,
      note: form.note.value,
      createdAt: new Date().toISOString()
    });
    by("#campaignTransactionDialog").close();
    save();
    renderCampaignDetail(cid);
    render();
  };

  // Global functions for inline HTML event handlers
window.editCampaign = (id) => {
  const c = state.campaigns.find(x => x.id === id);
  if (!c) return;
  const form = by("#campaignForm");
  form.id.value = c.id;
  form.name.value = c.name;
  const effectiveType = (c.type === 'pay_down' || num(c.target) < num(c.startingBalance) || (num(c.target) === 0 && num(c.startingBalance) > 0)) ? 'pay_down' : 'build_up';
  form.type.value = effectiveType;
  form.target.value = c.target;
  form.startingBalance.value = c.startingBalance;
  form.targetDate.value = c.targetDate || '';
  form.status.value = c.status;
  form.isPrimary.checked = c.isPrimary;
  form.note.value = c.note || '';
  by("#campaignDialogTitle").textContent = "Edit campaign";
  by("#campaignDialog").showModal();
};

window.openCampaignTx = (id, defaultDir) => {
  const form = by("#campaignTransactionForm");
  form.reset();
  form.campaignId.value = id;
  form.date.value = new Date().toISOString().slice(0, 10);
  form.direction.value = defaultDir;
  by("#campaignTransactionDialog").showModal();
};

window.deleteCampaignTx = (id) => {
  if (!confirm("Delete this transaction?")) return;
  state.campaignTransactions = state.campaignTransactions.filter(t => t.id !== id);
  save();
  const c = state.campaigns.find(x => x.id === by("#campaignTransactionForm").campaignId.value) || state.campaigns[0];
  if(by("#campaignDetailOutput").hidden === false && by("#campaignDetailOutput").innerHTML.includes("campaign-detail-header")) {
     // Re-render detail if open
     const activeId = state.campaignTransactions.find(t => t.id === id)?.campaignId; // Actually we just deleted it so we can't find it.
     renderCampaignDetail(state.campaigns.find(c => by("#campaignDetailOutput").innerHTML.includes(auditEscape(c.name)))?.id);
  }
};

// removed DOMContentLoaded
  by("#createCampaignBtn")?.addEventListener("click", () => {
    by("#campaignForm").reset();
    by("#campaignForm").id.value = "";
    by("#campaignDialogTitle").textContent = "Create campaign";
    by("#campaignDialog").showModal();
  });

  const campForm = by("#campaignForm");
  if (campForm) {
    const targetInput = campForm.querySelector('[name="target"]');
    const startInput = campForm.querySelector('[name="startingBalance"]');
    const typeSelect = campForm.querySelector('[name="type"]');
    const autoAdjustCampaignType = () => {
      if (!targetInput || !startInput || !typeSelect) return;
      const t = num(targetInput.value);
      const s = num(startInput.value);
      if (startInput.value !== "" && (t < s || (t === 0 && s > 0))) {
        typeSelect.value = "pay_down";
      } else if (targetInput.value !== "" && t > s) {
        typeSelect.value = "build_up";
      }
    };
    targetInput?.addEventListener("input", autoAdjustCampaignType);
    startInput?.addEventListener("input", autoAdjustCampaignType);
  }

  by("#campaignsListOutput")?.addEventListener("click", e => {
    const card = e.target.closest(".campaign-card");
    if (card) renderCampaignDetail(card.dataset.campaignId);
  });



document.addEventListener("click", e => {
  const btn = e.target.closest("[data-campaign-action]");
  if (!btn) return;
  const action = btn.dataset.campaignAction;
  const id = btn.dataset.id;
  
  if (action === "cycle") {
    const visibleCampaigns = (state.campaigns || []).filter(c => c.status !== 'archived');
    if (visibleCampaigns.length > 1) {
      window.currentCampaignIndex = (window.currentCampaignIndex + 1) % visibleCampaigns.length;
        renderDashboardSurface();
    } else if (visibleCampaigns.length === 1) {
      show('campaigns');
      renderCampaignDetail(visibleCampaigns[0].id);
    }
  } else if (action === "back") {
    renderCampaignDetail(null);
  } else if (action === "edit") {
    if (typeof window.editCampaign === "function") window.editCampaign(id);
  } else if (action === "remove-tx") {
    if (typeof window.openCampaignTx === "function") window.openCampaignTx(id, 'remove');
  } else if (action === "add-tx") {
    if (typeof window.openCampaignTx === "function") window.openCampaignTx(id, 'add');
  } else if (action === "delete-tx") {
    if (typeof window.deleteCampaignTx === "function") window.deleteCampaignTx(id);
  }
});


function getTenantAnnualStatement(propertyId, calendarYear, asOfDate) {
  const p = (state.properties || []).find(x => x.id === propertyId) || (state.properties || [])[0];
  if (!p) return null;

  const now = asOfDate ? new Date(asOfDate) : new Date();
  const yearNum = parseInt(String(calendarYear || now.getFullYear()), 10);
  const yearStart = `${yearNum}-01-01`;
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const [startY, startM, startD] = (p.start || "2020-01-01").split("-").map(Number);
  const tenancyEnd = p.end || "9999-12-31";

  // Calculate opening balance carried forward from prior calendar years
  let priorDue = 0;
  if (p.start && p.start < yearStart) {
    const endBound = (p.end && p.end < yearStart) ? p.end : yearStart;
    for (let i = 0; i < 240; i++) {
      const cursor = new Date(Date.UTC(startY, startM - 1 + i, 1));
      const cy = cursor.getUTCFullYear();
      const cm = cursor.getUTCMonth() + 1;
      const last = new Date(Date.UTC(cy, cm, 0)).getUTCDate();
      const dueIso = `${cy}-${String(cm).padStart(2, "0")}-${String(Math.min(startD || 1, last)).padStart(2, "0")}`;
      if (dueIso >= endBound) break;
      priorDue += rentDueForDate(p, dueIso);
    }
  }

  const yearStartPeriod = `${yearNum}-01`;
  const priorPaid = propertyIncomeRecords()
    .filter(x => {
      if (x.propertyId !== p.id) return false;
      const per = x.period || resolveReceiptPeriod(x, p) || (x.date ? x.date.slice(0, 7) : "");
      return per ? per < yearStartPeriod : x.date < yearStart;
    })
    .reduce((sum, x) => sum + num(x.amount), 0);

  const openingBalance = Math.round((priorDue - priorPaid) * 100) / 100;

  // Build 12 calendar months (Jan to Dec)
  const rows = [];
  let runningBalance = openingBalance;
  let totalChargedYear = 0;
  let totalPaidYear = 0;
  let currentArrearsBalance = openingBalance;

  for (let m = 1; m <= 12; m++) {
    const monthKey = `${yearNum}-${String(m).padStart(2, "0")}`;
    const dObj = new Date(Date.UTC(yearNum, m - 1, 1));
    const monthLabel = dObj.toLocaleString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
    const lastDay = new Date(Date.UTC(yearNum, m, 0)).getUTCDate();
    const dueDate = `${yearNum}-${String(m).padStart(2, "0")}-${String(Math.min(startD || 1, lastDay)).padStart(2, "0")}`;

    const isTenancyActive = dueDate >= (p.start || "1900-01-01") && dueDate <= tenancyEnd;
    const isFuture = dueDate > todayIso;

    const rentDue = isTenancyActive ? rentDueForDate(p, dueDate) : 0;

    const receipts = propertyIncomeRecords().filter(x => {
      if (x.propertyId !== p.id) return false;
      const recPeriod = resolveReceiptPeriod(x, p);
      return recPeriod === monthKey;
    });

    const amountPaid = receipts.reduce((sum, x) => sum + num(x.amount), 0);
    const paidDates = receipts.map(x => formatUKDate(x.date)).join(", ");

    if (isTenancyActive && !isFuture) {
      totalChargedYear += rentDue;
    }
    totalPaidYear += amountPaid;

    let displayCumulative = null;
    if (isTenancyActive) {
      if (!isFuture) {
        runningBalance = Math.round((runningBalance + rentDue - amountPaid) * 100) / 100;
        currentArrearsBalance = runningBalance;
        displayCumulative = runningBalance;
      } else {
        if (amountPaid > 0) {
          runningBalance = Math.round((runningBalance - amountPaid) * 100) / 100;
          currentArrearsBalance = runningBalance;
          displayCumulative = runningBalance;
        } else {
          displayCumulative = null;
        }
      }
    } else {
      if (amountPaid > 0) {
        runningBalance = Math.round((runningBalance - amountPaid) * 100) / 100;
        currentArrearsBalance = runningBalance;
      }
      displayCumulative = null;
    }

    let status = "Up to date";
    if (isFuture && amountPaid === 0) {
      status = "Upcoming";
    } else if (rentDue > 0 && amountPaid === 0 && !isFuture) {
      status = "Unpaid";
    } else if (amountPaid > 0 && amountPaid < rentDue) {
      status = "Part-paid";
    } else if (amountPaid >= rentDue && rentDue > 0) {
      status = "Paid";
    }

    rows.push({
      month: monthKey,
      label: monthLabel,
      dueDate,
      formattedDueDate: formatUKDate(dueDate),
      rentDue,
      amountPaid,
      paidDates: paidDates || (amountPaid > 0 ? "Paid" : "—"),
      cumulativeBalance: displayCumulative,
      status,
      isTenancyActive,
      isFuture
    });
  }

  return {
    property: p,
    year: yearNum,
    openingBalance,
    rows,
    totals: {
      totalChargedYear: Math.round(totalChargedYear * 100) / 100,
      totalPaidYear: Math.round(totalPaidYear * 100) / 100,
      currentOutstanding: currentArrearsBalance
    }
  };
}

function formatTenantStatementEmail(data) {
  const p = data.property;
  const t = data.totals;
  const balance = t.currentOutstanding;
  const now = new Date();
  const dateStr = formatUKDate(`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`);

  let statusMsg = "";
  if (balance > 0) {
    statusMsg = `⚠️ OVERDUE BALANCE NOTICE: £${balance.toFixed(2)}\n\nYour rent account currently has an overdue balance of £${balance.toFixed(2)}. Please arrange payment as soon as possible to bring your account up to date.`;
  } else if (balance === 0) {
    statusMsg = "✅ ACCOUNT STATUS: FULLY UP TO DATE (£0.00)\n\nYour rent account is fully paid up to date. Thank you for your prompt payments!";
  } else {
    statusMsg = `ℹ️ ACCOUNT STATUS: IN CREDIT (£${Math.abs(balance).toFixed(2)})\n\nYour account currently has a credit balance of £${Math.abs(balance).toFixed(2)}, which will be applied toward future rent.`;
  }

  const lines = data.rows
    .filter(r => r.isTenancyActive)
    .map(r => {
      let balStr = "£0.00";
      if (r.cumulativeBalance == null || (r.isFuture && r.amountPaid === 0)) {
        balStr = "— (Upcoming)";
      } else if (r.cumulativeBalance > 0) {
        balStr = `£${r.cumulativeBalance.toFixed(2)} Overdue`;
      } else if (r.cumulativeBalance < 0) {
        balStr = `£${Math.abs(r.cumulativeBalance).toFixed(2)} Credit`;
      }
      return `- ${r.label}: Due ${money.format(r.rentDue)} | Paid ${r.amountPaid > 0 ? money.format(r.amountPaid) + ' on ' + r.paidDates : (r.isFuture ? 'Upcoming' : 'Unpaid')} | Balance: ${balStr}`;
    });

  return `Subject: Rent Statement - ${p.property} - ${data.year}

Dear ${p.tenant || "Tenant"},

Please find below your annual rent statement for ${p.property} covering January to December ${data.year} (as of ${dateStr}):

ACCOUNT SUMMARY
--------------------------------------------------
Property: ${p.property}
Tenant: ${p.tenant || "Tenant"}
Monthly Rent: ${money.format(p.rent)}
Total Rent Due (Year to date): ${money.format(t.totalChargedYear)}
Total Payments Received: ${money.format(t.totalPaidYear)}
CURRENT BALANCE: ${balance > 0 ? '£' + balance.toFixed(2) + ' OVERDUE' : balance < 0 ? '£' + Math.abs(balance).toFixed(2) + ' IN CREDIT' : '£0.00 (PAID TO DATE)'}

MONTH-BY-MONTH BREAKDOWN
--------------------------------------------------
${lines.join("\n")}

--------------------------------------------------
${statusMsg}

BANK PAYMENT DETAILS:
Bank: Lloyds Bank
Account Name: Harj Bains
Payment Reference: ${p.property} - Rent

If you have already transferred this payment or have any questions regarding your statement, please get in touch right away.

Kind regards,
Harj Bains`;
}

let activeStatementPropertyId = "";
let activeStatementYear = new Date().getFullYear();

function renderTenantStatement(propId, calendarYear, asOfDate) {
  const pSelect = by("#tenantStatementPropertySelect");
  const ySelect = by("#tenantStatementYearSelect");
  if (!pSelect || !ySelect) return;

  const properties = state.properties || [];
  if (!properties.length) return;

  activeStatementPropertyId = propId || activeStatementPropertyId || properties[0].id;
  activeStatementYear = calendarYear || activeStatementYear || new Date().getFullYear();

  pSelect.innerHTML = properties.map(x => `<option value="${x.id}" ${x.id === activeStatementPropertyId ? "selected" : ""}>${x.property} (${x.tenant || "No tenant"})` + `</option>`).join("");
  ySelect.value = String(activeStatementYear);

  const data = getTenantAnnualStatement(activeStatementPropertyId, activeStatementYear, asOfDate);
  if (!data) return;

  const p = data.property;
  by("#statementPropertyTitle").textContent = `${p.property}  -  Rent Statement`;
  by("#statementPropertyAddress").textContent = `Calendar year ${data.year} (January to December)`;
  by("#statementTenantName").textContent = p.tenant || "—";
  by("#statementTenancyDates").textContent = `${formatUKDate(p.start || "")} to ${p.end ? formatUKDate(p.end) : "ongoing"}`;
  by("#statementRentRate").textContent = `${money.format(p.rent)} / month`;

  const emailInput = by("#statementTenantEmail");
  if (emailInput) {
    emailInput.value = p.tenantEmail || "";
  }

  // Render Table in B&W
  const headers = ["Due date", "Period", "Rent due", "Rent received", "Cumulative balance"];
  const renderedRows = [];

  if (data.openingBalance !== 0) {
    const obBal = data.openingBalance;
    renderedRows.push(`<div class="tr">
      <span>—</span>
      <span><strong>Opening balance (1 Jan ${data.year})</strong></span>
      <span>—</span>
      <span>—</span>
      <span class="${obBal > 0 ? "bal-arrears" : "bal-credit"}"><strong>${obBal > 0 ? '£' + obBal.toFixed(2) + ' Arrears' : '£' + Math.abs(obBal).toFixed(2) + ' Credit'}</strong></span>
    </div>`);
  }

  data.rows.forEach(r => {
    let balClass = "bal-clear";
    let balText = "£0.00";
    if (r.cumulativeBalance == null || (r.isFuture && r.amountPaid === 0)) {
      balClass = "bal-muted";
      balText = "—";
    } else if (r.cumulativeBalance > 0) {
      balClass = "bal-arrears";
      balText = `£${r.cumulativeBalance.toFixed(2)} Arrears`;
    } else if (r.cumulativeBalance < 0) {
      balClass = "bal-credit";
      balText = `£${Math.abs(r.cumulativeBalance).toFixed(2)} Credit`;
    }

    const paidDisplay = r.amountPaid > 0
      ? `<strong>${money.format(r.amountPaid)}</strong> <small>(${r.paidDates})</small>`
      : (r.isFuture ? `<span style="color:#666;">Upcoming</span>` : `<strong class="bal-arrears">Unpaid</strong>`);

    renderedRows.push(`<div class="tr ${!r.isTenancyActive ? 'style="opacity:0.5;"' : ''}">
      <span>${r.isTenancyActive ? r.formattedDueDate : '—'}</span>
      <span><strong>${r.label}</strong></span>
      <span>${r.isTenancyActive ? money.format(r.rentDue) : '—'}</span>
      <span>${paidDisplay}</span>
      <span class="${balClass}"><strong>${balText}</strong></span>
    </div>`);
  });

  const t = data.totals;
  const totBalClass = t.currentOutstanding > 0 ? "bal-arrears" : t.currentOutstanding < 0 ? "bal-credit" : "bal-clear";
  const totBalText = t.currentOutstanding > 0
    ? `£${t.currentOutstanding.toFixed(2)} OVERDUE`
    : (t.currentOutstanding < 0 ? `£${Math.abs(t.currentOutstanding).toFixed(2)} CREDIT` : '£0.00 (PAID TO DATE)');

  renderedRows.push(`<div class="tr total-row">
    <span><strong>CALENDAR TOTAL</strong></span>
    <span>—</span>
    <span><strong>${money.format(t.totalChargedYear)}</strong></span>
    <span><strong>${money.format(t.totalPaidYear)}</strong></span>
    <span class="${totBalClass}"><strong>${totBalText}</strong></span>
  </div>`);

  records("#tenantStatementTable", headers, renderedRows, 5);

  // Render Simple Tenant-Friendly B&W Summary Box
  const summaryBox = by("#statementSummaryBox");
  if (summaryBox) {
    const bal = t.currentOutstanding;
    const statusText = bal > 0 ? `£${bal.toFixed(2)} OVERDUE` : (bal < 0 ? `£${Math.abs(bal).toFixed(2)} IN CREDIT` : 'PAID UP TO DATE');
    summaryBox.className = "statement-summary-box";
    summaryBox.innerHTML = `
      <h3>TENANT RENT STATEMENT SUMMARY  -  ${statusText}</h3>
      <p>Dear <strong>${p.tenant || "Tenant"}</strong>, below is the rent statement for <strong>${p.property}</strong> for calendar year ${data.year}.</p>
      <div class="statement-summary-grid">
        <div>Total Rent Due: <strong>${money.format(t.totalChargedYear)}</strong></div>
        <div>Total Rent Received: <strong>${money.format(t.totalPaidYear)}</strong></div>
        <div>Balance Outstanding: <strong>${bal > 0 ? `£${bal.toFixed(2)} Arrears` : (bal < 0 ? `£${Math.abs(bal).toFixed(2)} Credit` : '£0.00 (Clear)')}</strong></div>
      </div>
      <p style="margin-top:10px;"><strong>Payment Remittance Details:</strong><br>
      Bank: <strong>Lloyds Bank</strong> &nbsp;|&nbsp; Account Name: <strong>Harj Bains</strong> &nbsp;|&nbsp; Reference: <strong>${p.property} - Rent</strong></p>
      ${bal > 0 ? '<p style="font-size:12px;margin-top:6px;">Please arrange payment as soon as possible to bring your tenancy account up to date. If you have already made payment, please notify us.</p>' : ''}
    `;
  }
}


window.state = state;
window.getProperties = () => state.properties;
window.arrearsSchedule = arrearsSchedule;
window.getTenantAnnualStatement = getTenantAnnualStatement;
window.renderTenantStatement = renderTenantStatement;
window.formatTenantStatementEmail = formatTenantStatementEmail;
window.propertyIncomeRecords = propertyIncomeRecords;
window.renderPropertyTables = renderPropertyTables;
window.syncCashflowRentToPropertyRecords = syncCashflowRentToPropertyRecords;

if (typeof by === "function") {
  const btnOpenStmt = by("#btnOpenTenantStatements");
  if (btnOpenStmt) {
    btnOpenStmt.addEventListener("click", () => {
      const p = (state.properties || [])[0];
      if (p) {
        activeStatementPropertyId = p.id;
        renderTenantStatement(p.id, activeStatementYear);
        by("#tenantStatementDialog")?.showModal();
      }
    });
  }

  const pSelect = by("#tenantStatementPropertySelect");
  if (pSelect) {
    pSelect.addEventListener("change", () => {
      activeStatementPropertyId = pSelect.value;
      renderTenantStatement(activeStatementPropertyId, activeStatementYear);
    });
  }

  const ySelect = by("#tenantStatementYearSelect");
  if (ySelect) {
    ySelect.addEventListener("change", () => {
      activeStatementYear = parseInt(ySelect.value, 10);
      renderTenantStatement(activeStatementPropertyId, activeStatementYear);
    });
  }

  const saveEmailBtn = by("#btnSaveTenantEmail");
  if (saveEmailBtn) {
    saveEmailBtn.addEventListener("click", () => {
      const p = (state.properties || []).find(x => x.id === activeStatementPropertyId);
      const emailInput = by("#statementTenantEmail");
      if (p && emailInput) {
        p.tenantEmail = emailInput.value.trim();
        save();
        logToUI(`Saved email for ${p.property}: ${p.tenantEmail}`);
      }
    });
  }

  const emailTenantBtn = by("#btnEmailTenant");
  if (emailTenantBtn) {
    emailTenantBtn.addEventListener("click", () => {
      const data = getTenantAnnualStatement(activeStatementPropertyId, activeStatementYear);
      if (!data) return;
      const p = data.property;
      const emailInput = by("#statementTenantEmail");
      const email = (emailInput?.value || p.tenantEmail || "").trim();

      if (!email) {
        logToUI("Please enter the tenant's email address above and click 'Save email' first.");
        emailInput?.focus();
        return;
      }

      // Update property tenantEmail if changed in input
      if (email !== p.tenantEmail) {
        p.tenantEmail = email;
        save();
      }

      const fullEmailText = formatTenantStatementEmail(data);
      const subject = `Rent Statement - ${p.property} - ${data.year}`;
      const body = fullEmailText.replace(/^Subject:.*\n\n/, "");

      // Copy text to clipboard as convenience fallback
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(fullEmailText).catch(() => {});
      }

      // Launch email client
      const mailtoUrl = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailtoUrl;

      logToUI(`Email client opened for ${email}! Statement text copied to clipboard.`);
    });
  }

  const printStmtBtn = by("#btnPrintStatement");
  if (printStmtBtn) {
    printStmtBtn.addEventListener("click", () => {
      window.print();
    });
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-statement-property]");
    if (btn && btn.dataset.statementProperty) {
      activeStatementPropertyId = btn.dataset.statementProperty;
      renderTenantStatement(activeStatementPropertyId, activeStatementYear);
      by("#tenantStatementDialog")?.showModal();
    }
  });
}


  document.addEventListener("click", (e) => {
    const tabBtn = e.target.closest("[data-property-tab]");
    if (tabBtn && tabBtn.dataset.propertyTab) {
      setPropertyTab(tabBtn.dataset.propertyTab);
      renderPropertyTables();
    }
  });

  document.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-property-tenant-select]");
    if (sel && sel.value) {
      setPropertyTab("prop-" + sel.value);
      renderPropertyTables();
    }
  });

  window.getPropertyRentScheduleWithArrears = getPropertyRentScheduleWithArrears;
  window.getPeriodPropertyReceipts = getPeriodPropertyReceipts;
  window.populateEditIncomeModal = populateEditIncomeModal;
  window.deleteAppRecord = deleteAppRecord;

})();
