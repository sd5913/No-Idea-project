async function installCinematicFrameSampler(page) {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    let callback;
    let handle = 0;
    let sample;
    let lastPixels;

    // Step the real production draw callback precisely without changing the game frame loop.
    window.requestAnimationFrame = draw => {
      if (draw.name !== 'draw') return request(draw);
      callback = draw;
      return --handle;
    };
    window.cancelAnimationFrame = id => {
      if (id >= 0) cancel(id);
      else if (id === handle) callback = null;
    };

    function record(method, collect) {
      const original = CanvasRenderingContext2D.prototype[method];
      CanvasRenderingContext2D.prototype[method] = function (...args) {
        if (sample && this.canvas === sample.canvas) collect(this, args);
        return original.apply(this, args);
      };
    }
    record('drawImage', (context, [image, ...args]) => {
      const path = new URL(image.src).pathname;
      sample.images.push({ path, box: args.slice(-4), alpha: context.globalAlpha });
    });
    record('ellipse', (_, args) => sample.ellipses.push(args.slice(0, 5)));
    record('stroke', () => sample.strokes++);
    record('fillText', (context, [text]) => sample.titles.push([text, context.globalAlpha]));
    record('fillRect', (context, [x, y, width, height]) => {
      if (x === 0 && y === 0 && width === sample.canvas.width && height === sample.canvas.height &&
          context.globalAlpha > 0 && typeof context.fillStyle === 'string') {
        sample.fills.push(context.fillStyle);
      }
    });

    window.cinematicFrames = {
      get ready() { return Boolean(callback); },
      step(seconds, comparePixels = false) {
        if (!callback) throw new Error('No cinematic frame scheduled');
        const canvas = document.querySelector('#ej-cinema canvas');
        sample = { canvas, images: [], ellipses: [], strokes: 0, titles: [], fills: [] };
        const draw = callback;
        callback = null;
        draw(seconds * 1000);
        const { images, ellipses, strokes, titles, fills } = sample;
        sample = null;

        let meanRgbChange = null;
        if (comparePixels) {
          const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
          if (lastPixels) {
            let difference = 0;
            for (let i = 0; i < pixels.length; i += 4) {
              for (let channel = 0; channel < 3; channel++) {
                difference += Math.abs(pixels[i + channel] - lastPixels[i + channel]);
              }
            }
            meanRgbChange = difference / (canvas.width * canvas.height * 3);
          }
          lastPixels = pixels;
        }
        return { images, ellipses, strokes, titles, fills, meanRgbChange };
      },
    };
  });
}

async function startCinematicFrames(page) {
  await page.waitForFunction(() => window.cinematicFrames.ready);
  await cinematicFrameAt(page, 0);
}

function cinematicFrameAt(page, seconds, comparePixels = false) {
  return page.evaluate(({ seconds, comparePixels }) => window.cinematicFrames.step(seconds, comparePixels),
    { seconds, comparePixels });
}

module.exports = { installCinematicFrameSampler, startCinematicFrames, cinematicFrameAt };
