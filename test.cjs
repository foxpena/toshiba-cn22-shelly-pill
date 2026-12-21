// Offline parser regression. Run only with trusted local source.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const log = [], tx = [], mqtt = []
const uart = {
  configure(o) { assert.equal(o.baud,9600); assert.equal(o.format,'8E1') },
  recv() {},
  send(s) { tx.push([...s].map(x=>x.charCodeAt(0))); return s.length }
}
const context = vm.createContext({
  UART:{get:()=>uart}, Virtual:{getHandle:()=>null}, Timer:{set(){}},
  MQTT:{setConnectHandler(){},setDisconnectHandler(){},isConnected:()=>true,
    publish(k,v){mqtt.push([k.split('/').pop(),v]);return true}},
  print:x=>log.push(String(x))
})
const run = code=>vm.runInContext(code,context,{timeout:2000})
run(fs.readFileSync(__dirname+'/toshiba.js','utf8'))
assert.equal(run('MQTT_ENABLED'),false)
run('MQTT_ENABLED=true;ready=true')
function valid(a) {
  return a.length===a[6]+8 && (a.slice(1).reduce((x,y)=>x+y,0)&255)===0
}
const hs=Array.from(run('handshake.concat(handshake2)'),s=>[...s].map(x=>x.charCodeAt(0)))
assert.deepEqual(hs.map(valid),[true,true,true,true,false,true,true,true])
for(const [id,val] of [[128,48],[160,52],[176,67],[179,22]]){
  run('sendCommand('+id+','+val+',"test");requestData('+id+',"read")')
  assert.deepEqual(tx.at(-2).slice(12,14),[id,val])
  assert.equal(tx.at(-1)[12],id)
}
assert.ok(tx.every(valid))
function frame(n,id,value=0){
  const a=Array(n).fill(0), b=n===22
  a[0]=2; a[2]=3; a[3]=b?17:144; a[6]=n-8
  a[b?12:14]=id
  if(n>16)a[b?13:15]=value
  a[n-1]=(-a.slice(1).reduce((x,y)=>x+y,0))&255
  return a
}
function feed(a){context.chunk=a;run('rxBuffer=rxBuffer.concat(chunk);processRxBuffer()')}
for(const n of [22,24]){
  const a=frame(n,228,251)
  feed([99,...a.slice(0,8)])
  feed([...a.slice(8),...frame(n,229,42)])
}
assert.equal(mqtt.filter(([k,v])=>k==='tc_c'&&v==='-5').length,2)
assert.equal(mqtt.filter(([k,v])=>k==='td_c'&&v==='42').length,2)
let bad=frame(17,187,19);bad[16]^=1
feed([...bad,...frame(17,187,21)])
assert.deepEqual(mqtt.filter(([k])=>k==='room_c'),[['room_c','21']])
feed(frame(16,128))
assert.ok(log.some(s=>s.includes('Unverified 16-byte')))
assert.ok(!log.some(s=>s.includes('COMMAND ACCEPTED')))
feed(frame(69,216))
assert.equal(run('lastTotalEnergy'),null)
feed(frame(70,216))
assert.equal(run('lastTotalEnergy'),0)
console.log('PASS: offline UART framing, SET/GET, E4/E5, RX recovery, ACK and D8. HS5 exception preserved.')


// Installer simulation: no network or UART APIs available.
const ids = new Set()
function install(part, fail=false) {
  const events=[], jobs=[]
  vm.runInNewContext(fs.readFileSync(__dirname+'/0'+part+'_create_components.js','utf8'),{
    Virtual:{getHandle:k=>ids.has(k)?{}:null},
    Shelly:{call(method,item,cb){
      assert.equal(method,'Virtual.Add')
      const id=item.type+':'+item.id
      assert.ok(!ids.has(id))
      if(!fail) ids.add(id)
      jobs.push(()=>cb({},fail?-1:0,'test'))
    }},
    Timer:{set(ms,repeat,cb){assert.equal(ms,200);assert.equal(repeat,false);jobs.push(cb)}},
    print:m=>events.push(m)
  },{timeout:1000})
  while(jobs.length) jobs.shift()()
  assert.ok(events.at(-1).startsWith(fail?'KESKEYTETTY':'VALMIS OSA '+part))
  return events
}
for(const part of [1,2]){
  const before=ids.size
  install(part,true)
  assert.equal(ids.size,before)
  install(part)
  assert.equal(ids.size,part===1?5:9)
  assert.equal(install(part).filter(s=>s.startsWith('ON JO')).length,ids.size-before)
}
const source=fs.readFileSync(__dirname+'/toshiba.js','utf8')
assert.deepEqual([...ids].sort(),Array.from(source.matchAll(/Virtual\.getHandle\("([^"]+)"\)/g),m=>m[1]).sort())
assert.doesNotMatch(source,/HTTPServer|HTTP\.GET|Switch\.GetStatus|homeaway|copdata|load_scaled/i)
console.log('PASS: 5 + 4 IDs match, repeat skips, errors halt, no site automation.')
