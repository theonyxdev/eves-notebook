(function(){
 'use strict';const A=SchnorrLab,$=id=>document.getElementById(id);
 const role=document.body.dataset.role||location.hash.slice(1);let port=null,connected=false;
 const prover=role==='prover'?A.makeProver():null,verifier=role==='verifier'?A.makeVerifier():null;
 $('who').textContent=role==='prover'?'01 · ОТПРАВИТЕЛЬ':'02 · ПРОВЕРЯЮЩИЙ';$('title').textContent=prover?'Я знаю секрет.':'Докажи, что знаешь.';$(role).hidden=false;
 function note(message){$('status').textContent=message}
 function send(packet){A.shape(packet,packet.type);port.postMessage(packet);parent.postMessage({kind:'audit',role,packet},'*')}
 function state(kind,extra={}){parent.postMessage({kind:'state',role,state:kind,...extra},'*')}
 function short(hex){return hex.slice(0,12)+' … '+hex.slice(-12)}
 function receive(packet){try{
  if(prover){prover.acceptChallenge(packet);$('answer').disabled=false;note('Вопрос получен. Могу ответить, не отправляя x.');state('challenged')}
  else if(packet.type==='public'){verifier.enroll(packet);$('publicValue').textContent='Y: '+short(packet.y);note('Открытое значение закреплено. Жду доказательство.');state('registered')}
  else if(packet.type==='commitment'){verifier.acceptCommitment(packet);$('ask').disabled=false;$('check').disabled=true;note('Обязательство T получено. Теперь мой случайный вопрос.');state('committed')}
  else if(packet.type==='response'){verifier.acceptResponse(packet);$('check').disabled=false;note('Ответ z получен. Проверяю знание секрета для Y.');state('answered')}
  else throw Error('Неожиданное сообщение');
  parent.postMessage({kind:'received',role,packet},'*');
 }catch(e){note('Отклонено: '+e.message);state('error',{message:e.message})}}
 window.addEventListener('message',e=>{if(e.source!==parent||e.data?.kind!=='connect'||connected||!e.ports[0])return;connected=true;port=e.ports[0];port.onmessage=({data})=>receive(data);port.start();if(prover){send(prover.publicMessage());$('begin').disabled=false;note('Готов. Секрет случайный, он не передаётся.')}else note('Жду открытое значение Y.');state('connected')});
 $('reveal').onclick=()=>{const show=$('secret').dataset.shown!=='1';$('secret').dataset.shown=show?'1':'0';$('secret').textContent=show?short(prover.reveal()):'•••• •••• •••• ••••';$('secretFull').value=show?prover.reveal():'';$('reveal').textContent=show?'Скрыть':'Показать мне';state('reveal',{visible:show})};
 $('begin').onclick=()=>{try{const packet=prover.commit();send(packet);$('begin').disabled=true;$('answer').disabled=true;note('T отправлено. Одноразовая случайность r осталась здесь.');state('committed')}catch(e){note(e.message)}};
 $('answer').onclick=()=>{try{send(prover.respond($('corrupt').checked));$('answer').disabled=true;$('begin').disabled=false;note('Ответ отправлен. Одноразовая случайность больше не используется.');state('responded')}catch(e){note(e.message)}};
 $('ask').onclick=()=>{try{send(verifier.challenge());$('ask').disabled=true;note('Случайный вопрос c отправлен. Жду ответ.');state('challenged')}catch(e){note(e.message)}};
 $('check').onclick=()=>{try{const result=verifier.verify();$('check').disabled=true;$('status').replaceChildren();const strong=document.createElement('strong');strong.textContent=result.accepted?'ДОКАЗАТЕЛЬСТВО ПРИНЯТО':'ОТВЕТ НЕ ПРОШЁЛ ПРОВЕРКУ';$('status').append(strong);$('calculation').value='g^z mod p =\n'+result.left+'\n\nT * Y^c mod p =\n'+result.right;state('verified',{accepted:result.accepted,left:result.left,right:result.right})}catch(e){note(e.message)}};
 parent.postMessage({kind:'ready',role},'*');
 new ResizeObserver(()=>parent.postMessage({kind:'height',role,height:Math.ceil(document.body.getBoundingClientRect().height)},'*')).observe(document.body);
})();
