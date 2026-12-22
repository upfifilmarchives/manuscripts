/* Archivist data entry form for /entry.html. Config arrives in window.UPFI_ENTRY (see pages/entry.html). */
(function(){
var CFG = window.UPFI_ENTRY || {};
var PUBLISHED = CFG.published || [];
var FILE = CFG.filename || 'metadata.csv';
var KEY = 'upfi-entry-draft-v1';
var COLS = ['objectid','parentid','title','reference_code','level_of_description','date','extent','creator','admin_bio_history','archival_history','immediate_source','scope_content','appraisal','accruals','arrangement','access_conditions','reproduction_conditions','language','physical_characteristics','finding_aids','location_of_originals','location_of_copies','related_units','publication_note','notes','archivists_note','description_rules','description_date','subject','location','format','display_template','object_location','image_small','image_thumb','image_alt_text'];
var LEVELS = ['Fonds','Sub-fonds','Series','Sub-series','File','Item'];
var CHILD = {'Fonds':['Sub-fonds','Series','File'],'Sub-fonds':['Sub-fonds','Series','File'],'Series':['Sub-series','File','Item'],'Sub-series':['Sub-series','File','Item'],'File':['Item'],'Item':[]};
var CODE = {'Sub-fonds':'SF','Series':'S','Sub-series':'SS','File':'F','Item':'I'};
/* areas and fields come from _data/isadg-areas.yml: [title, [[key, label, type, help, wide], ...]] */
var AREAS = (CFG.areas || []).map(function(a){ return [a.title, a.fields.map(function(f){
  return [f.key, f.label + (f.isad ? ' ('+f.isad+')' : ''), f.type==='textarea' ? 't' : (f.type==='level' ? 'level' : 'i'), f.help||'', f.wide ? 1 : 0];
})]; });
AREAS.forEach(function(a){ a[1].forEach(function(f){ if(COLS.indexOf(f[0])<0) COLS.push(f[0]) }) });
var $ = function(id){return document.getElementById(id)};
var esc = function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var R = [], sel = null, tab = 'form', dirty = false, header = COLS.slice(), pendingDel = false;

function norm(rows){
  var seen = {}; header = COLS.slice();
  if(rows[0]) Object.keys(rows[0]).forEach(function(k){ if(header.indexOf(k)<0) header.push(k) });
  return rows.map(function(r){var o={};header.forEach(function(k){o[k]=r[k]==null?'':String(r[k])});return o});
}
function load(){
  var d = null; try{ d = JSON.parse(localStorage.getItem(KEY)||'null') }catch(e){}
  if(d && d.rows){ R = norm(d.rows); dirty = true; msg('Restored your unsaved draft from this browser. Use “Discard draft” to go back to the published records.','warn') }
  else { R = norm(Array.isArray(PUBLISHED)?PUBLISHED:[]) }
  sel = R[0] ? R[0].objectid : null;
}
function save(){ dirty = true; try{ localStorage.setItem(KEY, JSON.stringify({rows:R})) }catch(e){} stat() }
function msg(t,c){ $('msg').innerHTML = t ? '<div class="box '+(c||'ok')+'">'+t+'</div>' : '' }
function get(id){ for(var i=0;i<R.length;i++) if(R[i].objectid===id) return R[i]; return null }
function kids(id){ return R.filter(function(r){return r.parentid===id}) }
function desc(id){ var out=[]; kids(id).forEach(function(k){out.push(k.objectid); out=out.concat(desc(k.objectid))}); return out }
function slug(s){ return String(s).toLowerCase().replace(/^ph\s+/,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'') }
function today(){ return new Date().toISOString().slice(0,10) }
function stat(){ $('stat').textContent = R.length+' records'+(dirty?' · unsaved changes (draft kept in this browser)':' · matches the published site') }

/* ---------- tree ---------- */
function treeHtml(pid,depth){
  var rows = R.filter(function(r){return (r.parentid||'')===(pid||'') && (pid||get(r.objectid))});
  return rows.map(function(r){
    return '<div class="tn'+(r.objectid===sel?' on':'')+'" data-id="'+esc(r.objectid)+'" style="padding-left:'+(6+depth*16)+'px" title="'+esc(r.title)+'">'+esc(r.title||'(untitled)')+'<small>'+esc(r.level_of_description)+'</small></div>'+treeHtml(r.objectid,depth+1);
  }).join('');
}
function roots(){ return R.filter(function(r){return !r.parentid || !get(r.parentid)}) }
function treeAll(){
  var rs = roots();
  return rs.map(function(r){
    return '<div class="tn'+(r.objectid===sel?' on':'')+'" data-id="'+esc(r.objectid)+'" title="'+esc(r.title)+'">'+esc(r.title||'(untitled)')+'<small>'+esc(r.level_of_description)+(r.parentid&&!get(r.parentid)?' · missing parent':'')+'</small></div>'+treeHtml(r.objectid,1);
  }).join('') || '<div class="tn">No records yet. Use “Add collection”.</div>';
}

/* ---------- form ---------- */
function field(r,f){
  var k=f[0], lab=f[1], t=f[2], help=f[3], w=f[4], v=r[k]||'', cls = w?' class="w"':'';
  var inner;
  if(t==='t') inner='<textarea rows="3" data-k="'+k+'">'+esc(v)+'</textarea>';
  else if(t==='level') inner='<select data-k="'+k+'">'+LEVELS.map(function(l){return '<option'+(l===v?' selected':'')+'>'+l+'</option>'}).join('')+(LEVELS.indexOf(v)<0&&v?'<option selected>'+esc(v)+'</option>':'')+'</select>';
  else inner='<input data-k="'+k+'" value="'+esc(v)+'">';
  return '<div'+cls+'><label>'+lab+'</label>'+inner+(help?'<div class="help">'+esc(help)+'</div>':'')+'</div>';
}
function parentOptions(r){
  var bad = desc(r.objectid); bad.push(r.objectid);
  var o = '<option value="">(none: top level, fonds)</option>';
  R.forEach(function(x){ if(bad.indexOf(x.objectid)<0 && x.level_of_description!=='Item') o+='<option value="'+esc(x.objectid)+'"'+(x.objectid===r.parentid?' selected':'')+'>'+esc(x.level_of_description+': '+(x.reference_code?x.reference_code+' ':'')+x.title)+'</option>' });
  return o;
}
function formHtml(){
  var r = get(sel);
  if(!r) return '<div class="box">Select a record on the left, or add a collection.</div>';
  var lv = r.level_of_description, ch = CHILD[lv]||[];
  var h = '<h3 id="rtitle" style="margin-top:0">'+esc(r.title||'(untitled)')+'</h3>';
  h += '<div class="bar">'+(ch.length?'<label style="margin:0">Add under this record:</label><select id="addlv" style="width:auto">'+ch.map(function(l){return '<option>'+l+'</option>'}).join('')+'</select><button class="pri" id="b-add">＋ Add</button>':'<span class="help">Items are the lowest level.</span>')+'<button class="dng" id="b-del" style="margin-left:auto">Delete this record</button></div>';
  if(pendingDel){ var n=desc(r.objectid).length; h+='<div class="box err"><b>Delete “'+esc(r.title)+'”?</b> '+(n?'This also deletes '+n+' record'+(n>1?'s':'')+' below it.':'It has no records below it.')+' Nothing changes on the site until you upload a CSV. <div class="bar" style="margin-top:8px"><button class="dng" id="b-delok">Yes, delete</button><button id="b-delno">Cancel</button></div></div>'; }
  h += '<fieldset><legend>Place in the hierarchy</legend><div class="g"><div class="w"><label>Parent record</label><select data-k="parentid">'+parentOptions(r)+'</select><div class="help">Change this to move the record, with everything below it, to another place.</div></div></div></fieldset>';
  AREAS.forEach(function(a){
    h += '<fieldset><legend>'+esc(a[0])+'</legend><div class="g">'+a[1].map(function(f){return field(r,f)}).join('')+'</div></fieldset>';
  });
  h += '<fieldset><legend>Technical (set automatically)</legend><div class="g"><div><label>Record ID (objectid)</label><input id="oid" value="'+esc(r.objectid)+'"><div class="help">Unique, lower case, no spaces. Changing it updates the records below it.</div></div><div><label>Page template (display_template)</label><input readonly value="'+(kids(r.objectid).length?'compound_object':'record')+'"><div class="help">compound_object when the record has records below it, otherwise record.</div></div></div></fieldset>';
  return h;
}
function render(){
  stat();
  if(tab==='form'){
    $('view').innerHTML = '<div class="cols"><div class="tree" id="tree">'+treeAll()+'</div><div id="form">'+formHtml()+'</div></div>';
  } else {
    var h='<p class="help">One row per record, one column per field. Click a cell to edit. Change <b>parentid</b> to move a record. Click a row number to select that record.</p><div class="gridwrap"><table><thead><tr><th>#</th>'+header.map(function(k){return '<th>'+esc(k)+'</th>'}).join('')+'</tr></thead><tbody>';
    R.forEach(function(r,i){ h+='<tr><th data-row="'+esc(r.objectid)+'" style="cursor:pointer">'+(i+1)+'</th>'+header.map(function(k){return '<td'+(r.objectid===sel?' class="sel"':'')+'><input data-r="'+i+'" data-c="'+esc(k)+'" value="'+esc(r[k])+'"></td>'}).join('')+'</tr>' });
    $('view').innerHTML = h+'</tbody></table></div>';
  }
  $('t-form').className = tab==='form'?'on':''; $('t-grid').className = tab==='grid'?'on':'';
}
function refreshTree(){ var t=$('tree'); if(t) t.innerHTML = treeAll() }

/* ---------- editing ---------- */
function cleanLevel(r){ r.display_template = kids(r.objectid).length?'compound_object':'record'; if(!r.format) r.format='text/html' }
function fixTemplates(){ R.forEach(cleanLevel) }
function nextChild(parent, level){
  var code = CODE[level]||'X', n = kids(parent.objectid).filter(function(k){return k.level_of_description===level}).length+1, id, ref;
  do { var nn = (n<10?'0':'')+n; id = parent.objectid+'-'+code.toLowerCase()+nn; ref = (parent.reference_code||parent.objectid)+'/'+code+nn; n++ } while(get(id));
  return {id:id,ref:ref};
}
function blank(){ var o={}; header.forEach(function(k){o[k]=''}); return o }
function addChild(parent, level){
  var n = nextChild(parent, level), r = blank();
  r.objectid=n.id; r.parentid=parent.objectid; r.reference_code=n.ref; r.level_of_description=level; r.title='New '+level.toLowerCase(); r.format='text/html'; r.description_date=today();
  R.push(r); fixTemplates(); sel=r.objectid; save(); render();
  var t=document.querySelector('[data-k="title"]'); if(t){t.focus();t.select()}
}
function onField(el){
  var r=get(sel); if(!r) return; var k=el.getAttribute('data-k'); r[k]=el.value;
  if(k!=='description_date') r.description_date = today(), (document.querySelector('[data-k="description_date"]')||{}).value = r.description_date;
  if(k==='parentid'){ fixTemplates(); save(); render(); return }
  if(k==='level_of_description'||k==='title') refreshTree();
  if(k==='title'&&$('rtitle')) $('rtitle').textContent=r.title||'(untitled)';
  save();
}
function renameId(from,to){
  to = slug(to);
  if(!to||to===from) return from;
  if(get(to)){ msg('The ID “'+esc(to)+'” is already used by another record.','err'); return from }
  get(from).objectid = to; R.forEach(function(r){ if(r.parentid===from) r.parentid=to }); sel=to; return to;
}
function del(){
  var r=get(sel); if(!r) return; var gone = desc(sel).concat([sel]), p=r.parentid;
  R = R.filter(function(x){return gone.indexOf(x.objectid)<0});
  fixTemplates(); sel = (p&&get(p))?p:(R[0]?R[0].objectid:null); pendingDel=false; save(); render();
}

/* ---------- add collection wizard ---------- */
function wizard(){
  $('view').innerHTML = '<div class="box"><h3 style="margin-top:0">Add collection (fonds)</h3><p class="help">Fill in the basics. You can add series and files afterwards and complete the other ISAD(G) fields in the entry form.</p><div class="g">'+
   '<div><label>Reference code</label><input id="w-ref" placeholder="PH UPFI-F002"></div><div><label>Date(s)</label><input id="w-date" placeholder="1950-1985"></div>'+
   '<div class="w"><label>Title</label><input id="w-title" placeholder="Juan Cruz Papers"></div><div><label>Name of creator</label><input id="w-cr"></div><div><label>Extent and medium</label><input id="w-ext" placeholder="3 boxes; 0.5 linear metres"></div><div class="w"><label>Immediate source of acquisition (donor, if not the creator)</label><input id="w-src" placeholder="Donation by Maria Cruz, 2020"></div>'+
   '<div class="w"><label>Scope and content</label><textarea id="w-sc" rows="3"></textarea></div><div class="w"><label>Administrative / biographical history</label><textarea id="w-bio" rows="4"></textarea></div>'+
   '<div><label>Conditions governing access</label><input id="w-ac" value="Open to researchers."></div><div><label>Language of material</label><input id="w-lang" placeholder="Filipino; English"></div></div>'+
   '<div class="bar" style="margin-top:12px"><button class="pri" id="w-ok">Create collection</button><button id="w-no">Cancel</button></div></div>';
  $('w-ok').onclick = function(){
    var v=function(i){return $(i).value.trim()};
    if(!v('w-title')||!v('w-ref')){ msg('Reference code and title are required.','err'); return }
    var miss=[]; if(!v('w-date'))miss.push('date'); if(!v('w-cr'))miss.push('creator'); if(!v('w-ext'))miss.push('extent'); if(miss.length) miss=' Still missing (ISAD(G) essential): '+miss.join(', ')+'.'; else miss='';
    var id = slug(v('w-ref')); if(get(id)){ msg('A record with the ID “'+esc(id)+'” already exists. Use a different reference code.','err'); return }
    var r=blank(); r.objectid=id; r.reference_code=v('w-ref'); r.title=v('w-title'); r.date=v('w-date'); r.creator=v('w-cr'); r.immediate_source=v('w-src'); r.extent=v('w-ext'); r.scope_content=v('w-sc'); r.admin_bio_history=v('w-bio'); r.access_conditions=v('w-ac'); r.language=v('w-lang'); r.level_of_description='Fonds'; r.format='text/html'; r.description_date=today(); r.description_rules='ISAD(G) 2nd ed.';
    R.push(r); fixTemplates(); sel=id; tab='form'; msg('Collection created.'+miss+' Now add series or files under it, then download the CSV.',miss?'warn':'ok'); save(); render();
  };
  $('w-no').onclick = function(){ msg(''); render() };
}

/* ---------- CSV ---------- */
function toCSV(){
  fixTemplates();
  var q=function(s){ s=String(s==null?'':s); return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s };
  return header.join(',')+'\n'+R.map(function(r){return header.map(function(k){return q(r[k])}).join(',')}).join('\n')+'\n';
}
function parseCSV(t){
  t=t.replace(/^\uFEFF/,''); var rows=[],row=[],f='',inq=false,i=0,c;
  for(;i<t.length;i++){ c=t[i];
    if(inq){ if(c==='"'){ if(t[i+1]==='"'){f+='"';i++} else inq=false } else f+=c }
    else if(c==='"') inq=true;
    else if(c===','){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){ if(c==='\r'&&t[i+1]==='\n')i++; row.push(f);f=''; rows.push(row);row=[] }
    else f+=c;
  }
  if(f!==''||row.length){row.push(f);rows.push(row)}
  rows=rows.filter(function(r){return r.some(function(x){return x!==''})});
  var h=rows.shift()||[]; return rows.map(function(r){var o={};h.forEach(function(k,j){o[k.trim()]=r[j]||''});return o});
}
function inheritedCreator(r){ var p=r.parentid, seen={}; while(p&&get(p)&&!seen[p]){ seen[p]=1; if(get(p).creator) return true; p=get(p).parentid } return false }
function validate(){
  var errs=[],warns=[],ids={};
  R.forEach(function(r){
    var n=(r.title||r.objectid);
    if(!r.objectid) errs.push('A record has no objectid ('+esc(n)+').');
    else if(ids[r.objectid]) errs.push('Duplicate objectid “'+esc(r.objectid)+'”.'); ids[r.objectid]=1;
    if(/\s/.test(r.objectid)) errs.push('objectid “'+esc(r.objectid)+'” contains spaces.');
    if(!r.title) errs.push('Record “'+esc(r.objectid)+'” has no title.');
    if(r.parentid && !get(r.parentid)) errs.push('“'+esc(n)+'” points to a parent that does not exist ('+esc(r.parentid)+').');
    var miss=[];
    if(!r.reference_code) miss.push('reference code');
    if(!r.level_of_description) miss.push('level of description');
    if(!r.date) miss.push('date');
    if(!r.extent) miss.push('extent');
    if(!r.creator && !inheritedCreator(r)) miss.push('creator (here or on a record above)');
    if(miss.length) warns.push('“'+esc(n)+'” is missing ISAD(G) essential elements: '+miss.join(', ')+'.');
    if(/^SAMPLE/.test(r.title)) warns.push('“'+esc(n)+'” is still a SAMPLE record.');
    if(/^New (series|file|item|sub-series|sub-fonds)$/.test(r.title)) warns.push('“'+esc(n)+'” still has the placeholder title.');
  });
  R.forEach(function(r){ var seen={},p=r.objectid; while(p&&get(p)){ if(seen[p]){errs.push('Loop in the hierarchy at “'+esc(r.title)+'”.');break} seen[p]=1; p=get(p).parentid } });
  return {errs:errs,warns:warns};
}
function download(){
  var v=validate();
  if(v.errs.length){ msg('<b>Fix these before downloading:</b><ul><li>'+v.errs.slice(0,15).join('</li><li>')+'</li></ul>','err'); return }
  var blob=new Blob(['\uFEFF'+toCSV()],{type:'text/csv;charset=utf-8'}), a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=FILE; document.body.appendChild(a); a.click(); a.remove();
  msg((v.warns.length?'<b>Downloaded. Unfinished records are fine to publish, but these still need attention:</b><ul><li>'+v.warns.slice(0,15).join('</li><li>')+'</li></ul>':'<b>Downloaded.</b> ')+'Now copy <code>'+esc(FILE)+'</code> over <code>_data/'+esc(FILE)+'</code> in the repository, commit and push. The site updates in a few minutes.',v.warns.length?'warn':'ok');
}

/* ---------- wiring ---------- */
$('help-toggle').onclick=function(e){e.preventDefault();var h=$('help');h.style.display=h.style.display==='none'?'block':'none'};
$('b-wiz').onclick=function(){tab='form';wizard()};
$('b-child').onclick=function(){ var r=get(sel); if(!r){msg('Select a record first.','warn');return} var ch=CHILD[r.level_of_description]||[]; if(!ch.length){msg('Items are the lowest level.','warn');return} tab='form'; addChild(r,ch[0]) };
$('b-dl').onclick=download;
$('b-copy').onclick=function(){ var t=toCSV(); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){msg('CSV copied to the clipboard.')},function(){msg('Copy failed. Use Download CSV instead.','warn')}) };
$('b-open').onclick=function(){$('f-open').click()};
$('f-open').onchange=function(e){ var f=e.target.files[0]; if(!f) return; var fr=new FileReader(); fr.onload=function(){ var rows=parseCSV(fr.result); if(!rows.length||!('objectid' in rows[0])){msg('That file has no objectid column, so it was not loaded.','err');return} R=norm(rows); sel=R[0]?R[0].objectid:null; fixTemplates(); save(); msg('Loaded '+R.length+' records from '+esc(f.name)+'.'); render() }; fr.readAsText(f,'utf-8'); e.target.value='' };
$('b-reset').onclick=function(){ if(!dirty){msg('No draft to discard.','warn');return} try{localStorage.removeItem(KEY)}catch(e){} dirty=false; R=norm(Array.isArray(PUBLISHED)?PUBLISHED:[]); sel=R[0]?R[0].objectid:null; msg('Draft discarded. Showing the published records.'); render() };
$('t-form').onclick=function(){tab='form';render()}; $('t-grid').onclick=function(){tab='grid';render()};
$('view').addEventListener('click',function(e){
  var t=e.target.closest('[data-id]'); if(t){ sel=t.getAttribute('data-id'); pendingDel=false; render(); return }
  var rw=e.target.closest('[data-row]'); if(rw){ sel=rw.getAttribute('data-row'); tab='form'; render(); return }
  var id=e.target.id;
  if(id==='b-add'){ addChild(get(sel),$('addlv').value) }
  else if(id==='b-del'){ pendingDel=true; render() }
  else if(id==='b-delno'){ pendingDel=false; render() }
  else if(id==='b-delok'){ del() }
});
$('view').addEventListener('input',function(e){ var el=e.target;
  if(el.hasAttribute('data-k') && el.tagName!=='SELECT') onField(el);
  else if(el.hasAttribute('data-r')){ var r=R[+el.getAttribute('data-r')], k=el.getAttribute('data-c'); if(r){ if(k==='objectid'){ var old=r.objectid; r.objectid=el.value; R.forEach(function(x){ if(x!==r&&x.parentid===old) x.parentid=el.value }); if(sel===old) sel=el.value } else r[k]=el.value; save() } }
});
$('view').addEventListener('change',function(e){ var el=e.target;
  if(el.hasAttribute('data-k') && el.tagName==='SELECT') onField(el);
  else if(el.id==='oid'){ var n=renameId(sel,el.value); save(); render() }
  else if(el.hasAttribute('data-r')){ fixTemplates(); stat() }
});

load(); fixTemplates(); render();
})();
