import { test, expect } from '@playwright/test'
import * as fs from 'fs'
import * as path from 'path'

const TEST_MEDIA_DIR = '/run/media/abdullah/ABDULLAH/Important/projects/VIDEDIT/test-media'

test.describe('VIDEDIT Media Tools QA', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173/')
    await page.waitForLoadState('networkidle')
    // Wait for FFmpeg to initialize - this can take a while
    await page.waitForTimeout(10000)
  })

  test.setTimeout(600000)

  test('Video → Audio: MP3 extraction from video with audio', async ({ page }) => {
    // Open Quick Tools
    await page.click('button:has-text("Quick Tools")')
    await page.waitForSelector('.quick-tools-panel')
    
    // Click Video → Audio
    await page.click('button:has-text("Video → Audio")')
    await page.waitForSelector('.video-to-audio-workflow')
    
    // Select video file
    const fileInput = page.locator('input#video-input')
    await fileInput.setInputFiles(path.join(TEST_MEDIA_DIR, 'video_with_audio.mp4'))
    
    // Wait for metadata to load - FFmpeg init + probe can take 60+ seconds
    // First check if we're still on select step or if there's an error
    await page.waitForTimeout(5000)
    const selectStep = await page.locator('.select-step').count()
    const configureStep = await page.locator('.configure-step').count()
    const errorStep = await page.locator('.error-step').count()
    console.log('Step counts:', { selectStep, configureStep, errorStep })
    
    // Check for any error messages
    const errorText = await page.locator('.error-text').textContent()
    if (errorText) console.log('Error text:', errorText)
    
    // Wait for metadata to load - FFmpeg init + probe can take 60+ seconds
    await page.waitForSelector('.metadata-panel', { timeout: 300000 })
    
    // Verify metadata shows audio present
    await expect(page.locator('.metadata-item:has-text("Audio Present") .value')).toHaveText('Yes')
    
    // Select MP3 format
    await page.click('.format-option:has-text("MP3")')
    
    // Extract audio
    await page.click('button:has-text("Extract Audio")')
    
    // Wait for processing to complete
    await page.waitForSelector('.complete-step', { timeout: 300000 })
    
    // Verify success
    await expect(page.locator('.complete-step h3')).toHaveText('Extraction Complete')
    
    // Download would happen here - we can't easily test in headless
    console.log('Video → Audio MP3: PASS')
  })

  test('Video → Audio: Video without audio shows error', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    await page.waitForLoadState('networkidle')
    
    await page.click('button:has-text("Quick Tools")')
    await page.waitForSelector('.quick-tools-panel')
    await page.click('button:has-text("Video → Audio")')
    await page.waitForSelector('.video-to-audio-workflow')
    
    const fileInput = page.locator('input#video-input')
    await fileInput.setInputFiles(path.join(TEST_MEDIA_DIR, 'video_no_audio.mp4'))
    
    await page.waitForSelector('.metadata-panel', { timeout: 300000 })
    
    // Should show warning about no audio
    await expect(page.locator('.warning-banner')).toContainText('no audio track')
    
    // Extract button should be disabled
    const extractBtn = page.locator('button:has-text("Extract Audio")')
    await expect(extractBtn).toBeDisabled()
    
    console.log('Video → Audio no audio error: PASS')
  })

  test('Video Merger: 2 videos with different resolutions (scale strategy)', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    await page.waitForLoadState('networkidle')
    
    await page.click('button:has-text("Quick Tools")')
    await page.waitForSelector('.quick-tools-panel')
    await page.click('button:has-text("Video Merger")')
    await page.waitForSelector('.video-merger-workflow')
    
    const fileInput = page.locator('input#video-merger-input')
    await fileInput.setInputFiles([
      path.join(TEST_MEDIA_DIR, 'video_with_audio.mp4'),
      path.join(TEST_MEDIA_DIR, 'video_1080p.mp4')
    ])
    
    await page.waitForSelector('.configure-step', { timeout: 300000 })
    
    // Verify both videos shown
    await expect(page.locator('.sequence-item')).toHaveCount(2)
    
    // Select Scale & Pad strategy (default)
    await page.click('.format-option:has-text("Scale & Pad")')
    
    // Merge
    await page.click('button:has-text("Merge Videos")')
    
    await page.waitForSelector('.complete-step', { timeout: 300000 })
    
    await expect(page.locator('.complete-step h3')).toHaveText('Merge Complete')
    
    console.log('Video Merger 2 videos scale: PASS')
  })

  test('Video Merger: 3 videos', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    await page.waitForLoadState('networkidle')
    
    await page.click('button:has-text("Quick Tools")')
    await page.waitForSelector('.quick-tools-panel')
    await page.click('button:has-text("Video Merger")')
    await page.waitForSelector('.video-merger-workflow')
    
    const fileInput = page.locator('input#video-merger-input')
    await fileInput.setInputFiles([
      path.join(TEST_MEDIA_DIR, 'video_with_audio.mp4'),
      path.join(TEST_MEDIA_DIR, 'video_no_audio.mp4'),
      path.join(TEST_MEDIA_DIR, 'video_1080p.mp4')
    ])
    
    await page.waitForSelector('.configure-step', { timeout: 300000 })
    
    // Verify 3 videos shown
    await expect(page.locator('.sequence-item')).toHaveCount(3)
    
    // Select Scale & Pad strategy
    await page.click('.format-option:has-text("Scale & Pad")')
    
    // Merge
    await page.click('button:has-text("Merge Videos")')
    
    await page.waitForSelector('.complete-step', { timeout: 300000 })
    
    await expect(page.locator('.complete-step h3')).toHaveText('Merge Complete')
    
    console.log('Video Merger 3 videos: PASS')
  })

  test('Mute Video: removes audio track', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    await page.waitForLoadState('networkidle')
    
    await page.click('button:has-text("Quick Tools")')
    await page.waitForSelector('.quick-tools-panel')
    await page.click('button:has-text("Mute Video")')
    await page.waitForSelector('.mute-video-workflow')
    
    const fileInput = page.locator('input#mute-video-input')
    await fileInput.setInputFiles(path.join(TEST_MEDIA_DIR, 'video_with_audio.mp4'))
    
    await page.waitForSelector('.configure-step', { timeout: 300000 })
    
    // Verify audio present shown
    await expect(page.locator('.metadata-item:has-text("Audio Present") .value')).toHaveText('Yes')
    
    // Mute video
    await page.click('button:has-text("Mute Video")')
    
    await page.waitForSelector('.complete-step', { timeout: 300000 })
    
    await expect(page.locator('.complete-step h3')).toHaveText('Mute Complete')
    
    console.log('Mute Video: PASS')
  })

  test('Add Audio to Video: Replace mode', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    await page.waitForLoadState('networkidle')
    
    await page.click('button:has-text("Quick Tools")')
    await page.waitForSelector('.quick-tools-panel')
    await page.click('button:has-text("Add Audio to Video")')
    await page.waitForSelector('.add-audio-workflow')
    
    // Select video
    const videoInput = page.locator('input#add-audio-video-input')
    await videoInput.setInputFiles(path.join(TEST_MEDIA_DIR, 'video_with_audio.mp4'))
    
    await page.waitForSelector('.select-step:has-text("Select Audio File")', { timeout: 300000 })
    
    // Select audio
    const audioInput = page.locator('input#add-audio-audio-input')
    await audioInput.setInputFiles(path.join(TEST_MEDIA_DIR, 'audio_short.m4a'))
    
    await page.waitForSelector('.configure-step', { timeout: 300000 })
    
    // Select Replace mode (default)
    await page.click('input[value="replace"]')
    
    // Add audio
    await page.click('button:has-text("Add Audio to Video")')
    
    await page.waitForSelector('.complete-step', { timeout: 300000 })
    
    await expect(page.locator('.complete-step h3')).toHaveText('Operation Complete')
    
    console.log('Add Audio Replace: PASS')
  })

  test('Add Audio to Video: Mix mode', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    await page.waitForLoadState('networkidle')
    
    await page.click('button:has-text("Quick Tools")')
    await page.waitForSelector('.quick-tools-panel')
    await page.click('button:has-text("Add Audio to Video")')
    await page.waitForSelector('.add-audio-workflow')
    
    const videoInput = page.locator('input#add-audio-video-input')
    await videoInput.setInputFiles(path.join(TEST_MEDIA_DIR, 'video_with_audio.mp4'))
    
    await page.waitForSelector('.select-step:has-text("Select Audio File")', { timeout: 300000 })
    
    const audioInput = page.locator('input#add-audio-audio-input')
    await audioInput.setInputFiles(path.join(TEST_MEDIA_DIR, 'audio_short.m4a'))
    
    await page.waitForSelector('.configure-step', { timeout: 300000 })
    
    // Select Mix mode
    await page.click('input[value="mix"]')
    
    // Set volumes
    await page.fill('input[type="range"]:nth-of-type(1)', '0.5')
    await page.fill('input[type="range"]:nth-of-type(2)', '0.8')
    
    // Add audio
    await page.click('button:has-text("Add Audio to Video")')
    
    await page.waitForSelector('.complete-step', { timeout: 300000 })
    
    await expect(page.locator('.complete-step h3')).toHaveText('Operation Complete')
    
    console.log('Add Audio Mix: PASS')
  })

  test('Add Audio to Video: Loop audio (short audio, long video)', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    await page.waitForLoadState('networkidle')
    
    await page.click('button:has-text("Quick Tools")')
    await page.waitForSelector('.quick-tools-panel')
    await page.click('button:has-text("Add Audio to Video")')
    await page.waitForSelector('.add-audio-workflow')
    
    const videoInput = page.locator('input#add-audio-video-input')
    await videoInput.setInputFiles(path.join(TEST_MEDIA_DIR, 'video_with_audio.mp4')) // 3s video
    
    await page.waitForSelector('.select-step:has-text("Select Audio File")', { timeout: 300000 })
    
    const audioInput = page.locator('input#add-audio-audio-input')
    await audioInput.setInputFiles(path.join(TEST_MEDIA_DIR, 'audio_short.m4a')) // 1s audio
    
    await page.waitForSelector('.configure-step', { timeout: 300000 })
    
    // Select Loop audio option
    await page.selectOption('select', 'loop')
    
    // Add audio
    await page.click('button:has-text("Add Audio to Video")')
    
    await page.waitForSelector('.complete-step', { timeout: 300000 })
    
    await expect(page.locator('.complete-step h3')).toHaveText('Operation Complete')
    
    console.log('Add Audio Loop: PASS')
  })

  test('Cancellation: Video → Audio', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    await page.waitForLoadState('networkidle')
    
    await page.click('button:has-text("Quick Tools")')
    await page.waitForSelector('.quick-tools-panel')
    await page.click('button:has-text("Video → Audio")')
    await page.waitForSelector('.video-to-audio-workflow')
    
    const fileInput = page.locator('input#video-input')
    await fileInput.setInputFiles(path.join(TEST_MEDIA_DIR, 'video_with_audio.mp4'))
    
    await page.waitForSelector('.metadata-panel', { timeout: 300000 })
    
    // Start extraction
    await page.click('button:has-text("Extract Audio")')
    
    // Wait for processing to start
    await page.waitForSelector('.processing-step', { timeout: 10000 })
    
    // Cancel
    await page.click('button:has-text("Cancel")')
    
    // Should return to configure step
    await page.waitForSelector('.configure-step', { timeout: 10000 })
    
    console.log('Cancellation Video → Audio: PASS')
  })

  test('Cancellation: Video Merger', async ({ page }) => {
    await page.goto('http://localhost:5173/')
    await page.waitForLoadState('networkidle')
    
    await page.click('button:has-text("Quick Tools")')
    await page.waitForSelector('.quick-tools-panel')
    await page.click('button:has-text("Video Merger")')
    await page.waitForSelector('.video-merger-workflow')
    
    const fileInput = page.locator('input#video-merger-input')
    await fileInput.setInputFiles([
      path.join(TEST_MEDIA_DIR, 'video_with_audio.mp4'),
      path.join(TEST_MEDIA_DIR, 'video_1080p.mp4')
    ])
    
    await page.waitForSelector('.configure-step', { timeout: 300000 })
    
    await page.click('button:has-text("Merge Videos")')
    
    await page.waitForSelector('.processing-step', { timeout: 10000 })
    
    await page.click('button:has-text("Cancel")')
    
    await page.waitForSelector('.configure-step', { timeout: 10000 })
    
    console.log('Cancellation Video Merger: PASS')
  })
})