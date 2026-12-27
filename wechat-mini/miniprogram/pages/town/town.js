
'use strict';

function createTown(context, backdrop) {
  const width = 560;
  const height = 316;
  const motion = { matches: false };
  const narrow = { matches: true };
  let brush = backdrop ? backdrop.getContext('2d') : context;

const sites = [
  { id: "gate", label: "挂彩灯", done: "镇口的彩灯已挂好，大门打开了", x: 76, y: 224, worker: [87, 272], color: "#b24655",
    path: [[76, 287]] },
  { id: "house", label: "挂花环", done: "木屋的花环已挂好", x: 158, y: 168, worker: [157, 204], color: "#447d79",
    path: [[76, 264], [89, 252], [108, 244], [132, 239], [152, 233], [154, 207]] },
  { id: "lamp", label: "系红丝带", done: "路灯的红丝带已系好", x: 205, y: 205, worker: [210, 251], color: "#8964a5",
    path: [[160, 223], [177, 233], [194, 240], [200, 248]] },
  { id: "bridge", label: "挂松枝", done: "桥栏的松枝已挂好", x: 455, y: 220, worker: [452, 253], color: "#a95654",
    path: [[231, 251], [280, 254], [332, 248], [378, 239], [414, 247], [447, 246]] },
  { id: "bench", label: "摆礼物", done: "长椅旁的礼物已摆好", x: 355, y: 273, worker: [350, 271], color: "#457b92",
    path: [[415, 250], [384, 245], [369, 256], [356, 264]] },
  { id: "tree", label: "安上星星", done: "圣诞树的星星已安好", x: 281, y: 113, worker: [273, 234], color: "#b67848",
    path: [[326, 256], [305, 251], [282, 242]] },
];
const finished = new Set();
let job = null;
let walk = null;
let gateOpenedAt = null;
let visiting = false;
let player = sites[0].path[0];
let celebration = null;
let seed = 427;

function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

function rect(color, x, y, w, h) {
  brush.fillStyle = color;
  brush.fillRect(Math.round(x), Math.round(y), w, h);
}

function polygon(color, points) {
  const top = Math.min(...points.map(point => point[1]));
  const bottom = Math.max(...points.map(point => point[1]));
  brush.fillStyle = color;
  for (let y = top; y < bottom; y++) {
    const cuts = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if (y >= Math.min(y1, y2) && y < Math.max(y1, y2)) {
        cuts.push(x1 + (x2 - x1) * (y + .5 - y1) / (y2 - y1));
      }
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i < cuts.length; i += 2) {
      const left = Math.round(cuts[i]);
      brush.fillRect(left, y, Math.round(cuts[i + 1]) - left, 1);
    }
  }
}

function pixelLine(color, x1, y1, x2, y2, size = 1) {
  const length = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let i = 0; i <= length; i++) {
    rect(color, x1 + (x2 - x1) * i / length, y1 + (y2 - y1) * i / length, size, size);
  }
}

function gleam(x, y, color, size = 2) {
  rect(color, x - size, y, size * 2 + 1, 1);
  rect(color, x, y - size, 1, size * 2 + 1);
}

function pine(x, y, h, snowy = false, distant = false) {
  const w = Math.round(h * .29);
  rect(distant ? "#282f4b" : "#3a3542", x - 2, y - 8, 4, 9);
  for (let tier = 2; tier >= 0; tier--) {
    const top = y - h + Math.round(tier * h * .23);
    const base = top + Math.round(h * .47);
    const spread = Math.max(2, Math.round(w * (.58 + tier * .21)));
    const dark = distant ? "#333d62" : ["#365e5e", "#2e5358", "#29474f"][tier];
    polygon(dark, [[x, top], [x + spread, base - 3], [x + spread, base], [x - spread, base], [x - spread, base - 2]]);
    if (snowy) {
      polygon("#8b9fba", [[x, top], [x + spread - 2, base - 5], [x + 3, base - 6], [x - 2, base - 9], [x - spread + 2, base - 5]]);
      pixelLine("#c4d2e4", x - spread + 3, base - 6, x, top + 1);
      rect("#aabdd6", x - spread + 3, base - 7, Math.max(2, Math.floor(spread * .45)), 2);
    }
  }
}

