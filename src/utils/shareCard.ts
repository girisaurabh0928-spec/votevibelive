import type { Contestant, Language } from '../types';
import { formatPrizeLabel, isSafeImageUrl } from './votingLogic';

/**
 * Renders a shareable 1080x1350 PNG contestant ballot card client-side using HTML5 Canvas.
 */
export async function downloadContestantShareCard(
  contestant: Contestant,
  categoryLabel: string,
  rank: number,
  prizeAmountUsd: number,
  shareUrl: string,
  lang: Language = 'en',
): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep obsidian background
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, '#03050a');
  bg.addColorStop(0.5, '#0b1024');
  bg.addColorStop(1, '#04060d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Subtle aurora accents
  const violetGlow = ctx.createRadialGradient(220, 260, 40, 220, 260, 520);
  violetGlow.addColorStop(0, 'rgba(139, 92, 246, 0.28)');
  violetGlow.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = violetGlow;
  ctx.fillRect(0, 0, 1080, 1350);

  const goldGlow = ctx.createRadialGradient(860, 1060, 40, 860, 1060, 480);
  goldGlow.addColorStop(0, 'rgba(232, 195, 115, 0.24)');
  goldGlow.addColorStop(1, 'rgba(232, 195, 115, 0)');
  ctx.fillStyle = goldGlow;
  ctx.fillRect(0, 0, 1080, 1350);

  // 64px spatial grid
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1080; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1350);
    ctx.stroke();
  }
  for (let y = 0; y <= 1350; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1080, y);
    ctx.stroke();
  }

  // Brand top
  ctx.fillStyle = '#e8c373';
  ctx.font = '700 32px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText('VOTEVIBELIVE', 84, 102);

  ctx.fillStyle = 'rgba(244,246,251,0.75)';
  ctx.font = '600 22px "Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.textAlign = 'right';
  const prizeText = formatPrizeLabel(prizeAmountUsd, lang);
  ctx.fillText(
    lang === 'hi' ? `${prizeText} जीतें · 15 दिन` : `WIN ${prizeText} · 15 DAYS`,
    996,
    100,
  );
  ctx.textAlign = 'left';

  // Portrait frame
  const fx = 84;
  const fy = 152;
  const fw = 912;
  const fh = 760;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 32);
  ctx.clip();

  ctx.fillStyle = '#0d1324';
  ctx.fillRect(fx, fy, fw, fh);

  if (contestant.photoUrl && isSafeImageUrl(contestant.photoUrl)) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = contestant.photoUrl as string;
      });
      const ratio = Math.max(fw / img.width, fh / img.height);
      const dw = img.width * ratio;
      const dh = img.height * ratio;
      ctx.drawImage(img, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
    } catch {
      // Keep styled dark frame fallback
    }
  }

  const scrim = ctx.createLinearGradient(0, fy + 400, 0, fy + fh);
  scrim.addColorStop(0, 'rgba(3,5,10,0)');
  scrim.addColorStop(1, 'rgba(3,5,10,0.88)');
  ctx.fillStyle = scrim;
  ctx.fillRect(fx, fy, fw, fh);
  ctx.restore();

  // Frame border
  ctx.strokeStyle = 'rgba(232,195,115,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 32);
  ctx.stroke();

  // Contestant details
  ctx.fillStyle = '#e8c373';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${contestant.isDemo ? 'DEMO · ' : ''}${categoryLabel.toUpperCase()} · RANK #${rank}`,
    84,
    982,
  );

  ctx.fillStyle = '#f4f6fb';
  ctx.font = '700 72px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(contestant.name, 84, 1068);

  ctx.fillStyle = 'rgba(244,246,251,0.72)';
  ctx.font = '500 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(contestant.city, 84, 1118);

  // Vote Points block
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f7dfa3';
  ctx.font = '700 68px "JetBrains Mono", monospace';
  ctx.fillText(new Intl.NumberFormat('en-US').format(contestant.votes), 996, 1064);
  ctx.fillStyle = 'rgba(244,246,251,0.65)';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('VOTE POINTS', 996, 1106);
  ctx.textAlign = 'left';

  // Footer divider and URL
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, 1178);
  ctx.lineTo(996, 1178);
  ctx.stroke();

  ctx.fillStyle = '#f4f6fb';
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Scan or visit to cast your vote:', 84, 1232);

  ctx.fillStyle = '#e8c373';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText(shareUrl.slice(0, 62), 84, 1276);

  const link = document.createElement('a');
  link.download = `votevibelive-${contestant.id}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  link.remove();
}
