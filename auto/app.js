const cars=[
[6,'Audi R8 V10','Купе',2021,'5.2',620,18900000,0x89939e,1.26,4.43],
[3,'Mercedes-AMG GT','Купе',2019,'4.0',510,13950000,0x75797c,1.29,4.55],
[0,'Porsche Panamera','Лифтбек',2020,'2.9',330,10400000,0x252f39,1.44,5.05],
[1,'BMW 3 серии','Универсал',2018,'2.0',184,3200000,0xf2f4f6,1.46,4.64],
[4,'Chevrolet Camaro','Купе',2019,'6.2',455,5650000,0x008ec5,1.35,4.78],
[5,'Fiat 500','Хэтчбек',2017,'1.2',69,1250000,0x72c8f1,1.55,3.55]
]
let slide=0,filter='Все',saved=[],dispose
try{saved=JSON.parse(localStorage.apex||'[]')}catch{}
const photo=c=>c[0]+'.jpg',money=c=>c[6].toLocaleString('ru')+' ₽',specs=c=>[c[3],c[4]+' л',c[5]+' л. с.','Автомат'].join('  ·  ')
function show(i){
 slide=i%3
 const c=cars[slide]
 cover.src=photo(c);model.textContent=c[1];spec.textContent=specs(c);price.textContent=money(c)
 num.textContent='0'+(slide+1);progress.style.width=(slide+1)*100/3+'%'
}
function render(){
 count.textContent=saved.length
 tabs.innerHTML=['Все',...new Set(cars.map(c=>c[2])),'Избранное'].map(t=>'<button class="'+(filter===t?'active':'')+'" onclick="filter=this.textContent;render()">'+t+'</button>').join('')
 const list=cars.filter(c=>filter==='Все'||filter===c[2]||filter==='Избранное'&&saved.includes(c[0]))
 const order=sort.selectedIndex
 if(order)list.sort((a,b)=>order===3?b[3]-a[3]:(a[6]-b[6])*(order===1?1:-1))
 total.textContent=list.length
 grid.innerHTML=list.map(c=>`<article><button onclick="view(${cars.indexOf(c)})"><img src="${photo(c)}" alt="${c[1]}"><em>360° ↻</em><h3>${c[1]}</h3><p>${specs(c)}</p><strong>${money(c)}</strong></button><button class="heart ${saved.includes(c[0])?'active':''}" aria-label="В избранное" aria-pressed="${saved.includes(c[0])}" onclick="save(${c[0]})">${document.querySelector('.fav svg').outerHTML}</button></article>`).join('')||'Пока пусто. Нажмите на сердце на карточке автомобиля.'
}
function save(i){saved=saved.includes(i)?saved.filter(x=>x!==i):[...saved,i];try{localStorage.apex=JSON.stringify(saved)}catch{}render()}
function favorites(){filter='Избранное';render();document.querySelector('#cars').scrollIntoView()}
function contact(){action.textContent=viewer.open?'Тест-драйв · '+title3.textContent:'Обратный звонок';done.hidden=true;form.querySelector('form').hidden=false;form.showModal()}
function view(i){
 const c=cars[i];title3.textContent=c[1];detail.textContent=c[2]+' · '+specs(c);cost.textContent=money(c);viewer.showModal()
 try{dispose=build(c)}catch(e){console.error(e);stage.innerHTML='<img style="width:100%;height:100%;object-fit:cover" src="'+photo(c)+'">';parts.textContent='Для 3D-просмотра включите WebGL и обновите страницу.'}
}
viewer.onclose=()=>{dispose?.();stage.replaceChildren();parts.replaceChildren()}
document.querySelector('nav').onclick=e=>e.currentTarget.classList.remove('open')
show(0);render()
