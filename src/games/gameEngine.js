import { PACK1_JS } from "./pack1";
import { PACK2_JS } from "./pack2";
import { PACK3_JS } from "./pack3";

const ARENA_STYLES = {
  "3guti":         { bg1: "#072A2E", bg2: "#041318", pat: "dots" },
  "16guti":        { bg1: "#062E22", bg2: "#031510", pat: "diag" },
  "paperfootball": { bg1: "#F8FAFC", bg2: "#E2E8F0", pat: "grid" },
  "mancala":       { bg1: "#3B1D0A", bg2: "#1C0C04", pat: "rings" },
  "ludo":          { bg1: "#2A1215", bg2: "#120709", pat: "rings" },
  "snakesladders": { bg1: "#08291E", bg2: "#03130E", pat: "grid" },
  "connect4":      { bg1: "#0D244D", bg2: "#061026", pat: "dots" },
  "dotsboxes":     { bg1: "#251442", bg2: "#10081F", pat: "dots" },
  "checkers":      { bg1: "#2D1810", bg2: "#140A06", pat: "diag" },
  "chess":         { bg1: "#1E222D", bg2: "#0D1017", pat: "diag" },
  "carrom":        { bg1: "#3D260A", bg2: "#1A1003", pat: "rings" },
  "tictactoe":     { bg1: "#082A38", bg2: "#03121A", pat: "grid" },
  "memory":        { bg1: "#2B1136", bg2: "#120618", pat: "dots" },
  "airhockey":     { bg1: "#071E3D", bg2: "#030B1A", pat: "rings" },
  "penalty":       { bg1: "#0B3B1E", bg2: "#041A0D", pat: "rings" },
  "cricket":       { bg1: "#0E4222", bg2: "#051C0E", pat: "rings" },
  "archery":       { bg1: "#2E1A09", bg2: "#140B03", pat: "rings" },
  "stateconquest": { bg1: "#361212", bg2: "#170606", pat: "grid" },
  "pacman":        { bg1: "#12173D", bg2: "#06081A", pat: "dots" },
  "carracing":     { bg1: "#1E242B", bg2: "#0B0E12", pat: "diag" },
  "fruitslice":    { bg1: "#361908", bg2: "#170A03", pat: "diag" },
  "spaceinvaders": { bg1: "#1A0E36", bg2: "#070314", pat: "stars" },
  "dino":          { bg1: "#142E1B", bg2: "#07140B", pat: "dots" },
  "stacktower":    { bg1: "#092B36", bg2: "#031217", pat: "grid" },
  "knifehit":      { bg1: "#2E1510", bg2: "#140806", pat: "rings" },
  "snake":         { bg1: "#072E20", bg2: "#03140E", pat: "grid" },
  "flappy":        { bg1: "#0B2942", bg2: "#04111D", pat: "stars" },
  "brickbreaker":  { bg1: "#2E0E24", bg2: "#140510", pat: "grid" },
  "whackamole":    { bg1: "#2B1E0B", bg2: "#120C04", pat: "dots" },
  "2048":          { bg1: "#2E210A", bg2: "#140E04", pat: "grid" },
  "sudoku":        { bg1: "#0E2038", bg2: "#050D17", pat: "grid" },
  "watersort":     { bg1: "#0A2B30", bg2: "#041214", pat: "dots" }
};

