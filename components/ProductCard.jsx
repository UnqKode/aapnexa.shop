import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { getTranslation } from '../lib/translations';

export function ProductSkeleton() {
    return (
        <div className="product-card skeleton-card" style={{ border: 'none', background: '#fff' }}>
            <div className="skeleton-shimmer" style={{ 
                height: '320px', borderRadius: '16px', marginBottom: '15px', 
                background: 'linear-gradient(90deg, #f0f0f0 25%, #f8f8f8 50%, #f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer 1.5s infinite linear'
            }}></div>
            <div style={{ padding: '0 5px' }}>
                <div className="skeleton-shimmer" style={{ height: '18px', width: '85%', marginBottom: '10px', borderRadius: '4px', background: '#f0f0f0' }}></div>
                <div className="skeleton-shimmer" style={{ height: '16px', width: '45%', borderRadius: '4px', background: '#f0f0f0' }}></div>
            </div>
            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
            `}} />
        </div>
    );
}

export default function ProductCard({ p }) {
  const [lang, setLang] = useState(typeof window !== 'undefined' ? localStorage.getItem('aapnexa_lang') || 'en' : 'en');
  
  const [wishlisted, setWishlisted] = useState(() => {
    if (typeof window === 'undefined') return false;
    const wl = JSON.parse(localStorage.getItem('aapnexa_wishlist') || '[]');
    return wl.includes(p.id);
  });
  const [addedToCart, setAddedToCart] = useState(false);

  useEffect(() => {
    const handleLang = () => setLang(localStorage.getItem('aapnexa_lang') || 'en');
    window.addEventListener('lang_changed', handleLang);
    return () => window.removeEventListener('lang_changed', handleLang);
  }, []);

  const formatPrice = (num) => {
    const parsed = parseFloat(num);
    if (isNaN(parsed)) return `₹0`;
    return `₹${parsed.toLocaleString('en-IN')}`;
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (p.stock === 0) return;

    const cart = JSON.parse(localStorage.getItem('aapnexa_cart')) || [];
    const sizes = p.sizes || ['S', 'M', 'L', 'XL'];
    const defaultSize = sizes.includes('M') ? 'M' : sizes[0];
    const existing = cart.find(item => item.id === p.id && item.size === defaultSize);
    if (existing) { existing.quantity += 1; }
    else { cart.push({ ...p, size: defaultSize, quantity: 1 }); }

    localStorage.setItem('aapnexa_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('cart_updated'));
    // Removed automatic cart drawer trigger for better UX
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 1400);
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const wl = JSON.parse(localStorage.getItem('aapnexa_wishlist') || '[]');
    const idx = wl.indexOf(p.id);
    if (idx === -1) { wl.push(p.id); setWishlisted(true); }
    else { wl.splice(idx, 1); setWishlisted(false); }
    localStorage.setItem('aapnexa_wishlist', JSON.stringify(wl));
  };

  const imageSrc = p.image || p.imageUrl || p.img || 'https://placehold.co/600x600?text=No+Image';

  // Badge priority
  const isOutOfStock = p.stock === 0;
  const hasDiscount = p.originalPrice && parseFloat(p.originalPrice) > parseFloat(p.price);
  const discountPct = hasDiscount ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;

  let badge = null;
  if (isOutOfStock) {
    badge = { text: getTranslation(lang, 'soldOut'), bg: '#6b7280', color: '#fff' };
  } else if (hasDiscount) {
    badge = { text: `${discountPct}% ${getTranslation(lang, 'off')}`, bg: '#dc2626', color: '#fff' };
  } else if (p.stock > 0 && p.stock < 10) {
    badge = { text: getTranslation(lang, 'onlyLeft', { n: p.stock }), bg: '#f59e0b', color: '#fff' };
  } else if (p.featured) {
    badge = { text: getTranslation(lang, 'featuredBadge'), bg: '#6366f1', color: '#fff' };
  } else {
    const hash = p.id ? p.id.charCodeAt(0) + p.id.length : 0;
    if (hash % 11 === 0) badge = { text: getTranslation(lang, 'sellingFast'), bg: '#ef4444', color: '#fff' };
  }

  return (
    <Link href={`/product/${p.id}`} className="product-card" style={{ position: 'relative', display: 'block', textDecoration: 'none', background: '#fff', borderRadius: '12px', overflow: 'hidden', transition: 'transform 0.2s' }}>
      <div className="product-image-wrap" style={{ position: 'relative', overflow: 'hidden', aspectRatio: '1/1', background: '#f8fafc' }}>
        <img 
          src={imageSrc} 
          alt={p.name || 'Product'} 
          className="product-main-img" 
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover', 
            transition: 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)'
          }} 
        />

        {/* Live Viewing Badge - Positioned inside image container */}
        <div style={{
          position: 'absolute', bottom: 10, left: 10, zIndex: 10,
          background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(4px)',
          padding: '3px 8px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '5px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.08)', border: '1px solid #f1f5f9'
        }}>
          <span style={{ height: '5px', width: '5px', borderRadius: '50%', background: '#ff4b2b', display: 'inline-block' }}></span>
          <span style={{ fontSize: '9px', fontWeight: '800', color: '#111', fontFamily: 'var(--font-main)' }}>
            {Math.floor(Math.random() * 15) + 5} {getTranslation(lang, 'viewing')}
          </span>
        </div>

        {/* Badge */}
        {badge && (
          <span className={badge.bg === '#ef4444' || badge.bg === '#f59e0b' ? 'urgency-badge' : ''} style={{
            position: 'absolute', top: 10, left: 10, zIndex: 5,
            background: badge.bg === '#dc2626' ? 'rgba(0,0,0,0.9)' : badge.bg, 
            color: '#fff', padding: '4px 8px', fontSize: '10px', fontWeight: '800',
            textTransform: 'uppercase', letterSpacing: '2px', borderRadius: '2px'
          }}>{badge.text}</span>
        )}

        {/* Wishlist Heart */}
        <button onClick={handleWishlist} style={{
          position: 'absolute', top: 10, right: 10, zIndex: 6,
          background: wishlisted ? '#fff' : 'rgba(255,255,255,0.9)',
          border: 'none', borderRadius: '50%',
          width: 32, height: 32, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          color: wishlisted ? '#e11d48' : '#9ca3af',
        }}>{wishlisted ? '♥' : '♡'}</button>

        {/* Quick Add */}
        {!isOutOfStock && (
          <button className="quick-add-btn" onClick={handleQuickAdd} style={{
            background: addedToCart ? '#16a34a' : 'rgba(255,255,255,0.95)',
            color: addedToCart ? '#fff' : '#111',
            padding: '8px 0',
            fontSize: '11px',
            fontWeight: '800',
            border: 'none',
            position: 'absolute',
            bottom: 0, left: 0, right: 0,
            transform: 'translateY(100%)',
            transition: 'all 0.3s ease',
            zIndex: 11
          }}>
            {addedToCart ? `✓ ${getTranslation(lang, 'added')}` : getTranslation(lang, 'quickAdd')}
          </button>
        )}
      </div>

      <div className="product-info" style={{ padding: '0px 4px 8px', textAlign: 'center' }}>
        <h2 className="product-name" style={{ 
          fontFamily: 'Inter, sans-serif', 
          fontSize: '15px', 
          fontWeight: '700',
          color: '#1e293b',
          margin: '2px 0 0 0',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          lineHeight: '1'
        }}>{p.name}</h2>
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: '4px' }}>
          <span style={{ fontWeight: '900', color: '#111', fontSize: '18px', letterSpacing: '-0.5px' }}>{formatPrice(p.price)}</span>
          {hasDiscount && (
            <span style={{ fontSize: '13px', color: '#94a3b8', textDecoration: 'line-through', fontWeight: '500' }}>{formatPrice(p.originalPrice)}</span>
          )}
        </div>
        
        {/* ⭐ Ultra-Compact Star Rating */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: '2px' }}>
           <span style={{ color: '#f59e0b', fontSize: 13 }}>★</span>
           <span style={{ fontSize: 12, fontWeight: '800', color: '#64748b' }}>4.8</span>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes pulse-soft { 0% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.05); opacity: 0.9; } 100% { transform: scale(1); opacity: 1; } }
        .urgency-badge { animation: pulse-soft 2s infinite ease-in-out; }
        .product-card:hover .product-main-img { transform: scale(1.1); }
        .product-main-img { 
           image-rendering: -webkit-optimize-contrast; 
           image-rendering: crisp-edges;
        }
      `}} />
    </Link>
  );
}
