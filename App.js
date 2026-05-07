import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, TextInput, Switch,
  Animated, Dimensions, Modal, Pressable,
  Alert, Vibration, Image, Platform,
  FlatList, KeyboardAvoidingView, SafeAreaView, ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ========== AVATARS ==========
const EMOJI_AVATARS = ['👤', '🦊', '🐱', '🐶', '🦁', '🐼', '🐨', '🐯', '🦄', '🐸', '🐵', '🦉', '🦋', '🐙', '🦕', '🎮', '🚀', '⭐', '🌈', '🔥'];

// ========== THEMES ==========
const THEMES = {
  dark: {
    name: 'Dark Glass',
    bg: '#0B0F1A', card: 'rgba(255,255,255,0.05)', surface: 'rgba(255,255,255,0.08)',
    accent: '#00F5A0', text: '#FFFFFF', subtext: '#9CA3AF', border: 'rgba(255,255,255,0.08)',
    progressBg: 'rgba(255,255,255,0.08)', danger: '#FF4D4D', warning: '#FFD600',
    inputBg: 'rgba(255,255,255,0.05)', tabBg: 'rgba(10,10,20,0.9)',
    purple: '#BB86FC', orange: '#FF9100', blue: '#58A6FF',
  },
  ocean: {
    name: 'Ocean Blue',
    bg: '#061A2B', card: 'rgba(255,255,255,0.05)', surface: '#0B2A45',
    accent: '#00B4D8', text: '#FFFFFF', subtext: '#A0C4FF', border: '#1B3A57',
    progressBg: '#123048', danger: '#FF5252', warning: '#FFD600',
    inputBg: '#0B2A45', tabBg: '#091F33',
    purple: '#BB86FC', orange: '#FF9100', blue: '#00B4D8',
  },
  sunset: {
    name: 'Sunset',
    bg: '#1A0F0A', card: 'rgba(255,255,255,0.05)', surface: '#2A1A12',
    accent: '#FF6B35', text: '#FFFFFF', subtext: '#FFB703', border: '#3A2418',
    progressBg: '#2A1A12', danger: '#FF4D4D', warning: '#FFD600',
    inputBg: '#2A1A12', tabBg: '#140B07',
    purple: '#BB86FC', orange: '#FF9100', blue: '#58A6FF',
  },
  purple: {
    name: 'Purple Night',
    bg: '#12002B', card: 'rgba(255,255,255,0.05)', surface: '#1E0B3A',
    accent: '#BB86FC', text: '#FFFFFF', subtext: '#CDB4FF', border: '#2A1452',
    progressBg: '#2A1452', danger: '#FF5252', warning: '#FFD600',
    inputBg: '#1E0B3A', tabBg: '#0D001F',
    purple: '#BB86FC', orange: '#FF9100', blue: '#58A6FF',
  },
  forest: {
    name: 'Forest',
    bg: '#0B1F14', card: 'rgba(255,255,255,0.05)', surface: '#123524',
    accent: '#2ECC71', text: '#FFFFFF', subtext: '#A3F7BF', border: '#1B4D3E',
    progressBg: '#123524', danger: '#FF5252', warning: '#FFD600',
    inputBg: '#123524', tabBg: '#07140D',
    purple: '#BB86FC', orange: '#FF9100', blue: '#58A6FF',
  },
  light: {
    name: 'Minimal Light',
    bg: '#F7F7F7', card: '#FFFFFF', surface: '#FFFFFF',
    accent: '#111827', text: '#111827', subtext: '#6B7280', border: '#E5E7EB',
    progressBg: '#E5E7EB', danger: '#FF4D4D', warning: '#FFD600',
    inputBg: '#FFFFFF', tabBg: '#FFFFFF',
    purple: '#7C3AED', orange: '#F97316', blue: '#3B82F6',
  },
};

// ========== REUSABLE GLASS CARD ==========
const GlassCard = ({ children, style, onPress }) => {
  const Component = onPress ? TouchableOpacity : View;
  return (
    <Component onPress={onPress} activeOpacity={0.7} style={[{
      backgroundColor: 'rgba(255,255,255,0.05)',
      borderRadius: 20,
      padding: 16,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.08)',
      shadowColor: '#000',
      shadowOpacity: 0.3,
      shadowRadius: 20,
      elevation: 10,
    }, style]}>
      {children}
    </Component>
  );
};

// ========== CONSTANTS ==========
const QUICK_PICKS = [
  { id:'study', label:'📚 পড়াশোনা', emoji:'📚', taskName:'Study 2 hours' },
  { id:'gym', label:'💪 জিম', emoji:'💪', taskName:'Gym workout' },
  { id:'quran', label:'📖 কোরআন', emoji:'📖', taskName:'Quran recitation' },
  { id:'work', label:'💼 অফিস', emoji:'💼', taskName:'Office work' },
  { id:'meditate', label:'🧘 মেডিটেশন', emoji:'🧘', taskName:'Meditation' },
  { id:'read', label:'📖 বই পড়া', emoji:'📖', taskName:'Read 20 pages' },
];
const SMART_TIMES = {
  study: '08:00 AM',
  gym: '06:00 PM',
  quran: '05:00 AM',
  work: '09:00 AM',
  meditate: '07:00 AM',
  read: '09:00 PM',
};
const EMOJI_LIST = ['📚','💪','💼','📖','🧘','🎯','💻','🎨','🎵','🏃','🍳','✍️','🧠','💰','🌱','❤️'];
const REPEAT_OPTIONS = ['Daily','Weekly','Once'];
const FOCUS_PRESETS = [5, 10, 25, 45, 60];
const DAYS_SHORT = ['S','M','T','W','T','F','S'];
const DAYS_FULL = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const QUICK_TIMES = ['08:00 AM', '12:00 PM', '06:00 PM', '10:00 PM'];

// ========== HELPERS ==========
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  if (hour < 21) return "Good Evening";
  return "Good Night";
};
const MOTIVATIONAL_QUOTES = [
  "Discipline is the bridge between goals and accomplishment.",
  "Small progress is still progress.",
  "Your future depends on what you do today.",
  "Focus on being productive, not busy.",
];
const formatClock = (t) => `${Math.floor(t/60)}:${(t%60).toString().padStart(2,'0')}`;
const formatFullTime = (t) => { if (!t) return '0h 0m'; return `${Math.floor(t/3600)}h ${Math.floor((t%3600)/60)}m`; };
const getCurrentTime = () => {
  const now = new Date();
  const h = now.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${String(hour12).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')} ${ampm}`;
};
const getTodayKey = () => new Date().toISOString().split('T')[0];
const getFormattedToday = () => {
  const now = new Date();
  const dayName = DAYS_FULL[now.getDay()];
  const date = now.getDate();
  const month = MONTH_NAMES[now.getMonth()];
  const year = now.getFullYear();
  return `${dayName}, ${date} ${month} ${year}`;
};
const isLocalImage = (uri) => uri && (uri.startsWith('file://') || uri.startsWith('content://'));

// ========== VIBRATION & HAPTIC ==========
function playCompletionAlert() {
  Vibration.vibrate([0, 300, 100, 300, 100, 500]);
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
}

// ========== NOTIFICATION HELPERS ==========
async function requestNotificationPermissions() {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permission needed', 'Allow notifications to get smart reminders.');
    return false;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('focus-completion', {
      name: 'Focus Completion',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      sound: 'default',
    });
  }

  return true;
}

async function scheduleDailyReminder(hour = 9, minute = 0) {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Habit AI",
      body: "Your smart reminder – let's build consistency! 🚀",
      sound: true,
      channelId: Platform.OS === 'android' ? 'focus-completion' : undefined,
    },
    trigger: { hour, minute, repeats: true },
  });
}

async function cancelAllNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// ========== AI BRAIN ==========
function getLast7DaysProgress(progressData) {
  const days = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    days.push(progressData?.[key] || { tasks: 0, completed: 0, xp: 0 });
  }
  return days;
}

function useBrainSuggestion(dailyProgress) {
  const last7 = getLast7DaysProgress(dailyProgress);
  const totalDays = last7.length;
  const completedDays = last7.filter(d => d.completed > 0).length;
  const consistency = totalDays > 0 ? completedDays / totalDays : 0;
  const hour = new Date().getHours();

  if (consistency > 0.7) {
    return { message: "🔥 You're on fire! Try a new challenge today.", type: 'success', action: 'PUSH_CHALLENGE' };
  } else if (consistency < 0.3) {
    return { message: "🌱 Start small – just 5 minutes of any habit.", type: 'gentle', action: 'SUGGEST_EASY' };
  } else if (hour >= 7 && hour <= 9) {
    return { message: "☀️ Morning energy is best! Tackle an important task now.", type: 'optimal', action: 'PUSH_OPTIMAL' };
  } else {
    return { message: "⏳ Steady progress – keep going!", type: 'neutral', action: 'WAIT' };
  }
}

