require('dotenv').config();
const {Pool}=require('pg');
const url=process.env.DATABASE_URL;
module.exports=new Pool({
  connectionString:url,
  options:'-c search_path=lizafe',
  ssl:url.includes('render.com')?{rejectUnauthorized:false}:false
});