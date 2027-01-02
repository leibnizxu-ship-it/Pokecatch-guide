/* Adapted from PokeCatch Tools v6.16.10 · https://github.com/SeaL773/pokecatch-tools
MIT License

Copyright (c) 2026 SeaL773

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(() => {
  'use strict';
  const P=window.PCC,Q=window.PCG_QOL;
  // 侧栏修改队列和领航自动移出目标时串行读写，避免同时读到同一份旧队列。
  let updateChain=Promise.resolve();
  // Q.pollUI owns one shared timer for fusion and the other foreground views.
  const polls = new Set();
  addEventListener('pagehide', e => {
    if (!e.persisted) for (const stop of polls) stop();
  });
  const F=P.fusion={Q,get prefs(){return Q.getPrefs()},get save(){return Q.readSave()},
    get account(){const t=this.save?.trainer;return t?.id?String(t.id)+'/'+String(t.since):''},
    probe(pushPreview=false){
      let v={};
      const cb=e=>{try{if(typeof e.detail==='string'&&e.detail.length<32000)v=JSON.parse(e.detail)||{}}catch{}};
      document.addEventListener('pcc:status',cb,{once:true});
      document.dispatchEvent(new CustomEvent('pcc:probe',{detail:pushPreview?'push':null}));
      document.removeEventListener('pcc:status',cb);
      return v;
    },
    async call(op,args={}){
      const who=this.account;if(!who)throw Error('请在游戏中载入存档');
      await P.engine.sync();
      const {daily,server}=this.probe();
      const value=await P.engine.call('fusion',{...args,op,daily,server:!!server});
      if(who!==this.account)throw Error('存档已切换，请刷新');
      return value;
    },
    get ids(){return this.prefs.huntOwner===this.account?(this.prefs.huntIds||[]):[]},
    note:'待命',pending:false,intercept:false,leader:false,
    update(patch,accept){
      const write=updateChain.then(async()=>{
        const key=Q.PREFS_STORAGE_KEY,old=(await chrome.storage.local.get(key))[key]||{};
        // 其他标签页的存储写入可能先于本页的 onChanged 通知到达。
        if(accept&&!accept(Q.normalizePrefs(old)))return false;
        await chrome.storage.local.set({[key]:{...old,...patch}});
        return true;
      });
      updateChain=write.catch(()=>{});
      return write;
    },
    async exclusive(name,act){
      if(Q.isUndergroundPriorityActive?.())return;
      if(this.pending||!this.leader||!(this.until>Date.now())||!Q.canAutomate(name)||this.prefs.globalPause||document.hidden)return;
      const owner=this.account,mutex=window.__PCC_MUTEX__;
      if(!owner||!mutex.acquire(name,20000))return;
      this.pending=true;
      try{
        const check=()=>{
          if(Q.isUndergroundPriorityActive?.()){this.intercept=false;throw Object.assign(new Error('地下洞窟自动派遣优先执行，领航暂让'),{ugPreempted:true});}
          if(this.account!==owner||!this.leader||!(this.until>Date.now())||this.prefs.globalPause||document.hidden||
             mutex.owner()!==name||this.probe().lost||Q.isPilotBusy()||mutex.touch(name,20000)===false)throw Error('操作权变化，已暂停');
        };
        check();return await act(check);
      }finally{this.pending=false;mutex.release(name)}
    },
    poll(fn,ms=1500,critical=false,allowIdle=false){
      let busy=false,stopped=false;
      const run=async()=>{
        if(stopped||busy||document.hidden||!chrome.runtime?.id)return;
        busy=true;
        try{if(allowIdle||this.account)await fn()}
        catch(e){this.note=e.message||'暂不可用'}
        finally{busy=false}
      };
      const cancel=Q.pollUI(run,ms,critical);
      const stop=()=>{stopped=true;cancel();polls.delete(stop)};
      polls.add(stop);
      Q.ready().then(run);
      return stop;
    },
    control(el,label,fn){
      const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.pcgOwn='1';
      b.style.cssText='margin:4px;padding:5px 8px;border:1px solid #619590;border-radius:8px;font:inherit;font-size:12px;cursor:pointer;color:#fff;background:#10645d';
      b.onclick=async e=>{e.preventDefault();e.stopPropagation();try{await fn(b)}catch(err){b.title=err.message;b.textContent='未执行 · 重试'}};
      el.append(b);return b;
    }
  };
  let last='';
  F.poll(async()=>{
    const account=F.account;
    if(last!==account){F.intercept=false;F.leader=false;F.note='待命';F.road=null;F.ug=null;last=account}
    const ok=account&&!document.hidden&&!F.probe().lost;
    if(!ok){F.leader=false;F.intercept=false;return}
    // A delayed message must not extend the worker's five-second grant.
    const until=Date.now()+4500;
    const res=await chrome.runtime.sendMessage({type:'PCC21_LEASE',owner:account});
    F.leader=res?.granted===true&&F.account===account&&!document.hidden&&Date.now()<until;F.until=until;
    if(!F.leader)F.intercept=false;
  },1800,false,true);
  addEventListener('visibilitychange',()=>{if(document.hidden){F.leader=false;F.intercept=false}});
  F.blocked=()=>!!F.prefs.globalPause||(!Q.isUndergroundPriorityActive?.()&&!!(F.intercept&&F.leader&&F.until>Date.now()&&F.prefs.huntOwner===F.account));
})();
