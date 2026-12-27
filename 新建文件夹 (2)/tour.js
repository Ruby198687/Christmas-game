function launch(host) {
  const { width, height, density, canvas } = host;
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / width, canvas.height / height);
  const top = Math.max(16, host.top + 16);
  const bottom = height - Math.max(24, host.bottom + 16);
  const pictures = {};
  let failed = false;
  let phase = 'invitationCover';
  let age = 0;
  let snowTime = 0;
  let hits = [];
  const hung = new Set();
  const decorated = new Set();
  const hooks = [
    { points: [[240, 648], [320, 602], [406, 557]], label: '左侧', colors: ['#ff585d', '#ffd878'] },
    { points: [[430, 587], [512, 617], [594, 587]], label: '中央', colors: ['#77dfb0', '#ffcf6e'] },
    { points: [[618, 553], [702, 596], [787, 648]], label: '右侧', colors: ['#ff8b75', '#a6d8ff'] },
  ];
  // Foot positions measured in each 1024 × 1536 background.
  const gateRoad = [[520, 1375], [545, 1240], [557, 1130], [527, 1040], [488, 980], [474, 952]];
  const porchRoad = [[432, 1490], [460, 1360], [482, 1260], [519, 1150], [542, 1080], [554, 1018], [557, 966]];
  const townRoad = [[365, 1290], [327, 1248], [365, 1140], [420, 1045], [447, 952], [420, 914], [432, 861],
    [375, 785], [287, 719], [256, 644], [272, 560], [247, 506], [225, 486]];
  const lampApproach = [[625, 1480], [664, 1370], [634, 1280], [594, 1212]];
  const benchRoad = [[447, 952], [512, 920], [550, 878], [566, 825], [569, 776], [588, 738], [630, 724], [675, 716], [706, 721]];
  const benchStop = benchRoad.at(-1);
  const plazaCrossing = [...benchRoad.slice(5).reverse(), [526, 746], [465, 768]];
  const benchConnections = {
    lamp: [...plazaCrossing, [445, 811], townRoad[6], townRoad[5]],
    porch: [...plazaCrossing, [416, 780], ...townRoad.slice(7)],
  };
  const treeApproach = [[432, 861], [460, 813], [487, 767], [518, 728]];
  const treeStop = treeApproach.at(-1);
  const treePostman = { x: 624, y: 730, direction: 'left', opacity: 1, moving: false };
  const treePlayer = [568, 737];
  const treeHelper = { id: 0, x: 478, y: 730, direction: "right" };
  const treeElder = { id: 1, x: 416, y: 748, direction: "right" };
  const treeGuests = [
    { id: 4, x: 617, y: 757, direction: "left", start: 4500, line: "待会还有烟花哦，务必赏光" },
    { id: 2, x: 453, y: 773, direction: "right", start: 8000, line: "新的一年会有好运的！" },
    { id: 3, x: 607, y: 789, direction: "left", start: 11500, line: "和我们一起拆礼物吧" },
  ];
  const benchToTree = [...plazaCrossing.slice(0, -1), treeStop];
  const stations = [
    { id: 'porch', node: 12, marker: [240,493], label: '去木屋', arrival: 'arriving', task: '挂花环' },
    { id: 'lamp', node: 5, marker: [368,902], label: '去路灯', arrival: 'lampArrival', task: '系红丝带' },
    { id: 'bridge', node: 3, marker: [400,1110], label: '去小桥', arrival: 'bridgeArrival', task: '挂松枝' },
    { id: 'bench', node: 4, marker: [709,752], label: '去长椅', arrival: 'benchFacing', task: '摆放礼物' },
    { id: 'star', node: 6, marker: [512,668], label: '去圣诞树', arrival: 'treeArrival', requires: ['gate','porch','lamp','bridge','bench'] },
  ];
  let currentStop = null;
  let destination = null;
  let activeTrail = null;
  const greetingDuration = 2450;
  // Each leg follows open pavement in the original town image.
  const patrolSpeed = .038;
  const patrolPaths = [
    { points: [[517, 919], [505, 850], [476, 836],
      [407, 802], [302, 750], [240, 685], [237, 608], [278, 555], [355, 515], [403, 479],
      [387, 451], [362, 432], [350, 415]], wait: 5000 },
    { points: [[655, 398], [654, 416], [649, 444], [660, 477], [670, 512], [620, 516],
      [567, 513], [513, 506], [457, 513], [398, 527], [337, 557], [283, 590],
      [252, 639], [268, 702], [335, 755], [431, 790], [497, 820], [515, 863], [517, 919]], wait: 0 },
  ].flatMap(({ points, wait }) => {
    const legs = points.slice(1).map((end, index) => {
      const start = points[index];
      return { start, end, duration: Math.hypot(end[0] - start[0], end[1] - start[1]) / patrolSpeed,
        entrance: index === 0 && !wait, exit: index === points.length - 2 && !!wait };
    });
    if (wait) legs.push({ duration: wait });
    return legs;
  });
  const postalPause = 2300;
  const patrolDuration = patrolPaths.reduce((total, leg) => total + leg.duration, postalPause);
  let routeTime = 0;
  let patrolTime = 0;
  let conversationTime = null;
  let greeted = false;
  let hookHits = [];
  let frame = null;
  let previous = null;
  let running = false;

  const residentNames = ["woodcutter","elder","hooded-girl","gift-boy","lantern-woman"];
  const assets = ['gate', 'porch', 'player', 'town', 'postman', 'lamp', 'bridge', 'bench', 'gifts', ...residentNames.flatMap(name => [name + '-walk', name + '-wave']), 'hooded-girl-fortune', 'overview'];
  for (const name of assets) {
    const image = host.image();
    image.onload = () => { pictures[name] = image; };
    const extension = ['town','overview','gate','porch','bench','bridge','lamp'].includes(name) ? 'jpg' : 'png';
    const source = name + '.' + extension;
    image.onerror = () => {
      failed = true;
      host.onAssetError?.(source);
    };
    image.src = source;
  }

  function rect(x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  function text(value, x, y, size, color, align = 'left') {
    ctx.font = 'bold ' + size + 'px sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  function button(label, action) {
    const w = Math.min(width - 48, 132);
    const x = (width - w) / 2;
    const y = bottom - 54;
    rect(x, y + 14, w, 30, '#462d32');
    rect(x, y + 11, w, 30, '#f5d091');
    text(label, width / 2, y + 26, 14, '#352438', 'center');
    hits.push({ x, y, w, h: 54, action });
  }

  function background(name, zoom, focus, horizontalFocus = .5, clearance = null) {
    const image = pictures[name];
    const span = Math.max(width, height * 2 / 3) * zoom;
    const h = Math.max(height, span * 1.5);
    const x = (width - span) * horizontalFocus;
    const y = clearance ? Math.max((height - h) * focus, clearance.screenY - clearance.sourceY * h / 1536)
      : (height - h) * focus;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, x, y, span, h);
    return (u, v) => [x + u * span, y + v * h, span];
  }

  function gateLights(map) {
    const gatePoint = ([x, y]) => map(x / pictures.gate.width, y / pictures.gate.height);
    for (const [index, hook] of hooks.entries()) {
      const [start, middle, end] = hook.points.map(gatePoint);
      const [x, y, span] = middle;
      if (!hung.has(index)) {
        if (phase !== 'gate') continue;
        rect(x - 16, y - 11, 32, 22, '#1c223bea');
        rect(x - 16, y - 11, 32, 1, '#ffcf82');
        text(hook.label, x, y, 12, '#ffe7bb', 'center');
        hookHits.push({ x, y, index });
        continue;
      }
      const scale = span / pictures.gate.width;
      ctx.beginPath();
      ctx.moveTo(start[0], start[1]);
      ctx.lineTo(x, y);
      ctx.lineTo(end[0], end[1]);
      ctx.lineWidth = 3 * scale;
      ctx.strokeStyle = '#274132';
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = i < 3 ? start : middle;
        const b = i < 3 ? middle : end;
        const t = (i % 3) / 3;
        const bx = i === 6 ? end[0] : a[0] + (b[0] - a[0]) * t;
        const by = i === 6 ? end[1] : a[1] + (b[1] - a[1]) * t;
        rect(bx - 8 * scale, by, 16 * scale, 19 * scale, '#ffd17755');
        rect(bx - 4 * scale, by + 2 * scale, 8 * scale, 12 * scale, hook.colors[i % 2]);
        rect(bx - 1 * scale, by + 4 * scale, 3 * scale, 5 * scale, '#fff0bc');
      }
    }
  }

  function wreath(map, scale) {
    const [x, y, span] = map(.589, .445);
    const radius = span * .071 * scale;
    const dot = radius * .46;
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12;
      const dx = x + Math.cos(a) * radius;
      const dy = y + Math.sin(a) * radius;
      rect(dx - dot / 2, dy - dot / 2, dot, dot, ['#214736', '#376344', '#56804b'][i % 3]);
      if (i % 4 === 0) rect(dx, dy, dot * .42, dot * .42, '#dc6356');
    }
    rect(x - dot, y - radius - dot * .65, dot * 2, dot, '#b73c48');
    rect(x - dot * .25, y - radius - dot * .45, dot * .5, dot * .75, '#f49275');
  }

  function traveler(map, x, y, relativeHeight, direction, walkTime = null) {
    const [px, py, span] = map(x, y);
    const cellWidth = 40;
    const cellHeight = 64;
    const scale = span * relativeHeight / 59;
    const frame = walkTime === null ? 0 : [1, 0, 2, 0][Math.floor(walkTime / 125) % 4];
    const column = { front: 0, back: 1, left: 2, right: 3 }[direction];
    rect(px - 9 * scale, py - scale, 18 * scale, 2 * scale, '#243a568c');
    ctx.drawImage(
      pictures.player, column * cellWidth, frame * cellHeight, cellWidth, cellHeight,
      px - cellWidth * scale / 2, py - 61 * scale, cellWidth * scale, cellHeight * scale,
    );
  }

  function ribbon(map, u, v, proportion) {
    const [x, y, span] = map(u, v);
    const unit = span * proportion;
    const pixel = (a, b, w, h, color) => rect(x + a * unit, y + b * unit, w * unit, h * unit, color);
    pixel(-5, -1, 10, 4, '#9f243b');
    pixel(-10, -5, 8, 8, '#b02a42');
    pixel(2, -5, 8, 8, '#b02a42');
    pixel(-8, -4, 5, 2, '#ed6767');
    pixel(4, -4, 5, 2, '#ed6767');
    pixel(-7, 3, 4, 9, '#c13148');
    pixel(3, 3, 4, 11, '#9f243b');
    pixel(-2, -2, 4, 6, '#f27870');
  }

  function garland(map, points, size) {
    for (let k = 1; k < points.length; k++) {
      const [ax, ay] = points[k - 1];
      const [bx, by] = points[k];
      const sprays = Math.ceil(Math.hypot(bx - ax, by - ay) / (size * 3));
      for (let i = 0; i <= sprays; i++) {
        const t = i / sprays;
        const [x, y, span] = map((ax + (bx - ax) * t) / 1024,
          (ay + (by - ay) * t + 2 * size * t * (1 - t)) / 1536);
        const s = span * size / 1024;
        rect(x - s * 1.8, y, s * 3.6, s * 2.4, '#22483c');
        rect(x - s, y - s * .6, s * 1.7, s * 2.4, '#47775c');
        if (i % 4 === 1) rect(x, y + s, s * .75, s * .75, '#c65951');
      }
    }
  }

  function gifts(map, x, y, size) {
    const [left, bottom, span] = map(x / 1024, y / 1536);
    const width = size * span / 1024;
    const height = width * pictures.gifts.height / pictures.gifts.width;
    ctx.drawImage(pictures.gifts, left, bottom - height, width, height);
  }

  function treeDecorations(map, bands, star) {
    const rows = [
      [[427, 605], [453, 624], [495, 637], [538, 634], [576, 619], [600, 597]],
      [[442, 557], [472, 576], [513, 583], [552, 576], [580, 558]],
      [[456, 506], [483, 523], [518, 530], [550, 522], [568, 508]],
      [[475, 471], [498, 483], [526, 486], [546, 472]],
    ];
    const colors = ['#ffca66', '#ff8a80', '#a6e6d0', '#ffe8a5'];
    const point = ([x, y]) => map(x / 1024, y / 1536);
    for (const [row, line] of rows.slice(0, bands).entries()) {
      ctx.beginPath();
      for (const [i, at] of line.entries()) {
        const [x,y,span] = point(at);
        ctx.lineWidth = Math.max(.6, 2 * span / 1024);
        if (i === 0) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
      }
      ctx.strokeStyle = '#c5ac5d';
      ctx.stroke();
      for (let i = 1; i < line.length; i++) {
        const [ax,ay] = line[i - 1], [bx,by] = line[i];
        for (const t of [.25,.75]) {
          const [x,y,span] = point([ax+(bx-ax)*t, ay+(by-ay)*t]);
          const unit = span / 1024;
          rect(x-6*unit,y-5*unit,12*unit,11*unit,'#ffc7644d');
          rect(x-3*unit,y-3*unit,6*unit,7*unit,colors[(i*2+row+(t>.5?1:0))%4]);
          rect(x-unit,y-2*unit,2*unit,3*unit,'#fff3c9');
        }
      }
    }
    if (!star) return;
    const [x,y,span] = point([514,404]);
    const u = span / 1024;
    const radius = (19 + 1.5 * Math.sin(snowTime / 330)) * u;
    for (const [size, color] of [[52,'#ffc44f22'],[36,'#ffce6255']]) {
      rect(x-size*u/2,y-size*u/2,size*u,size*u,color);
    }
    fivePointStar(x, y, radius, Math.max(1, 2*u));
    rect(x-3*u,y-3*u,6*u,6*u,'#fff3ba');
  }

  function fivePointStar(x, y, radius, outline) {
    ctx.beginPath();
    for (let i=0; i<10; i++) {
      const angle = i*Math.PI/5 - Math.PI/2;
      const r = radius * (i%2 ? .46 : 1);
      const px = x + Math.cos(angle)*r, py = y + Math.sin(angle)*r;
      if (!i) ctx.moveTo(px,py);
      else ctx.lineTo(px,py);
    }
    ctx.closePath();
    ctx.lineWidth = outline;
    ctx.strokeStyle = '#e69739';
    ctx.fillStyle = '#ffdc73';
    ctx.stroke();
    ctx.fill();
  }

  function treeHandoff(map) {
    const progress = phase === 'treeHandoff' ? Math.min(1, age / 850) : 1;
    const [x, y, span] = map((treePostman.x + 44 * (1 - progress)) / 1024, treePostman.y / 1536);
    const unit = span * .065 / 59;
    const step = progress < 1 ? [1, 0, 2, 0][Math.floor(age / 140) % 4] : 0;
    ctx.drawImage(pictures.postman, 5 * 44, step * 64, 44, 64,
      x - 22 * unit, y - 64 * unit, 44 * unit, 64 * unit);
    if (progress < 1 || !['treeHandoff', 'treeStar'].includes(phase)) return;
    const [giftX, giftY] = map((phase === 'treeStar' ? 583 : 607) / 1024, 706 / 1536);
    fivePointStar(giftX, giftY, 12 * unit, Math.max(1, unit));
    if (phase !== 'treeHandoff') return;
    const left = Math.max(12, Math.min(width - 144, x - 66));
    const bubbleY = y - 64 * unit - 35;
    rect(left, bubbleY, 132, 27, '#fff0d3');
    text('就差树顶啦！', left + 66, bubbleY + 14, 13, '#352438', 'center');
  }

  function drawTreeHelpers(map) {
    let dialogue;
    const installing = phase === 'treeInstall';
    const approach = phase === 'treeStar' ? Math.min(age / 900, 1) : 1;
    const finished = phase === 'treeThanks' || phase === 'starDone';
    if (installing || finished) {
      for (const x of [484, 504]) {
        const [px, py, span] = map(x / 1024, 425 / 1536);
        rect(px, py, span * 5 / 1024, span * 293 / 1024, '#80563b');
      }
      for (let y = 434; y < 718; y += 22) {
        const [px, py, span] = map(484 / 1024, y / 1536);
        rect(px, py, span * 25 / 1024, span * 4 / 1024, '#ba8956');
      }
    }
    const progress = installing ? Math.min(1, age / 2600) : 0;
    const climb = progress <= .5 ? progress * 2 : (1 - progress) * 2;
    const helper = { ...treeHelper, x: installing ? 495 : treeHelper.x - 95 * (1 - approach),
      y: installing ? treeHelper.y - 280 * climb : treeHelper.y,
      direction: installing ? 'back' : 'right', moving: approach < 1 || installing };
    drawResident(map, helper, .065, age);
    if (installing && progress < .5) {
      const [x,y,span] = map((helper.x + 18) / 1024, (helper.y - 46) / 1536);
      fivePointStar(x, y, span * .012, 1);
    }
    if (phase === 'treeStar' && approach === 1) {
      const [x,y] = map(.45, .417);
      dialogue = [x, y, '我来帮忙，我有梯子'];
    }
    if (finished) {
      const entry = phase === 'treeThanks' ? Math.min(1, age / 1050) : 1;
      drawResident(map, { ...treeElder, x: treeElder.x - 66 * (1 - entry), moving: entry < 1 }, .064, age);
      if (entry === 1 && phase === 'treeThanks' && age < treeGuests[0].start) {
        const [x,y] = map(.40, .425);
        dialogue = [x, y, '年轻人，感谢你的帮助，今晚的小镇真漂亮！'];
      }
      for (const guest of treeGuests) {
        const elapsed = phase === 'starDone' ? Infinity : age - guest.start;
        if (elapsed < 0) continue;
        const walk = Math.min(1, elapsed / 950);
        const offset = guest.id === 2 ? -64 : 58;
        drawResident(map, { ...guest, x: guest.x + offset * (1 - walk), y: guest.y + 22 * (1 - walk),
          direction: walk < 1 ? (offset > 0 ? 'left' : 'right') : guest.direction, moving: walk < 1 },
          guest.id === 3 ? .055 : .064, age);
        if (elapsed >= 950 && elapsed < 3500) {
          const [x, y] = map(guest.x / 1024, (guest.y - 76) / 1536);
          dialogue = [x, y, guest.line];
        }
      }
    }
    return dialogue;
  }

  function drawTree() {
    // The star halo starts at y=378 in the map artwork.
    const zoom = Math.min(2.7, width * 3.5 / Math.max(width, height * 2 / 3));
    const map = background('town', zoom, .32, .5, { sourceY: 378, screenY: top + 76 });
    const walk = phase === 'treeArrival' ? Math.min(1, age / 850) : 1;
    const bands = phase === 'treeLighting' ? Math.min(4, 1 + Math.floor(age / 250))
      : ['treeHandoff', 'treeStar', 'treeInstall', 'treeThanks', 'starDone'].includes(phase) ? 4 : 0;
    treeDecorations(map, bands, decorated.has('star'));
    if (['treeHandoff', 'treeStar', 'treeInstall', 'treeThanks', 'starDone'].includes(phase)) treeHandoff(map);
    const dialogue = ['treeStar', 'treeInstall', 'treeThanks', 'starDone'].includes(phase) ? drawTreeHelpers(map) : null;
    traveler(map, (treePlayer[0] + 12 * (1 - walk)) / 1024, (treePlayer[1] + 65 * (1 - walk)) / 1536, .065,
      phase === 'treeHandoff' ? 'right' : 'back',
      walk < 1 ? age : null);
    if (dialogue) residentBubble(...dialogue);
  }

  function drawBridge() {
    const entering = phase === 'bridgeArrival';
    const crossing = phase === 'bridgeCross';
    const left = phase === 'bridgeLeft' || phase === 'bridgeDone';
    const walk = entering ? Math.min(1, age / 1250) : 1;
    const cross = left ? 1 : crossing ? Math.min(1, age / 1150) : 0;
    const map = background('bridge', 1, .6, .69 - .38 * cross);
    const [x, y] = roadPosition([[500, 1410], [563, 1220], [624, 1000], [650, 827]], walk);
    if (crossing || left) garland(map, [[681, 539], [726, 610], [779, 693], [838, 786], [887, 867]], 8);
    if (phase === 'bridgeDone') garland(map, [[320, 542], [283, 613], [239, 699], [192, 792], [147, 871]], 8);
    traveler(map, x - cross * 256 / 1024, y + Math.sin(cross * Math.PI) * 32 / 1536, .30 - walk * .10,
      crossing || left ? 'left' : walk < .85 ? 'back' : 'right', (entering || crossing) ? age : null);
  }

  function roadPosition(road, progress) {
    const startY = road[0][1];
    const endY = road[road.length - 1][1];
    const y = startY + (endY - startY) * progress;
    const next = road.findIndex((point, index) => index > 0 && point[1] <= y);
    const [ax, ay] = road[next - 1];
    const [bx, by] = road[next];
    const x = ax + (bx - ax) * (y - ay) / (by - ay);
    return [x / 1024, y / 1536];
  }

  function makeTrail(from, to) {
    const start = from?.node ?? 0;
    let points = from?.id === 'bench' ? benchConnections[to.id] : undefined;
    if (to.id === 'star' && from?.id === 'bench') points = benchToTree;
    if (to.id === 'bench' && benchConnections[from?.id]) points = benchConnections[from.id].slice().reverse();
    if (!points) {
      points = townRoad.slice(Math.min(start, to.node), Math.max(start, to.node) + 1);
      if (start > to.node) points.reverse();
      if (from?.id === 'bench') points.unshift(...benchRoad.slice(1).reverse());
      if (to.id === 'bench') points.push(...benchRoad.slice(1));
      if (to.id === 'star') points.push(...treeApproach.slice(1));
    }
    const legs = points.slice(1).map((end, i) => {
      const start = points[i];
      return { start, end, duration: Math.hypot(end[0] - start[0], end[1] - start[1]) / .15 };
    });
    return { legs, duration: legs.reduce((sum, leg) => sum + leg.duration, 0), end: points.at(-1) };
  }

  function mapPosition() {
    if (phase === 'benchFacing') return { x: benchStop[0], y: benchStop[1], direction: 'front' };
    if (phase !== 'townWalk') {
      const [x, y] = currentStop?.id === 'bench' ? benchStop : currentStop?.id === 'star' ? treePlayer : townRoad[currentStop?.node ?? 0];
      return { x, y, direction: 'back' };
    }
    let time = routeTime;
    for (const leg of activeTrail.legs) {
      if (time < leg.duration) {
        const [x, y] = leg.start;
        const dx = leg.end[0] - x;
        const dy = leg.end[1] - y;
        return { x: x + dx * time / leg.duration, y: y + dy * time / leg.duration, direction: facing(dx, dy) };
      }
      time -= leg.duration;
    }
    return { x: activeTrail.end[0], y: activeTrail.end[1], direction: 'back' };
  }

  function goTo(station) {
    destination = station;
    activeTrail = makeTrail(currentStop, station);
    routeTime = 0;
    change('townWalk');
  }

  function postalPosition() {
    if (decorated.has('star')) return treePostman;
    let time = patrolTime % patrolDuration;
    if (time < postalPause) {
      const [x, y] = patrolPaths[0].start;
      return { x, y, direction: 'front', opacity: 1, moving: false };
    }
    time -= postalPause;
    for (const { start, end, duration, entrance, exit } of patrolPaths) {
      if (time < duration) {
        if (!start) return null;
        const dx = end[0] - start[0];
        const dy = end[1] - start[1];
        const progress = time / duration;
        const opacity = entrance ? progress : exit ? 1 - progress : 1;
        return { x: start[0] + dx * progress, y: start[1] + dy * progress, direction: facing(dx, dy), opacity, moving: true };
      }
      time -= duration;
    }
    return null;
  }

  function facing(dx, dy) {
    return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
  }

  function updateEncounter(elapsed) {
    if (conversationTime !== null) {
      conversationTime += elapsed;
      if (conversationTime >= greetingDuration) conversationTime = null;
      return;
    }
    if (!neighborChat?.actors.some(actor => actor.id === 'postal')) patrolTime += elapsed;
    if (phase !== 'townWalk') return;
    routeTime = Math.min(activeTrail.duration, routeTime + elapsed);
    if (greeted || neighborChat) return;
    const { x, y } = mapPosition();
    const postal = postalPosition();
    if (postal && postal.opacity === 1 && Math.hypot(x - postal.x, y - postal.y) <= 112) {
      greeted = true;
      conversationTime = 0;
    }
  }


  // Each walk begins and ends at a doorway or a town exit.
  const residentPlans = [
    { delay: 1200, speed: .047, trips: [
      [[346,432],[365,484],[317,533],[264,617],[273,700],[326,764],[407,814],[453,908],[459,984],[419,1054],[365,1147],[323,1242],[302,1282]],
      [[618,1498],[563,1453],[534,1373],[513,1323],[391,1302],[327,1242],[367,1142],[429,1048],[460,970],[487,876],[532,801],[609,734],[656,684],[673,608],[665,524],[652,447],[653,390]]
    ], away: 19000 },
    { delay: 6500, speed: .029, trips: [
      [[652,390],[650,451],[670,510],[694,574],[684,643],[649,708],[593,759],[547,772]],
      [[351,430],[369,485],[325,520],[280,561],[257,628],[258,689],[279,731],[324,750],[373,776],[419,787],[471,790],[547,772]]
    ], rest: 6200, away: 26000 },
    { delay: 3300, speed: .040, trips: [
      [[752,490],[720,538],[690,568],[677,610],[674,661],[643,713],[581,738],[521,749],[466,762],[409,780],[352,762],[305,731],[266,687],[259,644],[276,573],[325,525],[366,491],[361,448],[347,421]],
      [[650,390],[649,440],[660,495],[676,531],[718,544],[752,493]]
    ], away: 22500 },
    { delay: 2300, speed: .053, trips: [
      [[650,390],[650,455],[665,509],[688,576],[686,642],[651,704],[618,730],[571,751],[547,752]]
    ], away: 24000, rest: 4200 },
    { delay: 8800, speed: .036, trips: [
      [[349,421],[368,470],[325,512],[279,554],[247,537],[226,509],[211,484]],
      [[654,390],[650,457],[669,510],[621,515],[561,511],[500,512],[439,520],[377,533],[325,550],[275,552],[246,524],[211,484]]
    ], away: 29000, rest: 11500, stool: true }
  ].map(plan => ({
    ...plan,
    trips: plan.trips.map(points => points.slice(1).map((end, index) => ({
      start: points[index], end,
      duration: Math.hypot(end[0] - points[index][0], end[1] - points[index][1]) / plan.speed,
    }))),
  }));
  let residentClocks = residentPlans.map(plan => -plan.delay);
  let neighborChat = null;
  let encounterClock = 0;
  const pairReadyAt = new Map();

  function resetNeighbors() {
    residentClocks = residentPlans.map(plan => -plan.delay);
    neighborChat = null;
    encounterClock = 0;
    pairReadyAt.clear();
  }

  function residentAt(id) {
    const plan = residentPlans[id];
    const wait = (plan.rest || 0) + plan.away;
    const cycle = plan.trips.reduce((sum, trip) => sum + wait + trip.reduce((n, leg) => n + leg.duration, 0), 0);
    let t = residentClocks[id] % cycle;
    if (t < 0 || (id === 3 && decorated.has('bench')) || decorated.has('star')) return null;
    for (const trip of plan.trips) {
      const tripTime = t;
      for (const leg of trip) {
        if (t < leg.duration) {
          const [ax, ay] = leg.start, [bx, by] = leg.end;
          const p = t / leg.duration;
          return {id, x: ax + (bx-ax)*p, y: ay+(by-ay)*p, direction: facing(bx-ax, by-ay),
            moving: true, opacity: Math.min(1, tripTime / 650)};
        }
        t -= leg.duration;
      }
      if (t < wait) {
        if (t >= (plan.rest || 0) + 600) return null;
        const [x,y] = trip.at(-1).end;
        return {id,x,y,direction:'front', moving:false, seated:plan.stool && t >= 300,
          opacity: Math.min(1, ((plan.rest || 0) + 600 - t) / 600)};
      }
      t -= wait;
    }
    return null;
  }

  function residentsAt() {
    return residentPlans.map((_,id) => residentAt(id)).filter(Boolean).sort((a,b) => a.y-b.y);
  }

  function updateNeighbors(elapsed) {
    encounterClock += elapsed;
    if (neighborChat) {
      neighborChat.left -= elapsed;
      if (neighborChat.left <= 0) neighborChat = null;
    }
    for (const [id] of residentPlans.entries()) {
      if (residentInteraction?.id !== id && !neighborChat?.actors.some(actor => actor.id === id)) residentClocks[id] += elapsed;
    }
    if (residentInteraction || neighborChat || conversationTime !== null || decorated.has('star')) return;
    const actors = residentsAt().filter(actor => actor.opacity >= 1 && !actor.seated);
    actors.push({...mapPosition(), id: 'player', moving: phase === 'townWalk'});
    const postal = postalPosition();
    if (postal?.opacity === 1) actors.push({...postal, id:'postal'});
    for (let i=0;i<actors.length;i++) {
      for (const other of actors.slice(i+1)) {
        const actor = actors[i];
        if (typeof actor.id !== 'number' && typeof other.id !== 'number') continue;
        if (!(actor.moving || other.moving) || Math.hypot(actor.x-other.x, actor.y-other.y) > 56) continue;
        const key = [actor.id,other.id].sort().join(':');
        if ((pairReadyAt.get(key) || 0) > encounterClock) continue;
        pairReadyAt.set(key, encounterClock + 22000);
        neighborChat = {actors:[actor,other], left:2100, player:other.id==='player'};
        return;
      }
    }
  }

  let residentInteraction = null;

  function celebrationWave() {
    return phase === 'finale' && age >= 530 && age < 3850;
  }

  function drawResident(map, person, proportion = person.id === 3 ? .052 : .062, motionTime = residentClocks[person.id]) {
    const [x, y, span] = map(person.x / 1024, person.y / 1536);
    const scale = span * proportion / 90;
    const pair = neighborChat?.actors;
    const talking = pair?.some(actor => actor.id === person.id);
    const partner = talking ? pair.find(actor => actor.id !== person.id) : null;
    const interaction = residentInteraction?.id === person.id ? residentInteraction : null;
    const direction = interaction ? 'front' : partner ? facing(partner.x - person.x, partner.y - person.y) : person.direction;
    const name = residentNames[person.id];
    const fortune = interaction && person.id === 2;
    const party = celebrationWave();
    const wave = party || (interaction && person.id === 3);
    const sprite = fortune ? pictures['hooded-girl-fortune'] : pictures[name + (wave ? '-wave' : '-walk')];
    const column = wave ? 1 + Math.floor((party ? age - 530 : 3500 - interaction.left) / 220) % 2
      : person.moving && !talking && !interaction ? Math.floor(motionTime / 150) % 4 : 0;
    const row = fortune || wave ? 0 : ['front','back','left','right'].indexOf(direction);
    if (person.seated) {
      rect(x - 11 * scale, y - 24 * scale, 24 * scale, 5 * scale, '#a3744c');
      rect(x - 9 * scale, y - 19 * scale, 3 * scale, 17 * scale, '#684532');
      rect(x + 9 * scale, y - 19 * scale, 3 * scale, 17 * scale, '#684532');
    }
    const foot = y + (person.seated ? 8 * scale : 0);
    ctx.globalAlpha = person.opacity ?? 1;
    ctx.drawImage(sprite, column * 88, row * 96, 88, 96, x - 44 * scale, foot - 93 * scale, 88 * scale, 96 * scale);
    ctx.globalAlpha = 1;
    if ((phase === 'town' || phase === 'bench' || phase === 'benchDone') && (person.id === 2 || person.id === 3)) {
      hits.push({ x: x - 35 * scale, y: foot - 88 * scale, w: 70 * scale, h: 88 * scale,
        action: () => { neighborChat = null; residentInteraction = { id: person.id, left: 3500 }; } });
    }
    if (interaction && phase === 'town') residentBubble(x, foot - 95 * scale, person.id === 2 ? '需要占卜吗？' : '快来，马上就能拆礼物啦');
  }

  function residentBubble(x, y, line) {
    const w = Math.min(width - 16, Math.max(176, line.length * 12 + 24));
    const left = Math.max(8, Math.min(width - w - 8, x - w / 2));
    rect(left, y - 25, w, 25, '#fff0d3');
    text(line, left + w / 2, y - 12, 12, '#352438', 'center');
  }

  const finaleDuration = 6900;
  const fireworks = [
    [1050, .23, .16, 33, '#ffd377'],
    [1480, .76, .19, 42, '#ff96a6'],
    [2310, .49, .12, 44, '#9ce5dc'],
    [3090, .17, .22, 35, '#bbabff'],
    [3650, .81, .14, 36, '#ffd377'],
    [4470, .37, .18, 39, '#ff96a6'],
    [4690, .65, .16, 42, '#a5e7ff'],
  ];

  function drawFinale(map) {
    const [starX, starY, span] = map(514 / 1024, 404 / 1536);
    const pulse = Math.max(0, 1 - age / 950);
    if (pulse > 0) {
      const unit = span / 1024;
      ctx.globalAlpha = pulse;
      for (let i = 0; i < 8; i++) {
        const angle = Math.PI * i / 4;
        const radius = (21 + 26 * (1 - pulse)) * unit;
        rect(starX + Math.cos(angle) * radius - 1, starY + Math.sin(angle) * radius - 1, 3, 3, '#ffeb99');
      }
      ctx.globalAlpha = 1;
    }
    if (age >= 530 && age < 3850) {
      const [x, y] = map(.525, 654 / 1536);
      residentBubble(x, y, "Merry Christmas!");
    }
  }

  function drawFireworks() {
    const skyHeight = height / 3;
    for (const [start, u, v, radius, color] of fireworks) {
      const time = age - start;
      if (time < 0 || time >= 1740) continue;
      const x = width * u;
      const y = skyHeight * (.34 + v * 1.5);
      if (time < 390) {
        const rise = time / 390;
        for (let i = 0; i < 5; i++) {
          ctx.globalAlpha = (1 - i / 5) * .9;
          rect(Math.round(x), Math.round(y + (1 - rise) * 52 + i * 4), 2, 3, color);
        }
      } else {
        const t = (time - 390) / 1350;
        const spread = radius * (width / 360) * 2.05 * (1 - (1 - t) ** 2);
        for (let i = 0; i < 48; i++) {
          const angle = i * Math.PI / 16 + u;
          const distance = spread * (i < 32 ? (i % 2 ? 1 : .86) : .55);
          const spark = i < 32 ? color : i % 2 ? "#fff1b4" : "#fff8ed";
          const px = Math.round(x + Math.cos(angle) * distance);
          const py = Math.round(y + Math.sin(angle) * distance * .72 + 19 * t * t);
          ctx.globalAlpha = (1 - t) * .92;
          rect(px, py, i % 3 ? 2 : 3, i % 3 ? 2 : 3, spark);
          ctx.globalAlpha *= .46;
          rect(px - Math.sign(Math.cos(angle)) * 4, py - Math.sign(Math.sin(angle)) * 3, 2, 2, color);
        }
      }
      ctx.globalAlpha = 1;
    }

  }

  function townScene() {
    const walking = phase === 'townWalk';
    const position = mapPosition();
    const x = position.x / 1024;
    const y = position.y / 1536;
    const span = width;
    const mapHeight = span * 1.5;
    const mapY = Math.max(0, (top + 64 + bottom - mapHeight) / 2);
    const map = (u, v) => [u * span, mapY + v * mapHeight, span];
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pictures.town, 0, mapY, span, mapHeight);
    if (decorated.has('porch')) wreath(() => map(222 / 1024, 432 / 1536), .14);
    if (decorated.has('lamp')) ribbon(map, 323 / 1024, 862 / 1536, .0012);
    if (decorated.has('bridge')) {
      garland(map, [[268,1209], [306,1138], [359,1043]], 2.8);
      garland(map, [[414,1215], [453,1140], [499,1047]], 2.8);
    }
    if (decorated.has('bench')) gifts(map, 662, 767, 70);
    if (decorated.has('star')) treeDecorations(map, 4, true);
    const postal = postalPosition();
    const [postX, postY] = postal ? [postal.x, postal.y] : [0, 0];
    const [nx, ny] = map(postX / 1024, postY / 1536);
    const greeting = conversationTime !== null;
    const playerDirection = phase === 'finale' ? 'front' : neighborChat?.player ? facing(neighborChat.actors[0].x - position.x, neighborChat.actors[0].y - position.y) : greeting ? facing(postX - x * 1024, postY - y * 1536) : position.direction;
    const postalPartner = neighborChat?.actors[1].id === 'postal' ? neighborChat.actors[0] : null;
    const postalDirection = postalPartner ? facing(postalPartner.x - postX, postalPartner.y - postY) : greeting ? facing(x * 1024 - postX, y * 1536 - postY)
      : postal && postal.direction;
    const waving = greeting && postalDirection === 'front' && conversationTime < 1150;
    const pose = phase === 'finale' && celebrationWave() ? 2 + Math.floor(age / 220) % 2 : waving ? 2 + Math.floor(conversationTime / 220) % 2
      : { right: 0, front: 1, back: 4, left: 5 }[postalDirection];
    const step = greeting || postalPartner || !postal?.moving ? 0 : [1, 0, 2, 0][Math.floor(patrolTime / 140) % 4];
    const size = span * (.0008 + .00026 * Math.min(1, Math.max(0, (postY - 420) / 400)));
    const drawPostman = () => {
      if (!postal) return;
      const behindTree = postY >= 500 && postY <= 516 && postX >= 437 && postX <= 590;
      if (behindTree) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, height);
        // Reverse the inner path to cut the tree silhouette out of the actor's clip.
        for (const [index, [tx, ty]] of [[489, 449], [467, 479], [450, 518], [571, 518],
          [554, 476], [535, 448], [513, 407]].entries()) {
          const [sx, sy] = map(tx / 1024, ty / 1536);
          if (index === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.clip();
      }
      ctx.globalAlpha = postal.opacity;
      ctx.drawImage(pictures.postman, 44 * pose, 64 * step, 44, 64,
        nx - 22 * size, ny - 64 * size, 44 * size, 64 * size);
      ctx.globalAlpha = 1;
      if (behindTree) ctx.restore();
    };
    const neighbors = residentsAt();
    for (const person of neighbors) if (person.y <= position.y) drawResident(map, person);
    if (y >= postY / 1536) drawPostman();
    traveler(map, x, y, .065, playerDirection, walking && !greeting && !neighborChat?.player ? routeTime : null);
    if (y < postY / 1536) drawPostman();
    for (const person of neighbors) if (person.y > position.y) drawResident(map, person);
    if (neighborChat) {
      const speaker = neighborChat.actors[neighborChat.left > 1050 ? 0 : 1];
      const [sx, sy] = map(speaker.x / 1024, speaker.y / 1536);
      const left = Math.max(8, Math.min(width - 154, sx - 73));
      rect(left, sy - 55, 146, 24, '#fff0d3');
      text(neighborChat.left > 1050 ? 'Hello!' : 'Merry Christmas!', left + 73, sy - 43, 12, '#352438', 'center');
    }
    if (decorated.has('star')) {
      drawResident(map, treeHelper);
      drawResident(map, treeElder);
      for (const guest of treeGuests) drawResident(map, guest);
      if (phase === 'finale') drawFinale(map);
    }
    if (greeting) {
      const replying = conversationTime >= 1200;
      const [speakerX, speakerY] = replying ? map(x, y) : [nx, ny];
      const bubbleWidth = 158;
      const left = Math.max(12, Math.min(width - bubbleWidth - 12, speakerX - bubbleWidth / 2));
      const bubbleY = speakerY - 64 * size - 42;
      rect(left, bubbleY, bubbleWidth, 30, '#fff0d3');
      rect(speakerX - 3, bubbleY + 30, 6, 5, '#fff0d3');
      text('Merry Christmas!', left + bubbleWidth / 2, bubbleY + 15, 13, '#352438', 'center');
    }
    if (phase === 'town') for (const station of stations) {
      if (decorated.has(station.id) || !station.arrival || station.requires?.some(id => !decorated.has(id))) continue;
      const [mx, my] = station.marker;
      const [hx, hy] = map(mx / 1024, my / 1536);
      const left = Math.max(10, hx - 34);
      rect(left, hy - 28, 68, 24, '#f5d091');
      text(station.label, left + 34, hy - 16, 12, '#352438', 'center');
      hits.push({ x: left - 4, y: hy - 38, w: 76, h: 44, action: () => goTo(station) });
    }
  }

  function change(next) {
    if (next === 'gate') {
      resetNeighbors();
      hung.clear();
      decorated.clear();
      currentStop = destination = activeTrail = null;
      routeTime = patrolTime = 0;
      conversationTime = null;
      greeted = false;
    }
    residentInteraction = null;
    phase = next;
    age = 0;
    hits = [];
  }

  const invitationTitle = '来自雪夜小镇镇长的一封信';
  const invitationText = "亲爱的外乡人：\n\n圣诞的钟声快要敲响了，我们这座藏在山谷间的宁静小镇，已经悄悄准备好了花环、彩灯、松枝与星光挂饰。家家户户都盼着，能在平安夜来临前，让整条街道裹上温暖的节日气息。\n\n只是今年我们遇上了一点难处。镇上能出力的人手实在不足。成堆的装饰还等着悬挂。大门、木屋、小桥、长椅、路灯还有广场的圣诞树都还来不及布置。我们很担心，等到圣诞来临的时候，小镇来不及换上节日盛装，辜负了所有人对这场冬日盛会的期待。\n\n所以我代表小镇全体居民写下这封信，诚挚地向热心的你们发出邀请。如果你愿意来到这里，帮我们一起装点小镇，我们会十分感激。你可以和镇上的居民一起，绑扎彩带、悬挂花环、布置中心广场的圣诞树，和陌生却和善的人们一同为圣诞忙碌。\n\n作为答谢，傍晚完工之后，你可以走在慢慢亮起灯光的街道上，看暮色一点点被圣诞灯火温柔点亮，和小镇居民一起欣赏美丽绚烂的烟花，感受这座小镇朴素又真挚的节日暖意。\n\n我们不要求你有特别的手艺，只需要一份愿意帮忙的热心。圣诞的美好，从来不止是华丽的装饰，更是一群人一起付出、彼此陪伴的心意。\n\n如果你愿意前来，随时可以联系镇上的政务小屋。我们在这里等候你们，一起把星光铺满街巷，迎接平安夜的到来。\n\n雪夜小镇镇长\n谨启";
  const lineSize = 22;
  const paperWidth = Math.min(428, width - 32);
  const paperTop = top + 14;
  const charactersPerLine = Math.max(8, Math.floor((paperWidth - 36) / 16));
  const linesPerPage = Math.max(1, Math.floor((bottom - paperTop - 139) / lineSize));
  const letterLines = invitationText.split('\n').flatMap(paragraph => {
    if (!paragraph) return [''];
    const lines = [];
    let remaining = paragraph;
    while (remaining.length > charactersPerLine) {
      let end = charactersPerLine;
      if ('，。！？、；：'.includes(remaining[end])) end--;
      lines.push(remaining.slice(0, end));
      remaining = remaining.slice(end);
    }
    lines.push(remaining);
    return lines;
  });
  const pageCount = Math.ceil(letterLines.length / linesPerPage);
  let letterPage = 0;

  function invitationButton(label, x, y, w, action, dark = false) {
    rect(x, y + 3, w, 39, '#4c302d');
    rect(x, y, w, 39, dark ? '#593b3b' : '#f5d091');
    text(label, x + w / 2, y + 19, 15, dark ? '#fff0d3' : '#352438', 'center');
    hits.push({ x, y, w, h: 42, action });
  }

  function drawInvitation() {
    background('overview', 1, .5);
    rect(0, 0, width, height, '#13203969');
    const center = width / 2;
    if (phase === 'invitationCover') {
      const w = Math.min(width - 34, 290);
      const x = center - w / 2;
      const y = height * .43;
      rect(x, y + 5, w, 117, '#3f2b35');
      rect(x, y, w, 117, '#f5d7a1');
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(center, y + 53);
      ctx.lineTo(x + w, y);
      ctx.closePath();
      ctx.fillStyle = '#ffe9bc';
      ctx.fill();
      rect(center - 11, y + 39, 22, 22, '#a83f46');
      rect(center - 6, y + 44, 12, 12, '#d2625c');
      text(invitationTitle, center, y + 82, 17, '#3b2937', 'center');
      text('打开信封', center, y + 102, 12, '#69444a', 'center');
      hits.push({ x, y, w, h: 122, action: () => { letterPage = 0; change('invitationLetter'); } });
      return;
    }
    if (phase !== 'invitationLetter') {
      const accepted = phase === 'invitationAccepted';
      rect(center - paperWidth / 2, height * .43, paperWidth, 116, '#1b263eea');
      text(accepted ? '邀请已接受' : '本轮游戏结束', center, height * .43 + 31, 19, '#ffe8bc', 'center');
      if (accepted) invitationButton('前往雪夜小镇', center - 91, height * .43 + 57, 182, () => change('gate'));
      return;
    }
    const x = center - paperWidth / 2;
    rect(x, paperTop + 4, paperWidth, bottom - paperTop, '#4c3035');
    rect(x, paperTop, paperWidth, bottom - paperTop, '#fff0d2');
    text(invitationTitle, center, paperTop + 27, 16, '#583630', 'center');
    rect(x + 18, paperTop + 49, paperWidth - 36, 1, '#bd9970');
    const start = letterPage * linesPerPage;
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#392b2c';
    letterLines.slice(start, start + linesPerPage).forEach((line, index) => {
      ctx.fillText(line, x + 18, paperTop + 69 + index * lineSize);
    });
    const lastPage = letterPage === pageCount - 1;
    text((letterPage + 1) + ' / ' + pageCount, center, bottom - 67, 12, '#69444a', 'center');
    if (letterPage > 0) {
      text('上一页', x + 44, bottom - 67, 13, '#69444a', 'center');
      hits.push({ x: x + 10, y: bottom - 83, w: 68, h: 32, action: () => { letterPage--; hits = []; } });
    }
    const y = bottom - 49;
    if (lastPage) {
      const w = (paperWidth - 48) / 2;
      invitationButton('接受邀请', x + 18, y, w, () => change('invitationAccepted'));
      invitationButton('拒绝邀请', x + 30 + w, y, w, () => change('invitationDeclined'), true);
    } else {
      invitationButton('下一页', center - 65, y, 130, () => { letterPage++; hits = []; });
    }
  }

  function render() {
    hits = [];
    hookHits = [];
    rect(0, 0, width, height, '#111a30');
    if (assets.some(name => !pictures[name])) {
      text(failed ? (host.assetError ? '素材加载失败：' + host.assetError : '场景加载失败') : '正在进入雪夜小镇…', width / 2, height / 2, 16, '#f9deae', 'center');
      return;
    }
    if (phase.startsWith('invitation')) {
      drawInvitation();
      return;
    }
    const gateSide = phase === 'gate' || phase === 'opening';
    const onMap = phase === 'town' || phase === 'townWalk' || phase === 'benchFacing' || phase === 'finale';
    const lampSide = ['lampArrival', 'lamp', 'lampDone'].includes(phase);
    const bridgeSide = ['bridgeArrival', 'bridge', 'bridgeCross', 'bridgeLeft', 'bridgeDone'].includes(phase);
    const benchSide = phase === 'bench' || phase === 'benchDone';
    const treeSide = ['treeArrival', 'treeLights', 'treeLighting', 'treeHandoff', 'treeStar', 'treeInstall', 'treeThanks', 'starDone'].includes(phase);
    if (gateSide) {
      const walk = phase === 'opening' ? Math.min(1, Math.max(0, (age - 560) / 1250)) : 0;
      const map = background('gate', 1 + walk * .26, .78 - walk * .32);
      gateLights(map);
      const [x, y] = roadPosition(gateRoad, walk);
      traveler(map, x, y, .46 - .31 * walk, 'back',
        walk > 0 && walk < 1 ? age - 560 : null);
    } else if (onMap) {
      townScene();
    } else if (lampSide) {
      const walk = phase === 'lampArrival' ? Math.min(1, age / 1300) : 1;
      const map = background('lamp', 1.12 - walk * .12, .78 - walk * .22);
      if (phase === 'lampDone') ribbon(map, 434 / 1024, 676 / 1536, .0052 * Math.min(1, .5 + age / 360));
      const [x, y] = roadPosition(lampApproach, walk);
      traveler(map, x, y, .42 - .08 * walk, walk < .8 ? 'back' : 'left', walk < 1 ? age : null);
    } else if (bridgeSide) {
      drawBridge();
    } else if (treeSide) {
      drawTree();
    } else if (benchSide) {
      const map = background('bench', 1, .49);
      if (phase === 'benchDone') gifts(map, 480, 773, 256);
      const child = { id: 3, x: 734, y: 915, direction: 'left', moving: false };
      drawResident(map, child, .251);
      if (phase === 'bench' || residentInteraction?.id === 3) {
        const [cx, cy] = map(child.x / 1024, (child.y - 270) / 1536);
        residentBubble(cx, cy, residentInteraction?.id === 3 ? '快来，马上就能拆礼物啦' : '礼物放在这里吧！');
      }
      traveler(map, 443 / 1024, 915 / 1536, .28, 'back');
    } else {
      const walk = phase === 'arriving' ? Math.min(1, age / 1350) : 1;
      const map = background('porch', 1.14 - walk * .14, .78 - walk * .22);
      if (phase === 'done') {
        const t = Math.min(1, age / 280);
        wreath(map, .5 + t * .5);
      }
      const [x, y] = roadPosition(porchRoad, walk);
      traveler(map, x, y, .34 - .10 * walk,
        walk < .22 ? 'right' : 'back', walk < 1 ? age : null);
    }
    for (let i = 0; i < 42; i++) {
      const x = ((i * 59 + Math.sin(snowTime / 2100 + i) * 16) % width + width) % width;
      const y = (i * 97 + snowTime * (.012 + i % 4 * .005)) % height;
      const size = i % 7 ? 1.5 : 3;
      rect(x, y, size, size, '#e5ecff9c');
    }
    if (phase === 'opening' || phase === 'arriving') {
      const opacity = phase === 'opening' ? Math.max(0, (age - 1530) / 370) : Math.max(0, 1 - age / 380);
      ctx.globalAlpha = Math.min(1, opacity);
      rect(0, 0, width, height, '#13213d');
      ctx.globalAlpha = 1;
    }
    rect(14, top, width - 28, 64, '#141c32e8');
    rect(14, top + 63, width - 28, 1, '#806751');
    text('雪夜小镇', 27, top + 20, 18, '#fff0d3');
    text(gateSide ? '镇口大门' : onMap ? '小镇地图' : lampSide ? '路灯小径' : bridgeSide ? '雪夜小桥' : treeSide ? '广场圣诞树' : benchSide ? '广场长椅' : '木屋门廊', 27, top + 45, 13, '#efc587');
    text(decorated.size + ' / 6', width - 27, top + 45, 13, '#efc587', 'right');

    if (phase === 'gate') {
      const y = bottom - 53;
      rect(20, y, width - 40, 48, '#141c32e8');
      text('点拱门上的三个位置挂彩灯  ' + hung.size + ' / 3', width / 2, y + 24, 14, '#fff0d3', 'center');
    }
    if (destination && phase === destination.id && phase !== 'bridge') button(destination.task, () => {
      decorated.add(destination.id);
      change(phase === 'porch' ? 'done' : phase + 'Done');
    });
    if (phase === 'bridge') button('挂右侧松枝', () => change('bridgeCross'));
    if (phase === 'bridgeLeft') button('挂左侧松枝', () => {
      decorated.add('bridge');
      change('bridgeDone');
    });
    if (phase === 'treeLights') button('挂灯带', () => change('treeLighting'));
    if (phase === 'treeHandoff' && age >= 850) button('接过五角星', () => change('treeStar'));
    if (phase === 'treeStar' && age >= 900) button('请他帮忙', () => change('treeInstall'));
    if (['done', 'lampDone', 'bridgeDone', 'benchDone', 'starDone'].includes(phase)) button('返回小镇', () => {
      currentStop = destination;
      destination = null;
      change(phase === 'starDone' ? 'finale' : 'town');
    });
    if (phase === 'town' && decorated.size === 6) button('再玩一次', () => change('invitationCover'));
    if (phase === 'finale') drawFireworks();
  }

  function tick() {
    if (!running) return;
    const now = Date.now();
    const elapsed = previous === null ? 0 : Math.min(65, Math.max(0, now - previous));
    previous = now;
    age += elapsed;
    snowTime += elapsed;
    if (residentInteraction) {
      residentInteraction.left -= elapsed;
      if (residentInteraction.left <= 0) residentInteraction = null;
    }
    if (phase === 'opening' && age >= 1900) change('town');
    if (phase === 'finale' && age >= finaleDuration) change('town');
    if (phase === 'town' || phase === 'townWalk') {
      updateNeighbors(elapsed);
      if (!neighborChat?.player) updateEncounter(elapsed);
    }
    if (phase === 'townWalk' && routeTime >= activeTrail.duration && conversationTime === null && !neighborChat?.player) change(destination.arrival);
    if (phase === 'treeArrival' && age >= 850) change('treeLights');
    if (phase === 'treeLighting' && age >= 1100) change('treeHandoff');
    if (phase === 'treeInstall' && age >= 1300) decorated.add('star');
    if (phase === 'treeInstall' && age >= 2600) change('treeThanks');
    if (phase === 'treeThanks' && age >= 15000) change('starDone');
    if (phase === 'benchFacing' && age >= 420) change('bench');
    if (phase === 'arriving' && age >= 1350) change('porch');
    if (phase === 'lampArrival' && age >= 1300) change('lamp');
    if (phase === 'bridgeArrival' && age >= 1250) change('bridge');
    if (phase === 'bridgeCross' && age >= 1150) change('bridgeLeft');
    render();
    frame = host.request(tick);
  }

  function resume() {
    if (running) return;
    running = true;
    previous = null;
    tick();
  }
  resume();
  return {
    pause() {
      running = false;
      if (frame !== null) host.cancel(frame);
      frame = null;
    },
    resume,
    tap(x, y) {
      const hook = hookHits.find(item => Math.abs(x - item.x) <= 22 && Math.abs(y - item.y) <= 22);
      if (phase === 'gate' && hook && !hung.has(hook.index)) {
        hung.add(hook.index);
        if (hung.size === hooks.length) {
          decorated.add('gate');
          change('opening');
        }
        return;
      }
      const hit = hits.find(item => x >= item.x && x <= item.x + item.w && y >= item.y && y <= item.y + item.h);
      if (hit) hit.action();
    },
  };
}

if (typeof module !== 'undefined') module.exports = { launch };
