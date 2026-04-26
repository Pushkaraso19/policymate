import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Loader2, User, MapPin, IndianRupee, Users,
  ArrowRight, ArrowLeft, HelpCircle, CheckCircle2, Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';

/* ─── Shared micro-style tokens (match existing design system vars) ─── */
const T = {
  primary:    '#0d9488',
  primaryDk:  '#0f766e',
  primaryLt:  'rgba(13,148,136,0.08)',
  primaryRing:'rgba(13,148,136,0.18)',
  accent:     '#f97316',
  border:     '#e2e8f0',
  muted:      '#94a3b8',
  text:       '#0f172a',
  text2:      '#475569',
  bg:         '#ffffff',
  bgSoft:     '#f8fafc',
};

/* ─── Reusable styled primitives ────────────────────────────────────── */
const FieldLabel = ({ children, htmlFor, style, rightElement }) => (
  <label htmlFor={htmlFor} style={{
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 6, minHeight: 16,
    fontSize: '.72rem', fontWeight: 700, textTransform: 'uppercase',
    letterSpacing: '.07em', color: T.text2,
    ...style
  }}>
    <span>{children}</span>
    {rightElement}
  </label>
);

const HelpText = ({ children }) => (
  <p style={{ fontSize: '.68rem', color: T.muted, marginTop: 4, lineHeight: 1.4 }}>{children}</p>
);

const FieldError = ({ msg }) => msg
  ? <p style={{ fontSize: '.72rem', color: '#ef4444', marginTop: 4, fontWeight: 600 }}>{msg}</p>
  : null;

const StyledInput = ({ id, icon: Icon, value, onChange, onFocus, onBlur, focused, error, style, ...rest }) => (
  <div style={{ position: 'relative' }}>
    {Icon && (
      <Icon style={{
        position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
        width: 16, height: 16, color: focused ? T.primary : T.muted,
        pointerEvents: 'none', flexShrink: 0,
      }} />
    )}
    <input
      id={id}
      value={value}
      onChange={onChange}
      onFocus={onFocus}
      onBlur={onBlur}
      style={{
        width: '100%', boxSizing: 'border-box',
        padding: '10px 14px', paddingLeft: Icon ? 40 : 14,
        height: 44, borderRadius: 10, fontSize: '.9rem',
        background: focused ? T.bg : T.bgSoft,
        border: `1.5px solid ${error ? '#f87171' : focused ? T.primary : T.border}`,
        boxShadow: focused ? `0 0 0 3px ${error ? 'rgba(248,113,113,0.15)' : T.primaryRing}` : 'none',
        outline: 'none', color: T.text,
        transition: 'border-color .15s, box-shadow .15s, background .15s',
        ...style
      }}
      {...rest}
    />
  </div>
);

