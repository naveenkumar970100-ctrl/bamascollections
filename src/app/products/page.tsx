'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Sparkles, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pieces } from '@/components/bamas/pieces';
import { SareeDetailFullPage } from '@/components/bamas/saree-detail-full-page';
import { BookingCheckout } from '@/components/bamas/booking-checkout';
import { useCustomer } from '@/components/bamas/auth-context';
import { pageHead } from '@/lib/page-head';
import { api } from '@/lib/api';
import hero from '@/assets/saree-hero.jpg';
import rose from '@/assets/rose-saree.jpg';
import ivory from '@/assets/ivory-saree.jpg';
import wine from '@/assets/wine-saree.jpg';
import sapphire from '@/assets/sapphire-saree.jpg';
import maroon from '@/assets/maroon-saree.jpg';
import tissue from '@/assets/tissue-saree.jpg';
import lavender from '@/assets/lavender-saree.jpg';

function getImgSrc(img: any): string {
  if (!img) return '';
  if (typeof img === 'string') return img;
  if (typeof img === 'object' && typeof img.src === 'string') return img.src;
  return String(img);
}

const imageMap: Record<string, string> = {
  '/assets/saree-hero.jpg': getImgSrc(hero),
  '/assets/rose-saree.jpg': getImgSrc(rose),
  '/assets/ivory-saree.jpg': getImgSrc(ivory),
  '/assets/wine-saree.jpg': getImgSrc(wine),
  '/assets/sapphire-saree.jpg': getImgSrc(sapphire),
  '/assets/maroon-saree.jpg': getImgSrc(maroon),
  '/assets/tissue-saree.jpg': getImgSrc(tissue),
  '/assets/lavender-saree.jpg': getImgSrc(lavender),
  emerald: getImgSrc(hero),
  rose: getImgSrc(rose),
  ivory: getImgSrc(ivory),
  wine: getImgSrc(wine),
  sapphire: getImgSrc(sapphire),
  'maroon-bridal': getImgSrc(maroon),
  tissue: getImgSrc(tissue),
  lavender: getImgSrc(lavender),
};

function mapProductItem(p: any) {
  const imgStr = getImgSrc(p.image);
  const primaryImg =
    imgStr && (imgStr.startsWith('http') || imgStr.startsWith('data:') || imgStr.startsWith('/'))
      ? imgStr
      : getImgSrc(imageMap[imgStr]) || getImgSrc(imageMap[p.slug]) || imgStr || getImgSrc(hero);

  const rawImages = Array.isArray(p.images) && p.images.length > 0 ? p.images : [primaryImg];
  const mappedImages = rawImages.map((img: any) => {
    const s = getImgSrc(img);
    return s && (s.startsWith('http') || s.startsWith('data:') || s.startsWith('/')) ? s : getImgSrc(imageMap[s]) || s;
  });

  const priceNum = typeof p.price === 'number' ? p.price : Number(p.price || 0);
  const countInStock =
    typeof p.countInStock === 'number'
      ? p.countInStock
      : p.countInStock !== undefined
      ? Number(p.countInStock)
      : 10;
  const inStock = p.inStock !== false && countInStock > 0 && priceNum > 0;

  return {
    ...p,
    id: p.slug || p.id || p._id,
    name: p.name,
    category: p.category,
    price: priceNum,
    countInStock,
    inStock,
    formattedPrice: priceNum > 0 ? `₹${priceNum.toLocaleString('en-IN')}` : 'Out of Stock',
    image: primaryImg,
    images: mappedImages,
    detail: p.detail || p.description,
    fabric: p.fabric,
    color: p.color,
    position: p.position || '',
    isFeatured: p.isFeatured,
    createdAt: p.createdAt,
  };
}


export default function ProductsPage() {
  return (
    <Suspense fallback={null}>
      <ProductsPageInner />
    </Suspense>
  );
}

