export function AnatomySchematicIllustration() {
  return (
    <svg
      viewBox="0 0 420 300"
      role="img"
      aria-label="Original educational BioScope anatomical cross-section schematic"
      className="h-auto w-full rounded-2xl border border-cyan-400/20 bg-[#081326]"
    >
      <defs>
        <radialGradient id="bioscope-core" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
          <stop offset="60%" stopColor="#14b8a6" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#060d1b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bioscope-strand" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>
      </defs>

      {/* Coordinate Grid */}
      <g stroke="#22d3ee" strokeOpacity="0.08" strokeWidth="1">
        <line x1="60" y1="0" x2="60" y2="300" />
        <line x1="120" y1="0" x2="120" y2="300" />
        <line x1="180" y1="0" x2="180" y2="300" />
        <line x1="240" y1="0" x2="240" y2="300" />
        <line x1="300" y1="0" x2="300" y2="300" />
        <line x1="360" y1="0" x2="360" y2="300" />
        <line x1="0" y1="60" x2="420" y2="60" />
        <line x1="0" y1="120" x2="420" y2="120" />
        <line x1="0" y1="180" x2="420" y2="180" />
        <line x1="0" y1="240" x2="420" y2="240" />
      </g>

      <circle cx="210" cy="150" r="125" fill="url(#bioscope-core)" />

      {/* Concentric Anatomical Rings */}
      <circle
        cx="210"
        cy="150"
        r="102"
        fill="none"
        stroke="#22d3ee"
        strokeOpacity="0.28"
        strokeDasharray="6 6"
        strokeWidth="1.5"
      />
      <circle
        cx="210"
        cy="150"
        r="74"
        fill="none"
        stroke="#14b8a6"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <circle
        cx="210"
        cy="150"
        r="42"
        fill="#0b1d38"
        stroke="url(#bioscope-strand)"
        strokeWidth="2"
      />

      {/* Structural Vascular / Neural Nodes */}
      <path
        d="M112 150 C145 96, 275 96, 308 150 C275 204, 145 204, 112 150 Z"
        fill="none"
        stroke="url(#bioscope-strand)"
        strokeOpacity="0.65"
        strokeWidth="1.75"
      />
      <path
        d="M210 52 C256 96, 256 204, 210 248 C164 204, 164 96, 210 52 Z"
        fill="none"
        stroke="#22d3ee"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />

      {/* Reference Callout Markers */}
      <g fill="#22d3ee">
        <circle cx="210" cy="150" r="6" />
        <circle cx="138" cy="122" r="4" fill="#14b8a6" />
        <circle cx="282" cy="178" r="4" fill="#14b8a6" />
        <circle cx="210" cy="76" r="4" />
        <circle cx="210" cy="224" r="4" />
      </g>

      <g
        stroke="#22d3ee"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeDasharray="3 3"
      >
        <line x1="210" y1="76" x2="318" y2="52" />
        <line x1="282" y1="178" x2="338" y2="220" />
        <line x1="138" y1="122" x2="84" y2="86" />
      </g>

      <g fontFamily="monospace" fontSize="10" fill="#94a3b8">
        <text x="24" y="30" fill="#22d3ee">
          BIOSCOPE // EDUCATIONAL ANATOMY REFERENCE
        </text>
        <text x="24" y="82">
          RESPIRATORY &amp; CNS AXIS
        </text>
        <text x="322" y="54">
          DORSAL PLANE
        </text>
        <text x="304" y="234">
          AGGREGATE LAYER
        </text>
      </g>
    </svg>
  );
}

export function WorkspaceTopologyIllustration() {
  return (
    <svg
      viewBox="0 0 420 220"
      role="img"
      aria-label="BioScope role-scoped research workflow diagram"
      className="h-auto w-full rounded-2xl border border-teal-400/20 bg-[#081326]"
    >
      <g fontFamily="monospace" fontSize="10" fill="#cbd5e1">
        <rect
          x="24"
          y="36"
          width="112"
          height="56"
          rx="10"
          fill="#0c1d38"
          stroke="#22d3ee"
          strokeOpacity="0.55"
        />
        <text x="38" y="60" fill="#22d3ee">
          RESEARCHER
        </text>
        <text x="38" y="76" fill="#94a3b8">
          Owned Projects
        </text>

        <rect
          x="154"
          y="82"
          width="112"
          height="56"
          rx="10"
          fill="#0c1d38"
          stroke="#14b8a6"
          strokeOpacity="0.65"
        />
        <text x="168" y="106" fill="#2dd4bf">
          SUPABASE RLS
        </text>
        <text x="168" y="122" fill="#94a3b8">
          Policy Guard
        </text>

        <rect
          x="284"
          y="36"
          width="112"
          height="56"
          rx="10"
          fill="#0c1d38"
          stroke="#22d3ee"
          strokeOpacity="0.55"
        />
        <text x="298" y="60" fill="#22d3ee">
          ANALYST
        </text>
        <text x="298" y="76" fill="#94a3b8">
          Aggregate View
        </text>

        <rect
          x="284"
          y="132"
          width="112"
          height="56"
          rx="10"
          fill="#0c1d38"
          stroke="#38bdf8"
          strokeOpacity="0.45"
        />
        <text x="298" y="156" fill="#38bdf8">
          ADMIN AUDIT
        </text>
        <text x="298" y="172" fill="#94a3b8">
          Roles &amp; Logs
        </text>
      </g>

      <g stroke="#22d3ee" strokeOpacity="0.6" strokeWidth="1.5" fill="none">
        <path d="M136 64 L154 102" />
        <path d="M266 102 L284 64" />
        <path d="M266 118 L284 156" />
      </g>
    </svg>
  );
}