export function getGameHtml(game, mode, bots, theme, sfxOn, musicOn, audioScript) {
  const st = ARENA_STYLES[game.id] || { bg1: theme.card, bg2: theme.bg, pat: "grid" };
  const patCss = st.pat === "dots" ? "radial-gradient(" + game.color + "28 1.5px, transparent 1.5px)"
    : st.pat === "diag" ? "repeating-linear-gradient(45deg, " + game.color + "14 0 2px, transparent 2px 18px)"
    : st.pat === "rings" ? "radial-gradient(circle at 50% 50%, transparent 45px, " + game.color + "1E 47px, transparent 49px, transparent 105px, " + game.color + "18 107px, transparent 109px)"
    : st.pat === "stars" ? "radial-gradient(#FFFFFF55 1px, transparent 1px), radial-gradient(" + game.color + "66 1.5px, transparent 1.5px)"
    : "linear-gradient(" + game.color + "18 1px, transparent 1px), linear-gradient(90deg, " + game.color + "18 1px, transparent 1px)";
  const patSize = st.pat === "dots" ? "20px 20px" : st.pat === "stars" ? "36px 36px" : st.pat === "grid" ? "24px 24px" : "auto";
  return "<!DOCTYPE html><html><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no\">"
    + "<style>*{box-sizing:border-box;user-select:none;-webkit-user-select:none;touch-action:none}body{margin:0;background:radial-gradient(circle at 50% 35%, " + st.bg1 + ", " + st.bg2 + ");color:" + theme.text + ";font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}#status{font-size:14px;font-weight:700;padding:10px 18px;border-radius:22px;background:rgba(15,23,42,0.78);color:#F8FAFC;border:1.5px solid " + game.color + "88;box-shadow:0 4px 16px " + game.color + "33;margin-bottom:12px;text-align:center;min-width:270px}canvas{width:94vw;max-width:380px;height:auto;aspect-ratio:360/420;border-radius:20px;background-color:" + st.bg2 + ";background-image:" + patCss + ";background-size:" + patSize + ";border:2px solid " + game.color + ";box-shadow:0 12px 32px rgba(0,0,0,0.55), 0 0 18px " + game.color + "44}</style></head>"
    + "<body><div id=\"status\">Starting...</div><div style=\"position:relative;display:flex;align-items:center;justify-content:center\"><canvas id=\"c\" width=\"360\" height=\"420\"></canvas><div id=\"ov\" style=\"display:none;position:absolute;inset:0;border-radius:20px;background:rgba(9,13,22,0.86);backdrop-filter:blur(6px);flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center\"><div style=\"font-size:13px;font-weight:800;letter-spacing:1.5px;color:#94A3B8;margin-bottom:8px\">MATCH FINISHED</div><div id=\"ovScore\" style=\"font-size:22px;font-weight:900;color:#FFFFFF;margin-bottom:22px;line-height:1.3\"></div><button onclick=\"location.reload()\" style=\"background:#00F5D4;color:#090D16;border:none;padding:15px 34px;border-radius:16px;font-size:17px;font-weight:900;box-shadow:0 6px 20px rgba(0,245,212,0.45)\">↻ RESTART</button></div></div><script>"
    + "window.onerror=function(m){document.getElementById(\"status\").innerText=\"Err: \"+m;};"
    + audioScript + "\n"
    + "if(window.updateAudioSettings)window.updateAudioSettings(" + (!!sfxOn) + "," + (!!musicOn) + ",\"" + game.id + "\");"
    + "const c=document.getElementById(\"c\"),ctx=c.getContext(\"2d\"),st=document.getElementById(\"status\");"
    + "function vibrate(ms){if(window.vibrate)window.vibrate(ms);}function playSfx(t){if(window.playSfx)window.playSfx(t);}function updateAudioSettings(a,b,c){if(window.updateAudioSettings)window.updateAudioSettings(a,b,c);}function setStatus(t){st.innerText=t;if(/Wins|Over|Crashed|All Out|Solved|Full Time|Trapped|Draw|Checkmate|Stalemate|Caught|Invaded|Sliced|Missed|Hit Another/i.test(t)){var ov=document.getElementById(\"ov\");if(ov&&ov.style.display!==\"flex\"){document.getElementById(\"ovScore\").innerText=t;ov.style.display=\"flex\";}}}"
    + "function report(v){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:\"SCORE\",value:v}));}"
    + PACK1_JS + "\n" + PACK2_JS + "\n" + PACK3_JS
    + "\ntry{init_" + game.id + "(c,ctx,\"" + mode + "\"," + (game.id === "ludo" || game.id === "snakesladders" ? (bots + ",report") : "report") + ");}catch(e){setStatus(\"Error: \"+e.message);}"
    + "</script></body></html>";
}