// ========== STORE ==========
const initialState = {
  tasks: [],
  goals: [
    { id:'1', name:'Complete 30 tasks', target:30, current:12, deadline:'30 Days', xpReward:300, completed:false, emoji:'🎯' },
    { id:'2', name:'7-day streak', target:7, current:4, deadline:'7 Days', xpReward:70, completed:false, emoji:'🔥' },
  ],
  badges: [],
  focusSessions: 0,
  totalFocusTime: 0,
  recentSessions: [],
  weeklyStats: { Sun:0, Mon:3, Tue:5, Wed:2, Thu:4, Fri:1, Sat:0 },
  dailyProgress: {},
  user: {
    name: '',
    avatar: '👤',
    level: 1,
    xp: 0,
    maxXp: 100,
    streak: 0,
    theme: 'dark',
    focusDuration: 25,
    notifications: true,
    soundEnabled: true,
    isWelcomed: false,
  },
};

let state = { ...initialState };
const listeners = new Set();
function notify() { listeners.forEach(fn => fn(state)); }
function setState(updater) {
  const prev = state;
  const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
  if (next !== prev) {
    state = next;
    notify();
    scheduleSave();
  }
}
let saveTimer;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { await AsyncStorage.setItem('APP_STATE', JSON.stringify(state)); } catch (e) { console.warn(e); }
  }, 500);
}

const updateDailyProgress = (xpGain = 10, taskDone = true) => {
  setState(s => {
    const key = getTodayKey();
    const prev = s.dailyProgress?.[key] || { tasks: 0, completed: 0, xp: 0 };
    return {
      ...s,
      dailyProgress: {
        ...s.dailyProgress,
        [key]: {
          tasks: prev.tasks + 1,
          completed: prev.completed + (taskDone ? 1 : 0),
          xp: prev.xp + xpGain,
        },
      },
    };
  });
};

const store = {
  getState: () => state,
  subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
  initialize: async () => {
    try {
      const stored = await AsyncStorage.getItem('APP_STATE');
      if (stored) {
        const parsed = JSON.parse(stored);
        setState(prev => ({
          ...prev,
          ...parsed,
          user: { ...prev.user, ...(parsed.user || {}) },
        }));
      }
    } catch (e) { console.warn('Load failed', e); }
  },
  addTask: (name, category='', time='', duration='', repeat='Once') => {
    const cleanDuration = duration.replace(/[^0-9]/g, '');
    setState(s => ({
      ...s,
      tasks: [{
        id: Date.now().toString() + Math.random().toString(36).slice(2,5),
        name,
        category,
        time,
        duration: cleanDuration,
        repeat,
        done: false,
        createdAt: Date.now(),
      }, ...s.tasks]
    }));
  },
  toggleTask: (id) => {
    let didComplete = false;
    setState(s => {
      const task = s.tasks.find(t => t.id === id);
      if (!task) return s;
      didComplete = !task.done;
      const tasks = s.tasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
      let user = { ...s.user };
      let weeklyStats = { ...s.weeklyStats };
      if (didComplete) {
        user.xp += 10;
        if (user.xp >= user.maxXp) { user.xp -= user.maxXp; user.level++; user.maxXp = user.level * 100; }
        const dayName = DAYS_FULL[new Date().getDay()];
        weeklyStats[dayName] = (weeklyStats[dayName] || 0) + 1;
      }
      return { ...s, tasks, user, weeklyStats };
    });
    if (didComplete) {
      updateDailyProgress(10, true);
      playCompletionAlert();
    }
    return didComplete;
  },
  addGoal: (name, targetDays, emoji) => {
    setState(s => ({
      ...s,
      goals: [...s.goals, {
        id: Date.now().toString() + Math.random().toString(36).slice(2,5),
        name,
        target: parseInt(targetDays) || 30,
        current: 0,
        deadline: `${targetDays} Days`,
        xpReward: (parseInt(targetDays) || 30) * 10,
        completed: false,
        emoji: emoji || '🎯'
      }]
    }));
  },
  addFocusSession: (duration, name) => {
    setState(s => {
      let user = { ...s.user };
      user.xp += 25;
      if (user.xp >= user.maxXp) { user.xp -= user.maxXp; user.level++; user.maxXp = user.level * 100; }
      const focusSessions = (s.focusSessions || 0) + 1;
      const totalFocusTime = (s.totalFocusTime || 0) + duration;
      const recentSessions = [{ id: Date.now().toString() + Math.random().toString(36).slice(2,5), name: name?.trim() || 'Focus Session', duration, total: duration, date: new Date().toISOString().split('T')[0], status: 'completed' }, ...(s.recentSessions || [])].slice(0, 10);
      return { ...s, user, focusSessions, totalFocusTime, recentSessions };
    });
    updateDailyProgress(25, false);
  },
  addPartialSession: (duration, name) => {
    setState(s => ({
      ...s,
      recentSessions: [{ id: Date.now().toString() + Math.random().toString(36).slice(2,5), name: name?.trim() || 'Focus Session', duration, total: duration, date: new Date().toISOString().split('T')[0], status: 'stopped' }, ...(s.recentSessions || [])].slice(0, 10)
    }));
  },
  updateGoalProgress: (id) => {
    setState(s => ({
      ...s,
      goals: s.goals.map(g => {
        if (g.id !== id || g.completed) return g;
        const curr = Math.min(g.current + 1, g.target);
        const done = curr >= g.target;
        let user = { ...s.user };
        if (done) {
          user.xp += g.xpReward;
          if (user.xp >= user.maxXp) { user.xp -= user.maxXp; user.level++; user.maxXp = user.level * 100; }
        }
        return { ...g, current: curr, completed: done };
      })
    }));
  },
  updateSetting: (key, value) => { setState(s => ({ ...s, user: { ...s.user, [key]: value } })); },
  completeWelcome: (name, avatar) => { setState(s => ({ ...s, user: { ...s.user, name, avatar, isWelcomed: true } })); },
  resetAll: () => { setState({ ...initialState, user: { ...initialState.user, name: state.user.name, avatar: state.user.avatar, isWelcomed: true } }); },
};

function useStore(selector) {
  const [val, setVal] = useState(() => selector(store.getState()));
  const selectorRef = useRef(selector);
  selectorRef.current = selector;
  useEffect(() => {
    const unsub = store.subscribe(s => setVal(selectorRef.current(s)));
    return unsub;
  }, []);
  return val;
}

// ========== GLOBAL FOCUS TIMER (FINAL CLEAN) ==========
const focusTimer = {
  remaining: 0,
  total: 0,
  running: false,
  sessionName: '',
  intervalId: null,
  completed: false,
  completedSessionName: '',
  listeners: new Set(),
};

function notifyTimer() {
  const { remaining, total, running, completed, completedSessionName } = focusTimer;
  focusTimer.listeners.forEach(fn => fn({ remaining, total, running, completed, completedSessionName }));
}

async function cancelTimerNotification() {
  try {
    await Notifications.cancelScheduledNotificationAsync('focus-timer-complete');
  } catch (e) {}
}

// scheduleTimerNotification-এ কোনো cancel নেই; single source of truth
async function scheduleTimerNotification(seconds) {
  if (!seconds || seconds <= 0) return;
  await Notifications.scheduleNotificationAsync({
    identifier: 'focus-timer-complete',
    content: {
      title: 'Focus Complete! 🎉',
      body: `Your ${formatClock(seconds)} session is done. Great job!`,
      sound: true,
      channelId: Platform.OS === 'android' ? 'focus-completion' : undefined,
    },
    trigger: { seconds },
  });
}

function clearTimerInterval() {
  if (focusTimer.intervalId) {
    clearInterval(focusTimer.intervalId);
    focusTimer.intervalId = null;
  }
}

async function startGlobalTimer(sessionName, totalSeconds) {
  clearTimerInterval();

  // একবারই cancel — single source of truth
  await cancelTimerNotification();

  if (!totalSeconds || totalSeconds <= 0) return;

  await scheduleTimerNotification(totalSeconds);

  focusTimer.remaining = totalSeconds;
  focusTimer.total = totalSeconds;
  focusTimer.running = true;
  focusTimer.sessionName = sessionName;
  focusTimer.completed = false;
  focusTimer.completedSessionName = '';
  notifyTimer();

  focusTimer.intervalId = setInterval(() => {
    if (focusTimer.remaining <= 0) {
      clearTimerInterval();
      focusTimer.running = false;
      focusTimer.remaining = 0;
      focusTimer.completed = true;
      focusTimer.completedSessionName = focusTimer.sessionName;
      store.addFocusSession(focusTimer.total, focusTimer.sessionName);
      playCompletionAlert();
      notifyTimer();
      return;
    }
    focusTimer.remaining -= 1;
    notifyTimer();
  }, 1000);
}

function pauseGlobalTimer(sessionName) {
  if (!focusTimer.running) return;
  clearTimerInterval();
  focusTimer.running = false;
  const elapsed = focusTimer.total - focusTimer.remaining;
  if (elapsed > 0) {
    store.addPartialSession(elapsed, sessionName || focusTimer.sessionName);
  }
  cancelTimerNotification();
  notifyTimer();
}

