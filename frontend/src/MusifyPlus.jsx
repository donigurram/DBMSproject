import React, { useEffect, useMemo, useRef, useState } from "react";

/* --------------------- Backend Helpers --------------------- */
const API = "http://127.0.0.1:8000/api";

async function apiGet(path, auth = false) {
  const headers = {};
  if (auth) {
    const token = localStorage.getItem("jwt");
    if (token) headers["Authorization"] = "Bearer " + token;
  }
  const res = await fetch(`${API}${path}`, { headers });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`${res.status} ${res.statusText} - ${txt}`);
  }
  return res.json();
}

async function apiPost(path, body = {}, auth = false) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = localStorage.getItem("jwt");
    if (token) headers["Authorization"] = "Bearer " + token;
  }
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let payload;
    try { payload = await res.json(); } catch { payload = await res.text(); }
    const e = new Error(`${res.status} ${res.statusText}`);
    e.payload = payload;
    throw e;
  }
  return res.json();
}

function saveToken(token) {
  localStorage.setItem("jwt", token);
}
function clearToken() {
  localStorage.removeItem("jwt");
}

function intersectById(a, b) {
  if (!a || !b) return [];
  const ids = new Set(b.map((x) => x.id));
  return a.filter((x) => ids.has(x.id));
}

function fmtMs(ms) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

/* =========================================================== */

