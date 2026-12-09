const express=require('express'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),db=require('./db');
const app=express(),KEY=process.env.JWT_SECRET;
app.use(express.json({limit:'5mb'}));app.use(express.static('public'));
const h=f=>(q,r)=>f(q,r).catch(e=>{console.error(e);r.status(500).json({error:'Server error'})});
const auth=role=>(q,r,next)=>{try{q.user=jwt.verify((q.headers.authorization||'').slice(7),KEY);if(role&&q.user.role!==role)return r.status(403).json({error:'Not allowed'});next()}catch{r.status(401).json({error:'Please log in again'})}};
const USER='username u,name,email em,phone ph,address ad,since';

app.post('/api/register',h(async(q,r)=>{
  const {u,p,ph,ad}=q.body;
  if(!u||!p||!ph||!ad)return r.status(400).json({error:'Please fill in all fields'});
  const x=await db.query("INSERT INTO users(username,password_hash,name,phone,address,since) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING",[u.toLowerCase(),await bcrypt.hash(p,10),u,ph,ad,new Date().toLocaleDateString('en-US',{month:'long',year:'numeric'})]);
  if(!x.rowCount)return r.status(409).json({error:'Username already registered'});
  r.json({ok:true});
}));
app.post('/api/login',h(async(q,r)=>{
  const {u='',p='',admin}=q.body,role=admin?'admin':'customer';
  if(!u||!p)return r.status(400).json({error:'Please fill in all fields'});
  const x=(await db.query(`SELECT password_hash,${USER} FROM users WHERE username=$1 AND role=$2`,[u.toLowerCase(),role])).rows[0];
  if(!x)return r.status(401).json({error:"You don't have account"});
  if(!await bcrypt.compare(p,x.password_hash))return r.status(401).json({error:'Incorrect Username or Password'});
  const {password_hash,...user}=x;
  r.json({token:jwt.sign({u:x.u,role},KEY,{expiresIn:'8h'}),user:admin?null:user});
}));
app.get('/api/data',auth(),h(async(q,r)=>{
  const adm=q.user.role==='admin',a=adm?[]:[q.user.u];
  const P=(await db.query('SELECT sku,name n,category c,price::float p,stock s,alert a,color bg,image_url img FROM products ORDER BY sku')).rows;
  const O=(await db.query(`SELECT id,username own,customer who,phone ph,email em,items it,type ty,qty n,total::float t,status st,created d FROM orders ${adm?'':'WHERE username=$1'} ORDER BY created DESC`,a)).rows;
  const U=(await db.query(`SELECT ${USER} FROM users WHERE ${adm?"role='customer'":'username=$1'}`,a)).rows.map(x=>({...x,base:{o:0,t:0,l:'—'}}));
  const AU=adm?(await db.query('SELECT at t,action a,item n,details d FROM audit_logs ORDER BY at DESC')).rows:[];
  r.json({P,O,U,AU});
}));
app.post('/api/orders',auth('customer'),h(async(q,r)=>{
  const o=q.body;
  if(!o.who||!o.ph||!o.em||!o.it||!o.ty||!o.n||!Number.isFinite(Number(o.t)))return r.status(400).json({error:'Please fill in all required fields'});
  if(!/^\+?[0-9][0-9 \-]{6,18}$/.test(o.ph))return r.status(400).json({error:'Enter a valid contact number'});
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.em))return r.status(400).json({error:'Enter a valid email address'});
  const x=await db.query('INSERT INTO orders(username,customer,phone,email,items,type,qty,total) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',[q.user.u,o.who,o.ph,o.em,o.it,o.ty,o.n,o.t]);
  r.json(x.rows[0]);
}));
app.patch('/api/orders/:id',auth('admin'),h(async(q,r)=>{await db.query('UPDATE orders SET status=$1 WHERE id=$2',[q.body.st,q.params.id]);r.json({ok:true})}));
app.put('/api/me',auth('customer'),h(async(q,r)=>{const b=q.body;if(!b.name||!b.ph||!b.ad)return r.status(400).json({error:'Please fill in all required fields'});if(!/^\+?[0-9][0-9 \-]{6,18}$/.test(b.ph))return r.status(400).json({error:'Enter a valid contact number'});await db.query('UPDATE users SET name=$1,phone=$2,address=$3 WHERE username=$4',[b.name,b.ph,b.ad,q.user.u]);r.json({ok:true})}));
app.put('/api/admin',auth('admin'),h(async(q,r)=>{
  const c=await db.connect();
  try{
    await c.query('BEGIN');await c.query('DELETE FROM products');await c.query('DELETE FROM audit_logs');
    for(const p of q.body.P)await c.query('INSERT INTO products(sku,name,category,price,stock,alert,color,image_url) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[p.sku,p.n,p.c,p.p,p.s,p.a,p.bg,p.img||null]);
    for(const a of q.body.AU)await c.query('INSERT INTO audit_logs(at,action,item,details) VALUES($1,$2,$3,$4)',[a.t,a.a,a.n,a.d]);
    await c.query('COMMIT');r.json({ok:true});
  }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
}));
app.listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)));
