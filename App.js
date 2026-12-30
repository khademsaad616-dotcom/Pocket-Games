const React = require("react");
const { useState, useEffect, useRef, useMemo } = React;
const { StyleSheet, Text, View, FlatList, TouchableOpacity, TextInput, Modal, SafeAreaView, StatusBar, useColorScheme, Switch, ScrollView, BackHandler, Alert } = require("react-native");
const { WebView } = require("react-native-webview");
const AsyncStorage = require("@react-native-async-storage/async-storage").default;
const { Ionicons } = require("@expo/vector-icons");
const { THEMES, GAMES } = require("./src/config");
const { configureOfflineReminders } = require("./src/notifications");
const { AUDIO_SCRIPT } = require("./src/audioEngine");
const { getGameHtml } = require("./src/games/gameEngine");
const h = React.createElement;

export default function App() {
  const sysScheme = useColorScheme();
  const [themePref, setThemePref] = useState("system");
  const [scores, setScores] = useState({});
  const [favs, setFavs] = useState([]);
  const [recentIds, setRecentIds] = useState([]);
  const [sortMode, setSortMode] = useState("az");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [musicOn, setMusicOn] = useState(true);
  const [setupGame, setSetupGame] = useState(null);
  const [selectedMode, setSelectedMode] = useState("ai");
  const [ludoBots, setLudoBots] = useState(1);
  const [activeSession, setActiveSession] = useState(null);
  const [webKey, setWebKey] = useState(0);
  const webRef = useRef(null);
  const homeAudioRef = useRef(null);
  const homeAudioHtml = useMemo(() => "<!DOCTYPE html><html><body><script>" + AUDIO_SCRIPT + ";window.updateAudioSettings(true,true,'home');</script></body></html>", []);

  const totalTrophies = useMemo(() => Object.values(scores).reduce((a, b) => a + (Number(b) > 0 ? 1 : 0), 0), [scores]);
  const isDark = theme.mode === "dark";
  const renderHomeBackdrop = () => h(View, { pointerEvents: "none", style: StyleSheet.absoluteFill },
    h(View, { style: { position: "absolute", top: -70, right: -60, width: 250, height: 250, borderRadius: 125, backgroundColor: isDark ? "rgba(0,245,212,0.11)" : "rgba(245,158,11,0.16)" } }),
    h(View, { style: { position: "absolute", top: 240, left: -80, width: 240, height: 240, borderRadius: 120, backgroundColor: isDark ? "rgba(168,85,247,0.11)" : "rgba(236,72,153,0.11)" } }),
    h(View, { style: { position: "absolute", bottom: -60, right: -40, width: 260, height: 260, borderRadius: 130, backgroundColor: isDark ? "rgba(59,130,246,0.12)" : "rgba(16,185,129,0.13)" } })
  );
  const renderHeroBanner = () => h(View, { style: { marginBottom: 14, borderRadius: 20, padding: 16, borderWidth: 1.5, borderColor: isDark ? "rgba(0,245,212,0.38)" : "rgba(217,119,6,0.35)", backgroundColor: isDark ? "#131C31" : "#FFFBEB", flexDirection: "row", alignItems: "center", justifyContent: "space-between" } },
    h(View, { style: { flex: 1, paddingRight: 10 } },
      h(Text, { style: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2, color: theme.accent } }, isDark ? "NEON ARCADE EDITION" : "SUNLIT CLASSIC EDITION"),
      h(Text, { style: { fontSize: 17, fontWeight: "900", color: theme.text, marginTop: 3 } }, "32 Offline Mini-Games"),
      h(Text, { style: { fontSize: 12, color: theme.subtext, marginTop: 3 } }, "Games Conquered: " + totalTrophies + " / 32 • Zero Internet Needed")
    ),
    h(View, { style: { width: 54, height: 54, borderRadius: 18, backgroundColor: isDark ? "rgba(0,245,212,0.16)" : "rgba(245,158,11,0.2)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.accent } },
      h(Ionicons, { name: isDark ? "planet" : "sunny", size: 28, color: theme.accent })
    )
  );
  const activeThemeKey = themePref === "system" ? (sysScheme === "light" ? "light" : "dark") : themePref;
  const theme = THEMES[activeThemeKey];

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (activeSession) { setActiveSession(null); if (homeAudioRef.current) homeAudioRef.current.injectJavaScript("window.updateAudioSettings && window.updateAudioSettings(" + sfxOn + "," + musicOn + ",'home');true;"); return true; }
      if (setupGame) { setSetupGame(null); return true; }
      if (drawerOpen) { setDrawerOpen(false); return true; }
      return false;
    });
    return () => sub.remove();
  }, [activeSession, setupGame, drawerOpen]);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem("@pocket_games_v1");
        if (saved) {
          const d = JSON.parse(saved);
          if (d.themePref) setThemePref(d.themePref);
          if (d.scores) setScores(d.scores);
          if (d.favs) setFavs(d.favs);
          if (d.recentIds) setRecentIds(d.recentIds);
          if (typeof d.notifEnabled === "boolean") setNotifEnabled(d.notifEnabled);
          if (typeof d.sfxOn === "boolean") setSfxOn(d.sfxOn);
          if (typeof d.musicOn === "boolean") setMusicOn(d.musicOn);
        }
        configureOfflineReminders(true);
      } catch (e) {}
    })();
  }, []);

  const persist = async (patch) => {
    try {
      const next = { themePref, scores, favs, recentIds, notifEnabled, sfxOn, musicOn, ...patch };
      await AsyncStorage.setItem("@pocket_games_v1", JSON.stringify(next));
    } catch (e) {}
  };

  const toggleFav = (id) => {
    const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
    setFavs(next);
    persist({ favs: next });
  };

  const cycleSort = () => setSortMode((p) => (p === "az" ? "za" : p === "za" ? "recent" : "az"));

  const displayedGames = useMemo(() => {
    let list = [...GAMES];
    if (onlyFavs) list = list.filter((g) => favs.includes(g.id));
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      list = list.filter((g) => g.name.toLowerCase().includes(q));
    }
    if (sortMode === "az") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortMode === "za") list.sort((a, b) => b.name.localeCompare(a.name));
    else {
      list.sort((a, b) => {
        const ia = recentIds.indexOf(a.id), ib = recentIds.indexOf(b.id);
        if (ia === -1 && ib === -1) return a.name.localeCompare(b.name);
        if (ia === -1) return 1; if (ib === -1) return -1;
        return ia - ib;
      });
    }
    if (!onlyFavs && !searchText.trim()) list.push({ id: "__coming_soon__", comingSoon: true });
    return list;
  }, [onlyFavs, searchText, sortMode, favs, recentIds]);

  const handleCardPress = (game) => {
    if (game.comingSoon) return;
    if (game.modes.length === 1 && game.modes[0] === "solo") launchGame(game, "solo", 0);
    else { setSelectedMode(game.modes[0]); setLudoBots(1); setSetupGame(game); }
  };

  const launchGame = (game, mode, bots) => {
    const nextRecent = [game.id, ...recentIds.filter((x) => x !== game.id)];
    setRecentIds(nextRecent);
    persist({ recentIds: nextRecent });
    setSetupGame(null);
    setWebKey((k) => k + 1);
    if (homeAudioRef.current) homeAudioRef.current.injectJavaScript("window.updateAudioSettings && window.updateAudioSettings(" + sfxOn + ",false,'home');true;");
    setActiveSession({ game, mode, bots });
  };

  const syncWebAudio = (ns, nm) => {
    if (webRef.current) webRef.current.injectJavaScript("window.updateAudioSettings && window.updateAudioSettings(" + ns + "," + nm + ",'" + (activeSession ? activeSession.game.id : "home") + "');true;");
  };

  const handleWebMessage = (event) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === "SCORE" && activeSession) {
        const gid = activeSession.game.id, val = Number(msg.value) || 0;
        if (val > (scores[gid] || 0)) {
          const nextScores = { ...scores, [gid]: val };
          setScores(nextScores);
          persist({ scores: nextScores });
        }
      }
    } catch (e) {}
  };

  const renderCard = ({ item }) => {
    if (item.comingSoon) {
      return h(View, { style: [styles.card, { backgroundColor: theme.comingSoonBg, borderColor: theme.cardBorder, borderStyle: "dashed" }] },
        h(View, { style: { position: "absolute", top: 0, left: 18, right: 18, height: 3, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: item.color } }),
      h(View, { style: [styles.iconCircle, { backgroundColor: theme.accentSoft }] }, h(Ionicons, { name: "hourglass-outline", size: 32, color: theme.accent })),
        h(Text, { style: [styles.gameTitle, { color: theme.subtext }], numberOfLines: 1 }, "More Coming Soon..."),
        h(Text, { style: { fontSize: 11, color: theme.subtext, marginTop: 4 } }, "Stay Tuned!")
      );
    }
    const isFav = favs.includes(item.id), best = scores[item.id] || 0;
    return h(TouchableOpacity, { activeOpacity: 0.82, onPress: () => handleCardPress(item), style: [styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }] },
      h(View, { style: { position: "absolute", top: 0, left: 18, right: 18, height: 3, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: item.color } }),
      h(View, { style: [styles.iconCircle, { backgroundColor: item.color + "22" }] }, h(Ionicons, { name: item.icon, size: 34, color: item.color })),
      h(Text, { style: [styles.gameTitle, { color: theme.text }], numberOfLines: 1 }, item.name),
      h(View, { style: styles.cardBottomRow },
        h(TouchableOpacity, { onPress: () => toggleFav(item.id), hitSlop: { top: 10, bottom: 10, left: 10, right: 10 } },
          h(Ionicons, { name: isFav ? "heart" : "heart-outline", size: 20, color: isFav ? theme.heart : theme.subtext })
        ),
        h(View, { style: styles.scorePill },
          h(Ionicons, { name: "trophy", size: 12, color: theme.gold }),
          h(Text, { style: [styles.scoreText, { color: theme.subtext }] }, " " + best + " " + item.unit)
        )
      )
    );
  };

  return h(SafeAreaView, { style: [styles.container, { backgroundColor: theme.bg }] },
    renderHomeBackdrop(),
    h(StatusBar, { barStyle: theme.mode === "dark" ? "light-content" : "dark-content", backgroundColor: theme.header }),
    h(View, { style: [styles.header, { backgroundColor: theme.header, borderBottomColor: theme.cardBorder }] },
      h(TouchableOpacity, { onPress: () => setDrawerOpen(true), style: styles.iconBtn }, h(Ionicons, { name: "menu", size: 26, color: theme.text })),
      h(View, { style: { flex: 1, marginLeft: 10 } },
        h(Text, { style: [styles.headerTitle, { color: theme.text }] }, "Pocket Games"),
        h(Text, { style: { fontSize: 11, color: theme.accent } }, onlyFavs ? "Favorites (" + favs.length + ")" : "32 Offline Games")
      ),
      h(TouchableOpacity, { onPress: cycleSort, style: [styles.sortBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }] },
        h(Ionicons, { name: "swap-vertical", size: 14, color: theme.accent }),
        h(Text, { style: [styles.sortText, { color: theme.accent }] }, sortMode === "az" ? "A-Z" : sortMode === "za" ? "Z-A" : "Recent")
      ),
      h(TouchableOpacity, { onPress: () => { setSearchOpen((s) => !s); setSearchText(""); }, style: [styles.iconBtn, { marginLeft: 6 }] },
        h(Ionicons, { name: searchOpen ? "close" : "search", size: 22, color: theme.text })
      )
    ),
    searchOpen && h(View, { style: [styles.searchBox, { backgroundColor: theme.card, borderColor: theme.cardBorder }] },
      h(Ionicons, { name: "search", size: 18, color: theme.subtext }),
      h(TextInput, { value: searchText, onChangeText: setSearchText, placeholder: "Search 32 offline games...", placeholderTextColor: theme.subtext, style: [styles.searchInput, { color: theme.text }], autoFocus: true })
    ),
    h(View, { style: { width: 0, height: 0, overflow: "hidden" } }, h(WebView, { ref: homeAudioRef, originWhitelist: ["*"], source: { html: homeAudioHtml }, javaScriptEnabled: true, mediaPlaybackRequiresUserAction: false, onLoadEnd: () => { if (homeAudioRef.current) homeAudioRef.current.injectJavaScript("window.updateAudioSettings(" + sfxOn + "," + (musicOn && !activeSession) + ",'home');true;"); } })),
    h(FlatList, { data: displayedGames, keyExtractor: (item) => item.id, numColumns: 2, ListHeaderComponent: renderHeroBanner,
      renderItem: renderCard, contentContainerStyle: styles.gridContent, columnWrapperStyle: styles.gridRow, showsVerticalScrollIndicator: false }),
    h(Modal, { visible: drawerOpen, transparent: true, animationType: "fade", onRequestClose: () => setDrawerOpen(false) },
      h(View, { style: styles.drawerOverlay },
        h(ScrollView, { style: [styles.drawerPanel, { backgroundColor: theme.drawer, borderRightColor: theme.cardBorder }] },
          h(View, { style: styles.drawerHeader },
            h(Text, { style: [styles.drawerTitle, { color: theme.accent }] }, "Pocket Games"),
            h(TouchableOpacity, { onPress: () => setDrawerOpen(false) }, h(Ionicons, { name: "close", size: 24, color: theme.text }))
          ),
h(TouchableOpacity, { onPress: () => { setOnlyFavs(false); setDrawerOpen(false); }, style: [styles.drawerItem, !onlyFavs && { backgroundColor: theme.accentSoft }] },
h(Ionicons, { name: "game-controller", size: 20, color: theme.accent }),
h(Text, { style: [styles.drawerItemText, { color: theme.text }] }, "All Games (32)")
),
h(TouchableOpacity, { onPress: () => { setOnlyFavs(true); setDrawerOpen(false); }, style: [styles.drawerItem, onlyFavs && { backgroundColor: theme.accentSoft }] },
h(Ionicons, { name: "heart", size: 20, color: theme.heart }),
h(Text, { style: [styles.drawerItemText, { color: theme.text }] }, "Favorites (" + favs.length + ")")
),
h(Text, { style: [styles.sectionLabel, { color: theme.subtext }] }, "THEME"),
["system", "dark", "light"].map((m) => h(TouchableOpacity, { key: m, onPress: () => { setThemePref(m); persist({ themePref: m }); }, style: [styles.drawerItem, themePref === m && { backgroundColor: theme.accentSoft }] },
h(Ionicons, { name: m === "system" ? "phone-portrait" : m === "dark" ? "moon" : "sunny", size: 18, color: theme.accent }),
h(Text, { style: [styles.drawerItemText, { color: theme.text }] }, m === "system" ? "System Default" : m === "dark" ? "Dark Neon" : "Warm Light")
)),
h(Text, { style: [styles.sectionLabel, { color: theme.subtext }] }, "AUDIO & ALERTS"),
h(View, { style: styles.switchRow }, h(Text, { style: { color: theme.text, fontSize: 15 } }, "SFX Sound"), h(Switch, { value: sfxOn, onValueChange: (v) => { setSfxOn(v); persist({ sfxOn: v }); } })),
h(View, { style: styles.switchRow }, h(Text, { style: { color: theme.text, fontSize: 15 } }, "Background Music"), h(Switch, { value: musicOn, onValueChange: (v) => { setMusicOn(v); persist({ musicOn: v }); if (homeAudioRef.current) homeAudioRef.current.injectJavaScript("window.updateAudioSettings && window.updateAudioSettings(" + sfxOn + "," + (v && !activeSession) + ",'home');true;"); } })),
h(View, { style: styles.switchRow },
h(View, { style: { flex: 1 } }, h(Text, { style: { color: theme.text, fontSize: 15 } }, "12h Reminder"), h(Text, { style: { color: theme.subtext, fontSize: 11 } }, "Offline alert every 12h")),
h(Switch, { value: notifEnabled, onValueChange: (v) => { setNotifEnabled(v); persist({ notifEnabled: v }); configureOfflineReminders(v); } })
),
h(TouchableOpacity, { onPress: () => Alert.alert("About & Privacy Policy","Pocket Games v1.1.0 - Developer: Khadem Sadman Basir - 100% Offline App. © 2026 Khadem Sadman Basir. All Rights Reserved."), style: [styles.drawerItem, { marginTop: 10 }] },
h(Ionicons, { name: "shield-checkmark", size: 18, color: theme.accent }),
h(Text, { style: [styles.drawerItemText, { color: theme.text }] }, "About & Privacy")
),
h(Text, { style: { color: theme.subtext, fontSize: 11, textAlign: "center", marginTop: 18, marginBottom: 14, fontWeight: "700" } }, "v1.1.0 • © 2026 Khadem Sadman Basir")
),
h(TouchableOpacity, { style: { flex: 1 }, onPress: () => setDrawerOpen(false) })
)
),
h(Modal, { visible: !!setupGame, transparent: true, animationType: "slide", onRequestClose: () => setSetupGame(null) },
h(View, { style: styles.modalOverlay },
setupGame && h(View, { style: [styles.setupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }] },
h(Text, { style: [styles.setupTitle, { color: theme.text }] }, setupGame.name),
h(Text, { style: [styles.setupDesc, { color: theme.subtext }] }, setupGame.desc),
h(Text, { style: [styles.sectionLabel, { color: theme.accent }] }, "SELECT MODE"),
h(View, { style: styles.modeRow },
setupGame.modes.map((m) => h(TouchableOpacity, { key: m, onPress: () => { setSelectedMode(m); setLudoBots(1); }, style: [styles.modeBtn, { borderColor: selectedMode === m ? theme.accent : theme.cardBorder }, selectedMode === m && { backgroundColor: theme.accentSoft }] },
h(Text, { style: { color: theme.text, fontWeight: "700" } }, m === "ai" ? "Vs Smart AI" : m === "2p" ? "2 Players" : m === "3p" ? "3 Players" : m === "4p" ? "4 Players" : m === "5p" ? "5 Players" : m === "6p" ? "6 Players" : m.toUpperCase())
))
),
(setupGame.id === "ludo" || setupGame.id === "snakesladders") && h(View, { style: { marginTop: 12 } },
h(Text, { style: [styles.sectionLabel, { color: theme.accent }] }, "AI BOTS COUNT"),
h(View, { style: styles.modeRow },
Array.from({ length: parseInt(selectedMode, 10) || 2 }, (_, idx) => idx).map((b) => h(TouchableOpacity, { key: b, onPress: () => setLudoBots(b), style: [styles.modeBtn, { borderColor: ludoBots === b ? theme.accent : theme.cardBorder }, ludoBots === b && { backgroundColor: theme.accentSoft }] },
h(Text, { style: { color: theme.text, fontWeight: "700" } }, b === 0 ? "All Human" : b + " AI")
))
)
),
h(View, { style: styles.setupActions },
h(TouchableOpacity, { onPress: () => setSetupGame(null), style: [styles.cancelBtn, { borderColor: theme.cardBorder }] }, h(Text, { style: { color: theme.subtext, fontWeight: "700" } }, "Cancel")),
h(TouchableOpacity, { onPress: () => launchGame(setupGame, selectedMode, ludoBots), style: [styles.playBtn, { backgroundColor: theme.accent }] },
h(Ionicons, { name: "play", size: 18, color: "#000" }),
h(Text, { style: { color: "#000", fontWeight: "800", marginLeft: 6 } }, "PLAY NOW")
)
)
)
)
),
h(Modal, { visible: !!activeSession, animationType: "slide", onRequestClose: () => setActiveSession(null) },
h(SafeAreaView, { style: [styles.container, { backgroundColor: theme.bg }] },
activeSession && h(React.Fragment, null,
h(View, { style: [styles.header, { backgroundColor: theme.header, borderBottomColor: theme.cardBorder }] },
h(TouchableOpacity, { onPress: () => { setActiveSession(null); if (homeAudioRef.current) homeAudioRef.current.injectJavaScript("window.updateAudioSettings && window.updateAudioSettings(" + sfxOn + "," + musicOn + ",'home');true;"); }, style: styles.iconBtn }, h(Ionicons, { name: "arrow-back", size: 24, color: theme.text })),
h(Text, { style: [styles.headerTitle, { color: theme.text, flex: 1, marginLeft: 10 }], numberOfLines: 1 }, activeSession.game.name),
h(TouchableOpacity, { onPress: () => { const n = !sfxOn; setSfxOn(n); persist({ sfxOn: n }); syncWebAudio(n, musicOn); }, style: [styles.audioToggleBtn, { backgroundColor: sfxOn ? theme.accentSoft : "transparent", borderColor: theme.cardBorder }] },
h(Ionicons, { name: sfxOn ? "volume-high" : "volume-mute", size: 18, color: sfxOn ? theme.accent : theme.subtext })
),
h(TouchableOpacity, { onPress: () => { const n = !musicOn; setMusicOn(n); persist({ musicOn: n }); syncWebAudio(sfxOn, n); }, style: [styles.audioToggleBtn, { backgroundColor: musicOn ? theme.accentSoft : "transparent", borderColor: theme.cardBorder, marginLeft: 6 }] },
h(Ionicons, { name: musicOn ? "musical-notes" : "musical-notes-outline", size: 18, color: musicOn ? theme.accent : theme.subtext })
),
h(TouchableOpacity, { onPress: () => setWebKey((k) => k + 1), style: [styles.iconBtn, { marginLeft: 6 }] }, h(Ionicons, { name: "refresh", size: 22, color: theme.text }))
),
h(WebView, { key: webKey, ref: webRef, originWhitelist: ["*"], source: { html: getGameHtml(activeSession.game, activeSession.mode, activeSession.bots, theme, sfxOn, musicOn, AUDIO_SCRIPT) }, onMessage: handleWebMessage, javaScriptEnabled: true, domStorageEnabled: true, mediaPlaybackRequiresUserAction: false, style: { flex: 1, backgroundColor: theme.bg } })
)
)
)
);
}
const styles = StyleSheet.create({
container: { flex: 1 },
header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1 },
headerTitle: { fontSize: 19, fontWeight: "800", letterSpacing: 0.3 },
iconBtn: { padding: 6 },
sortBtn: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
sortText: { fontSize: 12, fontWeight: "700", marginLeft: 4 },
searchBox: { flexDirection: "row", alignItems: "center", margin: 12, marginBottom: 4, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, height: 44 },
searchInput: { flex: 1, marginLeft: 8, fontSize: 15 },
gridContent: { padding: 10, paddingBottom: 28 },
gridRow: { justifyContent: "space-between" },
card: { width: "48.2%", borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 12, alignItems: "center" },
iconCircle: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", marginBottom: 10 },
gameTitle: { fontSize: 14, fontWeight: "700", textAlign: "center", marginBottom: 12 },
cardBottomRow: { flexDirection: "row", width: "100%", justifyContent: "space-between", alignItems: "center", marginTop: "auto" },
scorePill: { flexDirection: "row", alignItems: "center" },
scoreText: { fontSize: 11, fontWeight: "600" },
drawerOverlay: { flex: 1, flexDirection: "row", backgroundColor: "rgba(0,0,0,0.55)" },
drawerPanel: { width: 275, padding: 18, borderRightWidth: 1 },
drawerHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20, paddingTop: 6 },
drawerTitle: { fontSize: 20, fontWeight: "800" },
drawerItem: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, marginBottom: 6 },
drawerItemText: { fontSize: 15, fontWeight: "600", marginLeft: 12 },
sectionLabel: { fontSize: 11, fontWeight: "800", letterSpacing: 1, marginTop: 16, marginBottom: 8 },
switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, paddingHorizontal: 6 },
modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" },
setupCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 20 },
setupTitle: { fontSize: 22, fontWeight: "800" },
setupDesc: { fontSize: 13, marginTop: 4, lineHeight: 19 },
modeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
modeBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1.5 },
setupActions: { flexDirection: "row", marginTop: 22, gap: 12 },
cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, borderWidth: 1, alignItems: "center" },
playBtn: { flex: 2, flexDirection: "row", paddingVertical: 14, borderRadius: 14, alignItems: "center", justifyContent: "center" },
audioToggleBtn: { padding: 7, borderRadius: 10, borderWidth: 1 }
});
