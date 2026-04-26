import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import DashboardLayout from '@/components/DashboardLayout';
import PolicyCard from '@/components/PolicyCard';
import BrandLogo from '@/components/BrandLogo';
import { recommendationService } from '@/services/recommendationService';
import { chatService } from '@/services/chatService';
import { policyService } from '@/services/policyService';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Loader2, Sparkles, SendHorizontal, RefreshCcw, ChevronRight, ChevronLeft, User, Award, CheckCircle, TrendingUp, Shield, Wallet, Star } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { toast } from 'sonner';
import '@/styles/ai-recommendations.css';

const ALL_TYPES_VALUE = 'all_types';

/* ─────────────────────────────────────────
   DYNAMIC FIELD RENDERER
 ───────────────────────────────────────── */
const DynamicField = ({ field, value, error, onChange, onToggle }) => {
  if (field.type === 'select') {
    const options = field.options || [];
    return (
      <Select value={value ? String(value) : ''} onValueChange={(v) => onChange(field.name, v)}>
        <SelectTrigger className="pm-field-input">
          <SelectValue placeholder={`Select ${field.label || field.name}`} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => {
            const label = typeof opt === 'object' ? opt.name : opt;
            const description = typeof opt === 'object' ? opt.description : null;
            const val = typeof opt === 'object' ? String(opt.id) : opt;
            return (
              <SelectItem key={val} value={val}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span>{label}</span>
                  {description && (
                    <span style={{ fontSize: '.72rem', color: '#64748b', lineHeight: 1.3 }}>{description}</span>
                  )}
                </div>
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    );
  }

  if (field.type === 'multiselect') {
    return (
      <div className="pm-multiselect">
        {(field.options || []).map((opt) => {
          const checked = Array.isArray(value) && value.includes(opt);
          return (
            <label key={opt} className="pm-multiselect-item">
              <Checkbox checked={checked} onCheckedChange={() => onToggle(field.name, opt)} />
              <span>{opt}</span>
            </label>
          );
        })}
      </div>
    );
  }

  return (
    <Input
      type={field.type === 'number' ? 'number' : 'text'}
      placeholder={field.placeholder || `Enter ${field.label || field.name}`}
      value={value ?? ''}
      onChange={(e) => onChange(field.name, e.target.value)}
      className="pm-field-input"
    />
  );
};

/* ─────────────────────────────────────────
   AI ENRICHED CARD WRAPPER (extends original PolicyCard)
 ───────────────────────────────────────── */
const TAG_CONFIG = {
  High: { label: 'Budget Friendly', color: '#16a34a', bg: 'rgba(22,163,74,0.1)', icon: Wallet },
  Medium: { label: 'Good Value', color: '#d97706', bg: 'rgba(217,119,6,0.1)', icon: Wallet },
  Low: { label: 'Premium Price', color: '#dc2626', bg: 'rgba(220,38,38,0.1)', icon: Wallet },
  Excellent: { label: 'High Coverage', color: '#0d9488', bg: 'rgba(13,148,136,0.1)', icon: Shield },
  Good: { label: 'Solid Coverage', color: '#0369a1', bg: 'rgba(3,105,161,0.1)', icon: Shield },
  Strong: { label: 'Risk Aligned', color: '#7c3aed', bg: 'rgba(124,58,237,0.1)', icon: TrendingUp },
  Moderate: { label: 'Balanced Risk', color: '#9333ea', bg: 'rgba(147,51,234,0.1)', icon: TrendingUp },
};

const AIEnrichedPolicyCard = ({ policy, isSaved, onToggleSave, onViewDetails }) => {
  const isTop = policy.rank === 1;
  const score = policy.match_score ?? policy.recommendation_score ?? null;
  const reasons = policy.reasons || [];
  const tags = policy.tags || {};

  const tagEntries = [
    tags.affordability ? ['affordability', tags.affordability] : null,
    tags.coverage_match ? ['coverage_match', tags.coverage_match] : null,
    tags.risk_alignment ? ['risk_alignment', tags.risk_alignment] : null,
  ].filter(Boolean);

  const borderColor = isTop ? '#0d9488' : '#e2e8f0';
  const shadow = isTop ? '0 6px 24px rgba(13,148,136,0.14)' : '0 2px 10px rgba(15,23,42,0.04)';

  return (
    <div style={{
      border: `1.5px solid ${borderColor}`,
      borderRadius: 16,
      background: '#fff',
      boxShadow: shadow,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      transition: 'box-shadow 0.18s, border-color 0.18s',
    }}>
      {isTop && (
        <div style={{
          background: 'linear-gradient(90deg,#0d9488,#0f766e)',
          color: '#fff',
          padding: '5px 14px',
          fontSize: '.68rem', fontWeight: 700,
          display: 'flex', alignItems: 'center', gap: 5,
          letterSpacing: '.06em', textTransform: 'uppercase',
          flexShrink: 0,
        }}>
          <Award style={{ width: 11, height: 11 }} /> Best for You
        </div>
      )}
      <div style={{ padding: '1rem 1.15rem 0.9rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: '.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#ea6c00' }}>
            {policy.category || 'General'}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 3,
              fontSize: '.68rem', fontWeight: 600, color: '#f97316',
              background: 'rgba(249,115,22,0.08)', padding: '2px 7px', borderRadius: 999,
            }}>
              <Star style={{ width: 11, height: 11, fill: '#f59e0b', color: '#f59e0b' }} />
              {Number(policy.rating || 0).toFixed(1)}/5
            </span>
            {score != null && (
              <div style={{
                background: score >= 80 ? 'rgba(13,148,136,0.1)' : score >= 60 ? 'rgba(217,119,6,0.1)' : 'rgba(220,38,38,0.08)',
                color: score >= 80 ? '#0d9488' : score >= 60 ? '#d97706' : '#dc2626',
                border: `1px solid ${score >= 80 ? 'rgba(13,148,136,0.2)' : score >= 60 ? 'rgba(217,119,6,0.2)' : 'rgba(220,38,38,0.15)'}`,
                borderRadius: 10, padding: '3px 9px', textAlign: 'center', minWidth: 50,
              }}>
                <p style={{ fontSize: '.92rem', fontWeight: 800, margin: 0, lineHeight: 1 }}>{score}%</p>
                <p style={{ fontSize: '.52rem', fontWeight: 600, margin: 0, opacity: .75 }}>match</p>
              </div>
            )}
          </div>
        </div>
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', margin: '0 0 2px', lineHeight: 1.3 }}>{policy.name}</h3>
          <p style={{ fontSize: '.82rem', color: '#64748b', margin: 0 }}>{policy.provider}</p>
        </div>
        <div style={{
          display: 'flex', alignItems: 'stretch',
          border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden',
          marginTop: '0.25rem',
        }}>
          {[
            { label: 'Coverage', value: `₹${Number(policy.coverage_amount || 0).toLocaleString()}`, accent: false },
            { label: 'Premium/yr', value: `₹${Number(policy.premium_annual || 0).toLocaleString()}`, accent: true },
            { label: 'CSR', value: policy.claim_settlement_ratio != null ? `${Number(policy.claim_settlement_ratio).toFixed(1)}%` : 'N/A', accent: false },
          ].map(({ label, value, accent }, idx) => (
            <React.Fragment key={label}>
              {idx > 0 && <div style={{ width: 1, background: '#e2e8f0', flexShrink: 0 }} />}
              <div style={{ flex: 1, padding: '0.5rem 0.6rem', minWidth: 0 }}>
                <p style={{ fontSize: '.62rem', color: '#94a3b8', margin: '0 0 2px', whiteSpace: 'nowrap' }}>{label}</p>
                <p style={{
                  fontSize: '.82rem', fontWeight: 700, margin: 0,
                  color: accent ? '#f97316' : '#0f172a',
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>{value}</p>
              </div>
            </React.Fragment>
          ))}
        </div>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onViewDetails?.(policy, e); }}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            fontSize: '.8rem', fontWeight: 600, color: '#0d9488',
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            transition: 'color 0.15s',
          }}
        >
          View details <ChevronRight style={{ width: 13, height: 13 }} />
        </button>
      </div>
      {(tagEntries.length > 0 || reasons.length > 0) && (
        <div style={{
          borderTop: '1px solid #f1f5f9',
          padding: '9px 1.15rem 11px',
          background: '#fafcff',
        }}>
          {tagEntries.length > 0 && (
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: reasons.length ? 8 : 0 }}>
              {tagEntries.map(([key, val]) => {
                const cfg = TAG_CONFIG[val];
                if (!cfg) return null;
                const Icon = cfg.icon;
                return (
                  <span key={key} style={{
                    display: 'inline-flex', alignItems: 'center', gap: 3,
                    fontSize: '.6rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999,
                    background: cfg.bg, color: cfg.color,
                    border: `1px solid ${cfg.color}22`,
                  }}>
                    <Icon style={{ width: 9, height: 9 }} />{cfg.label}
                  </span>
                );
              })}
            </div>
          )}
          {reasons.length > 0 && (
            <div style={{ borderLeft: '3px solid #0d9488', paddingLeft: 10 }}>
              <p style={{ fontSize: '.6rem', fontWeight: 800, color: '#0d9488', textTransform: 'uppercase', letterSpacing: '.08em', margin: '0 0 5px' }}>
                Why this policy?
              </p>
              {reasons.map((r, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 5, marginBottom: i < reasons.length - 1 ? 4 : 0 }}>
                  <CheckCircle style={{ width: 10, height: 10, color: '#0d9488', flexShrink: 0, marginTop: 2 }} />
                  <span style={{ fontSize: '.72rem', color: '#475569', lineHeight: 1.45 }}>{r}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const markdownComponents = {
  p: ({ children }) => <p className="pm-msg-markdown-p">{children}</p>,
  ul: ({ children }) => <ul className="pm-msg-markdown-list">{children}</ul>,
  ol: ({ children }) => <ol className="pm-msg-markdown-list pm-msg-markdown-ordered">{children}</ol>,
  li: ({ children }) => <li className="pm-msg-markdown-li">{children}</li>,
  strong: ({ children }) => <strong className="pm-msg-strong">{children}</strong>,
  em: ({ children }) => <em className="pm-msg-em">{children}</em>,
  a: ({ children, href }) => (
    <a className="pm-msg-link" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
  blockquote: ({ children }) => <blockquote className="pm-msg-quote">{children}</blockquote>,
  code: ({ inline, children }) =>
    inline ? <code className="pm-msg-inline-code">{children}</code> : <code className="pm-msg-code-block">{children}</code>,
  pre: ({ children }) => <pre className="pm-msg-pre">{children}</pre>,
  table: ({ children }) => <div className="pm-msg-table-wrap"><table className="pm-msg-table">{children}</table></div>,
  thead: ({ children }) => <thead className="pm-msg-thead">{children}</thead>,
  tbody: ({ children }) => <tbody>{children}</tbody>,
  tr: ({ children }) => <tr className="pm-msg-tr">{children}</tr>,
  th: ({ children }) => <th className="pm-msg-th">{children}</th>,
  td: ({ children }) => <td className="pm-msg-td">{children}</td>,
};

/* ─────────────────────────────────────────
   FORM PANEL
 ───────────────────────────────────────── */
const isCustomTextField = (field) => field?.name === 'custom_text';
const getStructuredFields = (schema) => (Array.isArray(schema?.structured_fields) ? schema.structured_fields : []);
const getCustomTextField = (schema) => (
  schema?.custom_field && isCustomTextField(schema.custom_field) ? schema.custom_field : null
);
const getFormFields = (schema) => {
  const customField = getCustomTextField(schema);
  return customField ? [...getStructuredFields(schema), customField] : getStructuredFields(schema);
};
const getSelectedCategory = (categories, value) => (
  categories.find((category) => (
    String(category.id) === String(value)
    || category.slug === value
    || category.name === value
  ))
);

const normalizeCategoryTypes = (types) => {
  const normalized = Array.isArray(types) ? types.filter(Boolean) : [];
  const hasAllTypes = normalized.some((type) => type?.id == null);
  if (hasAllTypes) {
    return normalized;
  }

  return [
    {
      id: null,
      name: 'All Types',
      description: 'View all policies under this category',
      slug: null,
    },
    ...normalized,
  ];
};

const FormPanel = ({
  categories, loadingCategories,
  requirements, setRequirements,
  formSchema, loadingFormSchema,
  dynamicValues, fieldErrors,
  onCategoryChange, onFieldChange, onToggle,
  onSubmit, onClearRecommendations, hasRecommendations, aiLoading,
  categoryTypes,
}) => {
  const structuredFields = getStructuredFields(formSchema);
  const customTextField = getCustomTextField(formSchema);
  const displayCategoryTypes = normalizeCategoryTypes(categoryTypes);
  const hasCategoryTypes = displayCategoryTypes.length > 0;
  const step2FieldCount = structuredFields.length + (hasCategoryTypes ? 1 : 0);

  return (
  <div className="pm-form-panel" data-testid="ai-recommendations-form">
    <div className="pm-form-header">
      <div className="pm-form-header-icon">
        <Sparkles className="h-4 w-4" />
      </div>
      <div>
        <h2 className="pm-form-title">Tell us your needs</h2>
        <p className="pm-form-subtitle">Answer a few questions to get AI-matched recommendations</p>
      </div>
    </div>

    <div className="pm-step-block">
      <div className="pm-step-meta">
        <span className="pm-step-num">01</span>
        <div>
          <Label className="pm-step-label">Insurance category</Label>
          <p className="pm-step-hint">Choose the type of insurance you need</p>
        </div>
      </div>
      <Select
        value={getSelectedCategory(categories, requirements.category)?.id ? String(getSelectedCategory(categories, requirements.category).id) : requirements.category}
        onValueChange={onCategoryChange}
        disabled={loadingCategories}
      >
        <SelectTrigger data-testid="ai-category-select" className="pm-field-input">
          <SelectValue placeholder={loadingCategories ? 'Loading…' : 'Select a category'} />
        </SelectTrigger>
        <SelectContent>
          {categories.length === 0 ? (
            <SelectItem value="no-cat" disabled>No categories available</SelectItem>
          ) : (
            categories.map((cat) => (
              <SelectItem
                key={cat.id || cat.slug || cat.name}
                value={String(cat.id)}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span>{cat.name}</span>
                  {cat.description && (
                    <span style={{ fontSize: '.72rem', color: '#64748b', lineHeight: 1.3 }}>{cat.description}</span>
                  )}
                </div>
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>
    </div>

    {!requirements.category && (
      <div className="pm-empty-hint">
        <span className="pm-empty-arrow">↓</span>
        Select a category to see tailored fields
      </div>
    )}

    {requirements.category && loadingFormSchema && (
      <div className="pm-step-block pm-skeleton-grid">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="pm-skeleton-field">
            <div className="pm-skeleton pm-skeleton-label" />
            <div className="pm-skeleton pm-skeleton-input" />
          </div>
        ))}
      </div>
    )}

    {requirements.category && !loadingFormSchema && step2FieldCount > 0 && (
      <div className="pm-step-block">
        <div className="pm-step-meta">
          <span className="pm-step-num">02</span>
          <div>
            <Label className="pm-step-label">{formSchema?.title || 'Your details'}</Label>
            <p className="pm-step-hint">{step2FieldCount} fields — fields marked * are required</p>
          </div>
        </div>
        <div className="pm-fields-grid">
          {hasCategoryTypes && (
            <div className="pm-field-group pm-field-group-full">
              <Label className="pm-field-label">
                Insurance Type <span className="pm-required">*</span>
              </Label>
              <p className="pm-step-hint" style={{ marginBottom: 8 }}>
                All Types is selected by default and gives universal category recommendations.
              </p>
              <Select
                value={dynamicValues.type_id ? String(dynamicValues.type_id) : ALL_TYPES_VALUE}
                onValueChange={(v) => onFieldChange('type_id', v === ALL_TYPES_VALUE ? '' : v)}
              >
                <SelectTrigger className="pm-field-input">
                  <SelectValue placeholder="Select insurance type" />
                </SelectTrigger>
                <SelectContent>
                  {displayCategoryTypes.map((type) => (
                    <SelectItem key={type.id ?? ALL_TYPES_VALUE} value={type.id == null ? ALL_TYPES_VALUE : String(type.id)}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span>{type.name}</span>
                        {type.description && (
                          <span style={{ fontSize: '.72rem', color: '#64748b', lineHeight: 1.3 }}>{type.description}</span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.type_id && (
                <p className="pm-field-error">{fieldErrors.type_id}</p>
              )}
            </div>
          )}
          {structuredFields.map((field) => (
            <div key={field.name} className="pm-field-group">
              <Label className="pm-field-label">
                {field.label || field.name}
                {field.required && <span className="pm-required">*</span>}
              </Label>
              <DynamicField
                field={field}
                value={dynamicValues[field.name]}
                error={fieldErrors[field.name]}
                onChange={onFieldChange}
                onToggle={onToggle}
              />
              {fieldErrors[field.name] && (
                <p className="pm-field-error">{fieldErrors[field.name]}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    )}

    {requirements.category && !loadingFormSchema && customTextField && (
      <div className="pm-step-block">
        <div className="pm-step-meta">
          <span className="pm-step-num">03</span>
          <div>
            <Label className="pm-step-label">
              {customTextField.label || 'Specific Requirements'} {customTextField.required && <span className="pm-required">*</span>}
            </Label>
            <p className="pm-step-hint">{customTextField.placeholder || 'Please enter your budget and any other specific text queries'}</p>
          </div>
        </div>
        <Input
          type="text"
          placeholder={customTextField.placeholder || "Describe what you're looking for..."}
          required={customTextField.required}
          value={dynamicValues.custom_text || ''}
          onChange={(e) => onFieldChange('custom_text', e.target.value)}
          className="pm-field-input"
        />
        {fieldErrors.custom_text && (
          <p className="pm-field-error">{fieldErrors.custom_text}</p>
        )}
      </div>
    )}

    {requirements.category && !loadingFormSchema && (step2FieldCount > 0 || customTextField) && (
      <div className="pm-step-block pm-step-submit">
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginTop: 4 }}>
          {hasRecommendations && (
            <Button
              onClick={onClearRecommendations}
              disabled={aiLoading}
              variant="outline"
              className="pm-submit-btn pm-submit-btn-reverse"
            >
              Clear recommendations
            </Button>
          )}
          <Button
            onClick={onSubmit}
            disabled={aiLoading}
            className="pm-submit-btn"
            style={{ color: '#fff', background: 'linear-gradient(135deg,#0d9488,#0f766e)', border: 'none' }}
          >
            {aiLoading ? (
              <span className="pm-btn-loader" aria-label="Loading recommendations">
                <span className="pm-loader-spinner" aria-hidden="true" />
              </span>
            ) : (
              <span className="pm-btn-content">
                <SendHorizontal className="h-4 w-4" style={{ color: '#fff', marginRight: '6px' }} />
                <span style={{ color: '#fff' }}>Get recommendations</span>
              </span>
            )}
          </Button>
        </div>
      </div>
    )}
    </div>
  );
};

/* ─────────────────────────────────────────
   CHAT PANEL
 ───────────────────────────────────────── */
const ChatPanel = ({ messages, aiLoading, onSend, query, setQuery, embedded = false }) => {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiLoading]);

  return (
    <div className={`pm-chat-panel${embedded ? ' pm-chat-panel-embedded' : ''}`} data-testid="ai-chat-history">
      <div className="pm-chat-messages">
        {messages.length === 0 && !aiLoading && (
          <div className="pm-chat-welcome">
            <div className="pm-chat-welcome-icon-wrap" style={{ animation: 'pulse 2s infinite' }}>
              <Sparkles className="h-5 w-5" />
            </div>
            <p style={{ fontWeight: 700, fontSize: '.9rem', color: '#0f172a', marginBottom: 4 }}>Your AI assistant is ready</p>
            <p style={{ fontSize: '.78rem', color: '#64748b', marginBottom: 14, lineHeight: 1.5 }}>
              Generate recommendations to start a personalized conversation about your policies
            </p>
            <div style={{ background: '#f8fafc', borderRadius: 10, padding: '10px 12px', textAlign: 'left', border: '1px solid #e2e8f0' }}>
              <p style={{ fontSize: '.65rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 6 }}>Try asking:</p>
              {['Which policy is best for me?', 'Compare the top 2 options', 'Which has the lowest premium?'].map((tip) => (
                <p key={tip} style={{ fontSize: '.75rem', color: '#475569', marginBottom: 3, display: 'flex', gap: 5 }}>
                  <span style={{ color: '#0d9488', fontWeight: 700 }}>•</span> {tip}
                </p>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={msg.id || `${msg.role}-${i}`}
            className={`pm-msg pm-msg-${msg.role}`}
            data-testid={`ai-message-${msg.role}-${i}`}
          >
            <div className="pm-msg-avatar">
              {msg.role === 'assistant'
                ? <BrandLogo className="h-3.5 w-3.5 object-contain" />
                : <User className="h-3.5 w-3.5" />
              }
            </div>
            <div className="pm-msg-content">
              <span className="pm-msg-role">
                {msg.role === 'assistant' ? 'Policy Mate AI' : 'You'}
              </span>
              <div className="pm-msg-bubble">
                <div className="pm-msg-text pm-msg-markdown">
                  {msg.role === 'assistant' ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                      {String(msg.text ?? '').trim()}
                    </ReactMarkdown>
                  ) : (
                    <p className="pm-msg-markdown-p">{msg.text}</p>
                  )}
                </div>
                {msg.role === 'assistant' && msg.score != null && (
                  <span className="pm-msg-score">Score: {msg.score}</span>
                )}
              </div>
            </div>
          </div>
        ))}

        {aiLoading && (
          <div className="pm-msg pm-msg-assistant">
            <div className="pm-msg-avatar">
              <BrandLogo className="h-3.5 w-3.5 object-contain" />
            </div>
            <div className="pm-msg-content">
              <span className="pm-msg-role">Policy Mate AI</span>
              <div className="pm-msg-bubble pm-typing">
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="pm-chat-input-bar">
        <Input
          type="text"
          placeholder="Ask anything about these policies…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSend()}
          className="pm-field-input pm-chat-input"
        />
        <button
          onClick={onSend}
          disabled={aiLoading}
          className="pm-send-btn"
          data-testid="ai-chat-send-btn"
        >
          {aiLoading ? (
            <span className="pm-btn-loader" aria-label="Sending message">
              <span className="pm-loader-spinner" aria-hidden="true" />
            </span>
          ) : (
            <span className="pm-btn-content">
              <SendHorizontal className="h-5 w-5" style={{ color: '#fff' }} />
            </span>
          )}
        </button>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────
   MAIN PAGE
 ───────────────────────────────────────── */
const AIRecommendationsPage = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [aiLoading, setAiLoading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [recommendedPolicies, setRecommendedPolicies] = useState([]);
  const [selectedTypeName, setSelectedTypeName] = useState('');
  const [savedPolicyIds, setSavedPolicyIds] = useState([]);
  const [error, setError] = useState('');

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [formSchema, setFormSchema] = useState(null);
  const [loadingFormSchema, setLoadingFormSchema] = useState(false);
  const [dynamicValues, setDynamicValues] = useState({ custom_text: '', type_id: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [requirements, setRequirements] = useState({ category: '', query: '' });

  const [chatMessages, setChatMessages] = useState([]);
  const [chatQuery, setChatQuery] = useState('');
  const [chatOpen, setChatOpen] = useState(true);

  const sessionStorageKey = React.useMemo(() => {
    const userPart = user?.id ?? 'anonymous';
    const tokenPart = token ? token.slice(-16) : 'no-token';
    return `pm_ai_recommendations:${userPart}:${tokenPart}`;
  }, [user?.id, token]);

  const restoredRef = useRef(false);
  const [storageHydrated, setStorageHydrated] = useState(false);

  const showChatPanel = recommendedPolicies.length > 0;
  const chatRailWidth = chatOpen ? 440 : 72;

  useEffect(() => {
    if (showChatPanel) {
      setChatOpen(true);
    }
  }, [showChatPanel]);

  useEffect(() => {
    restoredRef.current = false;
    setStorageHydrated(false);
  }, [sessionStorageKey]);

  useEffect(() => {
    if (!sessionStorageKey || restoredRef.current) return;
    restoredRef.current = true;
    try {
      const raw = sessionStorage.getItem(sessionStorageKey);
      if (!raw) return;
      const snapshot = JSON.parse(raw);
      if (snapshot.requirements && typeof snapshot.requirements === 'object') {
        setRequirements((prev) => ({
          ...prev,
          category: typeof snapshot.requirements.category === 'string' ? snapshot.requirements.category : prev.category,
          query: typeof snapshot.requirements.query === 'string' ? snapshot.requirements.query : prev.query,
        }));
      }
      if (snapshot.dynamicValues && typeof snapshot.dynamicValues === 'object' && !Array.isArray(snapshot.dynamicValues)) {
        setDynamicValues({ custom_text: '', type_id: '', ...snapshot.dynamicValues });
      }
      if (Array.isArray(snapshot.recommendedPolicies)) {
        setRecommendedPolicies(snapshot.recommendedPolicies);
      }
      if (Array.isArray(snapshot.chatMessages)) {
        setChatMessages(snapshot.chatMessages);
      }
      if (typeof snapshot.chatOpen === 'boolean') {
        setChatOpen(snapshot.chatOpen);
      }
    } catch {
      // Ignore corrupted session snapshot and continue with fresh state.
    } finally {
      setStorageHydrated(true);
    }
  }, [sessionStorageKey]);

  useEffect(() => {
    if (!sessionStorageKey || !storageHydrated) return;
    try {
      const snapshot = {
        requirements,
        dynamicValues,
        recommendedPolicies,
        chatMessages,
        chatOpen,
      };
      sessionStorage.setItem(sessionStorageKey, JSON.stringify(snapshot));
    } catch {
      // Best effort persistence; ignore storage failures.
    }
  }, [sessionStorageKey, storageHydrated, requirements, dynamicValues, recommendedPolicies, chatMessages, chatOpen]);

  useEffect(() => {
    fetchCategories();
    if (user) {
      fetchSavedPolicies();
    }
  }, [user]);

  useEffect(() => {
    const structuredFields = getStructuredFields(formSchema);
    if (!structuredFields.length || !user) return;

    const toStr = (v) => (v !== null && v !== undefined && String(v) !== '0' ? String(v) : '');

    const profileMap = {
      age: toStr(user.age),
      family_size: toStr(user.family_size),
      family_members: toStr(user.family_size),
      num_family: toStr(user.family_size),
      income: toStr(user.income),
      annual_income: toStr(user.income),
      income_annual: toStr(user.income),
      monthly_income: toStr(user.income ? Math.round(user.income / 12) : ''),
      state: user.state || '',
      city: user.city || '',
      location: user.city || user.state || '',
      occupation: user.occupation || '',
      risk_appetite: user.risk_appetite || '',
      risk: user.risk_appetite || '',
    };

    setDynamicValues((prev) => {
      const next = { ...prev };
      structuredFields.forEach((f) => {
        const mapped = profileMap[f.name];
        if (mapped && mapped !== '' && (next[f.name] === '' || next[f.name] === undefined || next[f.name] === null)) {
          next[f.name] = mapped;
        }
      });
      return next;
    });
  }, [formSchema, user]);

  const fetchCategories = async () => {
    setLoadingCategories(true);
    try {
      const res = await policyService.getCategories();
      setCategories(res.data || []);
    } catch {
      toast.error('Failed to load categories');
    } finally {
      setLoadingCategories(false);
    }
  };

  const fetchHistory = async () => {
    setError('');
    try {
      const res = await recommendationService.getHistory();
      const history = res.data || [];
      const msgs = history.map((item, i) => ({
        role: 'assistant',
        text: `${item.name} by ${item.provider}\nScore: ${item.recommendation_score ?? 'N/A'}\nCoverage: ₹${Number(item.coverage_amount || 0).toLocaleString()}`,
        score: item.recommendation_score,
        id: `${item.id}-${i}`,
      }));
      setChatMessages(msgs);
      if (history.length) setRecommendedPolicies(history.slice(0, 6));
    } catch {
      setError('Failed to load recommendation history.');
    }
  };

  const fetchSavedPolicies = async () => {
    try {
      const res = await policyService.getSavedPolicies();
      setSavedPolicyIds((res.data || []).map((policy) => policy.id).filter(Boolean));
    } catch {
      setSavedPolicyIds([]);
    }
  };

  const fetchCategoryFormSchema = async (slug, preservedValues = null) => {
    if (!slug) { setFormSchema(null); setDynamicValues({ custom_text: '', type_id: '' }); setFieldErrors({}); return; }
    setLoadingFormSchema(true);
    setFieldErrors({});
    try {
      const res = await policyService.getCategoryFormSchema(slug);
      const schema = res.data || {};
      const fields = getFormFields(schema);
      const structuredFields = getStructuredFields(schema);
      const selectedCategory = getSelectedCategory(categories, slug);
      const categoryTypes = Array.isArray(schema.types) && schema.types.length
        ? schema.types
        : (selectedCategory?.types || []);
      const init = { custom_text: '', type_id: '' };
      fields.forEach((f) => { init[f.name] = f.type === 'multiselect' ? [] : ''; });

      if (user) {
        const profileMap = {
          age: String(user.age || ''),
          family_size: String(user.family_size || ''),
          family_members: String(user.family_size || ''),
          income: String(user.income || ''),
          annual_income: String(user.income || ''),
          state: user.state || '',
          city: user.city || '',
          occupation: user.occupation || '',
        };
        structuredFields.forEach((f) => {
          const mapped = profileMap[f.name];
          if (mapped && mapped !== '' && mapped !== '0') {
            init[f.name] = mapped;
          }
        });
      }

      setFormSchema(schema);

      if (preservedValues && typeof preservedValues === 'object' && !Array.isArray(preservedValues)) {
        const merged = { ...init };
        Object.keys(init).forEach((key) => {
          const value = preservedValues[key];
          if (key === 'type_id' && value && !categoryTypes.some((type) => String(type.id) === String(value))) {
            return;
          }
          if (value !== undefined && value !== null && value !== '') {
            merged[key] = value;
          }
        });
        setDynamicValues(merged);
      } else {
        setDynamicValues(init);
      }
    } catch {
      setFormSchema(null);
      setDynamicValues({ custom_text: '', type_id: '' });
      toast.error('Failed to load category form');
    } finally {
      setLoadingFormSchema(false);
    }
  };

  const handleCategoryChange = (value) => {
    setRequirements((p) => ({ ...p, category: value }));
    setFormSchema(null);
    setDynamicValues({ custom_text: '', type_id: '' });
    setFieldErrors({});
  };

  useEffect(() => {
    if (!storageHydrated || !requirements.category) return;
    fetchCategoryFormSchema(requirements.category, dynamicValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageHydrated, requirements.category]);

  const handleFieldChange = (name, value) => {
    setFieldErrors((p) => { const n = { ...p }; delete n[name]; return n; });
    setDynamicValues((p) => ({ ...p, [name]: value }));
  };

  const handleToggle = (name, option) => {
    setFieldErrors((p) => { const n = { ...p }; delete n[name]; return n; });
    setDynamicValues((p) => {
      const cur = Array.isArray(p[name]) ? p[name] : [];
      return { ...p, [name]: cur.includes(option) ? cur.filter((v) => v !== option) : [...cur, option] };
    });
  };

  const validateFields = () => {
    const fields = getFormFields(formSchema);
    const hasCategoryTypes = Array.isArray(formSchema?.types) && formSchema.types.length > 0;
    if (!fields.length && !hasCategoryTypes) return false;
    const errors = {};
    getStructuredFields(formSchema).forEach((f) => {
      if (!f.required) return;
      const v = dynamicValues[f.name];
      if (Array.isArray(v) ? !v.length : !v) errors[f.name] = `${f.label || f.name} is required`;
    });

    const customTextField = getCustomTextField(formSchema);
    if (customTextField?.required && !String(dynamicValues.custom_text || '').trim()) {
      errors.custom_text = 'Specific Requirements is required';
    }
    setFieldErrors(errors);
    return !Object.keys(errors).length;
  };

  const handleFormSubmit = async () => {
    if (!requirements.category) { toast.error('Please select a category'); return; }
    const fields = getFormFields(formSchema);
    const hasCategoryTypes = Array.isArray(formSchema?.types) && formSchema.types.length > 0;
    if (!fields.length && !hasCategoryTypes) { toast.error('Please wait for the form to load'); return; }
    const customTextField = getCustomTextField(formSchema);
    if (!validateFields()) {
      if (customTextField?.required && !String(dynamicValues.custom_text || '').trim()) {
        toast.error('Specific Requirements is required');
      } else {
        toast.error('Please fill all required fields');
      }
      return;
    }

    setChatMessages([]);
    setChatQuery('');

    const customText = String(dynamicValues.custom_text || '').trim();
    const selectedCategory = getSelectedCategory(categories, requirements.category);
    const categoryLabel = selectedCategory?.name || requirements.category;
    const categoryValue = selectedCategory?.slug || selectedCategory?.name || requirements.category;
    const prompt = customText || `Recommend ${categoryLabel} insurance`;
    setChatMessages([{ role: 'user', text: prompt, id: `user-${Date.now()}` }]);

    setAiLoading(true);
    try {
      const structuredFieldsData = getStructuredFields(formSchema).reduce((data, field) => {
        data[field.name] = dynamicValues[field.name];
        return data;
      }, {});

      let type_id = null;
      if (dynamicValues.type_id) {
        type_id = parseInt(dynamicValues.type_id, 10);
      }

      const payload = {
        category: categoryValue,
        ...structuredFieldsData,
        custom_text: customText,
      };
      if (type_id) payload.type_id = type_id;

      const res = await recommendationService.generate(payload, categoryValue);
      setChatMessages((p) => [...p, { role: 'assistant', text: res.data.recommendations, score: null, id: `ai-${Date.now()}` }]);
      const policies = res.data.recommended_policies || [];
      setRecommendedPolicies(policies);
      setSelectedTypeName(res.data.selected_type && res.data.selected_type !== 'All Types' ? res.data.selected_type : '');
      if (policies.length > 0) {
        const topName = policies[0]?.name || 'the top policy';
        const topScore = policies[0]?.match_score ?? '';
        setTimeout(() => {
          setChatMessages((p) => [
            ...p,
            {
              role: 'assistant',
              text: `I found ${policies.length} ${categoryLabel} policies for you. The best match is "${topName}"${topScore ? ` with a ${topScore}% fit score` : ''}. Ask me anything — "Why this policy?", "Compare top 2", or "Which has the lowest premium?".`,
              id: `greeting-${Date.now()}`,
            },
          ]);
        }, 800);
      }
      setRequirements((p) => ({ ...p, query: '' }));
      toast.success('Recommendations ready!');
    } catch {
      toast.error('Failed to generate recommendations');
    } finally {
      setAiLoading(false);
    }
  };

  const handleChatSend = async () => {
    const text = chatQuery.trim();
    if (!text) return;
    setChatQuery('');

    const messageSnapshot = [...chatMessages];
    setChatMessages((p) => [...p, { role: 'user', text, id: `user-${Date.now()}` }]);
    setChatLoading(true);

    try {
      const context = {
        recommended_policies: recommendedPolicies.map((p) => ({
          id: p.id,
          name: p.name,
          provider: p.provider,
          match_score: p.match_score,
          premium_annual: p.premium_annual,
          premium_monthly: p.premium_monthly,
          coverage_amount: p.coverage_amount,
          claim_settlement_ratio: p.claim_settlement_ratio,
          rating: p.rating,
          reasons: p.reasons || [],
          tags: p.tags || {},
          key_features: p.key_features || [],
          rank: p.rank,
        })),
        user_context: {
          category: getSelectedCategory(categories, requirements.category)?.name || requirements.category,
          age: user?.age,
          income: user?.income,
          family_size: user?.family_size,
          state: user?.state,
          occupation: user?.occupation,
          risk_appetite: user?.risk_appetite,
        },
      };

      const history = messageSnapshot.slice(-20).map((m) => ({ role: m.role, text: m.text }));
      const res = await chatService.sendMessage(text, history, context);
      const reply = res.data?.reply || 'Sorry, I could not process that.';

      setChatMessages((p) => [
        ...p,
        { role: 'assistant', text: reply, id: `ai-${Date.now()}` },
      ]);
    } catch (err) {
      const detail = err?.response?.data?.detail || 'Failed to send message';
      toast.error(detail);
      setChatMessages((p) => [
        ...p,
        { role: 'assistant', text: '⚠️ Could not reach the AI advisor right now. Please try again in a moment.', id: `err-${Date.now()}` },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleToggleSavePolicy = async (policyId) => {
    if (!user) { toast.error('Please login to save policies'); return; }
    const isSaved = savedPolicyIds.includes(policyId);
    try {
      if (isSaved) {
        await policyService.unsavePolicy(policyId);
        setSavedPolicyIds((prev) => prev.filter((id) => id !== policyId));
        toast.success('Policy removed from saved');
      } else {
        await policyService.savePolicy(policyId);
        setSavedPolicyIds((prev) => [...prev, policyId]);
        toast.success('Policy saved successfully');
      }
    } catch {
      toast.error('Failed to save policy');
    }
  };

  const handleClearRecommendations = () => {
    setRequirements({ category: '', query: '' });
    setFormSchema(null);
    setDynamicValues({ custom_text: '', type_id: '' });
    setFieldErrors({});
    setRecommendedPolicies([]);
    setSelectedTypeName('');
    setChatMessages([]);
    setChatQuery('');
    setChatOpen(true);
    setError('');
    try {
      sessionStorage.removeItem(sessionStorageKey);
    } catch {
      // Ignore
    }
    toast.success('Recommendations cleared');
  };

  return (
    <DashboardLayout>
      <div
        className={`pm-ai-page ${chatOpen ? 'pm-chat-expanded' : 'pm-chat-collapsed'}`}
        data-testid="ai-recommendations-page"
        style={{ '--pm-chat-rail-width': `${chatRailWidth}px` }}
      >
        {error && (
          <div className="pm-error-banner">
            <p>{error}</p>
            <Button size="sm" variant="outline" onClick={fetchHistory}>
              <RefreshCcw className="h-3.5 w-3.5 mr-1" /> Retry
            </Button>
          </div>
        )}

        <div className="pm-ai-page-header">
          <p className="pm-page-eyebrow">AI Assistant</p>
          <h1 className="pm-page-title" data-testid="ai-recommendations-heading">
            AI <em>Recommendations</em>
          </h1>
          <p className="pm-page-sub">
            Based on your profile — fill the guided form and ask follow-up questions about those policies
          </p>
        </div>

        <div className="pm-ai-body">
          <div className="pm-ai-left">
            <FormPanel
              categories={categories}
              loadingCategories={loadingCategories}
              requirements={requirements}
              setRequirements={setRequirements}
              formSchema={formSchema}
              loadingFormSchema={loadingFormSchema}
              dynamicValues={dynamicValues}
              fieldErrors={fieldErrors}
              onCategoryChange={handleCategoryChange}
              onFieldChange={handleFieldChange}
              onToggle={handleToggle}
              onSubmit={handleFormSubmit}
              onClearRecommendations={handleClearRecommendations}
              hasRecommendations={recommendedPolicies.length > 0}
              aiLoading={aiLoading}
              categoryTypes={getSelectedCategory(categories, requirements.category)?.types || formSchema?.types || []}
            />

            <div className="pm-cards-section" data-testid="ai-recommended-cards">
              <div className="pm-cards-header">
                <h2 className="pm-cards-title">Recommended Policies</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Button variant="ghost" size="sm" className="pm-browse-btn" onClick={() => navigate('/policies')}>
                    Browse all <ChevronRight className="h-3.5 w-3.5 ml-0.5" />
                  </Button>
                </div>
              </div>

              {aiLoading ? (
                <div className="pm-cards-grid">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="pm-policy-card pm-card-skeleton">
                      <div className="pm-skeleton pm-sk-tag" />
                      <div className="pm-skeleton pm-sk-name" />
                      <div className="pm-skeleton pm-sk-provider" />
                      <div className="pm-skeleton pm-sk-stat" />
                      <div className="pm-skeleton pm-sk-stat" />
                      <div className="pm-skeleton pm-sk-btn" />
                    </div>
                  ))}
                </div>
              ) : recommendedPolicies.length === 0 ? (
                <div className="pm-no-cards">
                  <div className="pm-no-cards-icon-wrap">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <p className="pm-no-cards-title">Your recommendations will appear here</p>
                  <p className="pm-no-cards-sub">Fill the form above to get AI-personalised policy suggestions</p>
                </div>
              ) : (
                <div className="pm-cards-grid">
                  {recommendedPolicies.map((policy, i) => (
                    <AIEnrichedPolicyCard
                      key={`${policy.id}-${i}`}
                      policy={policy}
                      isSaved={savedPolicyIds.includes(policy.id)}
                      onToggleSave={(p) => handleToggleSavePolicy(p.id)}
                      onViewDetails={(p) => p.id && navigate(`/policies/${p.id}`)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <Collapsible open={chatOpen} onOpenChange={setChatOpen} className="pm-chat-rail-root">
          <aside
            className={`pm-chat-rail ${chatOpen ? 'is-open' : 'is-collapsed'}`}
            data-testid="ai-followup-chat-section"
          >
            <div className="pm-chat-rail-head">
              {chatOpen ? (
                <div className="pm-chat-header-copy">
                  <div>
                    <p className="pm-chat-header-title">Policy Mate AI</p>
                    <p className="pm-chat-header-sub">Ask follow-up questions about your results</p>
                  </div>
                </div>
              ) : (
                <CollapsibleTrigger asChild>
                  <button type="button" className="pm-chat-collapsed-shell">
                    <div className="pm-chat-rail-collapsed-label">Chatbot</div>
                    <ChevronLeft className={`h-4 w-4 pm-chat-toggle-arrow ${chatOpen ? 'is-open' : 'is-collapsed'}`} />
                  </button>
                </CollapsibleTrigger>
              )}

              {chatOpen ? (
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" size="sm" className="pm-chat-collapse-btn">
                    <ChevronLeft className={`h-4 w-4 pm-chat-toggle-arrow ${chatOpen ? 'is-open' : 'is-collapsed'}`} />
                  </Button>
                </CollapsibleTrigger>
              ) : null}
            </div>

            <CollapsibleContent className="pm-chat-rail-content">
              <div className="pm-chat-rail-body">
                {showChatPanel ? (
                  <ChatPanel
                    messages={chatMessages}
                    aiLoading={chatLoading}
                    onSend={handleChatSend}
                    query={chatQuery}
                    setQuery={setChatQuery}
                    embedded
                  />
                ) : (
                  <div className="pm-chat-locked">
                    <div className="pm-chat-locked-icon" style={{ position: 'relative' }}>
                      <div style={{
                        position: 'absolute', inset: -6,
                        borderRadius: '50%',
                        border: '2px solid rgba(13,148,136,0.2)',
                        animation: 'ping 2s cubic-bezier(0,0,0.2,1) infinite',
                      }} />
                      <BrandLogo className="h-5 w-5 object-contain" />
                    </div>
                    <p className="pm-chat-locked-title">Your AI assistant is ready</p>
                    <p className="pm-chat-locked-sub">Generate recommendations to start a personalised conversation about your policies.</p>
                    <div style={{ marginTop: 14, background: '#f8fafc', borderRadius: 10, padding: '10px 12px', textAlign: 'left', border: '1px solid #e2e8f0', width: '100%' }}>
                      <p style={{ fontSize: '.62rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 6 }}>Quick questions to ask:</p>
                      {['Which policy is best for me?', 'Compare the top 2 options', 'Which has the lowest premium?'].map((tip) => (
                        <p key={tip} style={{ fontSize: '.72rem', color: '#475569', marginBottom: 3, display: 'flex', gap: 5 }}>
                          <span style={{ color: '#0d9488', fontWeight: 700 }}>•</span> {tip}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CollapsibleContent>
          </aside>
        </Collapsible>
      </div>
    </DashboardLayout>
  );
};

export default AIRecommendationsPage;
