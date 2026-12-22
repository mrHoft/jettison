import { Filter, GlProgram } from 'pixi.js';

const vertex = `
precision highp float;

in vec2 aPosition;
out vec2 vTextureCoord;

uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;

void main() {
  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  gl_Position = vec4(position, 0.0, 1.0);

  vTextureCoord = aPosition * (uOutputFrame.zw * uInputSize.zw);
}`;

const fragment = `
precision highp float;

in vec2 vTextureCoord;

uniform sampler2D uTexture;
uniform vec4 uInputSize;
uniform float uThickness;
uniform vec3 uOutlineColor;

void main(void) {
  vec4 current = texture2D(uTexture, vTextureCoord);

  if (current.a > 0.5) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
    return;
  }

  vec2 uvPixelSize = vec2(1.0) / uInputSize.xy;
  float maxOutlineAlpha = 0.0;
  int maxRadius = int(ceil(uThickness));

  if (maxRadius > 10) maxRadius = 10;

  for (int x = -10; x <= 10; x++) {
    if (x > maxRadius || x < -maxRadius) continue;
    for (int y = -10; y <= 10; y++) {
      if (y > maxRadius || y < -maxRadius) continue;
      if (x == 0 && y == 0) continue;

      float dist = sqrt(float(x * x + y * y));

      if (dist > uThickness + 0.5) continue;

      vec2 neighborCoord = vTextureCoord + vec2(float(x), float(y)) * uvPixelSize;
      vec4 neighbor = texture2D(uTexture, neighborCoord);

      if (neighbor.a > 0.5) {
        float startFade = max(0.0, uThickness - 0.5);
        float falloff = 1.0 - smoothstep(startFade, uThickness + 0.5, dist);
        maxOutlineAlpha = max(maxOutlineAlpha, falloff);
      }
    }
  }

  if (maxOutlineAlpha > 0.0) {
    gl_FragColor = vec4(uOutlineColor, maxOutlineAlpha);
  } else {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
  }
}`;

function colorHexToRGB(color: number) {
  const r = ((color >> 16) & 0xff) / 255;
  const g = ((color >> 8) & 0xff) / 255;
  const b = (color & 0xff) / 255;
  return [r, g, b];
};

export class OutlineFilter extends Filter {
  constructor(thickness = 2, color = 0xffffff) {
    super({
      glProgram: new GlProgram({ vertex, fragment }),
      resources: {
        localUniforms: {
          uThickness: { type: 'f32', value: Math.min(thickness, 10) },
          uOutlineColor: { type: 'vec3<f32>', value: colorHexToRGB(color) }
        }
      },
    });

    this.padding = Math.min(thickness, 10);
  }

  public setThickness = (thickness: number): void => {
    this.resources.localUniforms.uniforms.uThickness = Math.min(thickness, 10);
    this.padding = Math.min(thickness, 10);
  };

  public setColor = (color: number): void => {
    this.resources.localUniforms.uniforms.uOutlineColor = colorHexToRGB(color);
  };
}
