// Gece görünümünde site girişi. Dekoratif çizim, canlı durum verisi içermez.
export default function Entrance() {
  return (
    <svg className="entrance" viewBox="0 0 600 250" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="glass" x2="0" y2="1">
          <stop stopColor="#2b7085"/><stop offset="1" stopColor="#112e49"/>
        </linearGradient>
        <linearGradient id="roof" x2="1" y2="0">
          <stop stopColor="#57e6cf"/><stop offset="1" stopColor="#73b5de"/>
        </linearGradient>
        <pattern id="windows" width="18" height="18" patternUnits="userSpaceOnUse">
          <path fill="#79c4d0" opacity=".45" d="M2 2h10v8H2z"/>
        </pattern>
        <pattern id="fence" width="10" height="10" patternUnits="userSpaceOnUse">
          <path stroke="#4b93a5" strokeWidth="3" d="M2 0v10"/>
        </pattern>
      </defs>
      <circle cx="310" cy="144" r="135" fill="#39d4c9" opacity=".07"/>
      <circle cx="310" cy="144" r="119" stroke="#72decf" opacity=".2" strokeDasharray="3 6"/>
      <circle cx="350" cy="53" r="16" fill="#c2fff2"/>
      <path d="M356 38a16 16 0 0 0 9 21 16 16 0 0 1-9-21" fill="#3a7182"/>
      {[[60,97,76],[151,39,90],[260,80,58],[384,59,80],[486,117,60]].map(([x,y,w]) => (
        <g key={x} transform={'translate('+x+' '+y+')'}>
          <path fill="#0f324b" d={'M0 0l-18 10v'+(190-y)+'h18Z'}/>
          <rect width={w} height={193-y} fill="url(#glass)"/>
          <rect x="6" y="6" width={w-12} height={184-y} fill="url(#windows)"/>
          <path stroke="#93dfdb" d={'M0 0h'+w}/>
          <path stroke="#fedba2" strokeWidth="6" d="M9 24h9m9 18h9"/>
        </g>
      ))}
      <path fill="#0a293e" d="M0 200h600l-90 10H89Z"/>
      <path fill="#27516a" d="M287 180h100l106 70H181Z"/>
      <path stroke="#81b5bf" strokeWidth="2" d="m278 192-88 58m209-58 86 58"/>
      <path stroke="#a3d1d5" strokeWidth="4" strokeDasharray="10 12" d="M338 196v54"/>
      <path fill="url(#fence)" stroke="#38788c" d="M32 153h167v45H32zm411 0h125v45H443z"/>
      {[78,125,494,536].map((x,i) => (
        <g key={x} transform={'translate('+x+' '+(i%2 ? 14 : 0)+')'}>
          <ellipse cy="135" rx="19" ry="42" fill="#14616a"/>
          <path d="M0 191V107m0 42 12-16m-12 6-10-10" stroke="#3aa9a1" strokeWidth="2"/>
        </g>
      ))}
      <path fill="#0a2338" stroke="#4c9dab" d="M173 117h96v84h-96zm250 0h22v84h-22z"/>
      <path fill="url(#glass)" stroke="#77e6d8" d="M182 130h78v40h-78z"/>
      <path d="M204 130v40m30-40v40" stroke="#153448" strokeWidth="4"/>
      <path fill="#143850" stroke="#69c2c5" d="M148 113l21-21h280l20 21v8H148z"/>
      <path stroke="url(#roof)" strokeWidth="4" d="M148 117h321"/>
      <path fill="#174561" stroke="#5bcabf" d="M267 163h20v42h-20z"/>
      <path stroke="#8cf7c7" strokeWidth="4" d="M272 171h10m147-30h10"/>
      <path stroke="#e6f5f7" strokeWidth="8" d="M282 169h131"/>
      <path stroke="#f99a63" strokeDasharray="12 12" strokeWidth="8" d="M285 169h128"/>
      <path fill="#0e3e50" stroke="#85f7df" strokeWidth="2" d="m310 79 20 7v14q0 15-20 24-20-9-20-24V86z"/>
      <path d="m301 100 6 6 12-13" stroke="#81f4d7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