async function resumeGlobalTimer(sessionName) {
  if (!focusTimer.sessionName || focusTimer.remaining <= 0) return;
  clearTimerInterval();
  focusTimer.running = true;
  await scheduleTimerNotification(focusTimer.remaining);
  focusTimer.intervalId = setInterval(() => {
    if (focusTimer.remaining <= 0) {
      clearTimerInterval();
      focusTimer.running = false;
      focusTimer.remaining = 0;
      focusTimer.completed = true;
      focusTimer.completedSessionName = focusTimer.sessionName;
      store.addFocusSession(focusTimer.total, focusTimer.sessionName);
      playCompletionAlert();
      notifyTimer();
      return;
    }
    focusTimer.remaining -= 1;
    notifyTimer();
  }, 1000);
  notifyTimer();
}

function resetGlobalTimer(totalSeconds) {
  clearTimerInterval();
  focusTimer.running = false;
  focusTimer.remaining = totalSeconds;
  focusTimer.total = totalSeconds;
  focusTimer.completed = false;
  focusTimer.completedSessionName = '';
  cancelTimerNotification();
  notifyTimer();
}

function useGlobalFocusTimer() {
  const [data, setData] = useState(() => ({
    remaining: focusTimer.remaining,
    total: focusTimer.total,
    running: focusTimer.running,
    completed: focusTimer.completed,
    completedSessionName: focusTimer.completedSessionName,
  }));

  useEffect(() => {
    const handler = (newData) => setData({ ...newData });
    focusTimer.listeners.add(handler);
    return () => { focusTimer.listeners.delete(handler); };
  }, []);

  const start = useCallback((name, seconds) => startGlobalTimer(name, seconds), []);
  const pause = useCallback((name) => pauseGlobalTimer(name), []);
  const resume = useCallback((name) => resumeGlobalTimer(name), []);
  const reset = useCallback((seconds) => resetGlobalTimer(seconds), []);
  const clearCompletion = useCallback(() => {
    focusTimer.completed = false;
    focusTimer.completedSessionName = '';
    cancelTimerNotification();
    notifyTimer();
  }, []);

  return { ...data, start, pause, resume, reset, clearCompletion };
}

// ========== WELCOME SCREEN ==========
function WelcomeScreen({ onComplete }) {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('👤');
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }).start(); }, []);
  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!r.canceled) setAvatar(r.assets[0].uri);
  };
  const handleStart = () => {
    store.completeWelcome(name.trim() || 'User', avatar);
    onComplete();
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0B0F1A', justifyContent: 'center', padding: 24 }}>
      <Animated.View style={{ opacity: fade, alignItems: 'center' }}>
        <Text style={{ fontSize: 48, marginBottom: 20 }}>🚀</Text>
        <Text style={{ color: '#fff', fontSize: 26, fontWeight: '900', textAlign: 'center' }}>Welcome to Koynok</Text>
        <Text style={{ color: '#9CA3AF', fontSize: 15, textAlign: 'center', marginVertical: 20 }}>Let's set up your profile!</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginBottom: 16 }}>
          {EMOJI_AVATARS.map(a => (
            <TouchableOpacity key={a} onPress={() => setAvatar(a)} style={{
              width: 50, height: 50, borderRadius: 14,
              backgroundColor: avatar === a ? 'rgba(0,245,160,0.2)' : 'rgba(255,255,255,0.05)',
              borderWidth: 2, borderColor: avatar === a ? '#00F5A0' : 'rgba(255,255,255,0.08)',
              alignItems: 'center', justifyContent: 'center'
            }}>
              <Text style={{ fontSize: 26 }}>{a}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity onPress={pick}><Text style={{ color: '#00F5A0', marginBottom: 20 }}>📷 Pick from gallery</Text></TouchableOpacity>
        <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor="#555"
          style={{ width: '100%', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 14, color: '#fff', fontSize: 17, marginBottom: 24 }}
          autoFocus />
        <TouchableOpacity onPress={handleStart}
          style={{ width: '100%', backgroundColor: '#00F5A0', paddingVertical: 18, borderRadius: 18, alignItems: 'center' }}>
          <Text style={{ color: '#000', fontWeight: '800', fontSize: 18 }}>✨ Get Started</Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

// ========== CIRCULAR TIMER ==========
const CircularTimer = React.memo(({ percent, remaining, theme }) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(animatedValue, { toValue: percent, duration: 300, useNativeDriver: false }).start(); }, [percent]);
  const rotate = animatedValue.interpolate({ inputRange: [0, 100], outputRange: ['0deg', '360deg'] });
  return (
    <View style={{ width: 260, height: 260, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
      <View style={{ position: 'absolute', width: 230, height: 230, borderRadius: 115, borderWidth: 10, borderColor: theme.border }} />
      <Animated.View style={{ position: 'absolute', width: 230, height: 230, borderRadius: 115, borderWidth: 10, borderColor: 'transparent', borderTopColor: percent > 0 ? theme.accent : 'transparent', borderRightColor: percent > 25 ? theme.accent : 'transparent', borderBottomColor: percent > 50 ? theme.accent : 'transparent', borderLeftColor: percent > 75 ? theme.accent : 'transparent', transform: [{ rotate }] }} />
      <View style={{ alignItems: 'center' }}>
        <Text style={{ color: theme.text, fontSize: 48, fontWeight: '900' }}>{formatClock(remaining)}</Text>
        <Text style={{ color: theme.subtext, fontSize: 14, marginTop: 4 }}>{percent >= 100 ? '✅ Complete!' : 'Focusing...'}</Text>
      </View>
    </View>
  );
});

// ========== FOCUS SCREEN ==========
function FocusScreen({ theme }) {
  const user = useStore(s => s.user);
  const recentSessions = useStore(s => s.recentSessions) || [];
  const timer = useGlobalFocusTimer();

  const defaultDuration = user?.focusDuration || 25;
  const [customSeconds, setCustomSeconds] = useState(null);
  const totalSeconds = customSeconds !== null ? customSeconds : defaultDuration * 60;

  const [taskName, setTaskName] = useState('');
  const [minutes, setMinutes] = useState(String(defaultDuration));
  const [seconds, setSeconds] = useState('0');

  useEffect(() => {
    if (customSeconds === null) {
      setMinutes(String(defaultDuration));
      setSeconds('0');
    }
  }, [defaultDuration, customSeconds]);

  const applyPreset = (m) => {
    store.updateSetting('focusDuration', m);
    setCustomSeconds(null);
    setMinutes(String(m));
    setSeconds('0');
  };
  const applyCustomTime = () => {
    const mins = parseInt(minutes) || 0;
    const secs = parseInt(seconds) || 0;
    const total = Math.max(1, mins * 60 + secs);
    setCustomSeconds(total);
    timer.reset(total);
  };

  const percent = timer.total > 0 ? ((timer.total - timer.remaining) / timer.total) * 100 : 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, alignItems: 'center' }}>
        <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800', marginBottom: 20 }}>🎯 FOCUS MODE</Text>
        <View style={{
          backgroundColor: 'rgba(0,245,160,0.08)',
          borderRadius: 30, padding: 30, alignItems: 'center', width: '100%',
          shadowColor: theme.accent, shadowOpacity: 0.7, shadowRadius: 30, elevation: 20, marginBottom: 30
        }}>
          <CircularTimer percent={percent} remaining={timer.remaining} theme={theme} />
          <TextInput value={taskName} onChangeText={setTaskName} placeholder="What are you focusing on?" placeholderTextColor={theme.subtext}
            style={{ backgroundColor: theme.inputBg, borderRadius: 16, padding: 14, color: theme.text, fontSize: 16, width: '100%', marginBottom: 20, borderWidth: 1, borderColor: theme.border }} />
          <View style={{ flexDirection: 'row', gap: 14, marginBottom: 24 }}>
            {!timer.running ? (
              timer.remaining === totalSeconds ? (
                <TouchableOpacity onPress={() => timer.start(taskName, totalSeconds)}
                  style={{ backgroundColor: timer.remaining === 0 ? theme.border : theme.accent, paddingHorizontal: 36, paddingVertical: 14, borderRadius: 30, opacity: timer.remaining === 0 ? 0.5 : 1 }}>
                  <Text style={{ color: '#000', fontWeight: '800', fontSize: 16 }}>▶ START</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity onPress={() => timer.resume(taskName)}
                  style={{ backgroundColor: theme.accent, paddingHorizontal: 36, paddingVertical: 14, borderRadius: 30, opacity: timer.remaining === 0 ? 0.5 : 1 }}>
                  <Text style={{ color: '#000', fontWeight: '800', fontSize: 16 }}>▶ RESUME</Text>
                </TouchableOpacity>
              )
            ) : (
              <TouchableOpacity onPress={() => timer.pause(taskName)} style={{ backgroundColor: theme.warning, paddingHorizontal: 36, paddingVertical: 14, borderRadius: 30 }}>
                <Text style={{ color: '#000', fontWeight: '800', fontSize: 16 }}>⏸ PAUSE</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => timer.reset(totalSeconds)} style={{ backgroundColor: theme.surface, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 30, borderWidth: 1.5, borderColor: theme.border }}>
              <Text style={{ color: theme.text, fontWeight: '600' }}>↺</Text>
            </TouchableOpacity>
          </View>
        </View>
        <GlassCard style={{ width: '100%', marginBottom: 20 }}>
          <Text style={{ color: theme.subtext, fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 12 }}>SESSION SETTINGS</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ color: theme.subtext, fontSize: 11 }}>MINUTES</Text><TextInput value={minutes} onChangeText={setMinutes} keyboardType="numeric" style={{ backgroundColor: theme.inputBg, borderWidth: 1, borderColor: theme.border, borderRadius: 14, padding: 14, color: theme.text, fontSize: 20, textAlign: 'center', fontWeight: '700' }} /></View>
            <View style={{ flex: 1 }}><Text style={{ color: theme.subtext, fontSize: 11 }}>SECONDS</Text><TextInput value={seconds} onChangeText={setSeconds} keyboardType="numeric" style={{ backgroundColor: theme.inputBg, borderWidth: 1, borderColor: theme.border, borderRadius: 14, padding: 14, color: theme.text, fontSize: 20, textAlign: 'center', fontWeight: '700' }} /></View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {FOCUS_PRESETS.map(p => (
              <TouchableOpacity key={p} onPress={() => applyPreset(p)} style={{ backgroundColor: defaultDuration === p && customSeconds === null ? theme.accent + '22' : theme.surface, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, borderWidth: 1.5, borderColor: defaultDuration === p && customSeconds === null ? theme.accent : theme.border }}>
                <Text style={{ color: defaultDuration === p && customSeconds === null ? theme.accent : theme.subtext, fontWeight: '700', fontSize: 13 }}>{p} min</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity onPress={applyCustomTime} style={{ backgroundColor: theme.accent, padding: 12, borderRadius: 14, alignItems: 'center' }}><Text style={{ color: '#000', fontWeight: '700' }}>Apply Time</Text></TouchableOpacity>
        </GlassCard>
        <GlassCard style={{ width: '100%' }}>
          <Text style={{ color: theme.subtext, fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 12 }}>RECENT SESSIONS</Text>
          {recentSessions?.length === 0 || !recentSessions ? <Text style={{ color: theme.subtext, textAlign: 'center', padding: 20 }}>No sessions yet.</Text> :
            recentSessions.slice(0, 5).map(s => (
              <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border }}>
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: s.status === 'completed' ? theme.accent + '33' : theme.danger + '33', alignItems: 'center', justifyContent: 'center' }}><Text>{s.status === 'completed' ? '✅' : '⏹'}</Text></View>
                <View style={{ flex: 1 }}><Text style={{ color: theme.text, fontWeight: '600' }}>{s.name}</Text><Text style={{ color: theme.subtext, fontSize: 12 }}>{formatClock(s.duration)}/{formatClock(s.total)} • {s.date}</Text></View>
                <Text style={{ color: s.status === 'completed' ? theme.accent : theme.danger, fontWeight: '700', fontSize: 12 }}>{s.status?.toUpperCase()}</Text>
              </View>
            ))
          }
        </GlassCard>
      </ScrollView>

      <Modal visible={timer.completed} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <GlassCard style={{ width: '100%', alignItems: 'center' }}>
            <Text style={{ fontSize: 48 }}>🎉</Text>
            <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800', marginTop: 10 }}>
              Focus Complete!
            </Text>
            <Text style={{ color: theme.subtext, marginVertical: 8 }}>
              {timer.completedSessionName || 'Your session'} • {formatClock(timer.total)}
            </Text>
            <SuggestionInModal theme={theme} />
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
              <TouchableOpacity
                onPress={() => timer.clearCompletion()}
                style={{ backgroundColor: theme.surface, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 }}>
                <Text style={{ color: theme.text, fontWeight: '600' }}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  timer.clearCompletion();
                  timer.reset(timer.total);
                }}
                style={{ backgroundColor: theme.accent, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 }}>
                <Text style={{ color: '#000', fontWeight: '700' }}>Start Again</Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function SuggestionInModal({ theme }) {
  const dailyProgress = useStore(s => s.dailyProgress) || {};
  const suggestion = useBrainSuggestion(dailyProgress);
  return (
    <View style={{ backgroundColor: theme.accent + '15', padding: 10, borderRadius: 12, marginTop: 10 }}>
      <Text style={{ color: theme.accent, fontWeight: '600' }}>🧠 AI Suggestion</Text>
      <Text style={{ color: theme.text, marginTop: 4 }}>{suggestion.message}</Text>
    </View>
  );
}

