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

            {/* 1. ENHANCED PURE BLACK HEADER WITH BLENDED AQUATIC WAVES + NEURAL NETWORK */}
            <div className="relative z-10 bg-[#000000] px-10 py-4.5 flex items-center justify-between overflow-hidden shrink-0 border-b-[2px] border-[#00e5ff]">
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1080 116" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="certWaveBlend1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00e5ff" stopOpacity="0.3" />
                    <stop offset="40%" stopColor="#0891b2" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#00e5ff" stopOpacity="0.3" />
                  </linearGradient>
                </defs>
                {/* Blended Aquatic Waves */}
                <path d="M0,72 C240,14 440,100 680,52 C850,18 970,80 1080,44 L1080,116 L0,116 Z" fill="url(#certWaveBlend1)" />
                <path d="M0,70 C240,12 440,98 680,50 C850,16 970,78 1080,42" fill="none" stroke="#00e5ff" strokeWidth="1.4" strokeOpacity="0.65" />

                {/* Blended Neural Network Synaptic Mesh */}
                <g stroke="#22d3ee" strokeOpacity="0.48" strokeWidth="1" fill="none">
                  <line x1="430" y1="22" x2="495" y2="58" />
                  <line x1="495" y1="58" x2="565" y2="26" />
                  <line x1="495" y1="58" x2="530" y2="96" />
                  <line x1="565" y1="26" x2="635" y2="66" />
                  <line x1="530" y1="96" x2="635" y2="66" />
                  <line x1="635" y1="66" x2="710" y2="30" />
                  <line x1="635" y1="66" x2="690" y2="98" />
                  <line x1="710" y1="30" x2="775" y2="60" />
                  <polyline points="1080,46 1020,46 995,76 950,76" stroke="#00f0ff" strokeOpacity="0.45" />
                  <line x1="1040" y1="18" x2="995" y2="76" />
                </g>
                <g>
                  <circle cx="430" cy="22" r="2.4" fill="#06b6d4" />
                  <circle cx="495" cy="58" r="3.5" fill="#00f0ff" />
                  <circle cx="565" cy="26" r="2.6" fill="#22d3ee" />
                  <circle cx="530" cy="96" r="2.4" fill="#06b6d4" />
                  <circle cx="635" cy="66" r="3.8" fill="#00f0ff" />
                  <circle cx="710" cy="30" r="2.6" fill="#22d3ee" />
                  <circle cx="775" cy="60" r="2.4" fill="#06b6d4" />
                  <circle cx="995" cy="76" r="3.2" fill="#00f0ff" />
                  <circle cx="1040" cy="18" r="2.5" fill="#22d3ee" />
                </g>
              </svg>

              {/* Left: Enlarged Official 3D Cyber Eye Emblem + Brand Lockup (Aquatic IR + White InfoTech) */}
              <div className="relative z-10 flex items-center gap-5">
                <img src="/ir-logo.png" alt="IR InfoTech" className="w-[68px] h-[68px] object-contain" />
                <div className="w-[2px] h-13 bg-[#00f0ff]" />
                <div className="flex flex-col">
                  <div className="flex items-baseline font-tech">
                    <span className="text-[32px] leading-none italic font-black text-[#00f0ff] tracking-tight">IR</span>
                    <span className="text-[32px] leading-none italic font-black text-white tracking-tight ml-2">InfoTech</span>
                  </div>
                  <div className="w-full h-[2px] bg-[#00f0ff] my-1" />
                  <p className="text-[10px] font-sub uppercase font-bold text-white tracking-[0.26em]">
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

              {/* CHAMFERED STEPPED CYBER FOOTER (BLENDED WAVES + NEURONS, ZERO GLOW HALO) */}
              <div className="relative bg-transparent px-10 pt-5 pb-3 text-white overflow-hidden">
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1080 68" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="certFtrBlend" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#00e5ff" stopOpacity="0.3" />
                      <stop offset="50%" stopColor="#0891b2" stopOpacity="0.06" />
                      <stop offset="100%" stopColor="#00e5ff" stopOpacity="0.3" />
                    </linearGradient>
                  </defs>
                  {/* Stepped Chamfered Pure Black Cradle */}
                  <path d="M0,4 L88,4 L110,15 L970,15 L992,4 L1080,4 L1080,68 L0,68 Z" fill="#000000" />
                  {/* Blended Aquatic Waves */}
                  <path d="M0,42 C240,12 480,56 740,24 C900,6 1000,36 1080,18 L1080,68 L0,68 Z" fill="url(#certFtrBlend)" />
                  <path d="M0,40 C240,10 480,54 740,22 C900,4 1000,34 1080,16" fill="none" stroke="#00e5ff" strokeWidth="1.2" strokeOpacity="0.55" />
                  {/* Blended Aquatic Neurons */}
                  <g stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="1" fill="none">
                    <line x1="20" y1="22" x2="70" y2="44" />
                    <line x1="70" y1="44" x2="125" y2="24" />
                    <line x1="70" y1="44" x2="105" y2="58" />
                    <line x1="1060" y1="22" x2="1010" y2="44" />
                    <line x1="1010" y1="44" x2="955" y2="24" />
                    <line x1="1010" y1="44" x2="975" y2="58" />
                  </g>
                  <g>
                    <circle cx="20" cy="22" r="2.2" fill="#00f0ff" />
                    <circle cx="70" cy="44" r="2.8" fill="#00f0ff" />
                    <circle cx="125" cy="24" r="2" fill="#22d3ee" />
                    <circle cx="1060" cy="22" r="2.2" fill="#00f0ff" />
                    <circle cx="1010" cy="44" r="2.8" fill="#00f0ff" />
                    <circle cx="955" cy="24" r="2" fill="#22d3ee" />
                  </g>
                  {/* Crisp Double Stepped Top Border (Zero Glow) */}
                  <polyline points="0,4 88,4 110,15 970,15 992,4 1080,4" fill="none" stroke="#00e5ff" strokeWidth="2.2" />
                  <polyline points="0,8 86,8 108,19 972,19 994,8 1080,8" fill="none" stroke="#0891b2" strokeWidth="1" />
                </svg>
                <div className="relative z-10 flex items-center justify-between text-[9.5px] font-sans">
                  <div className="flex items-center gap-3.5">
                    <span className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#00f0ff]" />
                      <span>https://ir-infotech-three.vercel.app/</span>
                    </span>
                    <span className="text-[#06b6d4] font-bold select-none">|</span>
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#00f0ff]" />
                      <span>info.irinfotech@gmail.com</span>
                    </span>
                    <span className="text-[#06b6d4] font-bold select-none">|</span>
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#00f0ff]" />
                      <span>+91 84889 84951</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-3.5 text-slate-100">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-[#00f0ff]" />
                      <span>Anand, Gujarat, India</span>
                    </span>
                    <span className="text-[#06b6d4] font-bold select-none">|</span>
                    <span className="font-mono text-white">
                      Udyam Reg.: <strong className="text-[#00f0ff]">UDYAM-GJ-03-0089721</strong>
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
