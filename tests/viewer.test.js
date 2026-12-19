const test=require('node:test');
const assert=require('node:assert/strict');
const {rolls,upcoming,candy,slots,threshold}=require('../viewer/assets/core.js');
const roll=rolls({since:456,id:123});
test('wild and egg rolls have independent counters and inclusive distances',()=>{
  assert.deepEqual(upcoming(roll,'wild',0,1/2048,2),[[5365,5364],[5490,5489]]);
  assert.deepEqual(upcoming(roll,'egg',1739,1/512,1),[[1,1739]]);
  assert.equal(threshold((mode,k,i)=>[.2,.3,.8,.1][i],42),.8**4);
});
test('twenty candy draws exclude previous dislike and keep opposite flavors distinct',()=>{
  const rows=candy(roll,{uid:'xyz'});
  assert.equal(rows.length,20);
  assert.deepEqual(rows[0],[1,'涩 · 特攻','苦 · 特防']);
  rows.forEach(([,up,down],i)=>{
    assert.notEqual(up,down);
    assert.notEqual(down,rows[i-1]?.[2]);
  });
});
test('slot budget accounts for full spins and per-multiplier counters',()=>{
  assert.deepEqual(slots(roll,{},1e7,10),[10,400,1e7,11840]);
  const first=slots(roll,{},25000,10);
  const rest=slots(roll,{'10x3':1},9975001,10);
  assert.equal(first[3]+rest[3],11840);
});
