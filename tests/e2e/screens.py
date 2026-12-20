"""Puts the demo site into a mid-auction state and saves screenshots for a visual check."""
import sys
from playwright.sync_api import sync_playwright
B = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp'
TEAMS = ['Magenta Marvels','White Warriors','Golden Reincarnations','Bleed Blue','Orange Titans','Black Caps','Purple Rockstars','Red Devils']
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    c = b.new_context(viewport={'width': 1440, 'height': 900}); c.set_default_timeout(8000); p = c.new_page()
    p.on('dialog', lambda d: d.accept())
    p.goto(B + '/admin/login'); p.fill('#pw', 'demo1234'); p.get_by_role('button', name='Sign in').click(); p.wait_for_timeout(600)
    p.goto(B + '/admin/players'); p.set_input_files('input[type=file][accept*="csv"]', 'tests/e2e/registrations.csv')
    p.get_by_role('button', name='Import', exact=True).click(); p.wait_for_timeout(800)
    p.goto(B + '/admin/settings')
    for i, t in enumerate(TEAMS):
        p.get_by_label(f'Captain for {t}').select_option(index=1); p.wait_for_timeout(250)
    p.goto(B + '/admin')
    for k in ['1', '1']:
        p.get_by_role('button', name='Women', exact=True).click(); p.get_by_role('button', name='Bring up next player').click(); p.wait_for_timeout(400)
        p.keyboard.press(k); p.wait_for_timeout(300); p.keyboard.press('s'); p.wait_for_timeout(500)
    p.get_by_role('button', name='Women', exact=True).click(); p.get_by_role('button', name='Bring up next player').click(); p.wait_for_timeout(400)
    p.keyboard.press('3'); p.wait_for_timeout(300); p.keyboard.press('5'); p.wait_for_timeout(600)
    p.screenshot(path=f'{OUT}/s_admin.png')
    for path, n in [('/', 'live'), ('/teams', 'teams'), ('/players', 'players')]:
        p.goto(B + path); p.wait_for_timeout(700); p.screenshot(path=f'{OUT}/s_{n}.png')
    p.goto(B + '/'); p.get_by_role('button', name='Switch light or black theme').click(); p.wait_for_timeout(400); p.screenshot(path=f'{OUT}/s_live_dark.png')
    p.set_viewport_size({'width': 390, 'height': 844}); p.wait_for_timeout(400); p.screenshot(path=f'{OUT}/s_live_phone.png', full_page=True)
    for path, n in [('/teams', 'teams_phone'), ('/players', 'players_phone'), ('/admin', 'admin_phone')]:
        p.goto(B + path); p.wait_for_timeout(600); p.screenshot(path=f'{OUT}/s_{n}.png')
    b.close()
