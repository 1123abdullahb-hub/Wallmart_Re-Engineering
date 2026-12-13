require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'development-only-secret';
const fallbackProducts = [
  { id:'p1', name:'Fresh Strawberries 1 lb', price:3.47, originalPrice:4.28, category:'Grocery', brand:'Fresh Market', rating:4.8, reviews:241, stock:48, badge:'Rollback', emoji:'🍓' },
  { id:'p2', name:'Wireless Noise-Cancelling Headphones', price:79.99, originalPrice:99.99, category:'Electronics', brand:'SoundWave', rating:4.6, reviews:188, stock:22, badge:'Best seller', emoji:'🎧' },
  { id:'p3', name:'Everyday Soft Bath Towels, 6-Pack', price:24.96, originalPrice:29.98, category:'Household', brand:'HomeNest', rating:4.7, reviews:96, stock:35, badge:'Great value', emoji:'🧺' },
  { id:'p4', name:'Men’s Essential Crewneck Sweatshirt', price:18.98, category:'Fashion', brand:'Everyday Wear', rating:4.5, reviews:73, stock:54, badge:'New', emoji:'👕' },
  { id:'p5', name:'Hydrating Vitamin C Face Serum', price:12.44, originalPrice:15.00, category:'Beauty', brand:'GlowLab', rating:4.9, reviews:314, stock:41, badge:'Rollback', emoji:'✨' },
  { id:'p6', name:'Cordless 20V Drill Kit', price:49.00, originalPrice:59.00, category:'Home & Tools', brand:'BuildRight', rating:4.7, reviews:129, stock:17, badge:'Popular', emoji:'🔧' },
  { id:'p7', name:'Natural Grain Dry Dog Food 25 lb', price:31.96, category:'Pets', brand:'HappyPaws', rating:4.8, reviews:205, stock:28, badge:'Top rated', emoji:'🐕' },
  { id:'p8', name:'Kids Building Adventure Set 180 Pieces', price:22.98, originalPrice:28.00, category:'Toys', brand:'CreateMore', rating:4.6, reviews:112, stock:39, badge:'Holiday', emoji:'🧩' },
  { id:'p9', name:'Whole Milk 1 Gallon', price:3.18, category:'Grocery', brand:'Country Dairy', rating:4.8, reviews:400, stock:60, badge:'Pickup', emoji:'🥛' },
  { id:'p10', name:'Plant-Based Meal Kit for Two', price:14.96, category:'Meals Made Easy', brand:'Fresh Table', rating:4.5, reviews:67, stock:25, badge:'Ready in 15 min', emoji:'🥗' },
  { id:'p11', name:'Fast-Action Pain Relief 100 ct', price:8.97, category:'Pharmacy', brand:'WellCare', rating:4.7, reviews:88, stock:30, badge:'Pharmacy', emoji:'💊' },
  { id:'p12', name:'Portable Bluetooth Speaker', price:34.97, originalPrice:44.97, category:'Electronics', brand:'SoundWave', rating:4.7, reviews:156, stock:44, badge:'Fast pickup', emoji:'🔊' }
];

let products = fallbackProducts.map(p => ({ ...p }));
async function loadPublicCatalog(){
  try{
    const response=await fetch('https://dummyjson.com/products?limit=100');
    if(!response.ok) throw new Error(`Catalog API returned ${response.status}`);
    const data=await response.json();
    if(!Array.isArray(data.products)||!data.products.length) throw new Error('Catalog API returned no products');
    products=data.products.map((p,index)=>({
      id:`api-${p.id}`,
      name:p.title,
      price:Number(p.price),
      originalPrice:p.discountPercentage ? Number((p.price/(1-p.discountPercentage/100)).toFixed(2)) : undefined,
      category:p.category?.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase()) || 'General',
      brand:p.brand || 'Marketplace',
      rating:Number(p.rating || 4),
      reviews:Number(p.reviews?.length || 50+index),
      stock:Number(p.stock || 25),
      badge:index%5===0?'Popular':index%7===0?'Great value':'',
      emoji:'🛍️',
      image:p.thumbnail || p.images?.[0] || '',
      description:p.description || '',
      source:'Public catalog API'
    }));
    products=[...products,...fallbackProducts.filter(p=>p.category)];
    console.log(`Loaded ${products.length} products from public catalog API`);
  }catch(error){
    console.warn('Public catalog unavailable; using fallback catalog:',error.message);
  }
}

