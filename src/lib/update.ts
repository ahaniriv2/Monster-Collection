/** Activate only after the user explicitly requests the available update.
 * Native controllerchange also covers an update in the first page session;
 * Workbox's isUpdate heuristic can classify that event as external.
 */
export async function activateUpdate():Promise<void> {
 const registration=await navigator.serviceWorker.getRegistration();
 const waiting=registration?.waiting;
 if(!waiting){location.reload();return;}
 await new Promise<void>((resolve,reject)=>{
  const changed=()=>{clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',changed);resolve();location.reload();};
  const timer=setTimeout(()=>{navigator.serviceWorker.removeEventListener('controllerchange',changed);reject(new Error('Обновление ещё не активировано. Закройте другие вкладки приложения и повторите.'));},15000);
  navigator.serviceWorker.addEventListener('controllerchange',changed,{once:true});
  waiting.postMessage({type:'SKIP_WAITING'});
 });
}
