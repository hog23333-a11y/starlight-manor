import type Phaser from 'phaser';

function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): void {
  if (scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(key, w, h);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  canvasTex.refresh();
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function outlinedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = '#4B3224'
): void {
  px(ctx, x, y, w, h, outline);
  px(ctx, x + 2, y + 2, w - 4, h - 4, fill);
}

export function generateManorTextures(scene: Phaser.Scene): void {
  // 1. Floor tiles (32x32)
  createCanvasTexture(scene, 'floor_honey_oak', 32, 32, (c) => {
    px(c, 0, 0, 32, 32, '#DFB484');
    px(c, 0, 15, 32, 1, '#C79765');
    px(c, 0, 31, 32, 1, '#C79765');
    px(c, 16, 0, 1, 15, '#CC9D6B');
    px(c, 6, 16, 1, 15, '#CC9D6B');
    px(c, 4, 5, 6, 2, '#E9C396');
    px(c, 20, 21, 7, 2, '#E9C396');
  });

  createCanvasTexture(scene, 'floor_birch', 32, 32, (c) => {
    px(c, 0, 0, 32, 32, '#EFE1C6');
    px(c, 0, 15, 32, 1, '#DAC6A3');
    px(c, 0, 31, 32, 1, '#DAC6A3');
    px(c, 12, 0, 1, 15, '#DFCCB0');
    px(c, 24, 16, 1, 15, '#DFCCB0');
    px(c, 3, 6, 5, 2, '#F7ECD8');
    px(c, 16, 22, 6, 2, '#F7ECD8');
  });

  createCanvasTexture(scene, 'floor_herringbone', 32, 32, (c) => {
    px(c, 0, 0, 32, 32, '#B6865A');
    px(c, 0, 0, 16, 16, '#BF8F63');
    px(c, 16, 16, 16, 16, '#BF8F63');
    px(c, 0, 15, 32, 1, '#9E6E46');
    px(c, 15, 0, 1, 32, '#9E6E46');
    px(c, 4, 4, 8, 2, '#CB9E72');
    px(c, 20, 20, 8, 2, '#CB9E72');
  });

  createCanvasTexture(scene, 'floor_star_carpet', 32, 32, (c) => {
    px(c, 0, 0, 32, 32, '#343A5E');
    px(c, 0, 0, 32, 1, '#2D3252');
    px(c, 5, 7, 2, 2, '#F5D47A');
    px(c, 21, 19, 2, 2, '#86B8FF');
    px(c, 14, 26, 2, 2, '#F29DBB');
  });

  createCanvasTexture(scene, 'floor_gym_mat', 32, 32, (c) => {
    px(c, 0, 0, 32, 32, '#94B8AD');
    px(c, 0, 0, 32, 1, '#7FA498');
    px(c, 0, 0, 1, 32, '#7FA498');
    px(c, 6, 6, 2, 2, '#A7C8BE');
    px(c, 22, 22, 2, 2, '#A7C8BE');
  });

  createCanvasTexture(scene, 'floor_kitchen_checker', 32, 32, (c) => {
    px(c, 0, 0, 16, 16, '#FAF0DA');
    px(c, 16, 16, 16, 16, '#FAF0DA');
    px(c, 16, 0, 16, 16, '#EAD8BA');
    px(c, 0, 16, 16, 16, '#EAD8BA');
  });

  createCanvasTexture(scene, 'floor_aqua_mosaic', 32, 32, (c) => {
    px(c, 0, 0, 32, 32, '#C8EBF0');
    px(c, 0, 15, 32, 1, '#A5D5DC');
    px(c, 15, 0, 1, 32, '#A5D5DC');
    px(c, 2, 2, 11, 11, '#D7F3F7');
    px(c, 18, 18, 11, 11, '#BCE3EA');
  });

  createCanvasTexture(scene, 'floor_cream_tile', 32, 32, (c) => {
    px(c, 0, 0, 32, 32, '#F2EBDC');
    px(c, 0, 15, 32, 1, '#DDD2BF');
    px(c, 15, 0, 1, 32, '#DDD2BF');
    px(c, 3, 3, 10, 10, '#F9F4E8');
  });

  createCanvasTexture(scene, 'floor_garden_grass', 32, 32, (c) => {
    px(c, 0, 0, 32, 32, '#7DB86B');
    px(c, 4, 6, 2, 3, '#6CA65B');
    px(c, 18, 14, 2, 3, '#90C97D');
    px(c, 25, 25, 2, 3, '#6CA65B');
    px(c, 10, 22, 2, 2, '#F6E785');
  });

  // 2. Wall tile (32x32 top-down cozy timber + cream plaster wall)
  createCanvasTexture(scene, 'wall_manor', 32, 32, (c) => {
    px(c, 0, 0, 32, 32, '#5E3B28');
    px(c, 0, 2, 32, 12, '#7C4F36');
    px(c, 0, 14, 32, 14, '#EDE0C8');
    px(c, 0, 22, 32, 6, '#C89B6E');
    px(c, 0, 28, 32, 4, '#4B2E1E');
    px(c, 0, 13, 32, 1, '#4B2E1E');
  });

  createCanvasTexture(scene, 'wall_garden_fence', 32, 32, (c) => {
    px(c, 0, 0, 32, 32, '#6BA35B');
    px(c, 2, 4, 6, 24, '#D9BA93');
    px(c, 13, 4, 6, 24, '#D9BA93');
    px(c, 24, 4, 6, 24, '#D9BA93');
    px(c, 0, 10, 32, 4, '#B9936B');
    px(c, 0, 20, 32, 4, '#B9936B');
  });

  // 3. Shared FX textures
  createCanvasTexture(scene, 'shadow_oval', 44, 16, (c) => {
    c.fillStyle = 'rgba(42, 24, 14, 0.32)';
    c.beginPath();
    c.ellipse(22, 8, 18, 6, 0, 0, Math.PI * 2);
    c.fill();
  });

  createCanvasTexture(scene, 'glow_halo', 128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255, 220, 145, 0.65)');
    grad.addColorStop(0.5, 'rgba(255, 195, 110, 0.24)');
    grad.addColorStop(1, 'rgba(255, 180, 90, 0)');
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
  });

  createCanvasTexture(scene, 'particle_mote', 6, 6, (c) => {
    px(c, 1, 1, 4, 4, '#FFF3C4');
    px(c, 2, 2, 2, 2, '#FFFFFF');
  });

  createCanvasTexture(scene, 'particle_petal', 8, 8, (c) => {
    px(c, 2, 1, 4, 3, '#F9B8CE');
    px(c, 1, 3, 4, 3, '#F497B8');
  });

  createCanvasTexture(scene, 'talk_bubble', 24, 22, (c) => {
    outlinedBox(c, 0, 0, 24, 18, '#FFFDF7', '#5E3B28');
    px(c, 9, 17, 6, 4, '#5E3B28');
    px(c, 10, 16, 4, 3, '#FFFDF7');
    px(c, 5, 7, 3, 3, '#E07A8B');
    px(c, 10, 7, 3, 3, '#E07A8B');
    px(c, 15, 7, 3, 3, '#E07A8B');
  });

  // 4. Furniture Textures (tile dimensions * 32)
  createCanvasTexture(scene, 'furn_rug_pink', 192, 160, (c) => {
    outlinedBox(c, 2, 2, 188, 156, '#F4C6D2', '#C9899C');
    px(c, 14, 14, 164, 132, '#FAE1E8');
    px(c, 24, 24, 144, 112, '#F4C6D2');
  });

  createCanvasTexture(scene, 'furn_rug_warm', 224, 160, (c) => {
    outlinedBox(c, 2, 2, 220, 156, '#C86D51', '#7A3E2B');
    px(c, 14, 14, 196, 132, '#E9B97E');
    px(c, 28, 28, 168, 104, '#D98E5F');
  });

  createCanvasTexture(scene, 'furn_rug_living', 384, 256, (c) => {
    outlinedBox(c, 2, 2, 380, 252, '#D98A6C', '#8C4D3B');
    px(c, 14, 14, 356, 228, '#F4DEC2');
    px(c, 28, 28, 328, 200, '#E8C59B');
  });

  createCanvasTexture(scene, 'furn_bed_double', 96, 96, (c) => {
    outlinedBox(c, 4, 4, 88, 88, '#8A5A3E');
    px(c, 10, 10, 34, 18, '#FFF9EE');
    px(c, 52, 10, 34, 18, '#FFF9EE');
    px(c, 8, 32, 80, 54, '#E89EB0');
    px(c, 8, 32, 80, 10, '#F7D2DC');
  });

  createCanvasTexture(scene, 'furn_bed_single', 64, 96, (c) => {
    outlinedBox(c, 4, 4, 56, 88, '#8A5A3E');
    px(c, 10, 10, 44, 16, '#FFF9EE');
    px(c, 8, 30, 48, 56, '#90BFE4');
    px(c, 8, 30, 48, 10, '#CBE4F7');
  });

  createCanvasTexture(scene, 'furn_nightstand', 32, 64, (c) => {
    outlinedBox(c, 2, 12, 28, 48, '#9C6848');
    px(c, 6, 32, 20, 10, '#B8805B');
    px(c, 14, 36, 4, 3, '#F2D07A');
    // Lamp on top
    px(c, 12, 14, 8, 8, '#D9A762');
    px(c, 6, 2, 20, 12, '#FFF1B8');
  });

  createCanvasTexture(scene, 'furn_wardrobe', 96, 64, (c) => {
    outlinedBox(c, 4, 4, 88, 56, '#8F5B3C');
    px(c, 8, 10, 38, 44, '#A8704D');
    px(c, 50, 10, 38, 44, '#A8704D');
    px(c, 42, 28, 3, 6, '#F2CE74');
    px(c, 51, 28, 3, 6, '#F2CE74');
  });

  createCanvasTexture(scene, 'furn_vanity', 96, 64, (c) => {
    outlinedBox(c, 4, 24, 88, 36, '#E8D5C4', '#6E4A36');
    outlinedBox(c, 24, 2, 48, 28, '#BEE5F0', '#7C5138');
    px(c, 30, 6, 12, 18, '#E6F8FC');
    px(c, 10, 30, 12, 8, '#F08FB0');
  });

  createCanvasTexture(scene, 'furn_plush_pile', 64, 64, (c) => {
    outlinedBox(c, 6, 18, 28, 28, '#F6C2D0', '#7A4C58');
    outlinedBox(c, 28, 12, 30, 30, '#B9DBF5', '#4E6B85');
    px(c, 12, 26, 4, 4, '#4B3224');
    px(c, 22, 26, 4, 4, '#4B3224');
    px(c, 36, 22, 4, 4, '#4B3224');
    px(c, 48, 22, 4, 4, '#4B3224');
  });

  createCanvasTexture(scene, 'furn_bookshelf', 96, 64, (c) => {
    outlinedBox(c, 2, 2, 92, 60, '#78482E');
    for (let row = 0; row < 3; row++) {
      const sy = 8 + row * 17;
      px(c, 6, sy, 84, 13, '#4B2B1B');
      const colors = ['#D95D5D', '#6DA36F', '#618ED1', '#E3B857', '#B57DC4', '#E08B5B'];
      for (let bx = 8; bx < 84; bx += 7) {
        px(c, bx, sy + 1, 5, 12, colors[(bx + row) % colors.length]);
      }
    }
  });

  createCanvasTexture(scene, 'furn_study_desk', 96, 64, (c) => {
    outlinedBox(c, 4, 12, 88, 46, '#9B6542');
    px(c, 8, 16, 80, 24, '#B57D56');
    // Laptop + Lamp
    outlinedBox(c, 34, 18, 26, 16, '#DDE7F0', '#404E5C');
    px(c, 68, 14, 16, 12, '#FFE89E');
    px(c, 74, 26, 4, 8, '#556B45');
  });

  createCanvasTexture(scene, 'furn_armchair', 64, 64, (c) => {
    outlinedBox(c, 6, 8, 52, 48, '#C86D51', '#693424');
    px(c, 14, 16, 36, 30, '#E38A6E');
    px(c, 18, 24, 28, 18, '#F0A88E');
  });

  createCanvasTexture(scene, 'furn_sofa_cozy', 192, 64, (c) => {
    outlinedBox(c, 4, 6, 184, 52, '#E89B7D', '#784231');
    px(c, 14, 14, 164, 34, '#F5B89F');
    px(c, 22, 16, 28, 22, '#FFF3DF');
    px(c, 142, 16, 28, 22, '#A7CEE8');
  });

  createCanvasTexture(scene, 'furn_sofa_dark', 128, 64, (c) => {
    outlinedBox(c, 4, 6, 120, 52, '#4F5A82', '#262C47');
    px(c, 12, 14, 104, 34, '#6674A3');
  });

  createCanvasTexture(scene, 'furn_coffee_table', 128, 64, (c) => {
    outlinedBox(c, 8, 10, 112, 44, '#9B6644');
    px(c, 12, 14, 104, 32, '#B67F58');
    outlinedBox(c, 48, 20, 22, 16, '#FFF7EA', '#8C624A');
    px(c, 76, 24, 12, 10, '#F08FB0');
  });

  createCanvasTexture(scene, 'furn_fireplace', 128, 64, (c) => {
    outlinedBox(c, 4, 2, 120, 60, '#A85C46', '#542A1E');
    px(c, 10, 8, 108, 12, '#8F5A3C');
    px(c, 34, 26, 60, 34, '#2B1B17');
    px(c, 44, 42, 40, 14, '#FF8C3B');
    px(c, 52, 34, 24, 18, '#FFD25A');
  });

  createCanvasTexture(scene, 'furn_grand_piano', 128, 96, (c) => {
    outlinedBox(c, 8, 6, 112, 76, '#2A252E', '#141118');
    px(c, 16, 12, 96, 46, '#3D3745');
    px(c, 16, 60, 96, 16, '#FAF6EE');
    for (let kx = 22; kx < 104; kx += 10) {
      px(c, kx, 60, 5, 10, '#1D1922');
    }
  });

  createCanvasTexture(scene, 'furn_floor_lamp', 32, 64, (c) => {
    px(c, 14, 24, 4, 34, '#8A6040');
    px(c, 10, 54, 12, 6, '#6E4B30');
    outlinedBox(c, 4, 4, 24, 20, '#FFEAB0', '#A3773C');
  });

  const makeArcade = (key: string, bodyColor: string, screenColor: string) => {
    createCanvasTexture(scene, key, 64, 64, (c) => {
      outlinedBox(c, 6, 2, 52, 60, bodyColor, '#1D1C2B');
      px(c, 12, 8, 40, 26, screenColor);
      px(c, 16, 12, 12, 8, '#FFF59E');
      px(c, 14, 38, 36, 10, '#2D324D');
      px(c, 18, 40, 6, 6, '#E85D75');
      px(c, 36, 40, 6, 6, '#63D48B');
    });
  };
  makeArcade('furn_arcade_cab_1', '#4D6BC9', '#252B48');
  makeArcade('furn_arcade_cab_2', '#D45B7A', '#261E3D');
  makeArcade('furn_arcade_cab_3', '#4AA88C', '#1D3338');

  createCanvasTexture(scene, 'furn_claw_machine', 64, 64, (c) => {
    outlinedBox(c, 6, 2, 52, 60, '#F29BB5', '#783B50');
    px(c, 12, 10, 40, 28, '#D8F1FA');
    px(c, 28, 12, 8, 8, '#7A8BA8');
    px(c, 16, 26, 12, 10, '#F7D26A');
    px(c, 34, 26, 12, 10, '#A6D7F7');
  });

  createCanvasTexture(scene, 'furn_tv_console', 128, 64, (c) => {
    outlinedBox(c, 6, 24, 116, 36, '#5D4438', '#2C1F1A');
    outlinedBox(c, 24, 2, 80, 34, '#364566', '#191F2E');
    px(c, 32, 8, 64, 22, '#6EC7E8');
  });

  createCanvasTexture(scene, 'furn_treadmill', 64, 96, (c) => {
    outlinedBox(c, 8, 6, 48, 84, '#4A5568', '#222834');
    px(c, 14, 24, 36, 58, '#2D3748');
    px(c, 14, 10, 36, 12, '#8FE3CF');
  });

  createCanvasTexture(scene, 'furn_dumbbell_rack', 96, 64, (c) => {
    outlinedBox(c, 6, 14, 84, 40, '#5A6270', '#272C36');
    for (let x = 14; x <= 74; x += 18) {
      px(c, x, 22, 10, 10, '#CBD5E1');
      px(c, x + 2, 36, 10, 10, '#94A3B8');
    }
  });

  createCanvasTexture(scene, 'furn_punching_bag', 32, 64, (c) => {
    px(c, 14, 2, 4, 14, '#4A5568');
    outlinedBox(c, 6, 14, 20, 42, '#C94A4A', '#5E1E1E');
  });

  createCanvasTexture(scene, 'furn_yoga_mat', 96, 64, (c) => {
    outlinedBox(c, 6, 10, 84, 44, '#6EC4A8', '#3F8770');
    px(c, 12, 14, 10, 36, '#89DEC2');
  });

  createCanvasTexture(scene, 'furn_water_cooler', 32, 64, (c) => {
    outlinedBox(c, 6, 22, 20, 38, '#EEF2F7', '#6B7C93');
    outlinedBox(c, 8, 4, 16, 20, '#8AD2F0', '#4A89A8');
  });

  createCanvasTexture(scene, 'furn_kitchen_counter', 128, 64, (c) => {
    outlinedBox(c, 2, 6, 124, 54, '#C88D5B', '#694225');
    px(c, 6, 10, 116, 24, '#F5EFE2');
  });

  createCanvasTexture(scene, 'furn_stove', 64, 64, (c) => {
    outlinedBox(c, 2, 6, 60, 54, '#D9D6D0', '#5E5B56');
    px(c, 8, 12, 20, 16, '#3B3D42');
    px(c, 36, 12, 20, 16, '#3B3D42');
    outlinedBox(c, 10, 10, 18, 16, '#E89B54', '#78421B');
  });

  createCanvasTexture(scene, 'furn_kitchen_sink', 64, 64, (c) => {
    outlinedBox(c, 2, 6, 60, 54, '#C88D5B', '#694225');
    outlinedBox(c, 10, 10, 44, 24, '#C4E4EE', '#5D7E8A');
  });

  createCanvasTexture(scene, 'furn_fridge', 64, 96, (c) => {
    outlinedBox(c, 6, 4, 52, 88, '#F4F6F9', '#64748B');
    px(c, 8, 48, 48, 2, '#94A3B8');
    px(c, 44, 22, 4, 14, '#94A3B8');
    px(c, 44, 58, 4, 14, '#94A3B8');
  });

  createCanvasTexture(scene, 'furn_bakery_island', 160, 64, (c) => {
    outlinedBox(c, 4, 6, 152, 52, '#BA8154', '#664023');
    px(c, 8, 10, 144, 26, '#FAF0DE');
    // Croissants & cake
    outlinedBox(c, 28, 14, 22, 16, '#F2A950', '#8F561B');
    outlinedBox(c, 74, 12, 26, 20, '#FFF6F8', '#C97B90');
    px(c, 84, 10, 6, 6, '#E05268');
  });

  createCanvasTexture(scene, 'furn_bathtub', 128, 96, (c) => {
    outlinedBox(c, 6, 10, 116, 78, '#FAFBFD', '#7E9FB0');
    px(c, 16, 20, 96, 56, '#A3DFF0');
    // Foam bubbles
    px(c, 24, 28, 22, 16, '#FFFFFF');
    px(c, 58, 36, 26, 18, '#FFFFFF');
    px(c, 84, 26, 18, 14, '#FFFFFF');
  });

  createCanvasTexture(scene, 'furn_vanity_sink', 96, 64, (c) => {
    outlinedBox(c, 4, 20, 88, 40, '#E7D8C3', '#75563E');
    outlinedBox(c, 18, 2, 60, 22, '#CFEBF4', '#6E5039');
    outlinedBox(c, 34, 26, 28, 16, '#FFFFFF', '#8AA3B0');
  });

  createCanvasTexture(scene, 'furn_towel_rack', 64, 32, (c) => {
    px(c, 6, 6, 52, 4, '#9C6848');
    outlinedBox(c, 12, 10, 16, 18, '#F6C2D0', '#9E6877');
    outlinedBox(c, 36, 10, 16, 18, '#B7E0F5', '#5C8296');
  });

  createCanvasTexture(scene, 'furn_toilet_stall', 96, 96, (c) => {
    outlinedBox(c, 4, 4, 88, 88, '#EFE6D5', '#8C755C');
    outlinedBox(c, 30, 28, 36, 44, '#FFFFFF', '#8DA2B0');
    px(c, 36, 22, 24, 12, '#E2ECF2');
  });

  createCanvasTexture(scene, 'furn_dining_table', 288, 96, (c) => {
    outlinedBox(c, 6, 10, 276, 76, '#9B633F', '#57331D');
    px(c, 20, 18, 248, 56, '#FAF2E1');
    // Checkered runner + teapot + cake
    px(c, 20, 38, 248, 16, '#E88B8B');
    outlinedBox(c, 130, 28, 28, 24, '#FFFDF9', '#B36C7C');
    px(c, 140, 32, 8, 8, '#E05268');
    outlinedBox(c, 70, 34, 18, 16, '#F2D57E', '#8F6F28');
    outlinedBox(c, 198, 34, 18, 16, '#A8D8EE', '#4E7B91');
  });

  createCanvasTexture(scene, 'furn_chair_wood', 32, 32, (c) => {
    outlinedBox(c, 6, 4, 20, 24, '#A86D46', '#54331D');
    px(c, 8, 14, 16, 10, '#C7885D');
  });

  createCanvasTexture(scene, 'furn_sideboard', 128, 64, (c) => {
    outlinedBox(c, 4, 8, 120, 50, '#8A5638', '#4F2D1B');
    px(c, 12, 14, 104, 16, '#B87E56');
    outlinedBox(c, 24, 12, 20, 14, '#E8C574', '#7D5E20');
  });

  createCanvasTexture(scene, 'furn_plant_tall', 32, 64, (c) => {
    outlinedBox(c, 6, 40, 20, 20, '#C86D4E', '#6B3422');
    px(c, 4, 10, 24, 30, '#4E8C54');
    px(c, 8, 6, 16, 26, '#6DB56E');
    px(c, 12, 14, 10, 12, '#8FD488');
  });

  createCanvasTexture(scene, 'furn_plant_small', 32, 32, (c) => {
    outlinedBox(c, 8, 16, 16, 14, '#C86D4E', '#6B3422');
    px(c, 6, 4, 20, 14, '#5DA362');
    px(c, 10, 6, 12, 10, '#82C97E');
  });

  createCanvasTexture(scene, 'furn_garden_path', 128, 96, (c) => {
    for (let y = 0; y < 96; y += 24) {
      for (let x = 0; x < 128; x += 32) {
        outlinedBox(c, x + 2, y + 2, 28, 20, '#E3D5B8', '#B8A684');
      }
    }
  });

  createCanvasTexture(scene, 'furn_koi_pond', 288, 192, (c) => {
    outlinedBox(c, 4, 4, 280, 184, '#9B8F7E', '#5E5346');
    px(c, 14, 14, 260, 164, '#5BAFD6');
    px(c, 24, 24, 240, 144, '#6DC2E8');
    // Lily pads & koi fish
    px(c, 50, 46, 22, 18, '#5FA864');
    px(c, 200, 118, 24, 20, '#5FA864');
    px(c, 118, 86, 18, 8, '#F27D52');
    px(c, 160, 64, 16, 7, '#FFF7EA');
  });

  createCanvasTexture(scene, 'furn_tea_gazebo', 128, 96, (c) => {
    outlinedBox(c, 10, 12, 108, 74, '#FFFDF7', '#B59B82');
    px(c, 22, 22, 84, 54, '#F9DFDF');
    outlinedBox(c, 44, 34, 40, 28, '#FFFFFF', '#9E785B');
    px(c, 56, 40, 12, 10, '#E07A8B');
  });

  createCanvasTexture(scene, 'furn_swing_bench', 96, 64, (c) => {
    outlinedBox(c, 6, 4, 84, 10, '#8A5638', '#4A2B1B');
    px(c, 12, 14, 4, 44, '#6E4229');
    px(c, 80, 14, 4, 44, '#6E4229');
    outlinedBox(c, 18, 30, 60, 22, '#C98A5B', '#5E3922');
  });

  createCanvasTexture(scene, 'furn_flower_bed', 128, 64, (c) => {
    outlinedBox(c, 4, 6, 120, 52, '#734B32', '#472B1B');
    px(c, 10, 12, 108, 40, '#5FA35A');
    const petals = ['#F27A9B', '#F7DA6D', '#A799F2', '#F79D6D'];
    for (let fx = 16; fx < 108; fx += 18) {
      for (let fy = 18; fy < 46; fy += 16) {
        px(c, fx, fy, 8, 8, petals[(fx + fy) % petals.length]);
      }
    }
  });

  createCanvasTexture(scene, 'furn_garden_tree', 96, 96, (c) => {
    px(c, 38, 56, 20, 34, '#7A4E32');
    outlinedBox(c, 10, 6, 76, 60, '#5AA158', '#366935');
    px(c, 18, 12, 60, 44, '#74C26E');
    px(c, 26, 20, 10, 10, '#F6B8CC');
    px(c, 60, 30, 10, 10, '#F6B8CC');
  });

  createCanvasTexture(scene, 'furn_garden_lantern', 32, 64, (c) => {
    px(c, 12, 28, 8, 32, '#7E7A74');
    outlinedBox(c, 6, 8, 20, 20, '#FFE499', '#5A554E');
    px(c, 4, 4, 24, 6, '#5A554E');
  });
}
