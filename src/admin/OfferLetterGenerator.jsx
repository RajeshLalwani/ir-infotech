import React, { useState, useRef, useEffect } from 'react';
import { X, Download, Edit3, Globe, Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';
import OfficialSeal from '../components/OfficialSeal';
import { createOfferLetter, generateNextOfferReference, getCompanySettings } from '../services/db';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function OfferLetterGenerator({ isOpen, onClose, intern, onSuccess }) {
  const printRef = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const [referenceNo, setReferenceNo] = useState('');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [acceptanceDeadline, setAcceptanceDeadline] = useState('');
  const [settings, setSettings] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [themeStyle, setThemeStyle] = useState('black_aquatic'); // 'black_aquatic' | 'cyber_glow' | 'oceanic_teal' | 'minimal_exec'

  // Position Title (default: intern.domain or Software Development Intern)
  const [positionTitle, setPositionTitle] = useState('Software Development Intern');

  // The 5 Universal Deliverables
  const [bullets, setBullets] = useState([
    'Participate actively in functional project tasks, operational workflows, and assigned deliverables.',
    'Collaborate with mentors and cross-functional teams to execute initiatives adhering to company standards.',
    'Gain hands-on practical industry exposure with professional tools, modern methodologies, and corporate best practices.',
    'Contribute proactively to team milestones, document project outcomes, and report progress regularly.',
    'Engage in continuous skill enhancement, apply mentor feedback, and uphold organizational data integrity.'
  ]);

  useEffect(() => {
    if (isOpen && intern) {
      generateNextOfferReference().then(setReferenceNo);
      getCompanySettings().then(setSettings);

      if (intern.domain && intern.domain !== 'ALL') {
        const cleaned = intern.domain.replace(/\(.*?\)/g, '').trim();
        setPositionTitle(cleaned.toLowerCase().includes('intern') ? cleaned : `${cleaned} Intern`);
      } else {
        setPositionTitle('Software Development Intern');
      }

      if (intern.start_date) {
        try {
          const d = new Date(intern.start_date);
          d.setDate(d.getDate() + 1);
          setAcceptanceDeadline(d.toISOString().split('T')[0]);
        } catch {
          setAcceptanceDeadline(issueDate);
        }
      } else {
        setAcceptanceDeadline(issueDate);
      }
    }
  }, [isOpen, intern, issueDate]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !intern) return null;

  const formatDate = (dStr) => {
    if (!dStr) return '';
    try {
      const d = new Date(dStr);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch {
      return dStr;
    }
  };

  const formatDuration = (m) => {
    const val = parseInt(m, 10);
    return `${m} ${val === 1 ? 'Month' : 'Months'}`;
  };

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    setDownloading(true);
    try {
      await createOfferLetter(intern.id, {
        reference_no: referenceNo,
        issue_date: issueDate
      });

      const element = printRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`IR_InfoTech_Offer_${intern.full_name.replace(/\s+/g, '_')}_${referenceNo.replace(/\//g, '-')}.pdf`);

      setDownloading(false);
      onSuccess?.();
    } catch (err) {
      console.error('PDF generation error:', err);
      setDownloading(false);
      alert('Error generating PDF: ' + err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-xl overflow-y-auto">
      <div className="relative w-full max-w-5xl glass-panel rounded-3xl p-4 sm:p-6 shadow-2xl border border-white/10 my-4 max-h-[96vh] flex flex-col">
        
        {/* Top Rim Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1.5px] bg-gradient-to-r from-transparent via-[#00f0ff] to-transparent shadow-[0_0_8px_#00f0ff]" />

        {/* Action Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold font-tech text-white flex items-center gap-2">
              IR InfoTech Official Offer Letter
              <span className="text-xs font-mono text-cyan-400 font-semibold px-2 py-0.5 rounded-full bg-cyan-950/40 border border-cyan-500/20">
                {referenceNo}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Candidate: <span className="text-white font-semibold">{intern.full_name}</span> • Role: <span className="text-cyan-400 font-semibold">{positionTitle}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 border border-white/10 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
              {isEditing ? 'Close Editor' : 'Customize Clauses'}
            </button>
            <button
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold font-tech tracking-wider uppercase text-black bg-cyan-400 hover:bg-cyan-300 transition-colors flex items-center gap-2 shadow-lg shadow-cyan-500/20 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading ? 'Compiling PDF...' : 'Download Official PDF'}
            </button>
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Optional Customizer Drawer */}
        {isEditing && (
          <div className="p-4 bg-white/[0.03] rounded-2xl border border-white/10 space-y-3 shrink-0 my-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Offer Position Title</label>
                <input
                  type="text"
                  value={positionTitle}
                  onChange={(e) => setPositionTitle(e.target.value)}
                  className="w-full p-2 rounded-xl bg-black/40 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Issue Date</label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full p-2 rounded-xl bg-black/40 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1 font-semibold">Acceptance Deadline</label>
                <input
                  type="date"
                  value={acceptanceDeadline}
                  onChange={(e) => setAcceptanceDeadline(e.target.value)}
                  className="w-full p-2 rounded-xl bg-black/40 border border-white/10 text-white"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-300 block font-semibold">Deliverable Points (5 Responsibilities)</label>
              {bullets.map((b, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={b}
                  onChange={(e) => {
                    const next = [...bullets];
                    next[idx] = e.target.value;
                    setBullets(next);
                  }}
                  className="w-full p-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs mb-1"
                />
              ))}
            </div>
          </div>
        )}

        {/* HEADER & FOOTER THEME SELECTOR BAR */}
        <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 px-3 my-2 rounded-2xl bg-white/[0.03] border border-white/10 shrink-0 text-xs">
          <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
            Header & Footer Theme:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'black_aquatic', label: 'Pure Black + Aquatic' },
              { id: 'cyber_glow', label: 'Extra Glowy Cyber (Original)' },
              { id: 'oceanic_teal', label: 'Deep Oceanic Teal' },
              { id: 'minimal_exec', label: 'Minimal Executive' }
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setThemeStyle(opt.id)}
                className={`px-3 py-1 rounded-xl font-semibold transition-all cursor-pointer ${
                  themeStyle === opt.id
                    ? 'bg-cyan-400 text-black shadow-md shadow-cyan-500/20'
                    : 'bg-white/5 text-slate-300 hover:text-white border border-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* LIVE A4 CANVAS PREVIEW (SCROLLABLE CONTAINER) */}
        <div className="flex-1 overflow-auto py-4 flex justify-center bg-slate-950/70 rounded-2xl p-2 sm:p-6 border border-white/5">
          
          {/* THE MASTER A4 CANVAS (794px x 1123px exact dimensions, 0 root padding for full-bleed header/footer) */}
          <div
            ref={printRef}
            className="w-[794px] min-h-[1123px] bg-white text-slate-800 relative flex flex-col justify-between shadow-2xl font-sans leading-normal selection:bg-cyan-200 selection:text-black box-border overflow-hidden"
            style={{ width: '794px', minHeight: '1123px', padding: 0 }}
          >
            {/* 1. DYNAMIC HEADER BANNER BY SELECTED THEME */}
            {themeStyle === 'cyber_glow' ? (
              <div className="w-full block overflow-hidden shrink-0 select-none">
                <img
                  src="/cyber-header-perfect.png"
                  alt="IR InfoTech Extra Glowy Cyber Header"
                  className="w-full block pointer-events-none"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </div>
            ) : (
              <div
                className={`relative w-full px-10 pt-5 pb-7 overflow-hidden shrink-0 select-none ${
                  themeStyle === 'oceanic_teal'
                    ? 'bg-gradient-to-br from-[#010712] via-[#042a3d] to-[#010917]'
                    : 'bg-[#000000]'
                }`}
              >
                {themeStyle !== 'minimal_exec' && (
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 794 155" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="aquaDepth1" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#00f5ff" stopOpacity="0.42" />
                        <stop offset="35%" stopColor="#0891b2" stopOpacity="0.22" />
                        <stop offset="50%" stopColor="#042f40" stopOpacity="0.08" />
                        <stop offset="65%" stopColor="#0891b2" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#00f5ff" stopOpacity="0.42" />
                      </linearGradient>
                      <linearGradient id="aquaDepth2" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.48" />
                        <stop offset="45%" stopColor="#0e7490" stopOpacity="0.1" />
                        <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.48" />
                      </linearGradient>
                      <linearGradient id="aquaCrest" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#67e8f9" />
                        <stop offset="50%" stopColor="#00f5ff" />
                        <stop offset="100%" stopColor="#38bdf8" />
                      </linearGradient>
                    </defs>
                    <path d="M0,70 C140,10 260,125 420,72 C570,22 680,108 794,45 L794,155 L0,155 Z" fill="url(#aquaDepth1)" />
                    <path d="M0,105 C175,45 320,145 505,88 C635,48 725,118 794,78 L794,155 L0,155 Z" fill="url(#aquaDepth2)" />
                    <path d="M0,0 L240,0 C175,48 95,62 0,38 Z" fill="#00e5ff" fillOpacity="0.14" />
                    <path d="M794,0 L554,0 C619,48 699,62 794,38 Z" fill="#00e5ff" fillOpacity="0.14" />
                    <path d="M0,68 C140,8 260,123 420,70 C570,20 680,106 794,43" fill="none" stroke="url(#aquaCrest)" strokeWidth="2.2" strokeOpacity="0.9" />
                    <path d="M0,102 C175,42 320,142 505,85 C635,45 725,115 794,75" fill="none" stroke="#22d3ee" strokeWidth="1.5" strokeOpacity="0.75" />
                    <path d="M0,32 C155,75 285,12 455,44 C615,74 715,18 794,40" fill="none" stroke="#67e8f9" strokeWidth="1.1" strokeOpacity="0.55" />
                    <circle cx="54" cy="48" r="3.5" fill="#00f5ff" fillOpacity="0.85" />
                    <circle cx="72" cy="36" r="1.8" fill="#a5f3fc" fillOpacity="0.8" />
                    <circle cx="118" cy="76" r="2.5" fill="#22d3ee" fillOpacity="0.75" />
                    <circle cx="740" cy="52" r="3.5" fill="#00f5ff" fillOpacity="0.85" />
                    <circle cx="718" cy="38" r="1.8" fill="#a5f3fc" fillOpacity="0.8" />
                    <circle cx="668" cy="78" r="2.5" fill="#22d3ee" fillOpacity="0.75" />
                  </svg>
                )}

                <div className="relative z-10 flex flex-col items-center">
                  <div className="flex items-center gap-4 mb-3.5">
                    <img src="/ir-logo.png" alt="IR InfoTech Emblem" className="w-14 h-14 object-contain" />
                    <div className="w-[2px] h-11 bg-gradient-to-b from-transparent via-[#00f5ff] to-transparent" />
                    <div className="flex flex-col">
                      <div className="flex items-baseline font-tech tracking-normal">
                        <span className="text-[26px] italic font-black text-[#00f5ff]">IR</span>
                        <span className="text-[26px] italic font-black text-white ml-1.5">InfoTech</span>
                      </div>
                      <div className="w-full h-[2px] bg-gradient-to-r from-[#00f5ff] via-[#67e8f9] to-[#00f5ff] my-0.5" />
                      <p className="text-[9px] font-sub uppercase font-bold text-cyan-100 tracking-[0.26em]">
                        IDEAS <span className="text-[#00f5ff]">|</span> INNOVATION <span className="text-[#00f5ff]">|</span> IMPACT
                      </p>
                    </div>
                  </div>

                  <div className="px-11 py-1.5 bg-[#000000] border-2 border-[#00f5ff] rounded-full shadow-md">
                    <h1 className="text-sm font-black text-white font-tech tracking-[0.26em] uppercase">
                      INTERNSHIP OFFER LETTER
                    </h1>
                  </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 h-[4px] bg-gradient-to-r from-[#0284c7] via-[#00f5ff] to-[#0284c7]" />
                <div className="absolute bottom-[5px] left-12 right-12 h-[1px] bg-[#67e8f9]/50" />
              </div>
            )}

            {/* 2. BODY CONTENT CONTAINER */}
            <div className="px-11 pt-4 pb-2 flex-1 flex flex-col justify-between">
              <div>
                {/* VIBRANT AQUA-ACCENTED METADATA ROW */}
                <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-cyan-500/30">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-cyan-50 border border-cyan-300 text-xs">
                    <span className="text-cyan-900 font-bold">Ref. No.:</span>
                    <span className="text-slate-950 font-mono font-bold">{referenceNo}</span>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-cyan-50 border border-cyan-300 text-xs">
                    <span className="text-cyan-900 font-bold">Date:</span>
                    <span className="text-slate-950 font-bold">{formatDate(issueDate)}</span>
                  </div>
                </div>

                {/* FORMAL LETTER BODY (RICH PARAGRAPH PROSE, NO SUBJECT STRIP, NO TABLES/BOXES) */}
                <div className="space-y-3 text-[12px] text-slate-700 leading-[1.62] text-justify">
                  <p className="font-bold text-slate-950 text-[13px]">
                    Dear {intern.full_name},
                  </p>

                  <p>
                    We are delighted to extend this formal offer of appointment for the position of{' '}
                    <strong className="text-slate-950">{positionTitle}</strong> at{' '}
                    <strong className="text-slate-950">IR InfoTech</strong>. This internship is thoughtfully structured to immerse you in production-grade technological workflows, sharpen your core engineering competencies, and provide meaningful hands-on industry exposure under the direct guidance of our experienced technical leadership and project mentors.
                  </p>

                  <p>
                    Your internship tenure will commence on{' '}
                    <strong className="text-slate-950">{formatDate(intern.start_date)}</strong> for an intensive duration of{' '}
                    <strong className="text-slate-950">{formatDuration(intern.duration_months)}</strong>, concluding on{' '}
                    <strong className="text-slate-950">{formatDate(intern.end_date)}</strong>. Throughout this engagement, you will contribute to live corporate initiatives aimed at designing, engineering, and delivering scalable digital systems.{' '}
                    {intern.is_paid || intern.stipend_type === 'Paid'
                      ? `This is a paid internship with a monthly stipend of ${intern.stipend_amount || 'as agreed'}.`
                      : 'This is an unpaid internship; no stipend will be provided.'}
                  </p>

                  {/* 5 RESPONSIBILITIES (CLEAN OPEN LIST WITH VIBRANT AQUA ACCENTS — NO BOX, NO TABLE) */}
                  <div className="pt-1 pb-1">
                    <p className="font-bold text-cyan-950 text-[12.5px] mb-2 flex items-center gap-2">
                      <span className="w-2 h-4 bg-gradient-to-b from-[#00d4e6] to-[#0284c7] rounded-full inline-block" />
                      During your internship, you will be expected to:
                    </p>
                    <ul className="space-y-1.5 pl-4 text-[11.5px] text-slate-750 leading-relaxed">
                      {bullets.map((bullet, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="w-2 h-2 rounded-full bg-gradient-to-br from-[#00d4e6] to-[#0891b2] mt-1.5 shrink-0" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p>
                    During the course of your tenure, you are expected to uphold high standards of professional discipline, punctuality, and ethical conduct, and to maintain strict confidentiality regarding all proprietary software, source code, client data, and internal documentation belonging to{' '}
                    <strong className="text-slate-950">IR InfoTech</strong>. Upon successful completion of your internship and fulfillment of assigned project milestones, you will be awarded an official Internship Completion Certificate verifiable through our public credential ledger.
                  </p>

                  <p>
                    We are confident that this opportunity will serve as an enriching milestone in your professional journey, equipping you with practical mastery and real-world confidence. Please confirm your formal acceptance of this offer by replying to this communication by{' '}
                    <strong className="text-slate-950">{formatDate(acceptanceDeadline)}</strong>.
                  </p>

                  <p className="font-semibold text-slate-900 pt-0.5">
                    We look forward to welcoming you on board at IR InfoTech.
                  </p>
                </div>
              </div>

              {/* 3. AUTHENTICATION & OFFICIAL CORPORATE SEAL BLOCK (CUSTOM VECTOR SEAL + TRANSPARENT SIGNATURE) */}
              <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-[1.3fr_auto_1.2fr] items-center gap-6">
                
                {/* Left: Authorized Signatory */}
                <div className="flex items-stretch gap-3 pl-1">
                  <div className="w-1 bg-cyan-500 rounded-full shrink-0" />
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-semibold text-slate-600">Yours sincerely,</p>
                    <div className="h-12 flex items-end">
                      <img
                        src="/ir-signature.png"
                        alt="Rajesh Lalwani Signature"
                        className="h-11 object-contain filter contrast-125"
                      />
                    </div>
                    <h4 className="text-sm font-black text-slate-950 font-tech">Rajesh Lalwani</h4>
                    <p className="text-[10px] font-semibold text-slate-700 tracking-wide">Founder & CEO</p>
                    <p className="text-[10.5px] font-bold text-cyan-800">IR InfoTech</p>
                  </div>
                </div>

                {/* Center: Thin Vertical Divider Line */}
                <div className="w-[1px] h-22 bg-slate-200 mx-auto" />

                {/* Right: Custom Aesthetic Vector Official Seal (IR INFOTECH Ring + Triangle Cyber Eye) */}
                <div className="flex justify-center items-center pr-4">
                  <OfficialSeal className="w-28 h-28" />
                </div>

              </div>
            </div>

            {/* 4. DYNAMIC FOOTER BANNER BY SELECTED THEME */}
            {themeStyle === 'cyber_glow' ? (
              <div className="w-full block overflow-hidden shrink-0 select-none">
                <img
                  src="/cyber-footer-perfect.png"
                  alt="IR InfoTech Extra Glowy Cyber Footer"
                  className="w-full block pointer-events-none"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </div>
            ) : (
              <div
                className={`relative w-full px-8 pt-4 pb-3.5 text-slate-100 shrink-0 select-none overflow-hidden ${
                  themeStyle === 'oceanic_teal'
                    ? 'bg-gradient-to-tr from-[#010712] via-[#042a3d] to-[#010917]'
                    : 'bg-[#000000]'
                }`}
              >
                <div className="absolute top-0 left-0 right-0 h-[4px] bg-gradient-to-r from-[#0284c7] via-[#00f5ff] to-[#0284c7]" />
                <div className="absolute top-[5px] left-12 right-12 h-[1px] bg-[#67e8f9]/45" />

                {themeStyle !== 'minimal_exec' && (
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 794 78" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="offerFtrWave" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#00f5ff" stopOpacity="0.45" />
                        <stop offset="50%" stopColor="#0891b2" stopOpacity="0.1" />
                        <stop offset="100%" stopColor="#00f5ff" stopOpacity="0.45" />
                      </linearGradient>
                    </defs>
                    <path d="M0,44 C170,8 350,68 550,24 C665,4 738,38 794,16 L794,78 L0,78 Z" fill="url(#offerFtrWave)" />
                    <path d="M0,42 C170,6 350,66 550,22 C665,2 738,36 794,14" fill="none" stroke="#00f5ff" strokeWidth="1.8" strokeOpacity="0.85" />
                    <path d="M0,60 C210,26 400,74 610,40 C700,26 755,50 794,36" fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.6" />
                    <circle cx="68" cy="30" r="2.5" fill="#00f5ff" fillOpacity="0.8" />
                    <circle cx="726" cy="24" r="2.5" fill="#00f5ff" fillOpacity="0.8" />
                  </svg>
                )}

                <div className="relative z-10 space-y-1.5 text-[10px]">
                  <div className="flex items-center justify-between border-b border-cyan-500/20 pb-1.5">
                    <span className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#00d4e6]" />
                      <span>https://ir-infotech-three.vercel.app/</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#00d4e6]" />
                      <span>info.irinfotech@gmail.com</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#00d4e6]" />
                      <span>+91 84889 84951</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[9.5px] text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-[#00d4e6]" />
                      <span>Anand, Gujarat, India</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3 h-3 text-[#00d4e6]" />
                      <span>Udyam Registered Enterprise</span>
                    </span>
                    <span className="font-mono text-slate-200">
                      Udyam Registration No.: <strong className="text-[#00e5ff]">UDYAM-GJ-03-0089721</strong>
                    </span>
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}
