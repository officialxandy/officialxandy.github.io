const products = [
  {name:'The City Blazer', detail:'Black / Everyday tailoring', price:48500, category:'Women', layer:true},
  {name:'The Easy White Shirt', detail:'White / Relaxed fit', price:28500, category:'Women'},
  {name:'The Everyday Jacket', detail:'Sand / Relaxed fit', price:52000, category:'Men', layer:true},
  {name:'The All-Day Black Set', detail:'Black / Effortless layers', price:46000, category:'Women', layer:true},
  {name:'The Weekend Polo', detail:'Sand / Easy fit', price:24500, category:'Men'},
  {name:'The Modern Shirt', detail:'Ivory / Relaxed fit', price:29500, category:'Women'},
  {name:'The Denim Layer', detail:'Indigo / Everyday fit', price:42000, category:'Men', layer:true},
  {name:'The After Hours Blazer', detail:'Black / Relaxed tailoring', price:49500, category:'Women', layer:true},
  {name:'The Essential Tee', detail:'White / Classic fit', price:16500, category:'Men'},
  {name:'The Off-Duty Look', detail:'White & black / Everyday fit', price:34500, category:'Women'},
  {name:'The Classic Dark Shirt', detail:'Black / Easy fit', price:27500, category:'Men'},
  {name:'The Getaway Layer', detail:'Blue / Relaxed fit', price:39000, category:'Men', layer:true},
  {name:'The Statement Dress', detail:'Black / A little extra', price:44000, category:'Women'},
  {name:'The Street Jacket', detail:'Black / Everyday layer', price:48500, category:'Men', layer:true},
  {name:'The Studio Edit', detail:'Charcoal / Relaxed fit', price:54000, category:'Men'},
  {name:'The Varsity Layer', detail:'Red / Off-duty fit', price:45000, category:'Men', layer:true},
  {name:'The Graphic Tee', detail:'Blue / Relaxed fit', price:22500, category:'Men'},
  {name:'The Collective Look', detail:'Mixed / Everyday style', price:38500, category:'Men'},
  {name:'The Day Out Dress', detail:'Soft neutral / Easy fit', price:36500, category:'Women'},
  {name:'The Longline Layer', detail:'Beige / Easy tailoring', price:56000, category:'Women', layer:true},
  {name:'The Free Spirit Dress', detail:'Black / Statement fit', price:49000, category:'Women'},
  {name:'The Tailored Moment', detail:'Black / Classic tailoring', price:51500, category:'Women', layer:true}
].map((p,i)=>({...p,id:i+1,image:`images/look-${String(i+1).padStart(2,'0')}.jpg`}));
const grid=document.querySelector('#product-grid'), filters=document.querySelectorAll('.filter'), more=document.querySelector('.show-more'), search=document.querySelector('#search');
const money=n=>'₦'+n.toLocaleString('en-NG');
let active='All', expanded=false, query='', cart=[];
try { const saved=JSON.parse(localStorage.getItem('pine-demo-bag')||'[]'); if(Array.isArray(saved)) cart=saved.filter(id=>Number.isInteger(id)&&products.some(p=>p.id===id)); } catch (_) {}
function renderProducts(){
  const matching=products.filter(p=>(active==='All'||p.category===active||(active==='Layers'&&p.layer))&&(`${p.name} ${p.detail} ${p.category}`).toLowerCase().includes(query));
  const visible=expanded||query?matching:matching.slice(0,8);
  grid.innerHTML=visible.map((p,i)=>`<article class="product-card"><div class="product-image"><img src="${p.image}" alt="Illustrative fashion look for ${p.name}" ${i<4?'':'loading="lazy"'}><span class="product-tag">${p.id<5?'BEST LOVED':'THE EVERYDAY EDIT'}</span><button class="add-button" data-add="${p.id}" aria-label="Add ${p.name} to demo bag">+</button></div><div class="product-info"><div><h3>${p.name}</h3><p>${p.detail}</p></div><span class="price">${money(p.price)}</span></div></article>`).join('');
  document.querySelector('#empty-state').hidden=matching.length>0;
  more.hidden=expanded||!!query||matching.length<=8;
  more.innerHTML=`SHOW ALL ${matching.length} PIECES <span>↓</span>`;
  filters.forEach(button=>{const selected=button.dataset.filter===active;button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));});
}
function renderCart(){
  document.querySelector('.bag-count').textContent=cart.length;
  document.querySelector('.drawer-count').textContent=`(${cart.length})`;
  const items=document.querySelector('.cart-items');
  items.innerHTML=cart.length?cart.map((id,index)=>{const p=products.find(x=>x.id===id);return `<div class="cart-item"><img src="${p.image}" alt=""><div><h3>${p.name}</h3><p>${money(p.price)}</p><button data-remove="${index}">Remove</button></div></div>`}).join(''):'<p class="cart-empty">Your bag is looking a little empty.<br>Let’s find you something good.</p>';
  document.querySelector('.subtotal').textContent=money(cart.reduce((sum,id)=>sum+products.find(p=>p.id===id).price,0));
  try{localStorage.setItem('pine-demo-bag',JSON.stringify(cart))}catch(_){}
}
function setFilter(value){active=value;expanded=false;query='';search.value='';renderProducts()}
filters.forEach(b=>b.addEventListener('click',()=>setFilter(b.dataset.filter)));
document.querySelectorAll('[data-filter-link]').forEach(a=>a.addEventListener('click',()=>{setFilter(a.dataset.filterLink);document.querySelector('.nav').classList.remove('open');document.querySelector('.mobile-menu').setAttribute('aria-expanded','false')}));
more.addEventListener('click',()=>{expanded=true;renderProducts()});
let toastTimer;function toast(message){const t=document.querySelector('.toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2400)}
grid.addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(!b)return;cart.push(Number(b.dataset.add));renderCart();toast('Added to your demo bag ✳')});
document.querySelector('.cart-items').addEventListener('click',e=>{const b=e.target.closest('[data-remove]');if(!b)return;cart.splice(Number(b.dataset.remove),1);renderCart()});
const drawer=document.querySelector('.cart-drawer'), backdrop=document.querySelector('.drawer-backdrop'), bagButton=document.querySelector('.bag-button');
function openCart(){backdrop.hidden=false;drawer.classList.add('open');drawer.setAttribute('aria-hidden','false');document.querySelector('.drawer-close').focus()}
function closeCart(){backdrop.hidden=true;drawer.classList.remove('open');drawer.setAttribute('aria-hidden','true');bagButton.focus()}
bagButton.addEventListener('click',openCart);document.querySelector('.drawer-close').addEventListener('click',closeCart);backdrop.addEventListener('click',closeCart);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(drawer.classList.contains('open'))closeCart();document.querySelector('.search-bar').hidden=true;document.querySelector('.nav').classList.remove('open');document.querySelector('.mobile-menu').setAttribute('aria-expanded','false')}});
const searchBar=document.querySelector('.search-bar');document.querySelector('.search-toggle').addEventListener('click',()=>{searchBar.hidden=!searchBar.hidden;if(!searchBar.hidden)search.focus()});document.querySelector('.search-close').addEventListener('click',()=>{searchBar.hidden=true;document.querySelector('.search-toggle').focus()});
search.addEventListener('input',()=>{active='All';query=search.value.trim().toLowerCase();renderProducts();document.querySelector('#shop').scrollIntoView({behavior:'smooth'})});
const menu=document.querySelector('.mobile-menu');menu.addEventListener('click',()=>{const open=document.querySelector('.nav').classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});document.querySelectorAll('.nav a').forEach(a=>a.addEventListener('click',()=>{document.querySelector('.nav').classList.remove('open');menu.setAttribute('aria-expanded','false')}));
document.querySelector('#newsletter-form').addEventListener('submit',e=>{e.preventDefault();document.querySelector('#newsletter-message').textContent='Thanks for stopping by! This is a demo, so no email was collected.';e.target.reset()});
renderProducts();renderCart();
