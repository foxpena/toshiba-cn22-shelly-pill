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


let wall=10000000,local='22:01'
context.Date={now:()=>wall}
context.Shelly.getComponentStatus=()=>({time:local})
function tick(ms){now+=ms;wall+=ms;run('maintain()')}
function d8(wh,ms=60000){
 tick(ms);const a=frame(70,216);a[67]=wh%256;a[68]=wh>>8
 a[69]=0;a[69]=(-a.slice(1).reduce((x,y)=>x+y,0))&255;rx(a)
}
const watts=()=>mqtt.filter(x=>x[0]==='power_estimate_w').map(x=>+x[1])
d8(300);d8(300);assert.deepEqual(watts(),[])
d8(302);assert.deepEqual(watts(),[60])
d8(302);d8(302);d8(302);assert.equal(run('powerStatus'),'stale')
d8(306);assert.deepEqual(watts(),[60,60])
d8(1);local='00:01';d8(4);wall-=20000;d8(8);wall+=50000;d8(10)
assert.equal(watts().length,2)
tick(151000);d8(100);assert.equal(watts().length,2)
d8(101,1000);assert.equal(watts().length,2)
d8(102,59000);assert.equal(watts().at(-1),120)
tick(151000);assert.equal(run('powerStatus'),'stale')
console.log('PASS D8: quantization, rollover, reset, clock jumps, minimum window, gap and stale estimate')


const P=128,F=160,M=176,T=179
const rb=(id,v)=>rx(frame(17,id,v))
const set=(id,v)=>run('control('+id+',{value:'+JSON.stringify(v)+'})')
const writes=()=>tx.filter(a=>a.length===15).map(a=>a.slice(12,14))
tx.length=0
set(M,'HEAT');assert.deepEqual(writes(),[])
rb(P,49);rb(F,65);rb(M,66);rb(T,20)
const send=uart.send
uart.send=()=>0;set(P,true);set(F,'HIGH')
assert.equal(run('lastPower'),false);assert.equal(run('lastFan'),'AUTO')
assert.equal(run('pending'),null)
uart.send=()=>{throw Error('offline')};set(T,21);assert.equal(run('pending'),null)
uart.send=send;rb(P,49)
set(M,'HEAT');tick(500);rb(P,48);tick(299)
assert.deepEqual(writes(),[[P,48]])
set(P,false);tick(600);rb(P,49);tick(600)
assert.deepEqual(writes(),[[P,48],[P,49]])
set(M,'HEAT');tick(500);rb(P,48);tick(300)
assert.deepEqual(writes().at(-1),[M,67]);tick(500);rb(M,67)
assert.equal(run('lastMode'),'HEAT')
for(const [id,v,b] of [[F,'HIGH',54],[M,'DRY',68],[T,23,23],[P,false,49]]){
 set(id,v);assert.deepEqual(writes().at(-1),[id,b])
 assert.notEqual(run('confirmed('+id+')'),v)
 tick(500);assert.deepEqual(tx.at(-1).slice(11,13),[1,id]);rb(id,b)
 assert.equal(run('confirmed('+id+')'),v);assert.equal(run('pending'),null)
}
set(M,'COOL');const count=writes().length;tick(5100);rb(P,48);tick(900)
assert.equal(writes().length,count);assert.equal(run('pending'),null)
set(F,'LOW');tick(500);rb(F,54);assert.equal(run('pending'),null)
assert.ok(log.some(s=>s.includes('mismatch')))
set(T,25);uart.send=()=>0;tick(500);uart.send=send
assert.equal(run('pending'),null)
set(T,26);tick(500);tick(4500);assert.equal(run('lastTarget'),23)
set(T,22);set(T,24);tick(500);rb(T,24);assert.equal(run('lastTarget'),24)
tick(91000);let before=writes().length;set(M,'HEAT');assert.equal(writes().length,before)
context.Shelly.getCurrentScriptId=()=>1
let current=17
context.fake={getValue:()=>current,setValue(v){current=v;run('control(179,{value:'+v+'})')}}
run('vcTarget=fake');rb(T,21);assert.equal(current,21)
run('control(179,{value:21})');current=20;run('control(179,{value:20,source:"script:1"})')
run('control(179,{value:19})');assert.equal(writes().length,before)
uart.send=()=>0;set(T,20);assert.equal(current,21);uart.send=send
const boot=[],delays=[]
const bootContext={...context,UART:{get:()=>({...uart,send(s){boot.push(Buffer.from(s,'latin1').toString('hex'));return s.length}})},Timer:{set(ms,repeat,cb){if(!repeat)delays.push([ms,cb])}}}
vm.runInNewContext(fs.readFileSync(__dirname+'/toshiba.js','utf8'),bootContext)
for(const expected of [1000,500,500,500,500,500,2500,500,1500]){
 const [delay,cb]=delays.shift();assert.equal(delay,expected);cb()
}
assert.deepEqual(boot,['02ffff0000000002','02ffff0100000102fe','020000000000020202fa','0200018101000200007b','020001020000020000fe','02000200000000fe','020002010000020000fb','020002020000020000fa'])
console.log('PASS controls: SET/GET, mismatch, timeout, supersession, delayed mode, VC echo, eight boot packets and timing')


