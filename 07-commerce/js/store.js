'use strict'
const $ = selector => document.querySelector(selector)
const $$ = selector => document.querySelectorAll(selector)
const icon = (id, flip=false) => `<svg aria-hidden="true" ${flip?'class="flip"':''}><use href="#${id}"/></svg>`
const shapes = ['All frames','Square','Round','Cat-eye','Rectangle','Aviator','Geometric']
const widths = {'Narrow':136,'Regular':141,'Wide':146}
const colours = {
  amber:['Amber','#a45113','tortoise brown'],ink:['Ink','#161519','black'],olive:['Olive','#70702f','green'],
  cherry:['Cherry','#801c25','red'],ivory:['Ivory','#f5e1b5','cream white'],forest:['Forest','#113016','green'],
  sand:['Sand','#d4b28b','beige'],marine:['Marine','#076982','blue'], plum:['Plum','#52182e','purple'],
  lilac:['Lilac','#c794df','purple'], blond:['Blond','#e4c17e','yellow'], blue:['Cobalt','#0c328f','blue']
}
const products = [
  ['lido','Lido',245,'Square',['amber','ink'],'Olive','A sculpted brow, a soft square lens and a subtle upsweep. Our Riviera signature in high-shine acetate.'],
  ['terra','Terra',220,'Round',['ink','olive'],'Smoke','A balanced circle with a raised keyhole bridge. Fine rims leave room for expression.'],
  ['nola','Nola',255,'Cat-eye',['cherry','ivory'],'Smoke','A low bridge and tapered wings draw a bold line from cheekbone to temple.'],
  ['sera','Sera',265,'Square',['forest','sand'],'Dusk gradient','Deep square lenses with softened edges. A warm gradient lends the oversized silhouette a lighter finish.'],
  ['otto','Otto',235,'Rectangle',['ink','amber'],'Smoke','An uninterrupted brow and shallow lenses give this narrow rectangle a graphic profile.'],
  ['faro','Faro',270,'Aviator',['marine','ink'],'Smoke','A fine double bridge above an easy teardrop curve. Our lightest-looking silhouette.'],
  ['orta','Orta',225,'Round',['plum','lilac'],'Smoke','An elongated oval with an arched brow and a wraparound feel. Deep temples play against slim rims.'],
  ['brio','Brio',280,'Geometric',['blond','blue'],'Honey gradient','Eight facets around warm gradient lenses. Polished edges catch the light as you move.']
].map(([id,name,price,shape,tones,lens,copy])=>({id,name,price,shape,tones,lens,copy}))
const product = id => products.find(p=>p.id === id)
const price = n => '€'+n.toLocaleString('en-IE')
const key = 'vetrovia.store.1'
let data = {}
try {data = JSON.parse(localStorage.getItem(key)) || {}} catch {}
const isArray = a => Array.isArray(a) ? a : []
let saved = isArray(data.saved).filter(id=>product(id))
let bag = isArray(data.bag).filter(it=>it && product(it.id)?.tones.includes(it.tone) &&
  Object.hasOwn(widths,it.width) && Number.isInteger(it.qty) && it.qty > 0 && it.qty <= 99)
