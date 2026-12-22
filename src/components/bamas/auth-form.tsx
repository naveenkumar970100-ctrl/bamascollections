import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@/lib/router-shim';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  LoaderCircle,
  LogOut,
  LayoutDashboard,
  Mail,
  Lock,
  User,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  ArrowUpRight,
  X,
  Package,
  MapPin,
  CreditCard,
  Truck,
  Calendar,
  RefreshCw,
  Copy,
  Check,
  Gift,
  Tag,
  ExternalLink,
  Star,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReviewModal } from './review-modal';
import { supabase } from '@/integrations/supabase/client';
import {
  validateName,
  validateEmail,
  validatePhone,
  validateIdentifier,
  validatePassword,
  validateConfirmPassword,
  validateAddress,
  validateCity,
  validateState,
  validatePincode,
} from '@/lib/validation';
import { useCustomer } from './auth-context';
import { api } from '@/lib/api';
import { cart } from '@/lib/cart';
import bamasLogo from '@/assets/bamas-logo.jpg';
import hero from '@/assets/saree-hero.jpg';
import rose from '@/assets/rose-saree.jpg';
import ivory from '@/assets/ivory-saree.jpg';
import wine from '@/assets/wine-saree.jpg';
import sapphire from '@/assets/sapphire-saree.jpg';
import maroon from '@/assets/maroon-saree.jpg';
import tissue from '@/assets/tissue-saree.jpg';
import lavender from '@/assets/lavender-saree.jpg';

const toSrc = (img: any): string => (typeof img === 'string' ? img : img?.src || '');

const imageMap: Record<string, string> = {
  '/assets/saree-hero.jpg': toSrc(hero),
  '/assets/rose-saree.jpg': toSrc(rose),
  '/assets/ivory-saree.jpg': toSrc(ivory),
  '/assets/wine-saree.jpg': toSrc(wine),
  '/assets/sapphire-saree.jpg': toSrc(sapphire),
  '/assets/maroon-saree.jpg': toSrc(maroon),
  '/assets/tissue-saree.jpg': toSrc(tissue),
  '/assets/lavender-saree.jpg': toSrc(lavender),
  emerald: toSrc(hero),
  rose: toSrc(rose),
  ivory: toSrc(ivory),
  wine: toSrc(wine),
  sapphire: toSrc(sapphire),
  'maroon-bridal': toSrc(maroon),
  tissue: toSrc(tissue),
  lavender: toSrc(lavender),
};

function getSareeImage(p: any) {
  const imgStr = typeof p?.image === 'string' ? p.image : p?.image?.src || '';
  if (imgStr && (imgStr.startsWith('http') || imgStr.startsWith('data:') || imgStr.startsWith('/'))) {
    return imgStr;
  }
  return imageMap[imgStr] || imageMap[p?.slug] || imgStr || toSrc(ivory);
}

const image = toSrc(ivory);

