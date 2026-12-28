export function BusArt({
  brand,
  animateWheels = false,
}: {
  brand: string;
  animateWheels?: boolean;
}) {
  return (
    <svg
      className="w-full max-w-[580px] overflow-visible"
      viewBox="0 0 590 205"
      role="img"
      aria-label="Ilustrasi bus koperasi dengan livery hijau dan kuning"
    >
      <defs>
        <linearGradient id="body" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#fff6d8" />
          <stop offset="1" stopColor="#d9d6b6" />
        </linearGradient>
        <linearGradient id="glass" x2=".2" y2="1">
          <stop stopColor="#275458" />
          <stop offset="1" stopColor="#092f34" />
        </linearGradient>
        <pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".7" fill="#b0ccc3" opacity=".35" />
        </pattern>
        <clipPath id="shell">
          <path d="M30 146 29 57Q30 32 55 26L111 20H470q46 2 67 21 21 24 33 79l-1 32q-2 18-20 18H48q-17 0-18-24Z" />
        </clipPath>
      </defs>
      <path
        d="M7 176h572M20 183h103m365 0h70M34 10h481"
        stroke="#78a09a"
        strokeOpacity=".35"
        strokeDasharray="4 6"
      />
      <ellipse cx="300" cy="174" rx="272" ry="10" fill="#02292d" />
      <path
        d="M30 146 29 57Q30 32 55 26L111 20H470q46 2 67 21 21 24 33 79l-1 32q-2 18-20 18H48q-17 0-18-24Z"
        fill="url(#body)"
        stroke="#c8cbb0"
        strokeWidth="2"
      />
      <g clipPath="url(#shell)">
        <path
          d="M28 39q22-8 78-9h370q45 1 61 21l21 58-65-4-23-14H44l-17-5Z"
          fill="url(#glass)"
        />
        <path d="M35 45h435q42 0 60 12" stroke="#79a19a" strokeOpacity=".5" fill="none" />
        <path d="M48 70h432m-431 7h408" stroke="#82a9a1" opacity=".17" />
        {[50, 115, 181, 247, 313, 379, 445].map((x, i) => (
          <g key={x}>
            <path
              d={`M${x} 32h20l-18 57h-20Z`}
              fill="#9cbab1"
              opacity={i % 2 ? 0.12 : 0.18}
            />
            <path d={`M${x + 52} 32v58`} stroke="#082f34" strokeWidth="4" />
          </g>
        ))}
        <path d="M481 37q27 1 47 15l18 48-51-5Z" fill="#0a3138" stroke="#7e9e91" />
        <path d="m505 46 14 4 15 41-14-3Z" fill="#72948b" opacity=".35" />
        <path
          d="M18 123c137 20 217 16 319-12 86-24 139-28 239-14v21c-122-18-179-6-239 20-101 43-215 34-319 19Z"
          fill="#00685a"
        />
        <path
          d="M19 132c150 12 219 11 319-17 102-29 171-29 239-17v8c-88-15-165 2-238 27-91 31-222 33-320 15Z"
          fill="#ffbe45"
        />
        <path
          d="M19 159c150 16 240 3 336-30 92-31 154-25 220-13v54H19Z"
          fill="#063f42"
          opacity=".9"
        />
        <path d="M42 164h511M56 112h99m-88 5h69" stroke="#9bb2a3" opacity=".6" />
        <path d="M192 94h205v32H192Z" fill="url(#dots)" />
        <text
          x="211"
          y="121"
          fill="#093a3c"
          fontFamily="Barlow Condensed, sans-serif"
          fontSize="30"
          fontStyle="italic"
          fontWeight="700"
          letterSpacing="3"
        >
          {brand.slice(0, 14)}
        </text>
        <path
          d="M477 90v73m46-57v53m-290-12v23m70-39v39m71-55v55M47 101v57"
          stroke="#345e57"
          opacity=".6"
          fill="none"
        />
        <path d="M483 99h33v35h-33z" fill="#134c4b" opacity=".85" />
        <path d="M490 103v26m22-24v23" stroke="#9bb2a3" opacity=".5" />
        <path d="m547 132 22-5v12l-20 3Z" fill="#fff1bb" />
        <path d="M31 132h9v14h-9" fill="#d05a3d" />
      </g>
      <path d="M530 54h21l8 8v16" fill="none" stroke="#c7c8a8" strokeWidth="4" />
      <rect x="552" y="66" width="11" height="19" rx="3" fill="#193e3e" stroke="#a1a98e" />
      {[122, 460].map((x) => (
        <g key={x}>
          <circle cx={x} cy="163" r="27" fill="#092e31" stroke="#81958a" strokeWidth="2" />
          <circle cx={x} cy="163" r="15" fill="#9faea0" stroke="#435c55" strokeWidth="3" />
          <g
            style={{ transformOrigin: `${x}px 163px` }}
            className={
              animateWheels
                ? '[animation:wheel-spin_4.5s_ease-in-out_infinite]'
                : ''
            }
          >
            <path
              d={`M${x - 11} 163h22M${x} 152v22M${x - 8} 155l16 16M${x + 8} 155l-16 16`}
              stroke="#334c46"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx={x} cy="151" r="1.6" fill="#092e31" />
            <circle cx={x} cy="175" r="1.6" fill="#092e31" />
          </g>
          <circle cx={x} cy="163" r="7.5" fill="#526c63" />
          <circle cx={x} cy="163" r="3" fill="#c8cec0" />
        </g>
      ))}
      <path d="M24 194h54m434 0h53" stroke="#ffbe45" strokeOpacity=".55" />
    </svg>
  );
}
