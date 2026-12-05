(() => {
  const URL_BASE='https://xyslyygvtcakjwjjzszl.supabase.co/functions/v1/clans';
  const KEY='sb_publishable_iK7sMkVAgYzLAxBNHR1apQ_6_-8eHVu';
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=v=>new Intl.NumberFormat('ru-RU').format(Number(v)||0);
  let busy=false;
  const style=document.createElement('style');
  style.textContent='nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}nav button{min-width:0;font-size:10px;padding-left:2px;padding-right:2px}nav button span{display:block;font-size:17px;margin-bottom:2px}#clans .clan-panel{background:linear-gradient(145deg,#1d382b,#14251d);border:1px solid #477456;border-radius:16px;padding:14px;margin:12px 0;box-shadow:0 6px 18px #0003}#clans .clan-muted{color:#c3d5c8;font-size:12px;line-height:1.45}#clans .clan-input{width:100%;box-sizing:border-box;background:#0d1d16;color:#fff;border:1px solid #52745b;border-radius:10px;padding:12px;margin:6px 0;font:inherit}#clans .clan-btn{border:1px solid #d5ad53;background:linear-gradient(145deg,#ffe39a,#dca83e);color:#30220b;border-radius:10px;padding:11px 13px;font-weight:900;font:inherit;cursor:pointer}#clans .secondary{background:#183326;color:#f6dfa0;border-color:#52745b}#clans .clan-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #ffffff16}#clans .clan-row-main{min-width:0;flex:1}#clans .clan-tag{color:#ffe08a;font-weight:900}#clans .clan-avatar{width:38px;height:38px;border-radius:50%;object-fit:cover;background:#31543e;display:grid;place-items:center;flex:0 0 38px}#clans .clan-status{font-size:12px;color:#ffe08a;min-height:18px;margin:8px 0}#clans .clan-event{font-size:12px;color:#d4e4d7;padding:7px 0;border-bottom:1px solid #ffffff12}#clans .clan-actions{display:flex;gap:6px;flex-wrap:wrap}#clans .clan-actions .clan-btn{font-size:11px;padding:7px 9px}#clans .clan-empty{text-align:center;padding:18px 8px;color:#d4e4d7}';
  document.head.appendChild(style);
  const winterNavStyle=document.createElement('link');winterNavStyle.rel='stylesheet';winterNavStyle.href='/winter-nav.css';document.head.appendChild(winterNavStyle);
  const main=document.querySelector('main.app'),nav=document.querySelector('body>nav');
  if(!main||!nav||$('clans'))return;
  const section=document.createElement('section');
  section.className='section';section.id='clans';
  section.innerHTML='<div class="winter-banner"><div class="winter-kicker">🐾 FNAT1K COIN · CLAN SYSTEM</div><div class="winter-title">Кланы FNAT1K</div><div class="winter-sub">Объединяй игроков, приглашай друзей и поднимайся в клановом рейтинге.</div><div class="winter-dates">👥 До 30 участников · Создание 1 000 000 ◈</div></div><div id="clanContent"><div class="clan-panel clan-empty">Загружаем кланы...</div></div><div class="clan-status" id="clanStatus"></div>';
  main.insertBefore(section,main.querySelector('#profile')||null);
  // The clans tab is already present in index.html; do not insert a duplicate.
  async function api(action,payload={}){
    const initData=window.Telegram?.WebApp?.initData||'';
    if(!initData)throw Error('Открой игру через Telegram, чтобы пользоваться кланами.');
    const r=await fetch(URL_BASE,{method:'POST',headers:{'Content-Type':'application/json','apikey':KEY,'Authorization':'Bearer '+KEY},body:JSON.stringify({action,payload,initData})});
    const d=await r.json().catch(()=>({}));
    if(!r.ok||!d.ok)throw Error(d.error||'Не удалось выполнить действие');
    return d;
  }
  function msg(t,bad=false){const e=$('clanStatus');if(e){e.textContent=t||'';e.style.color=bad?'#ffb2a8':'#ffe08a';}}
  function btn(label,action,secondary=false){return '<button class="clan-btn '+(secondary?'secondary':'')+'" data-clan-action="'+esc(action)+'">'+label+'</button>';}
  function home(){
    $('clanContent').innerHTML='<div class="clan-panel"><h3>Создать свой клан</h3><div class="clan-muted">Стоимость — 1 000 000 обычных монет. Ты станешь лидером. Максимум 30 участников.</div><input class="clan-input" id="clanName" maxlength="32" placeholder="Название (3–32 символа)"><input class="clan-input" id="clanTag" maxlength="8" placeholder="Тег: FNTK (3–8 символов)"><input class="clan-input" id="clanDescription" maxlength="160" placeholder="Описание (необязательно)">'+btn('Создать за 1 000 000 ◈','create')+'</div><div class="clan-panel"><h3>Вступить по приглашению</h3><div class="clan-muted">Попроси у лидера код приглашения.</div><input class="clan-input" id="clanInviteCode" maxlength="10" placeholder="Код приглашения">'+btn('Вступить в клан','join')+'</div><div class="clan-panel"><h3>Найти клан</h3><input class="clan-input" id="clanSearch" maxlength="32" placeholder="Название или тег">'+btn('Найти','search',true)+'<div id="clanSearchResults"></div></div><div class="clan-panel"><h3>Рейтинг кланов</h3>'+btn('🏆 Общий ТОП-100','top',true)+' '+btn('📅 За неделю','weekly',true)+'<div id="clanRanking" class="clan-muted">Выбери рейтинг.</div></div>';
  }
  function eventName(t){return ({clan_created:'Клан создан',invite_created:'Создано приглашение',member_joined:'Новый участник вступил',member_left:'Участник вышел',member_kicked:'Участник исключён',leadership_transferred:'Передано лидерство'}[t]||'Изменение клана');}
  function clan(d){
    const c=d.clan,isLeader=c.myRole==='leader';
    const members=(c.members||[]).map(m=>'<div class="clan-row">'+(m.photoUrl?'<img class="clan-avatar" src="'+esc(m.photoUrl)+'" alt="">':'<div class="clan-avatar">🐶</div>')+'<div class="clan-row-main"><b>'+esc(m.name)+(m.role==='leader'?' 👑':'')+'</b><small class="clan-muted">'+(m.role==='leader'?'Лидер':'Участник')+'</small></div>'+(isLeader&&m.role!=='leader'?'<div class="clan-actions">'+btn('Передать','transfer:'+m.telegramId,true)+btn('Исключить','kick:'+m.telegramId,true)+'</div>':'')+'</div>').join('');
    const events=(d.events||[]).map(e=>'<div class="clan-event">'+eventName(e.event_type)+' · '+new Date(e.created_at).toLocaleString('ru-RU')+'</div>').join('');
    $('clanContent').innerHTML='<div class="clan-panel"><div class="clan-tag">['+esc(c.tag)+']</div><h2>'+esc(c.name)+'</h2><div class="clan-muted">'+esc(c.description||'Без описания')+'</div><div class="clan-muted">👥 '+c.memberCount+'/30 · '+(isLeader?'👑 Ты лидер':'Ты участник')+'</div>'+(isLeader?'<div class="clan-actions">'+btn('Создать приглашение','invite')+'</div><div class="clan-muted" id="clanInviteResult">'+(c.inviteCode?'Активный код: <b>'+esc(c.inviteCode)+'</b>':'')+'</div>':'')+'</div><div class="clan-panel"><h3>Участники</h3>'+(members||'Пока никого нет')+'</div><div class="clan-panel"><h3>История клана</h3>'+(events||'<div class="clan-muted">Событий пока нет.</div>')+'</div><div class="clan-panel"><h3>Управление</h3><div class="clan-actions">'+(isLeader?btn('Обновить','refresh',true):btn('Покинуть клан','leave',true))+'</div></div><div class="clan-panel"><h3>Еженедельные соревнования</h3><div class="clan-muted">Рейтинг учитывает серверно проверенный прирост тапов. Предусмотрены оба типа наград: обычные монеты и очки AIRDROP.</div>'+btn('Рейтинг недели','weekly',true)+'<div id="clanRanking"></div></div>';
  }
  async function load(){try{const d=await api('my');if(d.clan)clan(d);else home();}catch(e){$('clanContent').innerHTML='<div class="clan-panel clan-empty">Не удалось загрузить кланы.</div>';msg(e.message,true);}}
  async function ranking(action){const el=$('clanRanking');if(!el)return;el.textContent='Загружаем...';try{const d=await api(action);const a=d.clans||[];el.innerHTML=a.length?a.map((c,i)=>'<div class="clan-row"><div class="clan-avatar">'+(i+1)+'</div><div class="clan-row-main"><b>'+esc(c.name)+' <span class="clan-tag">['+esc(c.tag)+']</span></b><small class="clan-muted">'+c.memberCount+'/30 · '+fmt(c.taps)+' тапов</small></div></div>').join(''):'<div class="clan-muted">Пока нет результатов.</div>';}catch(e){el.textContent=e.message;}}
  async function search(){const el=$('clanSearchResults');if(!el)return;el.textContent='Ищем...';try{const d=await api('search',{query:$('clanSearch')?.value||''});const a=d.clans||[];el.innerHTML=a.length?a.map(c=>'<div class="clan-row"><div class="clan-row-main"><b>'+esc(c.name)+' <span class="clan-tag">['+esc(c.tag)+']</span></b><small class="clan-muted">'+c.memberCount+'/30 · '+fmt(c.taps)+' тапов</small></div></div>').join(''):'<div class="clan-muted">Ничего не найдено.</div>';}catch(e){el.textContent=e.message;}}
  async function run(a){
    if(busy)return;busy=true;msg('Выполняем...');
    try{
      if(a==='create'){await api('create',{name:$('clanName')?.value||'',tag:$('clanTag')?.value||'',description:$('clanDescription')?.value||''});const initData=window.Telegram?.WebApp?.initData||'';const cloud=await fetch('https://xyslyygvtcakjwjjzszl.supabase.co/functions/v1/player-save',{method:'POST',headers:{'Content-Type':'application/json','apikey':KEY,'Authorization':'Bearer '+KEY},body:JSON.stringify({action:'load',initData})});const saved=await cloud.json().catch(()=>({}));if(saved.save&&typeof saved.save==='object'){const local=JSON.parse(localStorage.getItem('fnat1k_demo_v1')||'{}');local.coins=saved.save.coins;localStorage.setItem('fnat1k_demo_v1',JSON.stringify(local));}msg('Клан создан! Баланс синхронизирован.');window.location.reload();return;}
      else if(a==='join'){await api('join',{code:$('clanInviteCode')?.value||''});msg('Ты вступил в клан!');await load();}
      else if(a==='search')await search();
      else if(a==='top')await ranking('top');
      else if(a==='weekly')await ranking('weekly_top');
      else if(a==='invite'){const d=await api('invite');const el=$('clanInviteResult');if(el)el.innerHTML='Код: <b>'+esc(d.inviteCode)+'</b> · действует 7 дней';try{await navigator.clipboard.writeText(d.inviteCode);msg('Код приглашения скопирован!');}catch{msg('Код приглашения: '+d.inviteCode);}}
      else if(a==='leave'){if(!confirm('Точно покинуть клан?'))return;await api('leave');msg('Ты вышел из клана.');await load();}
      else if(a==='refresh')await load();
      else if(a.startsWith('kick:')){if(!confirm('Исключить участника?'))return;await api('kick',{targetTelegramId:a.split(':')[1]});msg('Участник исключён.');await load();}
      else if(a.startsWith('transfer:')){if(!confirm('Передать этому игроку лидерство?'))return;await api('transfer',{targetTelegramId:a.split(':')[1]});msg('Лидерство передано.');await load();}
    }catch(e){msg(e.message,true);}finally{busy=false;}
  }
  nav.addEventListener('click',e=>{if(e.target.closest('[data-tab="clans"]')){msg('');load();}});
  section.addEventListener('click',e=>{const b=e.target.closest('[data-clan-action]');if(b)run(b.dataset.clanAction);});
  section.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='clanSearch')search();});
})();