const MusifyPlus = () => {
  /* -------- Auth & Navigation -------- */
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem("jwt"));
  const [currentView, setCurrentView] = useState("search"); // search | artists | moods | languages | foryou

  /* -------- Data -------- */
  const [allSongs, setAllSongs] = useState([]);
  const [visibleSongs, setVisibleSongs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  /* -------- Filters -------- */
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMood, setSelectedMood] = useState(null);
  const [selectedArtist, setSelectedArtist] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState(null);

  /* -------- Player -------- */
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  /* -------- Auth forms state -------- */
  const [authMode, setAuthMode] = useState("login"); // login | signup
  const [authLoading, setAuthLoading] = useState(false);

  /* -------- Signup/login form fields (controlled) -------- */
  const [emailField, setEmailField] = useState("");
  const [passwordField, setPasswordField] = useState("");
  const [firstNameField, setFirstNameField] = useState("");
  const [lastNameField, setLastNameField] = useState("");

  /* -------- Initial Load (public songs) -------- */
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const songs = await apiGet("/songs/");
        setAllSongs(songs);
        setVisibleSongs(songs);
        setErr("");
      } catch (e) {
        console.error("Could not load songs:", e);
        setErr("Could not load songs from backend.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  /* -------- Facets computed from backend data -------- */
  const MOODS = useMemo(
    () =>
      Array.from(
        new Set((allSongs || []).map((s) => s.mood).filter(Boolean))
      ).sort(),
    [allSongs]
  );

  const LANGUAGES = useMemo(
    () =>
      Array.from(
        new Set((allSongs || []).map((s) => s.language).filter(Boolean))
      ).sort(),
    [allSongs]
  );

  const ARTISTS = useMemo(() => {
    const bag = new Set();
    (allSongs || []).forEach((s) => {
      const parts = (s.artists || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      parts.forEach((a) => bag.add(a));
    });
    return Array.from(bag).sort();
  }, [allSongs]);

  /* -------- Reset filters appropriately on tab change -------- */
  useEffect(() => {
    if (currentView === "moods") {
      setSelectedArtist(null);
      setSelectedLanguage(null);
    } else if (currentView === "artists") {
      setSelectedMood(null);
      setSelectedLanguage(null);
    } else if (currentView === "languages") {
      setSelectedMood(null);
      setSelectedArtist(null);
    } else {
      setSelectedMood(null);
      setSelectedArtist(null);
      setSelectedLanguage(null);
    }
  }, [currentView]);

  /* -------- Backend-Powered Filtering -------- */
  const runSearch = async () => {
    try {
      setLoading(true);
      setErr("");

      let base;
      const q = searchQuery.trim();

      if (q) base = await apiGet(`/songs/search/${encodeURIComponent(q)}/`);
      else base = await apiGet("/songs/");

      let result = base;

      if (selectedMood) {
        const moodSet = await apiGet(`/songs/mood/${encodeURIComponent(selectedMood)}/`);
        result = intersectById(result, moodSet);
      }

      if (selectedLanguage) {
        const langSet = await apiGet(`/songs/lang/${encodeURIComponent(selectedLanguage)}/`);
        result = intersectById(result, langSet);
      }

      if (selectedArtist) {
        const artistSet = await apiGet(`/songs/search/${encodeURIComponent(selectedArtist)}/`);
        result = intersectById(result, artistSet);
      }

      setVisibleSongs(result);
    } catch (e) {
      console.error(e);
      setErr("Search failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!allSongs || allSongs.length === 0) return;
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedMood, selectedLanguage, selectedArtist, currentView, allSongs]);

  /* -------- Player with play record -------- */
  const playTrack = (s) => {
    // record play (fire-and-forget)
    apiPost("/songs/play/", { song_id: s.id }, true).catch(() => {});
    setCurrentTrack(s);
    setIsPlaying(true);
    if (audioRef.current) {
      audioRef.current.src = encodeURI(s.file);
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  };

  const togglePlayPause = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  useEffect(() => {
    if (!audioRef.current) return;
    const onEnded = () => setIsPlaying(false);
    audioRef.current.addEventListener("ended", onEnded);
    return () => audioRef.current.removeEventListener("ended", onEnded);
  }, []);

  /* -------- FOR YOU (JWT Protected) -------- */
  useEffect(() => {
    if (currentView === "foryou") {
      if (isLoggedIn) {
        apiGet("/songs/for-you/", true)
          .then((data) => setVisibleSongs(data))
          .catch((e) => {
            console.warn("for-you failed, falling back to top", e);
            apiGet("/songs/top/").then((d) => setVisibleSongs(d)).catch(() => {});
          });
      } else {
        apiGet("/songs/top/").then((d) => setVisibleSongs(d)).catch(() => {});
      }
    }
  }, [currentView, isLoggedIn]);

  /* ===================== AUTH: Signup / Login / Logout ===================== */

  async function handleSignup() {
    setAuthLoading(true);
    try {
      const payload = {
        email: emailField,
        password: passwordField,
        first_name: firstNameField,
      };
      const res = await apiPost("/auth/signup/", payload);
      if (res && res.access) {
        saveToken(res.access);
        setIsLoggedIn(true);
        setErr("");
      } else {
        setErr("Signup failed");
      }
    } catch (e) {
      console.error(e);
      setErr(e.payload ? JSON.stringify(e.payload) : "Signup failed");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogin() {
    setAuthLoading(true);
    try {
      const res = await apiPost("/auth/login/", { email: emailField, password: passwordField });
      if (res && res.access) {
        saveToken(res.access);
        setIsLoggedIn(true);
        setErr("");
      } else {
        setErr(res && res.detail ? res.detail : "Invalid credentials");
      }
    } catch (e) {
      console.error(e);
      setErr(e.payload ? JSON.stringify(e.payload) : "Login failed");
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    clearToken();
    setIsLoggedIn(false);
    setCurrentTrack(null);
    setVisibleSongs([]);
    apiGet("/songs/").then((s) => { setAllSongs(s); setVisibleSongs(s); }).catch(() => {});
  }

  async function handleGoogleLoginPrompt() {
    const idToken = prompt("Paste Google ID token (for testing) — or cancel");
    if (!idToken) return;
    setAuthLoading(true);
    try {
      const res = await apiPost("/auth/google/", { id_token: idToken });
      if (res && res.access) {
        saveToken(res.access);
        setIsLoggedIn(true);
        setErr("");
      } else setErr("Google login failed");
    } catch (e) {
      console.error(e);
      setErr("Google login failed");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleInstagramLoginPrompt() {
    const token = prompt("Paste Instagram access token (for testing) — or cancel");
    if (!token) return;
    setAuthLoading(true);
    try {
      const res = await apiPost("/auth/instagram/", { access_token: token });
      if (res && res.access) {
        saveToken(res.access);
        setIsLoggedIn(true);
        setErr("");
      } else setErr("Instagram login failed");
    } catch (e) {
      console.error(e);
      setErr("Instagram login failed");
    } finally {
      setAuthLoading(false);
    }
  }

  /* ===================== RENDER ===================== */

  // Auth screen
  if (!isLoggedIn) {
    return (
      <div style={styles.loginContainer}>
        <div style={styles.loginBox}>
          <h1 style={styles.logo}>Musify+</h1>
          <p style={styles.tagline}>Discover. Listen. Enjoy.</p>

          <div style={styles.loginForm}>
            {authMode === "signup" && (
              <>
                <input value={firstNameField} onChange={(e) => setFirstNameField(e.target.value)} placeholder="First name" style={styles.input} />
              </>
            )}

            <input value={emailField} onChange={(e) => setEmailField(e.target.value)} type="email" placeholder="Email" style={styles.input} />
            <input value={passwordField} onChange={(e) => setPasswordField(e.target.value)} type="password" placeholder="Password" style={styles.input} />

            {authMode === "login" ? (
              <button style={styles.loginButton} onClick={handleLogin} disabled={authLoading}>
                {authLoading ? "Signing in…" : "Sign In"}
              </button>
            ) : (
              <button style={styles.loginButton} onClick={handleSignup} disabled={authLoading}>
                {authLoading ? "Signing up…" : "Sign Up"}
              </button>
            )}

            <div style={styles.divider}><span>OR</span></div>

            <button style={styles.oauthButton} onClick={handleGoogleLoginPrompt}>
              Continue with Google
            </button>

            <button style={styles.oauthButton} onClick={handleInstagramLoginPrompt}>
              Continue with Instagram
            </button>

            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 8 }}>
              {authMode === "login" ? (
                <span style={{ color: "#999" }}>Don't have an account?</span>
              ) : (
                <span style={{ color: "#999" }}>Already have an account?</span>
              )}
              <button
                onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setErr(""); }}
                style={{ background: "none", border: "none", color: "#667eea", cursor: "pointer" }}
              >
                {authMode === "login" ? "Sign up" : "Sign in"}
              </button>
            </div>

            {err && <div style={{ color: "#ff7575", textAlign: "center", marginTop: 10 }}>{String(err)}</div>}
          </div>
        </div>
      </div>
    );
  }

  // Main app UI
  return (
    <div style={styles.appContainer}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <h2 style={styles.sidebarLogo}>Musify+</h2>

        <nav style={styles.nav}>
          <button
            style={{ ...styles.navButton, ...(currentView === "search" ? styles.navButtonActive : {}) }}
            onClick={() => setCurrentView("search")}
          >
            Search
          </button>

          <button
            style={{ ...styles.navButton, ...(currentView === "artists" ? styles.navButtonActive : {}) }}
            onClick={() => setCurrentView("artists")}
          >
            Artists
          </button>

          <button
            style={{ ...styles.navButton, ...(currentView === "moods" ? styles.navButtonActive : {}) }}
            onClick={() => setCurrentView("moods")}
          >
            Moods
          </button>

          <button
            style={{ ...styles.navButton, ...(currentView === "languages" ? styles.navButtonActive : {}) }}
            onClick={() => setCurrentView("languages")}
          >
            Languages
          </button>

          <button
            style={{ ...styles.navButton, ...(currentView === "foryou" ? styles.navButtonActive : {}) }}
            onClick={() => setCurrentView("foryou")}
          >
            For You
          </button>

          <div style={{ marginTop: 18 }}>
            <button onClick={handleLogout} style={{ ...styles.navButton, border: "none", background: "transparent", color: "#ff8a8a", cursor: "pointer" }}>
              Logout
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main style={styles.mainContent}>
        {/* Sticky Header */}
        <div style={styles.stickyHeader}>
          <div style={styles.searchBar}>
            <input
              type="text"
              placeholder="Search songs, artists, albums, movies, moods, languages..."
              style={styles.searchInput}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runSearch()}
            />
            <button style={styles.searchButton} onClick={runSearch}>Search</button>
          </div>

          {/* Pill rows */}
          {currentView === "moods" && (
            <div style={styles.pillRowScroll}>
              <div style={styles.pillRowInner}>
                {MOODS.map((mood) => (
                  <div key={mood} style={{ ...styles.pill, ...(selectedMood === mood ? styles.pillActive : {}) }} onClick={() => setSelectedMood(selectedMood === mood ? null : mood)} title={mood}>
                    {mood}
                  </div>
                ))}
              </div>
            </div>
          )}

          {currentView === "artists" && (
            <div style={styles.pillRowScroll}>
              <div style={styles.pillRowInner}>
                {ARTISTS.map((artist) => (
                  <div key={artist} style={{ ...styles.pill, ...(selectedArtist === artist ? styles.pillActive : {}) }} onClick={() => setSelectedArtist(selectedArtist === artist ? null : artist)} title={artist}>
                    <span style={styles.avatar}>{artist.trim().charAt(0).toUpperCase()}</span>
                    {artist}
                  </div>
                ))}
              </div>
            </div>
          )}

          {currentView === "languages" && (
            <div style={styles.pillRowScroll}>
              <div style={styles.pillRowInner}>
                {LANGUAGES.map((lang) => (
                  <div key={lang} style={{ ...styles.pill, ...(selectedLanguage === lang ? styles.pillActive : {}) }} onClick={() => setSelectedLanguage(selectedLanguage === lang ? null : lang)} title={lang}>
                    {lang}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Section title */}
        <h1 style={styles.pageTitle}>
          {currentView === "search" && "Search Results"}
          {currentView === "moods" && (selectedMood ? `${selectedMood} Songs` : "Pick a Mood")}
          {currentView === "artists" && (selectedArtist ? `Songs by ${selectedArtist}` : "Pick an Artist")}
          {currentView === "languages" && (selectedLanguage ? `${selectedLanguage} Songs` : "Pick a Language")}
          {currentView === "foryou" && "For You"}
        </h1>

        {/* State messages */}
        {err && <div style={styles.error}>{err}</div>}
        {loading && <div style={styles.loading}>Loading…</div>}

        {/* Content */}
        {currentView !== "foryou" ? (
          <div style={styles.songGrid}>
            {visibleSongs.map((s) => (
              <div key={s.id} style={styles.songCard} onClick={() => playTrack(s)} title={`${s.name} • ${s.movie ?? ""}`}>
                <div style={styles.coverWrap}>
                  <img src={s.albumArt} alt={s.name} style={styles.songImage} />
                  <button
                    style={styles.cardPlay}
                    onClick={(e) => {
                      e.stopPropagation();
                      playTrack(s);
                    }}
                    aria-label="Play"
                  >
                    ▶
                  </button>
                </div>
                <div style={styles.songName} title={s.name}>{s.name}</div>
                <div style={styles.songMeta}>
                  <div style={{ color: "#62ff9c", fontSize: 13 }}>
                    Played {s.play_count || 0} times
                  </div>

                  {(s.artists || "").split(",").map((x) => x.trim()).join(", ")} • {s.movie || s.language}
                </div>
                <div style={styles.songDuration}>{fmtMs(s.duration_ms)}</div>
              </div>
            ))}
            {!loading && visibleSongs.length === 0 && (
              <div style={{ color: "#b3b3b3" }}>No songs match your filters.</div>
            )}
          </div>
        ) : (
          <div>
            {visibleSongs.length === 0 ? (
              <p style={styles.placeholder}>No personalized recommendations yet. Play some songs to get recommendations.</p>
            ) : (
              <div style={styles.songGrid}>
                {visibleSongs.map((s) => (
                  <div key={s.id} style={styles.songCard} onClick={() => playTrack(s)}>
                    <div style={styles.coverWrap}>
                      <img src={s.albumArt} alt={s.name} style={styles.songImage} />
                      <button
                        style={styles.cardPlay}
                        onClick={(e) => { e.stopPropagation(); playTrack(s); }}
                      >
                        ▶
                      </button>
                    </div>
                    <div style={styles.songName}>{s.name}</div>
                    <div style={styles.songMeta}>
                      {(s.artists || "").split(",").map((x) => x.trim()).join(", ")} • {s.movie || s.language}
                    </div>
                    <div style={styles.songDuration}>{fmtMs(s.duration_ms)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom Player */}
      {currentTrack && (
        <div style={styles.player}>
          <audio ref={audioRef} />
          <div style={styles.playerTrackInfo}>
            <img src={currentTrack.albumArt} alt={currentTrack.name} style={styles.playerImage} />
            <div>
              <div style={styles.playerTrackName}>{currentTrack.name}</div>
              <div style={styles.playerArtistName}>
                {(currentTrack.artists || "").split(",").map((x) => x.trim()).join(", ")}
              </div>
            </div>
          </div>

          <div style={styles.playerControls}>
            <button style={styles.controlButton} aria-label="Prev">⏮</button>
            <button style={styles.playPauseButton} onClick={togglePlayPause}>
              {isPlaying ? "⏸" : "▶"}
            </button>
            <button style={styles.controlButton} aria-label="Next">⏭</button>
          </div>

          <div style={styles.playerRight}>
            <span style={styles.previewBadge}>Local MP3</span>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- Styles (responsive & clean, no emojis) ---------------- */
const styles = {
  // Login
  loginContainer: {
    display: "flex", justifyContent: "center", alignItems: "center",
    minHeight: "100vh",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    fontFamily: "Inter, Arial, sans-serif",
    padding: 16,
  },
  loginBox: { background: "#fff", padding: 28, borderRadius: 12, width: "100%", maxWidth: 380, boxShadow: "0 16px 50px rgba(0,0,0,0.25)" },
  logo: { fontSize: 32, margin: 0, textAlign: "center", color: "#667eea" },
  tagline: { textAlign: "center", color: "#666", marginBottom: 22 },
  loginForm: { display: "flex", flexDirection: "column", gap: 12 },
  input: { padding: 12, border: "1px solid #ddd", borderRadius: 8, fontSize: 14 },
  loginButton: { padding: 12, background: "#667eea", color: "#fff", border: "none", borderRadius: 8, fontWeight: "bold", cursor: "pointer" },
  divider: { textAlign: "center", color: "#999" },
  oauthButton: {
    padding: 12, background: "#1DB954", color: "#fff", border: "none", borderRadius: 8,
    fontSize: 16, fontWeight: "bold", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
  },

  // App layout
  appContainer: { display: "flex", minHeight: "100vh", background: "#0a0a0a", color: "#fff", fontFamily: "Inter, Arial, sans-serif" },
  sidebar: { width: 240, background: "#181818", padding: 20, position: "sticky", top: 0, alignSelf: "flex-start", height: "100vh" },
  sidebarLogo: { fontSize: 22, marginBottom: 24, color: "#1DB954" },
  nav: { display: "flex", flexDirection: "column", gap: 8 },
  navButton: { background: "none", border: "none", color: "#b3b3b3", padding: "12px 16px", textAlign: "left", fontSize: 16, cursor: "pointer", borderRadius: 8, transition: "all .2s" },
  navButtonActive: { background: "#282828", color: "#fff" },

  // Main content
  mainContent: { flex: 1, padding: "22px 22px 120px" },

  stickyHeader: { position: "sticky", top: 0, background: "#0a0a0a", zIndex: 2, paddingBottom: 10 },

  // Search
  searchBar: { display: "flex", gap: 10, marginBottom: 12, alignItems: "center", flexWrap: "wrap" },
  searchInput: { flex: 1, minWidth: 220, padding: "12px 16px", borderRadius: 24, border: "1px solid #2c2c2c", background: "#161616", color: "#fff", fontSize: 14 },
  searchButton: { padding: "12px 18px", background: "#1DB954", color: "#fff", border: "none", borderRadius: 24, fontWeight: "bold", cursor: "pointer" },

  // Pill rows
  pillRowScroll: { overflowX: "auto", paddingBottom: 6 },
  pillRowInner: { display: "inline-flex", gap: 10, minWidth: "100%" },
  pill: { display: "inline-flex", alignItems: "center", gap: 8, background: "#181818", padding: "8px 12px", borderRadius: 999, border: "1px solid #2a2a2a", cursor: "pointer", whiteSpace: "nowrap", fontSize: 14 },
  pillActive: { background: "#1DB95422", borderColor: "#1DB954", color: "#fff" },
  avatar: { width: 22, height: 22, borderRadius: "50%", background: "#2a2a2a", display: "grid", placeItems: "center", fontSize: 12, color: "#ddd" },

  // Titles / messages
  pageTitle: { fontSize: 24, margin: "12px 0 14px" },
  error: { color: "#ff7575", marginBottom: 10 },
  loading: { color: "#b3b3b3", marginBottom: 10 },
  placeholder: { color: "#b3b3b3" },

  // Grid
  songGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 18 },
  songCard: { background: "#151515", borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 8, cursor: "pointer", transition: "transform .15s ease", willChange: "transform" },
  coverWrap: { position: "relative" },
  cardPlay: { position: "absolute", right: 8, bottom: 8, width: 40, height: 40, borderRadius: "50%", background: "#1DB954", border: "none", color: "#fff", fontSize: 16, cursor: "pointer" },
  songImage: { width: "100%", aspectRatio: "1/1", objectFit: "cover", borderRadius: 10, background: "#222" },
  songName: { fontSize: 15, fontWeight: 700, lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  songMeta: { color: "#b3b3b3", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  songDuration: { color: "#8a8a8a", fontSize: 12 },

  // Player
  player: { position: "fixed", left: 0, right: 0, bottom: 0, height: 90, background: "#181818", borderTop: "1px solid #282828", display: "flex", alignItems: "center", padding: "0 16px", gap: 16 },
  playerTrackInfo: { display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0 },
  playerImage: { width: 56, height: 56, borderRadius: 6, objectFit: "cover" },
  playerTrackName: { fontSize: 14, fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "48vw" },
  playerArtistName: { fontSize: 12, color: "#b3b3b3", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "48vw" },
  playerControls: { display: "flex", alignItems: "center", gap: 12, justifyContent: "center", flex: 1 },
  controlButton: { background: "none", border: "none", color: "#b3b3b3", fontSize: 20, cursor: "pointer" },
  playPauseButton: { width: 44, height: 44, borderRadius: "50%", background: "#fff", border: "none", color: "#000", fontSize: 18, cursor: "pointer" },
  playerRight: { flex: 1, display: "flex", justifyContent: "flex-end" },
  previewBadge: { background: "#282828", padding: "6px 12px", borderRadius: 12, fontSize: 12, color: "#1DB954" },
};

export default MusifyPlus;
