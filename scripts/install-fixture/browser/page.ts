/*
 * The page the browser host's build makes (0044): it runs the program as
 * the page loads and leaves the promise of its text where the gate reads
 * it. Nothing is drawn.
 */
import { made } from './made'

declare global {
  interface Window {
    /** What made.ts made, or why it could not. */
    made: Promise<string>
  }
}

window.made = made()
