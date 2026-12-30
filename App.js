import React, { useState, useEffect, useRef, useMemo } from "react";
import { StyleSheet, Text, View, FlatList, TouchableOpacity, TextInput, Modal, SafeAreaView, StatusBar, useColorScheme, Switch, ScrollView } from "react-native";
import { WebView } from "react-native-webview";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { THEMES, GAMES } from "./src/config";
import { configureOfflineReminders } from "./src/notifications";
import { AUDIO_SCRIPT } from "./src/audioEngine";
import { getGameHtml } from "./src/games/gameEngine";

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

  const activeThemeKey = themePref === "system" ? (sysScheme === "light" ? "light" : "dark") : themePref;
  const theme = THEMES[activeThemeKey];

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (activeSession) { setActiveSession(null); return true; }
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

  const cycleSort = () => {
    setSortMode((prev) => (prev === "az" ? "za" : prev === "za" ? "recent" : "az"));
  };

  const displayedGames = useMemo(() => {
    let list = [...GAMES];
    if (onlyFavs) list = list.filter((g) => favs.includes(g.id));
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      list = list.filter((g) => g.name.toLowerCase().includes(q));
    }
    if (sortMode === "az") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortMode === "za") list.sort((a, b) => b.name.localeCompare(a.name));
    else if (sortMode === "recent") {
      list.sort((a, b) => {
        const ia = recentIds.indexOf(a.id);
        const ib = recentIds.indexOf(b.id);
        if (ia === -1 && ib === -1) return a.name.localeCompare(b.name);
        if (ia === -1) return 1;
        if (ib === -1) return -1;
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
    setActiveSession({ game, mode, bots });
  };

  const syncWebAudio = (nextSfx, nextMusic) => {
    if (webRef.current) {
      webRef.current.injectJavaScript("window.updateAudioSettings && window.updateAudioSettings(" + nextSfx + ", " + nextMusic + "); true;");
    }
  };

  const handleWebMessage = (event) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === "SCORE" && activeSession) {
        const gid = activeSession.game.id;
        const val = Number(msg.value) || 0;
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
      return (
        <View style={[styles.card, { backgroundColor: theme.comingSoonBg, borderColor: theme.cardBorder, borderStyle: "dashed" }]}>
          <View style={[styles.iconCircle, { backgroundColor: theme.accentSoft }]}>
            <Ionicons name="hourglass-outline" size={32} color={theme.accent} />
          </View>
          <Text style={[styles.gameTitle, { color: theme.subtext }]} numberOfLines={1}>More Coming Soon...</Text>
          <Text style={{ fontSize: 11, color: theme.subtext, marginTop: 4 }}>Stay Tuned!</Text>
        </View>
      );
    }
    const isFav = favs.includes(item.id);
    const best = scores[item.id] || 0;
    return (
      <TouchableOpacity activeOpacity={0.82} onPress={() => handleCardPress(item)} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={[styles.iconCircle, { backgroundColor: item.color + "22" }]}>
          <Ionicons name={item.icon} size={34} color={item.color} />
        </View>
        <Text style={[styles.gameTitle, { color: theme.text }]} numberOfLines={1}>{item.name}</Text>
        <View style={styles.cardBottomRow}>
          <TouchableOpacity onPress={() => toggleFav(item.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name={isFav ? "heart" : "heart-outline"} size={20} color={isFav ? theme.heart : theme.subtext} />
          </TouchableOpacity>
          <View style={styles.scorePill}>
            <Ionicons name="trophy" size={12} color={theme.gold} />
            <Text style={[styles.scoreText, { color: theme.subtext }]}> {best} {item.unit}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={theme.mode === "dark" ? "light-content" : "dark-content"} backgroundColor={theme.header} />
      <View style={[styles.header, { backgroundColor: theme.header, borderBottomColor: theme.cardBorder }]}>
        <TouchableOpacity onPress={() => setDrawerOpen(true)} style={styles.iconBtn}>
          <Ionicons name="menu" size={26} color={theme.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Pocket Games</Text>
          <Text style={{ fontSize: 11, color: theme.accent }}>{onlyFavs ? "Favorites (" + favs.length + ")" : "32 Offline Games"}</Text>
        </View>
        <TouchableOpacity onPress={cycleSort} style={[styles.sortBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}>
          <Ionicons name="swap-vertical" size={14} color={theme.accent} />
          <Text style={[styles.sortText, { color: theme.accent }]}>{sortMode === "az" ? "A-Z" : sortMode === "za" ? "Z-A" : "Recent"}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => { setSearchOpen((s) => !s); setSearchText(""); }} style={[styles.iconBtn, { marginLeft: 6 }]}>
          <Ionicons name={searchOpen ? "close" : "search"} size={22} color={theme.text} />
        </TouchableOpacity>
      </View>

      {searchOpen && (
        <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Ionicons name="search" size={18} color={theme.subtext} />
          <TextInput value={searchText} onChangeText={setSearchText} placeholder="Search 32 offline games..." placeholderTextColor={theme.subtext} style={[styles.searchInput, { color: theme.text }]} autoFocus />
        </View>
      )}

      <FlatList data={displayedGames} keyExtractor={(item) => item.id} numColumns={2} renderItem={renderCard} contentContainerStyle={styles.gridContent} columnWrapperStyle={styles.gridRow} showsVerticalScrollIndicator={false} />

      <Modal visible={drawerOpen} transparent animationType="fade" onRequestClose={() => setDrawerOpen(false)}>
        <View style={styles.drawerOverlay}>
          <ScrollView style={[styles.drawerPanel, { backgroundColor: theme.drawer, borderRightColor: theme.cardBorder }]}>
            <View style={styles.drawerHeader}>
              <Text style={[styles.drawerTitle, { color: theme.accent }]}>Pocket Games</Text>
              <TouchableOpacity onPress={() => setDrawerOpen(false)}><Ionicons name="close" size={24} color={theme.text} /></TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => { setOnlyFavs(false); setDrawerOpen(false); }} style={[styles.drawerItem, !onlyFavs && { backgroundColor: theme.accentSoft }]}>
              <Ionicons name="game-controller" size={20} color={theme.accent} />
              <Text style={[styles.drawerItemText, { color: theme.text }]}>All Games (32)</Text>
<TouchableOpacity onPress={() => { setOnlyFavs(true); setDrawerOpen(false); }} style={[styles.drawerItem, onlyFavs && { backgroundColor: theme.accentSoft }]}>
{["system", "dark", "light"].map((m) => (
<TouchableOpacity key={m} onPress={() => { setThemePref(m); persist({ themePref: m }); }} style={[styles.drawerItem, themePref === m && { backgroundColor: theme.accentSoft }]}>
<Ionicons name={m === "system" ? "phone-portrait" : m === "dark" ? "moon" : "sunny"} size={18} color={theme.accent} />
))}
<Switch value={sfxOn} onValueChange={(v) => { setSfxOn(v); persist({ sfxOn: v }); }} />

<Switch value={musicOn} onValueChange={(v) => { setMusicOn(v); persist({ musicOn: v }); }} />


<View style={{ flex: 1 }}>
<Switch value={notifEnabled} onValueChange={(v) => { setNotifEnabled(v); persist({ notifEnabled: v }); configureOfflineReminders(v); }} />


<TouchableOpacity style={{ flex: 1 }} onPress={() => setDrawerOpen(false)} />

<Modal visible={!!setupGame} transparent animationType="slide" onRequestClose={() => setSetupGame(null)}>

{setupGame && (
<View style={[styles.setupCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
{setupGame.modes.map((m) => (
<TouchableOpacity key={m} onPress={() => { setSelectedMode(m); setLudoBots(1); }} style={[styles.modeBtn, { borderColor: selectedMode === m ? theme.accent : theme.cardBorder }, selectedMode === m && { backgroundColor: theme.accentSoft }]}>
))}

{(setupGame.id === "ludo" || setupGame.id === "snakesladders") && (
<View style={{ marginTop: 12 }}>
{Array.from({ length: parseInt(selectedMode, 10) || 2 }, (_, idx) => idx).map((b) => (
<TouchableOpacity key={b} onPress={() => setLudoBots(b)} style={[styles.modeBtn, { borderColor: ludoBots === b ? theme.accent : theme.cardBorder }, ludoBots === b && { backgroundColor: theme.accentSoft }]}>
))}


)}

<TouchableOpacity onPress={() => setSetupGame(null)} style={[styles.cancelBtn, { borderColor: theme.cardBorder }]}>
<TouchableOpacity onPress={() => launchGame(setupGame, selectedMode, ludoBots)} style={[styles.playBtn, { backgroundColor: theme.accent }]}>
)}

<Modal visible={!!activeSession} animationType="slide" onRequestClose={() => setActiveSession(null)}>
<SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
{activeSession && (
<>
<View style={[styles.header, { backgroundColor: theme.header, borderBottomColor: theme.cardBorder }]}>
<TouchableOpacity onPress={() => setActiveSession(null)} style={styles.iconBtn}>

<TouchableOpacity onPress={() => { const n = !sfxOn; setSfxOn(n); persist({ sfxOn: n }); syncWebAudio(n, musicOn); }} style={[styles.audioToggleBtn, { backgroundColor: sfxOn ? theme.accentSoft : "transparent", borderColor: theme.cardBorder }]}>
<Ionicons name={sfxOn ? "volume-high" : "volume-mute"} size={18} color={sfxOn ? theme.accent : theme.subtext} />

<TouchableOpacity onPress={() => { const n = !musicOn; setMusicOn(n); persist({ musicOn: n }); syncWebAudio(sfxOn, n); }} style={[styles.audioToggleBtn, { backgroundColor: musicOn ? theme.accentSoft : "transparent", borderColor: theme.cardBorder, marginLeft: 6 }]}>
<Ionicons name={musicOn ? "musical-notes" : "musical-notes-outline"} size={18} color={musicOn ? theme.accent : theme.subtext} />

<TouchableOpacity onPress={() => setWebKey((k) => k + 1)} style={[styles.iconBtn, { marginLeft: 6 }]}>



<WebView key={webKey} ref={webRef} originWhitelist={["*"]} source={{ html: getGameHtml(activeSession.game, activeSession.mode, activeSession.bots, theme, sfxOn, musicOn, AUDIO_SCRIPT) }} onMessage={handleWebMessage} javaScriptEnabled domStorageEnabled style={{ flex: 1, backgroundColor: theme.bg }} />
</>
)}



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
audioToggleBtn: { padding: 7, borderRadius: 10, borderWidth: 1 },
});