function sky() {
  const bands = ["#151e38", "#182341", "#1c284a", "#202e53", "#25335a", "#2b3a63", "#32426c", "#3d4b78", "#475682", "#535f88", "#626a92"];
  bands.forEach((color, i) => rect(color, 0, i * 13, width, 13));
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(random() * width);
    const y = Math.floor(random() * 123);
    rect(["#63759e", "#8294b8", "#b0bdd8", "#4b5f89"][i % 4], x, y, 1, 1);
  }
  for (const [x, y] of [[41, 35], [97, 57], [166, 27], [201, 61], [318, 19], [364, 43], [507, 33], [535, 61], [114, 14]]) {
    gleam(x, y, "#afbed9");
    rect("#f0e1c5", x, y, 1, 1);
  }
  polygon("#303957", [[437, 28], [444, 19], [463, 17], [478, 28], [481, 44], [470, 56], [448, 57], [435, 45]]);
  polygon("#e5c8a1", [[449, 24], [466, 24], [466, 27], [471, 27], [471, 32], [474, 32], [474, 44], [470, 44], [470, 49], [464, 49], [464, 52], [450, 52], [450, 49], [444, 49], [444, 45], [441, 45], [441, 32], [444, 32], [444, 28], [449, 28]]);
  polygon("#fbe5bc", [[449, 24], [466, 24], [466, 27], [471, 27], [471, 32], [473, 32], [473, 41], [469, 41], [469, 46], [452, 49], [448, 44], [444, 43], [444, 32], [449, 28]]);
  rect("#f0d4ab", 451, 31, 5, 3);
  rect("#f0d4ab", 457, 40, 8, 3);
  rect("#f0d4ab", 462, 38, 3, 3);
  rect("#f0d4ab", 447, 41, 3, 2);
  polygon("#52638b", [[0, 103], [38, 83], [61, 68], [77, 82], [105, 98], [141, 70], [157, 59], [171, 70], [194, 87], [224, 103], [255, 83], [283, 58], [304, 76], [321, 80], [348, 101], [380, 82], [396, 66], [424, 93], [455, 112], [484, 89], [514, 73], [560, 111], [560, 151], [0, 151]]);
  polygon("#7586aa", [[113, 91], [157, 59], [184, 79], [166, 75], [153, 69], [145, 77], [138, 76]]);
  polygon("#8090b1", [[255, 83], [283, 58], [304, 76], [326, 84], [297, 78], [288, 73], [283, 76], [275, 70]]);
  polygon("#7181a7", [[368, 91], [396, 66], [414, 84], [397, 76], [391, 81], [385, 79]]);
  polygon("#6b7da6", [[486, 88], [514, 73], [539, 94], [513, 81], [504, 85]]);
  polygon("#46577d", [[0, 109], [46, 97], [94, 102], [137, 114], [174, 101], [210, 104], [255, 117], [294, 102], [326, 98], [364, 112], [401, 116], [441, 105], [477, 111], [516, 98], [560, 94], [560, 153], [0, 153]]);
  for (let x = 0; x < width; x += 6 + Math.floor(random() * 6)) {
    pine(x, 134 + Math.floor(random() * 19), 15 + Math.floor(random() * 27), false, true);
  }
}

function ground() {
  polygon("#899dbb", [[0, 142], [49, 133], [109, 138], [176, 143], [232, 135], [289, 137], [337, 143], [397, 138], [452, 140], [505, 133], [560, 141], [560, 316], [0, 316]]);
  polygon("#adbed6", [[0, 170], [58, 156], [113, 162], [176, 155], [235, 152], [284, 165], [343, 154], [403, 149], [464, 166], [511, 150], [560, 156], [560, 316], [0, 316]]);
  polygon("#c5d3e4", [[0, 229], [56, 221], [111, 223], [176, 216], [233, 216], [290, 226], [349, 215], [400, 224], [473, 220], [523, 211], [560, 222], [560, 316], [0, 316]]);
  polygon("#d0ddeb", [[0, 283], [44, 280], [107, 282], [159, 276], [204, 283], [287, 279], [331, 283], [385, 274], [447, 278], [512, 273], [560, 282], [560, 316], [0, 316]]);
  for (let i = 0; i < 410; i++) {
    const x = Math.floor(random() * width);
    const y = 151 + Math.floor(random() * 161);
    const palette = y < 218 ? ["#b8c8dd", "#a1b4ce", "#c3d0e1"] : ["#bdcde1", "#dae5ee", "#a9bdd5"];
    rect(palette[i % 3], x, y, 1 + Math.floor(random() * 9), 1);
  }

  polygon("#768fad", [[440, 158], [458, 159], [454, 177], [444, 195], [448, 215], [470, 232], [480, 248], [478, 271], [492, 292], [514, 316], [445, 316], [434, 296], [427, 279], [437, 256], [437, 244], [424, 228], [419, 212], [425, 192], [435, 177]]);
  polygon("#4b668b", [[446, 161], [453, 161], [448, 178], [437, 198], [437, 214], [461, 235], [474, 252], [467, 272], [481, 293], [504, 316], [450, 316], [439, 293], [434, 277], [444, 253], [442, 239], [430, 226], [426, 211], [431, 191], [441, 175]]);
  polygon("#5b79a1", [[437, 209], [442, 225], [460, 242], [464, 254], [457, 275], [461, 289], [487, 316], [460, 316], [448, 298], [441, 271], [450, 251], [448, 240], [435, 225]]);
  for (let y = 227; y < 315; y += 6) {
    const left = y < 255 ? 432 + Math.round((y - 227) * .45) : 444 + Math.round(Math.max(0, y - 279) * .4);
    rect("#91a9c7", left + Math.floor(random() * 11), y, 4 + Math.floor(random() * 8), 1);
    rect("#7896b8", left + 8, y + 2, 7, 1);
  }

  const paths = [
    [[0, 308], [42, 293], [62, 274], [81, 250], [116, 234], [163, 226], [212, 222], [237, 232], [213, 246], [167, 242], [125, 248], [99, 266], [83, 287], [60, 305], [35, 316], [0, 316]],
    [[142, 188], [162, 188], [166, 207], [192, 218], [226, 218], [239, 230], [194, 234], [162, 220], [149, 211]],
    [[221, 210], [248, 197], [307, 198], [335, 210], [368, 220], [384, 242], [369, 258], [337, 272], [271, 276], [224, 265], [197, 248], [202, 229]],
    [[334, 224], [377, 229], [408, 241], [439, 242], [442, 255], [413, 256], [385, 246], [347, 244]],
    [[371, 187], [389, 179], [386, 202], [367, 226], [349, 232], [346, 222]],
    [[469, 241], [495, 230], [513, 211], [519, 209], [522, 220], [502, 245], [473, 257]]
  ];
  paths.forEach(path => polygon("#91a0b8", path));
  paths.forEach(path => polygon("#aab4c6", path.map(([x, y]) => [x, y - 3])));
  const onPath = (x, y, path) => {
    let inside = false;
    for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
      const [ax, ay] = path[i];
      const [bx, by] = path[j];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
    }
    return inside;
  };
  for (let y = 184; y < height; y += 5) {
    for (let x = (y % 2) * 4; x < width; x += 9) {
      if (paths.some(path => onPath(x, y, path)) && random() > .16) {
        const w = 4 + Math.floor(random() * 4);
        rect("#8594aa", x, y, w, 3);
        rect(random() > .6 ? "#ccd0d7" : "#b9c2d0", x, y - 1, w - 1, 3);
      }
    }
  }
}