// ========== TASK MODAL ==========
function TaskModal({ visible, onClose, theme }) {
  const [taskName, setTaskName] = useState('');
  const [emoji, setEmoji] = useState('📝');
  const [showEmoji, setShowEmoji] = useState(false);
  const [time, setTime] = useState('');
  const [duration, setDuration] = useState('');
  const [repeat, setRepeat] = useState('Once');
  const [showTimePicker, setShowTimePicker] = useState(false);
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const [pickerHour, setPickerHour] = useState('08');
  const [pickerMinute, setPickerMinute] = useState('00');
  const [pickerAmPm, setPickerAmPm] = useState('AM');
  const hours = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, { toValue: 0, tension: 55, friction: 12, useNativeDriver: true }).start();
      const now = new Date(); const h = now.getHours(); const ampm = h >= 12 ? 'PM' : 'AM'; const hour12 = h % 12 || 12;
      setPickerHour(String(hour12).padStart(2, '0')); setPickerMinute(String(now.getMinutes()).padStart(2, '0')); setPickerAmPm(ampm);
      setTime(`${String(hour12).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ${ampm}`);
    } else { Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }).start(); }
  }, [visible]);

  const applyPickerTime = () => { setTime(`${pickerHour}:${pickerMinute} ${pickerAmPm}`); setShowTimePicker(false); };
  const handleQuickPick = (pick) => {
    setEmoji(pick.emoji);
    setTaskName(pick.taskName);
    setTime(SMART_TIMES[pick.id] || getCurrentTime());
  };
  const handleSave = () => {
    const finalName = taskName.trim();
    if (finalName) { store.addTask(finalName, emoji, time || getCurrentTime(), duration, repeat); setTaskName(''); setEmoji('📝'); setTime(''); setDuration(''); setRepeat('Once'); onClose(); }
  };

  return (
    <Modal visible={visible} transparent animationType="none">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' }} onPress={onClose}>
          <Animated.View style={{ transform: [{ translateY: slideAnim }] }}>
            <Pressable onPress={e => e.stopPropagation()}>
              <ScrollView style={{ backgroundColor: theme.bg, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20, maxHeight: SCREEN_HEIGHT * 0.85 }}>
                <Text style={{ color: theme.text, fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: 20 }}>✨ New Task</Text>
                <Text style={{ color: theme.subtext, fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 8 }}>📝 TASK NAME</Text>
                <TextInput value={taskName} onChangeText={setTaskName} placeholder="What do you want to do?" placeholderTextColor={theme.subtext}
                  style={{ backgroundColor: theme.inputBg, borderWidth: 1.5, borderColor: theme.accent + '44', borderRadius: 16, padding: 14, color: theme.text, fontSize: 16, marginBottom: 18 }} />
                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 18 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.subtext, fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 6 }}>⏰ TIME</Text>
                    <TouchableOpacity onPress={() => setShowTimePicker(!showTimePicker)} style={{ backgroundColor: theme.inputBg, borderWidth: 1, borderColor: showTimePicker ? theme.accent : theme.border, borderRadius: 14, padding: 14, justifyContent: 'center' }}>
                      <Text style={{ color: time ? theme.text : theme.subtext, fontSize: 15 }}>{time || 'Select Time'}</Text>
                    </TouchableOpacity>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      {QUICK_TIMES.map(qt => (
                        <TouchableOpacity key={qt} onPress={() => { setTime(qt); setShowTimePicker(false); }}
                          style={{ backgroundColor: time === qt ? theme.accent + '22' : theme.surface, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1, borderColor: time === qt ? theme.accent : theme.border }}>
                          <Text style={{ color: time === qt ? theme.accent : theme.subtext, fontSize: 11, fontWeight: '600' }}>{qt}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    {showTimePicker && (
                      <View style={{ backgroundColor: theme.surface, borderRadius: 16, padding: 16, marginTop: 10, borderWidth: 1, borderColor: theme.border }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
                          <View style={{ alignItems: 'center' }}><Text style={{ color: theme.subtext, fontSize: 10, marginBottom: 4 }}>HOUR</Text>
                            <ScrollView style={{ height: 120, width: 60 }} showsVerticalScrollIndicator={false}>
                              {hours.map(h => (<TouchableOpacity key={h} onPress={() => setPickerHour(h)} style={{ paddingVertical: 8, alignItems: 'center', borderRadius: 8, backgroundColor: pickerHour === h ? theme.accent + '33' : 'transparent' }}><Text style={{ color: pickerHour === h ? theme.accent : theme.text, fontWeight: pickerHour === h ? '800' : '500', fontSize: 18 }}>{h}</Text></TouchableOpacity>))}
                            </ScrollView>
                          </View>
                          <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800' }}>:</Text>
                          <View style={{ alignItems: 'center' }}><Text style={{ color: theme.subtext, fontSize: 10, marginBottom: 4 }}>MIN</Text>
                            <ScrollView style={{ height: 120, width: 60 }} showsVerticalScrollIndicator={false}>
                              {minutes.map(m => (<TouchableOpacity key={m} onPress={() => setPickerMinute(m)} style={{ paddingVertical: 8, alignItems: 'center', borderRadius: 8, backgroundColor: pickerMinute === m ? theme.accent + '33' : 'transparent' }}><Text style={{ color: pickerMinute === m ? theme.accent : theme.text, fontWeight: pickerMinute === m ? '800' : '500', fontSize: 18 }}>{m}</Text></TouchableOpacity>))}
                            </ScrollView>
                          </View>
                          <View style={{ alignItems: 'center', marginLeft: 8 }}><Text style={{ color: theme.subtext, fontSize: 10, marginBottom: 4 }}>AM/PM</Text>
                            {['AM', 'PM'].map(ap => (<TouchableOpacity key={ap} onPress={() => setPickerAmPm(ap)} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, backgroundColor: pickerAmPm === ap ? theme.accent + '33' : 'transparent', marginBottom: 4 }}><Text style={{ color: pickerAmPm === ap ? theme.accent : theme.text, fontWeight: pickerAmPm === ap ? '800' : '500', fontSize: 16 }}>{ap}</Text></TouchableOpacity>))}
                          </View>
                        </View>
                        <TouchableOpacity onPress={applyPickerTime} style={{ backgroundColor: theme.accent, padding: 12, borderRadius: 12, alignItems: 'center', marginTop: 12 }}><Text style={{ color: '#000', fontWeight: '700' }}>Set Time</Text></TouchableOpacity>
                      </View>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.subtext, fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 6 }}>⏱ DURATION</Text>
                    <TextInput value={duration} onChangeText={setDuration} placeholder="30 min" placeholderTextColor={theme.subtext} keyboardType="numeric" style={{ backgroundColor: theme.inputBg, borderWidth: 1, borderColor: theme.border, borderRadius: 14, padding: 14, color: theme.text }} />
                  </View>
                </View>
                <Text style={{ color: theme.subtext, fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 8 }}>🎯 CATEGORY</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                  <TouchableOpacity onPress={() => setShowEmoji(!showEmoji)} style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: theme.accent + '22', borderWidth: 2, borderColor: theme.accent + '55', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 26 }}>{emoji}</Text></TouchableOpacity>
                  <View style={{ flex: 1, backgroundColor: theme.inputBg, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: theme.border }}><Text style={{ color: theme.subtext }}>{emoji} Category</Text></View>
                </View>
                {showEmoji && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18, backgroundColor: theme.surface, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: theme.border }}>
                    {EMOJI_LIST.map(e => (<TouchableOpacity key={e} onPress={() => { setEmoji(e); setShowEmoji(false); }} style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: emoji === e ? theme.accent + '44' : theme.inputBg, borderWidth: 2, borderColor: emoji === e ? theme.accent : theme.border, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 22 }}>{e}</Text></TouchableOpacity>))}
                  </View>
                )}
                <Text style={{ color: theme.subtext, fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 8 }}>⚡ QUICK PICKS</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
                  {QUICK_PICKS.map(p => (<TouchableOpacity key={p.id} onPress={() => handleQuickPick(p)} style={{ backgroundColor: theme.surface, borderWidth: 1.5, borderColor: theme.border, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18 }}><Text style={{ color: theme.text, fontSize: 13, fontWeight: '600' }}>{p.label}</Text></TouchableOpacity>))}
                </View>
                <Text style={{ color: theme.subtext, fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 8 }}>🔁 REPEAT</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 24 }}>
                  {REPEAT_OPTIONS.map(opt => (<TouchableOpacity key={opt} onPress={() => setRepeat(opt)} style={{ flex: 1, paddingVertical: 10, borderRadius: 18, borderWidth: 2, borderColor: repeat === opt ? theme.accent : theme.border, backgroundColor: repeat === opt ? theme.accent + '22' : theme.surface, alignItems: 'center' }}><Text style={{ color: repeat === opt ? theme.accent : theme.subtext, fontWeight: '700', fontSize: 13 }}>{opt}</Text></TouchableOpacity>))}
                </View>
                <TouchableOpacity onPress={handleSave} disabled={!taskName.trim()} style={{ backgroundColor: taskName.trim() ? theme.accent : theme.border, paddingVertical: 16, borderRadius: 18, alignItems: 'center', opacity: taskName.trim() ? 1 : 0.4 }}><Text style={{ color: '#000', fontSize: 16, fontWeight: '800' }}>✅ Save Task</Text></TouchableOpacity>
              </ScrollView>
            </Pressable>
          </Animated.View>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ========== MONTH CALENDAR ==========
