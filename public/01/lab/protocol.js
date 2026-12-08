/* Interactive Schnorr identification, educational implementation.
 * Fixed RFC 3526 group 15, prime-order subgroup q=(p-1)/2, g=2.
 * Not a password system or an audited/constant-time crypto library.
 */
(function (root) {
 'use strict';
 const HEX='ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece45b3dc2007cb8a163bf0598da48361c55d39a69163fa8fd24cf5f83655d23dca3ad961c62f356208552bb9ed529077096966d670c354e4abc9804f1746c08ca18217c32905e462e36ce3be39e772c180e86039b2783a2ec07a28fb5c55df06f4c52c9de2bcbf6955817183995497cea956ae515d2261898fa051015728e5a8aaac42dad33170d04507a33a85521abdf1cba64ecfb850458dbef0a8aea71575d060c7db3970f85a6e1e4c7abf5ae8cdb0933d71e8c94e04a25619dcee3d2261ad2ee6bf12ffa06d98a0864d87602733ec86a64521f2b18177b200cbbe117577a615d6c770988c0bad946e208e24fa074e5ab3143db5bfce0fd108e4b82d120a93ad2caffffffffffffffff';
 const P=BigInt('0x'+HEX), Q=(P-1n)/2n, G=2n, WIDTH=HEX.length;
 const GROUP='rfc3526-modp15-q';
 function pow(base,exponent){let result=1n;base%=P;while(exponent>0n){if(exponent&1n)result=result*base%P;base=base*base%P;exponent>>=1n}return result}
 function encode(n){return n.toString(16).padStart(WIDTH,'0')}
 function scalar(value){if(typeof value!=='string'||value.length!==WIDTH||!/^[0-9a-f]+$/.test(value))throw Error('Некорректная запись числа');const n=BigInt('0x'+value);if(n>=Q)throw Error('Число вне диапазона');return n}
 function element(value){if(typeof value!=='string'||value.length!==WIDTH||!/^[0-9a-f]+$/.test(value))throw Error('Некорректная запись элемента');const n=BigInt('0x'+value);if(n<=1n||n>=P-1n||pow(n,Q)!==1n)throw Error('Элемент вне рабочей группы');return n}
 function randomScalar(){const bytes=new Uint8Array(WIDTH/2);for(;;){root.crypto.getRandomValues(bytes);const n=BigInt('0x'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''));if(n>0n&&n<Q)return n}}
 function id(){const b=new Uint8Array(16);root.crypto.getRandomValues(b);return Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')}
 function computeResponse(r,c,x){
  return (r+c*x)%Q;
 }
 const fields={public:['v','type','group','y'],commitment:['v','type','round','t'],challenge:['v','type','round','c'],response:['v','type','round','z']};
 function shape(packet,type){if(!packet||typeof packet!=='object'||Array.isArray(packet)||packet.v!==1||packet.type!==type||!fields[type])throw Error('Неожиданное сообщение');const keys=Object.keys(packet).sort();if(keys.join('|')!==[...fields[type]].sort().join('|'))throw Error('Лишние или отсутствующие поля');if(type==='public'){if(packet.group!==GROUP)throw Error('Неизвестная группа')}else if(!/^[a-f0-9]{32}$/.test(packet.round))throw Error('Некорректный номер раунда');return packet}
 function makeProver(secret=randomScalar()){
  if(typeof secret!=='bigint'||secret<=0n||secret>=Q)throw Error('Нужен секрет из диапазона 1…q−1');
  const y=pow(G,secret);let round=null,r=null,c=null,phase='ready';
  return {
   publicMessage:()=>({v:1,type:'public',group:GROUP,y:encode(y)}),
   reveal:()=>encode(secret),
   commit(){if(phase!=='ready'&&phase!=='responded')throw Error('Предыдущий раунд ещё открыт');round=id();r=randomScalar();c=null;phase='committed';return {v:1,type:'commitment',round,t:encode(pow(G,r))}},
   acceptChallenge(packet){shape(packet,'challenge');if(phase!=='committed'||packet.round!==round)throw Error('Вопрос не относится к открытому раунду');const value=scalar(packet.c);if(value===0n)throw Error('Нужен ненулевой случайный вопрос');c=value;phase='challenged'},
   respond(corrupt=false){if(phase!=='challenged')throw Error('Сначала нужен вопрос проверяющего');let z=computeResponse(r,c,secret);r=null;c=null;phase='responded';if(corrupt)z=(z+1n)%Q;return {v:1,type:'response',round,z:encode(z)}},
   phase:()=>phase,
  };
 }
 function makeVerifier(){
  let y=null,t=null,c=null,z=null,round=null,phase='unregistered';
  return {
   enroll(packet){shape(packet,'public');if(phase!=='unregistered')throw Error('Открытое значение уже закреплено');y=element(packet.y);phase='ready'},
   acceptCommitment(packet){shape(packet,'commitment');if(phase!=='ready'&&phase!=='verified')throw Error('Предыдущий раунд ещё открыт');t=element(packet.t);round=packet.round;c=null;z=null;phase='committed'},
   challenge(){if(phase!=='committed')throw Error('Сначала нужно обязательство');c=randomScalar();phase='challenged';return {v:1,type:'challenge',round,c:encode(c)}},
   acceptResponse(packet){shape(packet,'response');if(phase!=='challenged'||packet.round!==round)throw Error('Ответ не относится к открытому вопросу');z=scalar(packet.z);phase='answered'},
   verify(){if(phase!=='answered')throw Error('Нет полного ответа');const left=pow(G,z),right=t*pow(y,c)%P;phase='verified';return {accepted:left===right,left:encode(left),right:encode(right)}},
   phase:()=>phase,
  };
 }
 function verifyTranscript(messages){try{if(!Array.isArray(messages)||messages.length!==4)return false;const [pub,t,c,z]=messages;shape(pub,'public');shape(t,'commitment');shape(c,'challenge');shape(z,'response');if(t.round!==c.round||t.round!==z.round)return false;const y=element(pub.y),commit=element(t.t),challenge=scalar(c.c),response=scalar(z.z);if(challenge===0n)return false;return pow(G,response)===commit*pow(y,challenge)%P}catch{return false}}
 const api={P,Q,G,WIDTH,GROUP,pow,encode,scalar,element,randomScalar,id,shape,computeResponse,makeProver,makeVerifier,verifyTranscript};
 root.SchnorrLab=Object.freeze(api);if(typeof module!=='undefined')module.exports=api;
})(globalThis);