function windowLight(x, y, w = 11, h = 13) {
  rect("#48313b", x - 2, y - 2, w + 4, h + 4);
  rect("#cc7b4f", x, y, w, h);
  rect("#ffd08a", x + 1, y + 1, w - 2, h - 2);
  rect("#ffe8af", x + 1, y + 1, w - 2, 3);
  rect("#9f5c47", x + Math.floor(w / 2), y, 1, h);
  rect("#a16450", x, y + Math.floor(h / 2), w, 1);
  rect("#594151", x - 3, y + h, w + 6, 2);
  rect("#d6e1e9", x - 3, y + h, w + 6, 1);
}

function cabin(x, y, w, roofH, wallH, wood, roof, door = true) {
  const eave = y + roofH;
  const end = eave + wallH;
  const peak = x + Math.floor(w * .44);
  polygon("#8c9eb8", [[x - 8, end - 2], [x + w + 13, end - 2], [x + w + 23, end + 7], [x + 1, end + 9], [x - 11, end + 4]]);
  rect(wood, x + 1, eave - 3, w - 2, wallH + 3);
  rect("#594052", x + Math.floor(w * .72), eave, Math.ceil(w * .28), wallH);
  for (let row = eave + 4; row < end; row += 5) {
    rect("#624555", x + 1, row, w - 2, 1);
    rect("#9c675d", x + 4, row + 1, Math.floor(w * .36), 1);
  }
  rect("#b77f68", x + 1, eave, 2, wallH);
  rect("#513c4c", x + w - 3, eave, 3, wallH);
  rect("#513e4b", x - 2, end - 3, w + 4, 4);
  const chimney = x + Math.floor(w * .72);
  rect("#74505c", chimney, y + 1, 8, roofH - 3);
  rect("#92606a", chimney, y + 1, 5, roofH - 3);
  rect("#523d52", chimney - 1, y, 10, 3);
  rect("#dbe3f0", chimney - 1, y - 2, 10, 2);
  polygon("#49384c", [[peak, y + 1], [x + w + 8, eave + 3], [x - 8, eave + 3]]);
  polygon(roof, [[peak, y], [x + w + 8, eave], [x - 8, eave]]);
  polygon("#768ba9", [[peak, y - 2], [x + w + 8, eave - 2], [x + w + 3, eave + 1], [x + 20, eave - 7], [x - 7, eave]]);
  polygon("#bdcde0", [[peak, y - 3], [x + w + 6, eave - 4], [x + w - 7, eave - 5], [peak + 11, eave - 14], [peak - 2, y + 4], [x + 13, eave - 8], [x - 7, eave - 3]]);
  pixelLine("#f0edf1", x - 6, eave - 4, peak, y - 4, 2);
  pixelLine("#dce5ee", peak, y - 4, x + w + 6, eave - 4, 2);
  for (let i = 0; i < 9; i++) {
    const px = x + 4 + Math.floor(random() * (w - 6));
    const py = eave - 1 - Math.floor(random() * 3);
    rect(i % 2 ? "#ccd9e8" : "#98aeca", px, py, 2 + i % 4, 2);
  }
  if (roofH >= 26) {
    polygon(wood, [[peak, y + 12], [peak + 15, eave - 2], [peak - 13, eave - 2]]);
    windowLight(peak - 3, eave - 13, 7, 7);
  }
  const firstWindow = x + Math.max(5, Math.round(w * .13));
  windowLight(firstWindow, eave + 7, w > 65 ? 13 : 9, wallH > 29 ? 13 : 9);
  if (w > 49) windowLight(x + w - 19, eave + 7, 11, wallH > 29 ? 14 : 9);
  if (door) {
    const dx = x + Math.floor(w * .49);
    rect("#4e3848", dx - 2, end - 22, 15, 20);
    rect("#754a4b", dx, end - 20, 11, 18);
    rect("#8d5753", dx + 1, end - 19, 4, 15);
    rect("#eeac65", dx + 3, end - 17, 5, 5);
    rect("#efbe7c", dx + 8, end - 10, 1, 2);
    rect("#b5c3d5", dx - 3, end - 3, 18, 3);
    rect("#dce2e8", dx - 4, end - 3, 19, 1);
    rect("#f4bc75", dx - 6, end - 19, 2, 3);
  }
}