const MonthCalendar = ({ theme, data }) => {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return (
    <View style={{ backgroundColor: theme.surface, borderRadius: 20, padding: 16, marginTop: 15 }}>
      <Text style={{ color: theme.text, fontSize: 18, fontWeight: '700', marginBottom: 12, textAlign: 'center' }}>
        📅 {MONTH_NAMES[month]} {year}
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 }}>
        {DAYS_SHORT.map((day, i) => (
          <Text key={i} style={{ color: theme.subtext, fontWeight: '600', fontSize: 12, width: 30, textAlign: 'center' }}>{day}</Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around' }}>
        {cells.map((day, idx) => {
          const isToday = day && day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
          const key = day ? `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}` : '';
          const completed = data?.[key]?.completed || 0;
          return (
            <View key={idx} style={{
              width: 30, height: 36, alignItems: 'center', justifyContent: 'center',
              marginVertical: 3,
              backgroundColor: isToday ? theme.accent + '22' : 'transparent',
              borderRadius: 8,
            }}>
              {day ? (
                <>
                  <Text style={{ color: isToday ? theme.accent : theme.text, fontWeight: isToday ? '800' : '500', fontSize: 13 }}>
                    {day}
                  </Text>
                  {completed > 0 && (
                    <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: theme.accent, marginTop: 2 }} />
                  )}
                </>
              ) : <View />}
            </View>
          );
        })}
      </View>
    </View>
  );
};

// ========== TASK ITEM ==========
const TaskItem = React.memo(({ item, theme, onComplete, readOnly = false }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const handleToggle = useCallback(() => {
    if (readOnly) return;
    const completed = store.toggleTask(item.id);
    Animated.spring(scaleAnim, { toValue: 1.1, useNativeDriver: true }).start(() => scaleAnim.setValue(1));
    if (completed && onComplete) {
      onComplete(item.name);
    }
  }, [item.id, scaleAnim, onComplete, readOnly]);
  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <GlassCard style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }} onPress={handleToggle} disabled={readOnly}>
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: theme.accent, alignItems: 'center', justifyContent: 'center' }}>
          {item.done && <Text style={{ color: theme.accent, fontWeight: '900' }}>✓</Text>}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.text, fontSize: 15, fontWeight: '600', textDecorationLine: item.done ? 'line-through' : 'none' }}>
            {item.category ? `${item.category} ` : ''}{item.name}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
            {item.time && <Text style={{ color: theme.subtext, fontSize: 11 }}>🕐 {item.time}</Text>}
            {item.duration ? <Text style={{ color: theme.subtext, fontSize: 11 }}>{item.time ? ' · ' : ''}{item.duration} min</Text> : null}
          </View>
        </View>
        {item.repeat !== 'Once' && (
          <View style={{ backgroundColor: theme.accent + '22', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 }}>
            <Text style={{ color: theme.accent, fontSize: 10, fontWeight: '700' }}>{item.repeat}</Text>
          </View>
        )}
      </GlassCard>
    </Animated.View>
  );
});

