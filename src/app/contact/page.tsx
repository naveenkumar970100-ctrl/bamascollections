'use client';
import { Link } from '@/lib/router-shim';
import { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Sparkles,
  Send,
  CheckCircle2,
  ArrowUpRight,
  ShieldCheck,
  Award,
  Gem,
  MessageSquare,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pageHead } from '@/lib/page-head';
import { api } from '@/lib/api';
import { validateName, validateEmail, validatePhone, validateRequired } from '@/lib/validation';
import { useCustomer } from '@/components/bamas/auth-context';
import hero from '@/assets/saree-hero.jpg';
import maroon from '@/assets/maroon-saree.jpg';

const toSrc = (img: any): string => (typeof img === 'string' ? img : img?.src || '');


export default function ContactPage() {
  const { user } = useCustomer();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    sareeInterest: 'Bridal & Heirloom Silks',
    preferredContact: 'Email',
    subject: '',
    message: '',
  });

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Real-time validation checks
  const nameVal = validateName(formData.name, 'Full name');
  const emailVal = validateEmail(formData.email, true);
  const phoneVal = validatePhone(formData.phone, false);
  const messageVal = validateRequired(formData.message, 'Message', 10);
  const isFormValid = nameVal.valid && emailVal.valid && (!formData.phone || phoneVal.valid) && messageVal.valid;

  const sareeInterests = [
    'Bridal & Heirloom Silks',
    'Pure Kanchipuram Pattu',
    'Banarasi Brocade & Katan',
    'Pastel & Metallic Tissue',
    'Festive Occasion Drapes',
    'Bespoke Bridal Trousseau Styling',
    'Order Tracking & Delivery Assistance',
    'General Consultation',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setTouched({ name: true, email: true, phone: true, message: true });

    if (!isFormValid) {
      if (!nameVal.valid) setErrorMessage(nameVal.error);
      else if (!emailVal.valid) setErrorMessage(emailVal.error);
      else if (formData.phone && !phoneVal.valid) setErrorMessage(phoneVal.error);
      else if (!messageVal.valid) setErrorMessage(messageVal.error);
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.inquiries.create({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        subject: formData.subject.trim() || `${formData.sareeInterest} Consultation`,
        sareeInterest: formData.sareeInterest,
        message: formData.message.trim(),
      });

      // Notify other tabs and real-time listeners
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bamas_inquiry_created', { detail: res.data }));
        window.dispatchEvent(new Event('bamas_notification_received'));
      }

      setSubmittedInquiry(res.data || { _id: Date.now().toString(), ...formData });
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to submit your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedInquiry(null);
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      sareeInterest: 'Bridal & Heirloom Silks',
      preferredContact: 'Email',
      subject: '',
      message: '',
    });
  };

  return (
    <main
      style={{
        background: '#ffffff',
        color: '#092330',
        overflowX: 'hidden',
        width: '100%',
        maxWidth: '1080px',
        margin: '0 auto',
        padding: '1.25rem 1rem 4rem',
        fontFamily: 'Manrope, sans-serif',
      }}
    >
      {/* Clean Page Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1
          style={{
            margin: '0 0 0.35rem',
            fontFamily: 'Cormorant Garamond, serif',
            fontSize: 'clamp(1.75rem, 3.5vw, 2.35rem)',
            fontWeight: 600,
            color: '#092330',
          }}
        >
          Contact & Support
        </h1>
        <p style={{ margin: 0, fontSize: '0.9rem', color: '#64748b' }}>
          Have a question about a saree, order, or appointment? Send us a message below.
        </p>
      </div>

      {/* Main 2-Column Support Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: '1.5rem',
          alignItems: 'start',
          marginBottom: '2.5rem',
        }}
      >
        {/* Left Column: Simple Inquiry Form */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: 'clamp(1.15rem, 3vw, 1.75rem)',
          }}
        >
          <h2
            style={{
              margin: '0 0 1rem',
              fontSize: '1.1rem',
              fontWeight: 700,
              color: '#092330',
            }}
          >
            Send a Message
          </h2>

            {submittedInquiry ? (
              /* Success Confirmation Card */
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '28px 20px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: '#ecfdf5',
                    color: '#059669',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 12px',
                  }}
                >
                  <CheckCircle2 size={26} />
                </div>

                <h3
                  style={{
                    fontFamily: 'Cormorant Garamond, serif',
                    fontSize: '1.5rem',
                    margin: '0 0 6px',
                    color: '#092330',
                  }}
                >
                  Message Received
                </h3>

                <p
                  style={{
                    fontSize: '0.88rem',
                    color: '#64748b',
                    lineHeight: 1.5,
                    maxWidth: '420px',
                    margin: '0 auto 16px',
                  }}
                >
                  Thank you, <strong style={{ color: '#092330' }}>{formData.name}</strong>. We have received your inquiry about <strong>{formData.sareeInterest}</strong> and will reply shortly.
                </p>

                <Button
                  variant="outline"
                  onClick={handleReset}
                  style={{
                    borderColor: '#cbd5e1',
                    fontSize: '0.84rem',
                  }}
                >
                  Send Another Message
                </Button>
              </div>
            ) : (
              /* Real-time Interactive Form */
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {errorMessage && (
                  <div
                    style={{
                      background: '#fee2e2',
                      color: '#991b1b',
                      padding: '12px 16px',
                      borderRadius: '8px',
                      fontSize: '0.88rem',
                      border: '1px solid #f87171',
                    }}
                  >
                    {errorMessage}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label
                        htmlFor="contact-name"
                        style={{ fontSize: '0.82rem', fontWeight: 600 }}
                      >
                        Your Full Name <span style={{ color: 'var(--gold)' }}>*</span>
                      </label>
                      {touched.name && nameVal.valid && (
                        <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>✓ Valid</span>
                      )}
                    </div>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      placeholder="e.g. Radhika Sharma"
                      value={formData.name}
                      onBlur={() => setTouched((p) => ({ ...p, name: true }))}
                      onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value });
                        if (!touched.name) setTouched((p) => ({ ...p, name: true }));
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        border: touched.name ? (!nameVal.valid ? '1.5px solid #ef4444' : '1.5px solid #10b981') : '1px solid var(--border)',
                        boxShadow: touched.name && !nameVal.valid ? '0 0 0 1px #ef4444' : 'none',
                        background: 'var(--background)',
                        color: 'var(--foreground)',
                        fontSize: '0.9rem',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                    {touched.name && !nameVal.valid && (
                      <span style={{ fontSize: '0.72rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                        {nameVal.error}
                      </span>
                    )}
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label
                        htmlFor="contact-email"
                        style={{ fontSize: '0.82rem', fontWeight: 600 }}
                      >
                        Email Address <span style={{ color: 'var(--gold)' }}>*</span>
                      </label>
                      {touched.email && emailVal.valid && (
                        <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>✓ Valid</span>
                      )}
                    </div>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      placeholder="radhika@example.com"
                      value={formData.email}
                      onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                      onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        if (!touched.email) setTouched((p) => ({ ...p, email: true }));
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        border: touched.email ? (!emailVal.valid ? '1.5px solid #ef4444' : '1.5px solid #10b981') : '1px solid var(--border)',
                        boxShadow: touched.email && !emailVal.valid ? '0 0 0 1px #ef4444' : 'none',
                        background: 'var(--background)',
                        color: 'var(--foreground)',
                        fontSize: '0.9rem',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                    {touched.email && !emailVal.valid && (
                      <span style={{ fontSize: '0.72rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                        {emailVal.error}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label
                        htmlFor="contact-phone"
                        style={{ fontSize: '0.82rem', fontWeight: 600 }}
                      >
                        Phone Number (Optional)
                      </label>
                      {touched.phone && formData.phone && phoneVal.valid && (
                        <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>✓ 10 Digits</span>
                      )}
                    </div>
                    <input
                      id="contact-phone"
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onBlur={() => setTouched((p) => ({ ...p, phone: true }))}
                      onChange={(e) => {
                        setFormData({ ...formData, phone: e.target.value });
                        if (!touched.phone) setTouched((p) => ({ ...p, phone: true }));
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        border: touched.phone && formData.phone ? (!phoneVal.valid ? '1.5px solid #ef4444' : '1.5px solid #10b981') : '1px solid var(--border)',
                        boxShadow: touched.phone && formData.phone && !phoneVal.valid ? '0 0 0 1px #ef4444' : 'none',
                        background: 'var(--background)',
                        color: 'var(--foreground)',
                        fontSize: '0.9rem',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                    {touched.phone && formData.phone && !phoneVal.valid && (
                      <span style={{ fontSize: '0.72rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                        {phoneVal.error}
                      </span>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-interest"
                      style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}
                    >
                      Saree Interest / Occasion
                    </label>
                    <select
                      id="contact-interest"
                      value={formData.sareeInterest}
                      onChange={(e) => setFormData({ ...formData, sareeInterest: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        border: '1px solid var(--border)',
                        background: 'var(--background)',
                        color: 'var(--foreground)',
                        fontSize: '0.9rem',
                        boxSizing: 'border-box',
                      }}
                    >
                      {sareeInterests.map((interest) => (
                        <option key={interest} value={interest}>
                          {interest}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    placeholder="e.g. Inquiring about wedding trousseau drape consultation"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '6px',
                      border: '1px solid var(--border)',
                      background: 'var(--background)',
                      color: 'var(--foreground)',
                      fontSize: '0.9rem',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label
                      htmlFor="contact-message"
                      style={{ fontSize: '0.82rem', fontWeight: 600 }}
                    >
                      Your Message or Saree Requirements <span style={{ color: 'var(--gold)' }}>*</span>
                    </label>
                    {touched.message && messageVal.valid && (
                      <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>✓ Detailed</span>
                    )}
                  </div>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    placeholder="Describe your saree preferences, event date, color palette, or any specific weaves you are looking for..."
                    value={formData.message}
                    onBlur={() => setTouched((p) => ({ ...p, message: true }))}
                    onChange={(e) => {
                      setFormData({ ...formData, message: e.target.value });
                      if (!touched.message) setTouched((p) => ({ ...p, message: true }));
                    }}
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: '6px',
                      border: touched.message ? (!messageVal.valid ? '1.5px solid #ef4444' : '1.5px solid #10b981') : '1px solid var(--border)',
                      boxShadow: touched.message && !messageVal.valid ? '0 0 0 1px #ef4444' : 'none',
                      background: 'var(--background)',
                      color: 'var(--foreground)',
                      fontSize: '0.9rem',
                      boxSizing: 'border-box',
                      fontFamily: 'inherit',
                      resize: 'vertical',
                      outline: 'none',
                    }}
                  />
                  {touched.message && !messageVal.valid && (
                    <span style={{ fontSize: '0.72rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                      {messageVal.error}
                    </span>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  style={{
                    background: '#092330',
                    color: '#ffffff',
                    height: '44px',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    borderRadius: '8px',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    marginTop: '4px',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submitting ? 'Sending...' : (
                    <>
                      <Send size={15} /> Send Message
                    </>
                  )}
                </Button>
              </form>
            )}
          </div>

          {/* Right Column: Simple Contact Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#092330' }}>
                Direct Contact
              </h2>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                <Mail size={18} color="#092330" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Support Email</div>
                  <a
                    href="mailto:support@bamascollections.com"
                    style={{
                      fontSize: '0.9rem',
                      fontWeight: 600,
                      color: '#092330',
                      textDecoration: 'none',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    support@bamascollections.com
                  </a>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                <MapPin size={18} color="#092330" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Studio Address</div>
                  <div style={{ fontSize: '0.86rem', color: '#334155', lineHeight: 1.45 }}>
                    42 Silk Weaver&apos;s Lane, Jubilee Hills, Hyderabad 500033
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                <Clock size={18} color="#092330" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Hours</div>
                  <div style={{ fontSize: '0.86rem', color: '#334155' }}>
                    Mon – Sat, 10:30 AM – 8:00 PM
                  </div>
                </div>
              </div>
            </div>
          </div>
      </div>

      {/* Simple FAQ Section */}
      <section>
        <h2
          style={{
            margin: '0 0 0.85rem',
            fontFamily: 'Cormorant Garamond, serif',
            fontSize: '1.5rem',
            fontWeight: 600,
            color: '#092330',
          }}
        >
          Frequently Asked Questions
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {[
            {
              q: 'How do video drape appointments work?',
              a: 'Submit an inquiry or email us and our stylist will schedule a 20-minute video call to show sarees under natural lighting.',
            },
            {
              q: 'Do sarees include a Silk Mark certificate?',
              a: 'Yes, all pure silk sarees carry the certified Silk Mark tag guaranteeing 100% pure mulberry silk.',
            },
            {
              q: 'Can I request fall/pico or blouse stitching?',
              a: 'Yes, fall and pico finishing can be requested, and custom blouse stitching can be arranged before dispatch.',
            },
            {
              q: 'Do you deliver across India and internationally?',
              a: 'Yes, we offer insured shipping across India (2–4 business days) and worldwide delivery (5–7 business days).',
            },
          ].map((item, idx) => (
            <details
              key={idx}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '0.85rem 1rem',
              }}
            >
              <summary
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 600,
                  color: '#092330',
                  cursor: 'pointer',
                }}
              >
                {item.q}
              </summary>
              <p style={{ margin: '0.55rem 0 0', fontSize: '0.85rem', color: '#64748b', lineHeight: 1.55 }}>
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}

