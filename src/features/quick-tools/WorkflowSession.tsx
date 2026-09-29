import { createContext, useContext, useReducer, useCallback, useMemo, ReactNode } from 'react'
import type { MediaOperation, MediaPipeline, MediaOperationResult } from '../../entities/media/operations'
import { addOperationToPipeline, executePipeline } from '../../entities/media/operations'
import { createMediaEngine } from '../../services'

export interface WorkflowStep {
  operationId: string
  operationType: MediaOperation['type']
  label: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  result?: MediaOperationResult
  inputFileNames: string[]
  outputFileName?: string
}

export interface WorkflowSessionState {
  pipeline: MediaPipeline | null
  history: WorkflowStep[]
  currentInput: { file: File; type: 'video' | 'audio'; metadata?: any } | null
  availableOutput: { file: File; type: 'video' | 'audio'; metadata?: any } | null
  isExecuting: boolean
  currentStepIndex: number
}

type WorkflowAction =
  | { type: 'START_PIPELINE'; payload: MediaPipeline }
  | { type: 'ADD_OPERATION'; payload: MediaOperation }
  | { type: 'SET_CURRENT_INPUT'; payload: { file: File; type: 'video' | 'audio'; metadata?: any } | null }
  | { type: 'SET_AVAILABLE_OUTPUT'; payload: { file: File; type: 'video' | 'audio'; metadata?: any } | null }
  | { type: 'STEP_START'; payload: { operationId: string; operationType: MediaOperation['type']; label: string; inputFileNames: string[] } }
  | { type: 'STEP_COMPLETE'; payload: { result: MediaOperationResult } }
  | { type: 'STEP_FAILED'; payload: { error: string } }
  | { type: 'RESET' }
  | { type: 'REMOVE_LAST_OPERATION' }

function workflowReducer(state: WorkflowSessionState, action: WorkflowAction): WorkflowSessionState {
  switch (action.type) {
    case 'START_PIPELINE':
      return {
        ...state,
        pipeline: action.payload,
        history: action.payload.operations.map((op: MediaOperation) => ({
          operationId: op.id,
          operationType: op.type,
          label: op.label,
          status: 'pending' as const,
          inputFileNames: getInputFileNames(op),
        })),
        currentStepIndex: 0,
        isExecuting: false,
      }
    case 'ADD_OPERATION':
      if (!state.pipeline) return state
      const newPipeline = addOperationToPipeline(state.pipeline, action.payload)
      return {
        ...state,
        pipeline: newPipeline,
        history: [
          ...state.history,
          {
            operationId: action.payload.id,
            operationType: action.payload.type,
            label: action.payload.label,
            status: 'pending' as const,
            inputFileNames: getInputFileNames(action.payload),
          }
        ],
      }
    case 'SET_CURRENT_INPUT':
      return { ...state, currentInput: action.payload }
    case 'SET_AVAILABLE_OUTPUT':
      return { ...state, availableOutput: action.payload }
    case 'STEP_START':
      return {
        ...state,
        isExecuting: true,
        history: state.history.map((step: WorkflowStep) =>
          step.operationId === action.payload.operationId
            ? { ...step, status: 'running' as const, inputFileNames: action.payload.inputFileNames }
            : step
        ),
        currentStepIndex: state.history.findIndex((s: WorkflowStep) => s.operationId === action.payload.operationId),
      }
    case 'STEP_COMPLETE':
      const completedStep = state.history.find((s: WorkflowStep) => s.operationId === action.payload.result.operationId)
      const outputType = completedStep?.operationType === 'EXTRACT_AUDIO' ? 'audio' : 'video'
      return {
        ...state,
        isExecuting: false,
        history: state.history.map((step: WorkflowStep) =>
          step.operationId === action.payload.result.operationId
            ? { ...step, status: 'completed' as const, result: action.payload.result, outputFileName: action.payload.result.outputFile?.name }
            : step
        ),
        availableOutput: action.payload.result.success && action.payload.result.outputFile
          ? { file: action.payload.result.outputFile, type: outputType }
          : null,
      }
    case 'STEP_FAILED':
      return {
        ...state,
        isExecuting: false,
        history: state.history.map((step: WorkflowStep) =>
          step.operationId === action.payload.error || state.history[state.currentStepIndex]?.operationId
            ? { ...step, status: 'failed' as const }
            : step
        ),
      }
    case 'RESET':
      return initialState
    case 'REMOVE_LAST_OPERATION':
      if (!state.pipeline || state.pipeline.operations.length === 0) return state
      const newOps = state.pipeline.operations.slice(0, -1)
      return {
        ...state,
        pipeline: { ...state.pipeline, operations: newOps },
        history: state.history.slice(0, -1),
      }
    default:
      return state
  }
}