const users = [];
const carts = new Map();
const orders = new Map();
const wishlists = new Map();

if(process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD){
  users.push({
    id:'u-admin',
    name:'Administrator',
    email:process.env.ADMIN_EMAIL.trim().toLowerCase(),
    password:bcrypt.hashSync(process.env.ADMIN_PASSWORD,10),
    role:'admin'
  });
}

function auth(req,res,next){
  const header=req.headers.authorization || '';
  const token=header.startsWith('Bearer ') ? header.slice(7) : null;
  if(!token) return res.status(401).json({error:'Authentication required'});
  try { req.user=jwt.verify(token,JWT_SECRET); next(); } catch { res.status(401).json({error:'Session expired'}); }
}
function cartFor(id){ if(!carts.has(id)) carts.set(id,[]); return carts.get(id); }

function adminOnly(req,res,next){
  if(req.user.role !== 'admin') return res.status(403).json({error:'Administrator access required'});
  next();
}

app.get('/api/health',(req,res)=>res.json({status:'ok',database:mongoose.connection.readyState===1?'mongodb':'memory'}));
app.get('/api/categories',(req,res)=>res.json(['Grocery','Rollbacks','Pharmacy','Holiday','Get It Fast','Gifting','Toys','Meals Made Easy','Household','Fashion','Beauty','Home & Tools','Electronics','Wellness','Auto','Baby','Pets','Only at Marketly']));

app.post('/api/feedback',(req,res)=>{
  const {message='',rating=5}=req.body;
  if(!String(message).trim()) return res.status(400).json({error:'Feedback message is required'});
  if(Number(rating)<1||Number(rating)>5) return res.status(400).json({error:'Rating must be from 1 to 5'});
  res.status(201).json({submitted:true,id:`FB-${Date.now().toString().slice(-8)}`});
});

app.post('/api/returns/eligibility',(req,res)=>{
  const {orderId}=req.body;
  const order=[...orders.values()].find(o=>o.id===orderId);
  if(!order) return res.status(404).json({error:'Order not found'});
  res.json({eligible:['Delivered','Completed'].includes(order.status),reason:['Delivered','Completed'].includes(order.status)?'Return request can be started':'This order is not eligible while it is being processed'});
});

app.get('/api/products',(req,res)=>{
  const {q='',category='',sort='',limit=''}=req.query;
  const searchAliases={
    phone:['phone','mobile','smartphone','iphone'],
    mobile:['phone','mobile','smartphone','iphone'],
    computer:['computer','laptop','desktop','pc'],
    laptop:['laptop','computer','notebook'],
    makeup:['makeup','beauty','cosmetics','lipstick','mascara'],
    furniture:['furniture','chair','table','sofa','bed'],
    dog:['dog','pet'],
    pet:['pet','dog','cat']
  };
  const queryTerms=[q.toLowerCase()];
  for(const [term,aliases] of Object.entries(searchAliases)){
    if(q.toLowerCase().includes(term)) queryTerms.push(...aliases);
  }
  const uniqueTerms=[...new Set(queryTerms)];
  const categoryAliases={
    'Grocery':['groceries','grocery','grocery plus','groceries and meals'],
    'Electronics':['smartphones','laptops','tablets','mobile-accessories','electronics','tech'],
    'Beauty':['beauty','skin-care','skin care','fragrances','fragrance'],
    'Home & Tools':['home-decoration','home decoration','furniture','home & tools','kitchen-accessories','kitchen accessories'],
    'Fashion':['mens-shirts','mens-shoes','womens-dresses','womens-shoes','tops','mens-watches','womens-watches','womens-bags','fashion'],
    'Pets':['pets','pet supplies'],
    'Toys':['sports-accessories','sports accessories','sports','toys','kids'],
    'Pharmacy':['beauty','skin-care','skin care','personal care','pharmacy','groceries'],
    'Baby':['groceries','beauty','baby','tops'],
    'Auto':['motorcycle','vehicle','auto','tires','accessories'],
    'Household':['home-decoration','furniture','household','home','storage']
  };
  let result=products.filter(p=>{
    const searchable=`${p.name} ${p.category} ${p.brand} ${p.description||''}`.toLowerCase();
    const matchesText=!q || uniqueTerms.some(term=>searchable.includes(term));
    const normalizedCategory=category.toLowerCase();
    const aliases=(categoryAliases[category]||[category]).map(v=>v.toLowerCase());
    const matchesCategory=!category || aliases.includes(p.category.toLowerCase()) || p.category.toLowerCase().includes(normalizedCategory);
    return matchesText&&matchesCategory;
  });
  if(sort==='price-low') result.sort((a,b)=>a.price-b.price);
  if(sort==='price-high') result.sort((a,b)=>b.price-a.price);
  if(sort==='rating') result.sort((a,b)=>b.rating-a.rating);
  if(limit) result=result.slice(0,Number(limit));
  res.json({items:result,total:result.length});
});
app.get('/api/products/:id',(req,res)=>{
  const product=products.find(p=>p.id===req.params.id);
  if(!product) return res.status(404).json({error:'Product not found'});
  res.json(product);
});