function fence(x, y, length) {
  rect("#806273", x, y + 2, length, 2);
  rect("#785e70", x, y + 7, length, 2);
  for (let i = 0; i <= length; i += 8) {
    rect("#5f4e65", x + i, y, 3, 11);
    rect("#a3828c", x + i, y + 1, 1, 8);
    rect("#dbe4eb", x + i - 1, y - 1, 4, 2);
  }
}

function lamp(x, y) {
  polygon("#edcf9b47", [[x - 9, y - 4], [x + 8, y - 4], [x + 16, y + 1], [x + 10, y + 5], [x - 11, y + 5], [x - 16, y + 1]]);
  rect("#92a2ba", x - 7, y - 1, 15, 3);
  rect("#505066", x - 2, y - 22, 4, 22);
  rect("#858091", x - 2, y - 19, 1, 18);
  rect("#51485b", x - 4, y - 28, 8, 7);
  rect("#ffc577", x - 3, y - 28, 6, 6);
  rect("#fff0af", x - 2, y - 27, 3, 4);
  polygon("#453b50", [[x, y - 34], [x + 6, y - 28], [x - 6, y - 28]]);
  rect("#e2e5ed", x - 4, y - 30, 8, 1);
}

function gift(x, y, color, ribbon, size = 10) {
  rect("#6d6883", x - 1, y - 1, size + 3, 2);
  rect(color, x, y - size + 3, size, size - 3);
  rect("#4e4059", x + size - 2, y - size + 4, 2, size - 4);
  rect(color, x - 1, y - size + 2, size + 2, 2);
  rect(ribbon, x + Math.floor(size / 2) - 1, y - size + 1, 2, size - 1);
  rect(ribbon, x + Math.floor(size / 2) - 3, y - size, 6, 1);
}

function bench(x, y) {
  rect("#9babc0", x - 3, y, 28, 3);
  rect("#655263", x + 2, y - 10, 2, 10);
  rect("#655263", x + 21, y - 10, 2, 10);
  rect("#79555e", x, y - 10, 25, 4);
  rect("#aa7b6d", x, y - 9, 25, 1);
  rect("#9c6966", x - 1, y - 4, 27, 3);
  rect("#e2e8ef", x, y - 11, 25, 1);
}

function squareTree() {
  polygon("#8c9db8", [[249, 230], [266, 220], [297, 219], [318, 229], [304, 238], [260, 239]]);
  polygon("#d7dce4", [[251, 228], [268, 221], [297, 221], [312, 228], [302, 234], [265, 235]]);
  rect("#695052", 277, 205, 9, 23);
  rect("#9b6860", 277, 218, 3, 8);
  for (let tier = 4; tier >= 0; tier--) {
    const top = 125 + tier * 13;
    const half = 11 + tier * 5;
    const base = top + 33 + tier * 2;
    polygon(["#406e6c", "#376869", "#2e5b60", "#2b5058", "#284951"][tier], [[281, top], [286, top + 8], [281 + half, base - 4], [281 + half, base], [264, base + 1], [281 - half, base - 1], [281 - half + 2, base - 6]]);
    polygon("#679095", [[281, top + 2], [283, top + 9], [280, base - 8], [281 - half + 3, base - 5]]);
    pixelLine("#88aeb3", 281 - half + 3, base - 5, 276, base - 8);
    rect("#a5bac6", 282 + half - 11, base - 5, 7, 2);
  }
  for (const [left, right, y] of [[274, 289, 156], [265, 298, 179], [255, 308, 202]]) {
    for (let x = left; x <= right; x++) {
      const offset = (x - left) / (right - left);
      rect("#9a8b76", x, y + offset * 4 + 13 * offset * (1 - offset), 1, 1);
    }
  }
  const ornaments = [[279, 144], [284, 154], [272, 166], [290, 168], [282, 179], [265, 183], [296, 186], [276, 196], [256, 200], [287, 202], [307, 203], [269, 214], [297, 215]];
  ornaments.forEach(([x, y], i) => {
    rect(["#e9b97b", "#be6666", "#c7aed4"][i % 3], x, y, 3, 3);
    rect(["#ffe3a8", "#f28d7a", "#e2c6e1"][i % 3], x, y, 1, 1);
  });
  gift(257, 230, "#a75164", "#f0c377", 9);
  gift(300, 232, "#6b77a6", "#e9b57d", 10);
  gift(292, 234, "#527e78", "#efc480", 7);
}

