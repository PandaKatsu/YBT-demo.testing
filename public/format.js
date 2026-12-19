const exam={
 minutes:240,
 sections:[
 {name:'История Казахстана',types:[10,10,0,0]},
 {name:'Грамотность чтения',types:[0,10,0,0]},
 {name:'Математическая грамотность',types:[10,0,0,0]},
 {name:'Профильный предмет 1',types:[25,5,5,5]},
 {name:'Профильный предмет 2',types:[25,5,5,5]}],
 reading:[{min:60,max:100,count:2},{min:100,max:150,count:3},{min:150,max:350,count:5}],
 weights:[1,1,2,2],
 levels:[.5,.3,.2]
}
function totals(rows=exam.sections){
 return rows.reduce(([n,p],row)=>[n+row.types.reduce((a,x)=>a+x,0),p+row.types.reduce((a,x,i)=>a+x*exam.weights[i],0)],[0,0])
}
if(typeof module!=='undefined')module.exports={exam,totals}
