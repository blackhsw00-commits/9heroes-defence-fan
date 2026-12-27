import './font.css';
import './style.css';
import { Game } from './engine/Game';

void document.fonts?.load('16px JuaSub', '가A1');
const canvas = document.querySelector<HTMLCanvasElement>('#game');
const probe = document.querySelector<HTMLElement>('#safe-area');
if (!canvas || !probe) throw new Error('게임 캔버스를 찾을 수 없습니다');

const game = new Game(canvas, probe);
game.start();
// 개발 서버에서만 콘솔 디버깅용으로 노출
if (import.meta.env.DEV) Object.assign(window, { game });
