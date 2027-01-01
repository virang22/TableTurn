"use strict";
const assert=require("node:assert/strict");
const {test}=require("node:test");
const {randomUUID}=require("node:crypto");
const express=require("express");
const {PrismaClient}=require("../dist/generated/prisma/client");
const {hashPassword}=require("../dist/auth/password");
const {createStaffSession}=require("../dist/auth/session.service");
const {createAuthenticatedOrderRouter}=require("../dist/orders/order.authenticated.routes");
const {createStockedOrder}=require("../dist/orders/order.stock.service");
const dbURL=new URL(process.env.DATABASE_URL || "postgresql://invalid/invalid");
assert.ok(["127.0.0.1","localhost"].includes(dbURL.hostname)&&dbURL.port==="5433"&&dbURL.pathname==="/tableturn_order_test","Local order test database only");
test("First slice: authenticated batch-backed ordering", async t=>{
 const db=new PrismaClient();
 const suffix=randomUUID();
 const companyIds=[];
 let server;
 try {
   const password="Local-test-"+suffix;
   const hash=await hashPassword(password);
   async function fixture(label, role="CASHIER") {
     const company=await db.company.create({data:{code:"SLICE_"+label+suffix,name:"Local slice test"}});
     companyIds.push(company.id);
     const outlet=await db.outlet.create({data:{companyId:company.id,code:"MAIN",name:"Test outlet"}});
     const staff=await db.staff.create({data:{companyId:company.id,outletId:outlet.id,name:"Test staff",credentialId:"TEST",passwordHash:hash,role,active:true}});
     const menu=await db.menuItem.create({data:{company:company.code,outlet:outlet.code,companyId:company.id,outletId:outlet.id,code:"BIRYANI",section:"Biryani",name:"Test chicken biryani",fullPrice:300,halfPrice:180,station:"TEST",available:true}});
     const batch=await db.dumBatch.create({data:{companyId:company.id,outletId:outlet.id,menuItemId:menu.id,capacityTenths:280,remainingTenths:280}});
     return {company,outlet,staff,menu,batch,context:{companyId:company.id,outletId:outlet.id,staffId:staff.id}};
   }
   const a=await fixture("A"), b=await fixture("B"), viewer=await fixture("V","VIEWER");
   const app=express(); app.use(express.json()); app.use("/orders",createAuthenticatedOrderRouter(db));
   server=app.listen(0,"127.0.0.1");
   await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject)});
   const url="http://127.0.0.1:"+server.address().port;
   async function post(route,body,token) {
     const response=await fetch(url+route,{method:"POST",headers:{"content-type":"application/json",...(token?{authorization:"Bearer "+token}:{})},body:JSON.stringify(body)});
     return {status:response.status,body:await response.json()};
   }
   async function login(f) {
     const result=await createStaffSession(db,{companyCode:f.company.code,credentialId:"TEST",password});
     assert.ok(result);
     const token=result.token;
     assert.match(token,/^[a-f0-9]{64}$/);return token;
   }
   const token=await login(a), viewerToken=await login(viewer);
   const line=(f,quantity=1,plateSize="full")=>({itemId:f.menu.code,batchId:f.batch.id,quantity,plateSize});
   const input=(items,source="counter")=>({source,items});
   const stock=async f=>(await db.dumBatch.findUniqueOrThrow({where:{id:f.batch.id}})).remainingTenths;
   await t.test("Reject anonymous order",async()=>assert.equal((await post("/orders",input([line(a)]))).status,401));
   await t.test("Reject viewer and wrong source",async()=>{
     assert.equal((await post("/orders",input([line(viewer)]),viewerToken)).status,403);
     assert.equal((await post("/orders",input([line(a)],"captain"),token)).status,403);
     assert.equal((await post("/orders",input([line(a)],"table_qr"),token)).status,403);
   });
   await t.test("Full and half plates: atomically persist price and stock",async()=>{
     const response=await post("/orders",{...input([{...line(a),unitPrice:1},line(a,1,"half")]),companyId:b.company.id,total:1},token);
     assert.equal(response.status,201,JSON.stringify(response.body));
     const order=response.body.data;
     assert.equal(order.total,480);assert.equal(order.companyId,a.company.id);
     assert.equal(await stock(a),264);
     const allocation=await db.orderBatchAllocation.findFirstOrThrow({where:{orderId:order.id}});
     assert.equal(allocation.unitsTenths,16);
   });
   await t.test("Missing batch is rejected",async()=>{
     assert.equal((await post("/orders",input([{itemId:a.menu.code,quantity:1}]),token)).status,400);
   });
   await t.test("Cross-company batch rejected and no stock lost",async()=>{
     assert.equal((await post("/orders",input([line(b)]),token)).status,409);
     assert.equal(await stock(b),280);
   });
   await t.test("Insufficient stock rolls back all deductions and orders",async()=>{
     const before=await db.order.count({where:{companyId:a.company.id}});
     assert.equal((await post("/orders",input([line(a,100)]),token)).status,409);
     assert.equal(await stock(a),264);assert.equal(await db.order.count({where:{companyId:a.company.id}}),before);
   });
   await t.test("Concurrent requests cannot oversell",async()=>{
     await db.dumBatch.update({where:{id:a.batch.id},data:{remainingTenths:10}});
     const results=await Promise.allSettled([createStockedOrder(db,a.context,input([line(a)])),createStockedOrder(db,a.context,input([line(a)]))]);
     assert.equal(results.filter(x=>x.status==="fulfilled").length,1);
     assert.equal(await stock(a),0);
   });
   await t.test("Closed batch rejected",async()=>{
     await db.dumBatch.update({where:{id:a.batch.id},data:{remainingTenths:20,open:false}});
     assert.equal((await post("/orders",input([line(a)]),token)).status,409);
     assert.equal(await stock(a),20);
   });
 } finally {
   if(server) {server.closeAllConnections(); await new Promise(r=>server.close(r));}
   if(companyIds.length) {
     const where={companyId:{in:companyIds}};
     await db.$transaction(async tx=>{
       await tx.orderBatchAllocation.deleteMany({where});
       await tx.orderItem.deleteMany({where:{order:where}});
       await tx.order.deleteMany({where});
       await tx.dumBatch.deleteMany({where});
       await tx.menuItem.deleteMany({where});
       await tx.staffSession.deleteMany({where:{staff:where}});
       await tx.staff.deleteMany({where});
       await tx.outlet.deleteMany({where});
       await tx.company.deleteMany({where:{id:{in:companyIds}}});
     });
   }
   await db.$disconnect();
 }
});
