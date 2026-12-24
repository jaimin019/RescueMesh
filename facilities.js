// D1 hold arrays use these indexes. Append new sites without reordering existing ones.
export const facilities=[
 {name:'Eastside Pantry',capacity:50,time:12},
 {name:'Hope Kitchen',capacity:40,time:19},
 {name:'Sunrise Shelter',capacity:30,time:26},
 {name:'Lotus Community Kitchen',capacity:45,time:9},
 {name:'Riverbank Pantry',capacity:35,time:16},
 {name:'Cedar Community Fridge',capacity:60,time:14}
]
export const partners=facilities.slice(3).map((site,i)=>({...site,port:4174+i}))