// ========== HOME SCREEN ==========
function HomeScreen({ theme }) {
  const tasks = useStore(s => s.tasks) || [];
  const user = useStore(s => s.user) || {};
  const dailyProgress = useStore(s => s.dailyProgress) || {};
  const [modalVisible, setModalVisible] = useState(false);
  const [showTaskCompleteModal, setShowTaskCompleteModal] = useState(false);
  const [completedTaskName, setCompletedTaskName] = useState('');
  const [selectedTab, setSelectedTab] = useState('active');

  const greeting = useMemo(() => getGreeting(), []);
  const todayFormatted = useMemo(() => getFormattedToday(), []);
  const suggestion = useBrainSuggestion(dailyProgress);

  const todayKey = getTodayKey();
  const todayProgress = dailyProgress[todayKey] || { tasks: 0, completed: 0, xp: 0 };

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  const currentDate = new Date(now);
  const currentHour = currentDate.getHours();
  const currentMinute = currentDate.getMinutes();
  const currentTimeInMinutes = currentHour * 60 + currentMinute;
  const graceMinutes = 15;
  const creationGraceMs = 5 * 60 * 1000;

  const parseTaskTime = (timeStr) => {
    const parts = timeStr.split(/[:\\s]/);
    if (parts.length < 2) return null;
    let hours = parseInt(parts[0]);
    const minutes = parseInt(parts[1]);
    const ampm = parts[2];
    if (isNaN(hours) || isNaN(minutes)) return null;
    if (ampm === 'PM' && hours !== 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  };

  const missedTasks = useMemo(() => tasks.filter(t => {
    if (t.done || !t.time) return false;
    const taskTime = parseTaskTime(t.time);
    if (taskTime === null) return false;
    if (t.createdAt && (now - t.createdAt < creationGraceMs)) return false;
    return (taskTime + graceMinutes) < currentTimeInMinutes;
  }), [tasks, currentTimeInMinutes, graceMinutes, now, creationGraceMs]);

  const activeTasks = useMemo(() => tasks.filter(t => !t.done && !missedTasks.includes(t)), [tasks, missedTasks]);
  const historyTasks = useMemo(
    () => tasks.filter(t => t.done).sort((a, b) => b.createdAt - a.createdAt),
    [tasks]
  );

  const tabData = selectedTab === 'active' ? activeTasks : selectedTab === 'missed' ? missedTasks : historyTasks;

  const handleTaskComplete = useCallback((taskName) => {
    setCompletedTaskName(taskName);
    setShowTaskCompleteModal(true);
  }, []);

  const header = (
    <View style={{ padding: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, backgroundColor: theme.surface, marginBottom: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 45, height: 45, borderRadius: 22, backgroundColor: theme.accent + '33', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {isLocalImage(user?.avatar) ? (
            <Image source={{ uri: user.avatar }} style={{ width: 45, height: 45, borderRadius: 22 }} />
          ) : (
            <Text style={{ fontSize: 22 }}>{user?.avatar || '👤'}</Text>
          )}
        </View>
        <View>
          <Text style={{ color: theme.subtext, fontSize: 12 }}>{greeting}</Text>
          <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>{user.name || 'User'}</Text>
        </View>
      </View>
      <View style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={{ color: theme.text, fontWeight: '700' }}>Level {user.level || 1}</Text>
          <Text style={{ color: theme.accent, fontWeight: '700' }}>{user.xp || 0} / {user.maxXp || 100} XP</Text>
        </View>
        <View style={{ height: 8, backgroundColor: theme.progressBg, borderRadius: 4, overflow: 'hidden' }}>
          <View style={{ height: '100%', width: `${((user.xp || 0) / (user.maxXp || 100)) * 100}%`, backgroundColor: theme.accent, borderRadius: 4 }} />
        </View>
      </View>
      <Text style={{ color: theme.subtext, fontSize: 13, marginTop: 14, fontWeight: '600' }}>
        📅 {todayFormatted}
      </Text>
      <View style={{ marginTop: 12, backgroundColor: theme.accent + '11', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: theme.accent + '22' }}>
        <Text style={{ color: theme.accent, fontSize: 13, fontWeight: '700', marginBottom: 4 }}>🧠 AI Suggestion</Text>
        <Text style={{ color: theme.text, fontSize: 14, fontWeight: '500' }}>{suggestion.message}</Text>
      </View>
    </View>
  );

  const todayProgressCard = (
    <GlassCard style={{ marginHorizontal: 16, marginTop: 12, marginBottom: 12 }}>
      <Text style={{ color: theme.text, fontWeight: '700', fontSize: 16, marginBottom: 8 }}>📊 Today's Progress</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: theme.subtext, fontSize: 12 }}>Tasks</Text>
          <Text style={{ color: theme.text, fontWeight: '800', fontSize: 20 }}>{todayProgress.tasks}</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: theme.subtext, fontSize: 12 }}>Completed</Text>
          <Text style={{ color: theme.accent, fontWeight: '800', fontSize: 20 }}>{todayProgress.completed}</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: theme.subtext, fontSize: 12 }}>XP Earned</Text>
          <Text style={{ color: theme.purple, fontWeight: '800', fontSize: 20 }}>{todayProgress.xp}</Text>
        </View>
      </View>
    </GlassCard>
  );

  const tabsBar = (
    <View style={{ flexDirection: 'row', paddingHorizontal: 16, marginBottom: 12, gap: 8 }}>
      {['active', 'missed', 'history'].map(tab => {
        const isSelected = selectedTab === tab;
        const label = tab === 'active' ? 'Active' : tab === 'missed' ? 'Missed' : 'History';
        const icon = tab === 'active' ? '📋' : tab === 'missed' ? '⚠️' : '📜';
        return (
          <TouchableOpacity
            key={tab}
            onPress={() => setSelectedTab(tab)}
            style={{
              flex: 1,
              backgroundColor: isSelected ? theme.accent + '22' : theme.surface,
              paddingVertical: 10,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: isSelected ? theme.accent : theme.border,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 6,
            }}>
            <Text style={{ fontSize: 14 }}>{icon}</Text>
            <Text style={{ color: isSelected ? theme.accent : theme.subtext, fontWeight: '700', fontSize: 13 }}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const renderTaskItem = ({ item }) => (
    <TaskItem
      item={item}
      theme={theme}
      onComplete={handleTaskComplete}
      readOnly={selectedTab === 'history'}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <FlatList
        data={tabData}
        renderItem={renderTaskItem}
        keyExtractor={item => String(item.id)}
        ListHeaderComponent={
          <>
            {header}
            {todayProgressCard}
            {tabsBar}
          </>
        }
        ListEmptyComponent={
          <View style={{ alignItems: 'center', padding: 20 }}>
            <Text style={{ fontSize: 40 }}>{selectedTab === 'active' ? '🔰' : selectedTab === 'missed' ? '🎉' : '📭'}</Text>
            <Text style={{ color: theme.subtext, fontSize: 16, textAlign: 'center' }}>
              {selectedTab === 'active' ? 'No active tasks. Add one!' : selectedTab === 'missed' ? 'No missed tasks!' : 'No completed tasks yet.'}
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 120 }}
      />
      <TouchableOpacity onPress={() => setModalVisible(true)} style={{
        position: 'absolute', bottom: 100, right: 25, width: 65, height: 65, borderRadius: 32,
        backgroundColor: theme.accent, alignItems: 'center', justifyContent: 'center',
        shadowColor: theme.accent, shadowOpacity: 0.6, shadowRadius: 20, elevation: 15
      }}>
        <Text style={{ fontSize: 30, color: '#000' }}>＋</Text>
      </TouchableOpacity>
      <TaskModal visible={modalVisible} onClose={() => setModalVisible(false)} theme={theme} />

      <Modal visible={showTaskCompleteModal} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <GlassCard style={{ width: '100%', alignItems: 'center' }}>
            <Text style={{ fontSize: 48 }}>🎉</Text>
            <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800', marginTop: 10 }}>
              Task Done!
            </Text>
            <Text style={{ color: theme.subtext, marginVertical: 8, textAlign: 'center' }}>
              {completedTaskName}{'\n'}+10 XP Earned
            </Text>
            <View style={{ backgroundColor: theme.accent + '15', padding: 10, borderRadius: 12, marginTop: 10 }}>
              <Text style={{ color: theme.accent, fontWeight: '600' }}>🧠 AI Suggestion</Text>
              <Text style={{ color: theme.text, marginTop: 4 }}>{suggestion.message}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
              <TouchableOpacity
                onPress={() => setShowTaskCompleteModal(false)}
                style={{ backgroundColor: theme.surface, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 }}>
                <Text style={{ color: theme.text, fontWeight: '600' }}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setShowTaskCompleteModal(false);
                  setModalVisible(true);
                }}
                style={{ backgroundColor: theme.accent, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 }}>
                <Text style={{ color: '#000', fontWeight: '700' }}>Add Another</Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        </View>
      </Modal>
    </View>
  );
}

// ========== STATS SCREEN ==========
function StatsScreen({ theme }) {
  const tasks = useStore(s => s.tasks) || [];
  const user = useStore(s => s.user) || {};
  const focusSessions = useStore(s => s.focusSessions) || 0;
  const totalFocusTime = useStore(s => s.totalFocusTime) || 0;
  const weeklyStats = useStore(s => s.weeklyStats) || {};
  const dailyProgress = useStore(s => s.dailyProgress) || {};
  const completed = useMemo(() => tasks.filter(t => t.done).length, [tasks]);
  const totalXP = (user.xp || 0) + ((user.level || 1) - 1) * (user.maxXp || 100);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800', textAlign: 'center', marginBottom: 20 }}>📊 STATISTICS</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
          {[
            { label: 'Tasks Done', value: completed, icon: '✅', color: theme.accent },
            { label: 'Streak', value: `${user?.streak || 0}🔥`, icon: '🔥', color: theme.warning },
            { label: 'Total XP', value: totalXP, icon: '⚡', color: theme.purple },
            { label: 'Focus Time', value: formatFullTime(totalFocusTime), icon: '⏱️', color: theme.blue }
          ].map((c, i) => (
            <GlassCard key={i} style={{ width: '47%', alignItems: 'center', padding: 16 }}>
              <Text style={{ fontSize: 24 }}>{c.icon}</Text>
              <Text style={{ color: c.color, fontSize: 22, fontWeight: '900', marginVertical: 4 }}>{c.value}</Text>
              <Text style={{ color: theme.subtext, fontSize: 12, textAlign: 'center' }}>{c.label}</Text>
            </GlassCard>
          ))}
        </View>
        <GlassCard style={{ marginBottom: 15 }}>
          <Text style={{ color: theme.text, fontWeight: '700', marginBottom: 16 }}>📊 Weekly Progress</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', height: 140 }}>
            {DAYS_SHORT.map((day, i) => {
              const val = weeklyStats[DAYS_FULL[i]] || 0;
              const maxVal = 10;
              const percent = Math.min((val / maxVal) * 100, 100);
              return (
                <View key={day} style={{ alignItems: 'center', gap: 4 }}>
                  <Text style={{ color: theme.text, fontSize: 11, fontWeight: '600' }}>{val}</Text>
                  <View style={{ width: 20, height: Math.max(percent * 1.2, 6), backgroundColor: percent > 70 ? theme.accent : percent > 30 ? theme.warning : theme.danger, borderRadius: 10 }} />
                  <Text style={{ color: theme.subtext, fontSize: 11, fontWeight: '600' }}>{day}</Text>
                </View>
              );
            })}
          </View>
        </GlassCard>
        <MonthCalendar theme={theme} data={dailyProgress} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ========== GOAL MODAL ==========
function GoalModal({ visible, onClose, theme }) {
  const [goalName, setGoalName] = useState('');
  const [totalDays, setTotalDays] = useState('30');
  const [goalEmoji, setGoalEmoji] = useState('🎯');
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  useEffect(() => {
    if (visible) Animated.spring(slideAnim, { toValue: 0, tension: 55, friction: 12, useNativeDriver: true }).start();
    else Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }).start();
  }, [visible]);
  const handleCreateGoal = () => {
    if (goalName.trim()) { store.addGoal(goalName.trim(), totalDays, goalEmoji); setGoalName(''); setTotalDays('30'); setGoalEmoji('🎯'); onClose(); }
  };
  return (
    <Modal visible={visible} transparent animationType="none">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' }} onPress={onClose}>
          <Animated.View style={{ transform: [{ translateY: slideAnim }] }}>
            <Pressable onPress={e => e.stopPropagation()}>
              <View style={{ backgroundColor: theme.bg, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20, paddingBottom: 40 }}>
                <Text style={{ color: theme.text, fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: 20 }}>🏆 New Challenge</Text>
                <Text style={{ color: theme.subtext, fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 8 }}>GOAL NAME</Text>
                <TextInput value={goalName} onChangeText={setGoalName} placeholder="e.g. 30 Days Study..." placeholderTextColor={theme.subtext}
                  style={{ backgroundColor: theme.inputBg, borderWidth: 1.5, borderColor: theme.accent + '44', borderRadius: 16, padding: 14, color: theme.text, fontSize: 16, marginBottom: 18 }} />
                <Text style={{ color: theme.subtext, fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 8 }}>TOTAL DAYS</Text>
                <TextInput value={totalDays} onChangeText={setTotalDays} keyboardType="numeric" placeholder="30" placeholderTextColor={theme.subtext}
                  style={{ backgroundColor: theme.inputBg, borderWidth: 1.5, borderColor: theme.accent + '44', borderRadius: 16, padding: 14, color: theme.text, fontSize: 16, marginBottom: 10 }} />
                <Text style={{ color: theme.accent, fontSize: 12, fontWeight: '600', marginBottom: 18 }}>🏆 Reward: {(parseInt(totalDays) || 30) * 10} XP</Text>
                <TouchableOpacity onPress={handleCreateGoal} disabled={!goalName.trim()}
                  style={{ backgroundColor: goalName.trim() ? theme.accent : theme.border, paddingVertical: 16, borderRadius: 18, alignItems: 'center', opacity: goalName.trim() ? 1 : 0.4 }}>
                  <Text style={{ color: '#000', fontSize: 16, fontWeight: '800' }}>🚀 Create Goal</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ========== GOALS SCREEN ==========
function GoalsScreen({ theme }) {
  const goals = useStore(s => s.goals) || [];
  const activeGoals = useMemo(() => goals.filter(g => !g.completed), [goals]);
  const completedGoals = useMemo(() => goals.filter(g => g.completed), [goals]);
  const [modalVisible, setModalVisible] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ padding: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800' }}>🏆 CHALLENGES</Text>
            <TouchableOpacity onPress={() => setModalVisible(true)} style={{ backgroundColor: theme.accent + '20', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14 }}>
              <Text style={{ color: theme.accent, fontWeight: '700' }}>+ Add</Text>
            </TouchableOpacity>
          </View>
          {activeGoals.length === 0 && completedGoals.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 80 }}><Text style={{ fontSize: 40 }}>🎯</Text><Text style={{ color: theme.subtext, fontSize: 18 }}>No challenges yet!</Text></View>
          ) : (
            <>
              {activeGoals.map(goal => {
                const pct = Math.round((goal.current / goal.target) * 100);
                return (
                  <GlassCard key={goal.id} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                      <Text style={{ color: theme.text, fontWeight: '700' }}>{goal.emoji || '🎯'} {goal.name}</Text>
                      <Text style={{ color: theme.orange, fontWeight: '700' }}>+{goal.xpReward} XP</Text>
                    </View>
                    <View style={{ height: 8, backgroundColor: theme.progressBg, borderRadius: 4, overflow: 'hidden', marginBottom: 8 }}>
                      <View style={{ height: '100%', width: `${pct}%`, backgroundColor: theme.orange, borderRadius: 4 }} />
                    </View>
                    <Text style={{ color: theme.subtext, fontSize: 12 }}>{goal.current}/{goal.target} • {goal.deadline}</Text>
                    <TouchableOpacity onPress={() => store.updateGoalProgress(goal.id)} style={{ marginTop: 12, paddingVertical: 10, borderRadius: 16, borderWidth: 1.5, borderColor: theme.accent + '33', alignItems: 'center' }}>
                      <Text style={{ color: theme.accent, fontWeight: '700' }}>✓ Mark Progress</Text>
                    </TouchableOpacity>
                  </GlassCard>
                );
              })}
              {completedGoals.map(goal => (
                <GlassCard key={goal.id} style={{ backgroundColor: theme.accent + '11', marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Text style={{ fontSize: 24 }}>🏆</Text>
                  <Text style={{ color: theme.accent, fontWeight: '700' }}>{goal.emoji || '🎯'} {goal.name}</Text>
                  <Text style={{ color: theme.subtext, fontSize: 12 }}>Completed! +{goal.xpReward} XP</Text>
                </GlassCard>
              ))}
            </>
          )}
        </View>
      </SafeAreaView>
      <TouchableOpacity onPress={() => setModalVisible(true)} style={{
        position: 'absolute', bottom: 100, right: 25, width: 65, height: 65, borderRadius: 32,
        backgroundColor: theme.accent, alignItems: 'center', justifyContent: 'center',
        shadowColor: theme.accent, shadowOpacity: 0.6, shadowRadius: 20, elevation: 15
      }}>
        <Text style={{ fontSize: 30, color: '#000' }}>＋</Text>
      </TouchableOpacity>
      <GoalModal visible={modalVisible} onClose={() => setModalVisible(false)} theme={theme} />
    </View>
  );
}

