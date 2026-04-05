"use client";
import Link from 'next/link';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Suspense, useEffect, useState, useRef } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, getDocs } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { useToast } from '../lib/ToastContext';
import { getTranslation } from '../lib/translations';

const ADMIN_EMAIL = "adminaapnexa@gmail.com";

function NavbarContent() {
  const router = useRouter();
  const { addToast } = useToast();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [cartCount, setCartCount] = useState(0);
  const [cartItems, setCartItems] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [user, setUser] = useState(null);
  const [navHidden, setNavHidden] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const lastScrollY = useRef(0);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const accountRef = useRef(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreRef = useRef(null);
  const [lang, setLang] = useState('en');

  useEffect(() => {
    const updateLang = () => setLang(localStorage.getItem('aapnexa_lang') || 'en');
    updateLang();
    window.addEventListener('lang_changed', updateLang);
    return () => window.removeEventListener('lang_changed', updateLang);
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [allProductsCache, setAllProductsCache] = useState([]);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchWrapperRef = useRef(null);

  // Fetch products for search cache on mount
  useEffect(() => {
    const fetchAllProducts = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'products'));
        const products = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setAllProductsCache(products);
      } catch (err) { console.error("Search cache error:", err); }
    };
    fetchAllProducts();
  }, []);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const y = window.scrollY;
          setNavScrolled(y > 10);
          if (y > lastScrollY.current && y > 80) { setNavHidden(true); } else { setNavHidden(false); }
          lastScrollY.current = y;
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target)) { setIsSearchFocused(false); }
      if (accountRef.current && !accountRef.current.contains(e.target)) { setShowAccountMenu(false); }
      if (moreRef.current && !moreRef.current.contains(e.target)) { setShowMoreMenu(false); }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => { setUser(currentUser); });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleCartUpdate = () => {
      const cart = JSON.parse(localStorage.getItem('aapnexa_cart')) || [];
      setCartCount(cart.reduce((acc, item) => acc + item.quantity, 0));
      setCartItems(cart);
    };
    handleCartUpdate();
    window.addEventListener('cart_updated', handleCartUpdate);
    return () => window.removeEventListener('cart_updated', handleCartUpdate);
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    setShowAccountMenu(false);
    router.push('/');
  };

  const handleRemoveItem = (index) => {
    const newItems = [...cartItems];
    newItems.splice(index, 1);
    localStorage.setItem('aapnexa_cart', JSON.stringify(newItems));
    window.dispatchEvent(new Event('cart_updated'));
  };

  const handleCheckoutViaWhatsApp = () => {
    if (cartItems.length === 0) return;
    let billText = `*Aapnexa Cart Checkout*\n\n`;
    let subtotal = 0;
    cartItems.forEach((item, i) => {
      billText += `${i+1}. ${item.name} - ${item.quantity} x ₹${item.price}\n`;
      subtotal += (item.quantity * parseFloat(item.price));
    });
    billText += `\n*Total Amount:* ₹${subtotal.toLocaleString('en-IN')}`;
    window.location.href = `https://wa.me/919608751759?text=${encodeURIComponent(billText)}`;
  };

  const cartTotal = cartItems.reduce((acc, item) => acc + (parseFloat(item.price) * item.quantity), 0);

  // Filter products based on search query with Smart Gender Detection
  const getFilteredProducts = () => {
    const query = searchQuery.trim().toLowerCase();
    if (query.length === 0) return [];

    const colors = ['black', 'white', 'red', 'blue', 'green', 'yellow', 'pink', 'grey', 'gray', 'purple', 'orange', 'brown', 'navy'];
    let genderFilter = null;
    let cleanQuery = query;
    let colorFilter = null;
    
    // Detect Color Keywords
    for (const c of colors) {
      if (query.includes(c)) {
        colorFilter = c;
        cleanQuery = cleanQuery.replace(new RegExp(`for\\s+${c}|${c}`, 'g'), '').trim();
        break;
      }
    }

    if (query.includes('women') || query.includes('woman') || query.includes('lady') || query.includes('girl') || query.includes('female')) {
      genderFilter = 'women';
      cleanQuery = cleanQuery.replace(/women|woman|for\s+women|for\s+woman|lady|girl|female/g, '').trim();
    } else if (query.includes('men') || query.includes('man') || query.includes('male') || query.includes('boy') || query.includes('guy')) {
      genderFilter = 'men';
      cleanQuery = cleanQuery.replace(/men|man|for\s+men|for\s+man|male|boy|guy/g, '').trim();
    }

    return allProductsCache.filter(p => {
      const nameMatch = cleanQuery === '' || (p.name && p.name.toLowerCase().includes(cleanQuery));
      const genderMatch = !genderFilter || p.gender === genderFilter || p.gender === 'unisex';
      const colorMatch = !colorFilter || 
        (p.name && p.name.toLowerCase().includes(colorFilter)) || 
        (p.searchColors && p.searchColors.toLowerCase().includes(colorFilter)) ||
        (p.colors && p.colors.some(col => col.name.toLowerCase().includes(colorFilter)));
      return nameMatch && genderMatch && colorMatch;
    }).slice(0, 8);
  };

  const filteredProducts = getFilteredProducts();

  return (
    <div className="">
      {/* Mobile Sidebar Overlay */}
      {showSidebar && (
        <div 
          onClick={() => setShowSidebar(false)} 
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 5000, backdropFilter: 'blur(2px)' }} 
        />
      )}
      
      {/* Mobile sidebar content */}
      <div style={{
        position: 'fixed', top: 0, left: 0, bottom: 0,
        width: 280, background: '#fff', zIndex: 5001,
        transform: showSidebar ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: '10px 0 30px rgba(0,0,0,0.1)',
        overflowY: 'auto'
      }}>
        <div style={{ background: '#2874f0', padding: '24px 16px', color: '#fff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 15 }}>
            <i className="fa-solid fa-circle-user" style={{ fontSize: 32 }}></i>
            <span style={{ fontWeight: 800, fontSize: 16 }}>{user ? `Hello, ${user.email.split('@')[0]}` : 'Login & Join Plus'}</span>
          </div>
          <img src="/logo.png" alt="logo" style={{ height: 24, filter: 'brightness(5)' }} />
        </div>
        <div style={{ padding: '15px 0' }}>
          <h3 style={{ padding: '0 20px', fontSize: 13, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 10 }}>All Categories</h3>
          {['jeans','tshirts','kurti','shirts','pants','lowers','blazers','hoodies','shorts','jackets','electronics','sale'].map(catId => (
            <Link key={catId} href={`/products?category=${catId}`} className="account-item" onClick={() => setShowSidebar(false)} style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 15, border: 'none', background: 'transparent', width: '100%', textAlign: 'left', textDecoration: 'none', color: '#111' }}>
               <i className="fa-solid fa-tag" style={{ color: '#2874f0', fontSize: 14 }}></i> {getTranslation(lang, 'categories')[catId]}
            </Link>
          ))}
          <div style={{ height: 1, background: '#f1f5f9', margin: '15px 0' }} />
          <Link href="/orders" className="account-item" onClick={() => setShowSidebar(false)} style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 15, textDecoration: 'none', color: '#111' }}>
             <i className="fa-solid fa-box" style={{ color: '#64748b' }}></i> My Orders
          </Link>
          {user?.email === ADMIN_EMAIL && (
            <Link href="/admin" className="account-item" onClick={() => setShowSidebar(false)} style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 15, textDecoration: 'none', color: '#b45309', background: '#fff9eb' }}>
               <i className="fa-solid fa-lock" style={{ color: '#b45309' }}></i> Admin Panel
            </Link>
          )}
        </div>
      </div>

      <style>{`
        .navbar-wrap { position: sticky; top: 0; z-index: 100; transition: transform 0.4s cubic-bezier(0.16,1,0.3,1); overflow: visible !important; }
        .navbar-wrap.hidden { transform: translateY(-100%); }
        .promo-bar { background: #000; color: #fff; height: 32px; display: flex; align-items: center; overflow: hidden; position: relative; border-bottom: 1px solid rgba(255,255,255,0.1); }
        .promo-track { display: flex; align-items: center; white-space: nowrap; animation: promoAnim 45s linear infinite; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; }
        @keyframes promoAnim { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        .logo-text { font-family: var(--font-serif); font-weight: 800; font-size: 26px; color: #111; letter-spacing: -0.5px; }
        .navbar { display: flex; align-items: center; justify-content: space-between; padding: 15px 40px; background: #fff; border-bottom: 1px solid #f1f5f9; height: auto; }
        .nav-search-container { display:flex; align-items:stretch; background:#fff; border-radius: 4px; border:1px solid #dbdee3; width:100%; height: 42px; margin: 4px 0; transition: box-shadow 0.2s; position: relative; overflow: hidden; }
        .nav-search input { border:none; outline:none; flex:1; padding: 0 15px; font-size: 15px; height: 100% !important; background: transparent !important; color: #111; vertical-align: middle; }
        .search-go-btn { background:#febd69; border:none; width: 48px; display:flex; align-items:center; justify-content:center; cursor:pointer; height:100%; transition: background 0.2s; border-radius: 0; }
        .search-go-btn:hover { background: #f3a847; }
        .nav-icons { display: flex; align-items: center; gap: 30px; }
        @media (min-width: 641px) and (max-width: 1024px) {
          .navbar { padding: 15px 20px !important; }
          .nav-search-wrapper { margin: 0 15px !important; }
          .nav-icons { gap: 15px !important; }
          .nav-account-btn { min-width: 120px !important; padding: 10px 12px !important; }
        }
        .nav-account-btn { display: flex; align-items: center; gap: 10px; cursor: pointer; padding: 12px 18px; border-radius: 4px; transition: all 0.2s; background: #2874f0; color:#fff; min-width: 140px; justify-content: center; }
        .nav-account-btn-logged-in { background: transparent !important; color: #111 !important; border-radius: 8px !important; min-width: auto !important; padding: 12px 12px !important; }
        .nav-account-btn:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.15); }
        .account-dropdown { position: absolute; top: 100%; right: 0; background: white; border: 1px solid #f1f5f9; border-radius: 2px; box-shadow: 0 20px 60px rgba(0,0,0,0.15); min-width: 280px; z-index: 2000; margin-top: 10px; overflow: hidden; }
        .account-item { display: flex; align-items: center; gap: 15px; padding: 14px 20px; text-decoration: none; color: #334155; font-size: 14px; font-weight: 500; transition: all 0.15s; cursor: pointer; border-bottom: 1px solid #f1f5f9; }
        .account-item:hover { background: #f8fafc; color: #2874f0; }
        .account-item i { font-size: 18px; color: #2874f0; width: 22px; text-align: center; }
        
        .nav-bottom { background: #232f3e; color: #fff; height: 42px; display: flex; align-items: center; gap: 4px; padding: 0 15px; overflow-x: auto; scrollbar-width: none; }
        .nav-bottom-item { color: #fff; border: 1px solid transparent; padding: 0 12px; display: flex; align-items: center; height: 100%; fontSize: 13px; fontWeight: 700; whiteSpace: nowrap; cursor: pointer; transition: all 0.2s; text-decoration: none; }
        .nav-bottom-item:hover { border-color: #fff; }
        .nav-all-btn { display: flex; align-items: center; gap: 8px; padding: 0 15px; color: #fff; font-weight: 700; cursor: pointer; border: 1px solid transparent; transition: all 0.2s; height: 100%; font-size: 14px; }
        .nav-all-btn:hover { border-color: #febd69; }

        .search-results-dropdown { position: absolute; top: 100%; left: 0; right: 0; background: #fff; border-radius: 0 0 4px 4px; border: 1px solid #ddd; box-shadow: 0 8px 16px rgba(0,0,0,0.2); z-index: 1001; overflow: hidden; margin-top: -1px; }
        .search-result-item { display: flex; align-items: center; gap: 12px; padding: 10px 15px; text-decoration: none; color: #333; border-bottom: 1px solid #f0f0f0; transition: background 0.1s; }
        .search-result-item:hover { background: #f9f9f9; }
        .search-result-img { width: 40px; height: 40px; border-radius: 4px; object-fit: cover; }
        .search-result-info { display: flex; flex-direction: column; }
        .search-result-name { font-size: 14px; font-weight: 600; color: #222; }
        .search-result-price { font-size: 12px; color: #666; }

        @media (max-width: 640px) {
          .nav-icons, .nav-account-btn { display: none !important; }
          .nav-search-wrapper { margin: 0 !important; width: 100% !important; padding-bottom: 0 !important; overflow: visible !important; background: transparent !important; }
          .nav-search { background: transparent !important; overflow: visible !important; }
          .navbar { 
              padding: 10px 15px 30px 15px !important; 
              min-height: 120px !important; 
              height: auto !important;
              flex-wrap: wrap !important; 
              gap: 0 !important;
              position: relative !important;
              background-color: #020617 !important;
              background-image: 
                 radial-gradient(at 0% 0%, rgba(15, 23, 42, 0.6) 0px, transparent 50%), 
                 radial-gradient(at 100% 0%, rgba(30, 41, 59, 0.4) 0px, transparent 50%) !important;
              box-shadow: 0 15px 40px rgba(0,0,0,0.5) !important;
              border-bottom: 2px solid rgba(255,255,255,0.03) !important;
              overflow: visible !important;
          }
          .nav-search-container { border-radius: 50px !important; border: 2px solid #3b82f6 !important; height: 42px !important; width: 100% !important; background: #fff !important; overflow: hidden !important; margin: 0 !important; }
          .search-cat-wrapper { display: flex !important; background: #f8fafc !important; padding: 0 10px 0 15px !important; border-top-left-radius: 50px; border-bottom-left-radius: 50px; border-right: 1px solid #eee !important; min-width: 65px; }
          .search-cat-select { font-size: 11px !important; font-weight: 800 !important; color: #3b82f6 !important; }
          .logo-text { color: #fff !important; font-size: 24px !important; font-weight: 900 !important; display: inline-block !important; margin-left: 10px !important; }
          .logo-container { display: flex !important; align-items: center !important; width: auto !important; margin-bottom: 15px !important; }
          .logo-container img { height: 32px !important; width: auto !important; }
          .search-results-dropdown { top: 100%; border-radius: 8px; margin-top: 10px; width: calc(100vw - 30px); left: 0; }
        }

        .mobile-bottom-nav { display: none; }
        @media (max-width: 640px) { .mobile-bottom-nav { display: flex; position: fixed; bottom: 0; left: 0; right: 0; height: 60px; background: #fff; box-shadow: 0 -2px 10px rgba(0,0,0,0.1); z-index: 1000; justify-content: space-around; align-items: center; } }
      `}</style>

      <div className={`navbar-wrap${navHidden ? ' hidden' : ''}${navScrolled ? ' scrolled' : ''} `}>
        <div className="promo-bar">
          <div className="promo-track">🚀 FREE SHIPPING ACROSS INDIA | 🔥 MEGA SALE LIVE 🔥 | 🛠️ PREMIUM QUALITY | 🛡️ 100% SECURE PAYMENTS 🚀</div>
        </div>
        <nav className="navbar">
          <Link href="/" className="logo-container" style={{ display:'flex', alignItems:'center', gap:10 }}>
            <img src="/logo.png" alt="Logo" style={{ height:40 }} />
            <span className="logo-text">Aapnexa</span>
          </Link>
          <div ref={searchWrapperRef} className="nav-search-wrapper" style={{ flexGrow: 1, maxWidth: 800, margin: '0 40px', position: 'relative' }}>
            <form className="nav-search" onSubmit={(e) => { e.preventDefault(); if (searchQuery.trim()) { setIsSearchFocused(false); router.push(`/products?q=${encodeURIComponent(searchQuery)}`); } }}>
               <div className="nav-search-container">
                 <div className="search-cat-wrapper" style={{ background: '#f3f3f3', borderRight: '1px solid #ddd', padding: '0 30px 0 12px', display: 'flex', alignItems: 'center', position: 'relative' }}>
                   <select className="search-cat-select" defaultValue="all" onChange={(e) => {
                     if (e.target.value === 'all') router.push('/products');
                     else router.push(`/products?category=${e.target.value}`);
                   }} style={{ background: 'transparent', border: 'none', appearance: 'none', fontSize: '13px', color: '#555', fontWeight: 600, cursor: 'pointer', outline: 'none' }}>
                     <option value="all">All</option>
                     {['jeans','tshirts','kurti','shirts','pants','lowers','blazers','hoodies','shorts','jackets','electronics','sale'].map(cat => (<option key={cat} value={cat}>{getTranslation(lang, 'categories')[cat]}</option>))}
                   </select>
                   <i className="fa-solid fa-caret-down" style={{ position: 'absolute', right: 12, fontSize: 10, color: '#666', pointerEvents: 'none' }}></i>
                 </div>
                 <input type="text" placeholder="Search Aapnexa" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onFocus={() => setIsSearchFocused(true)} />
                 <button type="submit" className="search-go-btn"><i className="fa-solid fa-magnifying-glass"></i></button>
               </div>
            </form>
            {(isSearchFocused && filteredProducts.length > 0) && (
              <div className="search-results-dropdown">
                {filteredProducts.map(product => (
                  <Link key={product.id} href={`/product/${product.id}`} className="search-result-item" onClick={() => { setIsSearchFocused(false); setSearchQuery(''); }}>
                    <img src={product.image || product.imageUrl || product.img || product.images?.[0] || 'https://placehold.co/100x100?text=Aapnexa'} alt={product.name} className="search-result-img" />
                    <div className="search-result-info">
                      <span className="search-result-name">{product.name}</span>
                      <span className="search-result-price">₹{parseFloat(product.price).toLocaleString('en-IN')}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="nav-icons">
            <div ref={accountRef} style={{ position: 'relative' }}>
              <div 
                className={`nav-account-btn ${user ? 'nav-account-btn-logged-in' : ''}`} 
                onClick={(e) => { e.stopPropagation(); setShowAccountMenu(!showAccountMenu); setShowMoreMenu(false); }} 
                onMouseEnter={() => { if (window.innerWidth > 1024) setShowAccountMenu(true); }}
              >
                <i className={`${user ? 'fa-solid' : 'fa-regular'} fa-circle-user`} style={{ fontSize: 20 }}></i>
                <span style={{ fontWeight:800 }}>{user ? user.email.split('@')[0] : 'Login'}</span>
                <i className="fa-solid fa-chevron-down" style={{ fontSize: 10, marginLeft: 10, transition: 'transform 0.2s', transform: showAccountMenu ? 'rotate(180deg)' : 'none' }}></i>
              </div>
              {showAccountMenu && (
                <div className="account-dropdown" onMouseLeave={() => setShowAccountMenu(false)}>
                  {!user && (
                    <div style={{ padding:'14px 20px', borderBottom:'1px solid #f1f5f9', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <span style={{ fontSize:13, fontWeight:800, color:'#555' }}>New customer?</span>
                      <Link href="/signup" style={{ color:'#2874f0', textDecoration:'none', fontWeight:800, fontSize:13 }}>Sign Up</Link>
                    </div>
                  )}
                  <Link href="/profile" className="account-item"><i className="fa-solid fa-user-circle"></i> My Profile</Link>
                  
                  {user?.email === ADMIN_EMAIL && (
                    <div style={{ background: '#fff9eb', borderTop: '1px solid #fef3c7', borderBottom: '1px solid #fef3c7' }}>
                      <Link href="/admin" className="account-item" style={{ color: '#b45309' }}><i className="fa-solid fa-gauge-high"></i> Admin Dashboard</Link>
                      <Link href="/admin/products" className="account-item" style={{ color: '#b45309' }}><i className="fa-solid fa-plus-circle"></i> Add / Manage Products</Link>
                      <Link href="/admin/orders" className="account-item" style={{ color: '#b45309' }}><i className="fa-solid fa-clipboard-list"></i> Manage Orders</Link>
                    </div>
                  )}

                  <Link href="/plus" className="account-item"><i className="fa-solid fa-plus-circle"></i> Aapnexa Plus Zone</Link>
                  <Link href="/orders" className="account-item"><i className="fa-solid fa-box-open"></i> Orders</Link>
                  <Link href="/wishlist" className="account-item"><i className="fa-solid fa-heart"></i> Wishlist</Link>
                  <Link href="/rewards" className="account-item"><i className="fa-solid fa-star"></i> Rewards</Link>
                  <Link href="/giftcards" className="account-item"><i className="fa-solid fa-gift"></i> Gift Cards</Link>
                  {user && <div className="account-item logout" onClick={handleLogout} style={{ color:'#dc2626' }}><i className="fa-solid fa-power-off"></i> Logout</div>}
                </div>
              )}
            </div>
            <div ref={moreRef} style={{ position: 'relative' }}>
              <div 
                className="nav-bottom-item nav-account-btn-logged-in" 
                onClick={(e) => { e.stopPropagation(); setShowMoreMenu(!showMoreMenu); setShowAccountMenu(false); }} 
                onMouseEnter={() => { if (window.innerWidth > 1024) setShowMoreMenu(true); }}
                style={{ cursor:'pointer', display:'flex', alignItems:'center', gap:8 }}
              >
                <span style={{ fontWeight:800, fontSize:15, color:'#1e293b' }}>More</span>
                <i className="fa-solid fa-chevron-down" style={{ fontSize: 10, color:'#b8c5d9', transition: 'transform 0.2s', transform: showMoreMenu ? 'rotate(180deg)' : 'none' }}></i>
              </div>
              {showMoreMenu && (
                <div className="account-dropdown" onMouseLeave={() => setShowMoreMenu(false)}>
                   <Link href="/seller" className="account-item"><i className="fa-solid fa-store"></i> Become a Seller</Link>
                   <Link href="/notifications" className="account-item"><i className="fa-solid fa-bell"></i> Notification Settings</Link>
                   <a href="https://wa.me/919608751759" target="_blank" rel="noreferrer" className="account-item"><i className="fa-solid fa-headset"></i> 24x7 Customer Care</a>
                   <Link href="/advertise" className="account-item"><i className="fa-solid fa-chart-line"></i> Advertise on Aapnexa</Link>
                </div>
              )}
            </div>
            <div className="cart-btn" onClick={() => setShowCart(true)} style={{ cursor:'pointer', display:'flex', alignItems:'center', gap:8 }}>
              <div style={{ position:'relative' }}>
                <i className="fa-solid fa-cart-shopping" style={{ fontSize:20 }}></i>
                {cartCount > 0 && <span className="desktop-cart-badge" style={{ position:'absolute', top:-10, left:16, background:'#ff3e3e', color:'#fff', fontSize:10, fontWeight:900, height:18, minWidth:18, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', border:'2px solid #fff' }}>{cartCount}</span>}
              </div>
              <span style={{ fontWeight:800 }}>Cart</span>
            </div>
          </div>
        </nav>
        
        <div className="nav-bottom">
          <div className="nav-all-btn" onClick={() => setShowSidebar(true)}><i className="fa-solid fa-bars"></i><span style={{ marginLeft: 6 }}>All</span></div>
          {['jeans','tshirts','kurti','shirts','pants','lowers','blazers','hoodies','shorts','jackets','electronics','sale'].map(catId => (<Link key={catId} href={`/products?category=${catId}`} className="nav-bottom-item">{getTranslation(lang, 'categories')[catId]}</Link>))}
        </div>
      </div>

      {showCart && <div className="cart-overlay" onClick={() => setShowCart(false)}></div>}
      <div className={`cart-drawer ${showCart ? 'open' : ''}`} style={{ position:'fixed', top:0, right:0, height:'100vh', width:'min(400px, 90vw)', background:'#fff', zIndex:10000, transition:'transform 0.3s', transform: showCart ? 'translateX(0)' : 'translateX(100%)', visibility: showCart ? 'visible' : 'hidden', display:'flex', flexDirection:'column', boxShadow:'-10px 0 30px rgba(0,0,0,0.1)' }}>
        <div className="cart-header" style={{ padding:20, background:'#232f3e', color:'#fff', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h2 style={{ fontSize:18, fontWeight:800 }}>My Cart ({cartCount})</h2>
          <button onClick={() => setShowCart(false)} style={{ background:'none', border:'none', color:'#fff', fontSize:28 }}>&times;</button>
        </div>
        <div className="cart-items" style={{ padding:20, flex:1, overflowY:'auto' }}>
          {cartItems.map((item, idx) => (
            <div key={idx} style={{ display:'flex', gap:15, marginBottom:20 }}>
              <img src={item.image} style={{ width:70, height:70, borderRadius:8, objectFit:'cover' }} />
              <div style={{ flex:1 }}>
                <h4 style={{ fontSize:14, fontWeight:700 }}>{item.name}</h4>
                <p>₹{item.price} x {item.quantity}</p>
              </div>
              <button onClick={() => handleRemoveItem(idx)} style={{ color:'#94a3b8', border:'none', background:'none' }}><i className="fa-solid fa-trash"></i></button>
            </div>
          ))}
        </div>
        <div className="cart-details" style={{ padding:25, borderTop:'2px solid #232f3e' }}>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:20, fontWeight:900, marginBottom:20 }}><span>Total</span><span>₹{cartTotal.toLocaleString('en-IN')}</span></div>
          <button onClick={handleCheckoutViaWhatsApp} style={{ width:'100%', padding:15, background:'#ff9f00', color:'#fff', border:'none', fontWeight:900, borderRadius:6 }}>BUY ON WHATSAPP</button>
        </div>
      </div>

      <nav className="mobile-bottom-nav">
        {[ {id:'home', label:'Home', icon:'fa-house', link:'/'}, {id:'cat', label:'Categories', icon:'fa-layer-group', action:()=>setShowSidebar(true)}, {id:'acc', label:'Account', icon:'fa-circle-user', link:'/profile'}, {id:'cart', label:'Cart', icon:'fa-cart-shopping', action:()=>setShowCart(true)} ].map(item => (
          <div key={item.id} onClick={item.action} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4, textDecoration:'none', color:'#111', cursor:'pointer' }}>
            {item.link ? <Link href={item.link} style={{ display:'flex', flexDirection:'column', alignItems:'center', textDecoration:'none', color:'#111' }}><i className={`fa-solid ${item.icon}`} style={{ fontSize:22 }}></i><span style={{ fontSize:10, fontWeight:700 }}>{item.label}</span></Link> : <><i className={`fa-solid ${item.icon}`} style={{ fontSize:22 }}></i><span style={{ fontSize:10, fontWeight:700 }}>{item.label}</span></>}
          </div>
        ))}
      </nav>
    </div>
  );
}

export default function Navbar() {
  return <Suspense fallback={<nav className="navbar"></nav>}><NavbarContent /></Suspense>;
}