let picks = {}
for (const p of products) {
  const prior = data.picks?.[p.id]
  picks[p.id] = {
    tone:p.tones.includes(prior?.tone) ? prior.tone : p.tones[0],
    width:Object.hasOwn(widths,prior?.width) ? prior.width : 'Regular'
  }
}
let shape = shapes.includes(data.shape) ? data.shape : shapes[0]
const sort = $('#sort'), sheet = $('#sheet')
sort.value = ['low','high','alpha'].includes(data.sort) ? data.sort : 'featured'
function save() {
  try {localStorage.setItem(key,JSON.stringify({picks,bag,saved,shape,sort:sort.value}))} catch {}
  const qty = bag.reduce((sum,it)=>sum+it.qty,0)
  $('#qty').textContent = qty
  $('[data-open="bag"]').setAttribute('aria-label',`Shopping bag, ${qty} items`)
  $('#savedQty').textContent = saved.length || ''
  $('[data-open="saved"]').setAttribute('aria-label',`Saved frames, ${saved.length} items`)
}
const src = (id,tone,side=false)=>`assets/images/${id}-${tone}${side?'-side':''}.webp`
const tag = (id,tone,side=false)=>`<img loading="lazy" src="${src(id,tone,side)}" width="561" height="314" alt="${product(id).name} in ${colours[tone][0]}, ${side?'side':'front'} view">`
const heart = id => `<button data-save="${id}" aria-label="Save ${product(id).name}" aria-pressed="${saved.includes(id)}">${icon('heart')}</button>`
function swatches(p) {
  return `<div class="tones" role="group" aria-label="${p.name} colour">${p.tones.map(t=>`<button data-pick="${p.id}" data-tone="${t}" style="--colour:${colours[t][1]}" aria-pressed="${picks[p.id].tone===t}" aria-label="${colours[t][0]}" title="${colours[t][0]}"></button>`).join('')}</div>`
}
function card(p) {
  const {id,name} = p, {tone} = picks[id]
  return `<div class="photo">
     <button class="sample" data-show="${id}" aria-label="View ${name} in ${colours[tone][0]}">
       ${tag(id,tone)}${tag(id,tone,true)}
       <span>${icon('plus')}</span>
     </button>
     ${heart(id)}
   </div>
   <div class="row"><button data-show="${id}">${name}</button><span>${price(p.price)}</span></div>
   <div class="row"><span class="colour">${colours[tone][0]}</span>${swatches(p)}</div>`
}
function render() {
  const list = products.filter(p=>shape===shapes[0] || p.shape===shape)
  const order = sort.value
  if (order==='alpha') list.sort((a,b)=>a.name.localeCompare(b.name))
  if (order==='low'||order==='high') list.sort((a,b)=>(a.price-b.price)*(order==='low'?1:-1))
  $('#sorting').textContent = sort.selectedOptions[0].text
  $('#count').textContent = `(${list.length})`
  $('#filters').innerHTML = shapes.map(s=>`<button data-shape="${s}" aria-pressed="${s===shape}">${s}</button>`).join('')
  $('#grid').innerHTML = list.map(p=>`<article id="card-${p.id}">${card(p)}</article>`).join('')
  save()
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function enter(target) {
  if (!reduced.matches && window.gsap)
    gsap.fromTo(target,{opacity:0,y:14},{opacity:1,y:0,duration:.42,stagger:.035,ease:'power2.out',overwrite:true,clearProps:'opacity,transform'})
}
sort.addEventListener('change',()=>{render(); enter('#grid article')})
let canvas
function updateStudio() {
  const tone = picks.lido.tone
  $('#studioColours').innerHTML = swatches(product('lido'))+colours[tone][0]
  $('#viewer img').src = src('lido',tone,true)
  canvas?.colour(tone)
}
function pick(id,tone) {
  picks[id].tone=tone
  const el=$('#card-'+id)
  if (el) el.innerHTML=card(product(id))
  if (id==='lido') updateStudio()
  save()
}
let timeout
function announce(message) {
  const el=$('#status')
  el.textContent=message
  clearTimeout(timeout)
  timeout=setTimeout(()=>el.textContent='',2100)
}
function toggleSave(id) {
  if (saved.includes(id)) saved = saved.filter(item=>item!==id)
  else saved.push(id)
  save()
  $$('[data-save="'+id+'"]').forEach(button=>button.setAttribute('aria-pressed',String(saved.includes(id))))
  if (page==='saved') openPage('saved',false)
  if (!sheet.open) announce(product(id).name+(saved.includes(id)?' saved':' removed from saved frames'))
}
let page='', historyStack=[], query='', current, angle=0, delivery=0, order
function results() {
  const terms=query.trim().toLowerCase().split(/\s+/)
  const hits=products.flatMap(p=>{
    const tone=p.tones.find(t=>terms.every(term=>[p.name,p.shape,p.lens,t,...colours[t],p.id==='orta'?'oval':''].join(' ').toLowerCase().includes(term)))
    return tone ? [{id:p.id,tone:query.trim()?tone:picks[p.id].tone}] : []
  })
  $('#matches').innerHTML = hits.length ? hits.map(({id,tone})=>line(id,tone)).join('') :
    `<div class="empty"><h3>No matching frames</h3><p>Try a colour, a shape or a model name.</p><button class="link" data-clear>Clear search</button></div>`
}
function line(id,tone,extra='',action=icon('right')) {
  const p=product(id)
  return `<div class="listrow"><button data-show="${id}" data-colour="${tone}" class="sample">${tag(id,tone)}</button>
    <div><button data-show="${id}" data-colour="${tone}">${p.name}</button><small>${colours[tone][0]}${extra}</small>
    <span>${price(p.price)}</span></div>
    ${action===icon('right')?`<button class="go" data-show="${id}" data-colour="${tone}" aria-label="View ${p.name}">${action}</button>`:action}</div>`
}
function empty(kind) {
  return `<div class="empty">${icon(kind==='saved'?'heart':'bag')}
  <h3>${kind==='saved'?'No saved frames yet':'Your bag is empty'}</h3>
  <p>${kind==='saved'?'Tap the heart on a frame to save it here.':'Explore the collection to find your pair.'}</p>
  <a class="cta black" data-collection href="#collection">Shop sunglasses${icon('right')}</a></div>`
}
const fitGuide = `<p>Measure a pair you like across the front, from one outer edge to the other. Pick the closest width.</p>
  <table><thead><tr><th>Fit</th><th>Total width</th></tr></thead><tbody>${Object.entries(widths).map(([w,n])=>`<tr><td>${w}</td><td>${n} mm</td></tr>`).join('')}</tbody></table>
  <p>The temples should sit parallel and rest gently behind your ears. If the arms flare out, try a wider size.</p>`
const shipping = `<p>Standard delivery is free and takes 4–6 working days. Express delivery is €15 and takes 1–2 working days. Prices are in euros and include VAT.</p><p>Our sample policy allows returns within 30 days in the original case. This is a concept store. Demo orders involve no shipment, payment or return.</p>`
function detail() {
  const {id,name,price:cost,lens,shape,copy}=current, {tone,width}=picks[id]
  return `<div class="gallery">
    <button class="sample" data-zoom aria-label="Zoom photo" aria-pressed="false">${tag(id,tone,angle)}</button>
    <div class="angles"><button data-angle aria-label="Previous image">${icon('right',true)}</button><span aria-live="polite">0${angle+1} / 02</span><button data-angle aria-label="Next image">${icon('right')}</button></div>
    ${heart(id)}
  </div>
  <div class="details">
    <div class="row"><h2 id="title">${name}</h2><span>${price(cost)}</span></div><p>${copy}</p>
    <div class="row">Colour · ${colours[tone][0]} ${swatches(current)}</div>
    <div class="row">Frame width <button class="link" data-open="fit">Size guide</button></div>
    <div role="group" aria-label="Frame width" class="sizes">${Object.entries(widths).map(([w,n])=>
       `<button aria-pressed="${w===width}" data-size="${w}">${w}<small>${n} mm</small></button>`).join('')}</div>
    <button class="cta black" data-add>Add to bag ${icon('plus')}</button>
    <p class="note">Free standard delivery · 30-day returns</p>
    <details><summary>Materials & care</summary><p>${shape} frame in polished acetate. ${lens} lenses. A hard case and microfibre cloth are included. Rinse in cool water before wiping to prevent scratches.</p></details>
    <details><summary>Shipping & returns</summary>${shipping}</details>
  </div>`
}
function changeImage() {
  angle=1-angle
  $('[data-zoom]').setAttribute('aria-pressed','false')
  $('[data-zoom]').innerHTML=tag(current.id,picks[current.id].tone,angle)
  $('.angles span').textContent=`0${angle+1} / 02`
  enter('[data-zoom] img')
}
function add() {
  const {id}=current, {tone,width}=picks[id]
  const found=bag.find(it=>it.id===id && it.tone===tone && it.width===width)
  if (found) found.qty=Math.min(99,found.qty+1)
  else bag.push({id,tone,width,qty:1})
  save()
  historyStack=[]
  openPage('bag')
}
const subtotal=()=>bag.reduce((sum,it)=>sum+product(it.id).price*it.qty,0)
function cart() {
  if (!bag.length) return empty('bag')
  return `<div class="baglist">${bag.map((it,i)=>line(it.id,it.tone,' · '+it.width,`
    <div class="units"><div>
      <button data-index="${i}" data-qty="-1" aria-label="Decrease ${product(it.id).name} quantity" ${it.qty===1?'disabled':''}>${icon('minus')}</button>
      ${it.qty}
      <button data-index="${i}" data-qty="1" aria-label="Increase ${product(it.id).name} quantity" ${it.qty===99?'disabled':''}>${icon('plus')}</button>
    </div><button data-remove="${i}" class="link">Remove</button></div>`)).join('')}</div>
    <div class="total"><p class="row" aria-live="polite">Subtotal <strong>${price(subtotal())}</strong></p><p class="note">VAT included · Free standard delivery</p>
    <button class="cta black" data-open="checkout">Demo checkout ${icon('right')}</button>
    <a class="link" href="#collection" data-collection>Continue shopping</a></div>`
}
function form() {
  return `<form>
    <p class="demo">Use sample details. Nothing is sent or stored and no payment will be taken.</p>
    <button data-example type="button" class="link">Fill with sample details</button>
    <div class="fields">
    <label>Full name<input required maxlength="90" pattern=".*\\S.*" name="name" autocomplete="off"></label>
    <label>Email<input type="email" name="email" required maxlength="150" pattern=".+@.+[.].+" autocomplete="off"></label>
    <label>Street address<input name="address" required maxlength="150" pattern=".*\\S.*" autocomplete="off"></label>
    <label>City<input name="city" required maxlength="90" pattern=".*\\S.*" autocomplete="off"></label>
    <label>Postcode<input name="postcode" required maxlength="12" pattern=".*\\S.*" autocomplete="off"></label>
    <label>Country<select required name="country"><option value="">Select</option>${['Austria','Belgium','France','Germany','Ireland','Italy','Netherlands','Portugal','Spain','Sweden'].map(c=>`<option>${c}</option>`).join('')}</select></label>
    </div><fieldset><legend>Delivery method</legend>
    <label><input type="radio" name="ship" value="0" ${delivery?'':'checked'}>Standard · 4–6 days<span>Free</span></label>
    <label><input type="radio" name="ship" value="15" ${delivery?'checked':''}>Express · 1–2 days<span>€15</span></label>
    </fieldset>
    ${bag.map(it=>`<p class="row orderline">${it.qty} × ${product(it.id).name} · ${colours[it.tone][0]} · ${it.width} <span>${price(product(it.id).price*it.qty)}</span></p>`).join('')}
    <p class="row">Total including VAT <strong id="grand" aria-live="polite">${price(subtotal()+delivery)}</strong></p>
    <button type="submit" class="cta black">Place demo order ${icon('right')}</button></form>`
}
function openPage(next,stack=true) {
  if (sheet.open && next!==page && stack) historyStack.push(page)
  const prior=page, scroll=sheet.scrollTop
  page=next
  let title='', content=''
  switch(page) {
    case 'nav':
      title='Menu'
      content='<nav><a data-collection href="#collection">Sunglasses</a><a href="#studio">Frame lab</a><a href="#story">Our story</a><button data-open="fit">Size guide</button><button data-open="shipping">Shipping & returns</button></nav>'
      break
    case 'saved':
      title='Saved frames'
      content=saved.length ? saved.map(id=>line(id,picks[id].tone,'',heart(id))).join('') : empty('saved')
      break
    case 'search':
      title='Search'
      content=`<label class="find">${icon('search')}<input type="search" autofocus id="query" placeholder="Name, shape or colour" aria-label="Name, shape or colour"></label><div id="matches" aria-live="polite"></div>`
      break
    case 'product':content=detail();break
    case 'fit':title='Size guide';content=fitGuide;break
    case 'shipping':title='Shipping & returns';content=shipping;break
    case 'privacy':
      title='Privacy'
      content='<p>Your bag, saved frames, filters and preferred sizes and colours stay in local storage on this device. Clear site data in your browser to remove these preferences.</p><p>Demo checkout runs entirely in your browser. We do not collect your details, use analytics or request payment.</p>'
      break
    case 'bag':title='Shopping bag';content=cart();break
    case 'checkout':title='Demo checkout';content=form();break
    case 'done':
      title='Order summary'
      content=`<div class="empty">${icon('check')}<h3>Demo complete</h3><p>${order} including delivery</p><p>Thanks for exploring Vetrovia. No payment, shipment or email was initiated.</p><a class="cta black" data-collection href="#collection">Return to shop ${icon('right')}</a></div>`
  }
  sheet.className=page
  sheet.innerHTML=`<div class="panel">${historyStack.length?`<button data-back aria-label="Back">${icon('right',true)}</button>`:''}
    <button data-close aria-label="Close">${icon('close')}</button>
    ${title?`<h2 id="title">${title}</h2>`:''}${content}</div>`
  if (page==='product') bindHorizontalSwipe($('[data-zoom]'),changeImage)
  if (!sheet.open) {
    sheet.showModal()
    document.body.classList.add('locked')
  }
  sheet.scrollTop=prior===page?scroll:0
  if (page==='search') {
    $('#query').value=query
    $('#query').focus()
    results()
  } else $('[data-close]').focus({preventScroll:true})
}
sheet.addEventListener('close',()=>{
  page=''; historyStack=[]; query=''; delivery=0; sheet.innerHTML=''
  document.body.classList.remove('locked')
})
sheet.addEventListener('input',e=>{
  if (e.target.id==='query') {query=e.target.value;results()}
  if (e.target.name==='ship') {
    delivery=Number(e.target.value)
    $('#grand').textContent=price(subtotal()+delivery)
  }
})
sheet.addEventListener('submit',e=>{
  e.preventDefault()
  order=price(subtotal()+delivery)
  bag=[];historyStack=[]
  save()
  openPage('done',false)
})
function bindHorizontalSwipe(surface,onSwipe) {
  let start
  surface.addEventListener('touchstart',e=>{
    start=e.touches.length===1 ? e.touches[0] : null
  },{passive:true})
  surface.addEventListener('touchmove',e=>{
    if (!start || !e.cancelable || e.touches.length!==1) return
    const finger=e.touches[0]
    // Keep vertical scrolling, but prevent a horizontal fling from eating the next tap.
    if (Math.abs(finger.clientX-start.clientX)>1.5*Math.abs(finger.clientY-start.clientY)) e.preventDefault()
  },{passive:false})
  if (onSwipe) surface.addEventListener('touchend',e=>{
    if (!start) return
    const end=e.changedTouches[0]
    if (Math.abs(end.clientX-start.clientX)>42 && Math.abs(end.clientY-start.clientY)<40) onSwipe()
    start=null
  },{passive:true})
}
sheet.addEventListener('keydown',e=>{
  if (page==='product' && ['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault();changeImage() }
})
document.addEventListener('click',e=>{
  const button=e.target.closest('button,a')
  if (e.target===sheet) {sheet.close(); return}
  if (!button) return
  const d=button.dataset
  if (button.tagName==='A') {
    if (sheet.open) sheet.close()
    if ('collection' in d) { shape=shapes[0];render() }
  }
  if ('shape' in d) {
    shape=d.shape
    render()
    enter('#grid article')
    $('[data-shape="'+shape+'"]').focus({preventScroll:true})
  }
  if (d.save) toggleSave(d.save)
  if (d.open) openPage(d.open)
  if ('close' in d) sheet.close()
  if ('back' in d) openPage(historyStack.pop(),false)
  if ('clear' in d) {query='';$('#query').value='';$('#query').focus();results()}
  if (d.show) {
    current=product(d.show)
    if (page==='bag') {
      const index=button.closest('.listrow')?.querySelector('[data-index]')?.dataset.index
      if (bag[index]) picks[current.id].width=bag[index].width
    }
    if (d.colour) pick(current.id,d.colour)
    angle=0
    openPage('product')
  }
  if ('zoom' in d) button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'))
  if ('angle' in d) changeImage()
  if (d.size) {
    picks[current.id].width=d.size
    $$('[data-size]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    save()
  }
  if (d.pick) {
    const scope=page==='product'?'dialog':button.closest('#studio')?'#studio':'#card-'+d.pick
    pick(d.pick,d.tone)
    if (page==='product') openPage('product')
    $(scope+' [data-tone="'+d.tone+'"]').focus({preventScroll:true})
  }
  if ('add' in d) add()
  if (d.qty || 'remove' in d) {
    if (d.qty) bag[d.index].qty+=Number(d.qty)
    else bag.splice(Number(d.remove),1)
    save()
    openPage('bag',false)
    if (d.qty) $(`[data-index="${d.index}"][data-qty="${d.qty}"]`).focus({preventScroll:true})
  }
  if ('example' in d) {
    const details={name:'Luca Marino',email:'luca@example.com',address:'12 Via del Sole',city:'Genoa',postcode:'16121',country:'Italy'}
    Object.entries(details).forEach(([name,value])=>$('[name="'+name+'"]').value=value)
  }
})
render()
updateStudio()
const reveals=new IntersectionObserver(entries=>{
  for (const entry of entries) if (entry.isIntersecting) {
    reveals.unobserve(entry.target)
    enter(entry.target)
  }
},{threshold:.08})
$$('#grid,#story>div,.labtext').forEach(el=>reveals.observe(el))
const lab=new IntersectionObserver(async entries=>{
  if (!entries.some(e=>e.isIntersecting)) return
  lab.disconnect()
  try {
    if (location.protocol==='file:' || !document.createElement('canvas').getContext('webgl2')) return
    const {studio}=await import('./studio.js')
    canvas=studio($('#viewer'),picks.lido.tone)
    bindHorizontalSwipe($('#viewer canvas'))
  } catch { $('#viewer').classList.remove('ready'); $('.controls').hidden=true }
},{rootMargin:'180px'})
lab.observe($('#studio'))