export function AuthForm({
  mode,
  inProfileCard = false,
  onAuthSuccess,
}: {
  mode: 'login' | 'register' | 'reset';
  inProfileCard?: boolean;
  onAuthSuccess?: (user: any) => void;
}) {
  const { user, ready, logout } = useCustomer();
  const navigate = useNavigate();

  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset'>(mode);
  useEffect(() => {
    setAuthMode(mode);
  }, [mode]);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [show, setShow] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [forgot, setForgot] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [authTouched, setAuthTouched] = useState<Record<string, boolean>>({});

  // Pending booking information if navigated from "Book Now"
  const [pendingBookingInfo] = useState<any | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem('bamas_pending_booking');
        return stored ? JSON.parse(stored) : null;
      } catch {
        return null;
      }
    }
    return null;
  });

  const handlePostAuthSuccess = (userData: any) => {
    if (typeof window !== 'undefined' && userData) {
      try {
        localStorage.setItem('bamas_user', JSON.stringify(userData));
        if (userData.token) {
          localStorage.setItem('bamas_token', userData.token);
        }
      } catch {}
    }

    window.dispatchEvent(new Event('bamas_auth_changed'));
    onAuthSuccess?.(userData);

    if (userData?.role === 'admin') {
      setMessage('Welcome, Administrator! Redirecting to Admin Dashboard...');
      setTimeout(() => navigate({ to: '/admin' }), 600);
      return;
    }

    if (typeof window !== 'undefined') {
      const pendingBookingStr = sessionStorage.getItem('bamas_pending_booking');
      if (pendingBookingStr) {
        try {
          const pending = JSON.parse(pendingBookingStr);
          sessionStorage.removeItem('bamas_pending_booking');
          sessionStorage.setItem('bamas_auto_checkout_saree', JSON.stringify(pending));
          setMessage('Account verified! Redirecting back to your payment page...');
          setTimeout(() => {
            window.location.href = pending.origin || '/';
          }, 500);
          return;
        } catch {}
      }

      const urlParams = new URLSearchParams(window.location.search);
      const redirectUrl = urlParams.get('redirect');
      if (redirectUrl) {
        setMessage('Signed in successfully! Redirecting back...');
        setTimeout(() => {
          navigate({ to: redirectUrl as any });
        }, 600);
        return;
      }
    }

    setMessage('Welcome back! Signed in successfully.');
    if (window.location.pathname !== '/profile') {
      setTimeout(() => navigate({ to: '/profile' }), 600);
    }
  };

  // Real-time validation checks
  const nameVal = validateName(name, 'Full name');
  const idVal = validateIdentifier(identifier);
  const passVal = validatePassword(password);
  const confirmVal = validateConfirmPassword(password, confirmPassword);

  useEffect(() => {
    if (authMode === 'reset') {
      setRecovery(new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery');
    }
  }, [authMode]);

  useEffect(() => {
    let active = true;
    if (!user || authMode === 'reset') return;
    if (user.name) {
      setName(user.name);
    } else if (user.id) {
      supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .single()
        .then(({ data, error }) => {
          if (!active) return;
          if (!error && data?.display_name) setName(data.display_name);
        });
    }
    return () => {
      active = false;
    };
  }, [user, mode]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    setAuthTouched({ name: true, identifier: true, password: true, confirmPassword: true });

    try {
      if (authMode === 'register' && !forgot) {
        if (!nameVal.valid) throw new Error(nameVal.error);
        if (!idVal.valid) throw new Error(idVal.error);
        if (!passVal.valid) throw new Error(passVal.error);
        if (!confirmVal.valid) throw new Error(confirmVal.error);
      } else if (forgot) {
        const emailCheck = validateEmail(identifier, true);
        if (!emailCheck.valid) throw new Error(emailCheck.error);
      } else if (authMode === 'login') {
        if (!idVal.valid) throw new Error(idVal.error);
        if (!password) throw new Error('Please enter your account password.');
      }

      if (authMode === 'reset') {
        if (!recovery) throw new Error('Please open the password recovery link from your email.');
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setMessage('Your password has been updated.');
      } else if (user) {
        // Update profile in MERN backend
        try {
          await api.auth.updateProfile({ name: name.trim() });
          setMessage('Your profile has been saved.');
          window.dispatchEvent(new Event('bamas_auth_changed'));
        } catch {
          // Fallback to Supabase if backend was unreachable
          const { error } = await supabase
            .from('profiles')
            .update({ display_name: name.trim() })
            .eq('id', user.id);
          if (error) throw error;
          setMessage('Your profile has been saved.');
        }
      } else if (forgot) {
        const cleanEmail = identifier.trim();
        if (!cleanEmail || !cleanEmail.includes('@')) {
          throw new Error('Please enter a valid registered email address to receive password reset instructions.');
        }
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage('Check your email for a password reset link.');
      } else if (authMode === 'register') {
        // Register in MERN Express + MongoDB Atlas backend
        const cleanIdentifier = identifier.trim();
        if (!name.trim()) {
          throw new Error('Please provide your full name.');
        }
        if (!cleanIdentifier) {
          throw new Error('Please enter your email address or mobile number.');
        }
        if (!password || password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match. Please verify your confirm password.');
        }

        const isEmail = cleanIdentifier.includes('@');
        const regPayload: { name: string; email?: string; phone?: string; password: string; confirmPassword?: string } = {
          name: name.trim(),
          password,
          confirmPassword,
        };

        if (isEmail) {
          regPayload.email = cleanIdentifier;
        } else {
          regPayload.phone = cleanIdentifier;
        }

        try {
          const res = await api.auth.register(regPayload);
          setMessage('Account successfully created! Welcome to Bamas Collection.');
          handlePostAuthSuccess(res.data);
        } catch (apiErr: any) {
          // Try Supabase as backup if identifier is email
          if (isEmail) {
            try {
              const { data, error } = await supabase.auth.signUp({
                email: cleanIdentifier,
                password,
                options: {
                  data: { display_name: name.trim() },
                  emailRedirectTo: window.location.origin,
                },
              });
              if (error) throw error;
              if (data.session) {
                handlePostAuthSuccess({ email: cleanIdentifier, role: 'customer' });
              } else {
                setMessage('Check your email to confirm your account before signing in.');
              }
            } catch {
              throw apiErr;
            }
          } else {
            throw apiErr;
          }
        }
      } else {
        // Login with MERN Express + MongoDB Atlas backend (Role-based)
        const cleanIdentifier = identifier.trim();
        if (!cleanIdentifier) {
          throw new Error('Please enter your email or mobile number.');
        }
        if (!password) {
          throw new Error('Please enter your password.');
        }

        try {
          const res = await api.auth.login({
            identifier: cleanIdentifier,
            password,
          });

          handlePostAuthSuccess(res.data);
        } catch (apiErr: any) {
          // Fallback to Supabase if identifier is email
          if (cleanIdentifier.includes('@')) {
            try {
              const { data: sbData, error } = await supabase.auth.signInWithPassword({
                email: cleanIdentifier,
                password,
              });
              if (error) throw error;
              const fallbackUser = {
                id: sbData?.user?.id || 'sb_' + Date.now(),
                email: cleanIdentifier,
                name: sbData?.user?.user_metadata?.display_name || cleanIdentifier.split('@')[0],
                role: 'customer',
              };
              handlePostAuthSuccess(fallbackUser);
            } catch {
              throw apiErr;
            }
          } else {
            throw apiErr;
          }
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    api.auth.logout();
    logout?.();
    setMessage('');
    setError('');
    try {
      await supabase.auth.signOut();
    } catch {}
    window.dispatchEvent(new Event('bamas_auth_changed'));
    navigate({ to: '/login', replace: true });
  }

  const account = Boolean(user) && authMode !== 'reset';
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (isAdmin && !inProfileCard && authMode !== 'reset') {
      navigate({ to: '/admin', replace: true });
    }
  }, [isAdmin, inProfileCard, authMode, navigate]);

  // Patron Dashboard Tabs
  const [activeTab, setActiveTab] = useState<'bookings' | 'profile' | 'address' | 'perks'>('bookings');

  // Bookings / Orders State
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  // Profile Edit State
  const [patronPhone, setPatronPhone] = useState(user?.phone || '');
  const [newPassword, setNewPassword] = useState('');
  const [accountConfirmPassword, setAccountConfirmPassword] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  // Saved Delivery Address State
  const [addressStreet, setAddressStreet] = useState(user?.address?.street || '');
  const [addressCity, setAddressCity] = useState(user?.address?.city || '');
  const [addressState, setAddressState] = useState(user?.address?.state || 'Telangana');
  const [addressPincode, setAddressPincode] = useState(user?.address?.postalCode || '');
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressMsg, setAddressMsg] = useState<string | null>(null);
  const [addressErr, setAddressErr] = useState<string | null>(null);

  // Cart items state
  const [cartItems, setCartItems] = useState(() => cart.getItems());

  // Coupon copy feedback
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);

  // Delivered Order Review & Rating State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedReviewOrder, setSelectedReviewOrder] = useState<any>(null);
  const [selectedReviewItem, setSelectedReviewItem] = useState<any>(null);

  const handleOpenReviewModal = (order: any, item: any) => {
    setSelectedReviewOrder(order);
    setSelectedReviewItem(item);
    setReviewModalOpen(true);
  };

  async function fetchMyOrders() {
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const res = await api.orders.getMyOrders();
      setOrders(res.data || []);
    } catch (err: any) {
      setOrdersError(err.message || 'Unable to retrieve your bookings.');
    } finally {
      setLoadingOrders(false);
    }
  }

  useEffect(() => {
    if (isAdmin) {
      navigate({ to: '/admin', replace: true });
    }
  }, [isAdmin, navigate]);

  useEffect(() => {
    if (account) {
      fetchMyOrders();
      setName(user?.name || '');
      setPatronPhone(user?.phone || '');
      if (user?.address) {
        setAddressStreet(user.address.street || '');
        setAddressCity(user.address.city || '');
        setAddressState(user.address.state || 'Telangana');
        setAddressPincode(user.address.postalCode || '');
      }
    }
  }, [account, user]);

  useEffect(() => {
    const handleCartSync = () => setCartItems(cart.getItems());
    const handleOrderSync = () => fetchMyOrders();
    const handleReviewSync = () => fetchMyOrders();
    window.addEventListener('bamas_cart_updated', handleCartSync);
    window.addEventListener('bamas_order_created', handleOrderSync);
    window.addEventListener('bamas_review_created', handleReviewSync);
    return () => {
      window.removeEventListener('bamas_cart_updated', handleCartSync);
      window.removeEventListener('bamas_order_created', handleOrderSync);
      window.removeEventListener('bamas_review_created', handleReviewSync);
    };
  }, []);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    setProfileErr(null);

    if (newPassword && newPassword !== accountConfirmPassword) {
      setProfileErr('New password and confirm password do not match.');
      setProfileSaving(false);
      return;
    }

    try {
      const payload: any = {
        name: name.trim(),
        phone: patronPhone.trim(),
      };
      if (newPassword) {
        payload.password = newPassword;
      }
      const res = await api.auth.updateProfile(payload);
      if (res.data) {
        localStorage.setItem('bamas_user', JSON.stringify(res.data));
        window.dispatchEvent(new Event('bamas_auth_changed'));
      }
      setProfileMsg('✓ Profile details saved successfully!');
      setNewPassword('');
      setAccountConfirmPassword('');
    } catch (err: any) {
      setProfileErr(err.message || 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleSaveAddress(e: FormEvent) {
    e.preventDefault();
    setAddressSaving(true);
    setAddressMsg(null);
    setAddressErr(null);

    try {
      const addressPayload = {
        street: addressStreet.trim(),
        city: addressCity.trim(),
        state: addressState.trim(),
        postalCode: addressPincode.trim(),
        country: 'India',
      };
      const res = await api.auth.updateProfile({ address: addressPayload });
      if (res.data) {
        localStorage.setItem('bamas_user', JSON.stringify(res.data));
        window.dispatchEvent(new Event('bamas_auth_changed'));
      }
      setAddressMsg('✓ Default delivery address saved! Will auto-apply on your Silk Bag.');
    } catch (err: any) {
      setAddressErr(err.message || 'Failed to update address.');
    } finally {
      setAddressSaving(false);
    }
  }

  function handleCopyCoupon(code: string) {
    navigator.clipboard.writeText(code);
    setCopiedCoupon(code);
    setTimeout(() => setCopiedCoupon(null), 2000);
  }

  if (isAdmin) {
    return null;
  }

  if (account) {
    const totalBagCount = cartItems.reduce((acc, it) => acc + (it.quantity || 1), 0);

    return (
      <main className="section-wrap reveal" style={{ maxWidth: '1240px', margin: '0 auto', padding: '2rem 1.25rem 5rem' }}>
        {/* Top Hero Banner: Patron Identity & Quick Stats */}
        <div
          style={{
            background: 'linear-gradient(135deg, #061821 0%, #0d2a38 50%, #153748 100%)',
            borderRadius: '1.25rem',
            padding: '2rem 2.25rem',
            color: '#f8f9fa',
            border: '1px solid rgba(212, 175, 55, 0.45)',
            boxShadow: '0 20px 40px rgba(6, 24, 33, 0.25)',
            marginBottom: '2rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '1.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #d4af37 0%, #b8972e 100%)',
                  color: '#061821',
                  fontSize: '1.75rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 15px rgba(212, 175, 55, 0.4)',
                  flexShrink: 0,
                }}
              >
                {((user?.name || user?.email || 'B').charAt(0) || 'B').toUpperCase()}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                  <span style={{ color: '#d4af37', letterSpacing: '0.12em', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
                    👑 BAMAS ROYAL PRIVILEGE CLIENT
                  </span>
                  {isAdmin && (
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: '#d4af37',
                        background: 'rgba(212, 175, 55, 0.2)',
                        padding: '0.2rem 0.65rem',
                        borderRadius: '999px',
                        border: '1px solid rgba(212, 175, 55, 0.4)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <ShieldCheck size={13} /> Administrator
                    </span>
                  )}
                </div>
                <h1 style={{ margin: 0, fontSize: '1.95rem', fontWeight: 600, color: '#ffffff', fontFamily: 'var(--font-serif, serif)' }}>
                  Welcome, {user?.name || 'Valued Patron'}
                </h1>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: '#a0b9c6' }}>
                  {user?.email} {user?.phone ? `• ${user.phone}` : ''}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              {isAdmin && (
                <Button asChild size="default" style={{ background: '#d4af37', color: '#061821', fontWeight: 700, border: 'none' }}>
                  <Link to="/admin">
                    <LayoutDashboard size={16} style={{ marginRight: '0.4rem' }} /> Admin Suite
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline" size="default" style={{ borderColor: 'rgba(212, 175, 55, 0.5)', color: '#d4af37', background: 'transparent' }}>
                <Link to="/products">
                  <ShoppingBag size={16} style={{ marginRight: '0.4rem' }} /> Browse Boutique
                </Link>
              </Button>
              <Button asChild variant="outline" size="default" style={{ borderColor: 'rgba(255, 255, 255, 0.25)', color: '#ffffff', background: 'transparent' }}>
                <Link to="/cart">
                  <ShoppingBag size={16} style={{ marginRight: '0.4rem' }} /> Silk Bag ({totalBagCount})
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="default"
                onClick={handleSignOut}
                style={{ color: '#ff8585', background: 'rgba(255, 133, 133, 0.08)' }}
              >
                <LogOut size={16} style={{ marginRight: '0.4rem' }} /> Sign Out
              </Button>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              borderTop: '1px solid rgba(212, 175, 55, 0.2)',
              paddingTop: '1.25rem',
            }}
          >
            <div style={{ background: 'rgba(255, 255, 255, 0.05)', borderRadius: '0.75rem', padding: '0.85rem 1rem', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#d4af37', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                <Package size={14} /> My Bookings
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ffffff' }}>
                {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Real-time database tracked</span>
            </div>

            <div style={{ background: 'rgba(255, 255, 255, 0.05)', borderRadius: '0.75rem', padding: '0.85rem 1rem', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#34d399', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                <ShoppingBag size={14} /> Silk Bag
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ffffff' }}>
                {totalBagCount} {totalBagCount === 1 ? 'Drape' : 'Drapes'}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Reserved in active session</span>
            </div>

            <div style={{ background: 'rgba(255, 255, 255, 0.05)', borderRadius: '0.75rem', padding: '0.85rem 1rem', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fbbf24', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                <Sparkles size={14} /> Privilege Tier
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff' }}>
                Gold Patron
              </div>
              <span style={{ fontSize: '0.72rem', color: '#d4af37' }}>10% off with code BAMAS10</span>
            </div>

            <div style={{ background: 'rgba(255, 255, 255, 0.05)', borderRadius: '0.75rem', padding: '0.85rem 1rem', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#60a5fa', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                <MapPin size={14} /> Saved Destination
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {addressCity || user?.address?.city || 'Not Set'}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                {addressState || user?.address?.state || 'Add primary address'}
              </span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            borderBottom: '1px solid #e2edf0',
            marginBottom: '2rem',
            overflowX: 'auto',
            paddingBottom: '0.5rem',
          }}
        >
          {[
            { id: 'bookings', label: 'My Bookings & Orders', icon: Package, count: orders.length },
            { id: 'profile', label: 'Profile Information', icon: User },
            { id: 'address', label: 'Saved Delivery Address', icon: MapPin },
            { id: 'perks', label: 'Silk Bag & Privilege Perks', icon: Sparkles, count: totalBagCount },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.25rem',
                  borderRadius: '0.5rem',
                  border: 'none',
                  background: active ? '#092330' : 'transparent',
                  color: active ? '#d4af37' : '#527482',
                  fontWeight: active ? 700 : 600,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                  borderBottom: active ? '2px solid #d4af37' : '2px solid transparent',
                }}
              >
                <Icon size={16} color={active ? '#d4af37' : 'inherit'} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    style={{
                      background: active ? 'rgba(212, 175, 55, 0.25)' : '#e2edf0',
                      color: active ? '#ffffff' : '#092330',
                      padding: '1px 7px',
                      borderRadius: '999px',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: MY BOOKINGS & ORDERS */}
        {activeTab === 'bookings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#092330', fontFamily: 'var(--font-serif, serif)' }}>
                  Your Saree Bookings & Order History
                </h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#688897' }}>
                  All handloom sarees reserved under your patron account and verified with our weaving atelier.
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={fetchMyOrders}
                disabled={loadingOrders}
                style={{ borderColor: '#d4af37', color: '#092330', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <RefreshCw size={14} className={loadingOrders ? 'spin' : ''} />
                <span>{loadingOrders ? 'Refreshing...' : 'Refresh Orders'}</span>
              </Button>
            </div>

            {loadingOrders && orders.length === 0 ? (
              <div style={{ padding: '4rem 1rem', textAlign: 'center', background: '#ffffff', borderRadius: '1rem', border: '1px solid #dce8ec' }}>
                <LoaderCircle className="spin" size={32} style={{ color: '#d4af37', margin: '0 auto 1rem' }} />
                <p style={{ margin: 0, color: '#688897', fontSize: '0.92rem' }}>
                  Connecting to master atelier registry to fetch your bookings...
                </p>
              </div>
            ) : ordersError ? (
              <div style={{ padding: '2rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '0.75rem', color: '#b91c1c', textAlign: 'center' }}>
                <p style={{ margin: '0 0 1rem', fontSize: '0.92rem' }}>{ordersError}</p>
                <Button onClick={fetchMyOrders} size="sm" style={{ background: '#092330', color: '#ffffff' }}>
                  Try Again
                </Button>
              </div>
            ) : orders.length === 0 ? (
              /* Empty State */
              <div
                style={{
                  background: '#ffffff',
                  borderRadius: '1rem',
                  border: '1px solid #dce8ec',
                  padding: '4rem 2rem',
                  textAlign: 'center',
                  boxShadow: '0 4px 20px rgba(9, 35, 48, 0.03)',
                }}
              >
                <div
                  style={{
                    width: '68px',
                    height: '68px',
                    borderRadius: '50%',
                    background: 'rgba(212, 175, 55, 0.12)',
                    color: '#d4af37',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1.25rem',
                  }}
                >
                  <ShoppingBag size={32} />
                </div>
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.4rem', fontWeight: 700, color: '#092330', fontFamily: 'var(--font-serif, serif)' }}>
                  No Saree Bookings Yet
                </h3>
                <p style={{ margin: '0 auto 1.5rem', color: '#688897', fontSize: '0.9rem', maxWidth: '440px', lineHeight: 1.5 }}>
                  You haven't reserved any handloom silk sarees yet. Explore our bridal trousseaus, tissue weaves, and pure mulberry silks with complimentary pan-India shipping.
                </p>
                <Button asChild style={{ background: '#092330', color: '#d4af37', border: '1px solid #d4af37', padding: '0.75rem 1.75rem', borderRadius: '0.5rem', fontWeight: 700 }}>
                  <Link to="/products">
                    Explore Saree Collection <ArrowRight size={16} style={{ marginLeft: '0.4rem' }} />
                  </Link>
                </Button>
              </div>
            ) : (
              /* Orders List */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {orders.map((order) => {
                  const orderNum = order._id?.toString().slice(-6).toUpperCase() || 'ORDER';
                  const dateStr = order.createdAt
                    ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Recent Booking';

                  const isConfirmed = order.status === 'Confirmed' || order.isPaid;
                  const isShipped = order.status === 'Shipped' || order.status === 'In Transit';
                  const isDelivered = order.status === 'Delivered';

                  return (
                    <div
                      key={order._id}
                      style={{
                        background: '#ffffff',
                        borderRadius: '0.85rem',
                        border: '1px solid #dce8ec',
                        boxShadow: '0 2px 12px rgba(9, 35, 48, 0.04)',
                        overflow: 'hidden',
                      }}
                    >
                      {/* Order Card Header */}
                      <div
                        style={{
                          background: '#f8fafc',
                          padding: '1rem 1.25rem',
                          borderBottom: '1px solid #e2edf0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '0.75rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                          <div>
                            <span style={{ fontSize: '0.7rem', color: '#688897', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>
                              Booking ID
                            </span>
                            <span style={{ fontSize: '1rem', fontWeight: 800, color: '#092330', fontFamily: 'monospace' }}>
                              #{orderNum}
                            </span>
                          </div>

                          <div style={{ height: '24px', width: '1px', background: '#cbd5e1' }} />

                          <div>
                            <span style={{ fontSize: '0.7rem', color: '#688897', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>
                              Placed On
                            </span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#092330' }}>
                              {dateStr}
                            </span>
                          </div>

                          <div style={{ height: '24px', width: '1px', background: '#cbd5e1' }} />

                          <div>
                            <span style={{ fontSize: '0.7rem', color: '#688897', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>
                              Payment Status
                            </span>
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#16a34a' }}>
                              {order.isPaid ? '✓ Paid' : 'Pending'} ({order.paymentMethod || 'Online'})
                            </span>
                          </div>
                        </div>

                        {/* Status Badge & Total */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: '999px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              background: isDelivered
                                ? '#ecfdf5'
                                : isShipped
                                ? '#eff6ff'
                                : isConfirmed
                                ? 'rgba(212, 175, 55, 0.15)'
                                : '#fef3c7',
                              color: isDelivered
                                ? '#059669'
                                : isShipped
                                ? '#2563eb'
                                : isConfirmed
                                ? '#b45309'
                                : '#d97706',
                              border: isConfirmed ? '1px solid rgba(212, 175, 55, 0.4)' : 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            {isDelivered
                              ? '✨ Delivered'
                              : isShipped
                              ? '🚚 In Transit'
                              : isConfirmed
                              ? '✓ Confirmed & Weaving'
                              : '⏳ Processing'}
                          </span>

                          <div style={{ textAlign: 'right' }}>
                            <span style={{ fontSize: '0.7rem', color: '#688897', textTransform: 'uppercase', display: 'block' }}>
                              Total Amount
                            </span>
                            <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#092330' }}>
                              ₹{(order.totalPrice || 0).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Order Items */}
                      <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                        {(order.orderItems || []).map((item: any, idx: number) => {
                          const itemImg = getSareeImage(item);
                          return (
                            <div
                              key={idx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '1rem',
                                padding: '0.65rem 0',
                                borderBottom: idx < order.orderItems.length - 1 ? '1px solid #f1f5f9' : 'none',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: 0 }}>
                                <img
                                  src={itemImg}
                                  alt={item.name}
                                  loading="lazy"
                                  decoding="async"
                                  style={{
                                    width: '54px',
                                    height: '68px',
                                    borderRadius: '6px',
                                    objectFit: 'cover',
                                    border: '1px solid #e2e8f0',
                                    flexShrink: 0,
                                  }}
                                  onError={(e) => {
                                    e.currentTarget.src = toSrc(ivory);
                                  }}
                                />
                                <div style={{ minWidth: 0 }}>
                                  <h4 style={{ margin: '0 0 2px', fontSize: '0.95rem', fontWeight: 700, color: '#092330' }}>
                                    {item.name}
                                  </h4>
                                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>
                                    Quantity: {item.quantity || item.qty || 1} · Pure Silk Mark Certified
                                  </p>
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#092330', flexShrink: 0 }}>
                                  ₹{((item.price || 0) * (item.quantity || item.qty || 1)).toLocaleString('en-IN')}
                                </span>

                                {isDelivered && (
                                  <Button
                                    size="sm"
                                    type="button"
                                    onClick={() => handleOpenReviewModal(order, item)}
                                    style={{
                                      background: 'linear-gradient(135deg, #092330 0%, #153c50 100%)',
                                      color: '#d4af37',
                                      border: '1px solid #d4af37',
                                      fontSize: '0.78rem',
                                      fontWeight: 700,
                                      height: '32px',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.35rem',
                                      cursor: 'pointer',
                                      boxShadow: '0 2px 6px rgba(9, 35, 48, 0.15)',
                                    }}
                                  >
                                    <Star size={13} fill="#d4af37" color="#d4af37" />
                                    <span>Rate & Review</span>
                                  </Button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Order Footer & Actions */}
                      <div
                        style={{
                          background: '#fafbfc',
                          padding: '0.85rem 1.25rem',
                          borderTop: '1px solid #e2edf0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '0.75rem',
                          fontSize: '0.82rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748b' }}>
                          <MapPin size={14} color="#d4af37" />
                          <span>
                            Delivery to:{' '}
                            <strong style={{ color: '#092330' }}>
                              {order.shippingAddress?.fullName || user?.name},{' '}
                              {order.shippingAddress?.city || 'India'}
                            </strong>
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                          {isDelivered && order.orderItems && order.orderItems.length > 0 && (
                            <Button
                              size="sm"
                              type="button"
                              onClick={() => handleOpenReviewModal(order, order.orderItems[0])}
                              style={{
                                background: 'linear-gradient(135deg, #d4af37 0%, #b8972e 100%)',
                                color: '#092330',
                                fontWeight: 800,
                                fontSize: '0.78rem',
                                height: '30px',
                                border: 'none',
                                boxShadow: '0 2px 8px rgba(212, 175, 55, 0.3)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                cursor: 'pointer',
                              }}
                            >
                              <Star size={13} fill="#092330" color="#092330" />
                              <span>Rate Saree & Photos</span>
                            </Button>
                          )}

                          <a
                            href={`https://wa.me/919876543210?text=${encodeURIComponent(
                              `Hello Bamas Collection, please share the tracking details for my saree booking #${orderNum}.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              color: '#047857',
                              background: '#ecfdf5',
                              padding: '5px 12px',
                              borderRadius: '6px',
                              textDecoration: 'none',
                              fontWeight: 700,
                              fontSize: '0.78rem',
                              border: '1px solid rgba(4, 120, 87, 0.2)',
                            }}
                          >
                            <span>WhatsApp Updates</span>
                            <ExternalLink size={12} />
                          </a>

                          <Button asChild size="sm" variant="outline" style={{ height: '30px', fontSize: '0.78rem' }}>
                            <Link to="/products">Re-order Saree</Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PERSONAL PROFILE */}
        {activeTab === 'profile' && (
          <div
            style={{
              background: '#ffffff',
              borderRadius: '1rem',
              padding: '2rem',
              border: '1px solid #dce8ec',
              boxShadow: '0 4px 20px rgba(9, 35, 48, 0.03)',
              maxWidth: '680px',
            }}
          >
            <div style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700, color: '#092330', fontFamily: 'var(--font-serif, serif)' }}>
                Personal Profile Credentials
              </h2>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#688897' }}>
                Update your registered patron name, primary mobile number, and account security credentials.
              </p>
            </div>

            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#092330', marginBottom: '0.35rem' }}>
                  Full Legal Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  style={{
                    width: '100%',
                    height: '44px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    padding: '0 12px',
                    fontSize: '0.9rem',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#092330', marginBottom: '0.35rem' }}>
                  Primary Contact Mobile Number *
                </label>
                <input
                  type="tel"
                  value={patronPhone}
                  onChange={(e) => setPatronPhone(e.target.value)}
                  placeholder="e.g. 9876543210 (used for insured courier handover)"
                  style={{
                    width: '100%',
                    height: '44px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    padding: '0 12px',
                    fontSize: '0.9rem',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#092330', marginBottom: '0.35rem' }}>
                  Registered Email Address (Verified)
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  style={{
                    width: '100%',
                    height: '44px',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    padding: '0 12px',
                    fontSize: '0.9rem',
                    background: '#f8fafc',
                    color: '#64748b',
                  }}
                />
                <span style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 600, display: 'block', marginTop: '4px' }}>
                  ✓ Verified Patron Identity
                </span>
              </div>

              {/* Security Password Update */}
              <div style={{ borderTop: '1px solid #e2edf0', paddingTop: '1.25rem', marginTop: '0.5rem' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#092330', display: 'block', marginBottom: '0.75rem' }}>
                  Change Account Password (Optional)
                </span>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#64748b', marginBottom: '0.25rem' }}>
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      style={{
                        width: '100%',
                        height: '40px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        padding: '0 12px',
                        fontSize: '0.85rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#64748b', marginBottom: '0.25rem' }}>
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      value={accountConfirmPassword}
                      onChange={(e) => setAccountConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      style={{
                        width: '100%',
                        height: '40px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        padding: '0 12px',
                        fontSize: '0.85rem',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>
              </div>

              {profileErr && (
                <div style={{ padding: '0.65rem 0.85rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', color: '#b91c1c', fontSize: '0.82rem' }}>
                  {profileErr}
                </div>
              )}

              {profileMsg && (
                <div style={{ padding: '0.65rem 0.85rem', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '6px', color: '#065f46', fontSize: '0.82rem', fontWeight: 600 }}>
                  {profileMsg}
                </div>
              )}

              <Button
                type="submit"
                disabled={profileSaving}
                style={{
                  background: '#092330',
                  color: '#ffffff',
                  fontWeight: 700,
                  height: '44px',
                  borderRadius: '6px',
                  border: '1px solid #d4af37',
                  marginTop: '0.5rem',
                }}
              >
                {profileSaving ? (
                  <>
                    <LoaderCircle size={16} className="spin" style={{ marginRight: '0.5rem' }} />
                    Saving Changes...
                  </>
                ) : (
                  'Save Profile Changes'
                )}
              </Button>
            </form>
          </div>
        )}

        {/* TAB 3: SAVED DELIVERY ADDRESS */}
        {activeTab === 'address' && (
          <div
            style={{
              background: '#ffffff',
              borderRadius: '1rem',
              padding: '2rem',
              border: '1px solid #dce8ec',
              boxShadow: '0 4px 20px rgba(9, 35, 48, 0.03)',
              maxWidth: '680px',
            }}
          >
            <div style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700, color: '#092330', fontFamily: 'var(--font-serif, serif)' }}>
                Primary Delivery Destination
              </h2>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#688897' }}>
                Set your default delivery address so it automatically pre-fills during 1-click Silk Bag checkout.
              </p>
            </div>

            <form onSubmit={handleSaveAddress} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#092330', marginBottom: '0.35rem' }}>
                  Street / House Address *
                </label>
                <input
                  type="text"
                  required
                  value={addressStreet}
                  onChange={(e) => setAddressStreet(e.target.value)}
                  placeholder="Flat/House No., Building, Street Name"
                  style={{
                    width: '100%',
                    height: '44px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    padding: '0 12px',
                    fontSize: '0.9rem',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#092330', marginBottom: '0.35rem' }}>
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressCity}
                    onChange={(e) => setAddressCity(e.target.value)}
                    placeholder="e.g. Hyderabad"
                    style={{
                      width: '100%',
                      height: '44px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      padding: '0 12px',
                      fontSize: '0.9rem',
                      outline: 'none',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#092330', marginBottom: '0.35rem' }}>
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressState}
                    onChange={(e) => setAddressState(e.target.value)}
                    placeholder="e.g. Telangana"
                    style={{
                      width: '100%',
                      height: '44px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      padding: '0 12px',
                      fontSize: '0.9rem',
                      outline: 'none',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#092330', marginBottom: '0.35rem' }}>
                    PIN Code (6 Digits) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={addressPincode}
                    onChange={(e) => setAddressPincode(e.target.value)}
                    placeholder="e.g. 500033"
                    style={{
                      width: '100%',
                      height: '44px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      padding: '0 12px',
                      fontSize: '0.9rem',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>

              {addressErr && (
                <div style={{ padding: '0.65rem 0.85rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', color: '#b91c1c', fontSize: '0.82rem' }}>
                  {addressErr}
                </div>
              )}

              {addressMsg && (
                <div style={{ padding: '0.65rem 0.85rem', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '6px', color: '#065f46', fontSize: '0.82rem', fontWeight: 600 }}>
                  {addressMsg}
                </div>
              )}

              <Button
                type="submit"
                disabled={addressSaving}
                style={{
                  background: '#092330',
                  color: '#ffffff',
                  fontWeight: 700,
                  height: '44px',
                  borderRadius: '6px',
                  border: '1px solid #d4af37',
                  marginTop: '0.5rem',
                }}
              >
                {addressSaving ? (
                  <>
                    <LoaderCircle size={16} className="spin" style={{ marginRight: '0.5rem' }} />
                    Saving Address...
                  </>
                ) : (
                  'Save Delivery Address'
                )}
              </Button>
            </form>
          </div>
        )}

        {/* TAB 4: SILK BAG & PRIVILEGE PERKS */}
        {activeTab === 'perks' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
            {/* Active Silk Bag Items */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '1rem',
                padding: '1.75rem',
                border: '1px solid #dce8ec',
                boxShadow: '0 4px 20px rgba(9, 35, 48, 0.03)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#092330', fontFamily: 'var(--font-serif, serif)' }}>
                  Active Silk Bag ({totalBagCount})
                </h3>
                <Link to="/cart" style={{ fontSize: '0.82rem', color: '#0e7490', fontWeight: 700, textDecoration: 'none' }}>
                  Open Full Cart →
                </Link>
              </div>

              {cartItems.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', background: '#f8fafc', borderRadius: '0.75rem' }}>
                  <ShoppingBag size={28} color="#94a3b8" style={{ margin: '0 auto 0.75rem' }} />
                  <p style={{ margin: '0 0 1rem', color: '#64748b', fontSize: '0.88rem' }}>Your silk bag is currently empty.</p>
                  <Button asChild size="sm" style={{ background: '#092330', color: '#d4af37' }}>
                    <Link to="/products">Browse Saree Vault</Link>
                  </Button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.85rem',
                        padding: '0.65rem',
                        background: '#f8fafc',
                        borderRadius: '0.5rem',
                        border: '1px solid #e2edf0',
                      }}
                    >
                      <img src={typeof item.image === 'string' ? item.image : (item.image as any)?.src || ''} alt={item.name} loading="lazy" decoding="async" style={{ width: '48px', height: '60px', objectFit: 'cover', borderRadius: '4px' }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h4 style={{ margin: '0 0 2px', fontSize: '0.88rem', fontWeight: 700, color: '#092330', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.name}
                        </h4>
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Qty: {item.quantity}</span>
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#092330' }}>
                        ₹{((item.price || 0) * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}

                  <Button asChild style={{ width: '100%', marginTop: '0.75rem', background: '#092330', color: '#d4af37', border: '1px solid #d4af37', fontWeight: 700 }}>
                    <Link to="/cart">Proceed to 1-Click Checkout →</Link>
                  </Button>
                </div>
              )}
            </div>

            {/* Privilege Coupons & VIP Concierge */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div
                style={{
                  background: '#ffffff',
                  borderRadius: '1rem',
                  padding: '1.75rem',
                  border: '1px solid #dce8ec',
                  boxShadow: '0 4px 20px rgba(9, 35, 48, 0.03)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <Gift size={20} color="#d4af37" />
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#092330', fontFamily: 'var(--font-serif, serif)' }}>
                    Exclusive Patron Privilege Codes
                  </h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {[
                    { code: 'BAMAS10', title: '10% Handloom Privilege', desc: 'Valid on all silk sarees and celebratory handlooms' },
                    { code: 'ROYAL15', title: '15% Bridal Atelier Voucher', desc: 'For trousseau and wedding bookings above ₹25,000' },
                    { code: 'HERITAGE', title: '₹2,000 Complimentary Voucher', desc: 'Instant voucher off total payable at checkout' },
                  ].map((coupon) => (
                    <div
                      key={coupon.code}
                      style={{
                        padding: '0.85rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px dashed #d4af37',
                        background: '#fffdf7',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2px' }}>
                          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#092330', fontFamily: 'monospace' }}>
                            {coupon.code}
                          </span>
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#b45309', background: 'rgba(212, 175, 55, 0.2)', padding: '1px 6px', borderRadius: '4px' }}>
                            Active
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b' }}>{coupon.desc}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyCoupon(coupon.code)}
                        style={{
                          background: copiedCoupon === coupon.code ? '#ecfdf5' : '#092330',
                          color: copiedCoupon === coupon.code ? '#059669' : '#d4af37',
                          border: 'none',
                          padding: '6px 12px',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        {copiedCoupon === coupon.code ? (
                          <>
                            <Check size={12} /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy size={12} /> Copy
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* VIP Concierge Assistance */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #092330 0%, #153c50 100%)',
                  borderRadius: '1rem',
                  padding: '1.5rem',
                  color: '#ffffff',
                  border: '1px solid rgba(212, 175, 55, 0.3)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#d4af37', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                  <Sparkles size={14} /> VIP Atelier Concierge
                </div>
                <h4 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem', fontWeight: 700, color: '#ffffff' }}>
                  Personal Drape & Weaving Consultation
                </h4>
                <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: '#a0b9c6', lineHeight: 1.5 }}>
                  Need custom color dyeing, blouse stitching, or bridal trousseau guidance? Connect directly with our master weavers in Hyderabad.
                </p>
                <a
                  href="https://wa.me/919876543210?text=Hello%20Bamas%20Collection,%20I%20am%20a%20patron%20and%20would%20like%20a%20private%20saree%20consultation."
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: '#25D366',
                    color: '#ffffff',
                    padding: '0.65rem 1.25rem',
                    borderRadius: '6px',
                    textDecoration: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                  }}
                >
                  <span>Chat on WhatsApp</span>
                  <ExternalLink size={14} />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Customer Review & Image Upload Modal for Delivered Bookings */}
        {reviewModalOpen && selectedReviewItem && (
          <ReviewModal
            open={reviewModalOpen}
            order={selectedReviewOrder}
            item={selectedReviewItem}
            onClose={() => {
              setReviewModalOpen(false);
              setSelectedReviewOrder(null);
              setSelectedReviewItem(null);
            }}
            onSuccess={() => {
              fetchMyOrders();
            }}
          />
        )}
      </main>
    );
  }

  return (
    <main
      className="auth-redesigned-page"
      style={{
        width: '100%',
        minHeight: inProfileCard ? 'auto' : '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: inProfileCard ? '0' : '1.25rem 1rem 2rem',
        background: '#ffffff',
        boxSizing: 'border-box',
        fontFamily: 'Manrope, sans-serif',
        position: 'relative',
      }}
    >
      {!inProfileCard && (
        <div style={{ width: '100%', maxWidth: '720px', marginBottom: '0.75rem' }}>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.42rem 0.85rem',
              borderRadius: '999px',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#092330',
              fontSize: '0.8rem',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to Home</span>
          </Link>
        </div>
      )}
      <style>{`
        .bamas-ref-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 100%;
          max-width: 720px;
          margin: 0 auto;
          gap: 1rem;
          padding: 0.5rem;
          box-sizing: border-box;
        }
        @media (min-width: 768px) {
          .bamas-ref-container {
            flex-direction: row;
            align-items: center;
            justify-content: center;
            gap: 2.75rem;
            padding: 1.5rem;
          }
        }
        .bamas-ref-logo-badge {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          overflow: hidden;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
          border: 1.5px solid #e2e8f0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #ffffff;
        }
        @media (min-width: 768px) {
          .bamas-ref-logo-badge {
            width: 112px;
            height: 112px;
          }
        }
        .bamas-ref-input {
          width: 100%;
          height: 42px;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 0 0.85rem;
          font-size: 0.88rem;
          color: #0f172a;
          outline: none;
          box-sizing: border-box;
          transition: all 0.2s ease;
          font-family: inherit;
        }
        .bamas-ref-input:focus {
          background: #ffffff !important;
          border-color: #092330 !important;
          box-shadow: 0 0 0 2px rgba(9, 35, 48, 0.1) !important;
        }
      `}</style>

      <div className="bamas-ref-container">
        {/* Left Column: Compact Brand Emblem */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <div className="bamas-ref-logo-badge">
            <img
              src={toSrc(bamasLogo)}
              alt="Bamas Collection"
              loading="eager"
              decoding="async"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => {
                e.currentTarget.src = toSrc(hero);
              }}
            />
          </div>
        </div>

        {/* Right Column: Compact Form Layout */}
        <div style={{ width: '100%', maxWidth: '360px', boxSizing: 'border-box' }}>
          <h1
            style={{
              margin: '0 0 0.3rem',
              fontSize: '1.55rem',
              fontWeight: 700,
              color: '#092330',
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
            }}
          >
            {authMode === 'reset'
              ? 'Set New Password'
              : forgot
              ? 'Forgot Password'
              : authMode === 'register'
              ? 'Create an account'
              : 'Welcome back'}
          </h1>

          <p
            style={{
              margin: '0 0 1.15rem',
              fontSize: '0.84rem',
              color: '#64748b',
              lineHeight: 1.45,
            }}
          >
            {authMode === 'reset'
              ? 'Choose a secure new password for your customer account.'
              : forgot
              ? 'Enter your registered email to receive password reset instructions.'
              : authMode === 'register'
              ? 'Sign up to manage your orders, bookings, and customer profile.'
              : 'Sign in to access your orders, bookings, and customer profile.'}
          </p>

          {error && (
            <div
              role="alert"
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1.25rem',
              }}
            >
              <X size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div
              role="status"
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#15803d',
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1.25rem',
              }}
            >
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>{message}</span>
            </div>
          )}

          {/* Saree Booking Pending Notice */}
          {(pendingBookingInfo?.saree || pendingBookingInfo?.cartItems) && (
            <div
              style={{
                background: 'rgba(212, 175, 55, 0.12)',
                border: '1.5px solid rgba(212, 175, 55, 0.45)',
                borderRadius: '10px',
                padding: '0.8rem 1rem',
                fontSize: '0.84rem',
                color: '#715100',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                boxShadow: '0 2px 8px rgba(212, 175, 55, 0.15)',
              }}
            >
              <Sparkles size={20} color="#d4af37" style={{ flexShrink: 0 }} />
              <div>
                <strong style={{ color: '#092330', display: 'block', fontSize: '0.88rem' }}>
                  Reserve Your Handloom Saree
                </strong>
                <span>
                  Please sign in or create an account to complete your reservation
                  {pendingBookingInfo.saree
                    ? ` for ${pendingBookingInfo.saree.name}`
                    : ` for your ${pendingBookingInfo.cartItems?.length || 0} selected sarees`}
                  .
                </span>
              </div>
            </div>
          )}

          <form onSubmit={submit}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {/* Full Name for Register Mode */}
              {authMode === 'register' && !forgot && (
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: '0.3rem',
                    }}
                  >
                    Full name
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onBlur={() => setAuthTouched((p) => ({ ...p, name: true }))}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!authTouched.name) setAuthTouched((p) => ({ ...p, name: true }));
                    }}
                    autoComplete="name"
                    placeholder="Enter your full name"
                    className="bamas-ref-input"
                  />
                  {authTouched.name && !nameVal.valid && (
                    <span style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                      {nameVal.error}
                    </span>
                  )}
                </div>
              )}

              {/* Email or Mobile Number Input */}
              {authMode !== 'reset' && (
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: '0.3rem',
                    }}
                  >
                    {forgot ? 'Registered email address' : 'Email or mobile number'}
                  </label>
                  <input
                    required
                    type={forgot ? 'email' : 'text'}
                    value={identifier}
                    onBlur={() => setAuthTouched((p) => ({ ...p, identifier: true }))}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (!authTouched.identifier) setAuthTouched((p) => ({ ...p, identifier: true }));
                    }}
                    autoComplete={authMode === 'login' ? 'username' : 'email'}
                    placeholder="you@example.com"
                    className="bamas-ref-input"
                  />
                  {authTouched.identifier && !idVal.valid && (
                    <span style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                      {idVal.error}
                    </span>
                  )}
                </div>
              )}

              {/* Password Input with Eye Toggle */}
              {!forgot && (
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: '0.3rem',
                    }}
                  >
                    {authMode === 'reset' ? 'New Password' : 'Password'}
                  </label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      required
                      type={show ? 'text' : 'password'}
                      value={password}
                      onBlur={() => setAuthTouched((p) => ({ ...p, password: true }))}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (!authTouched.password) setAuthTouched((p) => ({ ...p, password: true }));
                      }}
                      minLength={6}
                      autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                      placeholder="••••••••"
                      className="bamas-ref-input"
                      style={{ paddingRight: '2.8rem' }}
                    />
                    <button
                      type="button"
                      aria-label={show ? 'Hide password' : 'Show password'}
                      onClick={() => setShow(!show)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#94a3b8',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {show ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {authTouched.password && !passVal.valid && (
                    <span style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                      {passVal.error}
                    </span>
                  )}
                </div>
              )}

              {/* Confirm Password for Register Mode */}
              {authMode === 'register' && !forgot && (
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: '0.45rem',
                    }}
                  >
                    Confirm password
                  </label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      required
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onBlur={() => setAuthTouched((p) => ({ ...p, confirmPassword: true }))}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (!authTouched.confirmPassword) setAuthTouched((p) => ({ ...p, confirmPassword: true }));
                      }}
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      className="bamas-ref-input"
                      style={{ paddingRight: '2.8rem' }}
                    />
                    <button
                      type="button"
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      onClick={() => setShowConfirm(!showConfirm)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#94a3b8',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {authTouched.confirmPassword && confirmPassword && !confirmVal.valid && (
                    <span style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                      {confirmVal.error}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Primary Submit Button */}
            <button
              type="submit"
              disabled={busy || !ready || (authMode === 'reset' && !recovery)}
              style={{
                width: '100%',
                height: '42px',
                borderRadius: '8px',
                background: '#092330',
                color: '#ffffff',
                border: 'none',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: busy ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                marginTop: '1rem',
                transition: 'opacity 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!busy) e.currentTarget.style.opacity = '0.92';
              }}
              onMouseLeave={(e) => {
                if (!busy) e.currentTarget.style.opacity = '1';
              }}
            >
              {busy ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  <span>Processing...</span>
                </>
              ) : authMode === 'reset' ? (
                'Update Password'
              ) : forgot ? (
                'Send Reset Link'
              ) : authMode === 'register' ? (
                'Create Account'
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          {/* Links: Forgot Password & Register/Login Switcher */}
          <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
            {authMode === 'login' && !forgot && (
              <button
                type="button"
                onClick={() => {
                  setForgot(true);
                  setError('');
                  setMessage('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#1e3a8a',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  padding: 0,
                  display: 'block',
                  margin: '0 auto 0.75rem',
                }}
              >
                Forgot password?
              </button>
            )}

            {authMode !== 'reset' && !forgot && (
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#64748b' }}>
                {authMode === 'login' ? (
                  <>
                    New customer?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setError('');
                        setMessage('');
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#1e6b38',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                        padding: 0,
                      }}
                    >
                      Register here
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        setError('');
                        setMessage('');
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#1e6b38',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                        padding: 0,
                      }}
                    >
                      Sign in here
                    </button>
                  </>
                )}
              </p>
            )}

            {forgot && (
              <button
                type="button"
                onClick={() => {
                  setForgot(false);
                  setError('');
                  setMessage('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#1e6b38',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  padding: 0,
                }}
              >
                &larr; Back to sign in
              </button>
            )}

            {authMode === 'reset' && (
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#1e6b38',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  padding: 0,
                }}
              >
                &larr; Back to sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
