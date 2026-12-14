'use client';

import { useEffect, useMemo } from 'react';
import { CanvasTexture, ExtrudeGeometry, Path, Shape, SRGBColorSpace } from 'three';

import { reflectGlass } from '../../scene/room-reflections';
import { FIXTURES } from '../room-layout';
import { POLYHAVEN } from '../../scene/room-assets';
import { useRepeatingPbr } from '../room-textures';

type Print = {
  kicker: string;
  title: string;
  body: string;
  position: [number, number, number];
};

const PRINTS: Print[] = [
  {
    kicker: 'Dual trade',
    title: 'A-Grade Electrician & Full-Stack Developer',
    body: 'Fully licensed for electrical work, and equally at home building the web app that sits next to it.',
    position: [FIXTURES.portrait1.x, FIXTURES.portrait1.y, FIXTURES.portrait1.z],
  },
  {
    kicker: 'Today',
    title: 'Hands-on trade, modern stack',
    body: 'I combine an electrical background with web development — practical solutions for homes, worksites and growing businesses.',
    position: [FIXTURES.portrait2.x, FIXTURES.portrait2.y, FIXTURES.portrait2.z],
  },
];

/** Print, mat and frame dimensions in metres. */
const PRINT_W = 0.48;
const PRINT_H = 0.66;
const MAT = 0.037;
const FRAME = 0.03;
const FRAME_DEPTH = 0.02;
const TEX_W = 900;
const TEX_H = Math.round((TEX_W * PRINT_H) / PRINT_W);

/** A pair of original prints based on a conduit bend and a stepped digital waveform. */
function printArtwork(ctx: CanvasRenderingContext2D, electrical: boolean) {
  const field = electrical ? '#404440' : '#8f6653';
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, TEX_W, 646);
  ctx.clip();
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, TEX_W, 646);
  if (electrical) {
    ctx.lineWidth = 32;
    for (let i = 0; i < 6; i++) {
      const radius = 90 + i * 58;
      ctx.strokeStyle = i === 2 ? '#ab806d' : '#e4dbcb';
      ctx.beginPath();
      ctx.moveTo(-12, 492 - radius);
      ctx.lineTo(340, 492 - radius);
      ctx.arc(340, 492, radius, -Math.PI / 2, 0);
      ctx.lineTo(340 + radius, 660);
      ctx.stroke();
    }
  } else {
    ctx.translate(-62, -59);
    for (let i = 0; i < 6; i++) {
      const x = i * 142;
      ctx.fillStyle = i === 2 ? '#514e47' : '#e4dbcb';
      ctx.fillRect(x, 424 - i * 54, 142, 104);
      ctx.fillRect(x, 596 - i * 54, 142, 24);
    }
  }
  ctx.restore();
}

function usePrintTexture(p: Print) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = TEX_W;
    canvas.height = TEX_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');

    ctx.fillStyle = '#eee6d6';
    ctx.fillRect(0, 0, TEX_W, TEX_H);
    printArtwork(ctx, p === PRINTS[0]);
    const left = 60;
    const width = TEX_W - left * 2;

    ctx.fillStyle = '#536561';
    ctx.font = '600 30px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(spaced(p.kicker.toUpperCase()), left, 715);

    ctx.fillStyle = '#1c1917';
    ctx.font = '400 65px Georgia, serif';
    const after = wrapText(ctx, p.title, left, 804, width, 71);

    ctx.fillStyle = '#57534e';
    ctx.font = '400 29px "Segoe UI", system-ui, sans-serif';
    wrapText(ctx, p.body, left, after + 58, width, 39);

    ctx.fillStyle = '#a8a29e';
    ctx.font = '600 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(spaced('OAKCODEANDTECHSOLUTIONS'), left, TEX_H - 40);

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }, [p]);
  useEffect(() => () => map.dispose(), [map]);
  return map;
}

/** Letter-spacing for small caps, which canvas text does not support everywhere. */
function spaced(text: string) {
  return text.split('').join(' ');
}

/** Wraps text and returns the baseline of the last line. */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number
) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

