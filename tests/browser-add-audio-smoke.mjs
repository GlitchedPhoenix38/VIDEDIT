// Real browser/WASM regression using generated synthetic media only.
// Start a loopback Vite server; use VIDEDIT_CHROMIUM to select installed Chrome,
// VIDEDIT_TEST_URL for the local URL and VIDEDIT_TEST_DIR to retain artifacts.
import { chromium } from 'playwright'
import { join, resolve, dirname, basename } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'

const url = new URL(process.env.VIDEDIT_TEST_URL || 'http://127.0.0.1:5173/')
assert.equal(url.protocol, 'http:')
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname), 'Use a loopback-only app')
const parent = process.env.VIDEDIT_TEST_DIR || tmpdir()
mkdirSync(parent, { recursive: true })
const fixture = mkdtempSync(join(parent, 'videdit-browser-'))
const downloads = join(fixture, 'downloads')
mkdirSync(downloads)
const evidence = { console: [], pageErrors: [], failedRequests: [], externalResponses: [], steps: [] }

function run(binary, args) {
  const result = spawnSync(binary, args, { timeout: 30000, maxBuffer: 2 * 1024 * 1024, windowsHide: true })
  assert.equal(result.status, 0, binary + ': ' + (result.stderr?.toString() || result.error))
  return result.stdout
}