app.post('/api/auth/register',(req,res)=>{
  const {name,email,password}=req.body;
  if(!name||!email||password?.length<6) return res.status(400).json({error:'Name, valid email and 6+ character password are required'});
  if(users.some(u=>u.email===email.toLowerCase())) return res.status(409).json({error:'An account already exists'});
  const user={id:`u${users.length+1}`,name,email:email.toLowerCase(),password:bcrypt.hashSync(password,8),role:'customer'};
  users.push(user);
  const token=jwt.sign({id:user.id,name:user.name,email:user.email,role:user.role},JWT_SECRET,{expiresIn:'7d'});
  res.status(201).json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role}});
});
app.post('/api/auth/login',(req,res)=>{
  const {email,password}=req.body;
  const user=users.find(u=>u.email===email?.toLowerCase());
  if(!user||!bcrypt.compareSync(password||'',user.password)) return res.status(401).json({error:'Invalid email or password'});
  const token=jwt.sign({id:user.id,name:user.name,email:user.email,role:user.role},JWT_SECRET,{expiresIn:'7d'});
  res.json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role}});
});
app.get('/api/auth/me',auth,(req,res)=>res.json({user:req.user}));

app.get('/api/cart',auth,(req,res)=>{
  const items=cartFor(req.user.id).map(i=>({ ...i, product:products.find(p=>p.id===i.productId) }));
  res.json({items});
});
app.post('/api/cart/items',auth,(req,res)=>{
  const {productId,quantity=1}=req.body;
  const product=products.find(p=>p.id===productId);
  if(!product) return res.status(404).json({error:'Product not found'});
  if(quantity<1||quantity>99) return res.status(400).json({error:'Quantity must be between 1 and 99'});
  if(quantity>product.stock) return res.status(409).json({error:'Insufficient inventory'});
  const cart=cartFor(req.user.id);
  const existing=cart.find(i=>i.productId===productId);
  if(existing) existing.quantity=Math.min(product.stock,existing.quantity+quantity); else cart.push({productId,quantity});
  res.status(201).json({items:cart.map(i=>({ ...i,product:products.find(p=>p.id===i.productId)}))});
});
app.patch('/api/cart/items/:productId',auth,(req,res)=>{
  const cart=cartFor(req.user.id);
  const item=cart.find(i=>i.productId===req.params.productId);
  if(!item) return res.status(404).json({error:'Cart item not found'});
  const qty=Number(req.body.quantity);
  if(!Number.isInteger(qty)||qty<0||qty>99) return res.status(400).json({error:'Quantity must be between 0 and 99'});
  const product=products.find(p=>p.id===item.productId);
  if(qty>product.stock) return res.status(409).json({error:'Insufficient inventory'});
  if(qty===0) { carts.set(req.user.id,cart.filter(i=>i.productId!==item.productId)); }
  else item.quantity=qty;
  res.json({items:cartFor(req.user.id).map(i=>({ ...i,product:products.find(p=>p.id===i.productId)}))});
});
app.delete('/api/cart/items/:productId',auth,(req,res)=>{
  carts.set(req.user.id,cartFor(req.user.id).filter(i=>i.productId!==req.params.productId));
  res.json({items:cartFor(req.user.id)});
});

app.get('/api/wishlist',auth,(req,res)=>{
  const ids=wishlists.get(req.user.id)||[];
  res.json({items:products.filter(p=>ids.includes(p.id))});
});
app.post('/api/wishlist/:productId',auth,(req,res)=>{
  const ids=wishlists.get(req.user.id)||[];
  if(!ids.includes(req.params.productId)) ids.push(req.params.productId);
  wishlists.set(req.user.id,ids);
  res.json({items:products.filter(p=>ids.includes(p.id))});
});
app.delete('/api/wishlist/:productId',auth,(req,res)=>{
  const ids=(wishlists.get(req.user.id)||[]).filter(id=>id!==req.params.productId);
  wishlists.set(req.user.id,ids);
  res.json({items:products.filter(p=>ids.includes(p.id))});
});