/* ─── Main component ─────────────────────────────────────────────────── */
const ProfileSetupForm = ({ isEditing = false, onComplete }) => {
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();

  const [step, setStep] = useState(1);
  const [focused, setFocused] = useState(null);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const autoSaveRef = useRef(null);
  const isFirstMount = useRef(true);

  const [formData, setFormData] = useState({
    age:           String(user?.profile?.age          || ''),
    gender:        user?.profile?.gender              || '',
    family_size:   String(user?.profile?.family_size  || ''),
    occupation:    user?.profile?.occupation          || '',
    risk_appetite: user?.profile?.risk_appetite       || '',
    annual_income: String(user?.profile?.annual_income || ''),
    city:          user?.profile?.city                || '',
    state:         user?.profile?.state               || '',
  });

  /* --- Debounced auto-save --- */
  useEffect(() => {
    if (isFirstMount.current) { isFirstMount.current = false; return; }
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    autoSaveRef.current = setTimeout(async () => {
      try { await updateProfile(formData); } catch (_) { /* silent */ }
    }, 1800);
    return () => clearTimeout(autoSaveRef.current);
  }, [formData]);

  /* --- Validation --- */
  const validateField = (field, val) => {
    let err = '';
    if (field === 'age') {
      if (!val) err = 'Age is required';
      else if (+val < 18 || +val > 100) err = 'Age must be 18 – 100';
    }
    if (field === 'family_size' && val && +val < 1) err = 'Minimum 1 member';
    if (field === 'annual_income' && val && isNaN(Number(val))) err = 'Must be a number';
    if (field === 'risk_appetite' && !val) err = 'Risk appetite is required';
    setErrors(p => ({ ...p, [field]: err }));
    return !err;
  };

  const validateStep1 = () =>
    validateField('age', formData.age) && validateField('family_size', formData.family_size) && validateField('risk_appetite', formData.risk_appetite);

  const handleChange = (field, value) => {
    const clean = field === 'annual_income' ? value.replace(/[^0-9]/g, '') : value;
    setFormData(p => ({ ...p, [field]: clean }));
    validateField(field, clean);
  };

  const handleContinue = () => { if (validateStep1()) setStep(2); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep1()) { setStep(1); return; }
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        age:          formData.age          ? Number(formData.age)          : undefined,
        family_size:  formData.family_size  ? Number(formData.family_size)  : undefined,
        annual_income:formData.annual_income? Number(formData.annual_income): undefined,
        ...(isEditing ? {} : { profile_completed: true }),
      };
      const updated = await updateProfile(payload);
      toast.success(isEditing ? 'Profile updated!' : 'Profile set up successfully!');
      onComplete?.(updated);
      if (!isEditing) navigate('/ai-recommendations');
    } catch {
      toast.error('Failed to save profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /* --- Insight message --- */
  const insight = (() => {
    if (focused === 'age' && formData.age) {
      if (+formData.age < 30) return 'Younger profiles often get up to 30% lower health & life premiums!';
      if (+formData.age > 50) return 'We\'ll recommend plans with shorter waiting periods for you.';
    }
    if (focused === 'annual_income' && formData.annual_income)
      return +formData.annual_income > 1000000
        ? 'Higher income unlocks premium global coverage options.'
        : 'We\'ll find plans with the best coverage-to-cost ratio for you.';
    if (focused === 'family_size' && +formData.family_size > 1)
      return 'Family floater plans are often 40% cheaper than individual plans!';
    if (focused === 'occupation' && ['Business','Self-employed'].includes(formData.occupation))
      return 'Business owners often benefit from key-man insurance and tax savings.';
    return isEditing
      ? 'Update your details to get refreshed policy recommendations.'
      : 'We use this to recommend the best policies, tailored just for you.';
  })();

  const formattedIncome = formData.annual_income
    ? Number(formData.annual_income).toLocaleString('en-IN')
    : '';

  /* --- Shared select trigger style --- */
  const selectTriggerStyle = (field) => ({
    height: 44, borderRadius: 10, fontSize: '.9rem',
    background: focused === field ? T.bg : T.bgSoft,
    border: `1.5px solid ${focused === field ? T.primary : T.border}`,
    boxShadow: focused === field ? `0 0 0 3px ${T.primaryRing}` : 'none',
    color: T.text, width: '100%', transition: 'all .15s',
  });

  return (
    <TooltipProvider delayDuration={300}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

        {/* ─── AI Insight Banner ─── */}
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 12,
          padding: '12px 16px', borderRadius: 14,
          border: `1.5px solid ${T.primaryRing}`,
          background: 'rgba(13,148,136,0.05)',
          transition: 'all .3s',
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: 999, flexShrink: 0,
            background: 'rgba(13,148,136,0.12)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Sparkles style={{ width: 15, height: 15, color: T.primary }} />
          </div>
          <p style={{ fontSize: '.85rem', fontWeight: 500, color: T.primaryDk, lineHeight: 1.5, margin: 0, paddingTop: 4 }}>
            {insight}
          </p>
        </div>

        {/* ─── Main Card ─── */}
        <div style={{
          borderRadius: 20,
          border: `1.5px solid ${T.border}`,
          background: T.bg,
          boxShadow: '0 4px 24px rgba(15,23,42,0.06)',
          overflow: 'hidden',
        }}>

          {/* Step Tabs */}
          <div style={{ display: 'flex', borderBottom: `1.5px solid ${T.border}`, background: T.bgSoft }}>
            {[
              { n: 1, label: 'Personal Details' },
              { n: 2, label: 'Work & Location'  },
            ].map(({ n, label }) => (
              <button
                key={n}
                type="button"
                onClick={() => n < step || (n === 2 && step === 1 && handleContinue()) || (n === 1 && setStep(1))}
                style={{
                  flex: 1, padding: '16px 12px', textAlign: 'center',
                  background: step === n ? T.bg : 'transparent',
                  border: 'none',
                  borderBottom: step === n ? `2.5px solid ${T.primary}` : '2.5px solid transparent',
                  cursor: 'pointer',
                  transition: 'all .15s',
                }}
              >
                <span style={{
                  display: 'block', fontSize: '.65rem', fontWeight: 800,
                  textTransform: 'uppercase', letterSpacing: '.1em',
                  color: step === n ? T.primary : T.muted, marginBottom: 3,
                }}>
                  Step {n}
                </span>
                <span style={{
                  display: 'block', fontSize: '.88rem', fontWeight: 600,
                  color: step === n ? T.text : T.muted,
                }}>
                  {label}
                </span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ padding: '2rem', paddingBottom: '1.5rem' }}>

              {/* ─── Step 1: Personal ─── */}
              <div style={{ display: step === 1 ? 'block' : 'none' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px,1fr))', gap: '1.25rem' }}>

                  {/* Age */}
                  <div>
                    <FieldLabel htmlFor="age">Age</FieldLabel>
                    <StyledInput
                      id="age" type="number" min="18" max="100"
                      icon={User}
                      value={formData.age}
                      placeholder="e.g. 28"
                      focused={focused === 'age'}
                      error={errors.age}
                      onFocus={() => setFocused('age')}
                      onBlur={() => setFocused(null)}
                      onChange={e => handleChange('age', e.target.value)}
                      data-testid="age-input"
                    />
                    <FieldError msg={errors.age} />
                    <HelpText>Affects premium eligibility and plan options.</HelpText>
                  </div>

                  {/* Gender */}
                  <div>
                    <FieldLabel>Gender</FieldLabel>
                    <Select value={formData.gender} onValueChange={v => handleChange('gender', v)}>
                      <SelectTrigger
                        style={selectTriggerStyle('gender')}
                        onFocus={() => setFocused('gender')}
                        onBlur={() => setFocused(null)}
                        data-testid="gender-select"
                      >
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Family Size */}
                  <div>
                    <FieldLabel rightElement={
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button type="button" tabIndex={-1} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}>
                            <HelpCircle style={{ width: 14, height: 14, color: T.muted }} />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent style={{ background: '#1e293b', color: '#fff', border: 'none', fontSize: '.75rem', maxWidth: 200 }}>
                          Include yourself. Used to recommend family floater plans — often 40% cheaper.
                        </TooltipContent>
                      </Tooltip>
                    }>
                      Family Size
                    </FieldLabel>
                    <StyledInput
                      type="number" min="1"
                      icon={Users}
                      value={formData.family_size}
                      placeholder="e.g. 4"
                      focused={focused === 'family_size'}
                      error={errors.family_size}
                      onFocus={() => setFocused('family_size')}
                      onBlur={() => setFocused(null)}
                      onChange={e => handleChange('family_size', e.target.value)}
                      data-testid="family-size-input"
                    />
                    <FieldError msg={errors.family_size} />
                  </div>

                  {/* Risk Appetite */}
                  <div>
                    <FieldLabel>Risk Appetite</FieldLabel>
                    <Select value={formData.risk_appetite} onValueChange={v => handleChange('risk_appetite', v)}>
                      <SelectTrigger
                        style={{
                          ...selectTriggerStyle('risk_appetite'),
                          borderColor: errors.risk_appetite ? '#f87171' : (focused === 'risk_appetite' ? T.primary : T.border)
                        }}
                        onFocus={() => setFocused('risk_appetite')}
                        onBlur={() => setFocused(null)}
                        data-testid="risk-appetite-select"
                      >
                        <SelectValue placeholder="Select risk appetite" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low → Safe & stable</SelectItem>
                        <SelectItem value="medium">Medium → Balanced</SelectItem>
                        <SelectItem value="high">High → Aggressive growth</SelectItem>
                      </SelectContent>
                    </Select>
                    <FieldError msg={errors.risk_appetite} />
                    <HelpText>Helps us tailor recommendations.</HelpText>
                  </div>

                </div>

                {/* Continue button */}
                <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={handleContinue}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 8,
                      padding: '10px 24px', borderRadius: 999, border: 'none',
                      background: `linear-gradient(135deg, ${T.primary}, ${T.primaryDk})`,
                      color: '#fff', fontWeight: 700, fontSize: '.9rem',
                      cursor: 'pointer', boxShadow: '0 4px 14px rgba(13,148,136,0.25)',
                      transition: 'transform .15s, box-shadow .15s',
                    }}
                    onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(13,148,136,0.35)'; }}
                    onMouseOut={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(13,148,136,0.25)'; }}
                    data-testid="continue-btn"
                  >
                    Continue <ArrowRight style={{ width: 16, height: 16 }} />
                  </button>
                </div>
              </div>

              {/* ─── Step 2: Work & Location ─── */}
              <div style={{ display: step === 2 ? 'block' : 'none' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px,1fr))', gap: '1.25rem' }}>

                  {/* Occupation */}
                  <div>
                    <FieldLabel>Occupation</FieldLabel>
                    <Select value={formData.occupation} onValueChange={v => handleChange('occupation', v)}>
                      <SelectTrigger
                        style={selectTriggerStyle('occupation')}
                        onFocus={() => setFocused('occupation')}
                        onBlur={() => setFocused(null)}
                        data-testid="occupation-select"
                      >
                        <SelectValue placeholder="Select occupation" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Student">Student</SelectItem>
                        <SelectItem value="Salaried">Salaried</SelectItem>
                        <SelectItem value="Self-employed">Self-employed</SelectItem>
                        <SelectItem value="Business">Business</SelectItem>
                      </SelectContent>
                    </Select>
                    <HelpText>Affects premium calculation.</HelpText>
                  </div>

                  {/* Annual Income */}
                  <div>
                    <FieldLabel rightElement={
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button type="button" tabIndex={-1} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}>
                            <HelpCircle style={{ width: 14, height: 14, color: T.muted }} />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent style={{ background: '#1e293b', color: '#fff', border: 'none', fontSize: '.75rem', maxWidth: 210 }}>
                          Required by IRDAI to determine maximum coverage eligibility (Human Life Value).
                        </TooltipContent>
                      </Tooltip>
                    }>
                      Annual Income (₹)
                    </FieldLabel>
                    <StyledInput
                      type="text"
                      icon={IndianRupee}
                      value={formattedIncome}
                      placeholder="e.g. 8,00,000"
                      focused={focused === 'annual_income'}
                      error={errors.annual_income}
                      onFocus={() => setFocused('annual_income')}
                      onBlur={() => setFocused(null)}
                      onChange={e => handleChange('annual_income', e.target.value)}
                      style={{ fontWeight: 600 }}
                      data-testid="income-input"
                    />
                    <FieldError msg={errors.annual_income} />
                  </div>

                  {/* City */}
                  <div>
                    <FieldLabel htmlFor="city">City</FieldLabel>
                    <StyledInput
                      id="city" type="text"
                      icon={MapPin}
                      value={formData.city}
                      placeholder="e.g. Mumbai"
                      focused={focused === 'city'}
                      onFocus={() => setFocused('city')}
                      onBlur={() => setFocused(null)}
                      onChange={e => handleChange('city', e.target.value)}
                      data-testid="city-input"
                    />
                  </div>

                  {/* State */}
                  <div>
                    <FieldLabel htmlFor="state">State</FieldLabel>
                    <StyledInput
                      id="state" type="text"
                      value={formData.state}
                      placeholder="e.g. Maharashtra"
                      focused={focused === 'state'}
                      onFocus={() => setFocused('state')}
                      onBlur={() => setFocused(null)}
                      onChange={e => handleChange('state', e.target.value)}
                      data-testid="state-input"
                    />
                    <HelpText>Used for regional policy availability.</HelpText>
                  </div>

                </div>

                {/* Action buttons */}
                <div style={{
                  marginTop: '2rem', paddingTop: '1.25rem',
                  borderTop: `1.5px solid ${T.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                  flexWrap: 'wrap',
                }}>
                  {/* Back */}
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '10px 18px', borderRadius: 999,
                      border: `1.5px solid ${T.border}`, background: T.bgSoft,
                      color: T.text2, fontWeight: 600, fontSize: '.88rem',
                      cursor: 'pointer', transition: 'all .15s',
                    }}
                    onMouseOver={e => { e.currentTarget.style.borderColor = T.primary; e.currentTarget.style.color = T.primaryDk; }}
                    onMouseOut={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.text2; }}
                  >
                    <ArrowLeft style={{ width: 15, height: 15 }} /> Back
                  </button>

                  <div style={{ display: 'flex', gap: 10 }}>
                    {/* Skip (only first-time setup) */}
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => navigate('/dashboard')}
                        style={{
                          padding: '10px 20px', borderRadius: 999,
                          border: `1.5px solid ${T.border}`, background: T.bgSoft,
                          color: T.muted, fontWeight: 600, fontSize: '.88rem',
                          cursor: 'pointer', transition: 'all .15s',
                        }}
                        data-testid="skip-btn"
                      >
                        Skip for now
                      </button>
                    )}

                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 8,
                        padding: '10px 28px', borderRadius: 999, border: 'none',
                        background: isSubmitting ? T.muted : `linear-gradient(135deg, ${T.primary}, ${T.primaryDk})`,
                        color: '#fff', fontWeight: 700, fontSize: '.9rem',
                        cursor: isSubmitting ? 'not-allowed' : 'pointer',
                        boxShadow: isSubmitting ? 'none' : '0 4px 14px rgba(13,148,136,0.28)',
                        transition: 'all .15s',
                      }}
                      onMouseOver={e => { if (!isSubmitting) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(13,148,136,0.38)'; }}}
                      onMouseOut={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(13,148,136,0.28)'; }}
                      data-testid="save-profile-btn"
                    >
                      {isSubmitting
                        ? <><Loader2 style={{ width: 15, height: 15, animation: 'spin 1s linear infinite' }} /> Saving…</>
                        : <><CheckCircle2 style={{ width: 15, height: 15 }} /> {isEditing ? 'Save Changes' : 'Complete Setup'}</>
                      }
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </form>
        </div>
      </div>
    </TooltipProvider>
  );
};

export default ProfileSetupForm;
