"""Verify in a real browser:
A) compatible MP4  -> thumbnail captured with NO /api/videos/transcode call
B) incompatible AVI -> transcode runs, progress bar shows, warning message absent
"""
import sys, json
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:3000'
RESULTS = {}

def log(msg):
    print(msg, flush=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    transcode_requests = []
    page.on('request', lambda req: transcode_requests.append(req.url) if '/api/videos/transcode' in req.url else None)
    console_errors = []
    page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)

    # 1) Login
    page.goto(BASE + '/login', wait_until='networkidle')
    page.fill('#email', 'admin@ctvarchive.local')
    page.fill('#password', 'Asdfasdf123')
    page.click('button[type=submit]')
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(1500)
    log('1) logged in, url=' + page.url)

    # 2) Dashboard (MediaGrid)
    page.goto(BASE + '/dashboard', wait_until='networkidle')
    page.wait_for_timeout(2000)
    edit_buttons = page.locator('button[aria-label="Edit project"]')
    n = edit_buttons.count()
    log('2) edit buttons found: ' + str(n))
    if n == 0:
        page.screenshot(path='/tmp/dash.png', full_page=True)
        log('   NO EDIT BUTTONS — screenshot at /tmp/dash.png, url=' + page.url)
        browser.close()
        sys.exit(2)
    edit_buttons.first.click()
    page.wait_for_timeout(800)

    # Switch to Create Thumbnail tab
    tab = page.locator('button', has_text='Create Thumbnail').first
    tab.click()
    page.wait_for_timeout(400)

    # ---- TEST A: compatible H.264 MP4 ----
    transcode_requests.clear()
    file_input = page.locator('input[type=file]').first
    file_input.set_input_files('/tmp/browser_good.mp4')
    # wait for preview video or capture button to become enabled
    page.wait_for_selector('button:has-text("Capture Thumbnail")', timeout=15000)
    page.wait_for_timeout(1500)
    capture = page.locator('button:has-text("Capture Thumbnail")').first
    log('A) compatible: capture button enabled=' + str(capture.is_enabled()) +
        ', transcode requests=' + str(len(transcode_requests)))
    RESULTS['A_compatible_transcode_calls'] = len(transcode_requests)

    capture.click()
    page.wait_for_timeout(1200)
    preview_imgs = page.locator('img[src^="data:image/png"]')
    RESULTS['A_thumbnail_preview'] = preview_imgs.count() > 0
    log('A) compatible: thumbnail preview visible=' + str(RESULTS['A_thumbnail_preview']))
    page.screenshot(path='/tmp/thumb_compatible.png')

    # ---- TEST B: incompatible AVI ----
    transcode_requests.clear()
    file_input.set_input_files('/tmp/browser_bad.avi')
    page.wait_for_timeout(2500)  # allow compatibility check + transcode start
    log('B) incompatible: transcode requests=' + str(len(transcode_requests)))
    RESULTS['B_incompatible_transcode_calls'] = len(transcode_requests)
    body_text = page.inner_text('body')
    RESULTS['B_warning_message_present'] = 'not browser-compatible' in body_text
    log('B) warning message present=' + str(RESULTS['B_warning_message_present']))
    RESULTS['B_progress_bar_visible'] = page.locator('text=Preparing video for browser playback').count() > 0 or page.locator('text=Transcoding').count() > 0
    log('B) progress bar visible=' + str(RESULTS['B_progress_bar_visible']))

    # wait for transcode to finish and preview to load
    page.wait_for_selector('button:has-text("Capture Thumbnail")', timeout=30000)
    page.wait_for_timeout(1500)
    cap2 = page.locator('button:has-text("Capture Thumbnail")').first
    RESULTS['B_capture_after_transcode'] = cap2.is_enabled()
    log('B) capture enabled after transcode=' + str(RESULTS['B_capture_after_transcode']))
    page.screenshot(path='/tmp/thumb_incompatible.png')

    log('console errors: ' + json.dumps(console_errors[:5]))
    log('RESULTS=' + json.dumps(RESULTS))
    browser.close()
