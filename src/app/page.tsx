'use client';
import { useState, useEffect } from 'react';
import { Link, useNavigate } from '@/lib/router-shim';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Gem, ShieldCheck, Truck, Headphones } from 'lucide-react';
import { SareeDetailFullPage } from '@/components/bamas/saree-detail-full-page';
import { BookingCheckout } from '@/components/bamas/booking-checkout';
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
  const navigate = useNavigate();
  const { data: configResp } = useQuery({
    queryKey: ['siteConfig'],
    queryFn: () => api.siteConfig.get(),
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: 0,
  });

  const { data: productsResp } = useQuery({
    queryKey: ['featuredProducts'],
    queryFn: () => api.products.getAll(),
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: 0,
  });

  const heroImage = configResp?.data?.heroBannerUrl || hero;

  const [heroSlide, setHeroSlide] = useState(0);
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

  const resolveProductImage = (p: any, fallback = hero) => {
    const imgStr = getImgSrc(p?.image);
    return imgStr && (imgStr.startsWith('http') || imgStr.startsWith('data:') || imgStr.startsWith('/'))
      ? imgStr
      : getImgSrc(imageMap[imgStr]) || getImgSrc(imageMap[p?.slug]) || imgStr || getImgSrc(fallback);
  };

  // Derive unique categories from database products for the category carousel
  const categoryMap = new Map<string, { name: string; image: string; count: number }>();
  for (const p of rawProducts) {
    const rawCat = p?.category ? String(p.category).trim() : '';
    if (!rawCat || rawCat.toLowerCase() === 'all' || rawCat.toLowerCase() === 'test') continue;
    const key = rawCat.toLowerCase();
    if (!categoryMap.has(key)) {
      categoryMap.set(key, {
        name: rawCat,
        image: resolveProductImage(p),
        count: 1,
      });
    } else {
      const existing = categoryMap.get(key)!;
      existing.count += 1;
    }
  }

  const categoryCards =
    categoryMap.size > 0
      ? Array.from(categoryMap.values())
      : [
          { name: 'Silk', image: getImgSrc(sapphire), count: 0 },
          { name: 'Bridal', image: getImgSrc(maroon), count: 0 },
          { name: 'Festive', image: getImgSrc(tissue), count: 0 },
          { name: 'Everyday', image: getImgSrc(rose), count: 0 },
        ];

  const getCategorySubtitle = (catName: string) => {
    const key = catName.toLowerCase();
    if (key.includes('silk')) return 'Pure mulberry silk.\nWoven with heritage.';
    if (key.includes('bridal')) return 'Heirloom bridal drapes.\nMade for your big day.';
    if (key.includes('festive')) return 'Luminous zari weaves.\nCrafted for celebrations.';
    if (key.includes('everyday') || key.includes('daily')) return 'Effortless elegance.\nDraped for every day.';
    if (key.includes('party')) return 'Statement silk drapes.\nStyled for the evening.';
    if (key.includes('organza')) return 'Featherlight organza.\nGrace in every fold.';
    if (key.includes('banarasi')) return 'Royal Banarasi brocades.\nTimeless artistry.';
    return `Curated ${catName.toLowerCase()} sarees.\nCrafted for timeless grace.`;
  };

  const heroSlides = [
    {
      titleTop: 'Bamas',
      titleGold: 'Collection',
      subtitle: 'Timeless sarees.\nModern you.',
      cta: 'Explore Collection',
      to: '/products',
      image: getImgSrc(heroImage) || getImgSrc(hero),
      isMain: true,
    },
    ...categoryCards.map((cat) => ({
      titleTop: cat.name,
      titleGold: 'Edit',
      subtitle: getCategorySubtitle(cat.name),
      cta: `Shop ${cat.name}`,
      to: `/products?category=${encodeURIComponent(cat.name)}`,
      image: cat.image,
      isMain: false,
    })),
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % heroSlides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const currentHero = heroSlides[heroSlide % heroSlides.length] || heroSlides[0];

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
    <main
      style={{
        overflowX: 'hidden',
        background: '#ffffff',
        padding: '0.75rem 1rem 2rem',
        maxWidth: '1240px',
        margin: '0 auto',
      }}
    >
      {/* 1. Hero Carousel Card */}
      <section
        onClick={() => navigate({ to: currentHero.to })}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigate({ to: currentHero.to });
          }
        }}
        style={{
          position: 'relative',
          borderRadius: '18px',
          overflow: 'hidden',
          background: '#0b261d',
          minHeight: 'clamp(240px, 38vw, 420px)',
          display: 'flex',
          alignItems: 'center',
          marginBottom: '1.5rem',
          boxShadow: '0 8px 24px rgba(9, 35, 48, 0.1)',
          cursor: 'pointer',
        }}
      >
        {/* Full-bleed / Right-blended Background Image */}
        <img
          src={currentHero.image}
          onError={(e) => {
            e.currentTarget.src = getImgSrc(hero);
          }}
          alt={currentHero.titleTop}
          style={
            currentHero.isMain
              ? {
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: '78% 12%',
                  display: 'block',
                }
              : {
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  bottom: 0,
                  width: '65%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center 10%',
                  display: 'block',
                }
          }
        />

        {/* Subtle Gradient Overlay so image remains clearly visible behind text */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: currentHero.isMain
              ? 'linear-gradient(90deg, rgba(11, 38, 29, 0.58) 0%, rgba(11, 38, 29, 0.32) 48%, rgba(11, 38, 29, 0.02) 100%)'
              : 'linear-gradient(90deg, #0b261d 35%, rgba(11, 38, 29, 0.72) 48%, rgba(11, 38, 29, 0.05) 75%, transparent 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Overlaid Left Copy */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            maxWidth: '62%',
            padding: 'clamp(1.25rem, 4vw, 3rem) clamp(1.15rem, 3.5vw, 2.75rem)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              width: '28px',
              height: '2px',
              background: '#d4af37',
              marginBottom: '0.75rem',
              display: 'block',
            }}
          />
          <h1
            style={{
              margin: '0 0 0.5rem',
              fontFamily: 'Cormorant Garamond, serif',
              fontSize: 'clamp(1.75rem, 4.5vw, 3.25rem)',
              lineHeight: 1.04,
              fontWeight: 600,
              color: '#ffffff',
              textShadow: '0 2px 12px rgba(0, 0, 0, 0.55)',
            }}
          >
            {currentHero.titleTop}
            <br />
            <span style={{ color: '#e2bd6b' }}>{currentHero.titleGold}</span>
          </h1>
          <p
            style={{
              margin: '0 0 1.1rem',
              fontSize: 'clamp(0.82rem, 1.8vw, 1.05rem)',
              lineHeight: 1.45,
              color: '#ffffff',
              whiteSpace: 'pre-line',
              textShadow: '0 1px 8px rgba(0, 0, 0, 0.6)',
            }}
          >
            {currentHero.subtitle}
          </p>
          <Link
            to={currentHero.to}
            onClick={(e: any) => e.stopPropagation()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: 'clamp(0.5rem, 1.4vw, 0.72rem) clamp(0.9rem, 2.2vw, 1.35rem)',
              borderRadius: '999px',
              background: '#d9b563',
              color: '#092330',
              fontSize: 'clamp(0.76rem, 1.5vw, 0.92rem)',
              fontWeight: 700,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <span>{currentHero.cta}</span>
            <ArrowRight size={15} />
          </Link>

          {/* Carousel Dots */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '1.1rem' }}>
            {heroSlides.map((_, idx) => {
              const active = idx === heroSlide % heroSlides.length;
              return (
                <button
                  key={`hero-dot-${idx}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setHeroSlide(idx);
                  }}
                  aria-label={`Slide ${idx + 1}`}
                  style={{
                    width: active ? '18px' : '7px',
                    height: '7px',
                    borderRadius: '999px',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    background: active ? '#d9b563' : 'rgba(255, 255, 255, 0.45)',
                    transition: 'all 0.2s ease',
                  }}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Shop by Category Carousel (Only Categories) */}
      <section style={{ marginBottom: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.85rem',
          }}
        >
          <h2
            style={{
              margin: 0,
              fontFamily: 'Cormorant Garamond, serif',
              fontSize: 'clamp(1.35rem, 3vw, 1.85rem)',
              fontWeight: 600,
              color: '#092330',
            }}
          >
            Shop by Category
          </h2>
          <Link
            to="/products"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.84rem',
              fontWeight: 600,
              color: '#9a7415',
              textDecoration: 'none',
            }}
          >
            <span>View All</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            overflowX: 'auto',
            scrollSnapType: 'x mandatory',
            WebkitOverflowScrolling: 'touch',
            paddingBottom: '0.35rem',
            scrollbarWidth: 'none',
          }}
        >
          {categoryCards.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => navigate({ to: `/products?category=${encodeURIComponent(cat.name)}` as any })}
              style={{
                flex: '0 0 clamp(128px, 36vw, 195px)',
                scrollSnapAlign: 'start',
                background: '#f7f4ef',
                borderRadius: '14px',
                border: '1px solid #ebe4d8',
                padding: 0,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '100%',
                  aspectRatio: '4 / 5',
                  overflow: 'hidden',
                  background: '#ffffff',
                }}
              >
                <img
                  src={cat.image}
                  alt={cat.name}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.src = getImgSrc(hero);
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center 15%',
                    display: 'block',
                  }}
                />
              </div>
              <span
                style={{
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: '#092330',
                  lineHeight: 1.2,
                  padding: '0.55rem 0.5rem 0.65rem',
                }}
              >
                {cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Why Choose Bamas? */}
      <section
        style={{
          background: '#eef3ee',
          borderRadius: '16px',
          padding: '1.15rem 0.85rem',
          border: '1px solid #e2ebe2',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <span style={{ flex: 1, maxWidth: '64px', height: '1px', background: '#c9b37e' }} />
          <h2
            style={{
              margin: 0,
              fontFamily: 'Cormorant Garamond, serif',
              fontSize: 'clamp(1.2rem, 2.5vw, 1.55rem)',
              fontWeight: 600,
              color: '#092330',
              textAlign: 'center',
            }}
          >
            Why Choose Bamas?
          </h2>
          <span style={{ flex: 1, maxWidth: '64px', height: '1px', background: '#c9b37e' }} />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '0.5rem',
            textAlign: 'center',
          }}
        >
          {[
            { icon: Gem, label: 'Premium\nQuality' },
            { icon: ShieldCheck, label: 'Trusted\nBrand' },
            { icon: Truck, label: 'Fast\nDelivery' },
            { icon: Headphones, label: 'Dedicated\nSupport' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.25rem',
                }}
              >
                <Icon size={24} strokeWidth={1.6} color="#092330" />
                <span
                  style={{
                    fontSize: 'clamp(0.7rem, 1.5vw, 0.84rem)',
                    fontWeight: 500,
                    color: '#092330',
                    lineHeight: 1.25,
                    whiteSpace: 'pre-line',
                  }}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

