let authorized=false;try{authorized=sessionStorage.getItem('141-test-access')==='2361'}catch{}
if(!authorized)location.replace('./?test=1');else import('./game-test-80.mjs').catch(e=>{console.error(e);window.bootFailed?.()});
