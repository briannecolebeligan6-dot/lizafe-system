const fs=require('fs'),bcrypt=require('bcryptjs'),db=require('./db');
const items=[['HH-1001','Claw hammer 16 oz','Hand tools',285,24,10,'#F2E6B8'],['HH-1002','Cordless drill 12V','Power tools',2450,4,5,'#CFE3EA'],['HH-1003','Portland cement 40kg','Masonry',265,60,10,'#E3E0D8'],['HH-1004','Wood screw 100pcs','Fasteners',120,86,10,'#F6DCCB'],['HH-1005','Latex paint 4L','Paint',850,12,10,'#E8D9E9'],['HH-1006','Tape measure 5m','Hand tools',190,30,10,'#D8E8D4'],['HH-1007','PVC pipe 1/2 in','Plumbing',95,40,10,'#D3E6F0'],['HH-1008','Faucet chrome','Plumbing',380,0,5,'#DDE2E6']];
(async()=>{
  await db.query(fs.readFileSync('schema.sql','utf8'));
  await db.query("INSERT INTO users(username,password_hash,role,name) VALUES('admin',$1,'admin','Admin') ON CONFLICT DO NOTHING",[await bcrypt.hash(process.env.ADMIN_PASSWORD,10)]);
  if(!(await db.query('SELECT 1 FROM products LIMIT 1')).rowCount)
    for(const i of items) await db.query('INSERT INTO products(sku,name,category,price,stock,alert,color) VALUES($1,$2,$3,$4,$5,$6,$7)',i);
  console.log('Database ready');await db.end();
})().catch(e=>{console.error(e);process.exit(1)});