function gate() {
  for (const x of [52, 96]) {
    rect("#a6b4c9", x - 4, 268, 11, 3);
    rect("#634959", x, 238, 5, 30);
    rect("#9b6b65", x, 240, 2, 27);
    rect("#e2e7ef", x - 2, 237, 8, 2);
  }
  rect("#65475b", 49, 237, 54, 5);
  rect("#9b6d69", 50, 237, 52, 2);
  rect("#dbe4ed", 49, 235, 54, 2);
  rect("#6b495c", 66, 233, 22, 8);
  rect("#ae7b71", 67, 234, 20, 5);
  gleam(77, 236, "#efd5a2", 2);
}

function gateDoors(now) {
  const opening = gateOpenedAt === null ? 0 : motion.matches ? 1 : Math.min(1, (now - gateOpenedAt) / 660);
  const span = Math.round(20 * (1 - .84 * opening));
  const rise = Math.round(opening * 8);
  for (const [hinge, side] of [[56, 1], [96, -1]]) {
    const latch = hinge + span * side;
    polygon("#5c4052", [[hinge, 249], [latch, 249 - rise], [latch, 269 - rise], [hinge, 269]]);
    for (let i = 1; i < span; i += 4) {
      const x = hinge + i * side;
      const y = 250 - Math.round(rise * i / span);
      rect(i % 8 === 1 ? "#a27a72" : "#8c6163", x, y, Math.min(3, span - i), 17);
    }
    pixelLine("#c29989", hinge, 250, latch, 250 - rise, 2);
    pixelLine("#704d5d", hinge, 263, latch, 263 - rise, 2);
    rect("#eecc8a", latch - (side > 0 ? 3 : 0), 258 - rise, 2, 2);
  }
}

function bridge() {
  polygon("#625469", [[419, 249], [441, 241], [465, 241], [485, 248], [485, 258], [464, 251], [441, 251], [420, 259]]);
  polygon("#a47d7f", [[419, 246], [441, 238], [465, 238], [485, 246], [485, 253], [464, 247], [441, 247], [420, 254]]);
  for (let i = 0; i < 11; i++) {
    const x = 421 + i * 6;
    const y = 239 + Math.floor(Math.max(0, 440 - x, x - 465) / 3);
    rect("#caa3a0", x, y + 2, 3, 6);
    rect("#755766", x + 4, y + 1, 1, 7);
  }
  pixelLine("#614c62", 418, 251, 442, 244, 2);
  pixelLine("#614c62", 442, 244, 465, 244, 2);
  pixelLine("#614c62", 465, 244, 486, 251, 2);
  for (const [x, y] of [[419, 247], [432, 242], [447, 239], [461, 239], [475, 242], [484, 247]]) {
    rect("#755669", x, y, 3, 11);
    rect("#d8dde8", x - 1, y, 4, 2);
  }
}

function makeBackdrop() {
  sky();
  ground();
  for (const [x, y, h] of [[11, 166, 42], [30, 162, 37], [113, 170, 46], [196, 171, 44], [217, 161, 44], [238, 170, 34], [328, 162, 37], [348, 169, 32], [420, 167, 38], [475, 176, 53], [551, 177, 55]]) {
    pine(x, y, h, true);
  }
  cabin(40, 123, 64, 30, 27, "#9b6257", "#694961");
  cabin(119, 126, 77, 34, 35, "#996254", "#6c4358");
  cabin(353, 119, 72, 33, 33, "#956258", "#61445d");
  cabin(490, 147, 51, 26, 27, "#97645b", "#684859");
  cabin(11, 170, 45, 21, 24, "#966461", "#69516b");
  fence(61, 181, 32);
  fence(107, 199, 24);
  fence(176, 194, 32);
  fence(363, 194, 48);
  fence(501, 205, 32);
  for (const [x, y, h] of [[5, 248, 52], [20, 258, 43], [115, 236, 26], [223, 196, 32], [326, 194, 34], [396, 225, 30], [537, 228, 36], [554, 247, 53], [524, 295, 39], [542, 308, 52], [132, 308, 35], [147, 297, 24], [7, 303, 49]]) {
    pine(x, y, h, true);
  }
  lamp(107, 226);
  lamp(205, 246);
  lamp(329, 233);
  lamp(499, 225);
  squareTree();
  gate();
  bridge();
  bench(346, 264);
  bench(217, 212);
}

