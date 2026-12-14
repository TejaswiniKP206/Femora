/**
 * Femora mood illustration set.
 *
 * Ten hand-built flat-vector faces in one consistent style: a soft pastel head
 * shape, a single delicate outline, simple rounded facial features and one small
 * contextual accent. Drawn as inline SVG (no emoji, no icon font, no raster
 * assets) so they stay crisp at 12px in the calendar and 40px in a picker.
 *
 * All illustrations share the same 48x48 canvas and optical centre so they can
 * be used interchangeably in any container.
 */

const STROKE = '#5C4A4A';

const PALETTE = {
  happy: { face: '#FBE3D3', accent: '#F3C4B0' },
  energetic: { face: '#FCDFE6', accent: '#E9A9BC' },
  calm: { face: '#E4EFE3', accent: '#B9D2B7' },
  neutral: { face: '#EFEAF7', accent: '#CFC3E4' },
  anxious: { face: '#EBE3F4', accent: '#BFAED6' },
  irritable: { face: '#FBE1E5', accent: '#DDA3B0' },
  sad: { face: '#E8E4F3', accent: '#B9B0D2' },
  stressed: { face: '#F6E2E0', accent: '#D9A9A2' },
  tired: { face: '#F3E8DF', accent: '#CDB6A4' },
  'low-mood': { face: '#EDEEE7', accent: '#BCC5B8' },
};

/* Shared, subtle cheek blush. */
function Cheeks({ color }) {
  return (
    <>
      <ellipse cx="15.5" cy="29" rx="3.4" ry="2.2" fill={color} opacity="0.55" />
      <ellipse cx="32.5" cy="29" rx="3.4" ry="2.2" fill={color} opacity="0.55" />
    </>
  );
}

