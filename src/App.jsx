import { useEffect, useState } from 'react';

// ============================================================================
// CENTRALIZED UNIVERSITY LOGO CONFIGURATION
// Place your "Gachon University Circular Emblem.png" inside /src/assets/
// and update this single import path if needed.
// ============================================================================
import gachonEmblem from './assets/versity.png';

const UNIVERSITY_LOGO_PATH = gachonEmblem;

/**
 * Official Gachon University (가천대학교) International Graduate Admission Result Portal
 * Valid 10-Digit Application Number (수험번호): 2027110482
 * Breakdown: 2027 (Year) + 1 (Spring Semester) + 10 (Graduate School of Business) + 482 (Applicant Seq)
 */
const VALID_APPLICATION_NO = '2027110482';
const CACHE_STORAGE_KEY = 'gachon_univ_2027_1_admission_session_v1';

const STUDENT_RECORD = {
  applicationNo: '2027110482',
  applicantName: 'Ekabbor Sumon',
  degree: 'Master of Business Administration',
  degreeKr: '경영학석사 (MBA)',
  programme: 'Global Business (MBA)',
  programmeKr: '글로벌경영학과 (Global Business Track)',
  admissionStatus: 'ADMITTED',
  admissionStatusKr: '최종합격 (Final Admission)',
  semester: 'Spring 2027',
  semesterKr: '2027학년도 전기 (1학기)',
  university: 'Gachon University',
  universityKr: '가천대학교 경영대학원',
  campus: 'Global Campus (글로벌캠퍼스 - 성남)',
  admissionTrack: 'International Graduate Admissions (외국인 특별전형)',
  issueDate: '2026. 12. 08 (KST)',
  verificationHash: 'GCU-2027-GSB-8849-KR'
};

// Reusable Logo Component referencing the centralized UNIVERSITY_LOGO_PATH
const GachonLogo = ({ className = 'w-14 h-14', size = 56 }) => (
  <img
    src={UNIVERSITY_LOGO_PATH}
    alt="Gachon University Official Emblem (가천대학교)"
    width={size}
    height={size}
    className={`object-contain rounded-full select-none transition-transform duration-300 ${className}`}
    draggable={false}
  />
);