/** One length of moulding, mitred at both ends. Local X runs with the timber grain. */
function frameRail(length: number) {
  const half = length / 2;
  const profile = new Shape();
  profile.moveTo(-half, FRAME / 2);
  profile.lineTo(half, FRAME / 2);
  profile.lineTo(half - FRAME, -FRAME / 2);
  profile.lineTo(-half + FRAME, -FRAME / 2);
  profile.closePath();
  const geometry = new ExtrudeGeometry(profile, {
    depth: FRAME_DEPTH,
    bevelEnabled: true,
    bevelSize: 0.0004,
    bevelThickness: 0.0004,
    bevelSegments: 1,
  });
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position!.count; i++) {
    const across = Math.abs(normal!.getZ(i)) > 0.5 ? position!.getY(i) : position!.getZ(i);
    uv!.setXY(i, across / 0.38 + 0.34, position!.getX(i) / 0.9 + 0.5);
  }
  return geometry;
}

function FramedPrint({ print }: { print: Print }) {
  const map = usePrintTexture(print);
  const outerW = PRINT_W + (MAT + FRAME) * 2;
  const outerH = PRINT_H + (MAT + FRAME) * 2;
  const oak = useRepeatingPbr(POLYHAVEN.oakVeneer, [1, 1]);
  const pieces = useMemo(() => [frameRail(outerW), frameRail(outerH)] as const, [outerW, outerH]);
  useEffect(() => () => pieces.forEach((piece) => piece.dispose()), [pieces]);
  const mount = useMemo(() => {
    const x = PRINT_W / 2,
      y = PRINT_H / 2;
    const card = new Shape();
    card.moveTo(-x - MAT, -y - MAT);
    card.lineTo(-x - MAT, y + MAT);
    card.lineTo(x + MAT, y + MAT);
    card.lineTo(x + MAT, -y - MAT);
    card.closePath();
    const aperture = new Path();
    aperture.moveTo(-x, -y);
    aperture.lineTo(x, -y);
    aperture.lineTo(x, y);
    aperture.lineTo(-x, y);
    aperture.closePath();
    card.holes.push(aperture);
    return new ExtrudeGeometry(card, {
      depth: 0.0006,
      bevelEnabled: true,
      bevelSize: 0.0006,
      bevelThickness: 0.0006,
      bevelSegments: 1,
    });
  }, []);
  useEffect(() => () => mount.dispose(), [mount]);
  const rails = [
    [0, (outerH - FRAME) / 2, 0, pieces[0]],
    [0, -(outerH - FRAME) / 2, Math.PI, pieces[0]],
    [-(outerW - FRAME) / 2, 0, Math.PI / 2, pieces[1]],
    [(outerW - FRAME) / 2, 0, -Math.PI / 2, pieces[1]],
  ] as const;
  return (
    // Local +Z faces into the room from the lounge wall.
    <group position={print.position} rotation={[0, Math.PI, 0]}>
      {rails.map(([x, y, angle, piece]) => (
        <mesh
          key={angle}
          geometry={piece}
          position={[x, y, 0]}
          rotation-z={angle}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            {...oak}
            color="#e2d9cb"
            roughness={0.68}
            normalScale={[0.14, 0.14]}
          />
        </mesh>
      ))}
      <mesh geometry={mount} position={[0, 0, 0.012]} receiveShadow>
        <meshStandardMaterial color="#f7f5f0" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0, FRAME_DEPTH * 0.45 + 0.0012]} receiveShadow>
        <planeGeometry args={[PRINT_W + 0.002, PRINT_H + 0.002]} />
        <meshStandardMaterial map={map} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, FRAME_DEPTH - 0.002]} raycast={() => null}>
        <planeGeometry args={[outerW - FRAME * 2, outerH - FRAME * 2]} />
        <meshPhysicalMaterial
          color="#ffffff"
          onBeforeCompile={reflectGlass}
          metalness={1}
          transparent
          depthWrite={false}
          roughness={0.055}
          ior={1.52}
        />
      </mesh>
    </group>
  );
}

/** Two framed prints on the lounge wall, either side of the TV run. */
export function AboutPortraits() {
  return (
    <group>
      {PRINTS.map((p) => (
        <FramedPrint key={p.kicker} print={p} />
      ))}
    </group>
  );
}
