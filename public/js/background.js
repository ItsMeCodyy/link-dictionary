const ctx = document.querySelector("canvas").getContext("2d");
ctx.scale(1.5, 1.5);
function ribbon(points, range, light) {
  for (let j = 0; j <= 1500; j++) {
    let t = j / 1500;
    let p = points.map((v, i) => v + range[i] * t);
    let v = light.reduce(
      (sum, [center, width, power]) =>
        sum + power * Math.exp(-(((t - center) / width) ** 2)),
      4,
    );
    v = Math.min(255, Math.max(4, v * (1 + 0.035 * Math.sin(t * 270))));
    ctx.beginPath();
    ctx.moveTo(...p.slice(0, 2));
    for (let i = 2; i < p.length; i += 6)
      ctx.bezierCurveTo(...p.slice(i, i + 6));
    ctx.strokeStyle = "rgb(" + v + "," + v + "," + (v + 2) + ")";
    ctx.lineWidth = 1.7;
    ctx.stroke();
  }
}
const silver = [
  [0.1, 0.09, 28],
  [0.31, 0.12, 72],
  [0.41, 0.045, 105],
  [0.44, 0.009, 85],
  [0.52, 0.05, 26],
  [0.84, 0.06, 75],
  [0.9, 0.017, 130],
  [0.98, 0.02, 30],
];
ribbon(
  [-40, 10, 270, 80, 40, 420, 550, 490, 1050, 550, 1150, 120, 1440, 85],
  [0, 335, -55, 170, 120, -15, -15, 68, -150, 140, 80, 180, 0, 270],
  silver,
);
ribbon(
  [-30, 120, 170, 125, 165, 500, 520, 550, 990, 600, 1120, 160, 1440, 220],
  [0, 410, 280, -80, -100, 260, 120, 160, 250, 40, -210, 200, 0, 210],
  [
    [0.01, 0.008, 130],
    [0.07, 0.066, 90],
    [0.18, 0.08, 26],
    [0.55, 0.07, 45],
    [0.65, 0.014, 180],
    [0.68, 0.04, 90],
    [0.84, 0.08, 14],
  ],
);
ribbon(
  [-30, 490, 190, 380, 390, 660, 850, 560, 1170, 490, 1200, 340, 1440, 305],
  [0, 205, 120, 200, -50, 80, -110, 220, 50, 180, 180, -100, 0, 260],
  silver,
);
const shade = ctx.createRadialGradient(700, 280, 115, 700, 280, 720);
shade.addColorStop(0, "#070708");
shade.addColorStop(0.5, "#070708bc");
shade.addColorStop(1, "#07070808");
ctx.fillStyle = shade;
ctx.fillRect(0, 0, 1400, 720);
