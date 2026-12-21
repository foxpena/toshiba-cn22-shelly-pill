// Offline parser regression. Run only with trusted local source.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
let now=1000; const log = [], tx = [], mqtt = []
const uart = {
  configure(o) { assert.equal(o.baud,9600); assert.equal(o.format,'8E1') },
  recv() {},
  send(s) { tx.push([...s].map(x=>x.charCodeAt(0))); return s.length }
}
const context = vm.createContext({
  Shelly:{getUptimeMs:()=>now},UART:{get:()=>uart}, Virtual:{getHandle:()=>null}, Timer:{set(){}},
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


function rx(bytes){uart.callback({length:bytes.length,at:i=>bytes[i]})}
uart.callback=run('receiveBytes')
const rooms=()=>mqtt.filter(x=>x[0]==='room_c').map(x=>+x[1])
const room=v=>frame(17,187,v)
rx([...Array(3000).fill(255),2,0]);rx(room(18).slice(2))
rx([2,0,3,144,0,0,15,99,...room(19),...room(20)])
assert.deepEqual(rooms(),[18,19,20])
rx([2,0,3,144,0,0,255,1,...room(21)])
now+=1001;run('maintain()')
assert.equal(rooms().at(-1),21)
rx(room(22).slice(0,9));now+=1200;rx(room(23))
assert.equal(rooms().at(-1),23)
rx([2,0,3,144,0,0,0,1,...room(24)])
assert.equal(rooms().at(-1),24)
rx(Array(9000).fill(2));assert.ok(run('rxBuffer.length')<263)
now+=1500;run('maintain()');assert.equal(run('rxBuffer.length'),0)
console.log('PASS RX: noise, split header, short/long lengths, expiry, consecutive frames, bounded input')
