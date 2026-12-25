// What the demo shows before anything is changed (0012, 0047), as the
// packages, as built, make it of the demo's referral and of its
// measurements: entries of the validator gate's corpus (corpus.mjs), which
// apps/demo's suite and its build hold the page to, byte for byte.

import { DEMO_NAMES, demoChOrfContext, demoReferral, demoReferralAnswers, demoReferralContext, demoResponseContext } from './demo-referral.mjs'
import { demoVitals, demoVitalsAnswers, demoVitalsContext, DEMO_VITALS_NAMES, demoVitalsResponseContext } from './demo-vitals.mjs'
import { made } from './observations.mjs'

/**
 * The demo's referral (0012), accepted: the Questionnaire
 * `@formancy/health-questionnaire` makes of the demo's form, the response
 * it makes of the answers the demo starts with, claiming CH ORF's profile
 * as the CH ORF document carries it, and that document, which
 * `@formancy/health-ch` makes of them. What the demo shows before anything
 * is changed is these, which apps/demo's suite holds byte for byte. The
 * response is the document's: of the document's patient, by its author's
 * role, each named by its urn:uuid.
 */
function referralOutput({ toQuestionnaire, toQuestionnaireResponse }, ch) {
  const context = { ...demoResponseContext, profiles: [ch.PROFILES.questionnaireResponse] }
  const response = made(toQuestionnaireResponse(demoReferral, demoReferralAnswers, context)).questionnaireResponse
  const document = made(ch.toChOrfDocument({ ...demoChOrfContext, response: { fullUrl: DEMO_NAMES.response, questionnaireResponse: response } }))
  return [
    {
      file: 'questionnaire-demo-referral.json',
      expect: 'accepted',
      definition: true,
      resource: made(toQuestionnaire(demoReferral, demoReferralContext)).questionnaire,
    },
    { file: 'questionnaireresponse-demo-referral.json', expect: 'accepted', resource: response },
    { file: 'bundle-ch-orf-demo-referral.json', expect: 'accepted', resource: document.bundle },
  ]
}

/**
 * The demo's measurements (0047), accepted: the Questionnaire that says
 * which fields are observations, the response, and an Observation for each,
 * which the demo shows before anything is changed and whose suite holds them
 * byte for byte.
 */
function vitalsOutput({ toObservations, toQuestionnaire, toQuestionnaireResponse }) {
  const taken = made(toObservations(demoVitals, demoVitalsAnswers, demoVitalsResponseContext, { reference: DEMO_VITALS_NAMES.response }))
  return [
    {
      file: 'questionnaire-demo-vitals.json',
      expect: 'accepted',
      definition: true,
      resource: made(toQuestionnaire(demoVitals, demoVitalsContext)).questionnaire,
    },
    {
      file: 'questionnaireresponse-demo-vitals.json',
      expect: 'accepted',
      resource: made(toQuestionnaireResponse(demoVitals, demoVitalsAnswers, demoVitalsResponseContext)).questionnaireResponse,
    },
    ...taken.observations.map(({ linkId, observation }) => ({ file: `observation-demo-${linkId}.json`, expect: 'accepted', resource: observation })),
  ]
}

/** The corpus entries the demo starts from: the referral's, and the measurements'. */
export const demoOutput = (questionnaire, ch) => [...referralOutput(questionnaire, ch), ...vitalsOutput(questionnaire)]