function ProductsPageInner() {
  const { user, ready } = useCustomer();
  const searchParams = useSearchParams();
  const [selectedSaree, setSelectedSaree] = useState<any | null>(null);
  const [checkoutSaree, setCheckoutSaree] = useState<any | null>(null);
  const [category, setCategory] = useState(() => searchParams?.get('category') || 'All');
  const [searchQuery, setSearchQuery] = useState('');
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const catParam = searchParams?.get('category');
    if (catParam) {
      setCategory(catParam);
    }
  }, [searchParams]);

  // Check if a saree was selected from home or auto-checkout resumed after login
  useEffect(() => {
    try {

      const autoCheckoutStr = sessionStorage.getItem('bamas_auto_checkout_saree');
      if (autoCheckoutStr) {
        const autoCheckout = JSON.parse(autoCheckoutStr);
        sessionStorage.removeItem('bamas_auto_checkout_saree');
        if (autoCheckout.saree) {
          const mapped = mapProductItem(autoCheckout.saree);
          setSelectedSaree(mapped);
          setCheckoutSaree(mapped);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      }

      const saved = sessionStorage.getItem('bamas_selected_saree');
      if (saved) {
        setSelectedSaree(JSON.parse(saved));
        sessionStorage.removeItem('bamas_selected_saree');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {}
  }, []);

  // Fetch all products once from database and filter client-side for instant category switching
  useEffect(() => {
    let active = true;
    api.products
      .getAll()
      .then((res) => {
        if (!active) return;
        const list = res.data || [];
        setAllProducts(list);
        setProducts(list.map(mapProductItem));
        setIsLive(true);
      })
      .catch(() => {
        if (active) {
          setAllProducts([]);
          setProducts([]);
          setIsLive(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // ⚡ Real-Time WebSocket Synchronization for catalog & inventory
  useEffect(() => {
    const handleProductUpdated = (e: any) => {
      const updated = e.detail;
      if (!updated) return;
      const mapped = mapProductItem(updated);
      setAllProducts((prev) => {
        const idx = prev.findIndex(
          (p) => (p.id || p._id || p.slug) === (updated.id || updated._id || updated.slug)
        );
        if (idx > -1) {
          const next = [...prev];
          next[idx] = { ...next[idx], ...updated };
          return next;
        }
        return [updated, ...prev];
      });

      setProducts((prev) => {
        const idx = prev.findIndex(
          (p) => (p.id || p._id || p.slug) === (updated.id || updated._id || updated.slug)
        );
        if (idx > -1) {
          const next = [...prev];
          next[idx] = mapped;
          return next;
        }
        return prev;
      });
    };

    const handleProductCreated = (e: any) => {
      const created = e.detail;
      if (!created) return;
      const mapped = mapProductItem(created);
      setAllProducts((prev) => [created, ...prev]);
      if (
        category === 'All' ||
        (created.category && created.category.toLowerCase().includes(category.toLowerCase()))
      ) {
        setProducts((prev) => [mapped, ...prev]);
      }
    };

    const handleProductDeleted = (e: any) => {
      const data = e.detail;
      if (!data) return;
      const targetId = data.id || data.slug;
      setAllProducts((prev) =>
        prev.filter((p) => (p.id || p._id || p.slug) !== targetId && p.slug !== data.slug)
      );
      setProducts((prev) =>
        prev.filter((p) => (p.id || p._id || p.slug) !== targetId && p.slug !== data.slug)
      );
    };

    window.addEventListener('bamas_product_updated', handleProductUpdated);
    window.addEventListener('bamas_product_created', handleProductCreated);
    window.addEventListener('bamas_product_deleted', handleProductDeleted);

    return () => {
      window.removeEventListener('bamas_product_updated', handleProductUpdated);
      window.removeEventListener('bamas_product_created', handleProductCreated);
      window.removeEventListener('bamas_product_deleted', handleProductDeleted);
    };
  }, [category]);

  // Compute clean available categories dynamically from live catalog (filtering out test/empty values)
  const availableCategories = [
    'All',
    'Silk',
    'Bridal',
    'Festive',
    'Everyday',
    ...Array.from(
      new Set(
        allProducts
          .map((p) => (p.category ? p.category.trim() : ''))
          .filter(
            (c) =>
              c &&
              c.toLowerCase() !== 'all' &&
              c.toLowerCase() !== 'test' &&
              !['Silk', 'Bridal', 'Festive', 'Everyday'].some(
                (std) => std.toLowerCase() === c.toLowerCase()
              )
          )
      )
    ),
  ];

  // Calculate live count for each category
  const getCategoryCount = (c: string) => {
    if (c === 'All') return allProducts.length;
    return allProducts.filter((p) => {
      const pCat = (p.category || '').toLowerCase();
      const qCat = c.toLowerCase();
      return pCat.includes(qCat) || qCat.includes(pCat);
    }).length;
  };

  const items = products.filter((p) => {
    if (category !== 'All') {
      const pCat = (p.category || '').toLowerCase();
      const qCat = category.toLowerCase();
      if (!pCat.includes(qCat) && !qCat.includes(pCat)) return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const name = (p.name || '').toLowerCase();
    const desc = (p.detail || p.description || '').toLowerCase();
    const fabric = (p.fabric || '').toLowerCase();
    const color = (p.color || '').toLowerCase();
    const cat = (p.category || '').toLowerCase();
    return (
      name.includes(q) ||
      desc.includes(q) ||
      fabric.includes(q) ||
      color.includes(q) ||
      cat.includes(q)
    );
  });

  if (checkoutSaree) {
    return (
      <main>
        <BookingCheckout
          saree={checkoutSaree}
          quantity={1}
          onBack={() => {
            setCheckoutSaree(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </main>
    );
  }

  if (selectedSaree) {
    return (
      <main>
        <SareeDetailFullPage
          saree={selectedSaree}
          onBack={() => {
            setSelectedSaree(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </main>
    );
  }

  return (
    <main
      style={{
        background: '#ffffff',
        minHeight: '70vh',
        maxWidth: '1240px',
        margin: '0 auto',
        padding: '1rem 1rem 3rem',
        overflowX: 'hidden',
      }}
    >
      {/* Clean Compact Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
          marginBottom: '1rem',
        }}
      >
        <h1
          style={{
            margin: 0,
            fontFamily: 'Cormorant Garamond, serif',
            fontSize: 'clamp(1.65rem, 3.5vw, 2.25rem)',
            fontWeight: 600,
            color: '#092330',
          }}
        >
          {category === 'All' ? 'Collections' : `${category} Collection`}
        </h1>
        <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 500 }}>
          {items.length} {items.length === 1 ? 'piece' : 'pieces'}
        </span>
      </div>

      {/* Simple Search Bar */}
      <div style={{ marginBottom: '0.9rem' }}>
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            background: '#f8fafc',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            padding: '0.55rem 0.85rem',
            maxWidth: '480px',
          }}
        >
          <Search size={16} style={{ color: '#64748b', flexShrink: 0, marginRight: '0.6rem' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sarees by name, fabric, or color..."
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: '0.88rem',
              color: '#092330',
              fontFamily: 'inherit',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{
                background: '#e2e8f0',
                border: 'none',
                borderRadius: '50%',
                width: '20px',
                height: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#475569',
                flexShrink: 0,
                marginLeft: '0.5rem',
              }}
              title="Clear search"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Clean Category Filter Strip */}
      <div
        role="tablist"
        aria-label="Collection filters"
        style={{
          display: 'flex',
          gap: '0.5rem',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          paddingBottom: '0.5rem',
          marginBottom: '1.25rem',
          scrollbarWidth: 'none',
        }}
      >
        {availableCategories.map((c, cIdx) => {
          const isActive = category === c;
          const count = getCategoryCount(c);
          return (
            <button
              key={`prod-cat-${c || cIdx}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setCategory(c)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 0.85rem',
                borderRadius: '999px',
                border: isActive ? '1px solid #092330' : '1px solid #e2e8f0',
                background: isActive ? '#092330' : '#ffffff',
                color: isActive ? '#ffffff' : '#475569',
                fontSize: '0.8rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                cursor: 'pointer',
              }}
            >
              <span>{c === 'All' ? 'All' : c}</span>
              <span
                style={{
                  fontSize: '0.7rem',
                  opacity: isActive ? 0.85 : 0.7,
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Product Grid or Empty State */}
      {items.length > 0 ? (
        <Pieces
          items={items}
          onSelectPiece={(piece) => {
            setSelectedSaree(piece);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBuyNow={(piece) => {
            setCheckoutSaree(piece);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : (
        <div
          style={{
            padding: '3rem 1.25rem',
            textAlign: 'center',
            background: '#f8fafc',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            margin: '1rem 0',
          }}
        >
          <h3
            style={{
              fontSize: '1.35rem',
              margin: '0 0 0.4rem',
              fontFamily: 'Cormorant Garamond, serif',
              color: '#092330',
            }}
          >
            {searchQuery ? `No sarees matching "${searchQuery}"` : 'No sarees in this category'}
          </h3>
          <p
            style={{
              maxWidth: '420px',
              margin: '0 auto 1.25rem',
              color: '#64748b',
              fontSize: '0.88rem',
              lineHeight: 1.5,
            }}
          >
            {searchQuery
              ? 'Try another color, fabric, or name.'
              : 'Browse other categories or check back soon.'}
          </p>
          {searchQuery ? (
            <Button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{
                background: '#092330',
                color: '#ffffff',
                borderRadius: '8px',
                padding: '0.5rem 1.25rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Clear Search
            </Button>
          ) : (
            <button
              type="button"
              onClick={() => setCategory('All')}
              style={{
                background: '#092330',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '0.55rem 1.25rem',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              View All Sarees
            </button>
          )}
        </div>
      )}
    </main>
  );
}

