let token='',busy=false,raw='',last={};
const api=async(m,u,b)=>{const r=await fetch('/api/'+u,{method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:b&&JSON.stringify(b)});let j={};try{j=await r.json()}catch(e){throw Error('Server error')};if(!r.ok)throw Error(j.error||'Server error');return j};
const snap=()=>({adm:JSON.stringify([P,AU]),st:Object.fromEntries(O.map(o=>[o.id,o.st])),me:JSON.stringify(S.user)});
async function load(force){
  const d=await api('GET','data'),s=JSON.stringify(d);
  if(!force&&s===raw)return false;
  raw=s;put(d);O.forEach(o=>o.ok=1);
  if(S.user)S.user=U.find(x=>x.u==S.user.u);
  last=snap();return true;
}
save=async function(){
  if(!token||busy||!(S.user||S.admin))return;
  const now=snap(),jobs=[];
  if(S.admin){
    if(now.adm!=last.adm)jobs.push(()=>api('PUT','admin',{P,AU}));
    O.forEach(o=>{if(!last||!last.st||last.st[o.id]!=o.st)jobs.push(()=>api('PATCH','orders/'+o.id,{st:o.st}))});
  }else{
    O.filter(o=>!o.ok).forEach(o=>jobs.push(async()=>{o.id=(await api('POST','orders',o)).id;o.ok=1;R()}));
    if(now.me!=last.me)jobs.push(()=>api('PUT','me',S.user));
  }
  if(!jobs.length)return;
  busy=true;
  try{for(const j of jobs)await j();last=snap()}catch(e){toast(e.message);await load(true);R()}
  busy=false;
};
async function doLogin(admin,val){
  const u=val('u'),p=val('p');kp();S.err={};
  if(!u||!p){S.err.g='Please fill in all fields';return R()}
  try{const j=await api('POST','login',{u,p,admin});token=j.token;S.admin=admin;S.user=j.user;S.cart=[];S.hist=[];await load(true);toast('Login Success');go(admin?'dash':'home',1)}
  catch(e){S.err.g=e.message;R()}
}
async function doReg(need,val){
  if(!need(['Username','Address','Contact number','Password'],'Required field'))return R();
  try{await api('POST','register',{u:val('Username'),p:val('Password'),ph:val('Contact number'),ad:val('Address')});go('done',1)}
  catch(e){S.err.Username=e.message;R()}
}
async function saveProfile(val){
  kp();S.err={};
  const name=val('Full name'),ph=val('Contact number'),ad=val('Delivery address');
  if(!name||!ph||!ad){S.err.g='Please fill in all required fields';R();return}
  if(!/^\+?[0-9][0-9 \-]{6,18}$/.test(ph)){S.err['Contact number']='Enter a valid contact number';R();return}
  try{await api('PUT','me',{name,ph,ad});Object.assign(S.user,{name,ph,ad});toast('Profile Updated');go('prof',1)}
  catch(e){S.err.g=e.message;R()}
}
async function placeOrder(val){
  if(!S.cart.length){toast('Cart is empty');return}
  if(!need(['Full name','Contact number','Email'],'Required field'))return R();
  S.err={};const ph=val('Contact number'),em=val('Email');
  if(!/^\+?[0-9][0-9 \-]{6,18}$/.test(ph))S.err['Contact number']='Enter a valid contact number';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em))S.err.Email='Enter a valid email address';
  if(Object.keys(S.err).length){R();return}
  const o={st:'Pending',who:val('Full name'),it:S.cart.map(c=>P[c.i].n+(c.q>1?' x'+c.q:'')).join(', '),ty:S.mode,n:cc(),own:S.user.u,ph,em,t:sub()+fee()};
  try{const created=await api('POST','orders',o);o.id=created.id;o.ok=1;o.d=new Date().toISOString();O.unshift(o);S.last=o;S.cart=[];go('placed',1)}
  catch(e){S.err.g=e.message;R()}
}
setInterval(async()=>{
  if(token&&(S.user||S.admin)&&!busy&&!S.modal&&['dash','ord','my','inv','cus'].includes(S.scr)&&document.activeElement.tagName!='INPUT'&&await load())R();
},5000);
