import { PACK1_JS } from "./pack1";
import { PACK2_JS } from "./pack2";
import { PACK3_JS } from "./pack3";

export function getGameHtml(game, mode, bots, theme, sfxOn, musicOn, audioScript) {
  return "<!DOCTYPE html><html><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no\">"
    + "<style>*{box-sizing:border-box;user-select:none;-webkit-user-select:none;touch-action:none}body{margin:0;background:" + theme.bg + ";color:" + theme.text + ";font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}#status{font-size:14px;font-weight:700;padding:10px 16px;border-radius:20px;background:" + theme.card + ";border:1px solid " + theme.cardBorder + ";margin-bottom:12px;text-align:center;min-width:260px}canvas{width:94vw;max-width:380px;height:auto;aspect-ratio:360/420;border-radius:18px;background:" + theme.card + ";border:2px solid " + theme.cardBorder + ";box-shadow:0 10px 30px rgba(0,0,0,0.35)}</style></head>"
    + "<body><div id=\"status\">Starting...</div><canvas id=\"c\" width=\"360\" height=\"420\"></canvas><script>"
    + "window.onerror=function(m){document.getElementById(\"status\").innerText=\"Err: \"+m;};"
    + audioScript
    + ";window.updateAudioSettings(" + (!!sfxOn) + "," + (!!musicOn) + ");"
    + "const c=document.getElementById(\"c\"),ctx=c.getContext(\"2d\"),st=document.getElementById(\"status\");"
    + "function setStatus(t){st.innerText=t;}"
    + "function report(v){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:\"SCORE\",value:v}));}"
    + PACK1_JS + "\n" + PACK2_JS + "\n" + PACK3_JS
    + "\ntry{init_" + game.id + "(c,ctx,\"" + mode + "\"," + (game.id === "ludo" || game.id === "snakesladders" ? (bots + ",report") : "report") + ");}catch(e){setStatus(\"Error: \"+e.message);}"
    + "</script></body></html>";
}