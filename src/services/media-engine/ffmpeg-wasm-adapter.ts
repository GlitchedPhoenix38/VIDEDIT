import type {
  MediaEngine,
  MediaEngineCapabilities,
  MediaEngineError,
  MediaErrorCode,
  MediaMetadata,
  MediaStream,
  ProbeResult,
  VideoToAudioRequest,
  VideoToAudioResult,
  VideoMergerRequest,
  VideoMergerResult,
  MuteVideoRequest,
  MuteVideoResult,
  AddAudioToVideoRequest,
  AddAudioToVideoResult,
  ProcessingProgress,
  CheckVideoCompatibilityRequest,
  VideoCompatibilityCheck,
} from '../../entities/media'

const FFMPEG_CORE_URL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js'

class FFmpegWasmEngine implements MediaEngine {
  private ffmpeg: any = null
  private initialized = false
  private initializing: Promise<void> | null = null

  getCapabilities(): MediaEngineCapabilities {
    return {
      canExtractAudio: true,
      canMergeVideos: true,
      canMuteVideo: true,
      canAddAudioToVideo: true,
      supportedAudioOutputFormats: [
        { id: 'mp3', label: 'MP3', extension: 'mp3', mimeType: 'audio/mpeg', supported: true },
        { id: 'wav', label: 'WAV', extension: 'wav', mimeType: 'audio/wav', supported: true },
        { id: 'm4a', label: 'M4A (AAC)', extension: 'm4a', mimeType: 'audio/mp4', supported: true },
      ],
      requiresInitialization: true,
    }
  }

  async initialize(): Promise<void> {
    if (this.initialized) return
    if (this.initializing) return this.initializing

    this.initializing = (async () => {
      try {
        const { FFmpeg } = await import('@ffmpeg/ffmpeg')
        const { toBlobURL } = await import('@ffmpeg/util')

        this.ffmpeg = new FFmpeg()

        await toBlobURL(FFMPEG_CORE_URL, 'text/javascript')

        await this.ffmpeg.load()

        this.initialized = true
      } catch (error) {
        this.initialized = false
        this.initializing = null
        throw this.createError('FFMPEG_INIT_FAILED', 'Failed to initialize FFmpeg WASM', String(error))
      }
    })()

    return this.initializing
  }

  async terminate(): Promise<void> {
    if (this.ffmpeg) {
      this.ffmpeg.terminate()
      this.ffmpeg = null
      this.initialized = false
      this.initializing = null
    }
  }

