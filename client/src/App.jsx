import { useEffect, useMemo, useState } from 'react';
import './App.css';

const API = '/api';
const departments = [
  ['Grocery','🍎'],['Fashion','👕'],['Electronics','💻'],['Home & Tools','🏠'],['Beauty','💄'],
  ['Pharmacy','💊'],['Toys','🧸'],['Pets','🐾'],['Baby','🍼'],['Auto','🚗'],['Household','🧺'],['Rollbacks','🏷️']
];
const destinationTabs=[
  ['Rollbacks & More','rollback'],['Pharmacy','pharmacy'],['Holiday Shop','holiday'],
  ['Get It Fast','fast'],['Gifting','gifting'],['Toys','toys'],['New Arrivals','new'],
  ['Trending','trending'],['Meals Made Easy','meals'],['Only at Marketly','brand']
];
const departmentMenu=[
  'All Departments','Rollbacks & More','Grocery','Clothing, Shoes & Accessories','Baby',
  'Pharmacy, Health & Wellness','Home, Garden & Tools','Electronics','Gaming & Movies',
  'Auto & Tires','Personal Care','Beauty','Toys & Outdoor Play','Household Essentials','Pets',
  'Arts & Crafts','Seasonal','Patio & Garden'
];
const categoryRail=[
  ['Household','🧺'],['Fashion','👜'],['Beauty','🧴'],['Home','🏡'],['Personal Care','🧼'],
  ['Tech','🖥️'],['Toys','🧸'],['Wellness','🥗'],['Auto','🚗'],['Baby','🍼'],['Pets','🐕'],['Arts & Crafts','🎨']
];
const departmentCategoryMap={
  'All Departments':'',
  'Rollbacks & More':'',
  'Grocery':'Grocery',
  'Clothing, Shoes & Accessories':'Fashion',
  'Baby':'Grocery',
  'Pharmacy, Health & Wellness':'Beauty',
  'Home, Garden & Tools':'Home & Tools',
  'Electronics':'Electronics',
  'Gaming & Movies':'Electronics',
  'Auto & Tires':'Auto',
  'Personal Care':'Beauty',
  'Beauty':'Beauty',
  'Toys & Outdoor Play':'Toys',
  'Household Essentials':'Household',
  'Pets':'Pets',
  'Arts & Crafts':'Toys',
  'Seasonal':'',
  'Patio & Garden':'Home & Tools'
};
const promotionSlides=[
  {
    eyebrow:'Toys that top their list',
    title:'Toys that top their list',
    copy:'Shop now',
    image:'https://images.unsplash.com/photo-1543589077-47d81606c1bf?auto=format&fit=crop&w=1200&q=85'
  },
  {
    eyebrow:'',
    title:'Seasonal touches for your home',
    copy:'Shop now',
    image:'https://images.unsplash.com/photo-1572720350173-2b3fe6e1a0f0?auto=format&fit=crop&w=1200&q=90'
  },
  {
    eyebrow:'The merriest house',
    title:'Spectacular outdoor decor',
    copy:'Shop now',
    image:'https://images.unsplash.com/photo-1603793303277-ed67787545e5?auto=format&fit=crop&w=1200&q=90'
  },
  {
    eyebrow:'Ask Sparkly',
    title:'Need gift ideas?',
    copy:'Shop now',
    image:'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1200&q=90'
  },
  {
    eyebrow:'Beauty made easy',
    title:'Stock up on your favorites',
    copy:'Shop now',
    image:'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1200&q=90'
  },
  {
    eyebrow:'Fresh finds',
    title:'Meals made simple',
    copy:'Shop groceries',
    image:'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=90'
  },
  {
    eyebrow:'Tech for every day',
    title:'Smart upgrades, better value',
    copy:'Shop electronics',
    image:'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1200&q=90'
  },
  {
    eyebrow:'Home refresh',
    title:'Make every room feel new',
    copy:'Shop home',
    image:'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=90'
  },
];