let context
let page
try {
  run('ffmpeg', ['-v','error','-f','lavfi','-i','color=c=blue:s=160x96:r=30:d=2',
    '-c:v','libx264','-threads','1','-pix_fmt','yuv420p','-an',join(fixture,'video.mp4')])
  run('ffmpeg', ['-v','error','-f','lavfi','-i','color=c=blue:s=160x96:r=30:d=2',
    '-f','lavfi','-i','sine=frequency=330:duration=0.4','-c:v','libx264','-threads','1',
    '-pix_fmt','yuv420p','-c:a','aac',join(fixture,'video-original.mp4')])
  for (const [name, duration] of [['short','0.65'],['long','3.5']]) {
    run('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=440:duration='+duration,join(fixture,name+'.wav')])
  }
  await writeFile(join(fixture,'invalid.mp4'),'not media')
  await writeFile(join(fixture,'invalid.wav'),'not media')

  context = await chromium.launchPersistentContext(join(fixture, 'profile'), {
    executablePath: process.env.VIDEDIT_CHROMIUM || undefined,
    headless: true, args: ['--disable-gpu'], acceptDownloads: true,
    downloadsPath: downloads, viewport: { width: 1280, height: 900 },
  })
  page = context.pages()[0] ?? await context.newPage()
  page.on('console', msg => {
    if (['warning','error'].includes(msg.type())) evidence.console.push({ type: msg.type(), text: msg.text().slice(0,500) })
  })
  page.on('pageerror', err => evidence.pageErrors.push(String(err).slice(0,500)))
  page.on('requestfailed', request => evidence.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }))
  page.on('response', response => {
    if (!response.url().startsWith(url.origin+'/')) evidence.externalResponses.push({ status: response.status(), url: response.url() })
  })
  await page.goto(url.href, { waitUntil:'domcontentloaded', timeout:30000 })
  await page.getByRole('button',{name:'Quick Tools'}).click()
  await page.getByRole('button',{name:/Add Audio to Video/}).click()
  const workflow = page.locator('.add-audio-workflow')
  await workflow.waitFor({state:'visible'})
  await page.waitForFunction(() => {
    const root = document.querySelector('.add-audio-workflow')
    return root && (!root.querySelector('.init-status') || root.querySelector('.error-text'))
  }, undefined, {timeout:120000})
  assert.equal(await workflow.locator('.error-text').count(),0, 'WASM initialization failed')
  evidence.steps.push('Real WASM initialized')
  await workflow.locator('#add-audio-video-input').setInputFiles(join(fixture,'invalid.mp4'))
  await workflow.locator('[role=alert]').waitFor({state:'visible'})
  assert.match(await workflow.locator('[role=alert]').textContent(), /Failed to probe|does not contain video/)
  evidence.steps.push('Invalid video has visible error')

  const cases = [
    { name:'trim', audio:'short.wav', behavior:'trim', shorter:true, mix:false, late:false },
    { name:'keep', audio:'long.wav', behavior:'keep-video', shorter:false, mix:false, late:true },
    { name:'loop', audio:'short.wav', behavior:'loop', shorter:true, mix:false, late:true },
    { name:'mix-loop', audio:'short.wav', behavior:'loop', shorter:true, mix:true, late:true },
  ]
  for (const c of cases) {
    await workflow.locator('#add-audio-video-input').setInputFiles(join(fixture,c.mix?'video-original.mp4':'video.mp4'))
    await workflow.locator('#add-audio-audio-input').waitFor({state:'attached',timeout:120000})
    if (c.name === 'trim') {
      await workflow.locator('#add-audio-audio-input').setInputFiles(join(fixture,'invalid.wav'))
      await workflow.locator('[role=alert]').waitFor({state:'visible'})
      assert.match(await workflow.locator('[role=alert]').textContent(), /Failed to probe|does not contain audio/)
      evidence.steps.push('Invalid audio has visible error')
    }
    await workflow.locator('#add-audio-audio-input').setInputFiles(join(fixture,c.audio))
    await workflow.locator('.configure-step').waitFor({state:'visible',timeout:120000})
    const options=await workflow.locator('.duration-behavior option').allTextContents()
    assert.equal(options.some(option=>option.includes('Loop audio')), c.shorter)
    const mismatch=await workflow.locator('.duration-mismatch').textContent()
    assert.match(mismatch,c.shorter?/shorter/:/longer/)
    if(c.mix) await workflow.locator('input[name="audio-mode"]').nth(1).check()
    else await workflow.locator('input[name="audio-mode"]').nth(0).check()
    await workflow.locator('.duration-behavior select').selectOption(c.behavior)
    await workflow.getByRole('button',{name:'Add Audio to Video',exact:true}).click()
    await page.waitForFunction(()=>{
      const root=document.querySelector('.add-audio-workflow')
      return root&&(root.querySelector('.complete-step')||root.querySelector('.error-step'))
    },undefined,{timeout:120000})
    assert.equal(await workflow.locator('.complete-step').count(),1, 'Export failed: '+await workflow.innerText())
    const [download]=await Promise.all([
      page.waitForEvent('download'),
      workflow.getByRole('button',{name:'Download',exact:true}).click(),
    ])
    const output=join(fixture,c.name+'.mp4')
    await download.saveAs(output)
    const data=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type,duration,nb_frames:format=duration','-of','json',output]).toString())
    const video=data.streams.find(s=>s.codec_type==='video')
    const audio=data.streams.find(s=>s.codec_type==='audio')
    assert.equal(video.nb_frames,'60')
    assert.equal(Number(video.duration),2)
    assert.ok(Math.abs(Number(data.format.duration)-2)<0.05)
    assert.ok(Math.abs(Number(audio.duration)-2)<0.05)
    const sample=run('ffmpeg',['-v','error','-ss','1.6','-i',output,'-t','0.2','-map','0:a:0','-ac','1','-f','f32le','pipe:1'])
    let sum=0
    for(let i=0;i+4<=sample.length;i+=4)sum+=sample.readFloatLE(i)**2
    const lateRms=Math.sqrt(sum/(sample.length/4))
    assert.ok(c.late?lateRms>0.01:lateRms<0.001)
    evidence.steps.push({case:c.name,data,lateRms,mismatch,options})
    await page.screenshot({path:join(fixture,c.name+'.png')})
    await workflow.getByRole('button',{name:'Process Another'}).click()
  }
  console.log('Real browser WASM export regression passed')
} catch(err) {
  evidence.error = String(err)
  if(page) {
    evidence.panel=await page.locator('.add-audio-workflow').innerText({timeout:2000}).catch(()=>null)
    await page.screenshot({path:join(fixture,'failure.png')}).catch(()=>{})
  }
  console.error(String(err))
  process.exitCode=1
} finally {
  await writeFile(join(fixture,'evidence.json'),JSON.stringify(evidence,null,2))
  console.log(JSON.stringify(evidence,null,2))
  if(context) await context.close()
  if(process.env.VIDEDIT_TEST_DIR) console.log('Retained synthetic QA artifacts: '+fixture)
  else {
    assert.equal(dirname(resolve(fixture)),resolve(parent))
    assert.ok(basename(fixture).startsWith('videdit-browser-'))
    rmSync(fixture,{recursive:true,force:true})
  }
}

