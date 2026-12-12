/*
 * OWNER: capture agent.
 * AudioWorkletProcessor 'pcm-capture': averages all input channels to mono and posts
 * Float32Array chunks of CHUNK samples to the main thread (buffers are transferred, not copied).
 * Messages from the main thread:
 *   { type: 'flush' } posts whatever is buffered, then { type: 'flushed' }
 *   { type: 'stop' }  lets the processor be garbage collected
 */
const CHUNK = 4096;

class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = new Float32Array(CHUNK);
    this.filled = 0;
    this.stopped = false;
    this.port.onmessage = (event) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'flush') {
        this.postBuffered();
        this.port.postMessage({ type: 'flushed' });
      } else if (msg.type === 'stop') {
        this.stopped = true;
      }
    };
  }

  postBuffered() {
    if (this.filled === 0) return;
    const out = this.buf.slice(0, this.filled);
    this.port.postMessage(out, [out.buffer]);
    this.filled = 0;
  }

  process(inputs) {
    if (this.stopped) return false;
    const input = inputs[0];
    if (input && input.length > 0 && input[0]) {
      const channels = input.length;
      const frames = input[0].length;
      for (let i = 0; i < frames; i++) {
        let sum = 0;
        for (let c = 0; c < channels; c++) sum += input[c][i];
        this.buf[this.filled++] = sum / channels;
        if (this.filled === CHUNK) {
          const full = this.buf;
          this.port.postMessage(full, [full.buffer]);
          this.buf = new Float32Array(CHUNK);
          this.filled = 0;
        }
      }
    }
    // Outputs stay silent (they are zero-filled); returning true keeps the node alive.
    return true;
  }
}

registerProcessor('pcm-capture', PcmCaptureProcessor);
