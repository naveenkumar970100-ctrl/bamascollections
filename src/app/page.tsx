'use client';
import { useState, useEffect } from 'react';
import { Link } from '@/lib/router-shim';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, Flower2, Gem, Heart, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pieces } from '@/components/bamas/pieces';
import { SareeDetailFullPage } from '@/components/bamas/saree-detail-full-page';
import { BookingCheckout } from '@/components/bamas/booking-checkout';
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


export default function Home() {
  const { data: configResp } = useQuery({
    queryKey: ['siteConfig'],
    queryFn: () => api.siteConfig.get(),
    staleTime: 1000 * 15,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  const { data: productsResp } = useQuery({
    queryKey: ['featuredProducts'],
    queryFn: () => api.products.getAll(),
    staleTime: 1000 * 15, // 15 seconds so new sarees reflect immediately
    refetchOnWindowFocus: true,
    retry: 1,
  });

  const heroImage = configResp?.data?.heroBannerUrl || hero;

  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedSaree, setSelectedSaree] = useState<any | null>(null);
  const [checkoutSaree, setCheckoutSaree] = useState<any | null>(null);
  const [checkoutQuantity, setCheckoutQuantity] = useState<number>(1);
  const [checkoutDeliveryDetails, setCheckoutDeliveryDetails] = useState<any | null>(null);

  // Resume saree booking checkout if patron logged in or registered from /login or /register
  useEffect(() => {
    try {
      const autoCheckoutStr = sessionStorage.getItem('bamas_auto_checkout_saree');
      if (autoCheckoutStr) {
        const autoCheckout = JSON.parse(autoCheckoutStr);
        sessionStorage.removeItem('bamas_auto_checkout_saree');
        if (autoCheckout.saree) {
          setCheckoutSaree(autoCheckout.saree);
          setCheckoutQuantity(autoCheckout.quantity || 1);
          setCheckoutDeliveryDetails(autoCheckout.deliveryDetails || null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      }
    } catch {}
  }, []);

  // Load products strictly from database
  const rawProducts = productsResp?.data || [];

  // Dynamically derive clean categories from live products
  const homeCategories: string[] = [
    'All',
    'Silk',
    'Bridal',
    'Festive',
    'Everyday',
    ...Array.from(
      new Set<string>(
        rawProducts
          .map((p: any) => (p.category ? String(p.category).trim() : ''))
          .filter(
            (c: string) =>
              Boolean(c) &&
              c.toLowerCase() !== 'all' &&
              c.toLowerCase() !== 'test' &&
              !['Silk', 'Bridal', 'Festive', 'Everyday'].some(
                (std) => std.toLowerCase() === c.toLowerCase()
              )
          )
      )
    ),
  ];

  const filteredRawProducts =
    activeCategory === 'All'
      ? rawProducts
      : rawProducts.filter(
          (p: any) => (p.category || '').toLowerCase() === activeCategory.toLowerCase()
        );

  const sortedProducts = [...filteredRawProducts].sort((a: any, b: any) => {
    if (a.isFeatured && !b.isFeatured) return -1;
    if (!a.isFeatured && b.isFeatured) return 1;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });

  const displayItems = sortedProducts.slice(0, 8).map((p: any) => {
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
    };
  });

  // If checkout is active directly for a booked saree
  if (checkoutSaree) {
    return (
      <main>
        <BookingCheckout
          saree={checkoutSaree}
          quantity={checkoutQuantity}
          initialDeliveryDetails={checkoutDeliveryDetails}
          onBack={() => {
            setCheckoutSaree(null);
            setCheckoutQuantity(1);
            setCheckoutDeliveryDetails(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </main>
    );
  }

  // If a specific saree was clicked from the homepage, show the exact details page directly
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
    <main style={{ overflowX: 'hidden' }}>
      <section className="hero">
        <img
          src={getImgSrc(heroImage) || getImgSrc(hero)}
          onError={(e) => {
            e.currentTarget.src = getImgSrc(hero);
          }}
          width="1536"
          height="1024"
          alt="Emerald saree with a golden border in a heritage courtyard"
          className="hero-photo"
          fetchPriority="high"
          decoding="async"
        />
        <div className="hero-inner reveal">
          <div className="hero-floating-badge">
            <Sparkles size={13} className="gold-sparkle" />
            <span>Pure Mulberry Silk · Certified Handloom</span>
          </div>
          <span className="eyebrow delay-1">Tradition, beautifully reimagined</span>
          <h1 className="delay-2">
            Bamas Collection
            <br />
            <em>Timeless sarees.</em>
            <br />
            Modern you.
          </h1>
          <p className="delay-3">
            For the moments that become memories.
            <br />
            Discover sarees as beautifully individual as you.
          </p>
          <div className="delay-4">
            <Button asChild className="hero-button">
              <Link to="/products">
                Explore the collection <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
        <div className="hero-bottom">
          <span>
            <i /> A story in every drape
          </span>
          <div className="hero-pager" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        </div>
      </section>

      <div className="promise-strip">
        <div className="reveal delay-1">
          <Flower2 />
          <span>Inspired by heritage</span>
        </div>
        <div className="reveal delay-2">
          <Gem />
          <span>Thoughtful details</span>
        </div>
        <div className="reveal delay-3">
          <Heart />
          <span>Elegance for every moment</span>
        </div>
      </div>

      <section className="section-wrap">
        <div className="section-heading reveal">
          <div>
            <span className="eyebrow">The Bamas edit</span>
            <h2>Find your kind of timeless.</h2>
          </div>
          <Link to="/products" className="text-link">
            View collection <ArrowUpRight size={16} />
          </Link>
        </div>

        {/* Dynamic Collection Category Filter with Side Scroller */}
        <div style={{ margin: '0.75rem 0 1.5rem', width: '100%', overflow: 'hidden' }}>
          <div className="category-filter-rail" role="tablist" aria-label="Curated Categories">
            {homeCategories.map((cat, catIdx) => {
              const isSelected = activeCategory === cat;
              const count =
                cat === 'All'
                  ? rawProducts.length
                  : rawProducts.filter((p: any) => {
                      const pCat = (p.category || '').toLowerCase();
                      const qCat = cat.toLowerCase();
                      return pCat.includes(qCat) || qCat.includes(pCat);
                    }).length;

              return (
                <button
                  key={`home-cat-${cat || catIdx}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(cat)}
                  className={`category-pill-btn ${isSelected ? 'active' : ''}`}
                >
                  {isSelected && <Sparkles size={12} className="category-pill-sparkle" />}
                  <span>{cat === 'All' ? 'All Curations' : cat}</span>
                  <span className="category-pill-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {displayItems.length > 0 ? (
          <Pieces
            items={displayItems}
            onSelectPiece={(s) => {
              setSelectedSaree(s);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBuyNow={(piece) => {
              setCheckoutSaree(piece);
              setCheckoutQuantity(1);
              setCheckoutDeliveryDetails(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <div
            style={{
              padding: '3.5rem 1.5rem',
              textAlign: 'center',
              background: '#ffffff',
              borderRadius: '12px',
              border: '1px solid rgba(212, 175, 55, 0.25)',
              boxShadow: '0 4px 20px rgba(9, 35, 48, 0.04)',
            }}
          >
            <span className="eyebrow" style={{ color: 'var(--gold)', marginBottom: '0.5rem' }}>
              Bamas Curated Archive
            </span>
            <h3
              style={{
                fontSize: '1.85rem',
                margin: '0.5rem 0',
                fontFamily: 'Cormorant Garamond, serif',
                color: 'var(--foreground)',
              }}
            >
              Curating New Heirloom Collections
            </h3>
            <p
              style={{
                maxWidth: '480px',
                margin: '0.5rem auto 1.5rem',
                color: 'var(--muted-foreground)',
                fontSize: '0.95rem',
                lineHeight: '1.6',
              }}
            >
              All collections are dynamically maintained in the database. As the administration team adds new saree pieces, they will automatically be unveiled here.
            </p>
            <Link to="/products" className="text-link" style={{ fontSize: '0.9rem' }}>
              Explore Collection Catalog &rarr;
            </Link>
          </div>
        )}
      </section>

      {/* Unified Editorial Heritage & Spotlight Section */}
      <section
        style={{
          padding: '1.25rem 16px 2.75rem',
          maxWidth: '1280px',
          margin: 'auto',
        }}
      >
        <div
          className="reveal"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: 'clamp(1.25rem, 3vw, 2.5rem)',
            alignItems: 'center',
            background: '#ffffff',
            borderRadius: '16px',
            padding: 'clamp(1.15rem, 3vw, 2.25rem)',
            border: '1px solid #e2e8f0',
            boxShadow: '0 6px 24px rgba(9, 35, 48, 0.05)',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem',
            }}
          >
            <img
              src={getImgSrc(maroon)}
              alt="Noor Banarasi Bridal Saree"
              loading="lazy"
              decoding="async"
              style={{
                borderRadius: '12px',
                width: '100%',
                aspectRatio: '3 / 4',
                objectFit: 'cover',
                objectPosition: 'center top',
              }}
            />
            <img
              src={getImgSrc(rose)}
              alt="Rose-coloured saree with intricate golden weaving"
              loading="lazy"
              decoding="async"
              style={{
                borderRadius: '12px',
                width: '100%',
                aspectRatio: '3 / 4',
                objectFit: 'cover',
                objectPosition: 'center top',
              }}
            />
          </div>

          <div>
            <span
              className="eyebrow"
              style={{
                color: '#9a7415',
                fontWeight: 700,
                letterSpacing: '0.1em',
              }}
            >
              Heritage & Craftsmanship
            </span>
            <h2
              style={{
                fontSize: 'clamp(1.6rem, 3.2vw, 2.15rem)',
                margin: '0.45rem 0 0.75rem',
                lineHeight: 1.2,
                color: '#092330',
                fontFamily: 'Cormorant Garamond, serif',
              }}
            >
              A little heritage. A lot of you.
            </h2>
            <p
              style={{
                color: '#475569',
                lineHeight: 1.65,
                fontSize: '0.94rem',
                marginBottom: '1.35rem',
              }}
            >
              From royal crimson Banarasi brocades to timeless pure mulberry silk, each piece in our
              curated collection is handwoven with certified zari — celebrating the connection between
              tradition and the woman you are today.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.85rem' }}>
              <Button
                asChild
                size="lg"
                style={{
                  background: '#092330',
                  color: '#ffffff',
                  borderRadius: '10px',
                  fontWeight: 600,
                }}
              >
                <Link to="/products">
                  Explore Collection <ArrowRight size={16} />
                </Link>
              </Button>
              <Link to="/about" className="text-link">
                Discover our story <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="quote-section">
        <span className="eyebrow">The Bamas philosophy</span>
        <h2>"Trends come and go. Elegance stays."</h2>
        <p>Timeless Sarees. Modern You.</p>
      </section>
    </main>
  );
}