  private createError(code: MediaErrorCode, message: string, details?: string): MediaEngineError {
    const error = new Error(message) as MediaEngineError
    error.code = code
    error.details = details
    return error
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      await this.initialize()
    }
  }

  private mapStream(stream: any): MediaStream {
    return {
      index: stream.index,
      codecName: stream.codec_name,
      codecLongName: stream.codec_long_name,
      profile: stream.profile,
      width: stream.width,
      height: stream.height,
      duration: stream.duration ? parseFloat(stream.duration) : undefined,
      bitRate: stream.bit_rate ? parseInt(stream.bit_rate, 10) : undefined,
      sampleRate: stream.sample_rate ? parseInt(stream.sample_rate, 10) : undefined,
      channels: stream.channels,
      channelLayout: stream.channel_layout,
      sampleFormat: stream.sample_fmt,
      frameRate: stream.r_frame_rate,
      pixFormat: stream.pix_fmt,
      tags: stream.tags,
    }
  }

  async probe(file: File): Promise<ProbeResult> {
    await this.ensureInitialized()

    const inputName = `input_${Date.now()}${this.getExtension(file.name)}`
    const outputName = `probe_${Date.now()}.json`

    try {
      const { fetchFile } = await import('@ffmpeg/util')
      await this.ffmpeg.writeFile(inputName, await fetchFile(file))

      await this.ffmpeg.ffprobe([
        '-v', 'error',
        '-i', inputName,
        '-show_streams',
        '-show_format',
        '-print_format', 'json',
        outputName
      ])

      const probeData = JSON.parse(await this.ffmpeg.readFile(outputName, 'utf8'))

      await this.ffmpeg.deleteFile(inputName)
      await this.ffmpeg.deleteFile(outputName)

      const format = probeData.format
      const streams = probeData.streams.map(this.mapStream.bind(this))
      const videoStreams = streams.filter((s: MediaStream) => s.codecName && ['h264', 'hevc', 'vp8', 'vp9', 'av1', 'mpeg4', 'mpeg2video', 'prores', 'dnxhd'].includes(s.codecName.toLowerCase()))
      const audioStreams = streams.filter((s: MediaStream) => s.codecName && ['aac', 'mp3', 'pcm_s16le', 'pcm_s24le', 'flac', 'vorbis', 'opus', 'ac3', 'eac3'].includes(s.codecName.toLowerCase()))

      const metadata: MediaMetadata = {
        filename: file.name,
        formatName: format.format_name,
        formatLongName: format.format_long_name,
        duration: format.duration ? parseFloat(format.duration) : 0,
        size: format.size ? parseInt(format.size, 10) : file.size,
        bitRate: format.bit_rate ? parseInt(format.bit_rate, 10) : 0,
        streams,
        videoStreams,
        audioStreams,
        hasAudio: audioStreams.length > 0,
        hasVideo: videoStreams.length > 0,
      }

      return { metadata }
    } catch (error) {
      throw this.createError('CORRUPTED_MEDIA', 'Failed to probe media file', String(error))
    }
  }

  async checkVideoCompatibility(request: CheckVideoCompatibilityRequest): Promise<VideoCompatibilityCheck> {
    const mismatches: string[] = []
    const videoFiles = request.videoFiles
    
    if (videoFiles.length < 2) {
      return {
        compatible: true,
        mismatches: [],
        recommendedStrategy: 'none'
      }
    }

    // Probe all videos if not already probed
    const metadatas: MediaMetadata[] = []
    for (const vf of videoFiles) {
      if (vf.metadata) {
        metadatas.push(vf.metadata)
      } else {
        const probeResult = await this.probe(vf.file)
        metadatas.push(probeResult.metadata)
      }
    }

    const first = metadatas[0]
    const firstVideo = first.videoStreams[0]
    const firstAudio = first.audioStreams[0]

    for (let i = 1; i < metadatas.length; i++) {
      const meta = metadatas[i]
      const video = meta.videoStreams[0]
      const audio = meta.audioStreams[0]

      if (video && firstVideo) {
        if (video.codecName !== firstVideo.codecName) {
          mismatches.push(`Video ${i + 1}: Different codec (${video.codecName} vs ${firstVideo.codecName})`)
        }
        if (video.width !== firstVideo.width || video.height !== firstVideo.height) {
          mismatches.push(`Video ${i + 1}: Different resolution (${video.width}×${video.height} vs ${firstVideo.width}×${firstVideo.height})`)
        }
        if (video.frameRate !== firstVideo.frameRate) {
          mismatches.push(`Video ${i + 1}: Different frame rate (${video.frameRate} vs ${firstVideo.frameRate})`)
        }
        if (video.pixFormat !== firstVideo.pixFormat) {
          mismatches.push(`Video ${i + 1}: Different pixel format (${video.pixFormat} vs ${firstVideo.pixFormat})`)
        }
      }

      const hasAudio = !!audio
      const firstHasAudio = !!firstAudio
      if (hasAudio !== firstHasAudio) {
        mismatches.push(`Video ${i + 1}: ${hasAudio ? 'Has' : 'Missing'} audio track (first video ${firstHasAudio ? 'has' : 'lacks'} audio)`)
      }
      if (hasAudio && firstHasAudio && audio && firstAudio) {
        if (audio.codecName !== firstAudio.codecName) {
          mismatches.push(`Video ${i + 1}: Different audio codec (${audio.codecName} vs ${firstAudio.codecName})`)
        }
        if (audio.sampleRate !== firstAudio.sampleRate) {
          mismatches.push(`Video ${i + 1}: Different audio sample rate (${audio.sampleRate} vs ${firstAudio.sampleRate})`)
        }
        if (audio.channels !== firstAudio.channels) {
          mismatches.push(`Video ${i + 1}: Different audio channels (${audio.channels} vs ${firstAudio.channels})`)
        }
      }
    }

    // Determine recommended strategy
    let recommendedStrategy: 'none' | 'scale' | 'reencode' = 'none'
    if (mismatches.length > 0) {
      // Check if only resolution/frame rate differ (can use scale)
      const onlyScaleIssues = mismatches.every(m => 
        m.includes('resolution') || m.includes('frame rate')
      )
      if (onlyScaleIssues) {
        recommendedStrategy = 'scale'
      } else {
        recommendedStrategy = 'reencode'
      }
    }

    return {
      compatible: mismatches.length === 0,
      mismatches,
      recommendedStrategy
    }
  }

  private getExtension(filename: string): string {
    const idx = filename.lastIndexOf('.')
    return idx >= 0 ? filename.slice(idx) : ''
  }

  private getOutputExtension(formatId: string): string {
    const formats: Record<string, string> = {
      mp3: '.mp3',
      wav: '.wav',
      m4a: '.m4a',
    }
    return formats[formatId] || '.mp3'
  }

  private getAudioCodec(formatId: string): string {
    const codecs: Record<string, string> = {
      mp3: 'libmp3lame',
      wav: 'pcm_s16le',
      m4a: 'aac',
    }
    return codecs[formatId] || 'libmp3lame'
  }

  async extractAudio(request: VideoToAudioRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<VideoToAudioResult> {
    await this.ensureInitialized()

    const inputName = `input_${Date.now()}${this.getExtension(request.inputFile.name)}`
    const outputName = `output_${Date.now()}${this.getOutputExtension(request.outputFormat.id)}`

    const startTime = Date.now()

    try {
      const { fetchFile } = await import('@ffmpeg/util')
      await this.ffmpeg.writeFile(inputName, await fetchFile(request.inputFile))

      const codec = this.getAudioCodec(request.outputFormat.id)
      const args = ['-v', 'progress', '-i', inputName, '-vn', '-acodec', codec]

      if (request.outputFormat.id === 'mp3') {
        args.push('-q:a', '2')
      } else if (request.outputFormat.id === 'm4a') {
        args.push('-b:a', '192k')
      }

      args.push(outputName)

      const progressHandler = ({ progress: ratio, time: _time }: { progress: number; time: number }) => {
        if (signal.aborted) return
        const elapsed = Date.now() - startTime
        onProgress({
          phase: 'processing',
          progress: Math.min(0.99, ratio),
          currentOperation: `Extracting audio (${request.outputFormat.label})...`,
          elapsedMs: elapsed,
          estimatedRemainingMs: ratio > 0 ? Math.round(elapsed / ratio - elapsed) : undefined,
        })
      }

      this.ffmpeg.on('progress', progressHandler)

      await this.ffmpeg.exec(args)

      this.ffmpeg.off('progress', progressHandler)

      if (signal.aborted) {
        throw this.createError('CANCELLED', 'Operation cancelled')
      }

      const outputData = await this.ffmpeg.readFile(outputName)
      const outputFile = new File([outputData], request.outputFilename, { type: request.outputFormat.mimeType })

      await this.ffmpeg.deleteFile(inputName)
      await this.ffmpeg.deleteFile(outputName)

      onProgress({
        phase: 'completed',
        progress: 1,
        currentOperation: 'Audio extraction complete',
        elapsedMs: Date.now() - startTime,
      })

      return {
        outputFile,
        duration: 0,
        size: outputFile.size,
      }
    } catch (error) {
      if (signal.aborted) {
        throw this.createError('CANCELLED', 'Operation cancelled')
      }
      throw this.createError('PROCESSING_FAILED', 'Audio extraction failed', String(error))
    }
  }

  async mergeVideos(request: VideoMergerRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<VideoMergerResult> {
    await this.ensureInitialized()

    if (request.videoFiles.length < 2) {
      throw this.createError('INCOMPATIBLE_VIDEOS', 'At least 2 videos required for merging')
    }

    const startTime = Date.now()
    const inputNames: string[] = []
    const concatFileName = `concat_${Date.now()}.txt`
    const outputName = `output_${Date.now()}.mp4`

    try {
      const { fetchFile } = await import('@ffmpeg/util')

      // Write all video files and build concat list
      let concatContent = ''
      for (let i = 0; i < request.videoFiles.length; i++) {
        const inputName = `video_${Date.now()}_${i}${this.getExtension(request.videoFiles[i].file.name)}`
        inputNames.push(inputName)
        await this.ffmpeg.writeFile(inputName, await fetchFile(request.videoFiles[i].file))
        concatContent += `file '${inputName}'\n`
      }

      await this.ffmpeg.writeFile(concatFileName, new TextEncoder().encode(concatContent))

      let args: string[]

      if (request.normalizeStrategy === 'none') {
        // Simple concat without re-encoding (requires compatible streams)
        args = ['-v', 'progress', '-f', 'concat', '-safe', '0', '-i', concatFileName, '-c', 'copy', outputName]
      } else if (request.normalizeStrategy === 'scale') {
        // Scale all videos to match the first video's resolution
        const firstVideo = request.videoFiles[0]
        const firstMeta = firstVideo.metadata
        const targetWidth = firstMeta?.videoStreams[0]?.width || 1920
        const targetHeight = firstMeta?.videoStreams[0]?.height || 1080

        // Build filter complex for scaling + concat (video and optionally audio)
        const videoFilterParts: string[] = []
        for (let i = 0; i < request.videoFiles.length; i++) {
          videoFilterParts.push(`[${i}:v]scale=${targetWidth}:${targetHeight}:force_original_aspect_ratio=decrease,pad=${targetWidth}:${targetHeight}:(ow-iw)/2:(oh-ih)/2,setsar=1[v${i}]`)
        }
        const videoConcat = request.videoFiles.map((_, i) => `[v${i}]`).join('') + `concat=n=${request.videoFiles.length}:v=1:a=0[outv]`

        const hasAudio = request.videoFiles.some(f => f.metadata?.hasAudio)
        let filterComplex = videoFilterParts.join(';') + ';' + videoConcat

        args = ['-v', 'progress']
        for (const inputName of inputNames) {
          args.push('-i', inputName)
        }

        if (hasAudio) {
          const audioFilterParts: string[] = []
          for (let i = 0; i < request.videoFiles.length; i++) {
            audioFilterParts.push(`[${i}:a]`)
          }
          const audioConcat = audioFilterParts.join('') + `concat=n=${request.videoFiles.length}:v=0:a=1[outa]`
          filterComplex += ';' + audioConcat
          args.push('-filter_complex', filterComplex, '-map', '[outv]', '-map', '[outa]', '-c:v', 'libx264', '-c:a', 'aac', '-b:a', '192k')
        } else {
          args.push('-filter_complex', filterComplex, '-map', '[outv]', '-c:v', 'libx264')
        }
        args.push(outputName)
      } else {
        // Full re-encode
        const hasAudio = request.videoFiles.some(f => f.metadata?.hasAudio)

        const videoConcat = request.videoFiles.map((_, i) => `[${i}:v]`).join('') + `concat=n=${request.videoFiles.length}:v=1:a=0[outv]`
        let filterComplex = videoConcat

        args = ['-v', 'progress']
        for (const inputName of inputNames) {
          args.push('-i', inputName)
        }

        if (hasAudio) {
          const audioFilterParts: string[] = []
          for (let i = 0; i < request.videoFiles.length; i++) {
            audioFilterParts.push(`[${i}:a]`)
          }
          const audioConcat = audioFilterParts.join('') + `concat=n=${request.videoFiles.length}:v=0:a=1[outa]`
          filterComplex += ';' + audioConcat
          args.push('-filter_complex', filterComplex, '-map', '[outv]', '-map', '[outa]', '-c:v', 'libx264', '-c:a', 'aac', '-b:a', '192k')
        } else {
          args.push('-filter_complex', filterComplex, '-map', '[outv]', '-c:v', 'libx264')
        }
        args.push(outputName)
      }

      const progressHandler = ({ progress: ratio }: { progress: number; time: number }) => {
        if (signal.aborted) return
        const elapsed = Date.now() - startTime
        onProgress({
          phase: 'processing',
          progress: Math.min(0.99, ratio),
          currentOperation: `Merging ${request.videoFiles.length} videos...`,
          elapsedMs: elapsed,
          estimatedRemainingMs: ratio > 0 ? Math.round(elapsed / ratio - elapsed) : undefined,
        })
      }

      this.ffmpeg.on('progress', progressHandler)

      await this.ffmpeg.exec(args)

      this.ffmpeg.off('progress', progressHandler)

      if (signal.aborted) {
        throw this.createError('CANCELLED', 'Operation cancelled')
      }

      const outputData = await this.ffmpeg.readFile(outputName)
      const outputFile = new File([outputData], request.outputFilename, { type: 'video/mp4' })

      // Cleanup
      for (const inputName of inputNames) {
        await this.ffmpeg.deleteFile(inputName)
      }
      await this.ffmpeg.deleteFile(concatFileName)
      await this.ffmpeg.deleteFile(outputName)

      onProgress({
        phase: 'completed',
        progress: 1,
        currentOperation: 'Video merge complete',
        elapsedMs: Date.now() - startTime,
      })

      return {
        outputFile,
        duration: 0,
        size: outputFile.size,
      }
    } catch (error) {
      if (signal.aborted) {
        throw this.createError('CANCELLED', 'Operation cancelled')
      }
      throw this.createError('PROCESSING_FAILED', 'Video merge failed', String(error))
    }
  }

  async muteVideo(request: MuteVideoRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<MuteVideoResult> {
    await this.ensureInitialized()

    const inputName = `input_${Date.now()}${this.getExtension(request.inputFile.name)}`
    const outputName = `output_${Date.now()}.mp4`

    const startTime = Date.now()

    try {
      const { fetchFile } = await import('@ffmpeg/util')
      await this.ffmpeg.writeFile(inputName, await fetchFile(request.inputFile))

      // Use stream copy for video, drop audio (-an)
      const args = ['-v', 'progress', '-i', inputName, '-c:v', 'copy', '-an', outputName]

      const progressHandler = ({ progress: ratio }: { progress: number; time: number }) => {
        if (signal.aborted) return
        const elapsed = Date.now() - startTime
        onProgress({
          phase: 'processing',
          progress: Math.min(0.99, ratio),
          currentOperation: 'Removing audio track...',
          elapsedMs: elapsed,
          estimatedRemainingMs: ratio > 0 ? Math.round(elapsed / ratio - elapsed) : undefined,
        })
      }

      this.ffmpeg.on('progress', progressHandler)

      await this.ffmpeg.exec(args)

      this.ffmpeg.off('progress', progressHandler)

      if (signal.aborted) {
        throw this.createError('CANCELLED', 'Operation cancelled')
      }

      const outputData = await this.ffmpeg.readFile(outputName)
      const outputFile = new File([outputData], request.outputFilename, { type: 'video/mp4' })

      await this.ffmpeg.deleteFile(inputName)
      await this.ffmpeg.deleteFile(outputName)

      onProgress({
        phase: 'completed',
        progress: 1,
        currentOperation: 'Video muted successfully',
        elapsedMs: Date.now() - startTime,
      })

      return {
        outputFile,
        duration: 0,
        size: outputFile.size,
      }
    } catch (error) {
      if (signal.aborted) {
        throw this.createError('CANCELLED', 'Operation cancelled')
      }
      throw this.createError('PROCESSING_FAILED', 'Mute video failed', String(error))
    }
  }

  async addAudioToVideo(request: AddAudioToVideoRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<AddAudioToVideoResult> {
    await this.ensureInitialized()

    const videoExt = this.getExtension(request.videoFile.name)
    const audioExt = this.getExtension(request.audioFile.name)
    const videoInputName = `video_${Date.now()}${videoExt}`
    const audioInputName = `audio_${Date.now()}${audioExt}`
    const outputName = `output_${Date.now()}.mp4`

    const startTime = Date.now()

    try {
      const { fetchFile } = await import('@ffmpeg/util')
      await this.ffmpeg.writeFile(videoInputName, await fetchFile(request.videoFile))
      await this.ffmpeg.writeFile(audioInputName, await fetchFile(request.audioFile))

      const videoProbe = await this.probe(request.videoFile)
      const hasOriginalAudio = videoProbe.metadata.hasAudio

      let filterComplex = ''
      const args = ['-v', 'progress']

      if (request.mode === 'replace' || !hasOriginalAudio) {
        // Replace original audio with new audio
        // Determine if we need to loop the audio input
        const shouldLoop = request.audioDurationBehavior === 'loop'
        const shouldTrim = request.audioDurationBehavior === 'trim'
        
        if (shouldLoop) {
          // Loop the audio input infinitely, stop at video duration with -shortest
          args.push('-v', 'progress', '-i', videoInputName, '-stream_loop', '-1', '-i', audioInputName)
          filterComplex = '[1:a]volume=' + request.newAudioVolume + '[newaudio]'
          args.push('-filter_complex', filterComplex)
          args.push('-map', '0:v', '-map', '[newaudio]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest')
        } else {
          args.push('-i', videoInputName, '-i', audioInputName)
          filterComplex = '[1:a]volume=' + request.newAudioVolume + '[newaudio]'
          args.push('-filter_complex', filterComplex)
          args.push('-map', '0:v', '-map', '[newaudio]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k')
          
          if (shouldTrim) {
            args.push('-shortest')
          }
        }
      } else {
        // Mix original audio with new audio
        const shouldLoop = request.audioDurationBehavior === 'loop'
        const shouldTrim = request.audioDurationBehavior === 'trim'
        
        if (shouldLoop) {
          // Loop the new audio input infinitely, mix with original audio, stop at video duration
          args.push('-v', 'progress', '-i', videoInputName, '-stream_loop', '-1', '-i', audioInputName)
          filterComplex = '[0:a]volume=' + request.originalAudioVolume + '[origaudio];[1:a]volume=' + request.newAudioVolume + '[newaudio];[origaudio][newaudio]amix=inputs=2:duration=first:dropout_transition=0[mixed]'
          args.push('-filter_complex', filterComplex)
          args.push('-map', '0:v', '-map', '[mixed]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest')
        } else {
          args.push('-i', videoInputName, '-i', audioInputName)
          filterComplex = '[0:a]volume=' + request.originalAudioVolume + '[origaudio];[1:a]volume=' + request.newAudioVolume + '[newaudio];[origaudio][newaudio]amix=inputs=2:duration=first:dropout_transition=0[mixed]'
          args.push('-filter_complex', filterComplex)
          args.push('-map', '0:v', '-map', '[mixed]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k')
          
          if (shouldTrim) {
            args.push('-shortest')
          }
        }
      }

      // Handle duration behavior for non-loop cases
      // keep-video means video duration is preserved, audio stops when it ends
      // This is the default behavior without -shortest
      // (no additional args needed)

      args.push(outputName)

      const progressHandler = ({ progress: ratio }: { progress: number; time: number }) => {
        if (signal.aborted) return
        const elapsed = Date.now() - startTime
        onProgress({
          phase: 'processing',
          progress: Math.min(0.99, ratio),
          currentOperation: 'Adding audio to video...',
          elapsedMs: elapsed,
          estimatedRemainingMs: ratio > 0 ? Math.round(elapsed / ratio - elapsed) : undefined,
        })
      }

      this.ffmpeg.on('progress', progressHandler)

      await this.ffmpeg.exec(args)

      this.ffmpeg.off('progress', progressHandler)

      if (signal.aborted) {
        throw this.createError('CANCELLED', 'Operation cancelled')
      }

      const outputData = await this.ffmpeg.readFile(outputName)
      const outputFile = new File([outputData], request.outputFilename, { type: 'video/mp4' })

      await this.ffmpeg.deleteFile(videoInputName)
      await this.ffmpeg.deleteFile(audioInputName)
      await this.ffmpeg.deleteFile(outputName)

      onProgress({
        phase: 'completed',
        progress: 1,
        currentOperation: 'Audio added to video complete',
        elapsedMs: Date.now() - startTime,
      })

      return {
        outputFile,
        duration: 0,
        size: outputFile.size,
      }
    } catch (error) {
      if (signal.aborted) {
        throw this.createError('CANCELLED', 'Operation cancelled')
      }
      throw this.createError('PROCESSING_FAILED', 'Add audio to video failed', String(error))
    }
  }
}

let engineInstance: MediaEngine | null = null

export function createMediaEngine(): MediaEngine {
  if (!engineInstance) {
    engineInstance = new FFmpegWasmEngine()
  }
  return engineInstance
}

export function getMediaEngine(): MediaEngine | null {
  return engineInstance
}