export default function GachonAdmissionPortal() {
  const [rollInput, setRollInput] = useState('');
  const [admittedStudent, setAdmittedStudent] = useState(null);
  const [errorState, setErrorState] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [lang, setLang] = useState('EN'); // 'EN' | 'KO'

  // Set page title and apply the centralized logo image to the browser tab favicon
  useEffect(() => {
    document.title = '가천대학교 Gachon University | 합격자 조회 시스템';
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = UNIVERSITY_LOGO_PATH;
  }, []);

  // Sync URL technically using History API without full page reload
  const updatePortalUrl = (status, roll = '') => {
    try {
      const url = new URL(window.location.href);
      if (status === 'verified' && roll) {
        url.searchParams.set('sys', 'oia_grad_2027');
        url.searchParams.set('semester', '2027-1');
        url.searchParams.set('dept', 'GSB_MBA');
        url.searchParams.set('appNo', roll);
        url.hash = '/admission/result/verified';
      } else if (status === 'error') {
        url.searchParams.set('sys', 'oia_grad_2027');
        url.searchParams.set('status', 'ERR_UNVERIFIED');
        url.searchParams.delete('appNo');
        url.hash = '/admission/result/query-error';
      } else {
        url.searchParams.set('sys', 'oia_grad_2027');
        url.searchParams.delete('semester');
        url.searchParams.delete('dept');
        url.searchParams.delete('appNo');
        url.searchParams.delete('status');
        url.hash = '/admission/portal/lookup';
      }
      window.history.pushState({ portalView: status, appNo: roll }, '', url.toString());
    } catch {
      window.location.hash = status === 'verified' ? `/admission/result/${roll}` : '/admission/lookup';
    }
  };

  // Restore session from cache memory or URL query parameters on initial mount & browser back/forward
  useEffect(() => {
    const restoreSession = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const urlAppNo = params.get('appNo');
        const cachedRaw = localStorage.getItem(CACHE_STORAGE_KEY);
        const cachedData = cachedRaw ? JSON.parse(cachedRaw) : null;

        if (
          urlAppNo === VALID_APPLICATION_NO ||
          (cachedData && cachedData.applicationNo === VALID_APPLICATION_NO)
        ) {
          setAdmittedStudent(STUDENT_RECORD);
          setRollInput(VALID_APPLICATION_NO);
          setErrorState(null);
          if (!urlAppNo) {
            updatePortalUrl('verified', VALID_APPLICATION_NO);
          }
          return;
        }
      } catch (e) {
        console.warn('Cache restoration warning:', e);
      }
      updatePortalUrl('lookup');
    };

    restoreSession();

    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const urlAppNo = params.get('appNo');
      if (urlAppNo === VALID_APPLICATION_NO) {
        setAdmittedStudent(STUDENT_RECORD);
        setErrorState(null);
      } else {
        setAdmittedStudent(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleInputChange = (e) => {
    const numericOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
    setRollInput(numericOnly);
    if (errorState) setErrorState(null);
  };

  const handleVerifyRoll = (e) => {
    e.preventDefault();
    if (isVerifying) return;
    setIsVerifying(true);
    setErrorState(null);

    setTimeout(() => {
      setIsVerifying(false);

      if (rollInput === VALID_APPLICATION_NO) {
        setAdmittedStudent(STUDENT_RECORD);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        try {
          localStorage.setItem(
            CACHE_STORAGE_KEY,
            JSON.stringify({
              applicationNo: VALID_APPLICATION_NO,
              verifiedAt: new Date().toISOString(),
              sessionToken: 'GCU_OIA_2027_SPRING_TOKEN'
            })
          );
        } catch (err) {
          console.warn('Unable to write session cache:', err);
        }
        updatePortalUrl('verified', VALID_APPLICATION_NO);
      } else {
        setAdmittedStudent(null);
        updatePortalUrl('error');
        setErrorState({
          code: rollInput.length !== 10 ? 'ERR_INVALID_FORMAT_400' : 'ERR_RECORD_NOT_FOUND_404',
          submittedRoll: rollInput || 'NULL',
          timestamp: new Date().toISOString(),
          traceId: `GCU-DB-${Math.floor(100000 + Math.random() * 900000)}`,
          messageEn:
            rollInput.length !== 10
              ? 'Invalid Application Number length. Gachon University requires an exact 10-digit numeric Application ID (YYYY-S-DD-NNN).'
              : 'No matching admission record found in the 2027 Spring Graduate School of Business database for the entered Application Number.',
          messageKr:
            rollInput.length !== 10
              ? '수험번호 형식이 올바르지 않습니다. 10자리 숫자 수험번호를 정확히 입력해 주십시오.'
              : '입력하신 수험번호와 일치하는 2027학년도 전기 경영대학원 합격자 정보가 조회되지 않습니다.'
        });
      }
    }, 420);
  };

  const handleLogoutReset = () => {
    try {
      localStorage.removeItem(CACHE_STORAGE_KEY);
    } catch (err) {
      console.warn('Cache clear warning:', err);
    }
    setAdmittedStudent(null);
    setRollInput('');
    setErrorState(null);
    updatePortalUrl('lookup');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#F2F4F8] text-slate-800 flex flex-col font-sans antialiased selection:bg-[#00468C] selection:text-white overflow-x-hidden">
      {/* Smooth Custom Keyframe Animations */}
      <style>{`
        @keyframes portalFadeSlide {
          0% {
            opacity: 0;
            transform: translateY(10px) scale(0.99);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .animate-portal-enter {
          animation: portalFadeSlide 0.38s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* Top Institutional Utility Bar */}
      <div className="bg-[#002855] text-slate-200 text-xs border-b border-[#00468C] print:hidden">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2 min-w-0">
            <div className="bg-white rounded-full p-0.5 shrink-0">
              <GachonLogo className="w-4 h-4" size={16} />
            </div>
            <span className="font-semibold tracking-wide text-white shrink-0">
              가천대학교 입학처
            </span>
            <span className="text-slate-400 hidden sm:inline">|</span>
            <span className="text-slate-300 truncate hidden sm:inline">
              Office of International Affairs &amp; Graduate Admissions
            </span>
          </div>

          <div className="flex items-center space-x-2.5 sm:space-x-3 shrink-0">
            <span className="hidden md:inline text-slate-400 font-mono text-[11px]">
              SYS: GCU-ADM-2027.1
            </span>
            <button
              type="button"
              onClick={() => setLang(lang === 'EN' ? 'KO' : 'EN')}
              className="px-2.5 py-1 rounded bg-[#00468C] hover:bg-[#005bb5] active:scale-95 text-white text-[11px] sm:text-xs font-medium border border-blue-400/30 transition-all duration-200 cursor-pointer touch-manipulation"
            >
              {lang === 'EN' ? '한국어 (KO)' : 'ENGLISH (EN)'}
            </button>
          </div>
        </div>
      </div>

      {/* Main University Portal Header */}
      <header className="bg-white border-b border-slate-200 shadow-xs transition-all duration-300 print:border-none print:shadow-none">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-3.5">
            <GachonLogo className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" size={56} />
            <div>
              <div className="flex flex-wrap items-baseline justify-center sm:justify-start gap-x-2">
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#00468C]">
                  가천대학교
                </h1>
                <span className="text-xs sm:text-sm font-bold tracking-wider text-slate-700">
                  GACHON UNIVERSITY
                </span>
              </div>
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 mt-0.5 leading-snug">
                경영대학원 · Graduate School of Business{' '}
                <span className="hidden xs:inline">|</span>{' '}
                <span className="block xs:inline">합격자 조회 시스템 (Admission Result System)</span>
              </p>
            </div>
          </div>

          {/* Active Session Indicator */}
          <div className="flex items-center space-x-2 text-xs print:hidden">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium transition-colors duration-300">
              <span
                className={`w-2 h-2 rounded-full mr-1.5 transition-colors duration-300 ${
                  admittedStudent ? 'bg-emerald-500 animate-pulse' : 'bg-blue-600'
                }`}
              />
              {admittedStudent ? 'Session Cached (세션 유지중)' : '2027 Spring Intake'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-6 sm:py-10 flex flex-col justify-center">
        {!admittedStudent ? (
          /* ================= LOGIN / APPLICATION NUMBER LOOKUP VIEW ================= */
          <div key="lookup-view" className="w-full max-w-xl mx-auto animate-portal-enter">
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden transition-shadow duration-300 hover:shadow-md">
              {/* Banner Top Accent */}
              <div className="h-1.5 bg-gradient-to-r from-[#00468C] via-[#00AEEF] to-[#8CC63F]" />

              <div className="p-5 sm:p-8">
                <div className="text-center mb-6">
                  <div className="flex justify-center mb-3">
                    <GachonLogo className="w-20 h-20 sm:w-24 sm:h-24" size={96} />
                  </div>
                  <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-[#00468C] text-[11px] sm:text-xs font-bold tracking-wide mb-2 border border-blue-100">
                    2027학년도 전기 외국인 특별전형 · SPRING 2027
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                    {lang === 'EN' ? 'Admission Result Inquiry' : '합격자 조회'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-md mx-auto leading-relaxed">
                    {lang === 'EN'
                      ? 'Graduate School of Business (경영대학원) — Enter your 10-digit Application Number.'
                      : '가천대학교 경영대학원 신입학 10자리 수험번호를 입력하여 합격 여부를 확인하십시오.'}
                  </p>
                </div>

                <form onSubmit={handleVerifyRoll} className="space-y-4 sm:space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="applicationNo"
                        className="block text-xs sm:text-sm font-semibold text-slate-700"
                      >
                        Application Number <span className="text-[#00468C] font-bold">(수험번호)</span>
                      </label>
                      <span className="text-[11px] sm:text-xs font-mono text-slate-400">
                        {rollInput.length} / 10 digits
                      </span>
                    </div>

                    <div className="relative">
                      <input
                        id="applicationNo"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        autoComplete="off"
                        value={rollInput}
                        onChange={handleInputChange}
                        placeholder="e.g. 2027124444"
                        className="w-full px-3.5 sm:px-4 py-3 sm:py-3.5 pr-16 text-base sm:text-lg font-mono tracking-[0.12em] sm:tracking-[0.18em] text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00468C] focus:border-[#00468C] focus:bg-white transition-all duration-200"
                      />
                      {rollInput.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setRollInput('');
                            setErrorState(null);
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400 hover:text-slate-700 active:scale-95 px-2 py-1 rounded transition cursor-pointer touch-manipulation"
                        >
                          CLEAR
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-1">
                      <span>Format: [Year 4][Term 1][Dept 2][Seq 3] (10 Digits)</span>
                      <span className="font-mono text-slate-400">수험표 기재 10자리</span>
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="w-full py-3.5 px-4 bg-[#00468C] hover:bg-[#003266] active:scale-[0.99] disabled:bg-slate-400 text-white text-sm sm:text-base font-semibold rounded-lg shadow-xs transition-all duration-200 flex items-center justify-center space-x-2 cursor-pointer touch-manipulation"
                  >
                    {isVerifying ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                            fill="none"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                          />
                        </svg>
                        <span>Verifying Academic Registry...</span>
                      </>
                    ) : (
                      <span>Check Admission Result (합격자 조회)</span>
                    )}
                  </button>
                </form>

                {/* Technical Diagnostic Error Panel for Invalid / Unmatched Rolls */}
                {errorState && (
                  <div className="mt-5 sm:mt-6 rounded-lg border border-red-200 bg-slate-900 text-slate-100 p-3.5 sm:p-4 shadow-inner animate-portal-enter">
                    <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-700 pb-2 mb-2.5">
                      <div className="flex items-center space-x-2">
                        <span className="inline-block w-2 h-2 rounded-full bg-red-500 shrink-0" />
                        <span className="text-[11px] sm:text-xs font-mono font-bold text-red-400 uppercase tracking-wider">
                          {errorState.code}
                        </span>
                      </div>
                      <span className="text-[10px] sm:text-[11px] font-mono text-slate-400">
                        {errorState.traceId}
                      </span>
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed mb-1.5">
                      {errorState.messageEn}
                    </p>
                    <p className="text-xs text-amber-300/90 leading-relaxed mb-3">
                      {errorState.messageKr}
                    </p>

                    <div className="bg-slate-950/80 rounded p-2.5 font-mono text-[10px] sm:text-[11px] text-slate-400 space-y-1.5 border border-slate-800 overflow-x-auto">
                      <div className="flex flex-col xs:flex-row xs:justify-between gap-0.5">
                        <span className="text-slate-500">QUERY_ENDPOINT:</span>
                        <span className="text-slate-300 break-all">
                          /api/v2/gsb/2027-1/admission-verify
                        </span>
                      </div>
                      <div className="flex flex-col xs:flex-row xs:justify-between gap-0.5">
                        <span className="text-slate-500">INPUT_PAYLOAD:</span>
                        <span className="text-red-300">
                          "{errorState.submittedRoll}" (len=
                          {errorState.submittedRoll === 'NULL' ? 0 : errorState.submittedRoll.length})
                        </span>
                      </div>
                      <div className="flex flex-col xs:flex-row xs:justify-between gap-0.5">
                        <span className="text-slate-500">TIMESTAMP_UTC:</span>
                        <span className="break-all">{errorState.timestamp}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Official Notice Box */}
                <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
                  <p className="font-semibold text-slate-700">
                    ※ 유의사항 (Applicant Guidelines)
                  </p>
                  <ul className="list-disc pl-4 space-y-1 leading-relaxed">
                    <li>
                      Enter the exact 10-digit Application Number issued on your examination slip (수험표).
                    </li>
                    <li>
                      Admissions Inquiries: Graduate School of Business Admin Office (+82-31-750-5026 / gmba@gachon.ac.kr).
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ================= OFFICIAL ADMISSION RESULT CERTIFICATE VIEW ================= */
          <div key="certificate-view" className="w-full space-y-3.5 sm:space-y-4 animate-portal-enter">
            {/* Action Toolbar (Hidden when printing) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 bg-white px-3.5 sm:px-4 py-3 rounded-xl border border-slate-200 shadow-2xs print:hidden">
              <div className="flex items-center justify-between sm:justify-start space-x-2 text-xs text-slate-600">
                <span className="font-mono bg-slate-100 px-2.5 py-1 rounded text-slate-700 border border-slate-200">
                  ID: {admittedStudent.applicationNo}
                </span>
                <span className="hidden sm:inline text-slate-400">|</span>
                <span className="text-emerald-700 font-medium">
                  ✓ Verified &amp; Cached
                </span>
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:space-x-2.5">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3.5 py-2 sm:py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 border border-slate-300 transition-all duration-200 cursor-pointer touch-manipulation text-center"
                >
                  Print Notice (인쇄)
                </button>
                <button
                  type="button"
                  onClick={handleLogoutReset}
                  className="px-3.5 py-2 sm:py-1.5 text-xs font-semibold rounded-lg bg-[#00468C] hover:bg-[#003266] active:scale-[0.98] text-white transition-all duration-200 cursor-pointer touch-manipulation text-center"
                >
                  Log Out / Reset (로그아웃)
                </button>
              </div>
            </div>

            {/* Official Admission Document Card */}
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-md border border-slate-200 overflow-hidden relative print:shadow-none print:border-slate-400">
              {/* Top Official Header Band */}
              <div className="h-2 bg-gradient-to-r from-[#00468C] via-[#00AEEF] to-[#8CC63F]" />

              <div className="p-5 sm:p-8 md:p-10 relative">
                {/* Subtle Institutional Circular Emblem Watermark */}
                <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.06] overflow-hidden">
                  <GachonLogo className="w-64 h-64 sm:w-[360px] sm:h-[360px]" size={360} />
                </div>

                {/* University Emblem & Title Header */}
                <div className="text-center border-b border-slate-200 pb-6 sm:pb-7 relative z-10">
                  <div className="flex justify-center mb-3">
                    <GachonLogo className="w-20 h-20 sm:w-28 sm:h-28" size={112} />
                  </div>
                  <p className="text-sm sm:text-base font-bold text-[#00468C] tracking-wide">
                    가천대학교
                  </p>
                  <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-0.5">
                    GACHON UNIVERSITY
                  </h2>
                  <p className="text-[11px] sm:text-sm font-semibold tracking-widest text-slate-500 uppercase mt-1">
                    GRADUATE SCHOOL OF BUSINESS · 경영대학원
                  </p>

                  {/* Result Title & Status Pill */}
                  <div className="mt-5 sm:mt-6">
                    <h3 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-wide">
                      ADMISSION RESULT
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                      Spring Semester 2027 <span className="text-slate-400 mx-1">|</span> 2027학년도 전기
                    </p>

                    <div className="mt-4 inline-flex flex-col items-center">
                      <span className="px-6 sm:px-7 py-1.5 sm:py-2 rounded-full bg-emerald-100/90 text-emerald-800 border border-emerald-300 text-sm sm:text-lg font-extrabold tracking-wider shadow-2xs">
                        {admittedStudent.admissionStatus}
                      </span>
                      <span className="text-xs font-bold text-emerald-700 mt-1.5">
                        {admittedStudent.admissionStatusKr}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Applicant Details Structured Table */}
                <div className="mt-6 sm:mt-7 relative z-10">
                  <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-1 pb-3 border-b-2 border-[#00468C]">
                    <h4 className="text-xs sm:text-base font-bold text-[#00468C] uppercase tracking-wider">
                      Applicant Information{' '}
                      <span className="font-medium text-slate-500 text-[11px] sm:text-xs ml-1">
                        (지원자 인적 및 합격 사항)
                      </span>
                    </h4>
                    <span className="text-[11px] sm:text-xs font-mono text-slate-500">
                      Doc No: {admittedStudent.verificationHash}
                    </span>
                  </div>

                  <dl className="divide-y divide-slate-200 border-b border-slate-200 text-sm sm:text-base">
                    <div className="py-3 sm:py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <dt className="text-xs sm:text-sm font-semibold text-slate-500">
                        Application No. <span className="text-[11px] sm:text-xs font-normal">(수험번호)</span>
                      </dt>
                      <dd className="sm:col-span-2 font-mono font-bold text-slate-900 tracking-wider">
                        {admittedStudent.applicationNo}
                      </dd>
                    </div>

                    <div className="py-3 sm:py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <dt className="text-xs sm:text-sm font-semibold text-slate-500">
                        Applicant Name <span className="text-[11px] sm:text-xs font-normal">(성명)</span>
                      </dt>
                      <dd className="sm:col-span-2 font-bold text-slate-900 uppercase">
                        {admittedStudent.applicantName}
                      </dd>
                    </div>

                    <div className="py-3 sm:py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <dt className="text-xs sm:text-sm font-semibold text-slate-500">
                        Degree <span className="text-[11px] sm:text-xs font-normal">(학위과정)</span>
                      </dt>
                      <dd className="sm:col-span-2 font-medium text-slate-900">
                        {admittedStudent.degree}
                        <span className="block text-xs text-slate-500 mt-0.5">
                          {admittedStudent.degreeKr}
                        </span>
                      </dd>
                    </div>

                    <div className="py-3 sm:py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <dt className="text-xs sm:text-sm font-semibold text-slate-500">
                        Programme <span className="text-[11px] sm:text-xs font-normal">(전공)</span>
                      </dt>
                      <dd className="sm:col-span-2 font-medium text-slate-900">
                        {admittedStudent.programme}
                        <span className="block text-xs text-slate-500 mt-0.5">
                          {admittedStudent.programmeKr}
                        </span>
                      </dd>
                    </div>

                    <div className="py-3 sm:py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <dt className="text-xs sm:text-sm font-semibold text-slate-500">
                        Admission Status <span className="text-[11px] sm:text-xs font-normal">(합격구분)</span>
                      </dt>
                      <dd className="sm:col-span-2 font-extrabold text-emerald-700">
                        {admittedStudent.admissionStatus} ({admittedStudent.admissionStatusKr})
                      </dd>
                    </div>

                    <div className="py-3 sm:py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <dt className="text-xs sm:text-sm font-semibold text-slate-500">
                        Semester <span className="text-[11px] sm:text-xs font-normal">(입학학기)</span>
                      </dt>
                      <dd className="sm:col-span-2 font-medium text-slate-900">
                        {admittedStudent.semester}{' '}
                        <span className="text-xs text-slate-500">({admittedStudent.semesterKr})</span>
                      </dd>
                    </div>

                    <div className="py-3 sm:py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                      <dt className="text-xs sm:text-sm font-semibold text-slate-500">
                        University <span className="text-[11px] sm:text-xs font-normal">(대학기관)</span>
                      </dt>
                      <dd className="sm:col-span-2 font-medium text-slate-900">
                        {admittedStudent.university} — {admittedStudent.campus}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Official Enrollment Instructions & Seal */}
                <div className="mt-6 sm:mt-7 bg-slate-50 rounded-lg p-4 sm:p-5 border border-slate-200/80 relative z-10">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-[#00468C] mb-2">
                    Official Notice for Admitted Students · 합격자 등록 안내
                  </h5>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Congratulations on your admission to the Graduate School of Business at Gachon University for the Spring 2027 semester. Tuition invoice download, Certificate of Admission (표준입학허가서) issuance for D-2 Student Visa application, and course registration schedules are administered through the Office of International Affairs &amp; Graduate School of Business.
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed mt-2">
                    위 사람은 2027학년도 전기 가천대학교 경영대학원 외국인 특별전형에 최종 합격하였음을 확인합니다. 등록금 납부 및 표준입학허가서(D-2 비자) 발급 일정은 본교 입학처 및 경영대학원 행정실 공지사항을 확인하시기 바랍니다.
                  </p>
                </div>

                {/* Official President / Dean Sign-off */}
                <div className="mt-7 sm:mt-8 pt-4 flex flex-col sm:flex-row items-center justify-between gap-5 relative z-10">
                  <div className="text-xs text-slate-500 text-center sm:text-left">
                    <p>Date of Issue: {admittedStudent.issueDate}</p>
                    <p className="font-mono text-[11px] text-slate-400 mt-0.5 break-all">
                      Verification URL: gachon.ac.kr/gsb/verify/{admittedStudent.applicationNo}
                    </p>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-slate-900 tracking-wide">
                        가천대학교 경영대학원장
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        Dean, Graduate School of Business, Gachon University
                      </p>
                    </div>
                    {/* Official Korean Red Seal Stamp (직인) */}
                    <div className="w-12 h-12 shrink-0 rounded border-2 border-red-600/80 flex items-center justify-center text-red-600/85 font-serif font-bold text-[10px] leading-tight text-center p-0.5 select-none rotate-[-2deg]">
                      가천대학
                      <br />
                      경영원인
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Official Gachon University Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto print:hidden">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-6 text-xs text-slate-500 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3 sm:space-x-3.5">
            <GachonLogo className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 mt-0.5 sm:mt-0" size={48} />
            <div className="space-y-1 leading-relaxed">
              <p className="font-bold text-slate-700">
                가천대학교 글로벌캠퍼스 (Gachon University Global Campus)
              </p>
              <p>
                (13120) 1342 Seongnam-daero, Sujeong-gu, Seongnam-si, Gyeonggi-do, Republic of Korea (경기도 성남시 수정구 성남대로 1342)
              </p>
              <p>
                Graduate School of Business (Gachon Hall Room 801): TEL +82-31-750-5026, 8648 | Office of International Affairs: +82-31-750-5692
              </p>
            </div>
          </div>
          <div className="text-slate-400 md:text-right shrink-0 pl-13 md:pl-0">
            <p>COPYRIGHT © GACHON UNIVERSITY.</p>
            <p>ALL RIGHTS RESERVED.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}