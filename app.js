const $=s=>document.querySelector(s);let dishes=[],reviews=[],rating=0;
async function api(path,opts={}){const r=await fetch('/api/'+path,{credentials:'same-origin',headers:{'Content-Type':'application/json',...(opts.headers||{})},...opts});let d={};try{d=await r.json()}catch{}if(!r.ok)throw Error(d.error||'Si è verificato un errore');return d}
function stars(n){return '★'.repeat(n)+'☆'.repeat(5-n)}
function safe(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function avg(list){return list.length?(list.reduce((a,x)=>a+x.rating,0)/list.length).toFixed(1):'—'}
async function load(){const data=await api('data');dishes=data.dishes||[];reviews=data.reviews||[];render()}
function render(){
 $('#dish-count').textContent=dishes.length;$('#review-count').textContent=reviews.length;$('#overall-rating').textContent=avg(reviews);
 $('#dishes').innerHTML=dishes.map(d=>{const rs=reviews.filter(r=>r.dish_id===d.id);return `<article class="dish-card"><div class="dish-image">${d.image_url?`<img src="${safe(d.image_url)}" alt="${safe(d.name)}" loading="lazy" onerror="this.parentElement.textContent='DOSAL KITCHEN'">`:'<span>DOSAL KITCHEN · FATTO IN CASA</span>'}</div><div class="dish-body"><h3>${safe(d.name)}</h3><p>${safe(d.description||'Preparato con amore, pronto per il vostro giudizio.')}</p><div class="dish-meta"><span class="stars">${rs.length?stars(Math.round(Number(avg(rs)))):'☆☆☆☆☆'}</span><span>${rs.length?avg(rs)+' · '+rs.length+' voti':'Ancora da votare'}</span></div></div></article>`}).join('');
 $('#empty-dishes').classList.toggle('hidden',dishes.length>0);
 $('#dish-select').innerHTML='<option value="">Seleziona un piatto</option>'+dishes.map(d=>`<option value="${d.id}">${safe(d.name)}</option>`).join('');
 $('#reviews').innerHTML=reviews.slice(0,12).map(r=>`<article class="review-card"><div class="review-top"><strong>${safe(r.reviewer_name)}</strong><span class="stars">${stars(r.rating)}</span></div><div class="dish-tag">${safe(r.dish_name)}</div><p>${safe(r.comment||'Nessun commento: il voto parla da sé.')}</p><div class="review-date">${new Date(r.created_at).toLocaleDateString('it-IT')}</div></article>`).join('');
 $('#empty-reviews').classList.toggle('hidden',reviews.length>0);
 $('#admin-reviews').innerHTML=reviews.map(r=>`<div class="admin-review-row"><span><b>${safe(r.reviewer_name)}</b> · ${safe(r.dish_name)} · ${r.rating}★</span><button class="delete-btn" data-delete="${r.id}">Elimina</button></div>`).join('')||'<p class="hint">Nessuna recensione da gestire.</p>';
}
function setRating(n){rating=n;[...$('#star-picker').children].forEach((b,i)=>b.classList.toggle('active',i<n));$('#rating-label').textContent=n?`${n} su 5 stelle`:'Seleziona da 1 a 5 stelle'}
$('#star-picker').addEventListener('click',e=>{const b=e.target.closest('button[data-rating]');if(b)setRating(+b.dataset.rating)});
$('#login-form').addEventListener('submit',async e=>{e.preventDefault();$('#login-error').textContent='';try{await api('login',{method:'POST',body:JSON.stringify({password:$('#password').value})});showApp()}catch(err){$('#login-error').textContent=err.message}});
function showApp(){ $('#login').classList.add('hidden');$('#app').classList.remove('hidden');load().catch(e=>alert(e.message))}
$('#logout').onclick=async()=>{try{await api('logout',{method:'POST'})}finally{location.reload()}};
$('#review-form').addEventListener('submit',async e=>{e.preventDefault();const status=$('#review-status');status.textContent='';if(!rating){status.textContent='Scegli prima il numero di stelle.';return}try{await api('reviews',{method:'POST',body:JSON.stringify({reviewer_name:$('#reviewer').value,dish_id:$('#dish-select').value,rating,comment:$('#comment').value})});status.textContent='Recensione pubblicata. Grazie per il tuo giudizio!';e.target.reset();setRating(0);await load()}catch(err){status.textContent=err.message}});
$('#chef-enter').addEventListener('click',async()=>{try{await api('admin-login',{method:'POST',body:JSON.stringify({password:$('#chef-password').value})});$('#chef-login').classList.add('hidden');$('#chef-tools').classList.remove('hidden')}catch(e){$('#chef-error').textContent=e.message}});
$('#dish-form').addEventListener('submit',async e=>{e.preventDefault();const s=$('#dish-status');try{await api('dishes',{method:'POST',body:JSON.stringify({name:$('#dish-name').value,description:$('#dish-description').value,image_url:$('#dish-image').value})});e.target.reset();s.textContent='Piatto aggiunto al menu!';await load()}catch(err){s.textContent=err.message}});
$('#admin-reviews').addEventListener('click',async e=>{const b=e.target.closest('[data-delete]');if(!b)return;if(!confirm('Eliminare questa recensione?'))return;try{await api('reviews/'+b.dataset.delete,{method:'DELETE'});await load()}catch(err){alert(err.message)}});
$('#year').textContent=new Date().getFullYear();
(async()=>{try{await api('me');showApp()}catch{}})();