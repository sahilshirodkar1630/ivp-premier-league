import { useTheme, teamText, teamSoft, teamFaint, teamBorder, stripes } from './ui.jsx';
import { inr } from '../lib/rules.js';

// One team in the colour strip (live screen) or as an admin bid button.
export function TeamCard({ team, st, reason, leading, settings, onClick, keyHint, actionLabel, height = 150, big = false }) {
  const { theme } = useTheme();
  const blocked = reason && reason !== 'Holds bid';
  const fg = teamText(team);
  const soft = teamSoft(team);
  const faint = teamFaint(team);
  const note = blocked ? `Can’t bid · ${reason.toLowerCase()}` : leading ? `Leading · max ${inr(st.max)}` : `Max ${inr(st.max)}`;
  const style = {
    boxSizing: 'border-box', minHeight: height, padding: 16, borderRadius: 16, textAlign: 'left',
    background: blocked ? stripes(team) : team.color, color: fg, border: teamBorder(team, theme),
    outline: leading ? '3px solid var(--ring)' : 'none', outlineOffset: 3,
    display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8, width: '100%'
  };
  const inner = (
    <>
      <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', minWidth: 0 }}>
        <span style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.25, minWidth: 0, overflowWrap: 'anywhere' }}>{team.name}</span>
        {keyHint && <span className="k">{keyHint}</span>}
      </span>
      {actionLabel
        ? <span style={{ fontSize: big ? 26 : 22, fontWeight: 600, letterSpacing: -0.5 }}>{actionLabel}</span>
        : <span>
            <span className="num" style={{ display: 'block', fontSize: 28, fontWeight: 600, letterSpacing: -0.8 }}>{inr(st.purse)}</span>
            <span aria-hidden="true" style={{ display: 'block', marginTop: 6, height: 4, borderRadius: 2, background: faint, overflow: 'hidden' }}>
              <span style={{ display: 'block', height: 4, width: Math.max(0, Math.round((st.purse / settings.purse) * 100)) + '%', background: fg }} />
            </span>
          </span>}
      <span style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '4px 6px' }}>
        <span style={{ fontSize: 13, fontWeight: blocked || leading ? 700 : 500, color: blocked ? fg : soft, lineHeight: 1.25, minWidth: 0 }}>{note}</span>
        <span aria-label={`${st.held} of ${settings.squad_size} slots filled`} style={{ display: 'flex', gap: 3, flex: 'none' }}>
          {Array.from({ length: settings.squad_size }, (_, i) => <span key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: i < st.held ? fg : faint }} />)}
        </span>
      </span>
    </>
  );
  if (onClick) return <button type="button" onClick={onClick} disabled={Boolean(reason)} style={{ ...style, font: 'inherit', cursor: reason ? 'not-allowed' : 'pointer' }}>{inner}</button>;
  return <div style={style}>{inner}</div>;
}
