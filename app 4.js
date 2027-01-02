const legacyRoutes={"home": "index.html", "pictures": "pictures.html", "memories": "memories.html", "bucket": "bucket-list.html", "letters": "love-letters.html", "dreams": "dreams.html", "restaurants": "restaurants.html", "activities": "activities.html", "trips": "trips.html", "kids": "our-kids.html", "family": "family.html", "angry": "angry.html"}; if(document.body.dataset.currentPage==='home'&&location.hash.startsWith('#/')){const target=legacyRoutes[location.hash.slice(2)];if(target)location.replace(target);}
const $=id=>document.getElementById(id);const status=m=>$('status').textContent=m;let db,user=null,member=null,posts=[],editing=null;
function tick(){const now=new Date(),start=new Date('2026-07-09T00:00:00Z');const days=Math.max(0,Math.floor((now-start)/86400000));if($('counter'))$('counter').textContent=days.toLocaleString()+' days of choosing each other ♡'}tick();setInterval(tick,60000);$('date').value=new Date().toISOString().slice(0,10);
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}function btn(text,fn){const b=el('button',text);b.type='button';b.onclick=fn;return b}function postPhotos(p){return Array.isArray(p.photo_paths)?p.photo_paths.filter(Boolean):(p.photo_path?[p.photo_path]:[])}
function photo(path, post=null) {
  const img = el('img');
  const rawPath = String(path || '');
  const storagePath = rawPath.startsWith('public/')
    ? rawPath.slice(7)
    : rawPath;

  img.alt = 'Shared relationship memory';
  img.loading = 'lazy';
  img.tabIndex = 0;

  if (member) {
    db.storage.from('memories').createSignedUrl(storagePath, 3600).then(({data,error}) => {
      if (!error && data?.signedUrl) img.src = data.signedUrl;
      else img.alt = 'Photo unavailable';
    });
  } else if (post?.is_public && post?.id) {
    const endpoint = `${window.UNIVERSE_CONFIG.url}/functions/v1/public-photo?post_id=${encodeURIComponent(post.id)}&path=${encodeURIComponent(storagePath)}`;
    fetch(endpoint, {headers:{apikey:window.UNIVERSE_CONFIG.key}}).then(async response => {
      if (!response.ok) throw new Error('Photo unavailable');
      img.src = URL.createObjectURL(await response.blob());
    }).catch(() => { img.alt = 'Photo unavailable'; });
  } else img.alt = 'Sign in to view this private photo';

  const open = () => {
    if (!img.getAttribute('src')) return;
    $('viewer-image').src = img.src;
    $('viewer').showModal();
  };

  img.onclick = open;
  img.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  };

  return img;
}
function photoGallery(paths,post=null){const g=el('div',null,'photo-gallery');for(const path of paths)g.append(photo(path,post));return g}
function render(){for(const k of ['memory','letter','dream','future','picture','restaurant','activity','trip','kids','family','angry','wedding','preparation','due-date']){if(!$(k+'-list'))continue;$(k+'-list').replaceChildren();const rows=posts.filter(p=>k==='picture'?postPhotos(p).length>0:p.kind===k);if(!rows.length)$(k+'-list').append(el('p','Our next beautiful moment belongs here.'));for(const p of rows){const a=el('article',null,'entry');const paths=postPhotos(p);if(paths.length)a.append(photoGallery(paths,p));a.append(el('h3',p.title,p.done?'done':''),el('p',p.message),el('p',p.event_date+' · '+(p.author_name||'Our Universe'),'meta'));if(member){const actions=el('div',null,'actions');actions.append(btn('Edit',()=>edit(p)),btn('Delete',()=>remove(p)),btn(p.is_public?'Make private':'Make public',()=>setPostVisibility(p,!p.is_public)));a.append(el('p',p.is_public?'Public memory':'Private memory','meta'));if(['dream','activity','trip','future','angry'].includes(p.kind))actions.append(btn(p.done?'Reopen':p.kind==='angry'?'Mark resolved':'Mark complete',async()=>{const {error}=await db.from('posts').update({done:!p.done}).eq('id',p.id);if(error)status(error.message);else await load()}));a.append(actions)}$(k+'-list').append(a)}}for(const k of ['pumpkin','princess']){if(!$(k))continue;const p=posts.find(p=>p.kind===k&&postPhotos(p).length);$(k).replaceChildren(p?photoGallery(postPhotos(p)):document.createTextNode('♡'));if(p&&member)$(k).append(btn('Edit portrait',()=>edit(p)))}}
async function load(){if(!db)return;const active=user?.id||null;const {data,error}=await db.from('posts').select('*').order('event_date',{ascending:false}).order('created_at',{ascending:false});if(error){posts=[];render();return status(error.message)}if((user?.id||null)!==active)return;posts=(data||[]).filter(p=>member||!['kids','family','angry'].includes(p.kind));render();if(member)await loadChildren()}
function applyAccountTheme(){const nickname=String(member?.nickname||'').trim().toLowerCase();document.body.dataset.accountTheme=nickname==='pumpkin'?'pumpkin':nickname==='princess'?'princess':'guest'}
async function session(s){
  user=s?.user||null;
  member=null;
  applyAccountTheme();
  posts=[];
  render();
  clearChildren();

  if($('viewer').open)$('viewer').close();

  if(user){
    const {data,error}=await db.from('members')
      .select('nickname')
      .eq('id',user.id)
      .maybeSingle();

    member=data;

    if(error)status(error.message);
    else if(!member)status('This account is not an approved contributor.');
  }

  applyAccountTheme();
  $('compose').hidden=true;
const migrationControls = $('photo-migration-controls');
  if(migrationControls){
    migrationControls.hidden = !member;
  }
  document.querySelectorAll('.add').forEach(b=>b.hidden=!member);
  document.querySelectorAll('.nav-kids,.nav-family,.nav-angry')
    .forEach(a=>a.hidden=!member);

  const privatePage=['kids','family','angry']
    .includes(document.body.dataset.currentPage);

  if(privatePage&&!member){
    document.querySelector('main')?.replaceChildren(
      el('section','This page is private to Pumpkin and Princess. Please sign in to continue.','paper')
    );
    $('login').hidden=false;
    $('logout').hidden=true;
    $('identity').textContent='';
    return;
  }

  $('login').hidden=!!user;
  $('logout').hidden=!user;
  $('identity').textContent=member?'Writing as '+member.nickname:'';

  reset();
  await load();
  await refreshCover();
}

