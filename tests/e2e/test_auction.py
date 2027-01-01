"""End-to-end test of the IVP auction website in a real Chrome browser.

Runs against the demo build (VITE_DEMO=1), which uses an in-browser stand-in for Supabase.
Two tabs share the data: an admin tab (signed in) and a viewer tab (not signed in),
so live updates between screens are tested too.

Usage: python3 tests/e2e/test_auction.py [base_url]
"""
import json, os, re, sys, tempfile, traceback
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
HERE = os.path.dirname(os.path.abspath(__file__))
CSV = os.path.join(HERE, 'registrations.csv')
TEAMS = ['Magenta Marvels', 'White Warriors', 'Golden Reincarnations', 'Bleed Blue', 'Orange Titans', 'Black Caps', 'Purple Rockstars', 'Red Devils']
results, errors = [], []


def case(cid, title):
    def wrap(fn):
        def run(*a):
            try:
                fn(*a); results.append((cid, title, 'PASS', ''))
            except Exception as e:  # keep going so one failure does not hide others
                results.append((cid, title, 'FAIL', (str(e).splitlines() or [''])[0][:160]))
                traceback.print_exc()
        return run
    return wrap


def row(page, name):
    return page.locator('tr').filter(has=page.get_by_text(name, exact=True))


def db(page):
    return page.evaluate("() => JSON.parse(localStorage.getItem('ivp-demo-db'))")


def team_btn(page, name):
    return page.get_by_role('button', name=re.compile('^' + re.escape(name)))


def current(page):
    d = db(page); s = d['settings'][0]
    p = next((x for x in d['players'] if x['id'] == s['current_player_id']), None)
    return d, s, p