function getInputFileNames(op: MediaOperation): string[] {
  switch (op.type) {
    case 'EXTRACT_AUDIO':
      return [op.inputFile.name]
    case 'MERGE_VIDEOS': {
      const mergeOp = op as MediaOperation & { type: 'MERGE_VIDEOS'; videoFiles: File[] }
      return mergeOp.videoFiles.map((f: File) => f.name)
    }
    case 'MUTE_VIDEO':
      return [op.inputFile.name]
    case 'ADD_AUDIO_TO_VIDEO':
      return [op.videoFile.name, op.audioFile.name]
    default:
      return []
  }
}

const initialState: WorkflowSessionState = {
  pipeline: null,
  history: [],
  currentInput: null,
  availableOutput: null,
  isExecuting: false,
  currentStepIndex: -1,
}

const WorkflowSessionContext = createContext<{
  state: WorkflowSessionState
  startWorkflow: (inputFile: File, inputType: 'video' | 'audio') => void
  addOperation: (op: MediaOperation) => void
  executeWorkflow: (onProgress: (step: WorkflowStep, progress: number) => void) => Promise<void>
  cancelWorkflow: () => void
  resetWorkflow: () => void
  removeLastOperation: () => void
  setCurrentInput: (input: { file: File; type: 'video' | 'audio'; metadata?: any } | null) => void
} | null>(null)

interface WorkflowSessionProviderProps {
  children: ReactNode
}

export function WorkflowSessionProvider({ children }: WorkflowSessionProviderProps) {
  const [state, dispatch] = useReducer(workflowReducer, initialState)

  const startWorkflow = useCallback((inputFile: File, inputType: 'video' | 'audio') => {
    dispatch({ type: 'SET_CURRENT_INPUT', payload: { file: inputFile, type: inputType, metadata: null } })
    dispatch({ type: 'SET_AVAILABLE_OUTPUT', payload: null })
  }, [])

  const addOperation = useCallback((op: MediaOperation) => {
    dispatch({ type: 'ADD_OPERATION', payload: op })
  }, [])

  const executeWorkflow = useCallback(async (onProgress: (step: WorkflowStep, progress: number) => void) => {
    if (!state.pipeline) return

    const engine = createMediaEngine()
    await engine.initialize()

    const abortController = new AbortController()

    const executor = {
      executeExtractAudio: async (op: any, onProg: any, signal: AbortSignal) => {
        const result = await engine.extractAudio(op, onProg, signal)
        return { operationId: op.id, success: true, outputFile: result.outputFile, metadata: undefined }
      },
      executeMergeVideos: async (op: any, onProg: any, signal: AbortSignal) => {
        const result = await engine.mergeVideos(op, onProg, signal)
        return { operationId: op.id, success: true, outputFile: result.outputFile, metadata: undefined }
      },
      executeMuteVideo: async (op: any, onProg: any, signal: AbortSignal) => {
        const result = await engine.muteVideo(op, onProg, signal)
        return { operationId: op.id, success: true, outputFile: result.outputFile, metadata: undefined }
      },
      executeAddAudioToVideo: async (op: any, onProg: any, signal: AbortSignal) => {
        const result = await engine.addAudioToVideo(op, onProg, signal)
        return { operationId: op.id, success: true, outputFile: result.outputFile, metadata: undefined }
      },
    }

    try {
      await executePipeline(
        state.pipeline,
        executor,
        (opId: string, prog: { progress: number }) => {
          const step = state.history.find((s: WorkflowStep) => s.operationId === opId)
          if (step) onProgress(step, prog.progress)
        },
        (result: MediaOperationResult) => {
          dispatch({ type: 'STEP_COMPLETE', payload: { result } })
        },
        abortController.signal
      )
    } catch (error) {
      console.error('Workflow execution failed:', error)
    } finally {
      await engine.terminate()
    }
  }, [state.pipeline, state.history])

  const cancelWorkflow = useCallback(() => {
    dispatch({ type: 'RESET' })
  }, [])

  const resetWorkflow = useCallback(() => {
    dispatch({ type: 'RESET' })
  }, [])

  const removeLastOperation = useCallback(() => {
    dispatch({ type: 'REMOVE_LAST_OPERATION' })
  }, [])

  const setCurrentInput = useCallback((input: { file: File; type: 'video' | 'audio'; metadata?: any } | null) => {
    dispatch({ type: 'SET_CURRENT_INPUT', payload: input })
  }, [])

  const value = useMemo(() => ({
    state,
    startWorkflow,
    addOperation,
    executeWorkflow,
    cancelWorkflow,
    resetWorkflow,
    removeLastOperation,
    setCurrentInput,
  }), [state, startWorkflow, addOperation, executeWorkflow, cancelWorkflow, resetWorkflow, removeLastOperation, setCurrentInput])

  return (
    <WorkflowSessionContext.Provider value={value}>
      {children}
    </WorkflowSessionContext.Provider>
  )
}

export function useWorkflowSession() {
  const context = useContext(WorkflowSessionContext)
  if (!context) {
    throw new Error('useWorkflowSession must be used within a WorkflowSessionProvider')
  }
  return context
}