async function setPostVisibility(post,makePublic){if(!member)return;const {error}=await db.from('posts').update({is_public:!!makePublic}).eq('id',post.id);if(error){status(error.message);return;}status(makePublic?'This memory is now public.':'This memory is now private.');await load()}
function formLabels(){const angry=$('kind').value==='angry';$('message-label').textContent=angry?'What happened, how do you feel, and what would help?':'Message';$('feelings-help').hidden=!angry;}function showEditingPhotos(){let box=$('existing-photos');if(!box){box=el('div');box.id='existing-photos';$('photo').parentElement.after(box)}box.replaceChildren();if(!editing)return;const paths=postPhotos(editing);if(!paths.length)return;box.append(el('p','Photos already in this moment — untick any you want to remove.'));for(const path of paths){const label=el('label',null,'existing-photo');const check=el('input');check.type='checkbox';check.checked=true;check.value=path;check.className='keep-photo';const thumb=photo(path);thumb.className='edit-thumb';label.append(check,thumb,el('span','Keep this photo'));box.append(label)}}function reset(){editing=null;$('post').reset();$('date').value=new Date().toISOString().slice(0,10);$('cancel').hidden=true;$('existing-photos')?.replaceChildren();formLabels()}function edit(p){editing=p;$('kind').value=p.kind;formLabels();$('title').value=p.title;$('message').value=p.message;$('date').value=p.event_date;$('cancel').hidden=false;$('photo').value='';showEditingPhotos();$('compose').hidden=false;$('compose').scrollIntoView()}
async function remove(p){if(!confirm('Delete this moment permanently?'))return;const {error}=await db.from('posts').delete().eq('id',p.id);if(error)return status(error.message);status('Moment deleted.');await load()}
$('cancel').onclick=()=>{reset();$('compose').hidden=true};
// Add a password-recovery link inside the existing sign-in dialog.
if($('signin')&&!$('forgot-password-link')){const link=el('a','Forgot Password?');link.id='forgot-password-link';link.href='forgot-password.html';link.style.display='block';link.style.marginTop='12px';link.style.textAlign='center';$('signin').append(link)}
$('login').onclick=()=>$('auth').showModal();$('close').onclick=()=>$('auth').close();$('logout').onclick=async()=>{if(db){await db.auth.signOut();await session(null)}};
$('post').onsubmit=async e=>{
  e.preventDefault();
  if(!member)return;

  const b=e.submitter;
  b.disabled=true;
  const uploaded=[];
  let saved=false;

  try{
    const files=Array.from($('photo').files||[]);
    const kind=$('kind').value;
    const old=editing;

    const ownerId=old?.author_id||user.id;

    const existing=old
      ?Array.from(document.querySelectorAll('.keep-photo:checked'))
        .map(x=>x.value.replace(/^public\//,''))
      :[];

    if(['pumpkin','princess','picture'].includes(kind)&&!files.length&&!existing.length){
      throw Error('Add at least one photo.');
    }

    for(const f of files){
      if(!f.type.startsWith('image/')){
        throw Error('Please choose an image file.');
      }
    }

    for(const f of files){
      const ext=(f.name.split('.').pop()||'img')
        .toLowerCase().replace(/[^a-z0-9]/g,'')||'img';

      const path=ownerId+'/'+crypto.randomUUID()+'.'+ext;

      const {error}=await db.storage.from('memories').upload(
        path,
        f,
        {contentType:f.type||'application/octet-stream',cacheControl:'0'}
      );

      if(error)throw error;
      uploaded.push(path);
    }

    const paths=[...existing,...uploaded];

    const row={
      kind,
      title:$('title').value.trim(),
      message:$('message').value,
      event_date:$('date').value,
      photo_path:paths[0]||null,
      photo_paths:paths,
      is_public:old?.is_public===true
    };

    const result=old
      ?await db.from('posts').update(row).eq('id',old.id).select('id').maybeSingle()
      :await db.from('posts').insert({
          ...row,
          author_id:user.id,
          author_name:member.nickname
        });

    if(result.error)throw result.error;

    if(old&&!result.data){
      throw Error('The post was not updated. Check shared-edit permissions.');
    }

    saved=true;
    status('Your moment is saved ♡');
    reset();
    $('compose').hidden=true;
    await load();

  }catch(err){
    if(!saved&&uploaded.length){
      await db.storage.from('memories').remove(uploaded);
    }
    status(err.message);

  }finally{
    b.disabled=false;
  }
};
$('post').onsubmit=async e=>{e.preventDefault();if(!member)return;const b=e.submitter;b.disabled=true;const uploaded=[];let saved=false;try{const files=Array.from($('photo').files||[]),kind=$('kind').value;const existing=editing?Array.from(document.querySelectorAll('.keep-photo:checked')).map(x=>x.value):[];if(['pumpkin','princess','picture'].includes(kind)&&!files.length&&!existing.length)throw Error('Add at least one photo.');for(const f of files){if(!f.type.startsWith('image/'))throw Error('Please choose an image file. The storage plan limit still applies.');}for(const f of files){const ext=(f.name.split('.').pop()||'img').toLowerCase().replace(/[^a-z0-9]/g,'')||'img';const path=user.id+'/'+crypto.randomUUID()+'.'+((f.name.split('.').pop()||'img').toLowerCase().replace(/[^a-z0-9]/g,'')||'img');const {error}=await db.storage.from('memories').upload(path,f,{contentType:f.type||'application/octet-stream',cacheControl:'0'});if(error)throw error;uploaded.push(path)}const paths=[...existing,...uploaded];const old=editing;const row={kind,title:$('title').value.trim(),message:$('message').value,event_date:$('date').value,photo_path:paths[0]||null,photo_paths:paths,is_public:old?.is_public===true};const result=old?await db.from('posts').update(row).eq('id',old.id).select('id').maybeSingle():await db.from('posts').insert({...row,author_id:user.id,author_name:member.nickname});if(result.error)throw result.error;if(old&&!result.data)throw Error('The post was not updated. Check the shared-edit permissions in the SQL repair file.');saved=true;status('Your moment is saved ♡');reset();$('compose').hidden=true;await load()}catch(err){if(!saved&&uploaded.length)await db.storage.from('memories').remove(uploaded);status(err.message)}finally{b.disabled=false}};
(async()=>{try{const c=window.UNIVERSE_CONFIG;if(!c.url.startsWith('https://')||c.key.startsWith('YOUR_')){status('Preview mode — connect Supabase to start sharing memories.');render();return}db=supabase.createClient(c.url,c.key);const {data,error}=await db.auth.getSession();if(error)throw error;await session(data.session);db.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT'||event==='SIGNED_IN')setTimeout(()=>session(s),0)});setInterval(load,30000)}catch(err){status(err.message)}})();

document.querySelectorAll('.add').forEach(b=>b.onclick=()=>{reset();$('kind').value=b.dataset.kind;formLabels();$('compose').hidden=false;$('compose').scrollIntoView()});$('kind').onchange=formLabels;$('viewer-close').onclick=()=>$('viewer').close();$('viewer').addEventListener('close',()=>{$('viewer-image').removeAttribute('src')});

let children=[],childMoments=[],selectedChild=null,childBusy=false;
function clearChildren(){children=[];childMoments=[];selectedChild=null;$('child-profiles')?.replaceChildren();document.getElementById('child-editor')?.remove()}
async function loadChildren(){if(!member||!$('child-profiles'))return;const uid=user.id;const a=await db.from('children').select('*').order('created_at');if(a.error){status(a.error.message);return}const b=await db.from('child_moments').select('*').order('event_date',{ascending:false});if(b.error){status(b.error.message);return}if(!member||user.id!==uid)return;children=a.data;childMoments=b.data;renderChildren()}
function age(d){if(!d)return 'Our little miracle';const birth=new Date(d+'T00:00:00'),now=new Date();let y=now.getFullYear()-birth.getFullYear();if(now.getMonth()<birth.getMonth()||(now.getMonth()===birth.getMonth()&&now.getDate()<birth.getDate()))y--;return y<0?'Expected '+d:y===0?'Under 1 year old':y+' years old'}
function renderChildren(){const root=$('child-profiles');root.replaceChildren();if(!member)return;const c=children.find(x=>x.id===selectedChild);if(!c){selectedChild=null;root.append(btn('+ Add a child',()=>childEditor(null,null)));const grid=el('div',null,'child-grid');for(const x of children){const card=el('article',null,'entry child-card');if(x.photo_path)card.append(photo(x.photo_path));else card.append(el('div','♡','child-placeholder'));card.append(el('h3',x.name),el('p',age(x.birthday)),btn('Open profile',()=>{selectedChild=x.id;renderChildren();root.scrollIntoView()}));grid.append(card)}root.append(grid);return}root.append(btn('← All children',()=>{selectedChild=null;renderChildren()}));const head=el('article',null,'entry child-card');if(c.photo_path)head.append(photo(c.photo_path));head.append(el('h3',c.name),el('p',age(c.birthday)),btn('Edit profile',()=>childEditor(c,null)),btn('Delete profile',()=>deleteChildRecord('children',c)));root.append(head,btn('+ Add a memory or photo',()=>childEditor(null,c.id)));for(const category of ['Photo','Milestone','Birthday','Letter','Memory']){root.append(el('h3',category+'s'));const grid=el('div',null,'entries');for(const m of childMoments.filter(x=>x.child_id===c.id&&x.category===category)){const card=el('article',null,'entry');if(m.photo_path)card.append(photo(m.photo_path));card.append(el('h3',m.title),el('p',m.message),el('p',m.event_date,'meta'),btn('Edit',()=>childEditor(m,c.id)),btn('Delete',()=>deleteChildRecord('child_moments',m)));grid.append(card)}root.append(grid)}}
async function deleteChildRecord(table,row){if(childBusy||!member||!confirm(table==='children'?'Delete this child profile and all its moments permanently?':'Delete this moment permanently?'))return;childBusy=true;try{const {error}=await db.from(table).delete().eq('id',row.id);if(error)throw error;if(table==='children')selectedChild=null;await loadChildren();status('Deleted. Stored photo files may require manual cleanup.')}catch(e){status(e.message)}finally{childBusy=false}}
function childEditor(old,childId){if(!member||childBusy)return;document.getElementById('child-editor')?.remove();const dialog=el('dialog');dialog.id='child-editor';const form=el('form');dialog.append(form);form.append(el('h2',childId?'A little moment':old?'Edit child profile':'Add a child'));function field(label,type,value,required=false){const l=el('label',label),i=el(type==='textarea'?'textarea':'input');if(type!=='textarea')i.type=type;if(type!=='file')i.value=value||'';i.required=required;l.append(i);form.append(l);return i}const name=field(childId?'Title':'Child’s name','text',old?.title||old?.name,true);name.maxLength=120;const date=field(childId?'Date':'Date of birth','date',childId?(old?.event_date||new Date().toISOString().slice(0,10)):old?.birthday,!!childId);let category,message;if(childId){const l=el('label','Category');category=el('select');for(const k of ['Photo','Milestone','Birthday','Letter','Memory']){const o=el('option',k);o.value=k;category.append(o)}category.value=old?.category||'Memory';l.append(category);form.append(l);message=field('Message','textarea',old?.message)}const file=field('Photo (optional)','file');file.accept='image/*';const save=el('button','Save ♡');save.type='submit';const feedback=el('p');form.append(save,btn('Cancel',()=>dialog.close()),feedback);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove());dialog.showModal();form.onsubmit=async e=>{e.preventDefault();if(!member||childBusy)return;childBusy=true;save.disabled=true;let path=null,saved=false;try{const f=file.files[0];if(f){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.type];if(!f.type.startsWith('image/'))throw Error('Choose an image file. The storage plan limit still applies.');path=user.id+'/'+crypto.randomUUID()+'.'+((f.name.split('.').pop()||'img').toLowerCase().replace(/[^a-z0-9]/g,'')||'img');const r=await db.storage.from('memories').upload(path,f);if(r.error){path=null;throw r.error}}const row=childId?{child_id:childId,title:name.value.trim(),category:category.value,message:message.value,event_date:date.value}:{name:name.value.trim(),birthday:date.value||null};row.photo_path=path||old?.photo_path||null;const table=childId?'child_moments':'children';const r=old?await db.from(table).update(row).eq('id',old.id):await db.from(table).insert(row);if(r.error)throw r.error;saved=true;dialog.close();await loadChildren()}catch(e){if(path&&!saved)await db.storage.from('memories').remove([path]);feedback.textContent=e.message}finally{childBusy=false;save.disabled=false}}}


const PRIVATE_KINDS=new Set(['kids','family','angry']);
let photoMigrationRunning = false;
let photoMigrationDone = false;
let photoMigrationAfter = '';

async function migrateExistingPublicPhotos(){
  if(!member || !user || photoMigrationRunning || photoMigrationDone) return;

  photoMigrationRunning = true;
  const button = $('storage-migrate');
  if(button) button.disabled = true;

  let totalCopied = 0;
  let totalSkipped = 0;

  try {
    status('Starting photo migration…');

    // Each function call copies up to five files. Continue in safe batches.
    for(let i = 0; i < 20; i++){
      const { data: { session }, error: sessionError } = await db.auth.getSession();
      if(sessionError) throw sessionError;
      if(!session?.access_token) throw new Error('Your sign-in session has expired. Please sign in again.');

      const response = await fetch(
        `${window.UNIVERSE_CONFIG.url}/functions/v1/migrate-memories-`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': window.UNIVERSE_CONFIG.key,
            'Authorization': `Bearer ${session.access_token}`
          },
          body: JSON.stringify({ after: photoMigrationAfter })
        }
      );

      const result = await response.json().catch(() => ({}));
      if(!response.ok){
        throw new Error(result.error || `Migration failed: HTTP ${response.status}`);
      }

      if(!result || typeof result !== 'object') {
        throw new Error('The migration returned an unexpected response.');
      }

      totalCopied += Number(result.copied || 0);
      totalSkipped += Number(result.alreadyPresent || 0);

      if(result.errors?.length) throw new Error(result.errors.join('; '));

      if(result.finished){
        photoMigrationDone = true;
        status(
          `Photo migration complete. Copied: ${totalCopied}. Already present: ${totalSkipped}. Original photos preserved.`
        );
        if(button) button.hidden = true;
        return;
      }

      if(!result.nextAfter || result.nextAfter === photoMigrationAfter){
        throw new Error('Migration stopped without a valid continuation cursor. No original photos were deleted.');
      }

      photoMigrationAfter = result.nextAfter;
      status(
        `Migration in progress. This run copied ${totalCopied} photos and found ${totalSkipped} already present. Tap the button again to continue if more batches remain.`
      );
    }

    status(
      `This migration run copied ${totalCopied} photos and found ${totalSkipped} already present. More batches may remain. Tap “Continue photo migration” to carry on.`
    );
  } catch(error) {
    status('Photo migration needs attention: ' + (error?.message || String(error)));
  } finally {
    photoMigrationRunning = false;
    if(button){
      button.disabled = false;
      button.textContent = photoMigrationAfter
        ? 'Continue photo migration'
        : 'Start photo migration';
    }
  }
}

if($('storage-migrate')){
  $('storage-migrate').addEventListener('click', migrateExistingPublicPhotos);
}

// Shared cover: public display; editing remains contributor-only.
const coverPath='homepage/cover';let coverBusy=false,coverEpoch=0,coverUrl=null;
function showCover(blob){const frame=$('cover-image');if(coverUrl)URL.revokeObjectURL(coverUrl);coverUrl=null;frame.textContent='♡';if(!blob)return;coverUrl=URL.createObjectURL(blob);const img=el('img');img.alt='Our favourite moment';img.src=coverUrl;img.tabIndex=0;const open=()=>{$('viewer-image').src=img.src;if(!$('viewer').open)$('viewer').showModal()};img.onclick=open;img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};img.onerror=()=>{$('cover-status').textContent='This picture cannot be displayed. Try a JPEG or PNG.'};frame.replaceChildren(img)}
async function refreshCover(force=false){if(!$('cover-image'))return;$('cover-controls').hidden=!member;if(coverBusy&&!force)return;const epoch=++coverEpoch;try{const response=await fetch(`${window.UNIVERSE_CONFIG.url}/functions/v1/public-cover?v=${epoch}`,{headers:{apikey:window.UNIVERSE_CONFIG.key}});if(!response.ok)throw new Error('Cover image unavailable');const payload=await response.json();const imageResponse=await fetch(payload.signedUrl);if(!imageResponse.ok)throw new Error('Cover image unavailable');if(epoch!==coverEpoch)return;showCover(await imageResponse.blob());return}catch(e){if(epoch===coverEpoch)$('cover-status').textContent='Could not load cover: '+e.message}}
async function changeCover(remove=false){if(!member||coverBusy)return;if(remove&&!confirm('Delete our shared cover picture?'))return;const f=$('cover-file').files[0];if(!remove&&(!f||!f.type.startsWith('image/'))){$('cover-status').textContent='Choose an image file. The storage plan limit still applies.';return}coverBusy=true;++coverEpoch;$('cover-save').disabled=$('cover-delete').disabled=true;$('cover-status').textContent=remove?'Deleting…':'Uploading…';try{const bucket=db.storage.from('memories');const r=remove?await bucket.remove([coverPath]):await bucket.upload(coverPath,f,{upsert:true,contentType:f.type,cacheControl:'0'});if(r.error)throw r.error;if(!member)return;showCover(remove?null:f);$('cover-file').value='';$('cover-status').textContent=remove?'Cover removed.':'Our picture is saved ♡'}catch(e){$('cover-status').textContent=e.message}finally{coverBusy=false;$('cover-save').disabled=$('cover-delete').disabled=false}}
if($('cover-save')){$('cover-save').onclick=()=>{const input=$('cover-file');if(!input.files||!input.files.length){input.click();return}changeCover()};$('cover-file').onchange=()=>{if($('cover-file').files&&$('cover-file').files.length)changeCover()};$('cover-delete').onclick=()=>changeCover(true);setInterval(refreshCover,30000)}
