'use strict';
const $=id=>document.getElementById(id), euro=n=>Number(n).toLocaleString('it-IT',{style:'currency',currency:'EUR'}), num=v=>Math.max(0,Number(v)||0), date=()=>new Date().toLocaleDateString('sv-SE');
const tabs={dashboard:'Riepilogo',product:'Calcolatore / prodotti',print:'Stampe',order:'Ordini',payment:'Pagamenti',expense:'Spese',filament:'Filamenti',recovery:'Stampante'};
const schemas={
print: [
  ['name', 'Nome della stampa', 'text', ''],
  ['state', 'Stato', 'select', 'Di prova', ['Di prova', 'Pronta da consegnare', 'Consegnata', 'Non riuscita']],
  ['date', 'Data stampa', 'date', ''],
  ['qty', 'Pezzi stampati', 'number', 1],
  ['printHours', 'Ore di stampa', 'number', 0],
  ['printMinutes', 'Minuti di stampa', 'number', 0],
  ['description', 'Descrizione e note (facoltative)', 'textarea', '']
],
product:[['name','Nome del prodotto o set','text',''],['printHours','Ore di stampa','number',3],['printMinutes','Minuti di stampa','number',0],['machine','Stampante e corrente (€/ora)','number',.8],['minutes','Lavoro manuale (minuti)','number',15],['labor','Costo del tuo lavoro (€/ora)','number',12],['extra','Confezione e altri extra (€)','number',.5],['extraDescription','Descrizione confezione ed extra (facoltativa)','text',''],['waste','Riserva per scarti (%)','number',10],['qty','Pezzi da vendere','number',1],['margin','Margine sul prezzo (%)','number',40]],order:[['customer','Cliente','text',''],['product','Prodotto / descrizione','text',''],['qty','Quantità','number',1],['price','Prezzo unitario €','number',0],['cost','Costo totale stimato €','number',0],['date','Data consegna','date',''],['state','Stato','select','Da fare',['Da fare','In lavorazione','Pronto','Consegnato','Annullato']]],payment:[['order','Ordine','orders',''],['amount','Importo €','number',0],['date','Data','date',''],['method','Metodo','select','Contanti',['Contanti','Bonifico','Carta','Altro']],['note','Nota (acconto / saldo)','text','']],expense:[['name','Descrizione spesa','text',''],['amount','Importo €','number',0],['date','Data','date','']],filament:[['name','Marca / colore / materiale','text',''],['grams','Peso bobina g','number',1000],['amount','Prezzo bobina €','number',20]],recovery:[['name','Descrizione accantonamento','text',''],['amount','Importo recuperato €','number',0],['date','Data','date','']]};
let db,rows=[],tab='dashboard',edit=null,busy=false;
const status=s=>$('status').textContent=s;
function el(tag,txt,parent){let e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(parent)parent.append(e);return e}
function btn(parent,txt,fn){let b=el('button',txt,parent);b.type='button';b.onclick=fn;return b}
const materialCost = d => Array.isArray(d.filaments)
  ? d.filaments.reduce((total, f) => total + num(f.pricePerKg) * num(f.grams) / 1000, 0)
  : num(d.spool) * num(d.grams) / 1000;
