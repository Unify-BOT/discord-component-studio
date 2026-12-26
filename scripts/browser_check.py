import argparse, os,json,threading,statistics
from pathlib import Path
parser=argparse.ArgumentParser(description="実ブラウザでの動作確認と連続入力の負荷測定")
parser.add_argument("--screenshot", action="store_true", help="説明用の見本画像を更新")
args=parser.parse_args()
os.chdir(Path(__file__).resolve().parents[1])
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(("127.0.0.1",0),H); threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
 try: b=p.chromium.launch(channel="chrome",headless=True)
 except Exception: b=p.chromium.launch(headless=True)
 pg=b.new_page(viewport={"width":1280,"height":900},accept_downloads=True)
 errors=[];pg.on("pageerror",lambda e:errors.append(str(e)));pg.on("dialog",lambda d:d.accept())
 pg.goto(f"http://127.0.0.1:{s.server_port}/"); pg.wait_for_selector("#tree .block")
 assert pg.locator("#download").is_enabled()
 if args.screenshot: pg.screenshot(path="docs/screenshot.png",animations="disabled")
 pg.locator("#preset").select_option("rules")
 pg.locator("#tree textarea").first.fill("**Test content**")
 pg.wait_for_function("document.querySelector('#preview-content').innerText.includes('Test content')")
 pg.locator("#theme").click();assert "light" in pg.locator("#preview").get_attribute("class")
 pg.locator("#import").click();pg.locator("#import-text").fill('{"flags":32768,"components":[{"type":10,"content":"<img src=x onerror=alert(1)>"}]}')
 pg.locator("#import-apply").click()
 assert pg.locator("#preview-content img").count()==0
 assert "<img" in pg.locator("#preview-content").inner_text()
 pg.locator("#import").click();pg.locator("#import-text").fill('{"flags":0,"components":[]}')
 pg.locator("#import-apply").click();assert pg.locator("#import-error").inner_text();pg.keyboard.press("Escape")
 pg.locator("#add-top button").first.click()
 assert pg.locator("#tree > .block").count()==2
 assert pg.evaluate("document.activeElement.closest('.block')===document.querySelectorAll('#tree > .block')[1]")
 pg.locator("#tree > .block").nth(1).locator("button").first.click()
 assert pg.evaluate("document.activeElement.closest('.block')===document.querySelectorAll('#tree > .block')[0]")
 pg.locator("#tree textarea").first.fill("download latest")
 with pg.expect_download() as info:pg.locator("#download").click()
 with open(info.value.path(),encoding="utf-8") as file:assert json.load(file)["components"][0]["content"]=="download latest"
 pg.reload();assert pg.locator("#tree > .block").count()==2
 assert pg.locator("#tree textarea").first.input_value()=="download latest"
 for width in [320,390,768,1280]:
  pg.set_viewport_size({"width":width,"height":900});assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
  if width<=768:assert pg.locator(".jump-nav").is_visible()
 assert not errors,errors
 print("BROWSER PASS: default, preset, live edit, theme, safe import, invalid import, add/focus, reorder/focus, latest download, restore, responsive 320/390/768/1280, mobile nav, no JS errors")
 payload={"flags":32768,"components":[{"type":10,"content":"text "+str(i)+" "+("**Data** "*9)} for i in range(39)]}
 pg.locator("#import").click(); pg.locator("#import-text").fill(json.dumps(payload)); pg.locator("#import-apply").click()
 assert pg.locator("#tree > .block").count()==39
 result=pg.evaluate("""async()=>{let el=document.querySelector('#tree textarea');let runs=[];let original=el.value;for(let j=0;j<9;j++){let start=performance.now();for(let i=0;i<30;i++){el.value=original+' '+i;el.dispatchEvent(new Event('input',{bubbles:true}));}let dispatch=performance.now()-start;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));runs.push([dispatch,performance.now()-start]);}return runs}""")
 print(json.dumps(result));print("medians",statistics.median(x[0] for x in result),statistics.median(x[1] for x in result));assert pg.locator("#preview-content").inner_text().startswith("text 0")
 b.close()
s.shutdown()
