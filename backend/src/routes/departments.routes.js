import{Router}from"express";import db from"../config/db.js";import{authenticate}from"../middleware/auth.middleware.js";const r=Router();r.use(authenticate);
r.get("/",async(_q,s,n)=>{try{const[x]=await db.execute("SELECT id,name,description,manager,created_at FROM departments ORDER BY name");s.json(x);}catch(e){n(e);}});
r.post("/",async(q,s,n)=>{try{const{name,description,manager}=q.body;if(!name?.trim())return s.status(400).json({message:"Department name required"});const[x]=await db.execute("INSERT INTO departments(name,description,manager) VALUES(?,?,?)",[name.trim(),description||null,manager||null]);const[y]=await db.execute("SELECT * FROM departments WHERE id=?",[x.insertId]);s.status(201).json(y[0]);}catch(e){n(e);}});
export default r;