function calc(d){let m=materialCost(d),h=num(d.hours)*num(d.machine),w=num(d.minutes)*num(d.labor)/60,c=(m+h)*(1+num(d.waste)/100)+w+num(d.extra),q=Math.max(1,Math.floor(num(d.qty))),p=Math.ceil(c/q/(1-Math.min(95,num(d.margin))/100)*100)/100;return {cost:c,price:p,total:p*q,profit:p*q-c}}
const list=k=>rows.filter(r=>r.kind===k), sum=(rs,f)=>rs.reduce((a,r)=>a+f(r.data),0), orderTotal=d=>num(d.qty)*num(d.price), paid=id=>sum(list('payment').filter(r=>r.data.order===id),d=>num(d.amount));
function filamentFields(form, record, update) {
  const section = el('section', undefined, form);
  el('h3', 'Filamenti usati', section);
  el('p', 'Scegli una bobina per ogni colore e inserisci i grammi usati, spurgo incluso.', section);
  const container = el('div', undefined, section);
  const stock = list('filament').filter(f => num(f.data.grams) > 0);
  const entries = [];
  if (!stock.length) el('p', 'Puoi aggiungere le tue bobine nella scheda Filamenti.', section);

  function add(saved = {}) {
    const row = el('div', undefined, container);
    row.className = 'grid record';
    const color = el('select', undefined, el('label', 'Filamento / colore', row));
    color.required = true;
    el('option', 'Scegli un filamento', color).value = '';
    el('option', 'Prezzo manuale', color).value = 'manual';
    for (const f of stock) el('option', f.data.name, color).value = f.id;
    if (saved.id && !stock.some(f => f.id === saved.id)) {
      el('option', (saved.name || 'Filamento salvato') + ' (non in archivio)', color).value = saved.id;
    }
    color.value = saved.id ?? (saved.pricePerKg !== undefined || !stock.length ? 'manual' : '');

    function number(label, value) {
      const field = el('input', undefined, el('label', label, row));
      field.type = 'number';
      field.min = 0;
      field.step = 'any';
      field.required = true;
      field.value = value;
      return field;
    }

    const grams = number('Grammi usati', saved.grams ?? 0);
    const price = number('Prezzo (€/kg)', saved.pricePerKg ?? 20);
    price.readOnly = color.value !== 'manual';
    if (!color.value) price.value = '';
    const read = () => ({
      id: color.value === 'manual' ? null : color.value,
      name: color.value === 'manual' ? 'Prezzo manuale' :
        (stock.find(f => f.id === color.value)?.data.name || saved.name),
      grams: num(grams.value),
      pricePerKg: num(price.value)
    });
    color.onchange = () => {
      const f = stock.find(record => record.id === color.value);
      price.readOnly = color.value !== 'manual';
      price.value = f ? num(f.data.amount) * 1000 / num(f.data.grams) : '';
      update();
    };
    const remove = btn(row, 'Rimuovi filamento', () => {
      entries.splice(entries.indexOf(entry), 1);
      row.remove();
      updateRemoveButtons();
      update();
    });
    const entry = {read, remove};
    entries.push(entry);
    updateRemoveButtons();
  }

  function updateRemoveButtons() {
    for (const entry of entries) entry.remove.disabled = entries.length === 1;
  }

  if (record?.filaments?.length) {
    record.filaments.forEach(add);
  } else if (record) {
    add({grams: num(record.grams), pricePerKg: num(record.spool)});
  } else {
    add();
  }
  btn(section, 'Aggiungi filamento', () => { add(); update(); });
  return () => entries.map(entry => entry.read());
}
function metric(p,k,v){let a=el('div',undefined,p);a.className='metric';el('small',k,a);el('strong',v,a)}
function render(){const p=$('panel');p.replaceChildren();el('h2',tabs[tab],p);if(tab==='dashboard'){let g=el('div',undefined,p);g.className='grid';let orders=list('order').filter(r=>r.data.state!=='Annullato'),inc=sum(list('payment'),d=>num(d.amount)),exp=sum(list('expense'),d=>num(d.amount));metric(g,'Incassi registrati',euro(inc));metric(g,'Da incassare',euro(orders.reduce((a,r)=>a+Math.max(0,orderTotal(r.data)-paid(r.id)),0)));metric(g,'Spese registrate',euro(exp));metric(g,'Flusso di cassa',euro(inc-exp));metric(g,'Margine ordini non annullati',euro(sum(orders,d=>orderTotal(d)-num(d.cost))));metric(g,'Stampante da recuperare',euro(Math.max(0,722-sum(list('recovery'),d=>num(d.amount)))));el('p','Totali di tutto lo storico. Il flusso di cassa non equivale all’utile fiscale; il margine è stimato prima delle imposte. Recupero stampante: accantonamenti manuali, non una seconda spesa.',p);return}
if(tab==='recovery')el('p','Investimento iniziale: 722 € (valore preimpostato). Residuo: '+euro(Math.max(0,722-sum(list('recovery'),d=>num(d.amount)))),p);
let existing=rows.find(r=>r.id===edit), form=el('form',undefined,p),g=el('div',undefined,form);g.className='grid';
const savedPrintHours = num(existing?.data.hours ?? (tab === 'print' ? 0 : 3));
const savedPrintMinutes = Math.round(savedPrintHours * 60);
for(let [key,label,type,def,opts] of schemas[tab]){let l=el('label',label,g),i;if(type==='select'||type==='orders'){i=el('select',undefined,l);if(type==='orders'){let o=el('option','Seleziona ordine',i);o.value='';for(let r of list('order')){let o=el('option',r.data.customer+' — '+r.data.product,i);o.value=r.id}}else for(let val of opts){let o=el('option',val,i);o.value=val}}else if(type==='textarea'){
  i=el('textarea',undefined,l);
  i.rows=3;
  i.style.cssText='width:100%;margin:5px 0;padding:10px;font:inherit;border:1px solid #d5c1cc;border-radius:9px;resize:vertical';
}else{i=el('input',undefined,l);i.type=type;if(type==='number'){i.min=key==='qty'?1:0;i.step=['qty','printHours','printMinutes'].includes(key)?1:'any';if(key==='printMinutes')i.max=59;if(key==='margin')i.max=95}}i.name=key;i.value=existing?.data[key]??(type==='date'?date():def);if (key === 'printHours') i.value = Math.floor(savedPrintMinutes / 60);
if (key === 'printMinutes') i.value = savedPrintMinutes % 60;
if (key === 'extraDescription') i.placeholder = 'Es. scatola + etichetta';
i.required=!['note','extraDescription','description'].includes(key)}
const readFilaments = ['product', 'print'].includes(tab) ? filamentFields(form, existing?.data, update) : null;
const values = () => {
  const data = Object.fromEntries(schemas[tab].map(([k,,t]) => [k,t==='number'?num(form.elements[k].value):form.elements[k].value]));
  if (!readFilaments) return data;
  const {printHours, printMinutes, ...record} = data;
  const totalMinutes = printHours * 60 + printMinutes;
  // Keep the original duration when editing a product saved with fractional minutes.
  record.hours = totalMinutes === savedPrintMinutes ? savedPrintHours : totalMinutes / 60;
  record.filaments = readFilaments();
  return record;
};
let preview=el('p','',form);function update(){if(tab==='product'){let c=calc(values());preview.textContent=`Costo totale: ${euro(c.cost)} · Prezzo per pezzo: ${euro(c.price)} · Incasso totale: ${euro(c.total)} · Margine: ${euro(c.profit)}`}else if(tab==='print'){
  const d=values();
  const grams=d.filaments.reduce((total,f)=>total+f.grams,0);
  preview.textContent='Filamento totale: '+grams.toLocaleString('it-IT')+' g · Costo filamento: '+euro(materialCost(d));
}else if(tab==='order')preview.textContent='Totale ordine: '+euro(orderTotal(values()));else if(tab==='filament'){let d=values();preview.textContent=d.grams?'Costo al kg: '+euro(d.amount*1000/d.grams):''}}form.oninput=update;update();let save=el('button',edit?'Salva modifiche':'Salva online',form);save.type='submit';btn(form,'Nuovo',()=>{edit=null;render()});form.onsubmit=async e=>{e.preventDefault();if(busy)return;let d=values(),k=tab,id=edit;if(k==='payment'){let ord=list('order').find(r=>r.id===d.order);if(!ord||d.amount<=0){status('Seleziona un ordine e un importo positivo.');return}}await mutation(()=>id?db.from('nessa_public_records').update({data:d}).eq('id',id):db.from('nessa_public_records').insert({kind:k,data:d}));};
el('h3','Archivio',p);for(let r of list(tab)){let a=el('div',undefined,p);a.className='record';let d=r.data;let t=tab==='print' ? d.name+' · '+d.state : tab==='product'?d.name+' — '+euro(calc(d).price)+' / pezzo':tab==='order'?d.customer+' — '+d.product+' · '+d.state+' · Totale '+euro(orderTotal(d))+' · Pagato '+euro(paid(r.id))+' · Residuo '+euro(Math.max(0,orderTotal(d)-paid(r.id))):tab==='payment'?(list('order').find(x=>x.id===d.order)?.data.customer||'Ordine non trovato')+' — '+euro(d.amount)+' · '+d.date+' · '+d.method+' '+d.note:d.name+' — '+euro(d.amount)+(d.date?' · '+d.date:'');el('strong',t,a);if (tab === 'print') {
  const minutes = Math.round(num(d.hours) * 60);
  const day = /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date.split('-').reverse().join('/') : 'Data non indicata';
  el('p', day+' · Pezzi: '+d.qty+' · Durata: '+Math.floor(minutes/60)+' h '+minutes%60+' min · Costo filamento: '+euro(materialCost(d)), a);
  if (d.description) {
    const note = el('p', d.description, a);
    note.style.whiteSpace = 'pre-wrap';
  }
}
if (['product','print'].includes(tab) && d.filaments?.length) {
  const details = d.filaments.map(f => (f.name || 'Filamento') + ' · ' + num(f.grams).toLocaleString('it-IT') + ' g · ' + euro(f.pricePerKg) + '/kg');
  el('p', details.join(' / '), a);
}
if (tab === 'product' && d.extraDescription?.trim()) {
  el('p', 'Confezione ed extra: ' + d.extraDescription.trim() + ' · ' + euro(d.extra), a);
}
el('br',undefined,a);btn(a,'Modifica',()=>{edit=r.id;render();p.scrollIntoView()});if(tab==='product')btn(a,'Crea ordine',()=>{tab='order';edit=null;render();let f=p.querySelector('form'),c=calc(d);f.elements.product.value=d.name;f.elements.qty.value=d.qty;f.elements.price.value=c.price;f.elements.cost.value=c.cost;f.dispatchEvent(new Event('input'))});btn(a,'Elimina',async()=>{if(r.kind==='order'&&list('payment').some(x=>x.data.order===r.id)){status('Elimina prima i pagamenti associati.');return}if(confirm('Eliminare definitivamente?'))await mutation(()=>db.from('nessa_public_records').delete().eq('id',r.id))})}if(!list(tab).length)el('p','Nessun dato registrato.',p)}
async function load(){let result=[],from=0;while(true){let {data,error}=await db.from('nessa_public_records').select('*').order('created_at',{ascending:false}).order('id').range(from,from+499);if(error)throw error;result.push(...data);if(data.length<500)break;from+=500}rows=result;render();status('Dati online aggiornati · '+new Date().toLocaleTimeString('it-IT'))}
async function mutation(fn){if(busy)return;busy=true;try{let {error}=await fn();if(error)throw error;edit=null;await load()}catch(e){status('Errore: '+e.message)}finally{busy=false}}
async function refresh(){if(busy||!db)return;try{await load()}catch(e){status('Sincronizzazione non riuscita: '+e.message)}}
async function init(){try{let c=window.NESSA_CONFIG;if(!c?.url.startsWith('https://')||!c.key||c.key.startsWith('INSERISCI'))throw Error('Configura config.js con URL e chiave pubblica Supabase.');db=window.supabase.createClient(c.url,c.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});for(let [k,v] of Object.entries(tabs))btn($('nav'),v,()=>{tab=k;edit=null;render()});$('refresh').onclick=refresh;$('backup').onclick=()=>{let u=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));let a=el('a');a.href=u;a.download='nessa-backup-'+date()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};await load();$('app').hidden=false;document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!edit&&tab==='dashboard')refresh()});setInterval(()=>{if(!document.hidden&&tab==='dashboard'&&!edit)refresh()},15000)}catch(e){status('Configurazione: '+e.message)}}init();
