import assert from 'node:assert/strict';
import test from 'node:test';
import { activeShift, applyScan, closeShift, day, issueTickets, scanError, seatStatus, seed, settlement, syncScans } from '../src/demo.ts';

const date=day();
const trip='SL-071';
const now=Date.now();
function fixture(until=now+300000){
  const state=seed();
  const shift=activeShift(state,'Nara');
  const ticket={code:'SJ-TEST7A',booking:'BK-TEST',trip,date,seat:'7A',from:0,to:2,name:'Penumpang Uji',phone:'081234567890',assistance:'',amount:43000,method:'Tunai',agent:'Nara',shift,status:'Menunggu'};
  state.holds=[{id:'test-hold',trip,date,from:0,to:2,seats:['7A'],until}];
  return {state,ticket,shift,scan:{code:ticket.code,trip,date,stop:0}};
}
test('7A cash sale, duplicate scan rejected, shift balances with one sale and one boarding',()=>{
  const {state,ticket,shift,scan}=fixture();
  assert.equal(seatStatus(state,trip,date,'7A',0,2,'','',now),'held');
  const sold=issueTickets(state,'test-hold',[ticket],undefined,now);
  assert.equal(seatStatus(sold,trip,date,'7A',1,3),'sold');
  assert.equal(seatStatus(sold,trip,date,'7A',2,3),'available');
  assert.equal(issueTickets(sold,'test-hold',[ticket]),sold);
  assert.match(scanError(sold,ticket.code,trip,date,1),/titik naik/);
  const boarded=applyScan(sold,scan);
  assert.equal(applyScan(boarded,scan),boarded);
  assert.match(scanError(boarded,ticket.code,trip,date,0),/sudah dipindai/);
  const closed=closeShift(boarded,shift,'Nara',43000);
  assert.deepEqual(settlement(closed,shift),{cash:43000,digital:0,commission:2150,sales:1});
  assert.equal(closed.shifts[0].amount-settlement(closed,shift).cash,0);
  assert.equal(closed.tickets.filter(t=>t.shift===shift&&t.status==='Sudah Naik').length,1);
  assert.equal(closeShift(closed,shift,'Nara',43000),closed);
});
test('expired holds are not payable; offline scans sync exactly once',()=>{
  const {state,ticket,scan}=fixture(now);
  assert.equal(issueTickets(state,'test-hold',[ticket],undefined,now),state);
  const fresh=fixture();
  const sold=issueTickets(fresh.state,'test-hold',[ticket],undefined,now);
  const pending=applyScan(sold,scan,true);
  assert.equal(pending.pending.length,1);
  assert.equal(applyScan(pending,scan,true),pending);
  assert.equal(pending.tickets.find(t=>t.code===ticket.code).status,'Menunggu');
  const synced=syncScans(pending);
  assert.equal(synced.tickets.find(t=>t.code===ticket.code).status,'Sudah Naik');
  assert.equal(syncScans(synced),synced);
  const voided={...pending,tickets:pending.tickets.map(t=>t.code===ticket.code?{...t,cancelled:true}:t)};
  const conflict=syncScans(voided);
  assert.equal(conflict.conflicts.length,1);
  assert.equal(conflict.tickets.find(t=>t.code===ticket.code).status,'Menunggu');
});
