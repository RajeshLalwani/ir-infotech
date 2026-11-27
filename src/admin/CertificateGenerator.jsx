import React, { useState, useRef, useEffect } from 'react';
import { X, Download, ShieldCheck, AlertTriangle, RefreshCw, FileText, CheckCircle, Ban, QrCode, Globe, Mail, Phone, MapPin } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import OfficialSeal from '../components/OfficialSeal';
import { issueCertificate, generateNextCertificateId, revokeCertificate, reissueCertificate, getCompanySettings } from '../services/db';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function CertificateGenerator({ isOpen, onClose, intern, existingCert = null, onSuccess }) {
  const certRef = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const [certificateId, setCertificateId] = useState('');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [settings, setSettings] = useState(null);
  
  // Revoke state
  const [isRevoking, setIsRevoking] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');
  const [revokeLoading, setRevokeLoading] = useState(false);

  // Reissue state
  const [isReissuing, setIsReissuing] = useState(false);
  const [reissueReason, setReissueReason] = useState('');
  const [correctedName, setCorrectedName] = useState('');
  const [correctedDomain, setCorrectedDomain] = useState('');

  useEffect(() => {
    if (isOpen && intern) {
      if (existingCert) {
        setCertificateId(existingCert.certificate_id);
        setIssueDate(existingCert.issue_date);
        setCorrectedName(existingCert.intern_name);
        setCorrectedDomain(existingCert.domain);
      } else {
        generateNextCertificateId().then(setCertificateId);
        setCorrectedName(intern.full_name);
        setCorrectedDomain(intern.domain);
      }
      getCompanySettings().then(setSettings);
    }
  }, [isOpen, intern, existingCert]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !intern) return null;

  const baseUrl = settings?.website || 'https://ir-infotech-three.vercel.app/';
  const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const qrVerificationUrl = `${cleanBase}/verify-certificate?id=${encodeURIComponent(certificateId)}`;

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
    if (!certRef.current) return;
    setDownloading(true);
    try {
      if (!existingCert) {
        await issueCertificate(intern.id, {
          certificate_id: certificateId,
          issue_date: issueDate
        });
      }

      const element = certRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#05070f'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('l', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`IR_InfoTech_Certificate_${(existingCert?.intern_name || intern.full_name).replace(/\s+/g, '_')}_${certificateId.replace(/\//g, '-')}.pdf`);

      setDownloading(false);
      onSuccess?.();
    } catch (err) {
      console.error('PDF generation error:', err);
      setDownloading(false);
      alert('Error generating PDF: ' + err.message);
    }
  };

  const handleRevoke = async () => {
    if (!revokeReason.trim()) {
      alert('Please provide a mandatory reason for certificate revocation.');
      return;
    }
    setRevokeLoading(true);
    try {
      await revokeCertificate(certificateId, revokeReason);
      alert(`Certificate ${certificateId} has been revoked.`);
      setIsRevoking(false);
      onSuccess?.();
      onClose();
    } catch (err) {
      alert('Error revoking certificate: ' + err.message);
    } finally {
      setRevokeLoading(false);
    }
  };

  const handleReissue = async () => {
    if (!reissueReason.trim()) {
      alert('Please provide a mandatory reason for reissuing the credential.');
      return;
    }
    try {
      await reissueCertificate(certificateId, {
        intern_name: correctedName,
        domain: correctedDomain
      }, reissueReason);
      alert(`Certificate ${certificateId} has been reissued with recorded audit trail.`);
      setIsReissuing(false);
      onSuccess?.();
      onClose();
    } catch (err) {
      alert('Error reissuing certificate: ' + err.message);
    }
  };

  const isRevoked = existingCert?.status === 'REVOKED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-xl overflow-y-auto">
      <div className="relative w-full max-w-6xl glass-panel rounded-3xl p-4 sm:p-6 shadow-2xl border border-white/10 my-4 max-h-[96vh] flex flex-col">
        
        {/* Top Rim Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1.5px] bg-gradient-to-r from-transparent via-[#00f0ff] to-transparent shadow-[0_0_8px_#00f0ff]" />

        {/* Modal Action Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold font-tech text-white flex items-center gap-2">
                IR InfoTech Completion Certificate
              </h2>
              {isRevoked ? (
                <span className="badge-danger flex items-center gap-1 text-xs">
                  <Ban className="w-3 h-3" /> REVOKED
                </span>
              ) : existingCert ? (
                <span className="badge-success flex items-center gap-1 text-xs">
                  <CheckCircle className="w-3 h-3" /> ISSUED
                </span>
              ) : (
                <span className="badge-cyber flex items-center gap-1 text-xs">
                  <FileText className="w-3 h-3" /> READY TO ISSUE
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Candidate: <span className="text-white font-semibold">{existingCert?.intern_name || intern.full_name}</span> • Credential ID: <span className="text-cyan-400 font-mono font-bold">{certificateId}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {existingCert && !isRevoked && (
              <>
                <button
                  onClick={() => { setIsReissuing(!isReissuing); setIsRevoking(false); }}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 border border-white/10 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                  Correct & Reissue
                </button>
                <button
                  onClick={() => { setIsRevoking(!isRevoking); setIsReissuing(false); }}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Revoke
                </button>
              </>
            )}

            <button
              onClick={handleDownloadPDF}
              disabled={downloading || isRevoked}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold font-tech tracking-wider uppercase text-black bg-cyan-400 hover:bg-cyan-300 transition-colors flex items-center gap-2 shadow-lg shadow-cyan-500/20 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading ? 'Rendering PDF...' : 'Download Official PDF'}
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

        {/* REVOCATION DRAWER */}
        {isRevoking && (
          <div className="p-4 bg-red-950/30 rounded-2xl border border-red-500/30 space-y-3 shrink-0 my-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-red-400 uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4" />
              Mandatory Revocation Audit Record
            </div>
            <p className="text-slate-300 leading-relaxed">
              Revoking this certificate will invalidate the public verification record immediately. An audit log will record your administrator email and timestamp.
            </p>
            <div>
              <label className="text-slate-300 block mb-1">Reason for Revocation *</label>
              <input
                type="text"
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="e.g. Failure to complete mandatory deliverables, code plagiarism, academic disciplinary action"
                className="w-full p-2 rounded-xl bg-black/40 border border-white/10 text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsRevoking(false)} className="px-3 py-1.5 text-slate-400">Cancel</button>
              <button onClick={handleRevoke} disabled={revokeLoading} className="px-4 py-1.5 bg-red-500 text-white font-bold rounded-xl cursor-pointer">
                {revokeLoading ? 'Revoking...' : 'Confirm Revocation'}
              </button>
            </div>
          </div>
        )}

        {/* REISSUE / CORRECTION DRAWER */}
        {isReissuing && (
          <div className="p-4 bg-cyan-950/30 rounded-2xl border border-cyan-500/30 space-y-3 shrink-0 my-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-cyan-400 uppercase tracking-wider">
              <RefreshCw className="w-4 h-4" />
              Reissue Credential with Corrections
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-300 block mb-1">Corrected Intern Full Name</label>
                <input
                  type="text"
                  value={correctedName}
                  onChange={(e) => setCorrectedName(e.target.value)}
                  className="w-full p-2 rounded-xl bg-black/40 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1">Corrected Internship Domain</label>
                <input
                  type="text"
                  value={correctedDomain}
                  onChange={(e) => setCorrectedDomain(e.target.value)}
                  className="w-full p-2 rounded-xl bg-black/40 border border-white/10 text-white"
                />
              </div>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Reason for Reissuance (Audit Trail Required)</label>
              <input
                type="text"
                value={reissueReason}
                onChange={(e) => setReissueReason(e.target.value)}
                placeholder="e.g. Corrected typographical error in candidate name"
                className="w-full p-2 rounded-xl bg-black/40 border border-white/10 text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsReissuing(false)} className="px-3 py-1.5 text-slate-400">Cancel</button>
              <button onClick={handleReissue} className="px-4 py-1.5 bg-cyan-400 text-black font-bold rounded-xl cursor-pointer">
                Save & Update Certificate
              </button>
            </div>
          </div>
        )}

        {/* CERTIFICATE PREVIEW CANVAS (SCROLLABLE CONTAINER) */}
        <div className="flex-1 overflow-auto py-4 flex justify-center bg-slate-950/70 rounded-2xl p-2 sm:p-6 border border-white/5">
          
          {/* THE OFFICIAL LANDSCAPE A4 CERTIFICATE (1080px x 760px) */}
          <div
            ref={certRef}
            className="w-[1080px] h-[760px] bg-[#fbfdfd] text-slate-900 relative flex flex-col justify-between shadow-2xl selection:bg-cyan-200 select-none border-[10px] border-[#020a18] box-border overflow-hidden"
            style={{ width: '1080px', height: '760px', padding: 0 }}
          >
            {/* INNER CRISP AQUA DOUBLE SECURITY BORDER (ZERO GLOW) */}
            <div className="absolute inset-0 border border-[#0891b2] pointer-events-none z-20" />
            <div className="absolute inset-1.5 border border-[#0891b2]/35 pointer-events-none z-20" />

            {/* SUBTLE BACKGROUND WATERMARK EMBLEM (3D CYBER EYE AT 4% OPACITY) */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.04] select-none z-0">
              <img src="/ir-logo.png" alt="Security Watermark" className="w-[400px] h-[400px] object-contain filter grayscale" />
            </div>

            {/* REVOCATION WATERMARK OVERLAY */}
            {isRevoked && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                <div className="transform -rotate-25 border-8 border-red-600 text-red-600 px-12 py-4 rounded-3xl font-black text-6xl tracking-widest opacity-40 font-mono">
                  REVOKED CREDENTIAL
                </div>
              </div>
            )}

            {/* 1. RICH CYBER-AQUATIC HEADER BANNER (INTRICATE WAVES + TECH CORNER PLATES + CRISP BORDER) */}
            <div className="relative z-10 bg-[#01050c] px-10 py-4 flex items-center justify-between overflow-hidden shrink-0">
              {/* Crisp Bottom Border Line (Zero Glow) */}
              <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#0891b2]" />

              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1080 112" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="certAqua1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.44" />
                    <stop offset="35%" stopColor="#0891b2" stopOpacity="0.18" />
                    <stop offset="50%" stopColor="#021824" stopOpacity="0.02" />
                    <stop offset="65%" stopColor="#0891b2" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#00f0ff" stopOpacity="0.44" />
                  </linearGradient>
                  <linearGradient id="certAqua2" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.38" />
                    <stop offset="50%" stopColor="#0e7490" stopOpacity="0.06" />
                    <stop offset="100%" stopColor="#00f0ff" stopOpacity="0.38" />
                  </linearGradient>
                  <linearGradient id="certCrest" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#67e8f9" />
                    <stop offset="50%" stopColor="#00f5ff" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                  <filter id="waveGlow" x="-10%" y="-20%" width="120%" height="140%">
                    <feGaussianBlur stdDeviation="2.4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                {/* Sweeping Corner Cyber-Tech Plates */}
                <path d="M0,0 L210,0 L168,18 L0,18 Z" fill="#062836" fillOpacity="0.7" />
                <path d="M1080,0 L870,0 L912,18 L1080,18 Z" fill="#062836" fillOpacity="0.7" />
                <path d="M20,8 L175,8 L155,18" fill="none" stroke="#00e5ff" strokeWidth="1" strokeOpacity="0.55" />
                <path d="M1060,8 L905,8 L925,18" fill="none" stroke="#00e5ff" strokeWidth="1" strokeOpacity="0.55" />

                <path d="M0,62 C220,10 400,98 630,50 C820,10 960,76 1080,38 L1080,112 L0,112 Z" fill="url(#certAqua1)" />
                <path d="M0,86 C260,38 460,104 720,66 C880,44 990,88 1080,62 L1080,112 L0,112 Z" fill="url(#certAqua2)" />
                <path d="M0,60 C220,8 400,96 630,48 C820,8 960,74 1080,36" fill="none" stroke="url(#certCrest)" strokeWidth="2" strokeOpacity="0.9" filter="url(#waveGlow)" />
                <path d="M0,84 C260,36 460,100 720,62 C880,40 990,84 1080,58" fill="none" stroke="#22d3ee" strokeWidth="1.4" strokeOpacity="0.7" />
                <path d="M0,22 C210,54 430,8 670,36 C870,58 985,16 1080,34" fill="none" stroke="#67e8f9" strokeWidth="1" strokeOpacity="0.5" />
                <circle cx="135" cy="40" r="3" fill="#00f5ff" filter="url(#waveGlow)" />
                <circle cx="945" cy="52" r="3" fill="#00f5ff" filter="url(#waveGlow)" />
                <circle cx="480" cy="76" r="2.2" fill="#67e8f9" />
              </svg>

              {/* Left: Official 3D Cyber Eye Emblem + Brand Lockup */}
              <div className="relative z-10 flex items-center gap-4">
                <img src="/ir-logo.png" alt="IR InfoTech" className="w-14 h-14 object-contain drop-shadow-[0_0_8px_rgba(0,245,255,0.6)]" />
                <div className="w-[1.5px] h-11 bg-[#00e5ff]" />
                <div className="flex flex-col">
                  <div className="flex items-baseline font-tech">
                    <span className="text-2xl italic font-black text-[#00f0ff] tracking-tight">IR</span>
                    <span className="text-2xl italic font-black text-white tracking-tight ml-1.5">InfoTech</span>
                  </div>
                  <div className="w-full h-[1.5px] bg-[#00e5ff] my-0.5" />
                  <p className="text-[9px] font-sub uppercase font-bold text-cyan-100 tracking-[0.24em]">
                    IDEAS <span className="text-[#00f0ff]">|</span> INNOVATION <span className="text-[#00f0ff]">|</span> IMPACT
                  </p>
                </div>
              </div>

              {/* Right: Security Credential Pill + Issue Date */}
              <div className="relative z-10 flex flex-col items-end gap-1.5 text-right">
                <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#000000] text-[#00f5ff] font-mono text-[11px] font-bold border-[1.5px] border-[#00f5ff]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00f0ff]" />
                  <span>{certificateId}</span>
                </div>
                <p className="text-[10.5px] text-cyan-100 font-medium">
                  Date of Issue: <span className="text-white font-bold">{formatDate(issueDate)}</span>
                </p>
              </div>
            </div>

            {/* 2. CERTIFICATE BODY & CITATION (FLOWING PARAGRAPHS, ZERO TABLES, NO COLLEGE) */}
            <div className="relative z-10 px-12 py-3 text-center my-auto space-y-3">
              
              {/* Crisp Title Banner (Zero Border Glow) */}
              <div className="space-y-1.5">
                <div className="inline-block px-10 py-2 rounded-full bg-[#000000] border-[1.5px] border-[#0891b2]">
                  <h2 className="text-lg sm:text-xl font-black text-white font-tech tracking-[0.24em] uppercase">
                    CERTIFICATE OF INTERNSHIP COMPLETION
                  </h2>
                </div>
                <p className="text-[9.5px] tracking-[0.3em] uppercase text-cyan-800 font-extrabold pt-0.5">
                  HONORARY CREDENTIAL OF PROFESSIONAL ACHIEVEMENT & TECHNICAL EXCELLENCE
                </p>
              </div>

              {/* Salutation Intro */}
              <p className="text-xs uppercase tracking-[0.22em] font-bold text-slate-600 pt-1">
                This is to proudly certify that
              </p>

              {/* Candidate Full Name Display */}
              <div className="py-0.5">
                <h3 className="text-3xl sm:text-4xl font-black text-slate-950 font-serif tracking-wider border-b-[3px] border-[#00d4e6] pb-1.5 inline-block px-12">
                  {existingCert?.intern_name || correctedName || intern.full_name}
                </h3>
              </div>

              {/* CITATION PARAGRAPHS (ELEGANT PARAGRAPH-BASED PROSE WITHOUT COLLEGE) */}
              <div className="max-w-3xl mx-auto space-y-2 text-justify">
                <p className="text-xs text-slate-700 leading-relaxed text-center">
                  has successfully and meritoriously completed an intensive professional industry internship in the domain of{' '}
                  <strong className="text-slate-950 font-bold underline decoration-cyan-500 decoration-2 underline-offset-4">
                    {existingCert?.domain || correctedDomain || intern.domain}
                  </strong>{' '}
                  at <strong>IR InfoTech</strong>, spanning from <strong>{formatDate(intern.start_date)}</strong> to <strong>{formatDate(intern.end_date)}</strong> ({formatDuration(intern.duration_months)} Program).
                </p>

                <p className="text-[11.5px] text-slate-600 leading-relaxed text-center">
                  Throughout the tenure of this internship, the candidate demonstrated commendable diligence, technical acumen, problem-solving capability, and adherence to production-grade engineering practices. Their active contributions to assigned corporate workflows and collaborative initiatives reflected exemplary professional discipline and technical excellence.
                </p>

                <p className="text-[11px] text-slate-500 text-center font-medium italic">
                  We commend their commitment to continuous innovation, technical rigor, and professional integrity, and wish them continued success in all their future professional endeavors.
                </p>
              </div>

            </div>

            {/* 3. SIGNATURES, QR CODE & CORPORATE SEAL + ENHANCED FULL-BLEED CYBER FOOTER */}
            <div className="relative z-10 shrink-0">
              {/* Signatory & Verification Row */}
              <div className="px-12 pb-3 pt-2 border-t border-slate-200 flex items-end justify-between">
                
                {/* VERIFICATION QR CODE */}
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-white border border-cyan-500/30 rounded-lg shadow-sm">
                    <QRCodeSVG
                      value={qrVerificationUrl}
                      size={64}
                      level="H"
                      includeMargin={false}
                    />
                  </div>
                  <div className="text-[9px] text-slate-600 leading-tight space-y-0.5 text-left">
                    <p className="font-bold text-slate-900 flex items-center gap-1">
                      <QrCode className="w-3 h-3 text-cyan-600" />
                      Scan to Verify
                    </p>
                    <p className="font-mono text-[8.5px] text-slate-500">
                      ir-infotech-three.vercel.app
                    </p>
                    <p className="text-[8px] text-cyan-700 font-semibold">
                      Public Cryptographic Record
                    </p>
                  </div>
                </div>

                {/* CORPORATE SEAL */}
                <div className="flex flex-col items-center">
                  <OfficialSeal className="w-24 h-24" />
                </div>

                {/* AUTHORIZED SIGNATORY */}
                <div className="text-right space-y-0.5">
                  <div className="h-11 flex items-end justify-end">
                    <img
                      src="/ir-signature.png"
                      alt="Authorized Signature"
                      className="h-10 object-contain filter contrast-125"
                    />
                  </div>
                  <div className="w-48 border-b border-slate-400 ml-auto pt-0.5" />
                  <p className="font-bold text-slate-950 text-xs font-tech">Rajesh Lalwani</p>
                  <p className="text-[10px] text-slate-700 font-semibold tracking-wide">Founder & CEO</p>
                  <p className="text-[9px] text-cyan-800 font-bold">IR InfoTech</p>
                </div>

              </div>

              {/* RICH CYBER-AQUATIC FOOTER BANNER (CORNER PLATES + WAVE DESIGNS, CRISP BORDER LINE) */}
              <div className="relative bg-[#01050c] px-10 pt-3.5 pb-3 text-slate-100 overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-[2.5px] bg-[#0891b2]" />

                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1080 58" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="certFtrWave" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.4" />
                      <stop offset="50%" stopColor="#0891b2" stopOpacity="0.06" />
                      <stop offset="100%" stopColor="#00f0ff" stopOpacity="0.4" />
                    </linearGradient>
                  </defs>
                  <path d="M0,0 L90,0 L64,12 L0,12 Z" fill="#062836" fillOpacity="0.8" />
                  <path d="M1080,0 L990,0 L1016,12 L1080,12 Z" fill="#062836" fillOpacity="0.8" />
                  <path d="M0,34 C240,6 480,48 740,18 C900,2 1000,28 1080,12 L1080,58 L0,58 Z" fill="url(#certFtrWave)" />
                  <path d="M0,32 C240,4 480,46 740,16 C900,0 1000,26 1080,10" fill="none" stroke="#00f5ff" strokeWidth="1.8" strokeOpacity="0.85" filter="url(#waveGlow)" />
                  <path d="M0,48 C280,22 520,54 800,32 C940,18 1020,40 1080,28" fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.6" />
                  <circle cx="92" cy="24" r="2.2" fill="#00f5ff" />
                  <circle cx="988" cy="20" r="2.2" fill="#00f5ff" />
                </svg>
                <div className="relative z-10 flex items-center justify-between text-[9.5px] font-sans">
                  <div className="flex items-center gap-4">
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
                  <div className="flex items-center gap-4 text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-[#00d4e6]" />
                      <span>Anand, Gujarat, India</span>
                    </span>
                    <span className="font-mono text-slate-200">
                      Udyam Reg.: <strong className="text-[#00e5ff]">UDYAM-GJ-03-0089721</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
