// First-person footage is local to this view. No recorder or upload.
((root)=>{
 function mount(stage,host,notify){
  let epoch=0,stream,url,video,box,clearTimer;
  const button=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b};
  const bar=document.createElement('div');bar.className='tn-wind-controls';
  const file=document.createElement('input');file.type='file';file.accept='video/*';file.hidden=true;
  const camera=button('実写カメラ',()=>start()),movie=button('車載動画',()=>file.click());
  const close=button('実写を終了',()=>end());
  const output=document.createElement('span');output.setAttribute('role','status');
  function message(text){output.textContent=text;output.hidden=!text}
  function end(text=''){
   epoch++;clearTimeout(clearTimer);
   stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});stream=null;
   if(video){video.pause();video.srcObject=null;video.removeAttribute('src');video.load();video=null}
   if(url)URL.revokeObjectURL(url);url=null;box?.remove();box=null;
   close.hidden=true;camera.hidden=movie.hidden=false;message(text)
  }
  async function start(f){
   if(bar.hidden||document.hidden||box)return;
   const token=++epoch;
   camera.hidden=movie.hidden=true;close.hidden=false;message(f?'端末の動画を開いています':'背面カメラを確認中。録画・送信はしません。');
   const v=video=document.createElement('video');v.muted=true;v.playsInline=true;v.controls=!!f;
   v.setAttribute('playsinline','');v.setAttribute('aria-label',f?'端末の車載動画':'背面カメラの映像');
   const fail=()=>{if(token===epoch)end(f?'この動画を再生できません。':'背面カメラを使用できません。カメラの許可をご確認ください。')};
   try{
    if(f){v.src=url=URL.createObjectURL(f)}
    else{
     const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{exact:'environment'},width:{ideal:1280},height:{ideal:720}}});
     if(token!==epoch||document.hidden||bar.hidden){media.getTracks().forEach(t=>t.stop());return}
     stream=media;v.srcObject=stream;stream.getVideoTracks()[0].onended=fail
    }
    box=document.createElement('div');box.className='tn-wind-view';box.append(v);
    stage.append(box);v.onerror=fail;
    await v.play();
    if(token===epoch)message(f?'端末の動画を再生中 ・ 現在地とは連動しません':'LIVE　背面カメラ ・ 録画なし')
   }catch{fail()}
  }
  function visible(on){bar.hidden=!on;if(!on)end()}
  function exit(){if(document.hidden)end()}
  file.onchange=()=>{const f=file.files?.[0];file.value='';if(f)start(f)};
  bar.append(camera,movie,close,file,output);host.append(bar);visible(false);
  document.addEventListener('visibilitychange',exit);
  return {visible,destroy(){end();bar.remove();document.removeEventListener('visibilitychange',exit)}}
 }
 root.TNWindshield={mount}
})(window);