app.post('/api/checkout/validate',auth,(req,res)=>{
  const cart=cartFor(req.user.id);
  if(!cart.length) return res.status(400).json({error:'Cart is empty'});
  const subtotal=cart.reduce((sum,i)=>sum+(products.find(p=>p.id===i.productId)?.price||0)*i.quantity,0);
  res.json({valid:true,subtotal,estimatedTax:subtotal*.0825,fulfillment:['Pickup','Delivery','Shipping']});
});
app.post('/api/checkout/submit',auth,(req,res)=>{
  const {address,fulfillment='Pickup',paymentMethod='test-card'}=req.body;
  if(!address?.trim()) return res.status(400).json({error:'A delivery or pickup address is required'});
  const idempotency=req.headers['idempotency-key'];
  if(idempotency&&orders.has(idempotency)) return res.json(orders.get(idempotency));
  const cart=cartFor(req.user.id);
  if(!cart.length) return res.status(400).json({error:'Cart is empty'});
  for(const item of cart){ const p=products.find(p=>p.id===item.productId); if(!p||item.quantity>p.stock) return res.status(409).json({error:`${p?.name||'An item'} is no longer available`}); }
  const subtotal=cart.reduce((sum,i)=>sum+(products.find(p=>p.id===i.productId).price*i.quantity),0);
  const order={id:`MKT-${Date.now().toString().slice(-8)}`,customerId:req.user.id,status:'Confirmed',fulfillment,address,subtotal,tax:subtotal*.0825,total:subtotal*1.0825,paymentMethod,items:cart.map(i=>({...i,product:products.find(p=>p.id===i.productId)})),createdAt:new Date().toISOString(),events:[{status:'Confirmed',at:new Date().toISOString()}]};
  orders.set(order.id,order);
  if(idempotency) orders.set(idempotency,order);
  carts.set(req.user.id,[]);
  res.status(201).json(order);
});
app.get('/api/orders',auth,(req,res)=>{
  const customerOrders=[...orders.values()].filter(o=>o.customerId===req.user.id);
  res.json({items:customerOrders});
});
app.get('/api/orders/:id',(req,res)=>{
  const order=[...orders.values()].find(o=>o.id===req.params.id);
  if(!order) return res.status(404).json({error:'Order not found'});
  res.json(order);
});
app.post('/api/orders/:id/cancel',auth,(req,res)=>{
  const order=[...orders.values()].find(o=>o.id===req.params.id&&o.customerId===req.user.id);
  if(!order) return res.status(404).json({error:'Order not found'});
  if(['Delivered','Cancelled'].includes(order.status)) return res.status(409).json({error:'This order can no longer be cancelled'});
  order.status='Cancelled'; order.events.push({status:'Cancelled',at:new Date().toISOString()});
  res.json(order);
});
app.post('/api/notifications',(req,res)=>res.status(201).json({sent:true,message:req.body.message||'Notification queued'}));

app.get('/api/admin/stats',auth,adminOnly,(req,res)=>{
  const allOrders=[...orders.values()].filter(o=>o.id?.startsWith('MKT-'));
  res.json({
    users:users.length,
    products:products.length,
    orders:allOrders.length,
    revenue:allOrders.filter(o=>o.status!=='Cancelled').reduce((sum,o)=>sum+o.total,0),
    orderItems:allOrders.map(o=>({id:o.id,status:o.status,total:o.total,fulfillment:o.fulfillment,customer:o.customerId}))
  });
});

const clientDist=path.join(__dirname,'..','client','dist');
if(fs.existsSync(clientDist)){
  app.use(express.static(clientDist));
  app.use((req,res,next)=>{
    if(req.method==='GET'&&req.accepts('html')&&!req.path.startsWith('/api/')){
      return res.sendFile(path.join(clientDist,'index.html'));
    }
    next();
  });
}

const PORT=process.env.PORT||5000;
async function start(){
  await loadPublicCatalog();
  if(process.env.MONGO_URI){
    try{await mongoose.connect(process.env.MONGO_URI);console.log('MongoDB connected');}catch(e){console.warn('MongoDB unavailable; using memory:',e.message);}
  }
  app.listen(PORT,()=>console.log(`Marketly API listening on http://localhost:${PORT}`));
}
start();