function decoration(id) {
  switch (id) {
    case "gate":
      pixelLine("#4b5558", 54, 243, 76, 249);
      pixelLine("#4b5558", 76, 249, 99, 243);
      for (let i = 0; i < 9; i++) {
        const x = 56 + i * 5;
        const y = 250 - Math.floor(Math.abs(x - 76) / 4);
        rect(["#ffcb7a", "#f58b87", "#8edbbf", "#cfb0e8"][i % 4], x, y, 2, 3);
      }
      break;
    case "house":
      polygon("#315f54", [[156, 174], [162, 174], [165, 177], [165, 182], [162, 185], [156, 185], [153, 182], [153, 177]]);
      rect("#865751", 157, 178, 4, 3);
      rect("#76a383", 154, 177, 2, 3);
      rect("#e87e79", 157, 183, 5, 2);
      rect("#f4bf7c", 159, 183, 1, 1);
      break;
    case "tree":
      rect("#a36e4e", 280, 119, 2, 8);
      polygon("#8f594e", [[281, 103], [285, 112], [295, 113], [287, 119], [290, 128], [281, 123], [272, 128], [275, 119], [267, 113], [277, 112]]);
      polygon("#ffcb72", [[281, 106], [284, 114], [292, 114], [286, 118], [288, 125], [281, 121], [274, 125], [276, 118], [270, 114], [278, 114]]);
      polygon("#fff1bb", [[281, 106], [281, 118], [274, 125], [276, 118], [270, 114], [278, 114]]);
      polygon("#e9a457", [[281, 118], [292, 114], [286, 118], [288, 125], [281, 121]]);
      break;
    case "lamp":
      rect("#bd545d", 199, 227, 12, 4);
      rect("#e48a85", 203, 228, 4, 3);
      pixelLine("#aa4558", 204, 231, 201, 236, 2);
      pixelLine("#ca6670", 206, 231, 208, 235, 2);
      break;
    case "bridge":
      pixelLine("#2d665b", 420, 252, 447, 247, 3);
      pixelLine("#2d665b", 447, 247, 465, 247, 3);
      pixelLine("#2d665b", 465, 247, 485, 253, 3);
      for (const [x, y] of [[424, 253], [434, 251], [444, 249], [455, 249], [466, 249], [476, 252], [483, 254]]) {
        rect("#70a388", x, y, 3, 2);
        rect("#e78a81", x + 1, y - 1, 2, 2);
      }
      break;
    case "bench":
      gift(345, 272, "#a44c61", "#ffd085", 11);
      gift(357, 270, "#6c78a6", "#e1b78e", 9);
      gift(368, 272, "#4a8279", "#f5bd82", 12);
      break;
  }
}

const neighbors = [
  { color: "#a64d60", hat: "#d98682", route: [[82, 282], [114, 249], [167, 240], [220, 247]], party: [256, 249], box: true },
  { color: "#4b7977", hat: "#e8b679", route: [[149, 210], [184, 226], [248, 246], [280, 253]], party: [273, 254] },
  { color: "#866a9b", hat: "#b99ac3", route: [[377, 202], [360, 228], [331, 247], [300, 254]], party: [307, 247] },
  { color: "#4c6b98", hat: "#a4b7db", route: [[483, 253], [449, 243], [398, 248], [354, 263]], party: [324, 242], box: true },
  { color: "#ad754f", hat: "#edbf8c", route: [[208, 250], [222, 261], [272, 266], [330, 261]], party: [290, 256] },
  { color: "#9b5763", hat: "#d28897", route: [[510, 221], [494, 238], [467, 248], [423, 255]], party: [241, 243], box: true },
];

function person(x, y, coat, hat, time, pose = "", facing = 1) {
  const step = time && Math.floor(time / 130) % 2 ? 1 : 0;
  rect("#9aabc3", x - 4, y, 10, 2);
  rect("#49465f", x - 3, y - 4 + step, 3, 4);
  rect("#49465f", x + 1, y - 3 - step, 3, 4);
  rect(coat, x - 4, y - 10, 9, 7);
  rect("#edb58b", x - 2, y - 14, 6, 5);
  rect("#765362", x + (facing < 0 ? -2 : facing > 0 ? 2 : -1), y - 12, 1, 1);
  if (facing === 0) rect("#765362", x + 2, y - 12, 1, 1);
  rect(hat, x - 3, y - 17, 7, 4);
  rect(hat, x + 4, y - 15, 1, 2);
  rect("#eee0d3", x - 3, y - 14, 7, 1);
  rect("#edc183", x - 3, y - 10, 7, 1);
  rect("#edc183", x - 2, y - 9, 1, 3);
  if (pose === "box") gift(x + 2, y - 3, "#b46765", "#f1c285", 6);
  if (pose === "reach" || pose === "wave") {
    const arm = facing < 0 ? x - 7 : x + 4;
    rect(coat, arm, y - 12, 3, 5);
    rect("#f0c19d", arm + 1, y - 14, 2, 3);
  }
}

const greeters = [[104, 232], [125, 256], [184, 215], [226, 268], [360, 225], [403, 266]];

