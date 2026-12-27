/** Records and plays EVP tapes. */
import { createAnalyser, ensureAudio, liveAudio, setAudioSession } from './context.js';
import { MS_PER_S } from '../time.js';

/** If you change this, also change the words "5 seconds" in content/guide.js, content/tour.js and ABOUT_THIS_PROGRAM.md. */
export const CLIP_SECONDS = 5;

/** Chrome and Firefox record WebM, iPhones record MP4. */
const RECORDING_FORMATS = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];

const SLOW_RATE = 0.75; // also in content/playback.js (label) and styles/controls.css (reel speed)
const PLAYBACK_BOOST = 2.2; // recordings of a quiet room are quiet
/** Echo length and tail in seconds; decay: higher fades sooner; wet and dry: loudness of echo and original. */
const HALL = { seconds: 3, decay: 2.6, wet: 1.4, dry: 0.5, tailSeconds: 2.5 };
const DECODED_TAPES_KEPT = 8;

/** Raw microphone sound: the phone's clean-up would remove exactly the faint noises we want. */
const MICROPHONE = { echoCancellation: false, noiseSuppression: false, autoGainControl: true };

const stopTracks = (stream) => stream.getTracks().forEach((track) => track.stop());

const whenAborted = (signal) =>
  new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')));
  });

/** What to tell people, by the browser's error name. */
const MICROPHONE_PROBLEMS = {
  NotAllowedError:
    'The recorder needs your microphone. Allow it for this site in your browser or phone settings, then press REC again.',
  NotFoundError: 'No microphone was found on this device.',
  NotReadableError: 'Another app is using the microphone. Close it, then press REC again.',
  other: 'The microphone did not start. Press REC to try again.',
};

/** Asks for the microphone. Aborting `signal` stops the wait; a late yes then switches the microphone off again. */
async function openMicrophone(signal) {
  if (!navigator.mediaDevices || !window.MediaRecorder)
    throw new Error('This browser cannot record sound. Try Chrome or Safari.');
  setAudioSession('play-and-record');
  try {
    const asking = navigator.mediaDevices.getUserMedia({ audio: MICROPHONE }).then((stream) => {
      if (signal.aborted) stopTracks(stream);
      return stream;
    });
    return await Promise.race([asking, whenAborted(signal)]);
  } catch (error) {
    setAudioSession('ambient');
    if (signal.aborted) throw error;
    throw new Error(MICROPHONE_PROBLEMS[error.name] ?? MICROPHONE_PROBLEMS.other);
  }
}

/** Records from `stream` until time is up or `signal` aborts. Resolves with a Blob. */
function capture(stream, signal) {
  return new Promise((resolve) => {
    const mimeType = RECORDING_FORMATS.find((format) => MediaRecorder.isTypeSupported(format));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
    const chunks = [];
    const stop = () => {
      if (recorder.state !== 'inactive') recorder.stop();
    };
    const timer = setTimeout(stop, CLIP_SECONDS * MS_PER_S);
    recorder.ondataavailable = (event) => chunks.push(event.data);
    recorder.onstop = () => {
      clearTimeout(timer);
      resolve(new Blob(chunks, { type: recorder.mimeType }));
    };
    recorder.start();
    if (signal.aborted) stop();
    signal.addEventListener('abort', stop);
  });
}

/**
 * Records one clip. Resolves { data, mime, dur }. Throws an Error whose message can be shown to the user, or an
 * AbortError when it is cancelled before the microphone opens.
 * `onAnalyser(node)` gives the waterfall the live microphone, then null when recording ends.
 */
export async function recordClip({ signal, onAnalyser }) {
  const ctx = ensureAudio();
  if (!ctx) throw new Error('Sound is not available in this browser.');
  const stream = await openMicrophone(signal);
  let blob;
  try {
    const analyser = createAnalyser(ctx);
    ctx.createMediaStreamSource(stream).connect(analyser); // not the speaker, so there is no feedback
    onAnalyser(analyser);
    blob = await capture(stream, signal);
  } finally {
    onAnalyser(null);
    stopTracks(stream);
    setAudioSession('ambient');
  }
  const data = await blob.arrayBuffer();
  try {
    const { duration } = await ctx.decodeAudioData(data.slice(0)); // decoding empties the buffer it is given
    return { data, mime: blob.type, dur: duration };
  } catch {
    throw new Error('Nothing was recorded. Press REC again and wait a moment before stopping.');
  }
}

const decoded = new Map(); // tape id -> AudioBuffer, oldest first

/** Turns a saved tape into playable sound. */
export async function decodeTape(tape) {
  if (decoded.has(tape.id)) return decoded.get(tape.id);
  const ctx = ensureAudio();
  if (!ctx) throw new Error('AUDIO UNAVAILABLE');
  const buffer = await ctx.decodeAudioData(tape.data.slice(0));
  decoded.set(tape.id, buffer);
  if (decoded.size > DECODED_TAPES_KEPT) decoded.delete(decoded.keys().next().value);
  return buffer;
}

function reversed(ctx, buffer) {
  const copy = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    copy.getChannelData(channel).set(buffer.getChannelData(channel).slice().reverse());
  }
  return copy;
}

/** The echo of a big empty hall: noise that fades away. */
function hallEcho(ctx) {
  const length = ctx.sampleRate * HALL.seconds;
  const echo = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < echo.numberOfChannels; channel += 1) {
    const samples = echo.getChannelData(channel);
    for (let i = 0; i < length; i += 1) samples[i] = (Math.random() * 2 - 1) * (1 - i / length) ** HALL.decay;
  }
  return echo;
}

function connectHall(ctx, input, output) {
  const dry = ctx.createGain();
  dry.gain.value = HALL.dry;
  const wet = ctx.createGain();
  wet.gain.value = HALL.wet;
  const convolver = ctx.createConvolver();
  convolver.buffer = hallEcho(ctx);
  input.connect(dry).connect(output);
  input.connect(convolver).connect(wet).connect(output);
}

let playing = null; // { source, output, timer, onEnd }

/**
 * Plays a tape and stops any other. `mode` is 'norm', 'slow', 'rev' or 'hall' (see content/playback.js).
 * `onEnd` runs once, whether the tape finishes or is stopped. Returns seconds, or 0 if sound is blocked.
 */
export function playClip(buffer, mode, onEnd) {
  stopPlayback();
  ensureAudio();
  const audio = liveAudio();
  if (!audio) return 0;
  const { ctx, master } = audio;
  const source = ctx.createBufferSource();
  source.buffer = mode === 'rev' ? reversed(ctx, buffer) : buffer;
  source.playbackRate.value = mode === 'slow' ? SLOW_RATE : 1;
  const output = ctx.createGain();
  output.gain.value = PLAYBACK_BOOST;
  source.connect(output);
  if (mode === 'hall') connectHall(ctx, output, master);
  else output.connect(master);
  source.start();

  const seconds = buffer.duration / source.playbackRate.value + (mode === 'hall' ? HALL.tailSeconds : 0);
  playing = { source, output, onEnd, timer: setTimeout(stopPlayback, seconds * MS_PER_S) };
  return seconds;
}

export function stopPlayback() {
  if (!playing) return;
  const { source, output, timer, onEnd } = playing;
  playing = null;
  clearTimeout(timer);
  source.stop();
  output.disconnect();
  onEnd();
}
