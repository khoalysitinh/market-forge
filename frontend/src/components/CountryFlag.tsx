export function CountryFlag({ code }: { code: string }) {
  const flag = code.toUpperCase();
  const base = <rect width="24" height="16" fill="#fff" />;

  let design;
  switch (flag) {
    case 'VN':
      design = <><rect width="24" height="16" fill="#da251d" /><path d="m12 3 1.7 3.6 4 .5-2.9 2.7.8 4-3.6-1.9-3.6 1.9.8-4-2.9-2.7 4-.5z" fill="#ff0" /></>;
      break;
    case 'US':
      design = <><rect width="24" height="16" fill="#fff" />{[0, 2.46, 4.92, 7.38, 9.84, 12.3, 14.76].map(y => <rect key={y} y={y} width="24" height="1.23" fill="#b22234" />)}<rect width="10" height="8.62" fill="#3c3b6e" />{[2, 5, 8].map(x => [2, 5, 8].map(y => <circle key={`${x}-${y}`} cx={x} cy={y} r=".45" fill="#fff" />))}</>;
      break;
    case 'CA':
      design = <><rect width="24" height="16" fill="#fff" /><rect width="5" height="16" fill="#d80621" /><rect x="19" width="5" height="16" fill="#d80621" /><path d="m12 3 1 2 1.5-.5-.5 2 2 1-.8 1.3.8 1.2-2.3.2.4 2.4L12 11l-2.1 3.6.4-2.4-2.3-.2.8-1.2L8 9.5l2-1-.5-2 1.5.5z" fill="#d80621" /></>;
      break;
    case 'GB':
      design = <><rect width="24" height="16" fill="#012169" /><path d="m0 0 24 16M24 0 0 16" stroke="#fff" strokeWidth="4" /><path d="m0 0 24 16M24 0 0 16" stroke="#c8102e" strokeWidth="1.5" /><path d="M12 0v16M0 8h24" stroke="#fff" strokeWidth="6" /><path d="M12 0v16M0 8h24" stroke="#c8102e" strokeWidth="2.5" /></>;
      break;
    case 'AU':
      design = <><rect width="24" height="16" fill="#012169" /><path d="M1 1 11 8M11 1 1 8" stroke="#fff" strokeWidth="2" /><path d="M1 1 11 8M11 1 1 8" stroke="#c8102e" strokeWidth=".8" /><path d="M6 1v7M1 4.5h10" stroke="#fff" strokeWidth="2.5" /><path d="M6 1v7M1 4.5h10" stroke="#c8102e" strokeWidth="1" /><path d="m17 4 .5 1.2 1.3.1-1 .8.3 1.3-1.1-.7-1.1.7.3-1.3-1-.8 1.3-.1zM20 10l.4 1 1.1.1-.8.7.2 1.1-1-.5-.9.5.2-1.1-.8-.7 1.1-.1zM15 11l.4 1 1.1.1-.8.7.2 1.1-.9-.5-1 .5.2-1.1-.8-.7 1.1-.1z" fill="#fff" /></>;
      break;
    case 'JP':
      design = <><rect width="24" height="16" fill="#fff" /><circle cx="12" cy="8" r="4.2" fill="#bc002d" /></>;
      break;
    case 'KR':
      design = <><rect width="24" height="16" fill="#fff" /><path d="M12 4a4 4 0 0 1 0 8 2 2 0 0 0 0-4 2 2 0 0 1 0-4" fill="#cd2e3a" /><path d="M12 12a4 4 0 0 1 0-8 2 2 0 0 0 0 4 2 2 0 0 1 0 4" fill="#0047a0" /><path d="m4 4 3 3m-3-1 2-2M17 10l3 3m-1-3 1 1" stroke="#111" strokeWidth="1" /></>;
      break;
    case 'SG':
      design = <><rect width="24" height="8" fill="#ef3340" /><rect y="8" width="24" height="8" fill="#fff" /><circle cx="7" cy="4" r="2.5" fill="#fff" /><circle cx="8" cy="3.5" r="2" fill="#ef3340" />{[0, 1, 2, 3, 4].map(index => <circle key={index} cx={10 + Math.cos(index * Math.PI * 2 / 5) * 2.5} cy={2.2 + Math.sin(index * Math.PI * 2 / 5) * 2.5} r=".45" fill="#fff" />)}</>;
      break;
    case 'TH':
      design = <><rect width="24" height="16" fill="#a51931" /><rect y="3" width="24" height="10" fill="#fff" /><rect y="5" width="24" height="6" fill="#2d2a4a" /></>;
      break;
    case 'DE':
      design = <><rect width="24" height="5.33" fill="#000" /><rect y="5.33" width="24" height="5.34" fill="#d00" /><rect y="10.67" width="24" height="5.33" fill="#ffce00" /></>;
      break;
    case 'FR':
      design = <><rect width="8" height="16" fill="#002395" /><rect x="8" width="8" height="16" fill="#fff" /><rect x="16" width="8" height="16" fill="#ed2939" /></>;
      break;
    case 'IN':
      design = <><rect width="24" height="5.33" fill="#ff9933" /><rect y="5.33" width="24" height="5.34" fill="#fff" /><rect y="10.67" width="24" height="5.33" fill="#138808" /><circle cx="12" cy="8" r="2" fill="none" stroke="#000080" strokeWidth=".6" />{[0, 45, 90, 135].map(deg => <path key={deg} d="M12 6.1v3.8M10.1 8h3.8" transform={`rotate(${deg} 12 8)`} stroke="#000080" strokeWidth=".35" />)}</>;
      break;
    default:
      design = base;
  }

  return <svg aria-hidden="true" viewBox="0 0 24 16" className="h-4 w-6 shrink-0 rounded-[2px] border border-foreground/15">{design}</svg>;
}