function App(){
  const [products,setProducts]=useState([]);
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('');
  const [sort,setSort]=useState('');
  const [cart,setCart]=useState([]);
  const [wishlist,setWishlist]=useState([]);
  const [orders,setOrders]=useState([]);
  const [token,setToken]=useState(localStorage.getItem('marketly-token')||'');
  const [user,setUser]=useState(JSON.parse(localStorage.getItem('marketly-user')||'null'));
  const [modal,setModal]=useState(null);
  const [authMode,setAuthMode]=useState('login');
  const [message,setMessage]=useState('');
  const [checkout,setCheckout]=useState({address:'',fulfillment:'Delivery',payment:'Test card',cardName:'',cardNumber:'',expiry:'',cvv:''});
  const [adminStats,setAdminStats]=useState(null);
  const [location,setLocation]=useState('Sacramento, CA');
  const [promotionIndex,setPromotionIndex]=useState(0);
  const [menuOpen,setMenuOpen]=useState('');
  const [feedbackVisible,setFeedbackVisible]=useState(true);

  async function request(path,options={}){
    const headers={'Content-Type':'application/json',...(options.headers||{})};
    if(token) headers.Authorization=`Bearer ${token}`;
    const res=await fetch(API+path,{...options,headers});
    const data=await res.json();
    if(!res.ok) throw new Error(data.error||'Request failed');
    return data;
  }
  async function loadProducts(nextQuery=query,nextCategory=category,nextSort=sort){
    const params=new URLSearchParams();
    if(nextQuery) params.set('q',nextQuery);
    if(nextCategory) params.set('category',nextCategory);
    if(nextSort) params.set('sort',nextSort);
    const data=await request('/products?'+params);
    setProducts(data.items);
  }
  async function refreshCustomer(){
    if(!token) return;
    try{
      const [cartData,wishData,orderData]=await Promise.all([request('/cart'),request('/wishlist'),request('/orders')]);
      setCart(cartData.items); setWishlist(wishData.items); setOrders(orderData.items);
    }catch{ setToken(''); setUser(null); localStorage.removeItem('marketly-token'); localStorage.removeItem('marketly-user'); }
  }
  useEffect(()=>{loadProducts().catch(()=>setMessage('API is unavailable'));},[]);
  useEffect(()=>{refreshCustomer();},[token]);
  useEffect(()=>{
    const timer=window.setInterval(()=>setPromotionIndex(v=>(v+1)%promotionSlides.length),5000);
    return ()=>window.clearInterval(timer);
  },[]);
  useEffect(()=>{
    if(!menuOpen) return;
    const closeMenu=(event)=>{
      if(!event.target.closest('.departments')) setMenuOpen('');
    };
    const closeOnEscape=(event)=>{
      if(event.key==='Escape') setMenuOpen('');
    };
    document.addEventListener('pointerdown',closeMenu);
    document.addEventListener('keydown',closeOnEscape);
    return ()=>{
      document.removeEventListener('pointerdown',closeMenu);
      document.removeEventListener('keydown',closeOnEscape);
    };
  },[menuOpen]);

  const cartCount=cart.reduce((n,i)=>n+i.quantity,0);
  const cartTotal=cart.reduce((n,i)=>n+(i.product?.price||0)*i.quantity,0);
  const wishIds=useMemo(()=>new Set(wishlist.map(p=>p.id)),[wishlist]);

  function selectDepartment(name){
    const mapped=name==='Electronics'?'Electronics':
      name==='Home & Tools'?'Home & Tools':
      name==='Fashion'?'Fashion':
      name==='Beauty'?'Beauty':
      name==='Pharmacy'?'Beauty':
      name==='Toys'?'Toys':
      name==='Pets'?'Pets':
      name==='Household'?'Household':
      name==='Rollbacks'?'':name;
    setCategory(mapped);
    setQuery('');
    loadProducts('',mapped,sort).catch(e=>setMessage(e.message));
  }
  function openDestination(name,type){
    setMenuOpen('');
    setModal(null);
    setQuery('');
    const categoryMap={rollback:'',pharmacy:'Beauty',holiday:'',fast:'Electronics',gifting:'Beauty',toys:'Toys',new:'',trending:'',meals:'Grocery',brand:''};
    const mapped=categoryMap[type]||'';
    setCategory(mapped);
    const sortMode=type==='rollback'?'price-low':type==='trending'?'rating':sort;
    setSort(sortMode);
    loadProducts('',mapped,sortMode).catch(e=>setMessage(e.message));
    window.scrollTo({top:document.querySelector('.category-strip')?.offsetTop||0,behavior:'smooth'});
  }
  async function addToCart(product){
    if(!token){setModal('auth');setAuthMode('login');return;}
    try{const data=await request('/cart/items',{method:'POST',body:JSON.stringify({productId:product.id,quantity:1})});setCart(data.items);setMessage(`${product.name} added to cart`);}catch(e){setMessage(e.message);}
  }
  async function buyNow(product){
    if(!token){setModal('auth');setAuthMode('login');setMessage('Sign in to buy');return;}
    try{
      const data=await request('/cart/items',{method:'POST',body:JSON.stringify({productId:product.id,quantity:1})});
      setCart(data.items);
      setModal('cart');
    }catch(e){setMessage(e.message);}
  }
  async function toggleWishlist(product){
    if(!token){setModal('auth');setAuthMode('login');return;}
    try{
      const data=wishIds.has(product.id)?await request(`/wishlist/${product.id}`,{method:'DELETE'}):await request(`/wishlist/${product.id}`,{method:'POST'});
      setWishlist(data.items);setMessage(wishIds.has(product.id)?'Removed from My Items':'Saved to My Items');
    }catch(e){setMessage(e.message);}
  }
  async function updateCart(productId,quantity){
    try{const data=await request(`/cart/items/${productId}`,{method:'PATCH',body:JSON.stringify({quantity})});setCart(data.items);}catch(e){setMessage(e.message);}
  }
  async function submitAuth(e){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    const body=Object.fromEntries(form.entries());
    try{
      const data=await request(`/auth/${authMode==='login'?'login':'register'}`,{method:'POST',body:JSON.stringify(body)});
      setToken(data.token);setUser(data.user);
      localStorage.setItem('marketly-token',data.token);localStorage.setItem('marketly-user',JSON.stringify(data.user));
      setModal(null);setMessage(authMode==='login'?`Welcome back, ${data.user.name}`:`Account created for ${data.user.name}`);
    }catch(e){setMessage(e.message);}
  }
  async function placeOrder(e){
    e.preventDefault();
    if(!token){setModal('auth');setAuthMode('login');setMessage('Sign in before placing an order');return;}
    if(!checkout.address.trim()){setMessage('Enter an address or pickup location');return;}
    if(!cart.length){setModal('cart');setMessage('Your cart is empty');return;}
    if(checkout.payment==='Test card'){
      if(!checkout.cardName.trim()||!/^\d{16}$/.test(checkout.cardNumber.replace(/\s/g,''))||!/^\d{2}\/\d{2}$/.test(checkout.expiry)||!/^\d{3,4}$/.test(checkout.cvv)){
        setMessage('Enter test card name, 16-digit number, MM/YY expiry and CVV');
        return;
      }
    }
    try{
      const validation=await request('/checkout/validate',{method:'POST'});
      if(!validation.valid) throw new Error('Checkout validation failed');
      const order=await request('/checkout/submit',{method:'POST',headers:{'Idempotency-Key':`client-${Date.now()}-${user.id}`},body:JSON.stringify(checkout)});
      setCart([]);setOrders(v=>[order,...v]);setModal({type:'order'});setCheckout(v=>({...v,address:''}));
    }catch(e){setMessage(e.message);}
  }
  async function cancelOrder(id){
    try{const order=await request(`/orders/${id}/cancel`,{method:'POST'});setOrders(v=>v.map(o=>o.id===id?order:o));setMessage(`Order ${id} cancelled`);}catch(e){setMessage(e.message);}
  }

  async function openAdmin(){
    try{
      setAdminStats(await request('/admin/stats'));
      setModal('admin');
    }catch(e){
      setMessage(e.message);
    }
  }

  async function submitFeedback(e){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    try{
      await request('/feedback',{method:'POST',body:JSON.stringify({message:form.get('message'),rating:Number(form.get('rating'))})});
      setModal(null);
      setMessage('Thank you for your feedback');
    }catch(error){setMessage(error.message);}
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={()=>{setCategory('');setQuery('');loadProducts('','',sort)}} aria-label="Marketly home"><img className="brand-spark" src="/marketly-symbol.svg" alt="" /><span>marketly</span></button>
        <button className="location" onClick={()=>setModal('location')}><span>📍</span><span><small>How do you want your items?</small><strong>{location}</strong></span></button>
        <form className="search" onSubmit={e=>{e.preventDefault();setCategory('');loadProducts(query,'',sort)}}><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search everything" aria-label="Search"/><button aria-label="Submit search">⌕</button></form>
        <button className="header-action" onClick={()=>setModal(user?'account':'auth')}><span>♙</span><span><small>{user?'Hi, '+user.name.split(' ')[0]: 'Sign In'}</small><strong>Account</strong></span></button>
        <button className="header-action" onClick={()=>setModal('orders')}><span>♡</span><span><small>Saved</small><strong>My Items</strong></span></button>
        <button className="cart-button" onClick={()=>setModal('cart')}><span className="cart-badge">{cartCount}</span><span>🛒</span><strong>Cart</strong></button>
      </header>

      <nav className="departments" aria-label="Departments">
        <button onClick={()=>setMenuOpen(v=>v==='departments'?'' :'departments')}>☰ Departments <span aria-hidden="true">⌄</span></button>
        <button onClick={()=>setMenuOpen(v=>v==='services'?'' :'services')}>Services <span aria-hidden="true">⌄</span></button>
        {destinationTabs.map(([name,type])=><button key={type} onClick={()=>openDestination(name,type)}>{name}</button>)}
        {menuOpen==='departments'&&<div className="mega-menu departments-menu"><div className="mega-menu-title">Shop departments</div>{departmentMenu.map(name=><button key={name} onClick={()=>{setMenuOpen('');const mapped=departmentCategoryMap[name]||'';setCategory(mapped);loadProducts('',mapped,sort).catch(e=>setMessage(e.message));}}>{name}</button>)}</div>}
        {menuOpen==='services'&&<div className="mega-menu services-menu"><div className="mega-menu-title">Popular services</div>{['Auto Care','Pharmacy','Vision & Optical','Financial Services','Registry','Photo Services','Protection Plans','Walmart Business'].map(name=><button key={name} onClick={()=>{setMenuOpen('');setModal({type:'destination',name,destinationType:'service'})}}><span>✦</span>{name}</button>)}</div>}
      </nav>

      <main>
        <section className="promotion-carousel" aria-label="Featured promotions">
          <div className="promotion-track">
            {Array.from({length:4},(_,position)=>{
              const slideIndex=(promotionIndex+position)%promotionSlides.length;
              const slide=promotionSlides[slideIndex];
              return (
                <article className={`promotion-card promotion-position-${position}`} key={`${slide.title}-${promotionIndex}`}>
                  <img src={slide.image} alt="" />
                  <div className="promotion-copy">
                    <small>{slide.eyebrow}</small>
                    <h1>{slide.title}</h1>
                    <p>{slide.copy}</p>
                    <button onClick={()=>{setCategory('');loadProducts('', '', sort)}}>Shop now</button>
                  </div>
                </article>
              );
            })}
          </div>
          <button className="carousel-arrow carousel-prev" aria-label="Previous promotion" onClick={()=>setPromotionIndex(v=>(v-1+promotionSlides.length)%promotionSlides.length)}>‹</button>
          <button className="carousel-arrow carousel-next" aria-label="Next promotion" onClick={()=>setPromotionIndex(v=>(v+1)%promotionSlides.length)}>›</button>
          <div className="carousel-dots" aria-label="Promotion position">
            {promotionSlides.map((slide,index)=><button key={slide.title} className={index===promotionIndex?'active':''} aria-label={`Show promotion ${index+1}`} onClick={()=>setPromotionIndex(index)}/>)}
          </div>
          <div className="carousel-progress" key={promotionIndex} aria-hidden="true" />
        </section>

        <section className="category-strip" aria-label="Shop by category">
          <button className="category-back" aria-label="Previous categories" onClick={e=>e.currentTarget.parentElement.scrollBy({left:-600,behavior:'smooth'})}>‹</button>
          {categoryRail.map(([name,icon])=><button className="category-item" key={name} onClick={()=>selectDepartment(name)}><span>{icon}</span><strong>{name}</strong></button>)}
          <button className="category-next" aria-label="Next categories" onClick={e=>e.currentTarget.parentElement.scrollBy({left:600,behavior:'smooth'})}>›</button>
        </section>

        <section className="quick-grid" aria-label="Popular departments">
          {departments.slice(0,6).map(([name,icon])=><button key={name} onClick={()=>selectDepartment(name)}><span className="quick-icon">{icon}</span><strong>{name}</strong><small>Shop now →</small></button>)}
        </section>

        <section className="catalog">
          <div className="catalog-head"><div><span className="eyebrow">Featured for you</span><h2>{category||'Today’s picks'}</h2><small className="catalog-source">Catalog source: public API • Walmart private APIs are not used</small></div><label>Sort <select value={sort} onChange={e=>{setSort(e.target.value);loadProducts(query,category,e.target.value)}}><option value="">Recommended</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="rating">Top rated</option></select></label></div>
          {category&&<button className="clear-filter" onClick={()=>{setCategory('');loadProducts(query,'',sort)}}>Clear filter ×</button>}
          <div className="product-grid">
            {products.map(p=><article className="product-card" key={p.id}>
              <button className={`wish ${wishIds.has(p.id)?'active':''}`} onClick={()=>toggleWishlist(p)} aria-label="Save item">{wishIds.has(p.id)?'♥':'♡'}</button>
              {p.badge&&<span className="badge">{p.badge}</span>}
              <button className="product-image" onClick={()=>setModal({type:'product',product:p})} aria-label={`View ${p.name}`}>{p.image?<img src={p.image} alt={p.name} loading="lazy"/>:<span>{p.emoji}</span>}</button>
              <div className="product-info"><div className="price"><strong>${p.price.toFixed(2)}</strong>{p.originalPrice&&<del>${p.originalPrice.toFixed(2)}</del>}</div><div className="rating">★ {p.rating} <span>({p.reviews})</span></div><button className="product-name" onClick={()=>setModal({type:'product',product:p})}>{p.name}</button><button className="add" onClick={()=>addToCart(p)}>Add to cart</button></div>
            </article>)}
          </div>
          {!products.length&&<div className="empty"><span>🔎</span><h3>No matches found</h3><p>Try another search or clear the department filter.</p></div>}
        </section>

        <section className="service-strip">
          <button onClick={()=>openDestination('Get It Fast','fast')}><span>🚚</span><div><strong>Fast delivery</strong><small>Get it when you need it</small></div></button>
          <button onClick={()=>setModal('location')}><span>🛍️</span><div><strong>Free store pickup</strong><small>Ready for pickup today</small></div></button>
          <button onClick={()=>setModal('checkout')}><span>💳</span><div><strong>Easy checkout</strong><small>Secure test payments</small></div></button>
        </section>
        {feedbackVisible&&<section className="feedback-band">
          <div><strong>What did you think? Rate this item</strong><button aria-label="Close feedback" onClick={()=>setFeedbackVisible(false)}>×</button></div>
          <p>We’d love to hear what you think!</p>
          <button className="feedback-button" onClick={()=>setModal('feedback')}>Give feedback</button>
        </section>}
        <section className="bottom-featured" aria-label="Featured for you">
          <h2>FEATURED FOR YOU</h2>
          <div className="bottom-featured-grid">
            {[
              ['Grocery','🍎'],['Fashion','👕'],['Electronics','💻'],['Home & Tools','🏠'],['Beauty','💄'],['Pharmacy','💊']
            ].map(([name,icon])=><button key={name} onClick={()=>selectDepartment(name)}><span>{icon}</span><strong>{name}</strong><small>Shop now →</small></button>)}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <nav className="footer-links" aria-label="Footer">
          <button onClick={()=>setModal('departments')}>All Departments</button>
          <button onClick={()=>setModal('services')}>Services</button>
          <button onClick={()=>setModal('help')}>Help</button>
          <button onClick={()=>setModal('returns')}>Returns</button>
          <button onClick={()=>setModal('feedback')}>Feedback</button>
          <button onClick={()=>setModal('privacy')}>Privacy Notice</button>
          <button onClick={()=>setModal('privacy')}>Terms of Use</button>
          <button onClick={()=>setModal('privacy')}>Accessibility</button>
        </nav>
        <p>© 2026 Marketly. Original retail re-engineering prototype. Catalog data is provided by a public demo API.</p>
      </footer>

      {modal&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null)}}><section className={`modal ${typeof modal==='object'?'wide':''}`}>
        <button className="modal-close" onClick={()=>setModal(null)}>×</button>
        {modal==='cart'&&<><h2>Your cart <small>{cartCount} items</small></h2>{cart.length?cart.map(i=><div className="cart-row" key={i.productId}><span className="mini">{i.product.image?<img src={i.product.image} alt="" />:<b>{i.product.emoji}</b>}</span><div><strong>{i.product.name}</strong><small>${i.product.price.toFixed(2)} each</small><div className="quantity"><button onClick={()=>updateCart(i.productId,i.quantity-1)}>−</button><span>{i.quantity}</span><button onClick={()=>updateCart(i.productId,i.quantity+1)}>+</button></div></div><b>${(i.product.price*i.quantity).toFixed(2)}</b></div>):<div className="empty"><span>🛒</span><h3>Your cart is empty</h3></div>}<div className="cart-total"><span>Subtotal</span><strong>${cartTotal.toFixed(2)}</strong></div><button className="primary" disabled={!cart.length} onClick={()=>setModal('checkout')}>Continue to checkout</button></>}
        {modal==='auth'&&<><h2>{authMode==='login'?'Sign in':'Create account'}</h2><form className="auth-form" onSubmit={submitAuth}>{authMode==='register'&&<label>Name<input name="name" required/></label>}<label>Email<input name="email" type="email" required/></label><label>Password<input name="password" type="password" minLength="6" required/></label><button className="primary">{authMode==='login'?'Sign in':'Create account'}</button></form><button className="link" onClick={()=>setAuthMode(authMode==='login'? 'register':'login')}>{authMode==='login'?'Create a new account':'Already have an account? Sign in'}</button></>}
        {modal==='checkout'&&<><h2>Checkout</h2><form className="checkout-form" onSubmit={placeOrder}><label>Address or pickup location<textarea required value={checkout.address} onChange={e=>setCheckout(v=>({...v,address:e.target.value}))}/></label><fieldset><legend>Fulfillment</legend>{['Delivery','Pickup','Shipping'].map(v=><label className="radio" key={v}><input type="radio" name="fulfillment" checked={checkout.fulfillment===v} onChange={()=>setCheckout(x=>({...x,fulfillment:v}))}/>{v}</label>)}</fieldset><label>Test payment<select value={checkout.payment} onChange={e=>setCheckout(v=>({...v,payment:e.target.value}))}><option>Test card</option><option>Test wallet</option></select></label>{checkout.payment==='Test card'&&<div className="payment-fields"><label>Name on card<input value={checkout.cardName} onChange={e=>setCheckout(v=>({...v,cardName:e.target.value}))} placeholder="Test Customer" autoComplete="off"/></label><label>Card number<input value={checkout.cardNumber} onChange={e=>setCheckout(v=>({...v,cardNumber:e.target.value.replace(/[^\d ]/g,'').slice(0,19)}))} placeholder="4242 4242 4242 4242" inputMode="numeric" autoComplete="off"/></label><div><label>Expiry<input value={checkout.expiry} onChange={e=>setCheckout(v=>({...v,expiry:e.target.value.slice(0,5)}))} placeholder="12/30" autoComplete="off"/></label><label>CVV<input value={checkout.cvv} onChange={e=>setCheckout(v=>({...v,cvv:e.target.value.replace(/\D/g,'').slice(0,4)}))} placeholder="123" inputMode="numeric" autoComplete="off"/></label></div><small>Demo only. Never enter real payment information.</small></div>}<div className="cart-total"><span>Total</span><strong>${(cartTotal*1.0825).toFixed(2)}</strong></div><button className="primary">Place test order</button></form></>}
        {modal==='orders'&&<><h2>{user?'My Items & Orders':'Saved items'}</h2>{wishlist.length?<div className="saved-grid">{wishlist.map(p=><div className="saved" key={p.id}><span>{p.emoji}</span><strong>{p.name}</strong><button onClick={()=>addToCart(p)}>Add to cart</button></div>)}</div>:<p>No saved items yet.</p>}{user&&<><h3>Orders</h3>{orders.length?orders.map(o=><div className="order" key={o.id}><div><strong>{o.id}</strong><small>{o.status} · {o.fulfillment}</small></div><b>${o.total.toFixed(2)}</b>{o.status==='Confirmed'&&<button onClick={()=>cancelOrder(o.id)}>Cancel</button>}</div>):<p>No orders yet.</p>}</>}</>}
        {modal==='account'&&<><h2>Account</h2><div className="account-card"><span>♙</span><div><strong>{user.name}</strong><small>{user.email}</small></div></div>{user.role==='admin'&&<button className="primary" onClick={openAdmin}>Open admin dashboard</button>}<button className="primary account-signout" onClick={()=>{setToken('');setUser(null);setCart([]);setWishlist([]);setOrders([]);localStorage.clear();setModal(null)}}>Sign out</button></>}
        {modal==='departments'&&<><h2>Departments</h2><div className="department-grid">{departments.map(([name,icon])=><button key={name} onClick={()=>{selectDepartment(name);setModal(null)}}><span>{icon}</span>{name}</button>)}</div></>}
        {modal==='services'&&<><h2>Services</h2><div className="department-grid">{['Auto Care','Pharmacy','Vision & Optical','Financial Services','Registry','Photo Services','Protection Plans','Walmart Business'].map(name=><button key={name} onClick={()=>setModal({type:'destination',name,destinationType:'service'})}><span>✦</span>{name}</button>)}</div></>}
        {modal==='location'&&<><h2>Shopping location</h2><form className="auth-form" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);setLocation(data.get('location'));setModal(null);setMessage(`Shopping location set to ${data.get('location')}`)}}><label>Address or ZIP code<input name="location" defaultValue={location} required/></label><button className="primary">Use this location</button></form></>}
        {modal==='help'&&<><h2>Help Center</h2><p>For account, cart, checkout, delivery or order questions, sign in and open My Items &amp; Orders.</p><button className="primary" onClick={()=>setModal(user?'orders':'auth')}>Open order support</button></>}
        {modal==='returns'&&<><h2>Returns</h2>{user?<form className="auth-form" onSubmit={async e=>{e.preventDefault();const data=new FormData(e.currentTarget);try{const result=await request('/returns/eligibility',{method:'POST',body:JSON.stringify({orderId:data.get('orderId')})});setMessage(result.eligible?'Your return request can be started':'This order is not eligible for return');}catch(error){setMessage(error.message)}}}><label>Order ID<input name="orderId" required placeholder="MKT-..."/></label><button className="primary">Check eligibility</button></form>:<p>Sign in to check return eligibility for an order.</p>}<button className="link" onClick={()=>setModal(user?null:'auth')}>{user?'Close':'Sign in'}</button></>}
        {modal==='feedback'&&<><h2>Website feedback</h2><form className="auth-form" onSubmit={submitFeedback}><label>Rating<select name="rating" defaultValue="5"><option value="5">5 - Excellent</option><option value="4">4 - Good</option><option value="3">3 - Average</option><option value="2">2 - Poor</option><option value="1">1 - Very poor</option></select></label><label>Comment<textarea name="message" required/></label><button className="primary">Submit feedback</button></form></>}
        {modal==='privacy'&&<><h2>Privacy notice</h2><p>This prototype stores demo account, cart and order data only for the active server session. Do not enter real payment, medical or confidential information.</p></>}
        {modal==='admin'&&adminStats&&<><h2>Administrator Dashboard</h2><div className="admin-grid"><div><strong>{adminStats.users}</strong><span>Users</span></div><div><strong>{adminStats.products}</strong><span>Products</span></div><div><strong>{adminStats.orders}</strong><span>Orders</span></div><div><strong>${adminStats.revenue.toFixed(2)}</strong><span>Revenue</span></div></div><h3>Recent orders</h3><div className="admin-list">{adminStats.orderItems.map(order=><div key={order.id}><strong>{order.id}</strong><span>{order.status} · {order.fulfillment}</span><b>${order.total.toFixed(2)}</b></div>)}</div></>}
        {typeof modal==='object'&&modal.type==='destination'&&<><h2>{modal.name}</h2><p>Browse the featured selection below or search for a specific item.</p><div className="destination-actions"><button className="primary" onClick={()=>{setModal(null);loadProducts('', '', sort)}}>Browse available products</button><button className="secondary" onClick={()=>setModal(null)}>Continue shopping</button></div></>}
        {typeof modal==='object'&&modal.type==='product'&&<><div className="detail"><div className="detail-image">{modal.product.image?<img src={modal.product.image} alt={modal.product.name}/>:modal.product.emoji}</div><div><span className="badge">{modal.product.badge}</span><h2>{modal.product.name}</h2><div className="detail-price">${modal.product.price.toFixed(2)}</div><div className="rating">★ {modal.product.rating} <span>({modal.product.reviews} reviews)</span></div><p>{modal.product.description}</p><p><strong>Brand:</strong> {modal.product.brand}</p><p>{modal.product.stock>0?`${modal.product.stock} in stock near Sacramento`:'Currently unavailable'}</p><div className="detail-actions"><button className="primary" onClick={()=>addToCart(modal.product)}>Add to cart</button><button className="secondary" onClick={()=>buyNow(modal.product)}>Buy now</button></div></div></div></>}
        {typeof modal==='object'&&modal.type==='order'&&<><div className="confirmation"><span>✓</span><h2>Order placed</h2><p>Your test order was confirmed successfully.</p><button className="primary" onClick={()=>setModal('orders')}>View orders</button></div></>}
      </section></div>}
      {message&&<button className="toast" onClick={()=>setMessage('')}>{message}<span>×</span></button>}
    </div>
  );
}
export default App;
