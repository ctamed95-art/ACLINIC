from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parents[1]
css=(p/'src/index.css').read_text().replace('@tailwind base;','').replace('@tailwind components;','').replace('@tailwind utilities;','')
# Tailwind preflight sets border-box; this isolated test uses actual authored card CSS and representative markup.
css='*{box-sizing:border-box}body{margin:0}h3,p{margin:0}button{font:inherit;border:0}'+css
services=[('Dermaplaning','', '120 Bs'),('Esperma de salmón + ácido hialurónico','Tratamiento de revitalización facial con descripción de varias líneas para comprobar la alineación.', '480 Bs'),('Mesoterapia en cóctel','', '250 – 550 Bs'),('Limpieza facial profunda','', '200 Bs'),('Consulta médica','', 'A consultar'),('Bioestimulador de colágeno','', '3.500 Bs')]
markup=''.join(f'<article class="clinic-card clinic-service-card"><div class="clinic-service-copy"><h3>{n}</h3><p class="clinic-muted">{d}</p></div><div class="clinic-service-footer"><div class="clinic-service-duration clinic-muted"><span>Duración por confirmar</span></div><div class="clinic-service-price"><span class="clinic-label">Precio</span><strong>{v}</strong></div><button class="clinic-button clinic-service-cta">Solicitar cita</button></div></article>' for n,d,v in services)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1440,768,390,320):
  page=b.new_page(viewport={'width':width,'height':1000})
  page.set_content(f'<style>{css}</style><main class="clinic-shell"><div class="clinic-service-grid">{markup}</div></main>')
  r=page.evaluate('''()=>Array.from(document.querySelectorAll('.clinic-service-card')).map(c=>{let a=c.getBoundingClientRect(),p=c.querySelector('.clinic-service-price').getBoundingClientRect(),b=c.querySelector('button').getBoundingClientRect();return {top:a.top,height:a.height,price:p.top-a.top,button:b.top-a.top,right:a.right}})''')
  assert max(v['height'] for v in r)-min(v['height'] for v in r)<1, r
  assert max(v['price'] for v in r)-min(v['price'] for v in r)<1,r
  assert max(v['button'] for v in r)-min(v['button'] for v in r)<1,r
  assert max(v['right'] for v in r)<=width,r
  print(f'OK {width}px: 6 cartões, alturas iguais, preço e CTA alinhados, sem overflow dos cartões.')
  page.close()
 b.close()
