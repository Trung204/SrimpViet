const assert=require('node:assert'),fs=require('fs'),vm=require('vm')
vm.runInNewContext(['life','seasons','nursery'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n')+`
assert(materials.length>=30&&materials.length<=50)
for(let group of [cold,warm,neo]){assert(group.length>=10&&group.length<=20);for(let k of group)assert(breeds[k]&&priceFor(k)>0)}
for(let i of [0,1,2]){
 let d=blank();assert(!d.water&&!d.items.length&&!d.grid.some(Boolean))
 d.grid.fill(1);d.water=100;d.items=[];d.soil=i===1?5:1;d.items=[{id:9},{id:25},{id:[42,41,43][i]}];d.items[1].id=[24,26,25][i]
 assert(!reading(d).ready)
 ageTank(d,30);assert(reading(d).ready);assert.equal(reading(d).family,i)
}
console.log('PASS',materials.length,breeds.length)`,{assert,Image:class{},Audio:class{},min:Math.min,max:Math.max,floor:Math.floor,limit:(x,l,h)=>Math.min(h,Math.max(l,x)),document:{addEventListener(){}}})
