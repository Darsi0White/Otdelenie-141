const panel=document.getElementById('panel');
function install(){
 if(!panel?.querySelector('#start')||panel.querySelector('#test-entry'))return;
 const b=document.createElement('button');b.id='test-entry';b.className='btn';b.textContent='ТЕСТОВАЯ ВЕРСИЯ';b.type='button';
 (panel.querySelector('#rules')||panel.querySelector('#start')).after(b);
 b.onclick=()=>{
  const dialog=document.createElement('dialog');dialog.style.cssText='background:#181310;color:#e8d1b3;border:1px solid #9a7755;border-radius:8px;padding:24px;width:min(360px,90vw);font:16px system-ui;box-shadow:0 12px 70px #000';
  dialog.innerHTML='<form style="display:grid;gap:14px"><strong>Закрытый тест</strong><label for="test-code">Код доступа</label><input id="test-code" type="password" inputmode="numeric" autocomplete="off" maxlength="4" style="padding:12px;background:#100d0b;color:inherit;border:1px solid #84664a;border-radius:4px;font:inherit" required><small id="test-error" aria-live="polite"></small><button class="btn" type="submit">Войти</button><button class="btn" type="button" id="test-cancel">Отмена</button></form>';
  document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.querySelector('#test-cancel').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=e=>{e.preventDefault();if(dialog.querySelector('input').value!=='2361'){dialog.querySelector('#test-error').textContent='Неверный код';return}try{sessionStorage.setItem('141-test-access','2361');location.href='./test-80.html'}catch{dialog.querySelector('#test-error').textContent='Разрешите хранение данных в браузере.'}};
  dialog.showModal();
 };
 if(new URLSearchParams(location.search).has('test'))b.click();
}
if(panel){new MutationObserver(install).observe(panel,{childList:true,subtree:true});install()}