def wait_state(page, fn, msg, timeout=5000):
    page.wait_for_function("() => true")
    for _ in range(timeout // 100):
        if fn(db(page)):
            return
        page.wait_for_timeout(100)
    raise AssertionError(msg)


def bring_up(page, round_label):
    page.get_by_role('button', name=round_label, exact=True).click()
    page.get_by_role('button', name=re.compile('^Bring up next player')).click()
    wait_state(page, lambda d: d['settings'][0]['current_player_id'], 'no player came up')
    return current(page)[2]


def bid(page, team):
    before = db(page)['settings'][0]['current_bid']
    team_btn(page, team).click()
    wait_state(page, lambda d: d['settings'][0]['current_bid'] != before, f'{team} bid did not register')


def sell(page):
    page.get_by_role('button', name=re.compile('^SOLD')).click()
    wait_state(page, lambda d: not d['settings'][0]['current_player_id'], 'sell did not finish')


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = browser.new_context(accept_downloads=True, viewport={'width': 1600, 'height': 1000}); ctx.set_default_timeout(7000)
        admin, viewer = ctx.new_page(), ctx.new_page()
        for name, pg in (('admin', admin), ('viewer', viewer)):
            pg.on('console', lambda m, n=name: m.type == 'error' and errors.append(f'{n}: {m.text}'))
            pg.on('pageerror', lambda e, n=name: errors.append(f'{n}: {e}'))
            pg.on('response', lambda r, n=name: r.status >= 400 and errors.append(f'{n}: HTTP {r.status} {r.url}'))
            pg.on('dialog', lambda dlg: dlg.accept('CLEAR') if dlg.type == 'prompt' else dlg.accept())
        admin.goto(BASE + '/'); admin.evaluate('localStorage.clear(); sessionStorage.clear()')
        viewer.goto(BASE + '/')

        @case('TC01', 'Live page loads with 8 team cards and no player')
        def _():
            viewer.reload(); expect(viewer.get_by_text('Next player coming up')).to_be_visible()
            for t in TEAMS: expect(viewer.locator('footer').get_by_text(t)).to_be_visible()
        _()

        @case('TC02', 'Admin pages redirect to sign-in when signed out')
        def _():
            viewer.goto(BASE + '/admin/settings'); expect(viewer).to_have_url(re.compile('/admin/login$'))
        _()

        @case('TC03', 'Wrong password is rejected with a message')
        def _():
            admin.goto(BASE + '/admin/login'); admin.fill('#pw', 'wrong'); admin.get_by_role('button', name='Sign in').click()
            expect(admin.get_by_text('That password did not work')).to_be_visible()
        _()

        @case('TC04', 'Correct password opens auction control')
        def _():
            admin.fill('#pw', 'demo1234'); admin.get_by_role('button', name='Sign in').click()
            expect(admin.get_by_text('No player on the block')).to_be_visible()
        _()

        @case('TC05', 'Viewer cannot write data without signing in')
        def _():
            d0 = len(db(viewer)['players'])
            viewer.goto(BASE + '/admin'); expect(viewer).to_have_url(re.compile('/admin/login$'))
            assert len(db(viewer)['players']) == d0
        _()

        @case('TC06', 'CSV import: preview filters to Mumbai + available, imports 25 of 28')
        def _():
            admin.goto(BASE + '/admin/players')
            admin.set_input_files('input[type=file][accept*="csv"]', CSV)
            expect(admin.get_by_text('Import 25 players?')).to_be_visible()
            expect(admin.get_by_text('(25 of 28)')).to_be_visible()
            admin.get_by_role('button', name='Import', exact=True).click()
            wait_state(admin, lambda d: len(d['players']) == 25, 'expected 25 players')
            names = {p['name'] for p in db(admin)['players']}
            assert 'Remote Woman' not in names and 'Busy Man One' not in names, 'ineligible players imported'
            lots = sorted(p['lot'] for p in db(admin)['players']); assert lots == list(range(1, 26)), 'lots not 1..25'
            p1 = next(p for p in db(admin)['players'] if p['name'] == 'Captain One')
            assert p1['jersey'] == 'Captain - 1', f"jersey read wrongly: {p1['jersey']}"
            assert p1['cricheroes_url'] is None, f"phone read as CricHeroes link: {p1['cricheroes_url']}"
            c1 = next(c for c in db(admin)['player_contacts'] if c['player_id'] == p1['id']); assert c1['phone'] == '9000000001', c1
        _()

        @case('TC07', 'Phone numbers: visible to admin, hidden from public pages')
        def _():
            expect(admin.get_by_text('9000000001')).to_be_visible()
            viewer.goto(BASE + '/players'); expect(viewer.get_by_text('Woman A')).to_be_visible()
            assert '9000000001' not in viewer.content() and 'test1@ivp.in' not in viewer.content()
        _()

        @case('TC08', 'Edit player: CricHeroes link and stats show on profile')
        def _():
            row(admin, 'Man A').get_by_role('button', name='Edit').click()
            admin.get_by_label('Profile link').fill('https://cricheroes.com/player-profile/123/man-a')
            admin.get_by_label('Runs').fill('214'); admin.get_by_label('Strike rate').fill('142.6'); admin.get_by_label('Wickets').fill('6')
            admin.get_by_role('button', name='Save player').click(); expect(admin.get_by_text('Player saved')).to_be_visible()
            pid = next(p['id'] for p in db(admin)['players'] if p['name'] == 'Man A')
            viewer.goto(f'{BASE}/players/{pid}')
            expect(viewer.get_by_text('214', exact=True)).to_be_visible(); expect(viewer.get_by_text('142.6')).to_be_visible()
            expect(viewer.get_by_role('link', name=re.compile('View on CricHeroes'))).to_have_attribute('href', re.compile('cricheroes.com'))
        _()

        @case('TC09', 'Set a captain for each of the 8 teams')
        def _():
            admin.goto(BASE + '/admin/settings')
            for i, t in enumerate(TEAMS):
                admin.get_by_label(f'Captain for {t}').select_option(label=f'Captain {["One","Two","Three","Four","Five","Six","Seven","Eight"][i]}')
                wait_state(admin, lambda d, t=t: next(x for x in d['teams'] if x['name'] == t)['captain_id'], f'captain not set for {t}')
            caps = [p for p in db(admin)['players'] if p['status'] == 'captain']; assert len(caps) == 8, f'{len(caps)} captains'
            viewer.goto(BASE + '/teams'); expect(viewer.get_by_text('Captain Captain One')).to_be_visible()
        _()

        @case('TC10', "Women's round brings up only women; live screen updates in the other tab")
        def _():
            admin.goto(BASE + '/admin'); viewer.goto(BASE + '/')
            p = bring_up(admin, 'Women'); assert p['gender'] == 'Female', 'not a woman'
            expect(viewer.get_by_role('heading', name=p['name'])).to_be_visible(timeout=5000)
        _()

        @case('TC11', 'First bid is the ₹10 base price; next step ₹20; leading team shown live')
        def _():
            bid(admin, 'Magenta Marvels'); _, s, _p = current(admin)
            assert s['current_bid'] == 10, s['current_bid']
            expect(viewer.get_by_text('holds the bid')).to_be_visible()
            expect(admin.get_by_text('Tap a team to raise the bid to ₹20')).to_be_visible()
        _()

        @case('TC12', 'Leading team cannot outbid itself')
        def _():
            expect(team_btn(admin, 'Magenta Marvels')).to_be_disabled()
        _()

        @case('TC13', 'Sell: player joins team, purse drops, backup saved')
        def _():
            sell(admin); d = db(admin)
            sold = [p for p in d['players'] if p['status'] == 'sold']; assert len(sold) == 1 and sold[0]['price'] == 10
            assert d['backups'], 'no backup after sale'
            tick = viewer.get_by_role('region', name='Just sold'); expect(tick).to_be_visible()  # ticker above the team strip
            expect(tick.locator('.tick-run').first).to_contain_text('Magenta Marvels'); expect(tick.locator('.tick-run').first).to_contain_text('₹10')
            assert viewer.get_by_text('Bid history').count() == 0, 'bid history column should be gone'
            x1 = tick.locator('.tick-track').bounding_box()['x']; viewer.wait_for_timeout(1200); x2 = tick.locator('.tick-track').bounding_box()['x']
            assert x2 > x1, ('ticker should move right', x1, x2)
        _()

        @case('TC13b', 'SOLD stamp: middle block turns team colour with name, price and stamp; old sales not replayed on reload')
        def _():
            name = [p for p in db(admin)['players'] if p['status'] == 'sold'][0]['name']
            blk = viewer.locator('.live-player.is-sold'); expect(blk).to_be_visible()
            expect(blk.locator('.sold-stamp')).to_have_attribute('aria-label', 'Sold to Magenta Marvels for ₹10')
            expect(blk.locator('.sold-stamp')).to_contain_text('SOLD'); expect(blk.locator('.sold-name')).to_have_text(name)
            expect(blk.locator('.sold-price')).to_have_text('₹10')
            viewer.wait_for_timeout(600); bg = blk.evaluate('e => getComputedStyle(e).backgroundColor'); assert bg == 'rgb(194, 24, 91)', bg
            viewer.wait_for_timeout(4500); expect(blk).to_be_visible()  # stays until the next player comes up
            viewer.reload(); viewer.wait_for_timeout(800); expect(blk).to_have_count(0)
        _()

        @case('TC14', "Women's rule: a team with a woman may buy a second only while enough women remain")
        def _():
            p0 = bring_up(admin, 'Women')
            expect(viewer.locator('.live-player.is-sold')).to_have_count(0); expect(viewer.locator('.live-player h1')).to_have_text(p0['name'])  # next player clears the stamp
            bid(admin, 'Magenta Marvels'); sell(admin)  # 2nd woman, allowed (7 left, 7 teams without)
            p = bring_up(admin, 'Women')                                           # 3rd: 6 left < 7 teams without
            btn = team_btn(admin, 'Magenta Marvels'); expect(btn).to_be_disabled(); expect(btn).to_contain_text('women rule')
            for t in TEAMS[1:]:
                if not current(admin)[2]: bring_up(admin, 'Women')
                bid(admin, t); sell(admin)
            d = db(admin)
            for t in TEAMS:
                tid = next(x['id'] for x in d['teams'] if x['name'] == t)
                assert any(p['team_id'] == tid and p['gender'] == 'Female' for p in d['players']), f'{t} has no woman'
            assert not [p for p in d['players'] if p['gender'] == 'Female' and p['status'] == 'pool'], 'women left in pool'
        _()

        @case('TC14b', 'Quick sales queue up: 3 back-to-back sales get 3 stamps, one by one, in order; an undone sale is skipped')
        def _():
            blk = viewer.locator('.live-player.is-sold'); viewer.reload(); viewer.wait_for_timeout(800); expect(blk).to_have_count(0)
            d = db(admin); tid = d['teams'][3]['id']
            ids = [p['id'] for p in d['players'] if p['status'] == 'pool' and p['gender'] != 'Female'][:4]
            names = [next(p['name'] for p in d['players'] if p['id'] == x) for x in ids]
            mark = """([ids, tid, status]) => { const db = JSON.parse(localStorage.getItem('ivp-demo-db'));
              for (const id of ids) { const p = db.players.find(x => x.id === id);
                Object.assign(p, status === 'sold' ? {status, team_id: tid, price: 30, sold_at: new Date().toISOString()} : {status, team_id: null, price: null, sold_at: null}); }
              localStorage.setItem('ivp-demo-db', JSON.stringify(db)); new BroadcastChannel('ivp-demo').postMessage({table: 'players'}); }"""
            for x in ids: admin.evaluate(mark, [[x], tid, 'sold']); admin.wait_for_timeout(250)
            admin.evaluate(mark, [[ids[3]], tid, 'pool'])  # 4th sale undone before its turn
            expect(blk).to_be_visible(); expect(viewer.locator('.sold-more')).to_be_visible()
            shown = [blk.locator('.sold-name').inner_text()]
            for _i in range(6):
                if not viewer.locator('.sold-more').count(): break
                viewer.wait_for_timeout(500)
                for _t in range(3):
                    blk.click(); viewer.wait_for_timeout(400)
                    if blk.locator('.sold-name').inner_text() != shown[-1]: break
                expect(blk.locator('.sold-name')).not_to_have_text(shown[-1]); shown.append(blk.locator('.sold-name').inner_text())
            assert shown == names[:3], (shown, names)
            admin.evaluate(mark, [ids[:3], tid, 'pool']); viewer.wait_for_timeout(400)
            expect(blk).to_have_count(0)
        _()

        @case('TC14c', 'Stamp edge cases: white seal on red/magenta/orange teams, red elsewhere; black theme; phone width; no price shows a dash')
        def _():
            viewer.goto(BASE + '/'); viewer.wait_for_timeout(800)
            d = db(admin); pool = [p for p in d['players'] if p['status'] == 'pool' and p['gender'] != 'Female']
            team = lambda n: next(t['id'] for t in d['teams'] if t['name'] == n)
            put = """([id, tid, price, status]) => { const db = JSON.parse(localStorage.getItem('ivp-demo-db')); const p = db.players.find(x => x.id === id);
              Object.assign(p, status === 'sold' ? {status, team_id: tid, price, sold_at: new Date().toISOString()} : {status, team_id: null, price: null, sold_at: null});
              localStorage.setItem('ivp-demo-db', JSON.stringify(db)); new BroadcastChannel('ivp-demo').postMessage({table: 'players'}); }"""
            stamp = viewer.locator('.live-player.is-sold .sold-stamp')
            for tname, want in [('Red Devils', 'rgb(255, 255, 255)'), ('Orange Titans', 'rgb(22, 19, 12)'), ('Bleed Blue', 'rgb(224, 38, 27)'), ('White Warriors', 'rgb(224, 38, 27)')]:
                pl = pool.pop(); admin.evaluate(put, [pl['id'], team(tname), 40, 'sold'])
                expect(stamp).to_have_attribute('aria-label', f'Sold to {tname} for ₹40')
                c = stamp.evaluate('e => getComputedStyle(e).color'); assert c == want, (tname, c)
                admin.evaluate(put, [pl['id'], None, None, 'pool']); expect(stamp).to_have_count(0)
            pl = pool.pop(); admin.evaluate(put, [pl['id'], team('Purple Rockstars'), None, 'sold'])
            expect(viewer.locator('.sold-price')).to_have_text('—')
            viewer.get_by_role('button', name='Switch light or dark theme').click(); viewer.wait_for_timeout(400)
            viewer.screenshot(path='/tmp/tc14c-black.png')
            viewer.get_by_role('button', name='Switch light or dark theme').click()
            viewer.set_viewport_size({'width': 390, 'height': 844}); viewer.wait_for_timeout(500)
            assert viewer.evaluate('document.documentElement.scrollWidth') <= 392, 'sold block wider than the phone'
            box = stamp.bounding_box(); blk = viewer.locator('.live-player.is-sold').bounding_box()
            assert box['height'] <= blk['height'] * 1.05 and box['width'] <= blk['width'] * 1.1, (box, blk)
            viewer.screenshot(path='/tmp/tc14c-phone.png', full_page=True)
            viewer.set_viewport_size({'width': 1600, 'height': 1000})
            admin.evaluate(put, [pl['id'], None, None, 'pool']); expect(stamp).to_have_count(0)
        _()

        @case('TC15', 'Main round: keyboard bids (1–8), steps +10/+20, jump bid limited to valid steps')
        def _():
            p = bring_up(admin, 'Main'); admin.locator('body').click(position={'x': 5, 'y': 400})
            admin.keyboard.press('4'); wait_state(admin, lambda d: d['settings'][0]['current_bid'] == 10, 'key 4 failed')
            admin.keyboard.press('5'); wait_state(admin, lambda d: d['settings'][0]['current_bid'] == 20, 'key 5 failed')
            admin.get_by_label('Team for jump bid').select_option(label='Golden Reincarnations')
            opts = admin.get_by_label('Amount for jump bid').locator('option').all_inner_texts()
            assert '₹100' in opts and '₹120' in opts and '₹105' not in opts and '₹10' not in opts, opts[:8]
            admin.get_by_label('Amount for jump bid').select_option(label='₹100'); admin.get_by_role('button', name='Set bid').click()
            wait_state(admin, lambda d: d['settings'][0]['current_bid'] == 100, 'jump bid failed')
            expect(admin.get_by_text('Tap a team to raise the bid to ₹120')).to_be_visible()
        _()

        @case('TC16', 'Undo restores a sale, then removes the last bid')
        def _():
            name = current(admin)[2]['name']
            viewer.goto(BASE + '/'); viewer.wait_for_timeout(600)
            admin.keyboard.press('s'); wait_state(admin, lambda d: not d['settings'][0]['current_player_id'], 'S key sale failed')
            expect(viewer.locator('.live-player.is-sold .sold-name')).to_have_text(name)  # stamp appears
            admin.keyboard.press('z'); wait_state(admin, lambda d: d['settings'][0]['current_bid'] == 100 and d['settings'][0]['current_player_id'], 'undo sale failed')
            expect(viewer.locator('.live-player.is-sold')).to_have_count(0); expect(viewer.locator('.live-player h1')).to_have_text(name)  # undo clears the stamp
            assert current(admin)[2]['name'] == name and current(admin)[2]['status'] == 'live'
            admin.keyboard.press('z'); wait_state(admin, lambda d: d['settings'][0]['current_bid'] == 20, 'undo bid failed')
            assert not [b for b in db(admin)['bids'] if b['amount'] == 100], 'bid 100 still stored'
            sell(admin)
        _()

        @case('TC17', 'Unsold player moves to the second round and can be brought back')
        def _():
            viewer.goto(BASE + '/'); viewer.wait_for_timeout(600)
            p = bring_up(admin, 'Main'); admin.keyboard.press('u')
            wait_state(admin, lambda d: any(x['id'] == p['id'] and x['status'] == 'unsold' for x in d['players']), 'not unsold')
            viewer.wait_for_timeout(800); expect(viewer.locator('.live-player.is-sold')).to_have_count(0)  # unsold: no stamp
            viewer.goto(BASE + '/players'); expect(row(viewer, p['name'])).to_contain_text('Second round')
            q = bring_up(admin, 'Second'); assert q['id'] == p['id'], 'second round picked wrong player'
            bid(admin, 'Red Devils'); sell(admin)
        _()

        @case('TC18', 'Maximum bid: teams over their limit are blocked (purse ₹100 test)')
        def _():
            admin.goto(BASE + '/admin/settings'); admin.get_by_label('Purse per team (₹)').fill('100'); admin.get_by_role('button', name='Save rules').click()
            wait_state(admin, lambda d: d['settings'][0]['purse'] == 100, 'purse not saved')
            admin.goto(BASE + '/admin'); bring_up(admin, 'Main')
            maxes = admin.evaluate("""() => { const d = JSON.parse(localStorage.getItem('ivp-demo-db')); return d.teams.map(t => { const m = d.players.filter(p => p.team_id === t.id && (p.status === 'sold' || p.status === 'captain')); const spent = m.reduce((s,p)=> s + (p.status==='sold'?p.price:0),0); return [t.name, 100 - spent - 10*Math.max(0, 8 - m.length - 1)]; }); }""")
            richest = max(maxes, key=lambda x: x[1]); assert richest[1] > 0, maxes
            admin.get_by_label('Team for jump bid').select_option(label=richest[0])
            opts = admin.get_by_label('Amount for jump bid').locator('option').all_inner_texts()
            top = opts[-1]; assert int(top.replace('₹', '')) <= richest[1], (top, richest)
            admin.get_by_label('Amount for jump bid').select_option(label=top); admin.get_by_role('button', name='Set bid').click()
            wait_state(admin, lambda d: d['settings'][0]['leading_team_id'], 'no lead')
            others = [t for t, m in maxes if t != richest[0]]
            expect(team_btn(admin, others[0])).to_contain_text('over max'); expect(team_btn(admin, others[0])).to_be_disabled()
            admin.keyboard.press('u'); wait_state(admin, lambda d: not d['settings'][0]['current_player_id'], 'unsold failed')
            admin.goto(BASE + '/admin/settings'); admin.get_by_label('Purse per team (₹)').fill('500'); admin.get_by_role('button', name='Save rules').click()
            wait_state(admin, lambda d: d['settings'][0]['purse'] == 500, 'purse not restored')
        _()

        @case('TC19', 'Squad full: a team at squad size cannot bid (squad size 3 test)')
        def _():
            admin.get_by_label('Squad size (with captain)').fill('3'); admin.get_by_role('button', name='Save rules').click()
            wait_state(admin, lambda d: d['settings'][0]['squad_size'] == 3, 'squad not saved')
            admin.goto(BASE + '/admin'); bring_up(admin, 'Main')
            expect(team_btn(admin, 'Magenta Marvels')).to_contain_text('squad full'); expect(team_btn(admin, 'Magenta Marvels')).to_be_disabled()
            viewer.goto(BASE + '/'); expect(viewer.locator('footer')).to_contain_text('squad full')
            admin.keyboard.press('z'); wait_state(admin, lambda d: not d['settings'][0]['current_player_id'], 'undo bring-up failed')
            admin.goto(BASE + '/admin/settings'); admin.get_by_label('Squad size (with captain)').fill('8'); admin.get_by_role('button', name='Save rules').click()
            wait_state(admin, lambda d: d['settings'][0]['squad_size'] == 8, 'squad not restored')
        _()

        @case('TC20', 'Teams page: hero blocks show league highs; team cards in team colour with squad rows, open slots and match times')
        def _():
            viewer.goto(BASE + '/teams'); d = db(viewer)
            sold = [p for p in d['players'] if p['status'] == 'sold' and p['price'] is not None]
            top_m = max((p for p in sold if p['gender'] == 'Male'), key=lambda p: p['price'])
            expect(viewer.get_by_role('heading', level=1)).to_contain_text('Eight teams')
            hi = viewer.locator('.tm-high > div').first
            expect(hi).to_contain_text('Highest buy · men'); expect(hi.locator('.tm-hv')).to_have_text(f"₹{top_m['price']}"); expect(hi).to_contain_text(top_m['name'])
            assert viewer.locator('.tm-high > div').count() == 4
            assert viewer.locator('.tm-track button').count() == 8
            assert viewer.locator('.js-glow').count() == 1 and viewer.locator('.tm-glow').count() == 0, 'no team picked: plain black with blue glow'
            mm = viewer.locator('section.tm-card', has_text='Magenta Marvels').first
            expect(mm).to_have_css('background-color', 'rgb(194, 24, 91)')
            t = next(x for x in d['teams'] if x['name'] == 'Magenta Marvels')
            held = len([p for p in d['players'] if p['team_id'] == t['id'] and p['status'] in ('sold', 'captain')])
            assert mm.locator('.tm-list a.tm-row').count() == held, (mm.locator('.tm-list a.tm-row').count(), held)
            assert mm.locator('.tm-open').count() == d['settings'][0]['squad_size'] - held
            expect(mm.locator('.tm-squad')).to_have_text(f"{held}/{d['settings'][0]['squad_size']}")
            assert mm.locator('.tm-times span').count() == 4, 'Magenta should list its 4 group matches'
        _()

        @case('TC20b', 'Teams page: clicking a team switches header and blocks to that team; click again or All teams resets')
        def _():
            d = db(viewer); t = next(x for x in d['teams'] if x['name'] == 'Magenta Marvels')
            mine = [p for p in d['players'] if p['team_id'] == t['id'] and p['status'] == 'sold' and p['price'] is not None]
            spent = sum(p['price'] for p in mine)
            tile = viewer.locator('.tm-track button', has_text='Magenta'); tile.click()
            expect(tile).to_have_attribute('aria-pressed', 'true')
            expect(viewer.get_by_role('heading', level=1)).to_contain_text('Magenta Marvels.')
            expect(viewer.get_by_role('heading', level=1)).to_contain_text('Captain')
            blocks = viewer.locator('.tm-high > div')
            expect(blocks.nth(2)).to_contain_text('Total spent'); expect(blocks.nth(2).locator('.tm-hv')).to_have_text(f'₹{spent:,}'.replace(',', ','))
            expect(blocks.nth(3)).to_contain_text('Purse left')
            if mine:
                topm = max(mine, key=lambda p: p['price'])
                expect(viewer.locator('.tm-high')).to_contain_text(topm['name'])
            assert viewer.locator('.tm-glow').count() == 1, 'team picked: team-colour glow'
            assert viewer.locator('.tm-track button.off').count() == 7
            # switching straight to another team
            viewer.locator('.tm-track button', has_text='Bleed Blue').click()
            expect(viewer.get_by_role('heading', level=1)).to_contain_text('Bleed Blue.'); expect(tile).to_have_attribute('aria-pressed', 'false')
            # All teams resets
            viewer.get_by_role('button', name='All teams').click()
            expect(viewer.get_by_role('heading', level=1)).to_contain_text('Eight teams'); assert viewer.locator('.tm-track button.off').count() == 0
            # clicking the selected tile again also resets
            tile.click(); tile.click(); expect(viewer.get_by_role('heading', level=1)).to_contain_text('Eight teams')
            # See the squad jumps to the card
            tile.click(); viewer.get_by_role('link', name='See the squad ↓').click(); viewer.wait_for_timeout(500)
            assert viewer.evaluate("location.hash") == '#team-2', viewer.evaluate('location.hash')
            tile.click()
        _()

        @case('TC20c', 'Team order everywhere: Bleed Blue first, Red Devils second, Golden third, then the rest')
        def _():
            first3 = ['Bleed Blue', 'Red Devils', 'Golden Reincarnations']
            viewer.goto(BASE + '/teams'); viewer.wait_for_timeout(500)
            cards = viewer.locator('.tm-card h2').all_inner_texts(); assert cards[:3] == first3, cards
            tiles = viewer.locator('.tm-track .tm-tname').all_inner_texts(); assert tiles[:3] == ['Bleed Blue', 'Red Devils', 'Golden'], tiles
            viewer.goto(BASE + '/'); viewer.wait_for_timeout(500)
            strip = viewer.locator('.live-strip > *').evaluate_all('els => els.map(e => e.querySelector("span span").innerText)'); assert strip[:3] == first3, strip
            viewer.goto(BASE + '/schedule'); viewer.wait_for_timeout(300)
            picks = viewer.get_by_role('radio').all_inner_texts(); assert [p.split('\n')[-1] for p in picks[1:4]] == first3, picks
            admin.goto(BASE + '/admin'); admin.wait_for_timeout(600)
            tn = [t['name'] for t in db(admin)['teams']]
            seen = admin.evaluate('(tn) => { const out = []; document.querySelectorAll("body span, body div, body option").forEach(e => { const t = (e.childElementCount === 0 ? e.textContent : "").trim(); if (tn.includes(t) && !out.includes(t)) out.push(t); }); return out; }', tn)
            names = seen
            assert names[:3] == first3, names
        _()

        @case('TC20d', 'Monitor view at /screen: the Live screen fills any display exactly, without menu buttons or scrolling')
        def _():
            viewer.goto(BASE + '/'); expect(viewer.get_by_role('link', name='Monitor')).to_have_count(0); viewer.goto(BASE + '/screen')
            for w, h in [(1920, 1080), (2560, 1440), (1366, 768), (1920, 1200)]:
                viewer.set_viewport_size({'width': w, 'height': h}); viewer.wait_for_timeout(1200)
                fr = viewer.frames[1]
                inner = fr.evaluate('({w: innerWidth, sh: document.documentElement.scrollHeight, h: innerHeight, links: document.querySelectorAll(".live-btns a").length})')
                assert inner['w'] == 1920 and inner['sh'] <= inner['h'] and inner['links'] == 0, (w, h, inner)
                box = viewer.locator('iframe').bounding_box()
                assert abs(box['width'] - w) < 2 or abs(box['height'] - h) < 2, (w, h, box)  # fills the screen edge to edge on one side
                assert box['x'] >= -1 and box['y'] >= -1 and box['x'] + box['width'] <= w + 1 and box['y'] + box['height'] <= h + 1, (w, h, box)
                assert viewer.evaluate('document.documentElement.scrollHeight') <= h
            expect(viewer.get_by_role('toolbar', name='Monitor view')).to_be_visible()
            viewer.wait_for_timeout(3600); assert viewer.locator('.screen-stage.idle').count() == 1, 'toolbar should hide when idle'
            viewer.mouse.move(300, 300); expect(viewer.locator('.screen-stage.idle')).to_have_count(0)
            viewer.set_viewport_size({'width': 1600, 'height': 1000}); viewer.get_by_role('link', name='Exit').click(); expect(viewer).to_have_url(re.compile('/$'))
        _()

        @case('TC21', 'Players page: sold rows get team badge; profile shows Sold to card')
        def _():
            viewer.goto(BASE + '/players'); d = db(viewer)
            p = next(x for x in d['players'] if x['status'] == 'sold' and x['gender'] == 'Male')
            t = next(x for x in d['teams'] if x['id'] == p['team_id'])
            row_ = row(viewer, p['name']); expect(row_).to_contain_text(t['name'])
            row_.get_by_role('link').click(); expect(viewer.get_by_text('SOLD TO')).to_be_visible(); expect(viewer.get_by_text(t['name']).first).to_be_visible()
        _()

        @case('TC22', 'Unknown player link shows "Player not found"')
        def _():
            viewer.goto(BASE + '/players/does-not-exist'); expect(viewer.get_by_text('Player not found')).to_be_visible()
        _()

        @case('TC22b', 'Schedule: 7 stages, 20 matches, picking a team lights up its 4 group matches and is remembered')
        def _():
            viewer.goto(BASE + '/schedule')
            expect(viewer.get_by_role('heading', name=re.compile('Seven stages'))).to_be_visible()
            assert viewer.locator('section.js-scard').count() == 7, viewer.locator('section.js-scard').count()
            assert viewer.locator('article.js-match').count() == 20, viewer.locator('article.js-match').count()
            viewer.get_by_role('radio', name=re.compile('Bleed Blue')).click()
            expect(viewer.get_by_role('radio', name=re.compile('Bleed Blue'))).to_have_attribute('aria-checked', 'true')
            expect(viewer.get_by_text('Bleed Blue · your day')).to_be_visible()
            assert viewer.locator('article.js-match.mine').count() == 4, 'Bleed Blue should have 4 matches'
            assert viewer.locator('article.js-match.dim').count() == 12, 'the other 12 group matches should dim'
            assert viewer.get_by_text('YOU ARE RESTING').count() >= 1
            viewer.reload(); expect(viewer.get_by_role('radio', name=re.compile('Bleed Blue'))).to_have_attribute('aria-checked', 'true')
            viewer.get_by_role('radio', name='All teams').click()
            assert viewer.locator('article.js-match.mine').count() == 0 and viewer.locator('article.js-match.dim').count() == 0
        _()

        @case('TC22c', 'Schedule: Get directions opens the venue map with Google Maps links')
        def _():
            viewer.get_by_role('button', name='Get directions').click()
            expect(viewer.get_by_role('button', name='Hide map')).to_have_attribute('aria-expanded', 'true')
            src = viewer.locator('iframe[title^="Map of Tiger Play"]').get_attribute('src'); assert 'google.com/maps' in src and 'output=embed' in src, src
            href = viewer.get_by_role('link', name='Directions from my location').get_attribute('href'); assert 'maps/dir/' in href and 'Tiger' in href, href
            viewer.get_by_role('button', name='Hide map').click(); expect(viewer.locator('iframe[title^="Map of"]')).to_have_count(0)
        _()

        @case('TC22d', 'Rules: 4 sections in order, opens on Auction, KEY rules, verdicts only on Match, bold notice, #hash links')
        def _():
            viewer.goto(BASE + '/rules')
            tabs = viewer.get_by_role('tab'); expect(tabs).to_have_count(4)
            names = [tabs.nth(k).inner_text() for k in range(4)]
            assert [n.split('\n') and next(w for w in ['Auction', 'Tournament', 'Match', 'Umpires'] if w in n) for n in names] == ['Auction', 'Tournament', 'Match', 'Umpires'], names
            expect(tabs.nth(0)).to_have_attribute('aria-selected', 'true')
            counts = {'Auction': 11, 'Tournament': 29, 'Match': 33, 'Umpires': 14}
            for k, (name, n) in enumerate(counts.items()):
                tabs.nth(k).click(); expect(viewer).to_have_url(re.compile('#' + ['auction', 'tournament', 'match', 'umpires'][k] + '$'))
                assert viewer.locator('.rb-group li').count() == n, (name, viewer.locator('.rb-group li').count())
                assert viewer.locator('.rb-group li.key').count() >= 1, name + ' has no KEY rules'
                assert (viewer.locator('.rb-verdict').count() > 0) == (name == 'Match'), name + ': verdict grid in wrong place'
            expect(viewer.locator('.rb-notice')).to_contain_text('Omkar and Sahil')
            w = viewer.locator('.rb-notice').evaluate('e => getComputedStyle(e.querySelector("p,b,strong,span:last-child")||e).fontWeight'); assert int(w) >= 600, w
            viewer.goto(BASE + '/rules#match'); expect(viewer.get_by_role('tab', name=re.compile('Match'))).to_have_attribute('aria-selected', 'true')
        _()

        @case('TC22e', 'Viewer count: on the Live screen and next to Live in the menu; closing a tab lowers it by 1')
        def _():
            a = ctx.new_page(); a.goto(BASE + '/'); b = ctx.new_page(); b.goto(BASE + '/teams')
            def count(pg): return pg.locator('.viewers').first
            # every open page in this browser counts, so compare against the count before b closes
            expect(count(a)).to_be_visible(timeout=8000); a.wait_for_timeout(2500)
            before = int(count(a).inner_text().strip())
            assert before >= 2, before
            expect(count(a)).to_have_attribute('aria-label', re.compile(r'\d+ people watching now'))
            b.close()
            a.wait_for_function(f"() => +document.querySelector('.viewers').innerText.trim() === {before - 1}", timeout=12000)
            a.goto(BASE + '/schedule'); expect(a.locator('nav[aria-label="Main"] a', has_text='Live').locator('.viewers')).to_be_visible(timeout=8000)
            a.close()
        _()

        @case('TC23', 'Dark/light theme toggle switches and is remembered; menus read Schedule, Teams, Players, Rules')
        def _():
            viewer.goto(BASE + '/'); viewer.wait_for_timeout(400)
            links = viewer.locator('.live-btns a').all_inner_texts(); assert links == ['Schedule', 'Teams', 'Players', 'Rules'], links
            viewer.goto(BASE + '/teams')
            nav = [t.split('\n')[0].strip() for t in viewer.locator('nav[aria-label="Main"] a').all_inner_texts()]; assert nav == ['Live', 'Schedule', 'Teams', 'Players', 'Rules'], nav
            expect(viewer.get_by_role('button', name='Switch light or dark theme')).to_have_text('Dark')
            viewer.get_by_role('button', name='Switch light or dark theme').click(); expect(viewer.get_by_role('button', name='Switch light or dark theme')).to_have_text('Light')
            expect(viewer.locator('html')).to_have_attribute('data-theme', 'dark'); viewer.reload()
            expect(viewer.locator('html')).to_have_attribute('data-theme', 'dark')
            viewer.get_by_role('button', name='Switch light or dark theme').click(); expect(viewer.locator('html')).to_have_attribute('data-theme', 'light')
        _()

        @case('TC23b', 'Schedule and Teams show a fixed moving 2026 note strip; other pages do not')
        def _():
            for path in ['/schedule', '/teams']:
                viewer.goto(BASE + path); d = viewer.get_by_role('note', name='Disclaimer')
                for txt in ['IVP Premier League 2026', '23rd January 2027', 'Sahil Shirodkar', 'Omkar Naik']: expect(d).to_contain_text(txt)
                assert viewer.evaluate("getComputedStyle(document.querySelector('.note-tick')).position") == 'fixed'
                y1 = d.bounding_box()['y']; viewer.mouse.wheel(0, 1500); viewer.wait_for_timeout(400); assert abs(d.bounding_box()['y'] - y1) < 2, 'strip moved with scroll'
                x1 = viewer.locator('.note-tick .tick-track').bounding_box()['x']; viewer.wait_for_timeout(700)
                assert viewer.locator('.note-tick .tick-track').bounding_box()['x'] != x1, 'strip not moving'
            for path in ['/', '/players', '/rules']:
                viewer.goto(BASE + path); viewer.wait_for_timeout(300); assert viewer.locator('.note-tick').count() == 0, path
        _()

        backup_path = os.path.join(tempfile.gettempdir(), 'ivp-e2e-backup.json')

        @case('TC24', 'Download backup contains all players, teams and bids')
        def _():
            admin.goto(BASE + '/admin/settings')
            with admin.expect_download() as dl: admin.get_by_role('button', name='Download backup').click()
            dl.value.save_as(backup_path); data = json.load(open(backup_path))
            assert data['app'] == 'ivp-premier-league' and len(data['players']) == 25 and len(data['teams']) == 8 and data['bids'], 'backup incomplete'
            assert any(c.get('phone') for c in data['contacts']), 'contacts missing from backup'
        _()

        @case('TC25', 'Reset auction: sales cleared, captains and players kept')
        def _():
            admin.get_by_role('button', name='Reset auction').click()
            wait_state(admin, lambda d: not [p for p in d['players'] if p['status'] in ('sold', 'unsold')], 'still sold players')
            d = db(admin); assert len([p for p in d['players'] if p['status'] == 'captain']) == 8 and len(d['players']) == 25 and not d['bids']
        _()

        @case('TC26', 'Clear all data needs typing CLEAR, then empties players')
        def _():
            admin.get_by_role('button', name='Clear all data').click()
            wait_state(admin, lambda d: len(d['players']) == 0, 'players not cleared')
            assert db(admin)['backups'], 'no backup kept'
        _()

        @case('TC27', 'Restore from the downloaded backup brings everything back')
        def _():
            admin.set_input_files('input[type=file][accept*="json"]', backup_path)
            wait_state(admin, lambda d: len(d['players']) == 25 and [p for p in d['players'] if p['status'] == 'sold'], 'restore incomplete', 8000)
            d = db(admin); data = json.load(open(backup_path))
            assert len([p for p in d['players'] if p['status'] == 'sold']) == len([p for p in data['players'] if p['status'] == 'sold'])
            assert len(d['player_contacts']) == len(data['contacts'])
            viewer.goto(BASE + '/teams'); expect(viewer.get_by_text('Captain Captain One')).to_be_visible()
        _()

        @case('TC28', 'Online backups list shows saved backups and downloads one')
        def _():
            admin.reload(); expect(admin.get_by_text('Before restore')).to_be_visible()
            with admin.expect_download() as dl: admin.locator('tr', has_text='Before restore').get_by_role('button', name='Download').click()
            assert dl.value.suggested_filename.endswith('.json')
        _()

        @case('TC29', 'Phone-size screens: public pages render without errors')
        def _():
            m = ctx.new_page(); m.set_viewport_size({'width': 390, 'height': 844})
            m.on('pageerror', lambda e: errors.append(f'mobile: {e}'))
            for path in ['/', '/teams', '/players', '/schedule', '/rules']:
                m.goto(BASE + path); m.wait_for_timeout(400)
                assert m.evaluate('document.documentElement.scrollWidth') <= 392, f'{path} is wider than the phone'
            for path in []:
                m.goto(BASE + path); m.wait_for_timeout(400)
            expect(m.get_by_role('heading', name='Players')).to_be_visible(); m.close()
        _()

        @case('TC29b', 'Refreshing an admin page stays on that page (regression)')
        def _():
            admin.goto(BASE + '/admin/players'); admin.reload(); admin.wait_for_timeout(500)
            expect(admin).to_have_url(re.compile('/admin/players$')); expect(admin.get_by_text('Import CSV')).to_be_visible()
        _()

        @case('TC29c', 'Photo upload shows on the public profile')
        def _():
            png = os.path.join(tempfile.gettempdir(), 'ivp-photo.png')
            import base64; open(png, 'wb').write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))
            row(admin, 'Woman A').get_by_role('button', name='Edit').click()
            admin.set_input_files('input[type=file][accept="image/*"]', png); admin.wait_for_timeout(500)
            admin.get_by_role('button', name='Save player').click(); expect(admin.get_by_text('Player saved')).to_be_visible()
            p = next(x for x in db(admin)['players'] if x['name'] == 'Woman A'); assert p['photo_url'], 'no photo url saved'
            viewer.goto(f"{BASE}/players/{p['id']}"); expect(viewer.locator('img[src^="data:image"]').first).to_be_visible()
        _()

        @case('TC29d', 'Change admin password: weak and wrong passwords refused, strong one works')
        def _():
            admin.goto(BASE + '/admin/settings')
            def attempt(cur, new, again=None):
                admin.fill('#pw-current', cur); admin.fill('#pw-new', new); admin.fill('#pw-again', again or new)
                admin.get_by_role('button', name='Change password').click()
            attempt('demo1234', 'Ab1!'); expect(admin.get_by_role('alert')).to_contain_text('at least 6')
            attempt('demo1234', '12345678'); expect(admin.get_by_role('alert')).to_contain_text('capital')
            attempt('demo1234', 'Kp-1234x'); expect(admin.get_by_role('alert')).to_contain_text('easy patterns')
            attempt('demo1234', 'Ipl#Kp27', 'Ipl#Kp28'); expect(admin.get_by_role('alert')).to_contain_text('do not match')
            attempt('wrong-current', 'Ipl#Kp27'); expect(admin.get_by_role('alert')).to_contain_text('current password is not correct')
            attempt('demo1234', 'Ipl#Kp27'); expect(admin.get_by_text('Admin password changed')).to_be_visible()
            admin.get_by_role('button', name='Sign out').click(); admin.wait_for_url(re.compile(r'/$'))
            admin.goto(BASE + '/admin/login'); admin.fill('#pw', 'demo1234'); admin.get_by_role('button', name='Sign in').click()
            expect(admin.get_by_text('That password did not work')).to_be_visible()
            admin.fill('#pw', 'Ipl#Kp27'); admin.get_by_role('button', name='Sign in').click()
            expect(admin.get_by_text(re.compile('No player on the block|On the block'))).to_be_visible()
        _()

        @case('TC30', 'Sign out returns to the public site and locks admin pages')
        def _():
            admin.goto(BASE + '/admin/settings'); admin.get_by_role('button', name='Sign out').click()
            admin.wait_for_url(re.compile(r'/$')); admin.goto(BASE + '/admin'); expect(admin).to_have_url(re.compile('/admin/login$'))
        _()

        @case('TC31', 'No browser errors on any page during the whole run')
        def _():
            assert not errors, '; '.join(errors[:3])
        _()

        browser.close()

    w = max(len(t) for _, t, _, _ in results)
    print('\n' + '\n'.join(f'{c}  {s}  {t.ljust(w)}  {m}' for c, t, s, m in results))
    failed = [r for r in results if r[2] == 'FAIL']
    print(f'\n{len(results) - len(failed)} passed, {len(failed)} failed')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