function position(neighbor, index, now) {
  if (motion.matches) return celebration ? neighbor.party : neighbor.route[0];
  const cycle = (now / 3100 + index * .81) % 6;
  const segment = Math.min(5, Math.floor(cycle));
  const routeIndex = segment < 3 ? segment : 6 - segment;
  const nextIndex = segment < 3 ? routeIndex + 1 : routeIndex - 1;
  const fraction = Math.min(1, (cycle - segment) * 1.25);
  const from = neighbor.route[routeIndex];
  const to = neighbor.route[nextIndex];
  return from.map((value, i) => value + (to[i] - value) * fraction);
}

function partyLights(now) {
  for (const [start, end] of [[205, 281], [281, 329], [329, 386]]) {
    for (let x = start; x <= end; x++) {
      const phase = (x - start) / (end - start);
      const y = 196 + Math.round(phase * (1 - phase) * 33);
      rect("#5d5964", x, y, 1, 1);
      if ((x - start) % 7 === 0) {
        const colors = ["#ffc985", "#ff998d", "#a3e0bd", "#d3b9eb"];
        const shade = motion.matches ? 0 : Math.floor(now / 520);
        rect(colors[(x + shade) % colors.length], x, y + 1, 2, 2);
      }
    }
  }
}

function chimneySmoke(now) {
  const chimneys = [[89, 119], [178, 122], [408, 115], [530, 143]];
  for (const [index, [x, y]] of chimneys.entries()) {
    for (let i = 0; i < 3; i++) {
      const rise = motion.matches ? 3 + i * 6 : (now / 190 + index * 4 + i * 7) % 21;
      brush.globalAlpha = .33 * (1 - rise / 24);
      const dx = x + Math.floor(rise / 3);
      const dy = y - Math.floor(rise);
      rect("#d8cada", dx - 1, dy, 5 + i, 2);
      rect("#d8cada", dx, dy - 1, 3 + i, 1);
    }
  }
  brush.globalAlpha = 1;
}

if (backdrop) makeBackdrop();
const flakes = Array.from({ length: 165 }, () => ({
  x: random() * width, y: random() * height, speed: .005 + random() * .014, size: random() > .86 ? 2 : 1,
}));
const confettiColors = ["#ffcf7e", "#ee8b88", "#a2dbbb", "#ddbee7"];
const confetti = Array.from({ length: 64 }, (_, index) => ({
  x: 211 + random() * 140,
  y: 193 - random() * 40,
  dx: (random() - .5) * .17,
  dy: -.04 - random() * .11,
  delay: random() * 420,
  color: confettiColors[index % confettiColors.length],
}));
brush = context;

function drawConfetti(now) {
  if (!celebration || motion.matches) return;
  const elapsed = now - celebration.start;
  if (elapsed >= 2100) return;
  for (const piece of confetti) {
    const time = elapsed - piece.delay;
    if (time < 0) continue;
    brush.globalAlpha = Math.min(1, (2100 - elapsed) / 500);
    const x = piece.x + piece.dx * time;
    const y = piece.y + piece.dy * time + .00009 * time ** 2;
    const sideways = Math.floor(time / 100) % 2 === 0;
    rect(piece.color, x, y, sideways ? 3 : 2, sideways ? 2 : 3);
  }
  brush.globalAlpha = 1;
}

function draw(now) {
  if (job && (motion.matches || now - job.start >= 560)) complete(job.site, now);
  advanceWalk(now);

  const next = sites[finished.size];
  const camera = cameraView(next, now);
  context.save();
  context.imageSmoothingEnabled = false;
  context.scale(camera.zoom, camera.zoom);
  context.translate(-camera.x, -camera.y);
  if (backdrop) context.drawImage(backdrop, 0, 0);
  else { seed = 427; makeBackdrop(); }
  chimneySmoke(now);
  gateDoors(now);
  if (!visiting) decoration("tree");
  finished.forEach(decoration);
  if (celebration) partyLights(now);

  const characters = neighbors.map((neighbor, index) => {
    const { color: coat, hat } = neighbor;
    if (!visiting) {
      return { x: 236 + index * 18, y: 228 + (index % 3) * 3, coat, hat, pose: "wave", facing: 0 };
    }
    if (celebration) {
      const t = motion.matches ? 1 : Math.min(1, (now - celebration.start) / 1250);
      const [x, y] = blend(celebration.from[index], neighbor.party, t);
      return { x, y, coat, hat, pose: "reach", facing: 0 };
    }
    if (finished.has("gate")) {
      const [x, y] = greeters[index];
      const nearby = Math.hypot(player[0] - x, player[1] - y) < 44;
      return { x, y, coat, hat, pose: nearby ? "wave" : neighbor.box ? "box" : "", facing: Math.sign(player[0] - x) };
    }
    const [x, y] = position(neighbor, index, now);
    return { x, y, coat, hat, pose: neighbor.box ? "box" : "" };
  });
  if (visiting && !celebration) {
    characters.push({ x: player[0], y: player[1], coat: "#665393", hat: "#eebf75", pose: job ? "reach" : "", walking: Boolean(walk) });
  }
  if (job) {
    const [x, y] = job.site.worker;
    characters.push({ x, y, coat: job.site.color, hat: "#deb395", pose: "reach" });
    if (now - job.start > 240) gleam(job.site.x, job.site.y - 6, "#ffdc99", 3);
  }
  characters.sort((a, b) => a.y - b.y);
  for (const { x, y, coat, hat, pose, facing, walking } of characters) {
    const cheer = (!visiting || celebration) && !motion.matches;
    const hop = cheer && Math.floor(now / 330 + x) % 3 === 0 ? 1 : 0;
    person(Math.round(x), Math.round(y) - hop, coat, hat, motion.matches || !(walking || cheer) ? 0 : now, pose, facing);
  }
  for (const flake of flakes) {
    const time = motion.matches ? 0 : now;
    const x = (flake.x + width + Math.sin(time / 1800 + flake.y) * 6) % width;
    const y = (flake.y + time * flake.speed) % height;
    rect(flake.size === 2 ? "#edf0f4" : "#c7d4e7", x, y, flake.size, flake.size);
  }
  drawConfetti(now);
  context.restore();
  return controls(camera, next, now);
}

