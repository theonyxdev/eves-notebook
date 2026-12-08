(function(){
 'use strict';const A=SchnorrLab,$=id=>document.getElementById(id),isPopup=location.hash.startsWith('#verifier-');
 const room=isPopup?location.hash.slice(10):A.id();let popup=null,portToPopup=null,started=false;
 const ready=new Set(),messages=[],events=[];window.labLog={messages,events};
 if(isPopup){$('proverWindow').hidden=true;$('detach').hidden=true;$('reset').hidden=true;document.querySelector('.windows').style.gridTemplateColumns='1fr';document.querySelector('h1').innerHTML='Я проверяю.<br><span>Секрет остаётся у отправителя.</span>';$('proverFrame').remove();}
 function record(data){events.push({at:performance.now(),...data});}
 function render(){const box=$('packets');if(!messages.length){box.replaceChildren();const p=document.createElement('div');p.className='placeholder';p.textContent='Подключено. Первым передаётся открытое Y.';box.append(p)}else if(box.querySelector('.placeholder'))box.replaceChildren();
  const names={public:'Y · открытое значение',commitment:'T · обязательство',challenge:'c · случайный вопрос',response:'z · ответ'},keys={public:'y',commitment:'t',challenge:'c',response:'z'};
  for(const entry of messages.slice(box.querySelectorAll('.packet').length)){const row=document.createElement('div');row.className='packet';const direction=entry.role==='prover'?'Я → Ты':'Ты → Я';row.textContent=direction+'    '+names[entry.packet.type];const code=document.createElement('code');const value=entry.packet[keys[entry.packet.type]];code.textContent=value.slice(0,20)+' … '+value.slice(-20);row.append(code);box.append(row)}
  $('fullTranscript').textContent=JSON.stringify({group:A.GROUP,messages:messages.map(m=>m.packet)},null,2);
 }
 function connect(){if(started||!ready.has('prover')||(!popup&&!ready.has('verifier'))||(popup&&!ready.has('popup')))return;started=true;const channel=new MessageChannel();$('proverFrame').contentWindow.postMessage({kind:'connect'},'*',[channel.port1]);if(popup)popup.postMessage({kind:'attach',room},'*',[channel.port2]);else $('verifierFrame').contentWindow.postMessage({kind:'connect'},'*',[channel.port2]);render();record({type:'connected',popup:Boolean(popup)})}
 window.addEventListener('message',e=>{
  if(isPopup&&e.source===opener&&e.data?.kind==='attach'&&e.data.room===room&&e.ports[0]){portToPopup=e.ports[0];if(ready.has('verifier')){$('verifierFrame').contentWindow.postMessage({kind:'connect'},'*',[portToPopup]);portToPopup=null}return;}
  if(!isPopup&&popup&&e.source===popup&&e.data?.kind==='popup-ready'&&e.data.room===room){ready.add('popup');connect();return;}
  const role=e.source===$('proverFrame')?.contentWindow?'prover':e.source===$('verifierFrame')?.contentWindow?'verifier':null;
  if(!role||e.data?.role!==role)return;
  if(e.data.kind==='height'&&Number.isFinite(e.data.height)&&e.data.height>=200&&e.data.height<=1600)$(role+'Frame').style.height=(e.data.height+8)+'px';
  else if(e.data.kind==='ready'){ready.add(role);if(isPopup){if(portToPopup){$('verifierFrame').contentWindow.postMessage({kind:'connect'},'*',[portToPopup]);portToPopup=null}opener?.postMessage({kind:'popup-ready',room},'*')}else connect();}
  else if(e.data.kind==='received'&&isPopup){try{A.shape(e.data.packet,e.data.packet.type);messages.push({role:'prover',packet:e.data.packet,at:performance.now()});render()}catch{}}
  else if(e.data.kind==='audit'){try{A.shape(e.data.packet,e.data.packet.type);if((role==='verifier')!==(e.data.packet.type==='challenge'))return;messages.push({role,packet:e.data.packet,at:performance.now()});record({type:'message',role,messageType:e.data.packet.type});render();if(isPopup)opener?.postMessage({kind:'popup-audit',room,entry:messages.at(-1)},'*')}catch{}}
  else if(e.data.kind==='state'){record({type:'state',role,state:e.data.state,...(e.data.accepted===undefined?{}:{accepted:e.data.accepted})});if(e.data.state==='verified')$('caption').textContent=e.data.accepted?'Проверка сошлась. Секрет x не был отправлен.':'Испорченный ответ отклонён. Проверка не сошлась.';if(isPopup)opener?.postMessage({kind:'popup-state',room,state:e.data},'*')}
 });
 window.addEventListener('message',e=>{if(!popup||e.source!==popup||e.data?.room!==room)return;if(e.data.kind==='popup-audit'){const entry=e.data.entry;try{A.shape(entry.packet,'challenge');messages.push(entry);render()}catch{}}if(e.data.kind==='popup-state'&&e.data.state.state==='verified'){record({type:'state',role:'verifier',state:'verified',accepted:e.data.state.accepted});$('caption').textContent=e.data.state.accepted?'Проверка сошлась. Секрет x не был отправлен.':'Испорченный ответ отклонён. Проверка не сошлась.'}});
 $('inspect').onclick=()=>{document.body.classList.toggle('inspect');$('caption').textContent='В журнале Y, T, c и z. Секрет x и случайность r остаются у отправителя.';record({type:'inspect'})};
 $('reset').onclick=()=>{popup?.close();location.reload()};
 $('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({group:A.GROUP,messages:messages.map(m=>m.packet)},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='schnorr-transcript.json';a.click();URL.revokeObjectURL(url)};
 $('detach').onclick=()=>{popup=window.open(location.pathname+'#verifier-'+room,'onyx-schnorr-verifier','width=800,height=1000');if(!popup){$('caption').textContent='Разреши всплывающее окно для разделения сторон.';return}$('detach').disabled=true;started=false;ready.delete('prover');ready.delete('popup');messages.length=0;events.length=0;$('proverFrame').srcdoc=SchnorrFrames.render('prover');$('verifierWindow').hidden=true;record({type:'detach'})};
 $('responseCode').textContent=A.computeResponse.toString()+'\n\n// r: свежая случайность; c: вопрос; x: секрет.\n// Q: порядок группы. Ни x, ни r не отправляются.';
 if($('proverFrame')){$('proverFrame').name='prover';$('proverFrame').srcdoc=SchnorrFrames.render('prover')}
 $('verifierFrame').name='verifier';$('verifierFrame').srcdoc=SchnorrFrames.render('verifier');
})();