// ========== PROFILE SCREEN ==========
function ProfileScreen({ theme }) {
  const user = useStore(s => s.user) || {};
  const progress = useStore(s => s.dailyProgress) || {};
  const badges = useStore(s => s.badges) || [];
  const totalDays = Object.keys(progress).length;
  const totalXP = Object.values(progress).reduce((a, b) => a + (b.xp || 0), 0);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState(user.name || 'User');
  const [editAvatar, setEditAvatar] = useState(user.avatar || '👤');

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled) { setEditAvatar(result.assets[0].uri); }
  };
  const handleSaveProfile = () => {
    store.updateSetting('name', editName.trim() || 'User');
    store.updateSetting('avatar', editAvatar);
    setEditModalVisible(false);
  };

  const toggleNotifications = async (value) => {
    store.updateSetting('notifications', value);
    if (!value) {
      await cancelAllNotifications();
    } else {
      const permissionGranted = await requestNotificationPermissions();
      if (permissionGranted) {
        await scheduleDailyReminder(9, 0);
      }
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: theme.accent + '22', alignItems: 'center', justifyContent: 'center', marginBottom: 12, overflow: 'hidden' }}>
            {isLocalImage(user?.avatar) ? (
              <Image source={{ uri: user.avatar }} style={{ width: 80, height: 80, borderRadius: 40 }} />
            ) : (
              <Text style={{ fontSize: 36 }}>{user?.avatar || '👤'}</Text>
            )}
          </View>
          <Text style={{ color: theme.text, fontSize: 26, fontWeight: '800' }}>{user?.name || 'User'}</Text>
          <Text style={{ color: theme.subtext, fontSize: 14 }}>Level {user?.level || 1}</Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
          <GlassCard style={{ flex: 1, minWidth: '45%', alignItems: 'center' }}>
            <Text style={{ fontSize: 24 }}>🔥</Text>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 20 }}>{user?.streak || 0}</Text>
            <Text style={{ color: theme.subtext, fontSize: 12 }}>Day Streak</Text>
          </GlassCard>
          <GlassCard style={{ flex: 1, minWidth: '45%', alignItems: 'center' }}>
            <Text style={{ fontSize: 24 }}>📅</Text>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 20 }}>{totalDays}</Text>
            <Text style={{ color: theme.subtext, fontSize: 12 }}>Active Days</Text>
          </GlassCard>
          <GlassCard style={{ flex: 1, minWidth: '45%', alignItems: 'center' }}>
            <Text style={{ fontSize: 24 }}>⚡</Text>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 20 }}>{totalXP}</Text>
            <Text style={{ color: theme.subtext, fontSize: 12 }}>Total XP</Text>
          </GlassCard>
          <GlassCard style={{ flex: 1, minWidth: '45%', alignItems: 'center' }}>
            <Text style={{ fontSize: 24 }}>🏆</Text>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 20 }}>{user?.level || 1}</Text>
            <Text style={{ color: theme.subtext, fontSize: 12 }}>Current Level</Text>
          </GlassCard>
        </View>

        <Text style={{ color: theme.subtext, fontSize: 14, fontWeight: '600', marginBottom: 10 }}>🎨 Choose Theme</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
          {Object.keys(THEMES).map(key => (
            <TouchableOpacity key={key} onPress={() => store.updateSetting('theme', key)}
              style={{
                backgroundColor: THEMES[key].surface,
                paddingVertical: 8, paddingHorizontal: 14,
                borderRadius: 20,
                borderWidth: 2,
                borderColor: (user?.theme === key) ? THEMES[key].accent : THEMES[key].border,
                flexDirection: 'row', alignItems: 'center', gap: 6
              }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: THEMES[key].accent }} />
              <Text style={{ color: THEMES[key].text, fontWeight: '600', fontSize: 13 }}>{THEMES[key].name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity onPress={() => { setEditName(user.name || 'User'); setEditAvatar(user.avatar || '👤'); setEditModalVisible(true); }}
          style={{ backgroundColor: theme.accent, paddingVertical: 14, borderRadius: 20, alignItems: 'center', marginBottom: 20 }}>
          <Text style={{ color: '#000', fontWeight: '700', fontSize: 16 }}>✏️ Edit Profile</Text>
        </TouchableOpacity>

        <GlassCard style={{ marginBottom: 20 }}>
          <Text style={{ color: theme.subtext, fontSize: 14, fontWeight: '600', marginBottom: 10 }}>🔔 Notifications</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: theme.text, fontSize: 15 }}>Daily Reminder</Text>
            <Switch
              value={user.notifications}
              onValueChange={toggleNotifications}
              trackColor={{ false: theme.border, true: theme.accent + '66' }}
              thumbColor={user.notifications ? theme.accent : theme.subtext}
            />
          </View>
          <Text style={{ color: theme.subtext, fontSize: 11, marginTop: 6 }}>Restart app if change doesn't apply immediately.</Text>
        </GlassCard>

        <Modal visible={editModalVisible} transparent animationType="slide">
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 }}>
              <GlassCard style={{ padding: 24 }}>
                <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800', textAlign: 'center', marginBottom: 20 }}>Edit Profile</Text>
                <Text style={{ color: theme.subtext, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>CHOOSE AVATAR</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 15, justifyContent: 'center' }}>
                  {EMOJI_AVATARS.map(a => (<TouchableOpacity key={a} onPress={() => setEditAvatar(a)} style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: editAvatar === a ? theme.accent + '33' : theme.inputBg, borderWidth: 2, borderColor: editAvatar === a ? theme.accent : theme.border, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 24 }}>{a}</Text></TouchableOpacity>))}
                </View>
                <TouchableOpacity onPress={pickImage} style={{ alignSelf: 'flex-start', marginBottom: 15 }}><Text style={{ color: '#00F5A0', fontSize: 13 }}>📷 Pick from gallery</Text></TouchableOpacity>
                {isLocalImage(editAvatar) ? (
                  <Image source={{ uri: editAvatar }} style={{ width: 80, height: 80, borderRadius: 20, alignSelf: 'center', marginBottom: 15 }} />
                ) : (
                  <Text style={{ alignSelf: 'center', marginBottom: 15, fontSize: 40 }}>{editAvatar}</Text>
                )}
                <Text style={{ color: theme.subtext, fontSize: 12, fontWeight: '700', marginBottom: 8 }}>YOUR NAME</Text>
                <TextInput value={editName} onChangeText={setEditName} placeholder="Enter name" placeholderTextColor={theme.subtext}
                  style={{ backgroundColor: theme.inputBg, borderWidth: 1.5, borderColor: theme.accent + '44', borderRadius: 16, padding: 14, color: theme.text, fontSize: 16, marginBottom: 20 }} />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity onPress={() => setEditModalVisible(false)} style={{ flex: 1, backgroundColor: theme.surface, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: theme.border, alignItems: 'center' }}><Text style={{ color: theme.text, fontWeight: '600' }}>Cancel</Text></TouchableOpacity>
                  <TouchableOpacity onPress={handleSaveProfile} style={{ flex: 1, backgroundColor: theme.accent, paddingVertical: 14, borderRadius: 16, alignItems: 'center' }}><Text style={{ color: '#000', fontWeight: '700' }}>Save</Text></TouchableOpacity>
                </View>
              </GlassCard>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {badges.length > 0 && (
          <View style={{ marginBottom: 20 }}>
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 16, marginBottom: 8 }}>🏅 Badges</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {badges.map((b, i) => (<View key={i} style={{ backgroundColor: theme.warning + '22', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: theme.warning + '44' }}><Text style={{ color: theme.warning, fontWeight: '700' }}>🏅 {b.name}</Text></View>))}
            </View>
          </View>
        )}

        <TouchableOpacity onPress={() => Alert.alert('Reset All Data?', 'This will delete tasks & goals but keep your profile.', [{ text: 'Cancel' }, { text: 'Reset', style: 'destructive', onPress: () => store.resetAll() }])}
          style={{ backgroundColor: theme.danger + '11', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: theme.danger + '33', alignItems: 'center' }}>
          <Text style={{ color: theme.danger, fontWeight: '700' }}>🔄 Reset All Data</Text>
        </TouchableOpacity>
        <Text style={{ color: theme.subtext, textAlign: 'center', marginTop: 30, fontSize: 12 }}>Koynok v2.0 • Built with ❤️</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ========== MAIN APP ==========
