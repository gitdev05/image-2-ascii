// Character sets ordered from darkest to lightest (most to least dense)
export const CHAR_SETS = {
  standard: "@#S%?*+;:,. ",
  detailed: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
  simple: "@#+-. ",
  blocks: "█▓▒░ ",
  braille: "⣿⣷⣯⣟⡿⢿⣻⣽⣾⣼⣸⣰⣠⣀⠀",
  numbers: "8653210 ",
};

/**
 * Converts an image (via canvas) to ASCII art
 * @param {HTMLImageElement} img - The source image element
 * @param {object} options
 * @param {number} options.width - Target character width
 * @param {string} options.charSet - Key of CHAR_SETS to use
 * @param {string} [options.customChars] - Custom character string (overrides charSet)
 * @param {boolean} options.invert - Invert brightness
 * @param {number} options.contrast - Contrast multiplier (1 = normal)
 * @param {boolean} options.color - Whether to return color data
 * @returns {{ ascii: string, colorRows: Array<Array<string>> }}
 */
export function convertImageToAscii(img, options = {}) {
  const {
    width = 100,
    charSet = "standard",
    customChars = "",
    invert = false,
    contrast = 1,
    color = false,
  } = options;

  // Build character ramp
  let chars = customChars.length > 0 ? customChars : CHAR_SETS[charSet] ?? CHAR_SETS.standard;
  if (invert) {
    chars = chars.split("").reverse().join("");
  }

  // Compute height to maintain aspect ratio (characters are ~2x taller than wide)
  const aspectRatio = img.naturalHeight / img.naturalWidth;
  const height = Math.round(width * aspectRatio * 0.45);

  // Draw image onto an off-screen canvas
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const asciiRows = [];
  const colorRows = [];

  for (let y = 0; y < height; y++) {
    let row = "";
    const colorRow = [];

    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // const a = data[idx + 3]; // alpha — ignored for now

      // Perceived luminance (ITU-R BT.601)
      let brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      // Apply contrast around midpoint
      brightness = applyContrast(brightness, contrast);

      const charIdx = Math.min(
        chars.length - 1,
        Math.floor(brightness * chars.length)
      );
      const char = chars[charIdx];
      row += char;

      if (color) {
        colorRow.push(`rgb(${r},${g},${b})`);
      }
    }

    asciiRows.push(row);
    if (color) colorRows.push(colorRow);
  }

  return {
    ascii: asciiRows.join("\n"),
    colorRows,
    width,
    height,
  };
}

/**
 * Apply contrast adjustment around the 0.5 midpoint.
 * @param {number} value - 0..1 brightness
 * @param {number} factor - contrast multiplier
 * @returns {number}
 */
function applyContrast(value, factor) {
  const adjusted = (value - 0.5) * factor + 0.5;
  return Math.max(0, Math.min(1, adjusted));
}

/**
 * Estimates a reasonable default ASCII width based on the image's aspect ratio
 * and the user's viewport, capped for readability.
 * @param {HTMLImageElement} img
 * @param {number} maxWidth
 * @returns {number}
 */
export function suggestWidth(img, maxWidth = 160) {
  if (!img) return 80;
  const aspectRatio = img.naturalWidth / img.naturalHeight;
  // Target something readable: wider images get more columns
  const suggested = Math.round(maxWidth * Math.min(aspectRatio, 2) * 0.6);
  return Math.max(40, Math.min(suggested, maxWidth));
}
