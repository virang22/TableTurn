"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { randomUUID } = require("node:crypto");
const { PrismaClient } = require("../dist/generated/prisma/client");
const { hashPassword } = require("../dist/auth/password");
const { createStaffSession } = require("../dist/auth/session.service");
const { createApp } = require("../dist/app");
const { createStockedOrder } = require("../dist/orders/order.stock.service");
const { updatePersistentOrderStatus } = require("../dist/orders/order.status.service");

const dbURL = new URL(process.env.DATABASE_URL || "postgresql://invalid/invalid");
assert.ok(["postgresql:", "postgres:"].includes(dbURL.protocol) &&
  ["127.0.0.1", "localhost"].includes(dbURL.hostname) && dbURL.port === "5433" &&
  dbURL.pathname === "/tableturn_order_test" && !dbURL.search && !dbURL.hash,
  "Only the isolated local order test database is permitted");

test("Week 2: approved order channels and persistent status transitions", { timeout: 90000 }, async t => {
  const db = new PrismaClient();
  const suffix = randomUUID();
  const companyIds = [];
  let server;
  try {
    const password = "Week2-local-" + suffix;
    const passwordHash = await hashPassword(password);
    async function createCompany(label) {
      const company = await db.company.create({ data: { code: "W2_" + label + suffix, name: "Week 2 local test" } });
      companyIds.push(company.id);
      return company;
    }
    async function createOutlet(company, code) {
      return db.outlet.create({ data: { companyId: company.id, code, name: "Test " + code } });
    }
    async function createStaff(company, outlet, role, credentialId = role) {
      const staff = await db.staff.create({ data: {
        companyId: company.id, outletId: outlet.id, name: role,
        credentialId, passwordHash, role, active: true
      } });
      const session = await createStaffSession(db, { companyCode: company.code, credentialId, password });
      assert.ok(session);
      assert.match(session.token, /^[a-f0-9]{64}$/);
      return { staff, token: session.token, context: { companyId: company.id, outletId: outlet.id, staffId: staff.id } };
    }
    const a = await createCompany("A"), b = await createCompany("B");
    const main = await createOutlet(a, "MAIN"), other = await createOutlet(a, "OTHER"), foreign = await createOutlet(b, "MAIN");
    const cashier = await createStaff(a, main, "CASHIER");
    const cashier2 = await createStaff(a, main, "CASHIER", "CASHIER2");
    const waiter = await createStaff(a, main, "WAITER");
    const desk = await createStaff(a, main, "BANQUET_DESK");
    const manager = await createStaff(a, main, "OUTLET_MANAGER");
    const kitchen = await createStaff(a, main, "KITCHEN");
    const viewer = await createStaff(a, main, "VIEWER");
    const admin = await createStaff(a, main, "ADMINISTRATOR");
    const otherKitchen = await createStaff(a, other, "KITCHEN", "KITCHEN_OTHER");
    const foreignKitchen = await createStaff(b, foreign, "KITCHEN");
    const menu = await db.menuItem.create({ data: {
      company: a.code, outlet: main.code, companyId: a.id, outletId: main.id,
      code: "W2BIRYANI", section: "Biryani", name: "Test biryani",
      fullPrice: 300, halfPrice: 180, station: "TEST", available: true
    } });
    const batch = await db.dumBatch.create({ data: {
      companyId: a.id, outletId: main.id, menuItemId: menu.id,
      capacityTenths: 280, remainingTenths: 280
    } });

    const foreignMenu = await db.menuItem.create({ data: {
      company: b.code, outlet: foreign.code, companyId: b.id, outletId: foreign.id,
      code: "W2BIRYANI", section: "Biryani", name: "Foreign test biryani",
      fullPrice: 999, halfPrice: 600, station: "TEST", available: true
    } });
    await db.menuItem.create({ data: {
      company: a.code, outlet: other.code, companyId: a.id, outletId: other.id,
      code: "W2OTHER", section: "Biryani", name: "Other outlet food",
      fullPrice: 500, station: "TEST", available: true
    } });
    await db.menuItem.create({ data: {
      company: a.code, outlet: main.code, companyId: a.id, outletId: main.id,
      code: "W2BLOCKED", section: "Biryani", name: "Unavailable food",
      fullPrice: 500, station: "TEST", available: false
    } });
    const station = await db.station.create({ data: { outletId: main.id, code: "TEST", name: "Test station" } });
    const foreignStation = await db.station.create({ data: { outletId: foreign.id, code: "TEST", name: "Foreign test station" } });
    const app = createApp(db);
    await new Promise((resolve, reject) => {
      server = app.listen(0, "127.0.0.1", resolve);
      server.once("error", reject);
    });
    const base = "http://127.0.0.1:" + server.address().port;
    async function request(method, route, data, actor) {
      const res = await fetch(base + route, {
        method,
        headers: { "Content-Type": "application/json", ...(actor ? { Authorization: "Bearer " + actor.token } : {}) },
        body: JSON.stringify(data)
      });
      return { status: res.status, body: await res.json() };
    }
    const createInput = source => ({
      source, total: 1, companyId: b.id, outletId: foreign.id, staffId: foreignKitchen.staff.id,
      items: [{ itemId: menu.code, batchId: batch.id, quantity: 1, plateSize: "full", unitPrice: 1, subtotal: 1 },
        { itemId: menu.code, batchId: batch.id, quantity: 1, plateSize: "half", unitPrice: 1, subtotal: 1 }]
    });
    const orderState = id => db.order.findUniqueOrThrow({ where: { id }, include: { items: true } });
    const stock = async () => (await db.dumBatch.findUniqueOrThrow({ where: { id: batch.id } })).remainingTenths;
    const create = async (source, actor) => {
      const res = await request("POST", "/api/v1/orders", createInput(source), actor);
      assert.equal(res.status, 201, JSON.stringify(res.body));
      const saved = await orderState(res.body.data.id);
      assert.equal(saved.companyId, a.id); assert.equal(saved.outletId, main.id);
      assert.equal(saved.staffId, actor.staff.id); assert.equal(saved.source, source);
      assert.equal(saved.status, "pending"); assert.equal(saved.total, 480);
      assert.deepEqual(saved.items.map(i => i.unitPrice).sort((x,y) => x-y), [180,300]);
      assert.deepEqual(saved.items.map(i => i.subtotal).sort((x,y) => x-y), [180,300]);
      const alloc = await db.orderBatchAllocation.findFirstOrThrow({ where: { orderId: saved.id, batchId: batch.id } });
      assert.equal(alloc.unitsTenths, 16);
      return saved.id;
    };
    const patch = (id, status, actor, extra = {}) =>
      request("PATCH", "/api/v1/orders/" + id + "/status", { status, ...extra }, actor);
    async function unchanged(id, before) {
      const after = await orderState(id);
      assert.equal(after.status, before.status);
      assert.equal(after.updatedAt.getTime(), before.updatedAt.getTime());
      assert.equal(after.total,before.total);
      assert.deepEqual(after.items.slice().sort((a,b)=>a.id.localeCompare(b.id)),
        before.items.slice().sort((a,b)=>a.id.localeCompare(b.id)));
    }
    await t.test("Real application mounts health, auth, tenant and authenticated menu routes", async () => {
      assert.equal((await request("GET", "/health")).status, 200);
      assert.equal((await request("GET", "/api/v1/auth/me")).status, 401);
      assert.equal((await request("GET", "/api/v1/auth/me", undefined, cashier)).status, 200);
      const loggedIn = await request("POST", "/api/v1/auth/login", {
        companyCode: a.code, credentialId: "CASHIER", password
      });
      assert.equal(loggedIn.status, 200);
      assert.equal((await request("GET", "/api/v1/outlets/" + main.id, undefined, cashier)).status, 200);
      assert.equal((await request("GET", "/api/v1/outlets/" + foreign.id, undefined, cashier)).status, 404);
      assert.equal((await request("GET", "/api/v1/stations/" + station.id, undefined, cashier)).status, 200);
      assert.equal((await request("GET", "/api/v1/stations/" + foreignStation.id, undefined, cashier)).status, 404);
      const path = "/api/v1/outlets/" + main.id + "/menu";
      assert.equal((await request("GET", path)).status, 401);
      const own = await request("GET", path, undefined, manager);
      assert.equal(own.status, 200);
      assert.equal(own.body.length, 1);
      assert.equal(own.body[0].id, menu.id);
      assert.equal(own.body[0].fullPrice, 300);
      assert.deepEqual(own.body[0].batches, [{ id: batch.id, remainingTenths: 280 }]);
      const named = await request("GET", "/api/v1/outlets/MAIN/menu", undefined, cashier);
      assert.equal(named.status, 200);
      assert.equal(named.body[0].id, menu.id);
      const booking = await request("GET", path, undefined, desk);
      assert.equal(booking.status, 200);
      assert.equal(booking.body[0].batches, undefined);
      assert.equal((await request("GET", "/api/v1/outlets/" + other.id + "/menu", undefined, cashier)).status, 404);
      assert.equal((await request("GET", "/api/v1/outlets/" + foreign.id + "/menu", undefined, cashier)).status, 404);
      const foreignResult = await request("GET", "/api/v1/outlets/MAIN/menu", undefined, foreignKitchen);
      assert.equal(foreignResult.status, 200);
      assert.equal(foreignResult.body[0].id, foreignMenu.id);
      assert.equal(foreignResult.body[0].fullPrice, 999);
      assert.equal((await request("POST", "/api/v1/orders", createInput("counter"))).status, 401);
      assert.equal(await stock(), 280);
    });
    const ids = {};
    for (const [source, actor, key] of [
      ["counter", cashier, "counter"], ["captain", waiter, "captain"],
      ["counter", manager, "managerCounter"], ["captain", manager, "managerCaptain"],
      ["order_desk", cashier, "cashierDesk"], ["order_desk", manager, "managerDesk"]
    ]) {
      await t.test("Persist " + source + " by " + actor.staff.role + " with correct server prices and source", async () => {
        ids[key] = await create(source, actor);
      });
    }
    assert.ok(ids.counter && ids.captain && ids.managerCounter && ids.managerCaptain && ids.cashierDesk && ids.managerDesk, "Channel setup must succeed");
    const id = ids.counter, captainId = ids.captain, managerId = ids.managerCounter;
    await t.test("All six orders deduct exact batch stock", async () => assert.equal(await stock(), 184));
    await t.test("Customer QR and mismatched roles cannot create orders", async () => {
      const before = await stock(), count = await db.order.count({ where: { companyId: a.id } });
      for (const actor of [cashier, waiter, manager, desk, admin, kitchen, viewer]) {
        for (const source of ["table_qr"]) {
          assert.equal((await request("POST", "/api/v1/orders", createInput(source), actor)).status, 403);
        }
      }
      for (const actor of [desk, admin, kitchen, viewer]) {
        for (const source of ["counter", "captain", "order_desk"]) {
          assert.equal((await request("POST", "/api/v1/orders", createInput(source), actor)).status, 403);
        }
      }
      assert.equal((await request("POST", "/api/v1/orders", createInput("counter"), waiter)).status, 403);
      assert.equal((await request("POST", "/api/v1/orders", createInput("captain"), cashier)).status, 403);
      await assert.rejects(() => createStockedOrder(db, desk.context, createInput("counter")), e => e.status === 403);
      assert.equal((await request("POST", "/api/v1/orders", createInput("order_desk"), waiter)).status, 403);
      await assert.rejects(() => createStockedOrder(db, waiter.context, createInput("order_desk")), e => e.status === 403);
      await assert.rejects(() => createStockedOrder(db, desk.context, createInput("order_desk")), e => e.status === 403);
      await assert.rejects(() => createStockedOrder(db, {...manager.context, outletId: other.id}, createInput("counter")), e => e.status === 401);
      assert.equal(await stock(), before);
      assert.equal(await db.order.count({ where: { companyId: a.id } }), count);
    });
    await t.test("Anonymous, viewer and administrator status changes denied", async () => {
      const before = await orderState(id);
      assert.equal((await patch(id,"preparing")).status,401);
      assert.equal((await patch(id,"preparing",viewer)).status,403);
      assert.equal((await patch(id,"preparing",admin)).status,403);
      await unchanged(id,before);
    });
    await t.test("Different outlet/company and unknown order return not found", async () => {
      const before = await orderState(id);
      assert.equal((await patch(id,"preparing",otherKitchen)).status,404);
      assert.equal((await patch(id,"preparing",foreignKitchen)).status,404);
      assert.equal((await patch(randomUUID(),"preparing",kitchen)).status,404);
      await unchanged(id,before);
    });
    await t.test("Invalid status values and missing status rejected without mutation", async () => {
      const before = await orderState(id);
      for (const invalid of [null, 1, "READY", "unknown", {}, []]) {
        assert.equal((await patch(id,invalid,kitchen)).status,400);
      }
      assert.equal((await request("PATCH","/api/v1/orders/"+id+"/status",{},kitchen)).status,400);
      await unchanged(id,before);
    });
    await t.test("Illegal pending-to-served and repeated pending rejected", async () => {
      const before = await orderState(id), beforeStock = await stock();
      for (const target of ["pending","ready","served"]) {
        assert.equal((await patch(id,target,kitchen)).status,409);
      }
      await unchanged(id,before); assert.equal(await stock(),beforeStock);
    });
    await t.test("Unauthorized staff cannot move pending to preparing or cancel another staff's order", async () => {
      const before = await orderState(id);
      assert.equal((await patch(id,"preparing",cashier)).status,403);
      assert.equal((await patch(id,"cancelled",cashier2)).status,403);
      assert.equal((await patch(id,"cancelled",manager)).status,403);
      assert.equal((await patch(id,"cancelled",desk)).status,403);
      await unchanged(id,before);
    });
    await t.test("Kitchen moves pending to preparing; client cannot change tenant, price or owner", async () => {
      const before = await stock();
      const res = await patch(id,"preparing",kitchen,{companyId:b.id,outletId:foreign.id,staffId:viewer.staff.id,total:1});
      assert.equal(res.status,200,JSON.stringify(res.body));
      assert.equal(res.body.data.status,"preparing");
      const row = await orderState(id);
      assert.equal(row.status,"preparing"); assert.equal(row.total,480);
      assert.equal(row.companyId,a.id); assert.equal(row.outletId,main.id); assert.equal(row.staffId,cashier.staff.id);
      assert.equal(await stock(),before);
    });
    await t.test("Illegal preparing-to-served rejected; kitchen can mark ready", async () => {
      const before = await orderState(id);
      for (const target of ["pending","preparing","served"]) {
        assert.equal((await patch(id,target,waiter)).status,409);
      }
      await unchanged(id,before);
      assert.equal((await patch(id,"ready",kitchen)).status,200);
      assert.equal((await orderState(id)).status,"ready");
    });
    await t.test("Ready cannot revert or cancel; waiter can serve", async () => {
      const before = await orderState(id);
      for (const bad of ["pending","preparing","cancelled","ready"]) {
        assert.equal((await patch(id,bad,kitchen)).status,409);
      }
      await unchanged(id,before);
      assert.equal((await patch(id,"served",kitchen)).status,403);
      assert.equal((await patch(id,"served",waiter)).status,200);
      assert.equal((await orderState(id)).status,"served");
    });
    await t.test("Served and cancelled are terminal; all subsequent transitions rejected", async () => {
      const before = await orderState(id);
      for (const target of ["pending","preparing","ready","served","cancelled"]) {
        assert.equal((await patch(id,target,waiter)).status,409);
      }
      await unchanged(id,before);
      const beforeStock=await stock();
      assert.equal((await patch(captainId,"cancelled",waiter)).status,200);
      const cancelled=await orderState(captainId);
      assert.equal(cancelled.status,"cancelled");
      for (const target of ["pending","preparing","ready","served","cancelled"]) {
        assert.equal((await patch(captainId,target,waiter)).status,409);
      }
      await unchanged(captainId,cancelled); assert.equal(await stock(),beforeStock);
    });
    await t.test("Preparing-to-cancelled allowed for creator without invented stock return", async () => {
      assert.equal((await patch(managerId,"preparing",kitchen)).status,200);
      const beforeStock=await stock();
      assert.equal((await patch(managerId,"cancelled",manager)).status,200);
      assert.equal((await orderState(managerId)).status,"cancelled");
      assert.equal(await stock(),beforeStock);
    });
    await t.test("Concurrent identical transitions accept exactly one", async () => {
      const raceId = await create("counter",cashier);
      const results = await Promise.all([patch(raceId,"preparing",kitchen),patch(raceId,"preparing",kitchen)]);
      assert.deepEqual(results.map(r=>r.status).sort((a,b)=>a-b),[200,409]);
      assert.equal((await orderState(raceId)).status,"preparing");
    });
    await t.test("Direct service calls cannot bypass active staff and role checks", async () => {
      const directId = await create("counter",cashier);
      const before=await orderState(directId);
      await assert.rejects(() => updatePersistentOrderStatus(db,viewer.context,directId,{status:"preparing"}),e=>e.status===403);
      await assert.rejects(() => updatePersistentOrderStatus(db,{...kitchen.context,outletId:other.id},directId,{status:"preparing"}),e=>e.status===401);
      await db.staff.update({where:{id:kitchen.staff.id},data:{active:false}});
      await assert.rejects(() => updatePersistentOrderStatus(db,kitchen.context,directId,{status:"preparing"}),e=>e.status===401);
      assert.equal((await patch(directId,"preparing",kitchen)).status,401);
      await unchanged(directId,before);
    });
  } finally {
    try {
      if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
      if (companyIds.length !== 0) {
        const where = { companyId: { in: companyIds } };
        await db.$transaction(async tx => {
          await tx.orderBatchAllocation.deleteMany({ where });
          await tx.orderItem.deleteMany({ where: { order: where } });
          await tx.order.deleteMany({ where });
          await tx.dumBatch.deleteMany({ where });
          await tx.menuItem.deleteMany({ where });
          await tx.staffSession.deleteMany({ where: { staff: where } });
          await tx.staff.deleteMany({ where });
          await tx.station.deleteMany({ where: { outlet: where } });
          await tx.outlet.deleteMany({ where });
          await tx.company.deleteMany({ where: { id: { in: companyIds } } });
        });
      }
    } finally { await db.$disconnect(); }
  }
});