export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [tab, setTab] = useState('Home');
  const user = useStore(s => s.user);
  const theme = useMemo(() => THEMES[user?.theme || 'dark'] || THEMES.dark, [user?.theme]);

  useEffect(() => {
    store.initialize().then(async () => {
      setLoaded(true);
      // সমস্ত scheduled নোটিফিকেশন বাতিল
      await Notifications.cancelAllScheduledNotificationsAsync();
      // ইতিমধ্যে ট্রিগার হওয়া (delivered) নোটিফিকেশনগুলোকেও ডিসমিস করো
      await Notifications.dismissAllNotificationsAsync();
    });
  }, []);

  useEffect(() => {
    if (loaded && user?.isWelcomed) setShowWelcome(false);
  }, [loaded, user?.isWelcomed]);

  useEffect(() => {
    if (loaded && user.notifications) {
      requestNotificationPermissions().then(granted => {
        if (granted) {
          scheduleDailyReminder(9, 0);
        }
      });
    }
  }, [loaded, user.notifications]);

  if (!loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={theme.accent} />
        <Text style={{ color: theme.subtext, marginTop: 12 }}>Loading your data...</Text>
      </View>
    );
  }

  if (showWelcome) {
    return <WelcomeScreen onComplete={() => setShowWelcome(false)} />;
  }

  const TABS = [
    { key: 'Home', icon: '🏠' },
    { key: 'Focus', icon: '🎯' },
    { key: 'Stats', icon: '📊' },
    { key: 'Goals', icon: '🏆' },
    { key: 'Profile', icon: '👤' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ flex: 1, paddingBottom: 80 }}>
        {tab === 'Home' && <HomeScreen theme={theme} />}
        {tab === 'Focus' && <FocusScreen theme={theme} />}
        {tab === 'Stats' && <StatsScreen theme={theme} />}
        {tab === 'Goals' && <GoalsScreen theme={theme} />}
        {tab === 'Profile' && <ProfileScreen theme={theme} />}
      </View>
      <View style={{
        position: 'absolute', bottom: 10, left: 10, right: 10,
        borderRadius: 30, flexDirection: 'row',
        backgroundColor: 'rgba(20,20,30,0.9)', paddingVertical: 10,
        justifyContent: 'space-around',
        shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 20, elevation: 20,
      }}>
        {TABS.map(t => (
          <TouchableOpacity key={t.key} onPress={() => setTab(t.key)} style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, opacity: tab === t.key ? 1 : 0.4 }}>{t.icon}</Text>
            <Text style={{ fontSize: 10, fontWeight: tab === t.key ? '800' : '500', color: tab === t.key ? theme.accent : theme.subtext, marginTop: 2 }}>
              {t.key.toUpperCase()}
            </Text>
            {tab === t.key && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: theme.accent, marginTop: 4 }} />}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}