let connected=true,onConnect,onDisconnect
const published=[]
const mqctx={...context, MQTT:{
 isConnected:()=>connected,setConnectHandler:fn=>onConnect=fn,setDisconnectHandler:fn=>onDisconnect=fn,
 publish(...args){published.push(args);return true}
}}
const enabled=fs.readFileSync(__dirname+'/toshiba.js','utf8').replace('let MQTT_ENABLED = false','let MQTT_ENABLED = true')
vm.createContext(mqctx);vm.runInContext(enabled,mqctx)
const mqrun=src=>vm.runInContext(src,mqctx)
assert.equal(published[0][1],'waiting')
connected=false;onDisconnect();mqrun('mqttPublish("room_c",37)')
assert.equal(published.length,2)
connected=true;onConnect();assert.equal(published.length,4)
mqctx.sample=frame(17,P,48);mqrun('parseReadback(sample)')
assert.deepEqual(published.slice(-2).map(p=>p[1]),['online','ON'])
assert.ok(published.every(p=>p[2]===0&&p[3]===false&&p[1]!=='37'))
mqctx.MQTT.publish=()=>{throw Error('offline')}
assert.equal(mqrun('mqttPublish("room_c",20)'),false)
vm.runInNewContext(enabled,{...context,MQTT:undefined})
console.log('PASS MQTT: initially connected, outage, reconnect, fresh online, non-retained, publish exception, absent API')


rb(P,49);rb(M,66);tx.length=0
set(M,'HEAT');set(M,'FAN');tick(500);rb(P,48);tick(300)
assert.deepEqual(writes(),[[P,48],[M,69]])
tick(500);rb(M,69)
set(P,false);set(M,'COOL');tick(500);rb(P,49)
assert.deepEqual(writes().at(-1),[P,49])
rb(P,48);set(P,false);tick(6000);before=writes().length;set(M,'HEAT')
assert.equal(writes().length,before)
const failBoot={...context,UART:{get:()=>({...uart,send:()=>0})}}
vm.createContext(failBoot);vm.runInContext(fs.readFileSync(__dirname+'/toshiba.js','utf8'),failBoot)
assert.equal(vm.runInContext('sendHandshakeStep();hsStep===0 && !ready',failBoot),true)
for(const [id,value] of [[128,48],[160,52],[176,67],[179,22]]){
 tx.length=0
 run('sendCommand('+id+','+value+',"test");requestData('+id+',"read")')
 assert.deepEqual(tx[0].slice(0,-1),[2,0,3,16,0,0,7,1,48,1,0,2,id,value])
 assert.deepEqual(tx[1].slice(0,-1),[2,0,3,16,0,0,6,1,48,1,0,1,id])
 assert.ok(tx.every(valid))
}
console.log('PASS replacement mode, OFF priority, stale power, handshake short write, exact SET and GET bytes')
