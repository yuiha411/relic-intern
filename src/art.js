// イラスト（SVG）を作る関数群：アバター・背景・植物
(function (global) {
  const COLORS = {
    "color-white": ["#fffaf3", "#e9dccb"],
    "color-peach": ["#ffd6c9", "#f0a990"],
    "color-sky": ["#cfe8ff", "#90bde8"],
    "color-lemon": ["#fff1a8", "#e6c75a"],
    "color-mint": ["#c8f2df", "#82cfac"],
  };

  // 頭の上の芽（成長フォームで変わる）
  function sprout(form) {
    const stem = '<path d="M100 62 Q98 48 102 36" stroke="#5aa55a" stroke-width="5" fill="none" stroke-linecap="round"/>';
    const leafL = '<path d="M101 44 Q80 26 70 40 Q86 52 101 44Z" fill="#8fd38f" stroke="#5aa55a" stroke-width="2.5"/>';
    const leafR = '<path d="M101 40 Q120 20 133 33 Q117 47 101 40Z" fill="#8fd38f" stroke="#5aa55a" stroke-width="2.5"/>';
    if (form === "sprout") return stem + leafR;
    if (form === "leaf") return stem + leafL + leafR;
    // おはなフォーム
    const petals = [0, 72, 144, 216, 288].map(a =>
      `<ellipse cx="102" cy="22" rx="7" ry="10" fill="#ffb3c7" stroke="#f28aa6" stroke-width="2" transform="rotate(${a} 102 32)"/>`
    ).join("");
    return stem + leafL + leafR + petals + '<circle cx="102" cy="32" r="6" fill="#ffd166"/>';
  }

  function hat(id) {
    switch (id) {
      case "hat-ribbon":
        return `<g transform="translate(138 78) rotate(15)">
          <path d="M0 0 L-22 -12 L-22 12Z" fill="#ff8fab" stroke="#e5678a" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M0 0 L22 -12 L22 12Z" fill="#ff8fab" stroke="#e5678a" stroke-width="2.5" stroke-linejoin="round"/>
          <circle r="6" fill="#ff6f91"/></g>`;
      case "hat-beret":
        return `<g><ellipse cx="96" cy="74" rx="46" ry="16" fill="#e76f51" stroke="#b9503a" stroke-width="3" transform="rotate(-8 96 74)"/>
          <circle cx="96" cy="58" r="5" fill="#b9503a"/></g>`;
      case "hat-grad":
        return `<g><path d="M70 70 L130 70 L128 84 Q100 92 72 84Z" fill="#3d3d5c"/>
          <path d="M100 48 L152 62 L100 76 L48 62Z" fill="#4a4a6a" stroke="#2c2c44" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M100 62 L140 66 L142 90" stroke="#ffd166" stroke-width="3" fill="none"/>
          <circle cx="142" cy="92" r="5" fill="#ffd166"/></g>`;
      case "hat-crown":
        return `<g><path d="M72 78 L76 50 L90 64 L100 44 L110 64 L124 50 L128 78Z" fill="#ffd166" stroke="#e0a800" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="100" cy="66" r="4" fill="#ff6f91"/><circle cx="84" cy="70" r="3" fill="#7fc8f8"/><circle cx="116" cy="70" r="3" fill="#7fc8f8"/></g>`;
      default: return "";
    }
  }

  function glasses(id) {
    if (id === "glasses-round") {
      return `<g fill="rgba(255,255,255,.25)" stroke="#7a5c3e" stroke-width="3">
        <circle cx="80" cy="112" r="14"/><circle cx="120" cy="112" r="14"/>
        <path d="M94 112 Q100 107 106 112" fill="none"/></g>`;
    }
    if (id === "glasses-sun") {
      return `<g><path d="M62 104 H96 Q96 124 80 124 Q62 124 62 104Z" fill="#2b2b3a"/>
        <path d="M104 104 H138 Q138 124 120 124 Q104 124 104 104Z" fill="#2b2b3a"/>
        <path d="M96 106 H104" stroke="#2b2b3a" stroke-width="3"/>
        <path d="M68 108 L76 108" stroke="#fff" stroke-width="2" opacity=".6"/></g>`;
    }
    return "";
  }

  function face(mood, hideEyes) {
    const cheeks = '<ellipse cx="66" cy="128" rx="9" ry="6" fill="#ffb3c1" opacity=".8"/><ellipse cx="134" cy="128" rx="9" ry="6" fill="#ffb3c1" opacity=".8"/>';
    let eyes, mouth;
    if (mood === "happy") {
      eyes = '<path d="M72 114 Q80 104 88 114" stroke="#4a3b32" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M112 114 Q120 104 128 114" stroke="#4a3b32" stroke-width="4" fill="none" stroke-linecap="round"/>';
      mouth = '<path d="M90 128 Q100 140 110 128 Z" fill="#e5678a" stroke="#4a3b32" stroke-width="3" stroke-linejoin="round"/>';
    } else if (mood === "worried") {
      eyes = '<circle cx="80" cy="113" r="6" fill="#4a3b32"/><circle cx="120" cy="113" r="6" fill="#4a3b32"/><circle cx="82" cy="111" r="2" fill="#fff"/><circle cx="122" cy="111" r="2" fill="#fff"/>' +
        '<path d="M70 104 L88 98" stroke="#4a3b32" stroke-width="3" stroke-linecap="round"/><path d="M130 104 L112 98" stroke="#4a3b32" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M140 96 Q146 106 140 110 Q134 106 140 96Z" fill="#9bd3f5"/>';
      mouth = '<path d="M90 134 Q95 128 100 134 Q105 128 110 134" stroke="#4a3b32" stroke-width="3" fill="none" stroke-linecap="round"/>';
    } else {
      eyes = '<circle cx="80" cy="113" r="7" fill="#4a3b32"/><circle cx="120" cy="113" r="7" fill="#4a3b32"/><circle cx="82" cy="110" r="2.5" fill="#fff"/><circle cx="122" cy="110" r="2.5" fill="#fff"/>';
      mouth = '<path d="M92 128 Q100 136 108 128" stroke="#4a3b32" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
    }
    return (hideEyes ? "" : eyes) + cheeks + mouth;
  }

  // アバター本体。opts: { equipped, form, mood }
  function avatar({ equipped = {}, form = "sprout", mood = "normal" } = {}) {
    const [fill, line] = COLORS[equipped.color] || COLORS["color-white"];
    const sun = equipped.glasses === "glasses-sun";
    return `<svg viewBox="0 0 200 200" class="avatar-svg" role="img" aria-label="アバター">
      <ellipse cx="100" cy="186" rx="56" ry="8" fill="rgba(0,0,0,.1)"/>
      ${equipped.hat === "hat-crown" || equipped.hat === "hat-grad" || equipped.hat === "hat-beret" ? "" : sprout(form)}
      <ellipse cx="74" cy="178" rx="16" ry="9" fill="${fill}" stroke="${line}" stroke-width="3"/>
      <ellipse cx="126" cy="178" rx="16" ry="9" fill="${fill}" stroke="${line}" stroke-width="3"/>
      <path d="M100 62 C150 62 168 104 166 136 C164 168 136 180 100 180 C64 180 36 168 34 136 C32 104 50 62 100 62Z" fill="${fill}" stroke="${line}" stroke-width="4"/>
      <ellipse cx="80" cy="84" rx="16" ry="8" fill="#fff" opacity=".6" transform="rotate(-20 80 84)"/>
      <ellipse cx="36" cy="140" rx="10" ry="14" fill="${fill}" stroke="${line}" stroke-width="3" transform="rotate(25 36 140)"/>
      <ellipse cx="164" cy="140" rx="10" ry="14" fill="${fill}" stroke="${line}" stroke-width="3" transform="rotate(-25 164 140)"/>
      ${face(mood, sun)}
      ${glasses(equipped.glasses)}
      ${hat(equipped.hat)}
    </svg>`;
  }

  // 背景
  function scene(id) {
    const W = 400, H = 260;
    let body;
    switch (id) {
      case "bg-library":
        body = `<rect width="${W}" height="${H}" fill="#f6e7cf"/>
          ${[0, 1, 2].map(r => `<rect x="20" y="${20 + r * 52}" width="360" height="8" fill="#b98b5e"/>` +
            Array.from({ length: 16 }, (_, i) => `<rect x="${28 + i * 22}" y="${-12 + r * 52}" width="16" height="32" rx="2" fill="${["#e07a5f", "#81b29a", "#f2cc8f", "#3d405b", "#a0c4ff"][(i + r) % 5]}" transform="translate(0 0)"/>`).join("")).join("")}
          <rect y="190" width="${W}" height="70" fill="#d9b88f"/>`;
        break;
      case "bg-sakura":
        body = `<rect width="${W}" height="${H}" fill="#ffe9f0"/>
          <circle cx="60" cy="40" r="60" fill="#ffc8dd"/><circle cx="350" cy="30" r="70" fill="#ffc8dd"/>
          ${Array.from({ length: 14 }, (_, i) => `<ellipse cx="${(i * 67) % 400}" cy="${(i * 41) % 180 + 20}" rx="6" ry="4" fill="#ff9ebb" transform="rotate(${i * 30} ${(i * 67) % 400} ${(i * 41) % 180 + 20})"/>`).join("")}
          <rect y="190" width="${W}" height="70" fill="#c9e8b6"/>`;
        break;
      case "bg-night":
        body = `<rect width="${W}" height="${H}" fill="#2b2d5c"/>
          <circle cx="330" cy="50" r="26" fill="#fff3b0"/><circle cx="342" cy="44" r="24" fill="#2b2d5c"/>
          ${Array.from({ length: 24 }, (_, i) => `<circle cx="${(i * 89) % 400}" cy="${(i * 53) % 170 + 8}" r="${i % 3 === 0 ? 2.5 : 1.5}" fill="#fff"/>`).join("")}
          <rect y="190" width="${W}" height="70" fill="#3c3f7a"/>`;
        break;
      default: // おへや
        body = `<rect width="${W}" height="${H}" fill="#fff4e0"/>
          <rect x="28" y="30" width="80" height="64" rx="8" fill="#cfe8ff" stroke="#e2c9a5" stroke-width="6"/>
          <path d="M68 30 V94 M28 62 H108" stroke="#e2c9a5" stroke-width="4"/>
          <rect x="300" y="60" width="70" height="8" rx="4" fill="#e2c9a5"/>
          <rect x="308" y="40" width="10" height="20" fill="#81b29a"/><rect x="320" y="36" width="10" height="24" fill="#f2cc8f"/><rect x="332" y="44" width="10" height="16" fill="#e07a5f"/>
          <rect y="190" width="${W}" height="70" fill="#f3d9b1"/>
          <ellipse cx="200" cy="215" rx="130" ry="22" fill="#ffc8a8" opacity=".6"/>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" class="scene-svg" aria-hidden="true">${body}</svg>`;
  }

  // 植物（段階 0〜7）
  function plant(stage) {
    const pot = `<path d="M62 168 H138 L128 212 H72Z" fill="#e8916b" stroke="#c96f4a" stroke-width="3" stroke-linejoin="round"/>
      <rect x="56" y="160" width="88" height="14" rx="6" fill="#f0a07a" stroke="#c96f4a" stroke-width="3"/>
      <path d="M90 190 Q100 198 110 190" stroke="#c96f4a" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="86" cy="183" r="2.5" fill="#c96f4a"/><circle cx="114" cy="183" r="2.5" fill="#c96f4a"/>
      <ellipse cx="100" cy="162" rx="40" ry="5" fill="#7a5235"/>`;
    const G = "#7cc47c", GL = "#4f9a4f";
    const leaf = (x, y, r, s = 1) => `<path d="M${x} ${y} q${-18 * s} ${-14} ${-28 * s} ${-2} q${14 * s} ${14} ${28 * s} ${2}Z" fill="${G}" stroke="${GL}" stroke-width="2.5" transform="rotate(${r} ${x} ${y})"/>`;
    const canopy = (big) => big
      ? `<circle cx="100" cy="74" r="44" fill="${G}" stroke="${GL}" stroke-width="3"/><circle cx="64" cy="96" r="30" fill="${G}" stroke="${GL}" stroke-width="3"/><circle cx="136" cy="96" r="30" fill="${G}" stroke="${GL}" stroke-width="3"/><circle cx="100" cy="100" r="32" fill="${G}"/>`
      : `<circle cx="100" cy="96" r="32" fill="${G}" stroke="${GL}" stroke-width="3"/>`;
    const trunk = (top) => `<path d="M94 162 Q96 ${top + 30} 98 ${top} H102 Q104 ${top + 30} 106 162Z" fill="#a47148" stroke="#7a5235" stroke-width="2.5"/>`;
    const flowers = [[76, 70], [118, 58], [140, 96], [60, 104], [100, 96], [92, 48]].map(([x, y]) =>
      `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-5" rx="3.5" ry="5" fill="#ffb3c7" transform="rotate(${a})"/>`).join("")}<circle r="3" fill="#ffd166"/></g>`).join("");
    const fruits = [[84, 86], [124, 78], [112, 110], [70, 116], [140, 112]].map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="7" fill="#ef476f" stroke="#c22f55" stroke-width="2"/><path d="M${x} ${y - 7} l2 -5" stroke="#4f9a4f" stroke-width="2"/>`).join("");
    const stem = (top) => `<path d="M100 162 Q98 ${(162 + top) / 2} 100 ${top}" stroke="${GL}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    const parts = [
      `<ellipse cx="100" cy="158" rx="9" ry="6" fill="#a47148" stroke="#7a5235" stroke-width="2"/>`,
      stem(146) + leaf(100, 148, 30),
      stem(128) + leaf(100, 130, 20) + leaf(100, 130, -20, -1),
      stem(104) + leaf(100, 108, 20) + leaf(100, 108, -20, -1) + leaf(100, 134, 30) + leaf(100, 134, -30, -1),
      trunk(110) + canopy(false),
      trunk(96) + canopy(true),
      trunk(96) + canopy(true) + flowers,
      trunk(96) + canopy(true) + flowers + fruits,
    ];
    return `<svg viewBox="0 0 200 220" class="plant-svg" role="img" aria-label="植物">${parts[Math.max(0, Math.min(7, stage))]}${pot}</svg>`;
  }

  global.Art = { avatar, scene, plant };
})(typeof window !== "undefined" ? window : globalThis);
