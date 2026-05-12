import { CompanionFeedbackDefinition, combineRgb } from '@companion-module/base'
import { SessionManager } from './sessionManager'

export function getFeedbacks(): { [key: string]: CompanionFeedbackDefinition } {
	const feedbacks: { [key: string]: CompanionFeedbackDefinition } = {}

	const ColorWhite = combineRgb(255, 255, 255)
	const ColorRed = combineRgb(200, 0, 0)
	const ColorGreen = combineRgb(0, 200, 0)
	const ColorOrange = combineRgb(255, 102, 0)
	const ColorBlue = combineRgb(0, 102, 255)

	// Session Create/Close Button Feedback
	feedbacks['session_create_feasible'] = {
		type: 'boolean',
		name: 'Session Create Feasible',
		description: 'If session creation is feasible, change the style of the Create Session button',
		defaultStyle: {
			color: ColorWhite,
			bgcolor: ColorGreen,
		},
		options: [],
		callback: (): boolean => {
			const sessionManager = SessionManager.getInstance()
			return !sessionManager.connected && sessionManager.currentConfig !== null
		},
	}

	feedbacks['session_close_feasible'] = {
		type: 'boolean',
		name: 'Session Close Feasible',
		description: 'If session can be closed, change the style of the Close Session button',
		defaultStyle: {
			color: ColorWhite,
			bgcolor: ColorRed,
		},
		options: [],
		callback: (): boolean => {
			const sessionManager = SessionManager.getInstance()
			return sessionManager.connected
		},
	}

	// Decision Button Feedback
	feedbacks['decision_good_bad_feasible'] = {
		type: 'boolean',
		name: 'Good/Bad Decision Feasible',
		description: 'If good/bad decisions are feasible, change the style of the Good/Bad buttons',
		defaultStyle: {
			color: ColorWhite,
			bgcolor: ColorGreen,
		},
		options: [],
		callback: (): boolean => {
			const sessionManager = SessionManager.getInstance()
			return sessionManager.isAwaitingDecision && sessionManager.currentCandidates.length > 0
		},
	}

	feedbacks['decision_retry_feasible'] = {
		type: 'boolean',
		name: 'Retry Decision Feasible',
		description: 'If retry decision is feasible, change the style of the Retry button',
		defaultStyle: {
			color: ColorWhite,
			bgcolor: ColorOrange,
		},
		options: [],
		callback: (): boolean => {
			const sessionManager = SessionManager.getInstance()
			return sessionManager.isAwaitingDecision && sessionManager.currentCandidates.length === 0
		},
	}

	feedbacks['decision_continue_feasible'] = {
		type: 'boolean',
		name: 'Continue Decision Feasible',
		description: 'If continue decision is feasible, change the style of the Continue button',
		defaultStyle: {
			color: ColorWhite,
			bgcolor: ColorBlue,
		},
		options: [],
		callback: (): boolean => {
			const sessionManager = SessionManager.getInstance()
			return sessionManager.isAwaitingMore
		},
	}

	return feedbacks
}