function blend(from, to, t) {
  return from.map((value, i) => value + (to[i] - value) * t);
}

function beginWalk(site, now, pause = 0) {
  const points = [player, ...site.path];
  const lengths = site.path.map(([x, y], index) => Math.hypot(x - points[index][0], y - points[index][1]));
  const distance = lengths.reduce((total, length) => total + length, 0);
  walk = { points, lengths, distance, start: now + pause, duration: Math.max(650, distance * 12) };
}

function advanceWalk(now) {
  if (!walk) return;
  const progress = motion.matches ? 1 : Math.max(0, Math.min(1, (now - walk.start) / walk.duration));
  if (progress === 1) {
    player = walk.points[walk.points.length - 1];
    walk = null;
    return;
  }
  let remaining = (progress ** 2 * (3 - 2 * progress)) * walk.distance;
  for (let i = 0; i < walk.lengths.length; i++) {
    const length = walk.lengths[i];
    if (remaining <= length) {
      player = blend(walk.points[i], walk.points[i + 1], length ? remaining / length : 0);
      return;
    }
    remaining -= length;
  }
}

function cameraView(next, now) {
  let zoom = narrow.matches ? 2.12 : 1.70;
  let [x, y] = player;
  let aimY = next ? next.y + (y - next.y) * .55 : 170;
  if (next && next.id === "tree") aimY -= 12;
  if (walk) {
    const remaining = motion.matches ? 0 : walk.start + walk.duration - now;
    const arrival = Math.max(0, 1 - remaining / 300);
    aimY = (y - 35) * (1 - arrival) + aimY * arrival;
  }
  if (!visiting) {
    zoom = narrow.matches ? 1.98 : 1.83;
    x = 281;
    aimY = 185;
  }
  if (celebration) {
    const t = motion.matches ? 1 : Math.min(1, (now - celebration.start) / 900);
    zoom += ((narrow.matches ? 1.40 : 1.04) - zoom) * t;
    x += (281 - x) * t;
    aimY = 170;
  }
  return {
    zoom,
    x: Math.max(0, Math.min(width - width / zoom, x - width / zoom / 2)),
    y: Math.max(0, Math.min(height - height / zoom, aimY - height / zoom / 2)),
  };
}


function controls(camera, next, now) {
  const marker = visiting && next && !walk && !job
    ? { id: next.id, label: next.label, left: (next.x - camera.x) * camera.zoom / width * 100,
        top: Math.max(13, Math.min(86, (next.y - camera.y) * camera.zoom / height * 100)) }
    : null;
  let road = null;
  if (visiting && gateOpenedAt !== null && now - gateOpenedAt >= 660 && !celebration && !job &&
      (walk || (next && next.id === 'house'))) {
    const closest = greeters.reduce((a, b) => Math.abs(a[0] - player[0]) <= Math.abs(b[0] - player[0]) ? a : b);
    const left = (closest[0] - camera.x) * camera.zoom / width * 100;
    road = { left: Math.min(77, Math.max(23, left)), top: (closest[1] - 20 - camera.y) * camera.zoom / height * 100 };
  }
  return { visiting, count: finished.size, celebrating: !!celebration, marker, road };
}

function complete(site, now) {
  job = null;
  finished.add(site.id);
  if (site.id === 'gate') gateOpenedAt = now;
  const next = sites[finished.size];
  if (next) beginWalk(next, now, site.id === 'gate' ? 660 : 0);
  else celebration = { start: now, from: greeters };
}

return {
  draw,
  start() { visiting = true; },
  decorate(id, now) {
    const next = sites[finished.size];
    if (visiting && next && next.id === id && !walk && !job) job = { site: next, start: now };
  },
  restart() {
    finished.clear();
    job = walk = gateOpenedAt = celebration = null;
    visiting = false;
    player = sites[0].path[0];
  },
};
}

module.exports = { createTown };