const features = {
  happy: ({ accent }) => (
    <>
      <path d="M15.5 22.5q2.6-3 5.2 0" stroke={STROKE} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M27.3 22.5q2.6-3 5.2 0" stroke={STROKE} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M18 28.4q6 5.2 12 0" stroke={STROKE} strokeWidth="1.9" fill="none" strokeLinecap="round" />
      <path d="M34.5 12.5l1.3 2.7 2.7 1.3-2.7 1.3-1.3 2.7-1.3-2.7-2.7-1.3 2.7-1.3z" fill={accent} />
    </>
  ),
  energetic: ({ accent }) => (
    <>
      <path d="M17 19.5l3.4 2.6-3.4 2.6" stroke={STROKE} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M31 19.5l-3.4 2.6 3.4 2.6" stroke={STROKE} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18.5 29q5.5 5 11 0" stroke={STROKE} strokeWidth="1.9" fill="none" strokeLinecap="round" />
      <path d="M12.5 11.5l1.7 3.2 3.2 1.3-3.2 1.4-1.7 3.2-1.7-3.2-3.2-1.4 3.2-1.3z" fill={accent} opacity="0.9" />
    </>
  ),
  calm: ({ accent }) => (
    <>
      <path d="M15.5 22q2.6 2.6 5.2 0" stroke={STROKE} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M27.3 22q2.6 2.6 5.2 0" stroke={STROKE} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M19.5 29.5q4.5 3.2 9 0" stroke={STROKE} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M33 12.5q3.6-2.6 6 .4-2.8 3.2-6-.4z" fill={accent} />
    </>
  ),
  neutral: ({ accent }) => (
    <>
      <circle cx="18.3" cy="22.4" r="1.7" fill={STROKE} />
      <circle cx="29.7" cy="22.4" r="1.7" fill={STROKE} />
      <path d="M19.5 30h9" stroke={STROKE} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="36" cy="13.5" r="2.4" fill={accent} opacity="0.8" />
    </>
  ),
  anxious: ({ accent }) => (
    <>
      <path d="M15.4 19.2q2.8-1.6 5.4 0" stroke={STROKE} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M27.2 19.2q2.8-1.6 5.4 0" stroke={STROKE} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="18.3" cy="23.8" r="1.6" fill={STROKE} />
      <circle cx="29.7" cy="23.8" r="1.6" fill={STROKE} />
      <path d="M19 30.5q2.4-2.2 4.8 0t4.8 0" stroke={STROKE} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M34.6 11.4l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill={accent} />
    </>
  ),
  irritable: ({ accent }) => (
    <>
      <path d="M15.2 18.4l5.6 2.1" stroke={STROKE} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M32.8 18.4l-5.6 2.1" stroke={STROKE} strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="18.6" cy="24" r="1.6" fill={STROKE} />
      <circle cx="29.4" cy="24" r="1.6" fill={STROKE} />
      <path d="M19.4 31.2q4.6-2.2 9.2 0" stroke={STROKE} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M35.6 12.2v3.2M35.6 18.6v.6" stroke={accent} strokeWidth="2.1" strokeLinecap="round" />
    </>
  ),
  sad: ({ accent }) => (
    <>
      <path d="M15 20.4q2.8-1.2 5.4.6" stroke={STROKE} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M27.6 21q2.6-1.8 5.4-.6" stroke={STROKE} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="18.3" cy="23.6" r="1.6" fill={STROKE} />
      <circle cx="29.7" cy="23.6" r="1.6" fill={STROKE} />
      <path d="M19.8 32.2q4.2-3.4 8.4 0" stroke={STROKE} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M33 25.6c1.8 2.2 2.4 3.4 1.2 4.4-1.1.9-2.6-.3-1.2-4.4z" fill={accent} />
    </>
  ),
  stressed: ({ accent }) => (
    <>
      <path d="M15.4 18.6l5.4 1.4" stroke={STROKE} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M32.6 18.6l-5.4 1.4" stroke={STROKE} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M16.2 24q2.2-2 4.4 0" stroke={STROKE} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M27.4 24q2.2-2 4.4 0" stroke={STROKE} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M19 30.6h3l1.6-1.8 1.6 2.4 1.4-2 1.6 1.4h2.2" stroke={STROKE} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36.4 11.6l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" fill={accent} />
    </>
  ),
  tired: ({ accent }) => (
    <>
      <path d="M15.6 22.6q2.7 2 5.2 0" stroke={STROKE} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M27.2 22.6q2.7 2 5.2 0" stroke={STROKE} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M20.4 30.6q3.6 2 7.2 0" stroke={STROKE} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M33.6 12.4h4.2l-4.2 4.6h4.2" stroke={accent} strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'low-mood': ({ accent }) => (
    <>
      <path d="M15.4 21.6q2.8 1.4 5.4 0" stroke={STROKE} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M27.2 21.6q2.6 1.4 5.4 0" stroke={STROKE} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="18.3" cy="24.6" r="1.5" fill={STROKE} />
      <circle cx="29.7" cy="24.6" r="1.5" fill={STROKE} />
      <path d="M19.8 31.6h8.4" stroke={STROKE} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M13.4 13.2q3-2.4 6 0 2.4-1.8 4.6.2-3.4 2.6-4.6 3.4-1.6-.8-6-3.6z" fill={accent} opacity="0.85" />
    </>
  ),
};

/**
 * Inline SVG mood illustration.
 * @param {string} mood one of the ten mood keys
 * @param {number} size rendered pixel size (square)
 * @param {boolean} decorate draw the pastel head fill (false = just features)
 */
export default function MoodIllustration({ mood = 'neutral', size = 28, decorate = true, className = '', title }) {
  const palette = PALETTE[mood] || PALETTE.neutral;
  const Features = features[mood] || features.neutral;
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {decorate && (
        <>
          <circle cx="24" cy="25" r="18" fill={palette.face} stroke={STROKE} strokeOpacity="0.22" strokeWidth="1.2" />
          <Cheeks color={palette.accent} />
        </>
      )}
      <Features accent={palette.accent} />
    </svg>
  );
}

/** Tiny variant used in the calendar grid and dense lists. */
export function MoodGlyph({ mood, size = 13, title }) {
  return <MoodIllustration mood={mood} size={size} title={title} />;
}

export { PALETTE as MOOD_ILLUSTRATION_PALETTE };
