import {createHash} from 'node:crypto';
export function identify(key){
 return typeof key==='string'&&/^[a-f0-9]{64}$/.test(key)?createHash('sha256').update(key).digest('hex'):null;
}
// The public label is a stable decimal alias, not a credential and not user input.
export function playerName(id){
 return typeof id==='string'&&/^[a-f0-9]{64}$/.test(id)
  ?'Игрок '+String(BigInt('0x'+id.slice(0,16))%10000000000n).padStart(10,'0')
  :null;
}
