import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../components/ui.jsx';

// Monitor / TV / projector view.
// The Live screen is laid out at a fixed 1920 px width and scaled to fill the display,
// so it fits any monitor exactly: no scrolling, nothing cut off, same proportions everywhere.
const W = 1920;

function size() {
  const vw = window.innerWidth, vh = window.innerHeight;
  // Height follows the screen's shape (16:9, 16:10, 21:9 …) within sensible limits.
  const H = Math.min(1440, Math.max(900, Math.round((W * vh) / vw)));
  const s = Math.min(vw / W, vh / H);
  return { H, s, left: Math.round((vw - W * s) / 2), top: Math.round((vh - H * s) / 2) };
}

export default function Screen() {
  const [box, setBox] = useState(size);
  const [tools, setTools] = useState(true);
  const [full, setFull] = useState(false);
  const { theme, toggle } = useTheme();
  const timer = useRef(null);

  useEffect(() => {
    const onResize = () => setBox(size());
    const onFs = () => setFull(Boolean(document.fullscreenElement));
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onFs);
    return () => { window.removeEventListener('resize', onResize); document.removeEventListener('fullscreenchange', onFs); };
  }, []);

  // Toolbar and cursor show on mouse move and hide after 3 seconds
  const wake = () => {
    setTools(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setTools(false), 3000);
  };
  useEffect(() => { wake(); return () => clearTimeout(timer.current); }, []);

  const goFull = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  return (
    <div className={`screen-stage${tools ? '' : ' idle'}`} onMouseMove={wake} onTouchStart={wake}>
      <iframe
        title="Live auction"
        src="/?embed=1"
        className="screen-frame"
        style={{ width: W, height: box.H, left: box.left, top: box.top, transform: `scale(${box.s})` }}
      />
      {/* catches mouse movement over the frame so the toolbar can wake */}
      <div className="screen-catch" onMouseMove={wake} />
      <div className="screen-tools" role="toolbar" aria-label="Monitor view">
        <button type="button" onClick={goFull}>{full ? 'Exit full screen' : 'Full screen'}</button>
        <button type="button" onClick={toggle}>{theme === 'dark' ? 'Light' : 'Black'}</button>
        <Link to="/">Exit</Link>
      </div>
    </div>
  );
}
