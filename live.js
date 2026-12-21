// الاتصال بالبث: بيشتغل مع tik.tools (مفتاحه بيبلش بـ tk_) أو Euler Stream (المجاني)
// اللعبة بتعرف الخدمة من شكل المفتاح، وبتحوّل رسائل Euler لنفس شكل tik.tools
(function(){
  const log=[];
  function push(s){log.unshift(s);if(log.length>8)log.pop();const e=document.getElementById('liveLog');if(e)e.textContent=log.join('\n')}
  const enc=encodeURIComponent;
  function url(user,key){
    user=String(user||'').trim().replace(/^@/,'');key=String(key||'').trim();
    if(!user||!key)return '';
    LIVE.prov=/^tk_/i.test(key)?'tt':'eu';
    return LIVE.prov==='tt'
      ?`wss://api.tik.tools?uniqueId=${enc(user)}&apiKey=${enc(key)}`
      :`wss://ws.eulerstream.com?uniqueId=${enc(user)}&apiKey=${enc(key)}`;
  }
  function typeOf(m,d){
    const t=String(m.type||m.method||m.event||m.name||m.messageType||'').toLowerCase();
    if(/chat|comment/.test(t))return 'chat';
    if(/gift/.test(t))return 'gift';
    if(/like/.test(t))return 'like';
    if(/member|join/.test(t))return 'member';
    if(/social|follow|share/.test(t))return 'social';
    if(/room/.test(t))return 'room';
    if(d.comment!=null||d.content!=null)return 'chat';
    if(d.giftId!=null||d.gift||d.giftDetails)return 'gift';
    if(d.likeCount!=null)return 'like';
    return t||'?';
  }
  function norm(m){
    const d=m.data||m.payload||m.message||m;
    const g=d.gift||d.giftDetails||{},x=d.extendedGiftInfo||{};
    const u=Object.assign({},d.user||d.userDetails||d.sender||{});
    if(!u.uniqueId)u.uniqueId=u.displayId||u.unique_id||u.userId||u.id||'';
    if(!u.nickname)u.nickname=u.nickName||u.nick_name||u.displayId||u.uniqueId;
    const re=d.repeatEnd;
    return {event:typeOf(m,d),data:{
      user:u,
      comment:d.comment??d.content??d.text,
      giftName:d.giftName||g.name||g.giftName||x.name||'',
      diamondCount:+(d.diamondCount||g.diamondCount||g.diamond_count||x.diamond_count||0),
      repeatCount:+(d.repeatCount||d.comboCount||d.groupCount||1),
      repeatEnd:re===undefined?undefined:(re===true||re===1||re==='1'),
      giftType:+(d.giftType??g.type??g.giftType??0),
      likeCount:+(d.likeCount||d.count||0)}};
  }
  async function recv(raw,handle){
    try{
      if(typeof Blob!=='undefined'&&raw instanceof Blob)raw=await raw.text();
      else if(raw instanceof ArrayBuffer)raw=new TextDecoder().decode(raw);
      let j;try{j=JSON.parse(raw)}catch(e){push('رسالة مش مفهومة: '+String(raw).slice(0,50));return}
      if(j&&j.event&&j.data&&!j.messages){push(j.event);return handle(typeof raw==='string'?raw:JSON.stringify(j))}
      const ms=Array.isArray(j.messages)?j.messages:Array.isArray(j)?j:[j];
      for(const m of ms){
        const n=norm(m);
        push(n.event+(n.data.comment?' : '+String(n.data.comment).slice(0,20):n.data.giftName?' : '+n.data.giftName:''));
        if(n.event==='chat'||n.event==='gift'||n.event==='like')handle(JSON.stringify(n));
      }
    }catch(e){push('خطأ: '+e.message)}
  }
  function closeText(ev){
    const c=ev&&ev.code;
    return {4404:'صاحب الحساب مش فاتح بث هلق',4005:'البث خلص',4429:'محاولات كتير، رح يرجع يحاول',4401:'المفتاح غلط، تأكد منه'}[c]||'';
  }
  window.LIVE={url,recv,closeText,log,prov:null,name:()=>LIVE.prov==='tt'?'tik.tools':'Euler'};
})();
